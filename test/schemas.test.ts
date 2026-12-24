import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { kumori } from "../kumori.config.ts";
import { checkRepo } from "../tooling/check.ts";
import { copyTree, put, read, ROOT, snapshot } from "./support/tree.ts";

/** Found on disk rather than taken from the check, so that a manifest it forgets is noticed. */
const files = Object.keys(snapshot(ROOT));
const manifests = files.filter((path) =>
	/^(plugins\/.*|\.agents\/.*|\.claude-plugin\/.*|\.cursor-plugin\/.*|server)\.json$/.test(path),
);
const schemas = files.filter((path) => /^schemas\/.*\.schema\.json$/.test(path));

const found = (root: string, rule: string, file: string) =>
	checkRepo(root, kumori).filter(
		(problem) => problem.rule === rule && problem.file === file,
	);

type Json = Record<string, any>;

function edit(root: string, path: string, change: (value: Json) => void): void {
	const value = JSON.parse(read(root, path)) as Json;
	change(value);
	put(root, path, JSON.stringify(value));
}

test("every manifest is valid against its published schema", (t) => {
	assert.equal(manifests.length, 9);
	const root = copyTree(t);
	const refuses = (path: string, change: (value: Json) => void) => {
		const before = read(root, path);
		assert.deepEqual(found(root, "schema", path), []);
		edit(root, path, change);
		const problems = found(root, "schema", path);
		put(root, path, before);
		assert.ok(problems.length > 0, `${path} takes: ${change}`);
	};
	for (const path of manifests) {
		refuses(path, (value) => {
			value.metadata = { ...value.metadata, tools: ["kumori_get_info"] };
		});
		refuses(path, (value) => {
			value.name = 7;
		});
	}
	refuses("plugins/kumori/plugin.json", (value) => value.keywords.push(1));
	refuses("server.json", (value) => {
		value.description = "x".repeat(101);
	});
	refuses("server.json", (value) => {
		value.$schema = value.$schema.replace("2025-12-11", "2099-01-01");
	});
});

test("cursor manifests hold only defined fields", (t) => {
	const root = copyTree(t);
	const plugin = "plugins/kumori/.cursor-plugin/plugin.json";
	const catalog = ".cursor-plugin/marketplace.json";
	assert.deepEqual([...found(root, "schema", plugin), ...found(root, "schema", catalog)], []);
	edit(root, plugin, (value) => {
		value.metadata = { companionOf: "kumori" };
	});
	assert.match(found(root, "schema", plugin)[0].message, /metadata/);
	edit(root, catalog, (value) => {
		value.plugins[0].displayName = "kumori";
	});
	assert.match(found(root, "schema", catalog)[0].message, /displayName/);
});

test("vendored schemas match their recorded checksums", (t) => {
	assert.equal(schemas.length, 3);
	for (const path of schemas) {
		assert.deepEqual(found(ROOT, "vendored", path), []);
		const root = copyTree(t);
		put(root, path, "{}");
		assert.equal(found(root, "vendored", path).length, 1);
		rmSync(join(root, path));
		assert.equal(found(root, "vendored", path).length, 1);
	}
	const root = copyTree(t);
	put(root, "schemas/2.0.0/new.schema.json", "{}");
	assert.equal(found(root, "vendored", "schemas/2.0.0/new.schema.json").length, 1);
});

test("vendored folders name their source and licence", (t) => {
	for (const folder of new Set(schemas.map((path) => dirname(path)))) {
		for (const [name, broken] of [
			["LICENSE", ""],
			["SOURCE.md", "Copied from https://github.com/example/example.\n"],
		]) {
			const path = `${folder}/${name}`;
			const root = copyTree(t);
			assert.deepEqual(found(root, "vendored", path), []);
			put(root, path, broken);
			assert.equal(found(root, "vendored", path).length, 1, `${path} without its facts`);
			rmSync(join(root, path));
			assert.equal(found(root, "vendored", path).length, 1, `${path} deleted`);
		}
	}
});
