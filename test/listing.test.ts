import assert from "node:assert/strict";
import { test } from "node:test";
import { kumori } from "../kumori.config.ts";
import { read, ROOT } from "./support/tree.ts";

const manifest = (path: string) => JSON.parse(read(ROOT, `plugins/kumori/${path}`));

test("privacy, terms and support are linked everywhere they belong", () => {
	const support = `mailto:${kumori.owner.email}`;
	const claude = manifest(".claude-plugin/plugin.json");
	assert.equal(claude.privacyPolicyUrl, kumori.privacy);
	assert.equal(claude.termsOfServiceUrl, kumori.terms);
	assert.equal(claude.supportUrl, support);
	const codex = manifest(".codex-plugin/plugin.json").interface;
	assert.equal(codex.privacyPolicyURL, kumori.privacy);
	assert.equal(codex.termsOfServiceURL, kumori.terms);
	const readme = read(ROOT, "README.md");
	for (const address of [kumori.privacy, kumori.terms, support]) {
		assert.ok(readme.includes(`](${address})`), `the README does not link ${address}`);
	}
});

test("every public address is on the product's own domain", () => {
	assert.equal(kumori.homepage, "https://kumori.camera");
	const domain = new URL(kumori.homepage).host;
	for (const address of [kumori.docs, kumori.privacy, kumori.terms]) {
		const { protocol, host } = new URL(address);
		assert.equal(protocol, "https:");
		assert.ok(host === domain || host.endsWith(`.${domain}`), address);
	}
	assert.equal(kumori.owner.email.split("@")[1], domain);
});
