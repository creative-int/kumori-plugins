/**
 * Renders every generated file from the config. Pure: nothing here reads or
 * writes the disk, so a mistake shows up before the first file is touched.
 */
import { stringify } from "yaml";
import type { ConnectClientId, KumoriConfig } from "../kumori.config.ts";

/** The folder people install. Everything else in this repository stays here. */
export const PLUGIN = "plugins/kumori";

/** The hand-written files that generated text comes from or goes into. */
export interface Sources {
	readme: string;
	license: string;
}

const json = (value: unknown) => `${JSON.stringify(value, null, "\t")}\n`;

/** Every generated file with its content, by path from the repository root. */
export function render(
	config: KumoriConfig,
	sources: Sources,
): Map<string, string> {
	const { id, url } = config.mcp;
	const author = { name: config.owner.name, email: config.owner.email };
	const logo = `./${config.logo.path}`;
	const about = {
		name: config.name,
		version: config.version,
		description: config.shortDescription,
		author,
		homepage: config.homepage,
		repository: config.repository,
		license: config.license,
		keywords: config.keywords,
	};
	// Claude Code and Cursor name their server themselves, because both call
	// the transport "http". Codex reads mcp.json: current versions directly,
	// older ones through the pointer in their own manifest.
	const ownServer = { [id]: { type: "http", url } };

	const files: Record<string, string> = {
		[`${PLUGIN}/plugin.json`]: json({
			$schema: config.agentPlugins.pluginSchema,
			...about,
			author: { ...author, url: config.homepage },
		}),
		[`${PLUGIN}/mcp.json`]: json({
			$schema: config.agentPlugins.mcpSchema,
			mcpServers: { [id]: { type: "streamable-http", url } },
		}),
		[`${PLUGIN}/.claude-plugin/plugin.json`]: json({
			...about,
			displayName: config.displayName,
			icon: logo,
			documentationUrl: config.docs,
			supportUrl: `mailto:${config.owner.email}`,
			privacyPolicyUrl: config.privacy,
			termsOfServiceUrl: config.terms,
			skills: "./skills",
			mcpServers: ownServer,
		}),
		[`${PLUGIN}/.codex-plugin/plugin.json`]: json({
			...about,
			skills: "./skills",
			mcpServers: "./mcp.json",
			interface: {
				displayName: config.displayName,
				shortDescription: config.shortDescription,
				longDescription: config.longDescription,
				developerName: config.owner.name,
				category: config.category,
				capabilities: ["Remote MCP", "Image transformation", "Stickers"],
				websiteURL: config.homepage,
				privacyPolicyURL: config.privacy,
				termsOfServiceURL: config.terms,
				defaultPrompt: [
					"Turn this photo into a kumori sticker.",
					"List the kumori styles and pick one for this image.",
					"Check how many kumori credits I have left.",
				],
				logo,
			},
		}),
		[`${PLUGIN}/.cursor-plugin/plugin.json`]: json({
			...about,
			displayName: config.displayName,
			logo: config.logo.path,
			skills: "./skills",
			mcpServers: ownServer,
		}),
		[`${PLUGIN}/LICENSE`]: sources.license,

		".claude-plugin/marketplace.json": json({
			name: config.name,
			owner: author,
			metadata: { description: config.shortDescription },
			plugins: [
				{
					name: config.name,
					displayName: config.displayName,
					source: `./${PLUGIN}`,
					description: config.shortDescription,
				},
			],
		}),
		".agents/plugins/marketplace.json": json({
			name: config.name,
			interface: { displayName: config.displayName },
			plugins: [
				{
					name: config.name,
					source: { source: "local", path: `./${PLUGIN}` },
					policy: config.codex.policy,
					category: config.category,
				},
			],
		}),
		".cursor-plugin/marketplace.json": json({
			name: config.name,
			owner: author,
			metadata: { description: config.shortDescription },
			plugins: [
				{
					name: config.name,
					source: `./${PLUGIN}`,
					description: config.shortDescription,
				},
			],
		}),

		"server.json": json({
			$schema: config.registry.schema,
			name: config.registry.name,
			title: config.displayName,
			description: config.registry.description,
			version: config.version,
			websiteUrl: config.homepage,
			icons: [
				{
					src: `${config.repository.replace("github.com", "raw.githubusercontent.com")}/main/${PLUGIN}/${config.logo.path}`,
					mimeType: "image/png",
					sizes: [`${config.logo.pixels}x${config.logo.pixels}`],
				},
			],
			repository: { url: config.repository, source: "github" },
			remotes: [{ type: "streamable-http", url }],
		}),
	};
	for (const skill of config.skills) {
		// Someone can install the skill without the plugin. Codex then offers
		// to add the server the skill needs.
		files[`${PLUGIN}/skills/${skill}/agents/openai.yaml`] = stringify({
			dependencies: {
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
		});
	}
	for (const client of config.connectClients) {
		files[`clients/${client.id}/${clientFilename(client.id)}`] =
			`${client.value}\n`;
	}
	files["README.md"] = applyBlock(
		applyBlock(sources.readme, "TOOLS", toolTable(config)),
		"INSTALL",
		installBlock(config),
	);
	return new Map(Object.entries(files));
}

/** Puts generated text between its two markers and leaves the rest alone. */
export function applyBlock(
	readme: string,
	name: string,
	content: string,
): string {
	const start = `<!-- AUTO-GENERATED:${name} START -->`;
	const end = `<!-- AUTO-GENERATED:${name} END -->`;
	for (const marker of [start, end]) {
		const count = readme.split(marker).length - 1;
		if (count !== 1) {
			throw new Error(
				`README.md must hold ${marker} exactly once, found ${count}.`,
			);
		}
	}
	const [before, rest] = readme.split(start);
	const [, after] = rest.split(end);
	if (after === undefined) {
		throw new Error(`README.md has ${end} before ${start}.`);
	}
	return `${before}${start}\n\n${content}\n\n${end}${after}`;
}

function toolTable(config: KumoriConfig): string {
	const rows = config.tools.map(
		({ name, description }) => `| \`${name}\` | ${description} |`,
	);
	return ["| Tool | What it does |", "| --- | --- |", ...rows].join("\n");
}

function clientFilename(id: ConnectClientId) {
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

function installBlock(config: KumoriConfig): string {
	const lines = installClients(config).map((client) => {
		const body = [`\`\`\`${client.language}`, ...client.steps, "```"].join(
			"\n",
		);
		return `### ${client.label}\n\n${client.blurb}\n\n${body}`;
	});
	lines.push(`### Agent Plugins (portable)

Any client that implements the [Agent Plugins specification](https://agent-plugins.org) can load \`plugins/kumori/\` directly as a plugin: \`plugin.json\` is the portable manifest, \`mcp.json\` declares the remote MCP server, and \`skills/\` holds the sticker skill. No client-specific setup is required.

### Quickstart: authorize and make a sticker

Every install path converges on the same remote MCP server and kumori-owned OAuth flow:

1. Call \`kumori_get_info\`. OAuth-capable clients open the kumori authorization flow on first use; the connection requests \`${config.oauthScopes.join(" ")}\`. The response carries your credit balance and a compact style catalog.
2. Pick ONE style slug — from \`kumori_get_info\` or the full \`kumori_list_filters\` catalog. The style is the only creative decision; there is no prompt.
3. Call \`kumori_generate_image\` with \`filter_slug\` plus exactly one image source: \`input_image_url\` (preferred when the image has any URL), \`input_image_data\` (base64, up to 4MB), or \`input_key\` (from \`kumori_prepare_upload\`, for large local files).
4. Poll \`kumori_check_generation\` every 2-3 seconds until \`completed\` (typical generation: 45-60s), or pass \`wait=true\` to block.
5. Deliver the result: save \`image_url\` when your client has a filesystem, and share \`share_url\` — the public page for the finished sticker.

Each generation spends one credit; failed generations refund automatically.`);
	return lines.join("\n\n");
}

/** Per-client install instructions rendered into the README. */
function installClients(config: KumoriConfig) {
	const slug = config.repository.replace("https://github.com/", "");
	return [
		...config.connectClients.map((client) => ({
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
			steps: [`npx skills add ${slug}`],
		},
		{
			id: "claude-code",
			label: "Claude Code (plugin)",
			blurb:
				"Add the marketplace and install the kumori plugin. Call `kumori_get_info` and complete the kumori-owned OAuth flow when Claude prompts.",
			language: "sh",
			steps: [
				`/plugin marketplace add ${slug}`,
				`/plugin install ${config.name}@${config.name}`,
			],
		},
		{
			id: "codex",
			label: "Codex (plugin)",
			blurb:
				"Add this repository as a Codex plugin marketplace, install kumori with `codex plugin add`, then call `kumori_get_info` and complete OAuth.",
			language: "sh",
			steps: [
				`codex plugin marketplace add ${slug}`,
				`codex plugin add ${config.name}@${config.name}`,
			],
		},
		{
			id: "cursor",
			label: "Cursor (plugin)",
			blurb:
				"Install kumori from the Cursor plugin marketplace, then call `kumori_get_info` and complete OAuth when Cursor prompts.",
			language: "sh",
			steps: [`Cursor → Settings → Plugins → Add marketplace → ${slug}`],
		},
	];
}
