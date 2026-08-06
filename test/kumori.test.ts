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

test("the MCP endpoint is the worker root over HTTPS", () => {
	const url = new URL(kumori.mcp.url);
	assert.equal(url.origin, "https://mcp.kumori.camera");
	assert.equal(url.pathname, "/");
	assert.equal(kumori.mcp.transport, "streamable-http");
});

test("the grammar is stated, not prompted", () => {
	const skill = readFileSync(
		join(ROOT, "skills/kumori-stickers/SKILL.md"),
		"utf8",
	);
	assert.match(skill, /image \+ style in → sticker out/);
	assert.match(skill, /Never add prompt text/);
	assert.match(skill, /share_url/);
	const generate = kumori.tools.find(
		(tool) => tool.name === "kumori_generate_image",
	);
	assert.match(generate?.description ?? "", /No prompt/);
});

test("portable manifest and MCP config agree with the config", () => {
	const plugin = readJson("plugin.json");
	assert.equal(plugin.name, kumori.name);
	assert.equal(plugin.version, kumori.version);
	assert.equal(plugin.$schema, kumori.agentPlugins.pluginSchema);
	const mcp = readJson("mcp.json");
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
