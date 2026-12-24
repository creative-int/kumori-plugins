import { type ParseArgsConfig, parseArgs } from "node:util";

type Options = NonNullable<ParseArgsConfig["options"]>;
type Values = Record<string, unknown>;

/**
 * Runs one command of this repo. An argument it does not know is refused with
 * exit code 2 before anything happens; a problem found is exit code 1.
 */
export function runCommand(
	usage: string,
	options: Options,
	run: (values: Values) => boolean,
): void {
	let values: Values;
	try {
		({ values } = parseArgs({
			options: { ...options, help: { type: "boolean", short: "h" } },
		}));
	} catch (error) {
		console.error(`${(error as Error).message}\n\n${usage}`);
		process.exitCode = 2;
		return;
	}
	if (values.help) {
		console.log(usage);
		return;
	}
	try {
		process.exitCode = run(values) ? 0 : 1;
	} catch (error) {
		console.error((error as Error).message);
		process.exitCode = 1;
	}
}
