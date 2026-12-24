/**
 * The repository on disk: reads the hand-written sources, compares the
 * generated files with what is there, and writes them.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { KumoriConfig } from "../kumori.config.ts";
import { render, type Sources } from "./render.ts";

export function readSources(root: string): Sources {
	return {
		readme: readText(root, "README.md"),
		license: readText(root, "LICENSE"),
	};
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
			return !existsSync(file) || readFileSync(file, "utf8") !== content;
		});
}

/** Writes what differs and returns the paths. Everything is rendered before the first write. */
export function generate(root: string, config: KumoriConfig): string[] {
	const changes = drift(root, config);
	for (const { path, content } of changes) {
		mkdirSync(dirname(join(root, path)), { recursive: true });
		writeFileSync(join(root, path), content);
	}
	return changes.map(({ path }) => path);
}

function readText(root: string, path: string): string {
	const file = join(root, path);
	if (!existsSync(file)) throw new Error(`${path} is missing.`);
	return readFileSync(file, "utf8");
}
