/**
 * Sentences that must not reach a person or an agent, whatever file they are
 * in: text that asks for a prompt, and text that asks for a secret.
 */

/** The only ways the word may be used. */
const ALLOWED = [
	/\bno prompts?\b/gi, // the product rule
	/\bnever add prompt text\b/gi, // the same rule, said to an agent
	/"defaultPrompt"/g, // what Codex calls its example requests
	/\bwhen (?:Claude|Cursor) prompts\b/g, // a client asking the person to sign in
];

const PROMPT = [
	/\bprompts?\b/i,
	/\bin your own words\b/i,
	/(?<!\b(?:never|not|don't) )\bdescrib(?:e|ing) (?:the|your|what|how)\b[^.]{0,20}\b(?:subject|photo|picture|image|look|sticker)\b/i,
	/\b(?:make|draw|create|generate)\b[^.]{0,20}\bstickers? of (?:an?|some) /i,
];

export function asksForPrompt(text: string): string | undefined {
	const rest = ALLOWED.reduce(
		(left, allowed) => left.replace(allowed, ""),
		text.replace(/\s+/g, " "),
	);
	return firstMatch(rest, PROMPT);
}

const SECRET = [
	/\bauthorization["']?\s*:\s*["']?\w/i,
	/\bbearer [\w.~+/-]{8,}/i,
	/(?<!\b(?:never|not|don't) )\b(?:paste|send|share|give|enter|type)\b(?: \w+){0,4} (?:tokens?|passwords?|secrets?|credentials?|api keys?)\b/i,
];

export function asksForSecret(text: string): string | undefined {
	return firstMatch(text.replace(/\s+/g, " "), SECRET);
}

/** Formats of real keys, for any file at all. */
const KEY_FORMATS = [
	/\b[spr]k_(?:live|test)_\w{8,}/,
	/\bgh[pousr]_\w{20,}/,
	/\bxox[abeprs]-[\w-]{10,}/,
	/\beyJ[\w-]{10,}\.[\w-]{10,}\./,
	/-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];

export function holdsKey(text: string): boolean {
	return KEY_FORMATS.some((format) => format.test(text));
}

function firstMatch(text: string, patterns: RegExp[]): string | undefined {
	for (const pattern of patterns) {
		const match = pattern.exec(text);
		if (!match) continue;
		const start = Math.max(0, match.index - 25);
		return text.slice(start, match.index + match[0].length + 25).trim();
	}
	return undefined;
}
