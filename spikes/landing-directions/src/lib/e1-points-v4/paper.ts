// A paper's title and the name of the journal or conference it appeared in, cut into the pieces a line
// may break between, so that a line of a list of papers breaks where the sense does: between phrases,
// not wherever the column happens to fill.
//
// - A phrase opens with a word that opens one ('of', 'for', 'with', 'during', 'using' …), after a comma,
//   a colon or a dash, and at a bracket of more words than one ('(Transactions of AIJ)'). 'and', 'or' and
//   'vs.' open one only after two words or more of the phrase before them ('Parameter estimation | and
//   uncertainty assessment'), so a pair stays whole ('Operation and control strategies', 'between
//   centralized and decentralized pumping systems', 'of Heat and Mass Transfer').
// - A phrase that fits the narrowest column is kept on one line ('fits' here and below: at most `max` characters
//   and, by the estimate, `room` em, a little under that column). A longer one moves to the next line whole
//   where the column can hold it (see Parts: its width in em, against the column's), and where the column
//   cannot, it runs on like the rest of the text, breaking only between its clusters.
// - No line ends on a word that leads into what follows ('of', 'a', 'the', 'and', 'inter-'), a word is
//   never broken at its hyphen or en dash ('air-source', 'thermal\u2013hydraulic'), and a bracket of one word
//   stays with the word before it ('test (TPT)'): each such cluster where it is no wider than `room`, however
//   many characters it has (one with a character of no known width, as 'of \u03b1', is not held together).
// - The end is a piece of two words or more and about `min` characters, so that, where such a piece fits
//   the narrowest column, the last line never holds one word alone.

import type { Lang } from '#lib/site/topics.js';

/** words that open a phrase */
const OPEN = new Set(
	'of for in on to by with without within into from at under over between through across during via using considering including enabling depending toward towards among against along around regarding per as than while where when which that whose due'.split(
		' '
	)
);
/** words that join two things: they open a phrase only after two words or more */
const JOIN = new Set(['and', 'or', 'nor', 'vs', 'versus', '&']);
/** words that lead into the word after them, so a line never ends on one */
const LEAD = new Set([...OPEN, ...JOIN, 'a', 'an', 'the', 'its', 'their', 'part']);

