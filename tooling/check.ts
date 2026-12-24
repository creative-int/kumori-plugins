/**
 * Checks the repository in `root` and returns what is wrong with it. Nothing
 * here prints or exits, so tests can point it at a broken copy.
 */
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readlinkSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { parse as parseToml } from "smol-toml";
import { parse as parseYaml } from "yaml";
import type { KumoriConfig } from "../kumori.config.ts";
import { MANIFEST_FIELDS, SKILL_FIELDS } from "./manifest-fields.ts";
import { PLUGIN, render } from "./render.ts";
import { drift, isClosed, listFiles, readSources, unlisted } from "./repo.ts";
import { validate } from "./validate.ts";
import { asksForPrompt, asksForSecret, holdsKey } from "./wording.ts";

export interface Problem {
	file: string;
	rule: string;
	message: string;
}

/** What every rule gets to look at. */
interface Repo {
	root: string;
	config: KumoriConfig;
	/** Every file git knows or would add, in the working tree. */
	files: string[];
	/** The text of each regular file among them, images left out. */
	texts: Map<string, string>;
	/** Every generated file that is a manifest or a setup file, parsed. */
	setup: Array<{ file: string; value: Record<string, unknown> }>;
}

const RULES = [
	checkGenerated,
	checkInventory,
	checkSchemas,
	checkVendored,
	checkFacts,
	checkServers,
	checkAddresses,
	checkCredentials,
	checkSkills,
	checkTools,
	checkPromptWording,
	checkLogo,
	checkLicense,
	checkGuide,
	checkPackage,
];

export function checkRepo(root: string, config: KumoriConfig): Problem[] {
	let generated: string[];
	try {
		generated = [...render(config, readSources(root)).keys()];
	} catch (error) {
		// Without its hand-written sources there is nothing to compare the rest with.
		const message = (error as Error).message;
		return [{ file: message.split(" ")[0], rule: "generated", message }];
	}
	const files = listFiles(root);
	const texts = readTexts(root, files);
	const problems: Problem[] = [];
	const setup: Repo["setup"] = [];
	for (const file of generated.filter((path) => extname(path) in PARSERS)) {
		const text = texts.get(file);
		if (text === undefined) continue; // reported as not generated
		try {
			const value = PARSERS[extname(file)](text);
			if (typeof value !== "object" || value === null) throw new Error("no fields");
			setup.push({ file, value: value as Record<string, unknown> });
		} catch (error) {
			const message = `cannot be read: ${firstLine(error)}`;
			problems.push({ file, rule: "unreadable", message });
		}
	}
	const repo: Repo = { root, config, files, texts, setup };
	return [...problems, ...RULES.flatMap((rule) => rule(repo))];
}

const PARSERS: Record<string, (text: string) => unknown> = {
	".json": JSON.parse,
	".toml": parseToml,
	".yaml": (text) => parseYaml(text),
	".sh": shellCommands,
};

function checkGenerated({ root, config, texts }: Repo): Problem[] {
	return drift(root, config).map(({ path, content }) => {
		const text = texts.get(path);
		const message =
			text === undefined
				? "is missing. Run `pnpm generate`."
				: text.replaceAll("\r\n", "\n") === content
					? "has Windows line endings. Run `pnpm generate`."
					: "differs from what kumori.config.ts gives. Change the config, then run `pnpm generate`.";
		return { file: path, rule: "generated", message };
	});
}

function checkInventory({ root, config }: Repo): Problem[] {
	return unlisted(root, config).map((file) => ({
		file,
		rule: "unlisted",
		message: "is not a file this repo ships. Delete it, or have the generator write it.",
	}));
}

/** Files whose own $schema names the vendored copy that must accept them. */
const PUBLISHED = [`${PLUGIN}/plugin.json`, `${PLUGIN}/mcp.json`, "server.json"];

