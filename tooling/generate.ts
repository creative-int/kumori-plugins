/**
 * Emit every kumori install adapter from the single canonical config.
 *
 *   pnpm generate          # write all generated files
 *   pnpm generate --check  # fail if generated files are stale
 *   pnpm generate --help   # print usage
 *
 * Generated files (never hand-edit): plugin.json, mcp.json, .mcp.json,
 * .agents/plugins/marketplace.json, .claude-plugin/*, .codex-plugin/*,
 * .cursor-plugin/*, clients/*, server.json, and the README install block.
 *
 * plugin.json and mcp.json are the portable Agent Plugins 1.0.0 layout
 * (https://agent-plugins.org) - the vendor-neutral core any conformant
 * client can load directly. The dot-prefixed manifests are the
 * client-native fan-out for clients that predate the standard.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { kumori } from "../kumori.config.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");
const HELP = process.argv.includes("--help") || process.argv.includes("-h");
const repoGit = `${kumori.repository}.git`;
const author = { name: kumori.owner.name, email: kumori.owner.email };

const json = (value: unknown) => `${JSON.stringify(value, null, "\t")}\n`;

if (HELP) {
	console.log(`Usage: pnpm generate [--check]

Generate kumori plugin manifests from kumori.config.ts.

Options:
  --check   fail when generated files or the README install block are stale
  --help    show this help text
`);
	process.exit(0);
}

/** Per-client install instructions rendered into the README. */
export const installClients = [
	...kumori.connectClients.map((client) => ({
		id: client.id,
		label: client.label,
		blurb:
			client.id === "generic"
				? "For any MCP client that speaks Streamable HTTP with OAuth. Probe the endpoint and its authorization metadata; the client completes the kumori-owned OAuth flow interactively."
				: `Copy this kumori setup to \`${client.detail}\`. OAuth-capable clients authorize on first use; call \`kumori_get_info\` after connecting.`,
		language:
			client.id === "codex"
				? "toml"
				: client.id === "claude" || client.id === "generic"
					? "sh"
					: "json",
		steps: [client.value],
	})),
	{
		id: "skills",
		label: "Any agent (npx skills)",
		blurb:
			"Install the kumori sticker skill. This does not connect MCP by itself; also use one of the client setup paths above unless your agent already has the kumori plugin.",
		language: "sh",
		steps: [`npx skills add ${slug()}`],
	},
	{
		id: "claude-code",
		label: "Claude Code (plugin)",
		blurb:
			"Add the marketplace and install the kumori plugin. Call `kumori_get_info` and complete the kumori-owned OAuth flow when Claude prompts.",
		language: "sh",
		steps: [
			`/plugin marketplace add ${slug()}`,
			`/plugin install ${kumori.name}@${kumori.name}`,
		],
	},
	{
		id: "codex",
		label: "Codex (plugin)",
		blurb:
			"Add this repository as a Codex plugin marketplace, install kumori with `codex plugin add`, then call `kumori_get_info` and complete OAuth.",
		language: "sh",
		steps: [
			`codex plugin marketplace add ${slug()}`,
			`codex plugin add ${kumori.name}@${kumori.name}`,
		],
	},
	{
		id: "cursor",
		label: "Cursor (plugin)",
		blurb:
			"Install kumori from the Cursor plugin marketplace, then call `kumori_get_info` and complete OAuth when Cursor prompts.",
		language: "sh",
		steps: [`Cursor → Settings → Plugins → Add marketplace → ${slug()}`],
	},
] as const;

function slug() {
	return kumori.repository.replace("https://github.com/", "");
}

function toolSummary() {
	return kumori.tools.map((tool) => ({
		name: tool.name,
		description: tool.description,
	}));
}

function skillSummary() {
	return kumori.skills.map((skill) => ({
		name: skill.name,
		description: skill.description,
	}));
}

function pluginMetadata() {
	return {
		repoProfile: "agent-plugin-companion",
		companionOf: "kumori",
		grammar: "image + style in → sticker out. No prompts.",
		tools: toolSummary(),
		oauthScopes: kumori.oauthScopes,
		skills: skillSummary(),
		auth: kumori.auth.note,
		mcp: {
			id: kumori.mcp.id,
			url: kumori.mcp.url,
			transport: kumori.mcp.transport,
		},
	};
}

