/** `pnpm smoke`: prints every problem the repository check finds. Needs no network and no sign-in. */
import { join } from "node:path";
import { kumori } from "../kumori.config.ts";
import { checkRepo } from "./check.ts";
import { runCommand } from "./command.ts";

const ROOT = join(import.meta.dirname, "..");
const USAGE = `Usage: pnpm smoke

Checks everything this repo ships: manifests, setup files, the skill and the
files around them. No token or network access is needed.
`;

runCommand(USAGE, {}, () => {
	const problems = checkRepo(ROOT, kumori);
	for (const { file, rule, message } of problems) {
		console.error(`${file}: ${message} [${rule}]`);
	}
	if (problems.length > 0) {
		console.error(`\n${problems.length} problem(s) found.`);
		return false;
	}
	console.log("kumori plugin smoke OK: no problems found.");
	return true;
});
