/**
 * Deterministic smoke for the kumori plugin companion repo.
 *
 * Validates the generated Agent Plugins 1.0.0 portable files against the
 * closed rules of the specification (spec/1.0.0 §5, §7.2), the client-native
 * manifests, cross-file URL/version consistency, and skill frontmatter.
 * No token or network access is required.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { kumori } from "../kumori.config.ts";

const HELP = process.argv.includes("--help") || process.argv.includes("-h");

if (HELP) {
	console.log(`Usage: pnpm smoke

Validates generated kumori plugin manifests, Agent Plugins 1.0.0 conformance,
and skill frontmatter. No token is required.
`);
	process.exit(0);
}

const ROOT = join(import.meta.dirname, "..");

// Spec §5.5: 1-64 chars, lowercase alphanumeric + hyphen + period,
// alphanumeric ends, no -- or .. runs.
const PLUGIN_NAME_RE = /^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;

try {
	checkPortablePluginManifest();
	checkPortableMcpConfig();
	checkVendoredSchemas();
	checkClientManifests();
	checkClientSnippets();
	checkSkillFrontmatter();
	checkVersionConsistency();
	console.log(
		`kumori plugin smoke OK: Agent Plugins 1.0.0 portable core, ${kumori.tools.length} tools, ${kumori.skills.length} skill(s), ${kumori.connectClients.length} client setups.`,
	);
} catch (error) {
	console.error(`kumori plugin smoke failed: ${(error as Error).message}`);
	process.exit(1);
}

function readJson(rel: string): Record<string, unknown> {
	const path = join(ROOT, rel);
	assert(existsSync(path), `${rel} is missing — run pnpm generate`);
	return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
}

/** plugin.json must satisfy the closed manifest schema (spec §5). */
function checkPortablePluginManifest() {
	const manifest = readJson("plugin.json");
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
		manifest.$schema === kumori.agentPlugins.pluginSchema,
		"plugin.json $schema must be the canonical 1.0.0 identifier",
	);
	const name = manifest.name;
	assert(typeof name === "string" && name.length >= 1 && name.length <= 64,
		"plugin.json name must be a 1-64 char string");
	assert(
		PLUGIN_NAME_RE.test(name as string),
		`plugin.json name '${String(name)}' violates spec §5.5 naming constraints`,
	);
	assert(name === kumori.name, "plugin.json name must match the config");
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
function checkPortableMcpConfig() {
	const config = readJson("mcp.json");
	assert(
		JSON.stringify(Object.keys(config).sort()) ===
			JSON.stringify(["$schema", "mcpServers"]),
		"mcp.json must contain exactly $schema and mcpServers",
	);
	assert(
		config.$schema === kumori.agentPlugins.mcpSchema,
		"mcp.json $schema must be the canonical 1.0.0 identifier",
	);
	const servers = config.mcpServers as Record<string, Record<string, unknown>>;
	const entries = Object.entries(servers);
	assert(entries.length === 1, "mcp.json must declare exactly one server");
	const [id, server] = entries[0];
	assert(id === kumori.mcp.id, `mcp.json server id must be '${kumori.mcp.id}'`);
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
	assert(server.url === kumori.mcp.url, "mcp.json url must match the config");
}

/** The vendored official schemas must match the identifiers we reference. */
function checkVendoredSchemas() {
	const plugin = readJson("schemas/1.0.0/plugin.schema.json");
	const mcp = readJson("schemas/1.0.0/mcp.schema.json");
	assert(
		plugin.$id === kumori.agentPlugins.pluginSchema,
		"vendored plugin.schema.json $id drifted from the referenced identifier",
	);
	assert(
		mcp.$id === kumori.agentPlugins.mcpSchema,
		"vendored mcp.schema.json $id drifted from the referenced identifier",
	);
}

/** Client-native manifests must agree with the config. */
function checkClientManifests() {
	for (const rel of [
		".claude-plugin/plugin.json",
		".codex-plugin/plugin.json",
		".cursor-plugin/plugin.json",
	]) {
		const manifest = readJson(rel);
		assert(manifest.name === kumori.name, `${rel} name drifted`);
		assert(manifest.version === kumori.version, `${rel} version drifted`);
		assert(manifest.skills === "./skills", `${rel} must point at ./skills`);
		assert(
			manifest.mcpServers === "./.mcp.json",
			`${rel} must point at ./.mcp.json`,
		);
	}
	const dotMcp = readJson(".mcp.json");
	const servers = dotMcp.mcpServers as Record<string, Record<string, unknown>>;
	assert(
		servers[kumori.mcp.id]?.url === kumori.mcp.url,
		".mcp.json url drifted from the config",
	);
	const registry = readJson("server.json");
	const remotes = registry.remotes as Array<Record<string, unknown>>;
	assert(
		remotes.length === 1 && remotes[0].url === kumori.mcp.url,
		"server.json remote url drifted from the config",
	);
}

/** Per-client setup snippets must exist and match the config verbatim. */
function checkClientSnippets() {
	const filenames: Record<string, string> = {
		codex: "config.toml",
		claude: "add.sh",
		cursor: "mcp.json",
		windsurf: "mcp_config.json",
		vscode: "mcp.json",
		generic: "probe.sh",
	};
	for (const client of kumori.connectClients) {
		const rel = `clients/${client.id}/${filenames[client.id]}`;
		assert(existsSync(join(ROOT, rel)), `${rel} is missing`);
		assert(
			readFileSync(join(ROOT, rel), "utf8").trim() === client.value.trim(),
			`${rel} drifted from kumori.config.ts`,
		);
		assert(
			client.value.includes(kumori.mcp.url),
			`clients/${client.id} snippet must reference the MCP url`,
		);
	}
}

/** Skills must exist with conformant frontmatter matching the config. */
function checkSkillFrontmatter() {
	for (const skill of kumori.skills) {
		const rel = `skills/${skill.name}/SKILL.md`;
		const path = join(ROOT, rel);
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
			raw.includes(kumori.mcp.url),
			`${rel} must reference the MCP endpoint`,
		);
	}
}

/** One version everywhere: config, package.json, portable + native manifests. */
function checkVersionConsistency() {
	const pkg = readJson("package.json");
	assert(
		pkg.version === kumori.version,
		"package.json version drifted from kumori.config.ts",
	);
	const portable = readJson("plugin.json");
	assert(portable.version === kumori.version, "plugin.json version drifted");
	const registry = readJson("server.json");
	assert(registry.version === kumori.version, "server.json version drifted");
}

function assert(condition: boolean, message: string): asserts condition {
	if (!condition) {
		throw new Error(message);
	}
}
