import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { kumori } from "../kumori.config.ts";

const ROOT = join(import.meta.dirname, "..");
const HOST = "mcp.kumori.camera";

/** Every tracked text file, without the planning documents that quote old addresses. */
function trackedText(): Array<{ rel: string; text: string }> {
	return execFileSync("git", ["-C", ROOT, "ls-files", "-z"], {
		encoding: "utf8",
	})
		.split("\0")
		.filter((rel) => rel && !rel.startsWith("docs/end-state/"))
		.filter((rel) => !rel.endsWith(".png"))
		.map((rel) => ({ rel, text: readFileSync(join(ROOT, rel), "utf8") }));
}

test("the MCP endpoint is /mcp over HTTPS", () => {
	assert.equal(kumori.mcp.url, `https://${HOST}/mcp`);
	assert.equal(kumori.mcp.transport, "streamable-http");
});

test("every kumori MCP address in the tree is the configured one", () => {
	const allowed = [
		kumori.mcp.url,
		new URL("/.well-known/oauth-protected-resource", kumori.mcp.url).href,
	];
	const address = new RegExp(`https?://${HOST.replaceAll(".", "\\.")}[^\\s"'\`<>)\\]\\\\]*`, "g");
	const wrong: string[] = [];
	let seen = 0;
	for (const { rel, text } of trackedText()) {
		if (rel === "test/endpoint.test.ts") continue;
		for (const [hit] of text.matchAll(address)) {
			seen += 1;
			if (!allowed.includes(hit.replace(/[.,;:]+$/, ""))) wrong.push(`${rel}: ${hit}`);
		}
	}
	assert.deepEqual(wrong, []);
	assert.ok(seen >= 15, `only ${seen} addresses found, so the scan is broken`);
});

test("no text for people names a local address", () => {
	const local = /https?:\/\/(?:localhost|127(?:\.\d+){3}|0\.0\.0\.0|\[::1\])[^\s"'`]*/g;
	const wrong = trackedText()
		// Tools and tests may talk to a server on this machine.
		.filter(({ rel }) => !/^(?:tooling|test)\//.test(rel))
		.flatMap(({ rel, text }) => [...text.matchAll(local)].map(([hit]) => `${rel}: ${hit}`));
	assert.deepEqual(wrong, []);
});
