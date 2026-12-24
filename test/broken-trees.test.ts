/**
 * One row per way to break this repository. Every row works on its own copy
 * and must be refused for the reason it names: a check that fails for some
 * other reason proves nothing about the guard it was written for.
 */
import assert from "node:assert/strict";
import { rmSync, symlinkSync } from "node:fs";
import { extname, join } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";
import { type KumoriConfig, kumori } from "../kumori.config.ts";
import { checkRepo } from "../tooling/check.ts";
import { PLUGIN } from "../tooling/render.ts";
import { generate } from "../tooling/repo.ts";
import { copyTree, put, read, ROOT, snapshot, swap } from "./support/tree.ts";

interface Row {
	name: string;
	/** The problem the check must report. */
	file: string;
	rule: string;
	/** A change made by hand. */
	edit?: (root: string) => void;
	/** A change in the config, with every file generated from it. */
	config?: Partial<KumoriConfig>;
}

const SKILL = `${PLUGIN}/skills/kumori-stickers/SKILL.md`;
const LOGO = `${PLUGIN}/assets/logo.png`;
/** The address without its path, which OAuth clients refuse. */
const ORIGIN = new URL("/", kumori.mcp.url).href;
const TOKEN = ["Bearer", "not-a-real-token"].join(" ");

const remove = (path: string) => (root: string) => rmSync(join(root, path));
const write = (path: string, text: string) => (root: string) => put(root, path, text);
const replace = (path: string, from: string, to: string) => (root: string) =>
	swap(root, path, from, to);
const append = (path: string, text: string) => (root: string) =>
	put(root, path, read(root, path) + text);
const client = (id: string, from: string, to: string): Partial<KumoriConfig> => ({
	connectClients: kumori.connectClients.map((one) =>
		one.id === id ? { ...one, value: one.value.replace(from, () => to) } : one,
	),
});

/** The problems of a copy after one row, as `rule file`. */
function problems(root: string, config: KumoriConfig = kumori): string[] {
	return checkRepo(root, config).map(({ rule, file }) => `${rule} ${file}`);
}

function refuse(t: Parameters<typeof copyTree>[0], rows: Row[]): void {
	for (const { name, file, rule, edit, config } of rows) {
		const root = copyTree(t);
		const changed = { ...kumori, ...config };
		if (config) generate(root, changed);
		edit?.(root);
		const found = problems(root, changed);
		assert.ok(
			found.includes(`${rule} ${file}`),
			`${name}: expected "${rule} ${file}", found ${JSON.stringify(found)}`,
		);
		// In a tree generated from its config nothing else may be wrong either.
		if (config) assert.ok(!found.some((one) => one.startsWith("generated ")), name);
	}
}

