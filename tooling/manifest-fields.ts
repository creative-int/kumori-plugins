/**
 * The fields each client defines for its manifest and its catalog. None of
 * these clients publishes a schema that is closed and may be copied, so the
 * lists are written down here, with the place they were read from.
 *
 * Clients also define fields that run programs on the machine of the person
 * who installs: hooks, commands, agents and language servers. kumori ships
 * none of those, so they are left out and refused.
 */
import { PLUGIN } from "./render.ts";

type Shape = Record<string, unknown>;

const object = (properties: Shape, required: string[]): Shape => ({
	type: "object",
	additionalProperties: false,
	required,
	properties,
});
const list = (items: Shape, limits: Shape = {}): Shape => ({
	type: "array",
	items,
	...limits,
});

const text = { type: "string", minLength: 1 };
/** Lists cut longer texts off, and no client needs more than this. */
const summary = { type: "string", minLength: 1, maxLength: 300 };
const link = { type: "string", format: "uri", pattern: "^https://" };
const path = { type: "string", pattern: "^\\./(?!.*\\.\\.)" };
const version = { type: "string", pattern: "^\\d+\\.\\d+\\.\\d+$" };
const person = object({ name: text, email: { type: "string", format: "email" } }, ["name"]);

/** The part that Claude Code, Codex and Cursor have in common. */
const about = {
	name: text,
	version,
	description: summary,
	author: person,
	homepage: link,
	repository: link,
	license: text,
	keywords: list(text),
	skills: path,
};
const aboutRequired = Object.keys(about);

/** One remote server, named the way Claude Code and Cursor write it. */
const ownServer = {
	type: "object",
	additionalProperties: object({ type: { const: "http" }, url: link }, ["type", "url"]),
};

const catalog = (entry: Shape): Shape => ({
	name: text,
	owner: person,
	metadata: object({ description: summary }, ["description"]),
	plugins: list(entry, { minItems: 1, maxItems: 1 }),
});

export const MANIFEST_FIELDS: Record<string, Shape> = {
	// https://code.claude.com/docs/en/plugins/manifest-reference, and what
	// `claude plugin validate --profile directory --strict` 2.1.358 accepts.
	[`${PLUGIN}/.claude-plugin/plugin.json`]: object(
		{
			...about,
			displayName: text,
			icon: path,
			documentationUrl: link,
			supportUrl: { type: "string", pattern: "^(https://|mailto:)" },
			privacyPolicyUrl: link,
			termsOfServiceUrl: link,
			mcpServers: ownServer,
		},
		[...aboutRequired, "mcpServers"],
	),
	".claude-plugin/marketplace.json": object(
		catalog(
			object(
				{ name: text, displayName: text, source: path, description: summary },
				["name", "source"],
			),
		),
		["name", "owner", "plugins"],
	),

	// The plugin-json-spec reference that Codex ships with its plugin-creator
	// skill. It names mcpServers as a path; Codex 0.139.0 reads nothing else.
	[`${PLUGIN}/.codex-plugin/plugin.json`]: object(
		{
			...about,
			mcpServers: path,
			interface: object(
				{
					displayName: text,
					shortDescription: summary,
					longDescription: text,
					developerName: text,
					category: text,
					capabilities: list(text),
					websiteURL: link,
					privacyPolicyURL: link,
					termsOfServiceURL: link,
					// Codex shows three and cuts each at 128 characters.
					defaultPrompt: list(
						{ type: "string", minLength: 1, maxLength: 128 },
						{ minItems: 1, maxItems: 3 },
					),
					brandColor: text,
					composerIcon: path,
					logo: path,
					logoDark: path,
					screenshots: list(path),
				},
				["displayName", "shortDescription", "logo"],
			),
		},
		[...aboutRequired, "mcpServers", "interface"],
	),
	".agents/plugins/marketplace.json": object(
		{
			name: text,
			interface: object({ displayName: text }, ["displayName"]),
			plugins: list(
				object(
					{
						name: text,
						source: object({ source: { const: "local" }, path }, ["source", "path"]),
						policy: object(
							{
								installation: {
									enum: ["AVAILABLE", "INSTALLED_BY_DEFAULT", "NOT_AVAILABLE"],
								},
								authentication: { enum: ["ON_INSTALL", "ON_USE"] },
							},
							["installation", "authentication"],
						),
						category: text,
					},
					["name", "source", "policy", "category"],
				),
				{ minItems: 1, maxItems: 1 },
			),
		},
		["name", "plugins"],
	),

	// https://github.com/cursor/plugins, folder schemas/, commit 3f7f415. The
	// schemas there carry no licence, so the fields are listed and not copied.
	[`${PLUGIN}/.cursor-plugin/plugin.json`]: object(
		{
			...about,
			displayName: text,
			publisher: text,
			logo: { type: "string", pattern: "^(?!\\.\\.|/)" },
			category: text,
			tags: list(text),
			mcpServers: ownServer,
		},
		[...aboutRequired, "mcpServers"],
	),
	".cursor-plugin/marketplace.json": object(
		catalog(
			object({ name: text, source: path, description: summary }, ["name", "source"]),
		),
		["name", "plugins"],
	),

	// The registry's schema accepts fields it does not know.
	"server.json": object(
		{
			$schema: link,
			name: text,
			title: text,
			description: text,
			version,
			websiteUrl: link,
			icons: { type: "array" },
			repository: { type: "object" },
			remotes: { type: "array", minItems: 1, maxItems: 1 },
		},
		["$schema", "name", "description", "version", "repository", "remotes"],
	),
};

/**
 * https://agentskills.io/specification. The standard also has allowed-tools,
 * which switches off the client's question before a tool runs. This skill
 * needs no such right, so the field is refused.
 */
export const SKILL_FIELDS = object(
	{
		name: {
			type: "string",
			maxLength: 64,
			pattern: "^[a-z0-9]+(-[a-z0-9]+)*$",
		},
		description: { type: "string", minLength: 1, maxLength: 1024 },
		license: text,
		compatibility: { type: "string", minLength: 1, maxLength: 500 },
		metadata: { type: "object", additionalProperties: { type: "string" } },
	},
	["name", "description"],
);