/** a word without the quotes, brackets and stops around it */
const bare = (w: string) => w.replace(/^[("'\u2018\u201c]+|[)"'\u2019\u201d.,;:!?]+$/g, '').toLowerCase();
const width = (s: string) => [...s].length;
const dash = (w: string) => /^[\u2013\u2014-]$/.test(w);

/** a part of a text: kept on one line (`keep`), or a longer phrase in its clusters (`inner`), `em` wide */
export type Part = { text: string; keep: boolean; inner?: Part[]; em?: number };

/** how wide each character is, in em, in a face the lists are drawn in (at the titles' and the names' weights, in
 *  both engines): its advance, with the most a pair it is in comes out wider than its two letters alone (kerning,
 *  the arrows '->' and '<-'), rounded up; a letter in `lower` and `upper` (a-z, A-Z) in hundredths. A Latin letter
 *  with a mark counts as the letter and a quarter em (none is wider), and any other character of Hanken Grotesk as
 *  `other`, the widest of them (Œ) */
type Face = { lower: number[]; upper: number[]; digit: number; signs: [string, number][]; other: number; times?: boolean };
const FACES: Record<Lang, Face> = {
	// the English pages: Hanken Grotesk
	en: {
		lower: [55, 59, 52, 59, 54, 34, 52, 56, 24, 24, 54, 27, 84, 56, 58, 59, 59, 42, 47, 36, 56, 53, 75, 53, 53, 48],
		upper: [65, 61, 71, 69, 59, 57, 74, 69, 26, 56, 65, 50, 85, 68, 75, 56, 78, 61, 57, 59, 66, 66, 97, 65, 61, 59],
		digit: 0.56,
		signs: [
			[' .,:;\'()[]{}!|\u00a0\u2018\u2019', 0.27],
			['`', 0.3],
			['-\u2013/*"\u00b0\u00b2\u00b3\u00b7', 0.42],
			['_\\\u201c\u201d', 0.46],
			['$+=~^?\u00d7\u2212\u00b5', 0.6],
			['\u2026', 0.68],
			['&#', 0.7],
			['%', 0.75],
			['<>', 0.78],
			['@', 0.88],
			['\u2014', 1.06]
		],
		other: 1.02
	},
	// the Korean pages: Pretendard, and Hanken Grotesk where it has no letter; an 'x' between figures may be drawn as a
	// multiplication sign (`times`)
	ko: {
		lower: [54, 61, 54, 60, 56, 38, 59, 58, 23, 29, 54, 24, 85, 57, 57, 59, 59, 39, 51, 35, 56, 55, 80, 54, 55, 52],
		upper: [67, 63, 70, 70, 58, 57, 75, 72, 26, 52, 68, 59, 87, 73, 73, 62, 73, 62, 61, 62, 71, 70, 97, 63, 70, 61],
		digit: 0.63,
		signs: [
			['\'', 0.21],
			[' .,:;\u00a0\u00b7', 0.26],
			['!', 0.27],
			['|\u2018', 0.32],
			['/', 0.34],
			['(\u2019', 0.35],
			['[{"', 0.38],
			[')]}', 0.39],
			['\u00b2', 0.4],
			['\u00b3\\', 0.42],
			['\u00b0_', 0.43],
			['-', 0.44],
			['\u201c', 0.45],
			['\u2013', 0.48],
			['`*?', 0.49],
			['\u201d', 0.51],
			['\u00b5#', 0.61],
			['$\u00d7\u2212&', 0.62],
			['+=~<>', 0.63],
			['^', 0.67],
			['\u2026', 0.78],
			['@', 0.88],
			['%', 0.89],
			['\u2014', 0.96]
		],
		other: 1.13,
		times: true
	}
};
/** the characters Hanken Grotesk has (its Latin, Latin Extended and Vietnamese sets); any other may be drawn in
 *  another face, of a width not known here */
const FACE = /^[\u0020-\u007e\u00a0-\u017e\u018f\u0192\u019d\u01a0-\u01a1\u01af-\u01b0\u01cd-\u01d4\u01e6-\u01e7\u01ea-\u01eb\u01fa-\u01ff\u0218-\u021b\u0232-\u0233\u0237\u0259\u0272\u02c6-\u02c7\u02da\u02dc-\u02dd\u02f5-\u02f6\u0300-\u0301\u0303-\u0304\u0308-\u0309\u0323\u1e20-\u1e21\u1e44-\u1e45\u1e80-\u1e85\u1e9e\u1ea0-\u1ef9\u2013-\u2014\u2018-\u201a\u201c-\u201e\u2020\u2022\u2026\u2039-\u203a\u2044\u20ab-\u20ac\u20b1\u20b3-\u20b4\u20b8\u20bd\u2122\u2212\u2215]$/u;
/** the width of a text in em in a face, a little (1%) over the sum of its characters, so a phrase is moved whole only
 *  to a line that surely holds it; a text with a character outside Hanken Grotesk has no known width (Infinity),
 *  and is never kept on one line */
const measure = (f: Face) => {
	const sign = new Map(f.signs.flatMap(([cs, w]) => [...cs].map((c) => [c, w] as const)));
	const advance = (ch: string): number => {
		const c = ch.charCodeAt(0);
		if (c >= 97 && c <= 122) return f.lower[c - 97] / 100;
		if (c >= 65 && c <= 90) return f.upper[c - 65] / 100;
		if (c >= 48 && c <= 57) return f.digit;
		if (!FACE.test(ch)) return Infinity;
		const w = sign.get(ch);
		if (w !== undefined) return w;
		const base = ch.normalize('NFD')[0];
		return base !== ch && /[A-Za-z]/.test(base) ? advance(base) + 0.25 : f.other;
	};
	return (s: string) => 1.01 * [...(f.times ? s.replace(/(?<=\d)x(?=\d)/g, '\u00d7') : s)].reduce((n, ch) => n + advance(ch), 0);
};
const EM: Record<Lang, (s: string) => number> = { en: measure(FACES.en), ko: measure(FACES.ko) };

/** the words in clusters a line breaks inside only where one is wider than `room` or of no known width (see
 *  `part`): a leading word with the word after it ('of a hybrid'),
 *  a word ending in a hyphen with what follows ('inter- and intra-individual'), a dash with the word after
 *  it, and a bracket of one word with the word before it ('test (TPT)'); a word joined by a hyphen or an en
 *  dash ('air-source', 'behavior\u2013driven') is kept whole */
function clusters(words: string[]): string[][] {
	const out: string[][] = [];
	let cur: string[] = [];
	for (let i = 0; i < words.length; i++) {
		const w = words[i];
		const next = words[i + 1];
		cur.push(w);
		const one = !!next && /^\(/.test(next) && /\)[.,;:]?$/.test(next);
		const leads = !!next && (LEAD.has(bare(w)) || /[-\u2013]$/.test(w) || dash(w) || one);
		if (!leads) {
			out.push(cur);
			cur = [];
		}
	}
	if (cur.length) out.push(cur);
	return out;
}

/** the clusters in phrases (see above) */
function group(cs: string[][]): string[][][] {
	const gs: string[][][] = [];
	let inBracket = false;
	for (const c of cs) {
		const g = gs.at(-1);
		const prev = g?.at(-1)?.at(-1) ?? '';
		const first = bare(c[0]);
		const content = g ? g.flat().filter((w) => !LEAD.has(bare(w))).length : 0;
		// a bracket of more words than one is a phrase of its own, and nothing inside it opens another
		const opensBracket = /^\(/.test(c[0]) && !/\)[.,;:]?$/.test(c[0]);
		const opens =
			!g ||
			opensBracket ||
			(!inBracket && (/[,;:]$/.test(prev) || dash(c[0]) || OPEN.has(first) || (JOIN.has(first) && content >= 2)));
		if (opens) gs.push([c]);
		else g.push(c);
		if (opensBracket) inBracket = true;
		if (c.some((w) => /\)[.,;:]?$/.test(w))) inBracket = false;
	}
	return gs;
}

const text = (g: string[][]) => g.map((c) => c.join(' ')).join(' ');
const words = (g: string[][]) => g.flat().length;

/** a phrase as a part: kept whole where it fits the narrowest column (`fits`), else one that moves to the
 *  next line whole, inside which the clusters are kept where that column holds them (`holds`: only their
 *  width counts, a cluster is never cut for its letters), and its last ones stay together where they fit
 *  that column, so that where it runs on no line of it holds its last word alone ('Test)'): what its last 'and'
 *  joins on, where that is more than a word ('of ground | and ground heat exchanger'), else the words after its last hyphened word, the noun they lead to ('Privacy-preserving | transfer learning framework'), else
 *  two words or more of about `min` characters. Where no such end fits ('small' and one long word), the last
 *  word may stand alone */
function part(g: string[][], fits: (t: string) => boolean, holds: (t: string) => boolean, min: number, em: (t: string) => number): Part {
	const t = text(g);
	if (fits(t)) return { text: t, keep: true };
	let k = g.length - 1;
	const h = g.findLastIndex((c) => c.some((w) => /\p{L}[-\u2013]\p{L}/u.test(w)));
	const j = g.findLastIndex((c, i) => i > 0 && JOIN.has(bare(c[0]))), joined = j > 0 ? g.slice(j).flat().slice(1) : [];
	if (joined.length > 1 && !joined.slice(0, -1).some((w) => /[.,;:]$/.test(w)) && fits(text(g.slice(j)))) k = j;
	else if (h >= 0 && h < g.length - 1 && words(g.slice(h + 1)) >= 2 && fits(text(g.slice(h + 1)))) k = h + 1;
	else while (k > 0 && (words(g.slice(k)) < 2 || width(text(g.slice(k))) < min) && fits(text(g.slice(k - 1)))) k--;
	if (words(g.slice(k)) < 2 || !fits(text(g.slice(k)))) k = g.length;
	const inner: Part[] = g.slice(0, k).map((c) => ({ text: c.join(' '), keep: (c.length > 1 || /[-\u2013]/.test(c[0])) && holds(c.join(' ')) }));
	if (k < g.length) inner.push({ text: text(g.slice(k)), keep: true });
	return { text: t, keep: false, inner, em: em(t) };
}

/** a text in parts: its phrases, and an end of two words or more and about `min` characters. A phrase, or
 *  the end of one, kept on one line is at most `max` characters and `room` em wide, and a cluster kept inside
 *  a longer phrase `room` em: none is wider than the narrowest column */
function parts(s: string, max: number, min: number, room: number, em: (t: string) => number): Part[] {
	const holds = (t: string) => em(t) <= room;
	const fits = (t: string) => width(t) <= max && holds(t);
	// white space a line may break at (U+0085 too) is one space; a no-break space, as between a number and its
	// unit, stays, even at either end; one standing alone between spaces goes with the word before it (or, at
	// the start, the word after it), never on its own
	const ws: string[] = [];
	for (const w of s.replace(/(?:[^\S\u00a0]|\u0085)+/g, ' ').split(' ')) {
		if (!w) continue;
		const lone = (x: string) => /^[\u00a0 ]+$/.test(x);
		if (ws.length && (lone(w) || lone(ws[ws.length - 1]))) ws[ws.length - 1] += ' ' + w;
		else ws.push(w);
	}
	if (!ws.length) return [];
	if (fits(ws.join(' '))) return [{ text: ws.join(' '), keep: true }];
	const gs = group(clusters(ws));
	// a last phrase of one word or shorter than `min` takes in the phrases before it ('with thermal-hydraulic
	// characteristics of soil', 'and Hydrothermal Energy, 2026'); where that does not fit, its last clusters
	// stay together inside it
	let k = gs.length - 1;
	while (k > 0 && (words(gs.slice(k).flat()) < 2 || width(text(gs.slice(k).flat())) < min)) k--;
	const end = gs.slice(k).flat();
	gs.length = k;
	return [...gs.map((g) => part(g, fits, holds, min, em)), part(end, fits, holds, min, em)];
}

/** a paper's title in parts: a phrase of up to 32 characters and 17.5em stays on one line (the narrowest
 *  title column is 17.8em, at 360px) */
export const titleParts = (title: string, lang: Lang = 'en') => parts(title, 32, 14, 17.5, EM[lang]);

/** the name of the journal or conference, with the year where the list is not in years ('…, 2026'): a phrase
 *  of up to 34 characters and 18.5em stays on one line (the narrowest venue column is 18.9em, 274px beside
 *  the titles at 1024px) */
export const venueParts = (name: string, year?: number, lang: Lang = 'en') =>
	parts(Number.isFinite(year) ? `${name}, ${year}` : name, 34, 12, 18.5, EM[lang]);
