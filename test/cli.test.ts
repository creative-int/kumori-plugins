import assert from "node:assert/strict";
import { test } from "node:test";
import { parse } from "yaml";
import { copyTree, linkModules, put, read, ROOT, run, snapshot, swap } from "./support/tree.ts";

const COMMANDS = ["tooling/generate.ts", "tooling/smoke.ts"];

test("an unknown argument is refused and nothing is written", (t) => {
	const root = copyTree(t);
	linkModules(root);
	put(root, "server.json", "edited\n");
	const before = snapshot(root);
	for (const command of COMMANDS) {
		for (const argument of ["--chek", "check"]) {
			const { status, output } = run(root, command, argument);
			assert.equal(status, 2, `${command} ${argument}: ${output}`);
			assert.match(output, /Usage: pnpm/);
		}
	}
	assert.deepEqual(snapshot(root), before);
});

test("every command explains itself", (t) => {
	const root = copyTree(t);
	linkModules(root);
	for (const command of COMMANDS) {
		const { status, output } = run(root, command, "--help");
		assert.equal(status, 0);
		assert.match(output, /Usage: pnpm/);
	}
});

test("the commands fail when the check finds a problem", (t) => {
	const root = copyTree(t);
	linkModules(root);
	const gates = (JSON.parse(read(root, "package.json")).scripts.verify as string)
		.split(" && ")
		.map((step) => step.replace("pnpm run ", ""));
	const commands: Record<string, string[]> = {
		"check:generated": ["tooling/generate.ts", "--check"],
		smoke: ["tooling/smoke.ts"],
	};
	const failing = () =>
		gates.filter((gate) => {
			const command = commands[gate];
			return command && run(root, command[0], ...command.slice(1)).status === 1;
		});

	assert.deepEqual(failing(), []);
	put(root, "server.json", `${read(root, "server.json")}\n`);
	assert.ok(failing().includes("check:generated"), "a hand edit passes pnpm verify");
	run(root, "tooling/generate.ts");
	assert.deepEqual(failing(), []);
	const skill = "plugins/kumori/skills/kumori-stickers/SKILL.md";
	swap(root, skill, "name: kumori-stickers", "name: something-else");
	assert.deepEqual(failing(), ["smoke"], "a broken skill passes pnpm verify");
});

test("generate never deletes a file it did not write", (t) => {
	const root = copyTree(t);
	linkModules(root);
	const strangers = ["plugins/kumori/hooks/hooks.json", "clients/zed/settings.json"];
	for (const path of strangers) put(root, path, "{}\n");
	put(root, "server.json", "edited\n");
	const before = snapshot(root);
	const { status, output } = run(root, "tooling/generate.ts");
	assert.equal(status, 1);
	for (const path of strangers) assert.ok(output.includes(path), output);
	assert.deepEqual(snapshot(root), before);
});

test("the workflow runs every gate and may only read", () => {
	const workflow = parse(read(ROOT, ".github/workflows/verify.yml"));
	assert.deepEqual(workflow.permissions, { contents: "read" });
	const steps = workflow.jobs.verify.steps.map((step: { run?: string }) => step.run);
	for (const gate of JSON.parse(read(ROOT, "package.json")).scripts.verify.split(" && ")) {
		assert.ok(steps.includes(gate), `the workflow does not run ${gate}`);
	}
});
