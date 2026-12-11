// Where this page's lines may break. The words come whole from #lib/site (facts, topics, works)
// and from copy.ts; here they are cut into pieces that a line may break between, not inside
// (Lines.svelte keeps each piece whole, unless it is wider than the column itself). Nothing is
// reworded: joined again, the pieces are the text. A text that no rule here matches is set as it is.
import { lab } from '#lib/site/facts.js';

/** A run of words to keep on one line: the exact words, or a pattern for them. */
export type Keep = string | RegExp;
export type Piece = { text: string; keep: boolean };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Cut `text` into pieces. Every run matched by `keep` is kept whole; with `tail`, so are the last
 * `tail` words (a short text then never ends on one word alone).
 */
export function pieces(text: string, keep: readonly Keep[] = [], tail = 0): Piece[] {
	const runs: [number, number][] = [];
	for (const k of keep) {
		// every match in the text: global, never sticky (a sticky pattern would only look at the start)
		const re = typeof k === 'string' ? new RegExp(escape(k), 'g') : new RegExp(k.source, `${k.flags.replace(/[gy]/g, '')}g`);
		for (const m of text.matchAll(re)) if (m[0]) runs.push([m.index, m.index + m[0].length]);
	}
	const n = Number.isFinite(tail) ? Math.floor(tail) : 0;
	if (n > 0) {
		// the last n words, or all of them when there are no more than n
		const words = [...text.matchAll(/\S+/g)];
		const last = words[words.length - 1];
		if (words.length > 1) runs.push([words[Math.max(0, words.length - n)].index, last.index + last[0].length]);
	}
	// A piece starts and ends where a line may break: at a space (not a no-break space, which binds
	// the words on either side) or after a slash, which stays with the word before it. It takes in
	// the punctuation that touches it («pumps,», «R.», «J-H.»), as a line could otherwise break
	// between a piece and its comma. Pieces that then overlap become one; two that meet after a slash
	// stay two, as a line may break there.
	const space = (c: string) => /\s/.test(c) && !/[\u00A0\u2007\u202F]/.test(c);
	for (const r of runs) {
		while (r[0] > 0 && !space(text[r[0] - 1]) && text[r[0] - 1] !== '/') r[0]--;
		while (r[1] < text.length && !space(text[r[1]]) && text[r[1] - 1] !== '/') r[1]++;
	}
	runs.sort((a, b) => a[0] - b[0]);
	const merged: [number, number][] = [];
	for (const r of runs) {
		const last = merged[merged.length - 1];
		if (last && r[0] < last[1]) last[1] = Math.max(last[1], r[1]);
		else merged.push([...r]);
	}
	const out: Piece[] = [];
	let at = 0;
	for (const [a, b] of merged) {
		if (a > at) out.push({ text: text.slice(at, a), keep: false });
		out.push({ text: text.slice(a, b), keep: true });
		at = b;
	}
	if (at < text.length) out.push({ text: text.slice(at), keep: false });
	return out;
}

/**
 * A short word that joins goes with the word after it, so that no line ends on «of», «and» or
 * «for the» (chained: «in and around buildings» is one piece).
 */
const joins: Keep = /\b(?:(?:a|an|the|of|for|and|or|in|on|at|to|by|with|from|under|around|into|vs\.)\s+)+[^\s/]+/;

/**
 * The five areas' names, in the parts a name may break between. Mostly an adjective or a noun
 * alone, then the rest of the phrase (a conjunction goes with what it joins). These are display
 * type, so where the parts are far apart in length the two lines' balance comes first: «Indoor and
 * urban / environment», not «Indoor / and urban environment».
 */
export const areaName: Keep[] = ['decision making', 'AI-driven', 'and control', 'energy systems', 'Indoor and urban'];

/** A short line of words (an area's line about itself, the opening note): its last two words stay together. */
export const short: Keep[] = [joins, 'heat pumps'];
export const TAIL = 2;

/** The opening note: «… data science / for the way buildings are heated, …». */
export const openNote: Keep[] = [...short, 'the way buildings'];

/** Terms of the field that read as one, in the titles of the publications listed here. */
const terms: Keep[] = [
	'air-source heat pump boiler',
	'refrigerant cycle',
	'performance validation',
	'ground heat exchanger',
	'ground source heat pump system',
	'transfer learning',
	'building energy forecasting',
	'fully anonymized data',
	'exergy analysis',
	'heat conduction:',
	'Quantitative guidelines',
	'pseudo vs. fully unsteady-state methods',
	'heat pump'
];

/** A publication's title. */
export const paperTitle: Keep[] = [joins, ...terms];

/** Institutions and their parts that a line must not split. */
const institutions: Keep[] = [
	lab.fullName,
	lab.university,
	/\b(?:Technical )?University of [A-Z][a-z]+/,
	/\b[A-Z][a-z]+(?: city)? university\b/,
	/\bProf\. [A-Z][a-z]+/
];

/** The lab's statement: its institutions, and the field's name for where it works. */
export const statement: Keep[] = [...institutions, 'built environment'];

/** A news item's title: names, a season's conference, an acronym with its year. */
export const newsTitle: Keep[] = [joins, ...institutions, /\b(?:[Ss]pring|[Ss]ummer|[Aa]utumn|[Ww]inter) [Cc]onference\b/, /\b[A-Z]{3,} \d{4}\b/];

/**
 * The heading over the lab's statement: display type, so where it takes two lines they keep an
 * even length in every engine («Engineering for the / built environment»).
 */
export const aboutHead: Keep[] = ['Engineering for the', 'built environment'];

/** A publication's authors: each surname with its initials. */
export const authors: Keep[] = [/[A-Z][\p{L}'’-]+ [A-Z]{1,3}\b/u];

/**
 * Inside a journal's name, which breaks only when the column cannot hold it: a short word that
 * joins goes with the word after it («Journal of the Korean Society / for Geothermal and
 * Hydrothermal Energy.»).
 */
export const journal: Keep[] = [joins];

/** A publication's venue: the journal, and then its year, issue and pages («2026 Nov;38(11):608–618.»). */
export function venueParts(venue: string): { journal: string; gap: string; cite: string } {
	const m = /^(.*?\.)(\s+)(\d{4}\b.*)$/.exec(venue);
	return m ? { journal: m[1], gap: m[2], cite: m[3] } : { journal: venue, gap: '', cite: '' };
}