function checkSchemas({ config, files, texts, setup }: Repo): Problem[] {
	const vendored = new Map(
		files.filter(isSchema).flatMap((file) => {
			const schema = parseJson(texts.get(file));
			return schema ? [[schema.$id, schema] as const] : [];
		}),
	);
	return setup.flatMap(({ file, value }) => {
		const errors: string[] = [];
		if (PUBLISHED.includes(file)) {
			const name = value.$schema;
			const schema = vendored.get(name);
			if (schema) errors.push(...validate(schema, value));
			else errors.push(`/$schema names ${name}, which is not in schemas/`);
		}
		const fields = MANIFEST_FIELDS[file];
		if (fields) errors.push(...validate(fields, value));
		if (file === "server.json") {
			// The registry lets a GitHub account publish under its own name only.
			const owner = new URL(config.repository).pathname.split("/")[1];
			if (!String(value.name).startsWith(`io.github.${owner}/`)) {
				errors.push(`/name must start with io.github.${owner}/`);
			}
		}
		return errors.map((message) => ({ file, rule: "schema", message }));
	});
}

const isSchema = (file: string) =>
	file.startsWith("schemas/") && file.endsWith(".schema.json");

/** Unchanged copies of files from other projects, by SHA-256. */
const VENDORED: Record<string, string> = {
	"schemas/1.0.0/mcp.schema.json":
		"6539175bfcdf43085855183e86da40ea94b166547a72b47ae9a0a390516d3acb",
	"schemas/1.0.0/plugin.schema.json":
		"0a4aad95ce337878ad38802ebf0daa3fde76abe3f65400c86bcbb1ec0b3ab883",
	"schemas/registry/2025-12-11/server.schema.json":
		"3fba09590c99f61735d234822279f4223fab9e300c0a81e81c91ab62a4114de0",
};

function checkVendored({ files, texts }: Repo): Problem[] {
	const problems: Problem[] = [];
	const report = (file: string, message: string) =>
		problems.push({ file, rule: "vendored", message });
	const schemas = new Set([...files.filter(isSchema), ...Object.keys(VENDORED)]);
	for (const file of schemas) {
		const text = texts.get(file);
		const sum = createHash("sha256").update(text ?? "").digest("hex");
		if (text === undefined) report(file, "is missing");
		else if (!VENDORED[file]) report(file, "has no checksum in tooling/check.ts");
		else if (sum !== VENDORED[file]) report(file, "is not the published file any more");
	}
	for (const folder of new Set([...schemas].map((file) => dirname(file)))) {
		if (!texts.get(`${folder}/LICENSE`)?.trim()) {
			report(`${folder}/LICENSE`, "must hold the licence of the copied files");
		}
		const source = texts.get(`${folder}/SOURCE.md`) ?? "";
		if (!/https:\/\/github\.com\/\S+/.test(source) || !/\b[0-9a-f]{40}\b/.test(source)) {
			report(`${folder}/SOURCE.md`, "must name the repository and the full commit");
		}
	}
	return problems;
}

/** One name, one version and one folder, in every manifest and every catalog. */
function checkFacts({ config, setup }: Repo): Problem[] {
	const { name, version } = config;
	const plugin = {
		name,
		version,
		description: config.shortDescription,
		homepage: config.homepage,
		repository: config.repository,
		license: config.license,
		keywords: config.keywords,
	};
	const clientPlugin = { ...plugin, skills: "./skills" };
	const folder = `./${PLUGIN}`;
	const { registry } = config;
	const expected: Record<string, Record<string, unknown>> = {
		[`${PLUGIN}/plugin.json`]: plugin,
		[`${PLUGIN}/.claude-plugin/plugin.json`]: clientPlugin,
		[`${PLUGIN}/.codex-plugin/plugin.json`]: clientPlugin,
		[`${PLUGIN}/.cursor-plugin/plugin.json`]: clientPlugin,
		"server.json": { name: registry.name, version, description: registry.description },
		".claude-plugin/marketplace.json": { name, plugins: [{ name, source: folder }] },
		".cursor-plugin/marketplace.json": { name, plugins: [{ name, source: folder }] },
		".agents/plugins/marketplace.json": {
			name,
			plugins: [{ name, source: { source: "local", path: folder } }],
		},
	};
	return setup.flatMap(({ file, value }) =>
		Object.entries(expected[file] ?? {}).flatMap(([field, wanted]) => {
			const actual = field === "plugins" ? namesAndSources(value.plugins) : value[field];
			return isDeepStrictEqual(actual, wanted)
				? []
				: [{ file, rule: "facts", message: `${field} must be ${JSON.stringify(wanted)}` }];
		}),
	);
}

