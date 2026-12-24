/**
 * The repository on disk: lists its files, reads the hand-written sources,
 * compares the generated files with what is there, and writes them.
 */
import { execFileSync } from "node:child_process";
import {
	existsSync,
	lstatSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import type { KumoriConfig } from "../kumori.config.ts";
import { PLUGIN, render, type Sources } from "./render.ts";

export function readSources(root: string): Sources {
	return {
		readme: readSource(root, "README.md"),
		license: readSource(root, "LICENSE"),
	};
}

function readSource(root: string, path: string): string {
	if (!existsSync(join(root, path))) throw new Error(`${path} is missing.`);
	// The endings a file has on disk depend on the machine; what we write does not.
	return readFileSync(join(root, path), "utf8").replaceAll("\r\n", "\n");
}

/** Generated files that are missing or differ, with the content they should have. */
export function drift(
	root: string,
	config: KumoriConfig,
): Array<{ path: string; content: string }> {
	return [...render(config, readSources(root))]
		.map(([path, content]) => ({ path, content }))
		.filter(({ path, content }) => {
			const file = join(root, path);
			return !isFile(file) || readFileSync(file, "utf8") !== content;
		});
}

/**
 * Writes what differs and returns the paths. Everything is rendered before the
 * first write. A file it does not know may be somebody's work, so it stops
 * and names it: deleting is a decision for a person.
 */
export function generate(root: string, config: KumoriConfig): string[] {
	const changes = drift(root, config);
	const strangers = unlisted(root, config);
	if (strangers.length > 0) {
		throw new Error(
			[
				"Nothing was written. These files must not ship, because neither kumori.config.ts nor the generator knows them:",
				...strangers.map((path) => `  ${path}`),
				"Delete them, or have the generator write them.",
			].join("\n"),
		);
	}
	for (const { path, content } of changes) {
		mkdirSync(dirname(join(root, path)), { recursive: true });
		writeFileSync(join(root, path), content);
	}
	return changes.map(({ path }) => path);
}

/** Every file in the working tree that is tracked, or new and not ignored. */
export function listFiles(root: string): string[] {
	if (!existsSync(join(root, ".git"))) return walk(root);
	return execFileSync(
		"git",
		["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
		{ cwd: root, encoding: "utf8" },
	)
		.split("\0")
		.filter((path) => path && lstatSync(join(root, path), { throwIfNoEntry: false }));
}

/** Without git, as in an unpacked archive, nothing says what is ignored. */
function walk(root: string, folder = ""): string[] {
	return readdirSync(join(root, folder), { withFileTypes: true })
		.filter(({ name }) => name !== "node_modules")
		.flatMap((entry) => {
			const path = folder ? `${folder}/${entry.name}` : entry.name;
			return entry.isDirectory() ? walk(root, path) : [path];
		});
}

/** Places whose content reaches other people's machines or is copied by them. */
export const isClosed = (path: string) =>
	/^(plugins|clients|\.agents|\.claude-plugin|\.codex-plugin|\.cursor-plugin)\//.test(path);

/** Files in those places that neither the generator nor the config knows. */
export function unlisted(root: string, config: KumoriConfig): string[] {
	const known = new Set([
		...render(config, readSources(root)).keys(),
		...config.skills.map((name) => `${PLUGIN}/skills/${name}/SKILL.md`),
		`${PLUGIN}/${config.logo.path}`,
	]);
	return listFiles(root).filter(
		(path) => isClosed(path) && (!known.has(path) || !isFile(join(root, path))),
	);
}

const isFile = (path: string) =>
	lstatSync(path, { throwIfNoEntry: false })?.isFile() ?? false;