const codexMarketplace = {
	name: kumori.name,
	interface: { displayName: kumori.displayName },
	plugins: [
		{
			name: kumori.name,
			source: {
				source: kumori.codex.marketplace.source,
				url: repoGit,
				ref: kumori.codex.marketplace.ref,
			},
			policy: kumori.codex.marketplace.policy,
			category: kumori.category,
		},
	],
};

const files: Record<string, string> = {
	// --- Agent Plugins 1.0.0 portable core (closed schemas; exactly these fields)
	"plugin.json": json({
		$schema: kumori.agentPlugins.pluginSchema,
		name: kumori.name,
		version: kumori.version,
		description: kumori.shortDescription,
		author: { ...author, url: kumori.homepage },
		homepage: kumori.homepage,
		repository: kumori.repository,
		license: kumori.license,
		keywords: kumori.keywords,
	}),
	"mcp.json": json({
		$schema: kumori.agentPlugins.mcpSchema,
		mcpServers: {
			[kumori.mcp.id]: {
				type: kumori.mcp.transport,
				url: kumori.mcp.url,
			},
		},
	}),

	// --- Client-native fan-out
	".mcp.json": json({
		mcpServers: {
			[kumori.mcp.id]: {
				type: kumori.mcp.type,
				url: kumori.mcp.url,
				transport: kumori.mcp.transport,
			},
		},
	}),

	".claude-plugin/plugin.json": json({
		name: kumori.name,
		version: kumori.version,
		description: kumori.shortDescription,
		author,
		homepage: kumori.homepage,
		repository: repoGit,
		license: kumori.license,
		keywords: kumori.keywords,
		displayName: kumori.displayName,
		skills: "./skills",
		mcpServers: "./.mcp.json",
		metadata: pluginMetadata(),
	}),
	".claude-plugin/marketplace.json": json({
		name: kumori.name,
		owner: author,
		metadata: { description: kumori.shortDescription },
		plugins: [
			{
				name: kumori.name,
				displayName: kumori.displayName,
				source: "./",
				description: kumori.shortDescription,
				metadata: pluginMetadata(),
			},
		],
	}),

	".codex-plugin/plugin.json": json({
		name: kumori.name,
		version: kumori.version,
		description: kumori.shortDescription,
		author,
		homepage: kumori.homepage,
		repository: repoGit,
		license: kumori.license,
		keywords: kumori.keywords,
		skills: "./skills",
		mcpServers: "./.mcp.json",
		interface: {
			displayName: kumori.displayName,
			shortDescription: kumori.shortDescription,
			longDescription: kumori.longDescription,
			developerName: kumori.owner.name,
			category: kumori.category,
			capabilities: ["Remote MCP", "Image transformation", "Stickers"],
			websiteURL: kumori.homepage,
			defaultPrompt: [
				"Turn this photo into a kumori sticker.",
				"List the kumori styles and pick one for this image.",
				"Check how many kumori credits I have left.",
			],
			logo: kumori.logo,
		},
	}),
	".agents/plugins/marketplace.json": json(codexMarketplace),

	".cursor-plugin/plugin.json": json({
		name: kumori.name,
		version: kumori.version,
		description: kumori.shortDescription,
		author,
		homepage: kumori.homepage,
		repository: repoGit,
		license: kumori.license,
		keywords: kumori.keywords,
		displayName: kumori.displayName,
		logo: kumori.logo.replace("./", ""),
		skills: "./skills",
		mcpServers: "./.mcp.json",
		metadata: pluginMetadata(),
	}),
	".cursor-plugin/marketplace.json": json({
		name: kumori.name,
		owner: author,
		metadata: {
			description: kumori.shortDescription,
			...pluginMetadata(),
		},
		plugins: [
			{ name: kumori.name, source: ".", description: kumori.shortDescription },
		],
	}),

	"server.json": json({
		$schema:
			"https://static.modelcontextprotocol.io/schemas/2025-09-29/server.schema.json",
		name: kumori.registryName,
		description: kumori.shortDescription,
		version: kumori.version,
		repository: { url: kumori.repository, source: "github" },
		remotes: [{ type: kumori.mcp.transport, url: kumori.mcp.url }],
	}),
	...Object.fromEntries(
		kumori.connectClients.map((client) => [
			`clients/${client.id}/${clientFilename(client.id)}`,
			`${client.value}\n`,
		]),
	),
};