/** The two fields of each catalog entry that decide what is installed. */
function namesAndSources(entries: unknown): unknown {
	if (!Array.isArray(entries)) return entries;
	return entries.map((entry) => ({ name: entry?.name, source: entry?.source }));
}

/**
 * How each client's file names the server. A client that finds another key,
 * another transport or a second entry shows no server, or the wrong one.
 */
function checkServers({ config, setup }: Repo): Problem[] {
	const { id, url } = config.mcp;
	const http = { [id]: { type: "http", url } };
	const streamable = { type: "streamable-http", url };
	const expected: Record<string, [key: string, entry: unknown]> = {
		[`${PLUGIN}/mcp.json`]: ["mcpServers", { [id]: streamable }],
		[`${PLUGIN}/.claude-plugin/plugin.json`]: ["mcpServers", http],
		[`${PLUGIN}/.cursor-plugin/plugin.json`]: ["mcpServers", http],
		[`${PLUGIN}/.codex-plugin/plugin.json`]: ["mcpServers", "./mcp.json"],
		"server.json": ["remotes", [streamable]],
		"clients/cursor/mcp.json": ["mcpServers", http],
		"clients/vscode/mcp.json": ["servers", http],
		"clients/windsurf/mcp_config.json": ["mcpServers", { [id]: { serverUrl: url } }],
		"clients/codex/config.toml": ["mcp_servers", { [id]: { url } }],
		"clients/claude/add.sh": [
			"0",
			["claude", "mcp", "add", "--scope", "user", "--transport", "http", id, url],
		],
	};
	for (const skill of config.skills) {
		expected[`${PLUGIN}/skills/${skill}/agents/openai.yaml`] = [
			"dependencies",
			{
				tools: [
					{
						type: "mcp",
						value: id,
						description: `${config.displayName} MCP server`,
						transport: "streamable_http",
						url,
					},
				],
			},
		];
	}
	return setup.flatMap(({ file, value }) => {
		if (!(file in expected)) return [];
		const [key, entry] = expected[file];
		// Parsers may build objects without a prototype; only the content counts.
		const actual = structuredClone(value[key]);
		if (isDeepStrictEqual(actual, entry)) return [];
		const message = `must name exactly one server in ${key}: ${JSON.stringify(entry)}`;
		return [{ file, rule: "server", message }];
	});
}

/**
 * Text and commands name the server too. An old or invented address there
 * sends people, or their agents, somewhere else.
 */
