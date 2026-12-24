/**
 * Checks the repository in `root` and returns what is wrong with it. Nothing
 * here prints or exits, so tests can point it at a broken copy.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { KumoriConfig } from "../kumori.config.ts";
import { PLUGIN } from "./render.ts";

export interface Problem {
	file: string;
	rule: string;
	message: string;
}

// Spec §5.5: 1-64 chars, lowercase alphanumeric + hyphen + period,
// alphanumeric ends, no -- or .. runs.
const PLUGIN_NAME_RE = /^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;

const RULES = [
	checkPortablePluginManifest,
	checkPortableMcpConfig,
	checkVendoredSchemas,
	checkClientManifests,
	checkClientSnippets,
	checkSkillFrontmatter,
	checkVersionConsistency,
];

export function checkRepo(root: string, config: KumoriConfig): Problem[] {
	return RULES.flatMap((rule) => {
		try {
			rule(root, config);
			return [];
		} catch (error) {
			const message = (error as Error).message;
			return [{ file: message.split(" ")[0], rule: rule.name, message }];
		}
	});
}

function readJson(root: string, rel: string): Record<string, unknown> {
	const path = join(root, rel);
	assert(existsSync(path), `${rel} is missing — run pnpm generate`);
	return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
}

/** plugin.json must satisfy the closed manifest schema (spec §5). */
function checkPortablePluginManifest(root: string, config: KumoriConfig) {
	const manifest = readJson(root, `${PLUGIN}/plugin.json`);
	const allowed = [
		"$schema",
		"name",
		"version",
		"description",
		"author",
		"homepage",
		"repository",
		"license",
		"keywords",
		"extensions",
	];
	for (const key of Object.keys(manifest)) {
		assert(allowed.includes(key), `plugin.json has unknown field '${key}'`);
	}
	assert(
		manifest.$schema === config.agentPlugins.pluginSchema,
		"plugin.json $schema must be the canonical 1.0.0 identifier",
	);
	const name = manifest.name;
	assert(typeof name === "string" && name.length >= 1 && name.length <= 64,
		"plugin.json name must be a 1-64 char string");
	assert(
		PLUGIN_NAME_RE.test(name as string),
		`plugin.json name '${String(name)}' violates spec §5.5 naming constraints`,
	);
	assert(name === config.name, "plugin.json name must match the config");
	const authorValue = manifest.author as Record<string, unknown> | undefined;
	if (authorValue) {
		for (const key of Object.keys(authorValue)) {
			assert(
				["name", "email", "url"].includes(key),
				`plugin.json author has unknown field '${key}'`,
			);
			assert(
				typeof authorValue[key] === "string",
				`plugin.json author.${key} must be a string`,
			);
		}
	}
	if (manifest.keywords !== undefined) {
		assert(
			Array.isArray(manifest.keywords) &&
				(manifest.keywords as unknown[]).every((k) => typeof k === "string"),
			"plugin.json keywords must be an array of strings",
		);
	}
	for (const field of ["version", "description", "homepage", "repository", "license"]) {
		if (manifest[field] !== undefined) {
			assert(
				typeof manifest[field] === "string",
				`plugin.json ${field} must be a string`,
			);
		}
	}
}

/** mcp.json must satisfy the closed MCP configuration schema (spec §7.2.1). */
function checkPortableMcpConfig(root: string, config: KumoriConfig) {
	const mcp = readJson(root, `${PLUGIN}/mcp.json`);
	assert(
		JSON.stringify(Object.keys(mcp).sort()) ===
			JSON.stringify(["$schema", "mcpServers"]),
		"mcp.json must contain exactly $schema and mcpServers",
	);
	assert(
		mcp.$schema === config.agentPlugins.mcpSchema,
		"mcp.json $schema must be the canonical 1.0.0 identifier",
	);
	const servers = mcp.mcpServers as Record<string, Record<string, unknown>>;
	const entries = Object.entries(servers);
	assert(entries.length === 1, "mcp.json must declare exactly one server");
	const [id, server] = entries[0];
	assert(id === config.mcp.id, `mcp.json server id must be '${config.mcp.id}'`);
	assert(
		server.type === "streamable-http",
		"kumori's portable entry uses the streamable-http transport",
	);
	for (const key of Object.keys(server)) {
		assert(
			["type", "url", "headers"].includes(key),
			`mcp.json server has unknown field '${key}'`,
		);
	}
	const url = new URL(server.url as string);
	assert(url.protocol === "https:", "remote MCP url must be HTTPS");
	assert(
		url.username === "" && url.password === "" && url.hash === "",
		"remote MCP url must not carry user info or a fragment",
	);
	assert(
		server.headers === undefined,
		"kumori ships no configured headers — auth is client-owned OAuth",
	);
	assert(server.url === config.mcp.url, "mcp.json url must match the config");
}