function clientFilename(id: (typeof kumori.connectClients)[number]["id"]) {
	switch (id) {
		case "codex":
			return "config.toml";
		case "claude":
			return "add.sh";
		case "cursor":
			return "mcp.json";
		case "windsurf":
			return "mcp_config.json";
		case "vscode":
			return "mcp.json";
		case "generic":
			return "probe.sh";
	}
}

function readmeInstallBlock() {
	const lines = installClients.map((client) => {
		const body = [`\`\`\`${client.language}`, ...client.steps, "```"].join(
			"\n",
		);
		return `### ${client.label}\n\n${client.blurb}\n\n${body}`;
	});
	lines.push(`### Agent Plugins (portable)

Any client that implements the [Agent Plugins specification](https://agent-plugins.org) can load this repository directly as a plugin: \`plugin.json\` is the portable manifest, \`mcp.json\` declares the remote MCP server, and \`skills/\` holds the sticker skill. No client-specific setup is required.

### Quickstart: authorize and make a sticker

Every install path converges on the same remote MCP server and kumori-owned OAuth flow:

1. Call \`kumori_get_info\`. OAuth-capable clients open the kumori authorization flow on first use; the connection requests \`${kumori.oauthScopes.join(" ")}\`. The response carries your credit balance and a compact style catalog.
2. Pick ONE style slug — from \`kumori_get_info\` or the full \`kumori_list_filters\` catalog. The style is the only creative decision; there is no prompt.
3. Call \`kumori_generate_image\` with \`filter_slug\` plus exactly one image source: \`input_image_url\` (preferred when the image has any URL), \`input_image_data\` (base64, up to 4MB), or \`input_key\` (from \`kumori_prepare_upload\`, for large local files).
4. Poll \`kumori_check_generation\` every 2-3 seconds until \`completed\` (typical generation: 45-60s), or pass \`wait=true\` to block.
5. Deliver the result: save \`image_url\` when your client has a filesystem, and share \`share_url\` — the public page for the finished sticker.

Each generation spends one credit; failed generations refund automatically.`);
	return lines.join("\n\n");
}

const START = "<!-- AUTO-GENERATED:INSTALL START -->";
const END = "<!-- AUTO-GENERATED:INSTALL END -->";

function applyReadme(current: string): string {
	const block = `${START}\n\n${readmeInstallBlock()}\n\n${END}`;
	const re = new RegExp(`${START}[\\s\\S]*?${END}`);
	if (!re.test(current)) {
		throw new Error("README is missing the AUTO-GENERATED:INSTALL markers.");
	}
	return current.replace(re, block);
}

let stale = 0;
const report = (rel: string) => {
	console.log(`${CHECK ? "stale" : "wrote"}: ${rel}`);
	stale += 1;
};

for (const [rel, content] of Object.entries(files)) {
	const path = join(ROOT, rel);
	const existing = safeRead(path);
	if (existing === content) continue;
	if (CHECK) report(rel);
	else {
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, content);
		report(rel);
	}
}

{
	const path = join(ROOT, "README.md");
	const current = safeRead(path);
	if (current !== null) {
		const next = applyReadme(current);
		if (next !== current) {
			if (CHECK) report("README.md (install block)");
			else {
				writeFileSync(path, next);
				report("README.md (install block)");
			}
		}
	}
}

function safeRead(path: string): string | null {
	try {
		return readFileSync(path, "utf8");
	} catch {
		return null;
	}
}

if (CHECK && stale > 0) {
	console.error(
		`\n${stale} generated file(s) are stale. Run \`pnpm generate\` and commit.`,
	);
	process.exit(1);
}

console.log(
	CHECK ? "generated files are up to date." : "generated all adapters.",
);