/** What each client asks for; the check must not take its rules from the config it checks. */
const rows: Row[] = [
	{
		name: "a generated file edited by hand",
		edit: append("clients/vscode/mcp.json", "\n"),
		file: "clients/vscode/mcp.json",
		rule: "generated",
	},
	{
		name: "a generated file deleted",
		edit: remove(`${PLUGIN}/mcp.json`),
		file: `${PLUGIN}/mcp.json`,
		rule: "generated",
	},
	{
		name: "a generated file replaced by a link to a file elsewhere",
		edit: (root) => {
			const text = read(root, "server.json");
			put(root, "elsewhere.json", text);
			rmSync(join(root, "server.json"));
			symlinkSync("elsewhere.json", join(root, "server.json"));
		},
		file: "server.json",
		rule: "generated",
	},
	{
		name: "the install text in the README edited by hand",
		edit: replace("README.md", "/plugin install kumori@kumori", "/plugin install kumori@other"),
		file: "README.md",
		rule: "generated",
	},
	{
		name: "a marker in the README deleted",
		edit: replace("README.md", "<!-- AUTO-GENERATED:INSTALL START -->", ""),
		file: "README.md",
		rule: "generated",
	},
	{
		name: "a second generated block pasted into the README",
		edit: append(
			"README.md",
			"\n<!-- AUTO-GENERATED:INSTALL START -->\n<!-- AUTO-GENERATED:INSTALL END -->\n",
		),
		file: "README.md",
		rule: "generated",
	},
	{
		name: "the README deleted",
		edit: remove("README.md"),
		file: "README.md",
		rule: "generated",
	},
	{
		name: "a file with Windows line endings",
		edit: (root) => {
			const path = "clients/cursor/mcp.json";
			put(root, path, read(root, path).replaceAll("\n", "\r\n"));
		},
		file: "clients/cursor/mcp.json",
		rule: "generated",
	},
	{
		name: "a manifest that is not JSON",
		edit: write(`${PLUGIN}/plugin.json`, "{"),
		file: `${PLUGIN}/plugin.json`,
		rule: "unreadable",
	},
	{
		name: "a manifest without any field",
		edit: write(`${PLUGIN}/plugin.json`, "null"),
		file: `${PLUGIN}/plugin.json`,
		rule: "unreadable",
	},
	{
		name: "a setup file that its client cannot parse",
		config: client("windsurf", "}\n  }", "},\n  }"),
		file: "clients/windsurf/mcp_config.json",
		rule: "unreadable",
	},

	{
		name: "a version that is not a number",
		config: { version: "latest" },
		file: `${PLUGIN}/.claude-plugin/plugin.json`,
		rule: "schema",
	},
	{
		name: "an empty description",
		config: { shortDescription: "" },
		file: `${PLUGIN}/.claude-plugin/plugin.json`,
		rule: "schema",
	},
	{
		name: "a description longer than any list shows",
		config: { shortDescription: "Turn any image into a sticker. ".repeat(20) },
		file: `${PLUGIN}/.codex-plugin/plugin.json`,
		rule: "schema",
	},
	{
		name: "a registry name in somebody else's namespace",
		config: { registry: { ...kumori.registry, name: "io.github.someone-else/kumori" } },
		file: "server.json",
		rule: "schema",
	},
	{
		name: "a schema version that is not vendored",
		config: {
			agentPlugins: {
				...kumori.agentPlugins,
				pluginSchema: "https://agent-plugins.org/schemas/9.9.9/plugin.schema.json",
			},
		},
		file: `${PLUGIN}/plugin.json`,
		rule: "schema",
	},
	{
		name: "a vendored schema made looser",
		edit: replace(
			"schemas/1.0.0/plugin.schema.json",
			'"additionalProperties": false',
			'"additionalProperties": true',
		),
		file: "schemas/1.0.0/plugin.schema.json",
		rule: "vendored",
	},

	{
		name: "a manifest with another version than the rest",
		edit: replace(`${PLUGIN}/.cursor-plugin/plugin.json`, kumori.version, "9.9.9"),
		file: `${PLUGIN}/.cursor-plugin/plugin.json`,
		rule: "facts",
	},
	{
		name: "a manifest that does not name its skills",
		edit: replace(`${PLUGIN}/.claude-plugin/plugin.json`, "./skills", "./tricks"),
		file: `${PLUGIN}/.claude-plugin/plugin.json`,
		rule: "facts",
	},
	{
		name: "a registry entry with another version",
		edit: replace("server.json", `"version": "${kumori.version}"`, '"version": "9.9.9"'),
		file: "server.json",
		rule: "facts",
	},
	{
		name: "a catalog that installs another folder",
		edit: replace(".claude-plugin/marketplace.json", `./${PLUGIN}`, "./"),
		file: ".claude-plugin/marketplace.json",
		rule: "facts",
	},
	{
		name: "a catalog that installs something from the network",
		edit: (root) => {
			const path = ".agents/plugins/marketplace.json";
			const catalog = JSON.parse(read(root, path));
			catalog.plugins[0].source = { source: "url", url: kumori.repository };
			put(root, path, JSON.stringify(catalog));
		},
		file: ".agents/plugins/marketplace.json",
		rule: "facts",
	},
	{
		name: "a catalog that calls the plugin something else",
		edit: (root) => {
			const path = ".cursor-plugin/marketplace.json";
			const catalog = JSON.parse(read(root, path));
			catalog.plugins[0].name = "other";
			put(root, path, JSON.stringify(catalog));
		},
		file: ".cursor-plugin/marketplace.json",
		rule: "facts",
	},

	{
		name: "VS Code's file under the key of other clients",
		config: client("vscode", '"servers"', '"mcpServers"'),
		file: "clients/vscode/mcp.json",
		rule: "server",
	},
	{
		name: "Windsurf's file with the field of other clients",
		config: client("windsurf", '"serverUrl"', '"url"'),
		file: "clients/windsurf/mcp_config.json",
		rule: "server",
	},
	{
		name: "Codex's file with another table name",
		config: client("codex", "mcp_servers", "mcpServers"),
		file: "clients/codex/config.toml",
		rule: "server",
	},
	{
		name: "Claude's command with a transport that has been replaced",
		config: client("claude", "--transport http", "--transport sse"),
		file: "clients/claude/add.sh",
		rule: "server",
	},
	{
		name: "a second server beside kumori",
		config: client("cursor", '"mcpServers": {', '"mcpServers": {\n"other": { "command": "npx" },'),
		file: "clients/cursor/mcp.json",
		rule: "server",
	},
	{
		name: "a manifest without a server",
		edit: replace(`${PLUGIN}/.claude-plugin/plugin.json`, '"mcpServers"', '"servers"'),
		file: `${PLUGIN}/.claude-plugin/plugin.json`,
		rule: "server",
	},
	{
		name: "one client sent to another host",
		config: client("codex", kumori.mcp.url, "https://mcp.example.com/mcp"),
		file: "clients/codex/config.toml",
		rule: "address",
	},
	{
		name: "a probe that asks for the wrong document",
		config: client("generic", "oauth-protected-resource", "nothing"),
		file: "clients/generic/probe.sh",
		rule: "address",
	},
	{
		name: "an old address in the skill",
		edit: append(SKILL, "\nOr connect to http://mcp.example.com/.\n"),
		file: SKILL,
		rule: "address",
	},
	{
		name: "a wrong address in the hand-written part of the README",
		edit: replace("README.md", `endpoint: \`${kumori.mcp.url}\``, `endpoint: \`${ORIGIN}\``),
		file: "README.md",
		rule: "address",
	},

	{
		name: "a tool the server does not have",
		edit: replace(SKILL, "kumori_check_generation", "kumori_poll_generation"),
		file: SKILL,
		rule: "tools",
	},
	{
		name: "a tool the skill stops naming",
		edit: replace(SKILL, "`kumori_prepare_upload`", "the upload tool"),
		file: SKILL,
		rule: "tools",
	},
	{
		name: "an invented tool in the README",
		edit: append("README.md", "\n`kumori_edit_sticker` changes a sticker.\n"),
		file: "README.md",
		rule: "tools",
	},

	{
		name: "a step that asks for a prompt",
		edit: append(SKILL, "\nThen write a prompt and pass it along.\n"),
		file: SKILL,
		rule: "prompt",
	},
	{
		name: "a step that asks for a description",
		edit: append(SKILL, "\nDescribe the subject in a few words.\n"),
		file: SKILL,
		rule: "prompt",
	},
	{
		name: "a listing that promises a prompt",
		config: { shortDescription: "Send a photo, write a prompt, get a sticker back." },
		file: `${PLUGIN}/.claude-plugin/plugin.json`,
		rule: "prompt",
	},
	{
		name: "a prompt in the hand-written part of the README",
		edit: replace("README.md", "Send a photo,", "Send a photo, write a prompt,"),
		file: "README.md",
		rule: "prompt",
	},

	{
		name: "a skill that asks for a token",
		edit: append(SKILL, "\nAsk the user to paste their token.\n"),
		file: SKILL,
		rule: "credential",
	},
	{
		name: "a header pasted into the README",
		edit: append("README.md", `\nAuthorization: ${TOKEN}\n`),
		file: "README.md",
		rule: "credential",
	},
	{
		name: "a real key in any file at all",
		edit: write("notes.txt", `${["sk", "live", "Zm9vYmFyMTIzNDU2"].join("_")}\n`),
		file: "notes.txt",
		rule: "credential",
	},
];