function checkAddresses({ config, texts }: Repo): Problem[] {
	const endpoint = new URL(config.mcp.url);
	const known = [
		endpoint.href,
		new URL("/.well-known/oauth-protected-resource", endpoint).href,
	];
	return textsForReaders(texts).flatMap(([file, text]) => {
		const wrong = (text.match(/https?:\/\/[^\s"'`<>()[\]\\]+/g) ?? [])
			.map((address) => address.replace(/[.,;:]+$/, ""))
			.filter(
				(address) =>
					address.startsWith("http:") ||
					(/^https:\/\/mcp\./.test(address) && !known.includes(address)),
			);
		return [...new Set(wrong)].map((address) => ({
			file,
			rule: "address",
			message: `names ${address}. Use https, and ${endpoint.href} for the server.`,
		}));
	});
}

const CREDENTIAL_NAME =
	/header|env|token|secret|password|credential|cookie|auth(orization|_|$)|bearer|api[-_]?key/i;
const CREDENTIAL_VALUE = /^(bearer|basic) |\$\{?[A-Z_]|\/\/[^/]*@|[?&][^=]*(key|token|secret)=/i;
/** Options of curl and of the clients' own commands that carry a secret or a variable. */
const CREDENTIAL_OPTION = /^(-e|-u|-b|--user)$/;
/** A header is fine in a command as long as it does not say who is asking. */
const CREDENTIAL_HEADER = /^[\w-]*(authorization|cookie|token|secret|key)\s*:/i;

/** Sign-in belongs to the client. No file here may carry a header, a token or a variable for one. */
function checkCredentials({ texts, setup }: Repo): Problem[] {
	const problems: Problem[] = [];
	const report = (file: string, message: string) =>
		problems.push({ file, rule: "credential", message });
	for (const { file, value } of setup) {
		const found = file.endsWith(".sh")
			? Object.values(value as Record<string, string[]>).flat().filter(isCredentialWord)
			: credentialFields(value);
		for (const place of found) report(file, `carries a credential field: ${place}`);
	}
	for (const [file, text] of texts) {
		if (holdsKey(text)) report(file, "holds something in the format of a real key");
	}
	for (const [file, text] of textsForReaders(texts)) {
		const found = asksForSecret(text);
		if (found) report(file, `carries or asks for a secret: "${found}"`);
	}
	return problems;
}

function credentialFields(value: unknown, at = ""): string[] {
	if (typeof value === "string") return CREDENTIAL_VALUE.test(value) ? [at] : [];
	if (typeof value !== "object" || value === null) return [];
	return Object.entries(value).flatMap(([key, inner]) =>
		!Array.isArray(value) && CREDENTIAL_NAME.test(key)
			? [`${at}/${key}`]
			: credentialFields(inner, `${at}/${key}`),
	);
}

function isCredentialWord(word: string): boolean {
	if (word === "--header") return false;
	return (
		CREDENTIAL_OPTION.test(word) ||
		CREDENTIAL_HEADER.test(word) ||
		CREDENTIAL_VALUE.test(word) ||
		(word.startsWith("-") && CREDENTIAL_NAME.test(word))
	);
}

function checkSkills({ config, texts }: Repo): Problem[] {
	return config.skills.flatMap((name) => {
		const file = `${PLUGIN}/skills/${name}/SKILL.md`;
		return skillErrors(name, texts.get(file), config).map((message) => ({
			file,
			rule: "skill",
			message,
		}));
	});
}

function skillErrors(
	name: string,
	text: string | undefined,
	config: KumoriConfig,
): string[] {
	if (text === undefined) return ["is missing"];
	const [, frontmatter, body] =
		/^---\r?\n(.*?)\r?\n---\r?\n(.*)$/s.exec(text) ?? [];
	if (frontmatter === undefined) return ["must start with frontmatter between two --- lines"];
	let fields: unknown;
	try {
		fields = parseYaml(frontmatter);
	} catch (error) {
		return [`frontmatter is not valid YAML: ${firstLine(error)}`];
	}
	const errors = validate(SKILL_FIELDS, fields).map((error) => `frontmatter ${error}`);
	if ((fields as { name?: unknown } | null)?.name !== name) {
		errors.push(`frontmatter name must equal the folder name ${name}`);
	}
	if (!body.includes(config.mcp.url)) errors.push(`must name the address ${config.mcp.url}`);
	return errors;
}

/** The README and each skill name every tool in the config, and no other. */
function checkTools({ config, texts }: Repo): Problem[] {
	const tools = config.tools.map(({ name }) => name as string);
	const skills = config.skills.map((name) => `${PLUGIN}/skills/${name}/SKILL.md`);
	return ["README.md", ...skills].flatMap((file) => {
		const text = texts.get(file);
		if (text === undefined) return [];
		const named = new Set(text.match(/\bkumori_[a-z_]+\b/g));
		const missing = tools.filter((tool) => !named.has(tool));
		const invented = [...named].filter((tool) => !tools.includes(tool));
		return [
			...missing.map((tool) => `does not name the tool ${tool}`),
			...invented.map((tool) => `names ${tool}, which is not in kumori.config.ts`),
		].map((message) => ({ file, rule: "tools", message }));
	});
}

/** The product rule: image + style in, sticker out. Nothing that ships asks for a prompt. */
function checkPromptWording({ texts }: Repo): Problem[] {
	return textsForReaders(texts).flatMap(([file, text]) => {
		const found = asksForPrompt(text);
		return found
			? [{ file, rule: "prompt", message: `asks for a prompt: "${found}"` }]
			: [];
	});
}

/** What people and their agents read: everything that is installed or copied, and the README. */
function textsForReaders(texts: Map<string, string>): Array<[string, string]> {
	return [...texts].filter(
		([file]) => isClosed(file) || file === "README.md" || file === "server.json",
	);
}

function checkLogo({ root, config }: Repo): Problem[] {
	const file = `${PLUGIN}/${config.logo.path}`;
	const report = (message: string) => [{ file, rule: "logo", message }];
	if (!existsSync(join(root, file))) return report("is missing");
	const bytes = readFileSync(join(root, file));
	const isPng = bytes.subarray(0, 8).equals(Buffer.from("\x89PNG\r\n\x1a\n", "latin1"));
	if (!isPng || bytes.length < 24) return report("is not a PNG image");
	const [width, height] = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
	const { pixels } = config.logo;
	return width === pixels && height === pixels
		? []
		: report(`is ${width}x${height}, and the config says ${pixels}x${pixels}`);
}

function checkLicense({ config, texts }: Repo): Problem[] {
	const [title] = (texts.get("LICENSE") ?? "").split(/\r?\n/);
	if (title === `${config.license} License`) return [];
	const message = `is not the ${config.license} licence the config names`;
	return [{ file: "LICENSE", rule: "licence", message }];
}

/** CLAUDE.md is a link to AGENTS.md. Git on Windows can write it as a small file holding that name. */
function checkGuide({ root, texts }: Repo): Problem[] {
	const problems: Problem[] = [];
	if (!texts.get("AGENTS.md")?.trim()) {
		problems.push({ file: "AGENTS.md", rule: "guide", message: "is missing or empty" });
	}
	const link = join(root, "CLAUDE.md");
	const stat = lstatSync(link, { throwIfNoEntry: false });
	const target = stat?.isSymbolicLink()
		? readlinkSync(link)
		: texts.get("CLAUDE.md")?.trim();
	if (target !== "AGENTS.md") {
		problems.push({ file: "CLAUDE.md", rule: "guide", message: "must lead to AGENTS.md" });
	}
	return problems;
}

function checkPackage({ config, texts }: Repo): Problem[] {
	const pkg = parseJson(texts.get("package.json")) ?? {};
	const expected: Record<string, unknown> = {
		version: config.version,
		license: config.license,
		homepage: config.homepage,
		keywords: config.keywords,
		repository: { type: "git", url: `${config.repository}.git` },
		private: true,
	};
	const problems = Object.entries(expected)
		.filter(([key, value]) => !isDeepStrictEqual(pkg[key], value))
		.map(([key, value]) => `${key} must be ${JSON.stringify(value)}`);
	// node --test succeeds when its pattern matches no file.
	if (!(pkg.scripts as Record<string, string> | undefined)?.test?.includes("test/*.test.ts")) {
		problems.push("scripts.test must run test/*.test.ts");
	}
	return problems.map((message) => ({ file: "package.json", rule: "package", message }));
}

/** The commands of a script, each as its words. Knows quotes and comments, and nothing more. */
function shellCommands(script: string): string[][] {
	return script
		.split(/\r?\n/)
		.filter((line) => line.trim() && !line.trim().startsWith("#"))
		.map((line) =>
			(line.match(/(?:'[^']*'|"[^"]*"|[^\s'"])+/g) ?? []).map((word) =>
				word.replace(/'([^']*)'|"([^"]*)"/g, "$1$2"),
			),
		);
}

function readTexts(root: string, files: string[]): Map<string, string> {
	return new Map(
		files
			.filter((file) => !file.endsWith(".png") && lstatSync(join(root, file)).isFile())
			.map((file) => [file, readFileSync(join(root, file), "utf8")]),
	);
}

function parseJson(text = ""): Record<string, unknown> | undefined {
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

const firstLine = (error: unknown) => (error as Error).message.split("\n")[0];
