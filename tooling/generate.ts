/** `pnpm generate`: writes every generated file, or checks them with `--check`. */
import { join } from "node:path";
import { kumori } from "../kumori.config.ts";
import { runCommand } from "./command.ts";
import { drift, generate } from "./repo.ts";

const ROOT = join(import.meta.dirname, "..");
const USAGE = `Usage: pnpm generate [--check]

Generate kumori plugin manifests from kumori.config.ts.

Options:
  --check   fail when a generated file or a README block is stale
  --help    show this help text
`;

runCommand(USAGE, { check: { type: "boolean" } }, ({ check }) => {
	if (!check) {
		for (const path of generate(ROOT, kumori)) console.log(`wrote: ${path}`);
		console.log("generated files are up to date.");
		return true;
	}
	const stale = drift(ROOT, kumori);
	for (const { path } of stale) console.error(`stale: ${path}`);
	if (stale.length > 0) {
		console.error(
			`\n${stale.length} generated file(s) are stale. Run \`pnpm generate\` and commit.`,
		);
		return false;
	}
	console.log("generated files are up to date.");
	return true;
});