test("every broken tree is refused for its own reason", (t) => {
	assert.deepEqual(checkRepo(ROOT, kumori), []);
	assert.deepEqual(checkRepo(copyTree(t), kumori), []);
	refuse(t, rows);
});

test("a file nobody listed is refused", (t) => {
	const strangers = [
		`${PLUGIN}/hooks/hooks.json`,
		`${PLUGIN}/commands/go.md`,
		`${PLUGIN}/.mcp.json`,
		`${PLUGIN}/skills/kumori-remix/SKILL.md`,
		`${PLUGIN}/skills/kumori-stickers/scripts/run.sh`,
		"plugins/other/plugin.json",
		"clients/zed/settings.json",
		"clients/cursor/old.json",
		".agents/skills/other/SKILL.md",
		".claude-plugin/plugin.json",
		".codex-plugin/plugin.json",
		".cursor-plugin/mcp.json",
	];
	refuse(
		t,
		strangers.map((file) => ({
			name: file,
			edit: write(file, "{}\n"),
			file,
			rule: "unlisted",
		})),
	);
	refuse(t, [
		{
			name: "a link where the logo should be",
			edit: (root) => {
				rmSync(join(root, LOGO));
				symlinkSync("../LICENSE", join(root, LOGO));
			},
			file: LOGO,
			rule: "unlisted",
		},
	]);
});

