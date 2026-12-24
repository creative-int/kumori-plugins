/** JSON Schema validation with one readable line per error. */
import { type AnySchemaObject, type ErrorObject, type ValidateFunction, Ajv } from "ajv";
import { Ajv2020 } from "ajv/dist/2020.js";
import formats from "ajv-formats";

const OPTIONS = { allErrors: true, strict: false };
const draft07 = formats.default(new Ajv(OPTIONS));
const draft2020 = formats.default(new Ajv2020(OPTIONS));

const compiled = new Map<string, ValidateFunction>();

export function validate(schema: AnySchemaObject, value: unknown): string[] {
	const key = JSON.stringify(schema);
	let check = compiled.get(key);
	if (!check) {
		const ajv = String(schema.$schema).includes("2020-12") ? draft2020 : draft07;
		// Compiled without its $id, so that two versions of one schema can meet in one run.
		check = ajv.compile({ ...schema, $id: undefined });
		compiled.set(key, check);
	}
	return check(value) ? [] : (check.errors ?? []).map(describe);
}

function describe({ instancePath, message, params }: ErrorObject): string {
	const detail =
		params.additionalProperty ?? params.allowedValue ?? params.allowedValues;
	const suffix = detail === undefined ? "" : `: ${JSON.stringify(detail)}`;
	return `${instancePath || "/"} ${message}${suffix}`;
}