/** The vendored official schemas must match the identifiers we reference. */
function checkVendoredSchemas(root: string, config: KumoriConfig) {
	const plugin = readJson(root, "schemas/1.0.0/plugin.schema.json");
	const mcp = readJson(root, "schemas/1.0.0/mcp.schema.json");
	assert(
		plugin.$id === config.agentPlugins.pluginSchema,
		"vendored plugin.schema.json $id drifted from the referenced identifier",
	);
	assert(
		mcp.$id === config.agentPlugins.mcpSchema,
		"vendored mcp.schema.json $id drifted from the referenced identifier",
	);
}

/** Every manifest agrees with the config and leads to the one server. */
function checkClientManifests(root: string, config: KumoriConfig) {
	const own = { [config.mcp.id]: { type: config.mcp.type, url: config.mcp.url } };
	const servers: Record<string, unknown> = {
		".claude-plugin/plugin.json": own,
		".codex-plugin/plugin.json": "./mcp.json",
		".cursor-plugin/plugin.json": own,
	};
	for (const [name, expected] of Object.entries(servers)) {
		const rel = `${PLUGIN}/${name}`;
		const manifest = readJson(root, rel);
		assert(manifest.name === config.name, `${rel} name drifted`);
		assert(manifest.version === config.version, `${rel} version drifted`);
		assert(manifest.skills === "./skills", `${rel} must point at ./skills`);
		assert(
			JSON.stringify(manifest.mcpServers) === JSON.stringify(expected),
			`${rel} must lead to the one kumori server`,
		);
	}
	const registry = readJson(root, "server.json");
	const remotes = registry.remotes as Array<Record<string, unknown>>;
	assert(
		remotes.length === 1 && remotes[0].url === config.mcp.url,
		"server.json remote url drifted from the config",
	);
}

/** Per-client setup snippets must exist and match the config verbatim. */
function checkClientSnippets(root: string, config: KumoriConfig) {
	const filenames: Record<string, string> = {
		codex: "config.toml",
		claude: "add.sh",
		cursor: "mcp.json",
		windsurf: "mcp_config.json",
		vscode: "mcp.json",
		generic: "probe.sh",
	};
	for (const client of config.connectClients) {
		const rel = `clients/${client.id}/${filenames[client.id]}`;
		assert(existsSync(join(root, rel)), `${rel} is missing`);
		assert(
			readFileSync(join(root, rel), "utf8").trim() === client.value.trim(),
			`${rel} drifted from kumori.config.ts`,
		);
		assert(
			client.value.includes(config.mcp.url),
			`clients/${client.id} snippet must reference the MCP url`,
		);
	}
}

/** Skills must exist with conformant frontmatter matching the config. */
function checkSkillFrontmatter(root: string, config: KumoriConfig) {
	for (const skill of config.skills) {
		const rel = `${PLUGIN}/skills/${skill.name}/SKILL.md`;
		const path = join(root, rel);
		assert(existsSync(path), `${rel} is missing`);
		const raw = readFileSync(path, "utf8");
		const match = raw.match(/^---\n([\s\S]*?)\n---\n/);
		assert(match !== null, `${rel} is missing frontmatter`);
		const frontmatter = match?.[1] ?? "";
		const nameLine = frontmatter.match(/^name:\s*(.+)$/m)?.[1]?.trim();
		const description = frontmatter
			.match(/^description:\s*(.+)$/m)?.[1]
			?.trim();
		assert(
			nameLine === skill.name,
			`${rel} frontmatter name must equal its directory name`,
		);
		assert(
			PLUGIN_NAME_RE.test(nameLine ?? ""),
			`${rel} skill name violates naming constraints`,
		);
		assert(
			typeof description === "string" && description.length > 0,
			`${rel} frontmatter must carry a description`,
		);
		assert(
			raw.includes(config.mcp.url),
			`${rel} must reference the MCP endpoint`,
		);
	}
}

/** One version everywhere: config, package.json, portable + native manifests. */
function checkVersionConsistency(root: string, config: KumoriConfig) {
	const pkg = readJson(root, "package.json");
	assert(
		pkg.version === config.version,
		"package.json version drifted from kumori.config.ts",
	);
	const portable = readJson(root, `${PLUGIN}/plugin.json`);
	assert(portable.version === config.version, "plugin.json version drifted");
	const registry = readJson(root, "server.json");
	assert(registry.version === config.version, "server.json version drifted");
}

function assert(condition: boolean, message: string): asserts condition {
	if (!condition) {
		throw new Error(message);
	}
}