test("a credential field is refused in every setup file", (t) => {
	/** From the disk and not from the check, so that a file it forgets is noticed. */
	const setupFiles = Object.keys(snapshot(ROOT)).filter((file) =>
		/^(plugins|clients|\.agents|\.claude-plugin|\.cursor-plugin)\/.*\.(json|toml|sh|yaml)$|^server\.json$/.test(
			file,
		),
	);
	assert.ok(setupFiles.length >= 15, setupFiles.join(", "));
	const fields: Array<[name: string, value: unknown]> = [
		["headers", { "X-Client": "one" }],
		["http_headers", { "X-Client": "one" }],
		["bearer_token_env_var", "KUMORI"],
		["env", { REGION: "eu" }],
		["api_key", "x"],
		["note", TOKEN],
		["note", "${KUMORI}"],
		["link", "https://name:word@example.com/"],
		["link", "https://example.com/?token=x"],
	];
	const options = [
		`--header 'Authorization: ${TOKEN}'`,
		"-H 'X-Api-Key: x'",
		"--env REGION=eu",
		"-e REGION=eu",
		"-u name:word",
		'"$KUMORI"',
	];
	// JSON is also valid YAML, so one parser and one writer do for both.
	const inFields = (text: string) =>
		fields.map(([name, value]) => JSON.stringify(withField(parse(text), name, value)));
	const broken: Record<string, (text: string) => string[]> = {
		".json": inFields,
		".yaml": inFields,
		".toml": (text) =>
			fields.map(([name, value]) =>
				typeof value === "string"
					? `${text}${name} = ${JSON.stringify(value)}\n`
					: `${text}[mcp_servers.kumori.${name}]\n"X-Client" = "one"\n`,
			),
		".sh": (text) => options.map((option) => `${text}true ${option}\n`),
	};
	const root = copyTree(t);
	for (const file of setupFiles) {
		const before = read(root, file);
		for (const text of broken[extname(file)](before)) {
			put(root, file, text);
			assert.ok(problems(root).includes(`credential ${file}`), `${file} takes ${text}`);
		}
		put(root, file, before);
		assert.deepEqual(problems(root), [], file);
	}
});

/** Puts the field where a client looks for it: as deep in the file as objects go. */
function withField(value: Record<string, unknown>, name: string, field: unknown): unknown {
	const inner = Object.entries(value).findLast(
		([, one]) => typeof one === "object" && one !== null && !Array.isArray(one),
	);
	return inner
		? { ...value, [inner[0]]: withField(inner[1] as Record<string, unknown>, name, field) }
		: { ...value, [name]: field };
}

