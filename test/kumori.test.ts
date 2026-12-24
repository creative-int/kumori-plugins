import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { kumori } from "../kumori.config.ts";

const ROOT = join(import.meta.dirname, "..");

function readJson(rel: string): Record<string, unknown> {
	return JSON.parse(readFileSync(join(ROOT, rel), "utf8")) as Record<
		string,
		unknown
	>;
}

test("config mirrors the deployed five-tool worker surface", () => {
	assert.deepEqual(
		kumori.tools.map((tool) => tool.name),
		[
			"kumori_get_info",
			"kumori_list_filters",
			"kumori_prepare_upload",
			"kumori_generate_image",
			"kumori_check_generation",
		],
	);
});

test("the sign-in asks for the two scopes the server grants", () => {
	assert.deepEqual(kumori.oauthScopes, ["generate", "read"]);
});

test("the skill tells an agent how to spend and what to leave alone", () => {
	const skill = readFileSync(
		join(ROOT, "plugins/kumori/skills/kumori-stickers/SKILL.md"),
		"utf8",
	).replace(/\s+/g, " ");
	assert.match(skill, /failed generations refund/i);
	assert.match(skill, /do not retry/i);
	assert.match(skill, /never collect[^.]* credentials/i);
});

test("the grammar is stated, not prompted", () => {
	const skill = readFileSync(
		join(ROOT, "plugins/kumori/skills/kumori-stickers/SKILL.md"),
		"utf8",
	);
	assert.match(skill, /image \+ style in → sticker out/);
	assert.match(skill, /Never add prompt text/);
	assert.match(skill, /share_url/);
	const generate = kumori.tools.find(
		(tool) => tool.name === "kumori_generate_image",
	);
	assert.match(generate?.description ?? "", /no prompt/i);
});

test("portable manifest and MCP config agree with the config", () => {
	const plugin = readJson("plugins/kumori/plugin.json");
	assert.equal(plugin.name, kumori.name);
	assert.equal(plugin.version, kumori.version);
	assert.equal(plugin.$schema, kumori.agentPlugins.pluginSchema);
	const mcp = readJson("plugins/kumori/mcp.json");
	const servers = mcp.mcpServers as Record<string, Record<string, unknown>>;
	assert.deepEqual(servers[kumori.mcp.id], {
		type: "streamable-http",
		url: kumori.mcp.url,
	});
});

test("every client snippet points at the one endpoint", () => {
	for (const client of kumori.connectClients) {
		assert.ok(
			client.value.includes(kumori.mcp.url),
			`${client.id} snippet is missing the MCP url`,
		);
	}
});
