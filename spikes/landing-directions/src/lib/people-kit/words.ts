// Where a line may not break, for what the profiles print from the record: no line ends on a word of
// its own, and a school or a course is kept in pieces that mean something.

/** the text split before its last `n` words: [what may break, what stays together] */
export function tie(text: string, n = 2): [string, string] {
	const words = text.split(' ');
	if (words.length <= n) return ['', text];
	return [words.slice(0, -n).join(' ') + ' ', words.slice(-n).join(' ')];
}

const year = /\b(?:19|20)\d\d\b/;

/**
 * Where a paper appeared, in the units a reader takes it in: the journal or the conference, then for
 * a conference its place ('Syracuse, NY, USA:'), then the year with what follows it (volume, pages,
 * a paper's number). The record separates these with '. ', ', ' or ': ', and a name from what it
 * adds in brackets ('Journal of Environmental Engineering (Transactions of AIJ).'). A year with
 * nothing after it goes with the place (or the name) before it, so it never ends up alone on a line.
 * A unit short enough for the narrowest column is kept on one line; a longer one is kept whole
 * where the column can hold it and breaks inside only where it cannot.
 */
export function venueUnits(s: string, fits = 38): { text: string; keep: boolean }[] {
	const pieces = s.split(/(?<=[.,:]) | (?=\()/);
	// the year is looked for before the name is split, so a year inside the name is never taken for it
	let at = pieces.findIndex((p, i) => i > 0 && year.test(p));
	// 'Journal of the Korean Society for …': the society's name is a unit of its own, so a line breaks
	// before it rather than inside it
	const society = /^(Journal of (?:the )?)((?:Korean |Japanese |International )?(?:Society|Institute|Association)\b.*)$/.exec(pieces[0]);
	if (society) {
		pieces.splice(0, 1, society[1].trimEnd(), society[2]);
		if (at > 0) at++;
	}
	if (at < 0) at = pieces.length;
	const name = society ? 2 : 1;
	let from = at;
	while (from > name && at - from < 3 && pieces[from - 1].length <= 16) from--;
	const units = pieces.slice(0, from);
	const place = pieces.slice(from, at).join(' ');
	const tail = pieces.slice(at).join(' ');
	if (place) units.push(place);
	if (tail && tail.length <= 6 && units.length) units[units.length - 1] += ' ' + tail;
	else if (tail) units.push(tail);
	return units.map((text) => ({ text, keep: text.length <= fits }));
}

/**
 * Where a paper appeared, by name only: the journal or the conference, without its place, year,
 * volume or pages ('Applied Energy', 'Annual SHASE Conference'). A year inside the name stays, and so
 * does a part after a colon ('Journal of Physics: Energy'): only short parts that follow a comma just
 * before the year are taken for a place or a date.
 */
export function venueName(s: string): string {
	const pieces = s.split(/(?<=[.,:;]) /);
	const at = pieces.findIndex((p, i) => i > 0 && year.test(p));
	if (at < 0) return s.replace(/[.,:;]$/, '');
	let from = at;
	while (from > 1 && at - from < 3 && pieces[from - 1].length <= 16 && pieces[from - 2].endsWith(',')) from--;
	return pieces.slice(0, from).join(' ').replace(/[.,:;]$/, '');
}

/** an author list as names, each with the comma that follows it ('Choi W,', 'Ooka R') */
export const authorNames = (s: string) => s.split(/(?<=,) /);

/**
 * A text in pieces, with each of `names` kept whole ('Chonnam National University' in the lab's
 * statement): a piece with `keep` set may not break inside.
 */
export function keepWhole(text: string, names: string[]): { text: string; keep: boolean }[] {
	const out: { text: string; keep: boolean }[] = [];
	let rest = text;
	for (;;) {
		const hits = names.map((n) => ({ n, at: rest.indexOf(n) })).filter((h) => h.at >= 0);
		if (!hits.length) break;
		const first = hits.reduce((a, b) => (b.at < a.at ? b : a));
		if (first.at > 0) out.push({ text: rest.slice(0, first.at), keep: false });
		out.push({ text: first.n, keep: true });
		rest = rest.slice(first.at + first.n.length);
	}
	if (rest) out.push({ text: rest, keep: false });
	return out;
}

/**
 * The end of a short text kept together: the last words, never fewer than two (a ' · ' between
 * words does not count as one), up to about `min` characters (a Hangul syllable counts double).
 * [what may break, what stays together]
 */
export function tieEnd(text: string, min = 12): [string, string] {
	const words = [...text.matchAll(/\S+/g)];
	const width = (w: string) => [...w].reduce((n, ch) => n + (/[\u3131-\ud7a3]/.test(ch) ? 2 : 1), 0);
	let i = words.length;
	let len = 0;
	let real = 0;
	while (i > 0) {
		const w = words[--i][0];
		len += width(w) + (len ? 1 : 0);
		if (w !== '·') real++;
		if (real >= 2 && len >= min) break;
	}
	// cut where the first word kept together starts; the spaces stay as they were
	const cut = i > 0 ? (words[i].index ?? 0) : 0;
	return [text.slice(0, cut), text.slice(cut)];
}

/** a number and its unit stay on one line ('30 °C') */
export const keepUnits = (s: string) => s.replace(/(\d) (?=(?:°C|°F|K|%|kWh|kW|MW|m²|m)(?![\p{L}\p{N}_-]))/gu, '$1\u00a0');
