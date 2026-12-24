import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { kumori } from "../kumori.config.ts";
import { render } from "../tooling/render.ts";
import { generate, readSources } from "../tooling/repo.ts";
import { copyTree, linkModules, ROOT, read, snapshot, swap } from "./support/tree.ts";

const sources = readSources(ROOT);

test("the generator writes exactly these files", () => {
	assert.deepEqual([...render(kumori, sources).keys()].sort(), [
		".agents/plugins/marketplace.json",
		".claude-plugin/marketplace.json",
		".cursor-plugin/marketplace.json",
		"README.md",
		"clients/claude/add.sh",
		"clients/codex/config.toml",
		"clients/cursor/mcp.json",
		"clients/generic/probe.sh",
		"clients/vscode/mcp.json",
		"clients/windsurf/mcp_config.json",
		"plugins/kumori/.claude-plugin/plugin.json",
		"plugins/kumori/.codex-plugin/plugin.json",
		"plugins/kumori/.cursor-plugin/plugin.json",
		"plugins/kumori/LICENSE",
		"plugins/kumori/mcp.json",
		"plugins/kumori/plugin.json",
		"plugins/kumori/skills/kumori-stickers/agents/openai.yaml",
		"server.json",
	]);
});

test("a failed render writes nothing", (t) => {
	const root = copyTree(t);
	swap(root, "README.md", "<!-- AUTO-GENERATED:INSTALL END -->", "");
	const before = snapshot(root);
	assert.throws(
		() => generate(root, { ...kumori, version: "9.9.9" }),
		/README\.md.*INSTALL END/,
	);
	assert.deepEqual(snapshot(root), before);
});

test("dollar signs reach the README unchanged", () => {
	const line = "# $& $1 $$ $` $'";
	const connectClients = kumori.connectClients.map((client) => ({
		...client,
		value: `${line}\n${client.value}`,
	}));
	const once = render({ ...kumori, connectClients }, sources);
	const readme = once.get("README.md") ?? "";
	assert.equal(readme.split(line).length - 1, connectClients.length);
	assert.ok(once.get("clients/claude/add.sh")?.startsWith(`${line}\n`));
	const twice = render({ ...kumori, connectClients }, { ...sources, readme });
	assert.equal(twice.get("README.md"), readme);
});

test("loading the modules writes nothing", async (t) => {
	const root = copyTree(t);
	linkModules(root);
	swap(root, "server.json", kumori.version, "0.0.0");
	await import(join(root, "tooling/render.ts"));
	await import(join(root, "tooling/repo.ts"));
	assert.match(read(root, "server.json"), /"0\.0\.0"/);
});
