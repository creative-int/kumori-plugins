import { execFileSync, spawnSync } from "node:child_process";
import {
	cpSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import type { TestContext } from "node:test";

export const ROOT = join(import.meta.dirname, "../..");

/** What git would hand to somebody who clones: tracked files plus new ones that are not ignored. */
const listed = execFileSync(
	"git",
	["-C", ROOT, "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
	{ encoding: "utf8" },
)
	.split("\0")
	.filter((path) => path && !path.startsWith("docs/"));

/** A throwaway copy of this checkout, without git and without the planning documents. */
export function copyTree(t: TestContext): string {
	const root = mkdtempSync(join(tmpdir(), "kumori-tree-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	for (const path of listed) {
		const from = join(ROOT, path);
		if (!lstatSync(from, { throwIfNoEntry: false })) continue;
		cpSync(from, join(root, path), { verbatimSymlinks: true });
	}
	return root;
}

/** Lets the commands in a copy find their development dependencies. */
export function linkModules(root: string): void {
	symlinkSync(join(ROOT, "node_modules"), join(root, "node_modules"), "junction");
}

export const read = (root: string, path: string): string =>
	readFileSync(join(root, path), "utf8");

export function put(root: string, path: string, text: string): void {
	mkdirSync(dirname(join(root, path)), { recursive: true });
	writeFileSync(join(root, path), text);
}

/** Replaces text that must be there, so that a row cannot quietly test nothing. */
export function swap(root: string, path: string, from: string, to: string): void {
	const text = read(root, path);
	if (!text.includes(from)) throw new Error(`${path} does not contain: ${from}`);
	put(root, path, text.replaceAll(from, () => to));
}

export function run(root: string, script: string, ...args: string[]) {
	const { status, stdout, stderr } = spawnSync(
		process.execPath,
		[join(root, script), ...args],
		{ cwd: root, encoding: "utf8" },
	);
	return { status, output: stdout + stderr };
}

/** Every file of a copy with its content, to prove that nothing was written or removed. */
export function snapshot(root: string): Record<string, string> {
	const files: Record<string, string> = {};
	for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
		const path = join(entry.parentPath, entry.name);
		if (!entry.isFile() || path.includes(`${sep}node_modules${sep}`)) continue;
		files[relative(root, path).split(sep).join("/")] = readFileSync(path).toString("base64");
	}
	return files;
}
