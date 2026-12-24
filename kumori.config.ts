/**
 * Canonical source of truth for every kumori install adapter.
 *
 * Product metadata in, every manifest out. Run `pnpm generate` to emit the
 * portable Agent Plugins 1.0.0 files (`plugin.json`, `mcp.json`), the
 * client-native fan-out (`.mcp.json`, Claude Code / Codex / Cursor plugin
 * manifests, per-client setup snippets), MCP Registry `server.json`, and the
 * README install block. Never hand-edit generated files.
 *
 * The one product rule that shapes all copy in this file: kumori is always
 * image + style in → sticker out. There is no prompt anywhere in the grammar.
 */

export type KumoriToolName =
	| "kumori_get_info"
	| "kumori_list_filters"
	| "kumori_prepare_upload"
	| "kumori_generate_image"
	| "kumori_check_generation";

export type ConnectClientId =
	| "codex"
	| "claude"
	| "cursor"
	| "windsurf"
	| "vscode"
	| "generic";

export interface ConnectClient {
	id: ConnectClientId;
	label: string;
	/** Where the snippet belongs, referenced in install blurbs. */
	detail: string;
	/** Verbatim file content for clients/<id>/. */
	value: string;
}

export interface KumoriConfig {
	/** Machine-facing id (plugin name, MCP server key). */
	name: "kumori";
	/** Human-facing name; the kumori brand is lowercase. */
	displayName: "kumori";
	version: string;
	tagline: string;
	shortDescription: string;
	longDescription: string;
	homepage: string;
	docs: string;
	repository: "https://github.com/creative-int/kumori-plugins";
	license: string;
	owner: { name: string; email: string };
	category: "Productivity";
	keywords: string[];
	logo: string;
	mcp: {
		id: "kumori";
		/** Client-native `.mcp.json` type. */
		type: "http";
		url: string;
		transport: "streamable-http";
	};
	/** Canonical schema identifiers for the Agent Plugins portable files. */
	agentPlugins: {
		pluginSchema: string;
		mcpSchema: string;
	};
	registryName: string;
	oauthScopes: string[];
	codex: {
		marketplace: {
			source: "url";
			ref: "main";
			policy: {
				installation: "AVAILABLE";
				authentication: "ON_INSTALL";
			};
		};
	};
	tools: Array<{
		name: KumoriToolName;
		description: string;
	}>;
	auth: {
		note: string;
	};
	skills: Array<{
		name: string;
		description: string;
	}>;
	connectClients: ConnectClient[];
}

/**
 * The address clients connect to. OAuth clients compare it with the `resource`
 * in the server's metadata and refuse to sign in when the two differ, so this
 * is the `/mcp` address and not the root. The metadata itself lives at the
 * origin.
 */
const MCP_URL = "https://mcp.kumori.camera/mcp";
const METADATA_URL = new URL("/.well-known/oauth-protected-resource", MCP_URL)
	.href;

export const kumori = {
	name: "kumori",
	displayName: "kumori",
	version: "0.1.1",
	tagline: "your camera roll, reimagined",
	shortDescription:
		"Turn any image into a die-cut sticker over remote MCP: send a photo, pick a kumori style, get a sticker back. No prompts.",
	longDescription:
		"kumori is a sticker agent: image + style in, die-cut sticker out. The remote MCP server exposes the full loop — session context and credits (kumori_get_info), the live style catalog (kumori_list_filters), image intake for URLs, base64, and large uploads (kumori_prepare_upload), generation (kumori_generate_image), and progress polling with a shareable result page (kumori_check_generation). There is no prompt anywhere in the grammar: the photo is the subject and the style is the only creative decision. The bundled skill teaches agents the mechanical loop.",
	homepage: "https://kumori.camera",
	docs: "https://docs.kumori.camera",
	repository: "https://github.com/creative-int/kumori-plugins",
	license: "MIT",
	owner: { name: "creative-int", email: "hello@kumori.camera" },
	category: "Productivity",
	keywords: [
		"kumori",
		"mcp",
		"stickers",
		"image-transformation",
		"die-cut",
		"camera",
		"ai",
	],
	logo: "./assets/logo.png",
	mcp: {
		id: "kumori",
		type: "http",
		url: MCP_URL,
		transport: "streamable-http",
	},
	agentPlugins: {
		pluginSchema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
		mcpSchema: "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json",
	},
	registryName: "io.github.creative-int/kumori",
	oauthScopes: ["generate", "read"],
	codex: {
		marketplace: {
			source: "url",
			ref: "main",
			policy: {
				installation: "AVAILABLE",
				authentication: "ON_INSTALL",
			},
		},
	},
	tools: [
		{
			name: "kumori_get_info",
			description:
				"Session context: the user's credit balance, generation stats, and a compact style catalog. Call this first.",
		},
		{
			name: "kumori_list_filters",
			description:
				"The live style catalog — slugs, names, and descriptions. The slug feeds kumori_generate_image.",
		},
		{
			name: "kumori_prepare_upload",
			description:
				"Pre-signed upload URL for large local images (>4MB): PUT the bytes, then generate with input_key.",
		},
		{
			name: "kumori_generate_image",
			description:
				"Transform one image with one style. Exactly one image source (URL, base64, or upload key) plus a filter slug. No prompt.",
		},
		{
			name: "kumori_check_generation",
			description:
				"Poll a generation: status, progress, image_url, and share_url (the public share page) when complete.",
		},
	],
	auth: {
		note: `Remote MCP endpoint at ${MCP_URL}. Auth is client-owned OAuth against the user's kumori account; authorization is requested on first protected call and credentials never live in this repository.`,
	},
	skills: [
		{
			name: "kumori-stickers",
			description:
				"The mechanical sticker loop: get an image in, pick one style, generate, poll, deliver the file plus the share link.",
		},
	],
	connectClients: [
		{
			id: "codex",
			label: "Codex CLI",
			detail: "~/.codex/config.toml",
			value: `[mcp_servers.kumori]\nurl = "${MCP_URL}"`,
		},
		{
			id: "claude",
			label: "Claude Code",
			detail: "your Claude Code MCP setup",
			value: `claude mcp add --scope user --transport http kumori '${MCP_URL}'`,
		},
		{
			id: "cursor",
			label: "Cursor",
			detail: "~/.cursor/mcp.json",
			value: `{\n  "mcpServers": {\n    "kumori": {\n      "type": "http",\n      "url": "${MCP_URL}"\n    }\n  }\n}`,
		},
		{
			id: "windsurf",
			label: "Windsurf",
			detail: "~/.codeium/windsurf/mcp_config.json",
			value: `{\n  "mcpServers": {\n    "kumori": {\n      "serverUrl": "${MCP_URL}"\n    }\n  }\n}`,
		},
		{
			id: "vscode",
			label: "VS Code",
			detail: ".vscode/mcp.json",
			value: `{\n  "servers": {\n    "kumori": {\n      "type": "http",\n      "url": "${MCP_URL}"\n    }\n  }\n}`,
		},
		{
			id: "generic",
			label: "Any Streamable HTTP client",
			detail: "any MCP client that speaks Streamable HTTP with OAuth",
			value: `# The endpoint requires OAuth end to end - even initialize answers 401\n# until the client authorizes. Probe the server and its OAuth metadata:\ncurl --fail-with-body --silent --show-error '${MCP_URL}'\ncurl --fail-with-body --silent --show-error '${METADATA_URL}'`,
		},
	],
} satisfies KumoriConfig;