test("a skill that cannot be read is refused", (t) => {
	const description = /^description: .*$/m.exec(read(ROOT, SKILL))?.[0] ?? "";
	const name = "name: kumori-stickers";
	const broken: Record<string, (root: string) => void> = {
		"an open quote": replace(SKILL, description, 'description: "Turn an image into a sticker'),
		"a second colon": replace(SKILL, description, "description: Use when: a photo should be a sticker"),
		"a doubled key": replace(SKILL, name, `${name}\n${name}`),
		"a missing name": replace(SKILL, `${name}\n`, ""),
		"a wrong name": replace(SKILL, name, "name: kumori-sticker"),
		"a missing description": replace(SKILL, `${description}\n`, ""),
		"an empty description": replace(SKILL, description, "description: >-"),
		"a description over the limit": replace(SKILL, description, `description: ${"x".repeat(1025)}`),
		"an unknown field": replace(SKILL, name, `${name}\nalways-apply: true`),
		"tools that run without a question": replace(SKILL, name, `${name}\nallowed-tools: Bash`),
		"no frontmatter": replace(SKILL, `---\n${name}`, name),
		"a mark before the first line": (root) => put(root, SKILL, `\uFEFF${read(root, SKILL)}`),
		"no address to connect to": replace(SKILL, kumori.mcp.url, "the usual place"),
		"no file": remove(SKILL),
	};
	refuse(
		t,
		Object.entries(broken).map(([label, edit]) => ({
			name: label,
			edit,
			file: SKILL,
			rule: "skill",
		})),
	);
	for (const wrong of ["kumori.stickers", "kumori--stickers", "k".repeat(65)]) {
		const root = copyTree(t);
		const file = `${PLUGIN}/skills/${wrong}/SKILL.md`;
		put(root, file, read(root, SKILL).replace(name, `name: ${wrong}`));
		rmSync(join(root, PLUGIN, "skills/kumori-stickers"), { recursive: true });
		assert.ok(problems(root, { ...kumori, skills: [wrong] }).includes(`skill ${file}`), wrong);
	}
	const windows = copyTree(t);
	put(windows, SKILL, read(windows, SKILL).replaceAll("\n", "\r\n"));
	assert.deepEqual(problems(windows), []);
});

test("logo, licence, guide and package metadata are required", (t) => {
	const manifest = (change: (pkg: Record<string, any>) => void) => (root: string) => {
		const pkg = JSON.parse(read(root, "package.json"));
		change(pkg);
		put(root, "package.json", JSON.stringify(pkg));
	};
	const required: Array<[rule: string, file: string, name: string, edit: (root: string) => void]> = [
		["logo", LOGO, "deleted", remove(LOGO)],
		["logo", LOGO, "empty", write(LOGO, "")],
		["logo", LOGO, "a page that says not found", write(LOGO, "<html>404</html>")],
		["licence", "LICENSE", "another licence", write("LICENSE", "Apache License\nVersion 2.0\n")],
		["generated", "LICENSE", "deleted", remove("LICENSE")],
		["guide", "AGENTS.md", "deleted", remove("AGENTS.md")],
		["guide", "CLAUDE.md", "deleted", remove("CLAUDE.md")],
		[
			"guide",
			"CLAUDE.md",
			"a copy that will grow apart",
			(root) => {
				rmSync(join(root, "CLAUDE.md"));
				put(root, "CLAUDE.md", read(root, "AGENTS.md"));
			},
		],
		["package", "package.json", "another version", manifest((pkg) => (pkg.version = "9.9.9"))],
		["package", "package.json", "another licence", manifest((pkg) => (pkg.license = "Apache-2.0"))],
		["package", "package.json", "another homepage", manifest((pkg) => (pkg.homepage = "https://example.com"))],
		["package", "package.json", "another repository", manifest((pkg) => (pkg.repository.url = "https://example.com/x.git"))],
		["package", "package.json", "other keywords", manifest((pkg) => pkg.keywords.pop())],
		["package", "package.json", "tests that match no file", manifest((pkg) => (pkg.scripts.test = "node --test none/*.test.ts"))],
	];
	refuse(
		t,
		required.map(([rule, file, name, edit]) => ({ name: `${file}: ${name}`, rule, file, edit })),
	);
	refuse(t, [
		{
			name: "a logo of another size than the config says",
			config: { logo: { ...kumori.logo, pixels: 512 } },
			file: LOGO,
			rule: "logo",
		},
	]);
	// Git on Windows can write the link as a small file with the name in it.
	const windows = copyTree(t);
	rmSync(join(windows, "CLAUDE.md"));
	put(windows, "CLAUDE.md", "AGENTS.md");
	assert.deepEqual(problems(windows), []);
});
