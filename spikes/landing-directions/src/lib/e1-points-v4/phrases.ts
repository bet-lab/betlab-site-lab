// A short text cut into the pieces a line may break between, so that a line breaks where the sense
// does: after a comma or a sentence, or before a word that opens a phrase ('and', 'of', 'under' …),
// never inside a list joined by ' · ', a title with its name ('Prof. Shukuya'), an institution's name
// ('Technical University of Denmark'), or a Korean determiner and its word ('그 예측으로'). The end of
// the text is one piece of two words or more, so no line holds one word alone.

/** words that open a phrase: a line may break before one (two in a row open one phrase: 'in and around') */
const OPEN = new Set(
	'and or but nor with without within in into inside of at for to from by on under over between through across including as that which who whose before after then via than while where when'.split(
		' '
	)
);
/** of these, the ones a name keeps inside it when the words on both sides are capitalized */
const IN_NAME = new Set(['of', 'for', 'and', 'on', 'in', 'de', 'the']);
/** a word that makes the capitalized words around it an institution's name */
const INSTITUTION =
	/^(university|institute|school|college|laboratory|society|academy|centre|center|agency|ministry|foundation|department|dept|faculty|hospital)$/;
/** possessives common inside names ('Women's University', 'Center for Women's Health', 'King's College') */
const IN_NAME_POSSESSIVE = /^(women|men|children|king|queen|people)['\u2019]s$/;
/** a word of capitals only (an institution's acronym: 'KAIST', 'MIT') */
const ACRONYM = /^\p{Lu}{2,}$/u;
/** Korean determiners, which stay with the word after them */
const DETERMINER = new Set(['그', '이', '저', '각', '모든', '여러', '새', '옛', '그런', '이런']);

/** a word without the quotes, brackets and stops around it */
const strip = (w: string) => w.replace(/^[("'\u2018\u201c]+|[)"'\u2019\u201d.,;:!?]+$/g, '');
const bare = (w: string) => strip(w).toLowerCase();
const capital = (w: string | undefined) => !!w && /^[("'\u2018\u201c]*\p{Lu}/u.test(w);
/** width in characters; a Hangul syllable counts double */
const width = (s: string) => [...s].reduce((n, ch) => n + (/[\u3131-\ud7a3]/.test(ch) ? 2 : 1), 0);
/** words, counting each word of a ' · ' list and not the dots */
const words = (s: string) => s.split(/[\s\u00a0]+/).filter((w) => w && w !== '·').length;

/** an institution's word, also with a possessive or a Korean particle on it ('University's', 'University와')
 *  and inside a word already joined by no-break spaces ('National\u00a0University') */
const institution = (w: string | undefined) =>
	!!w && w.split('\u00a0').some((p) => INSTITUTION.test(bare(p).replace(/(?:['\u2019]s|[\u3131-\ud7a3]+)$/u, '')));
/** the last word of a token ('university' in 'Hosei\u00a0university') */
const last = (w: string | undefined) => w?.split('\u00a0').at(-1);
/** a word with a Korean particle on it ('MIT와', 'University와'): a name ends with it */
const particle = (w: string | undefined) => /[\u3131-\ud7a3]$/u.test(strip(last(w) ?? ''));

/** a Korean determiner, also after opening quotes or brackets ('\u201c이', '\u300c이') */
const determiner = (w: string | undefined) =>
	!!w && DETERMINER.has(w.replace(/^[(\["'\u2018\u201c\u300c\u300e\u3008\u300a\uff08]+/u, ''));

/** the words, with the ones that must not part joined by no-break spaces */
function tokens(text: string): string[] {
	const ws = text
		.replace(/ · /g, '\u00a0·\u00a0')
		.replace(/\b(Prof\.|Dr\.) /g, '$1\u00a0')
		.split(' ')
		.filter(Boolean);
	/** the capitalized words from `k` on, up to a joining or opening word or a lowercase word, or through a comma or stop */
	const run = (k: number) => {
		const r: string[] = [];
		while (capital(ws[k]) && !OPEN.has(bare(ws[k]))) {
			r.push(ws[k]);
			if (/[,;:.]$/.test(ws[k++])) break;
		}
		return r;
	};
	/** an institution's word or an acronym ('Yale University', 'KAIST', 'MIT's') */
	const names = (w: string) => institution(w) || ACRONYM.test(strip(w).replace(/['\u2019]s$/u, ''));
	/** whether the capitalized words from `k` on are another institution's name: they hold an institution
	 *  word or an acronym, or end in a lowercase institution word ('Tokyo city university') */
	const another = (k: number) => {
		const r = run(k);
		if (r.some(names)) return true;
		if (!r.length || /[,;:.]$/.test(r[r.length - 1])) return false;
		const e = k + r.length;
		return institution(ws[e]) || (!!ws[e] && !OPEN.has(bare(ws[e])) && !capital(ws[e + 1]) && institution(ws[e + 1]));
	};
	const out: string[] = [];
	for (let i = 0; i < ws.length; i++) {
		if (institution(ws[i])) {
			// the name around it: capitalized words before (not 'AND', 'Of' …, nor one with a Korean particle),
			// and after (with 'of', 'for', 'of the', '&' … before a capital, and 'at' in 'University at Buffalo'
			// or 'University of Texas at Tyler'), up to a word with a Korean particle or a possessive;
			// a word before is taken back only while it is still a piece of its own (not joined)
			let a = i;
			let j = out.length;
			while (
				a > 0 &&
				j > 0 &&
				capital(last(ws[a - 1])) &&
				!OPEN.has(bare(ws[a - 1])) &&
				!particle(ws[a - 1]) &&
				!/[,;:.]$/.test(ws[a - 1]) &&
				out[j - 1] === ws[a - 1]
			) {
				a--;
				j--;
			}
			let b = i;
			for (;;) {
				if (/[,;:.]$/.test(ws[b]) || particle(ws[b])) break;
				// a possessive goes on only if it is common inside names or the capitalized words after it reach an
				// institution's word ('Center for Women's Health', 'University of King's College'), and never after
				// the institution's own word ('Korea University's | Hana Square', 'University of Bath's | Open Day')
				if (
					/['\u2019]s$/u.test(strip(ws[b])) &&
					(institution(ws[b]) || !(IN_NAME_POSSESSIVE.test(bare(ws[b])) || run(b + 1).some(institution)))
				)
					break;
				const join = ws[b + 1] === '&' ? 'and' : bare(ws[b + 1] ?? '');
				// a capitalized word goes on the name, unless it is a joining or opening word ('AND', 'Of')
				if (capital(ws[b + 1]) && !IN_NAME.has(join) && !OPEN.has(join)) {
					b++;
					continue;
				}
				const at = join === 'at' && (institution(last(ws[b])) || ws.slice(i + 1, b).some((w) => bare(w) === 'of'));
				if (!(IN_NAME.has(join) || at) || !(capital(last(ws[b])) || institution(last(ws[b])))) break;
				let c = b + 2;
				if (join !== 'the' && bare(ws[c] ?? '') === 'the') c++;
				if (!capital(ws[c])) break;
				// 'and' goes on only into words that are not another institution's name or an acronym, and never
				// right after the institution's own word ('… Institute of Science and Technology', but not
				// '… University and Yale University', 'University of Seoul and KAIST' or '… and Tokyo city university');
				// 'at' neither goes into another institution's name ('University of Bath at Yale University')
				if (join === 'and' && (institution(last(ws[b])) || another(c))) break;
				if (at && run(c).some(names)) break;
				b = c;
			}
			out.splice(j);
			out.push(ws.slice(a, b + 1).join('\u00a0'));
			i = b;
		} else if (determiner(last(ws[i])) && i + 1 < ws.length) {
			// determiners in a row go with the word after the last of them ('이 모든 건물에서'), also one that
			// ends a ' · ' list ('옛 건물 · 새 건물에서')
			let b = i + 1;
			while (determiner(last(ws[b])) && b + 1 < ws.length) b++;
			out.push(ws.slice(i, b + 1).join('\u00a0'));
			i = b;
		} else out.push(ws[i]);
	}
	return out;
}

export type Piece = { text: string; keep: boolean };

/**
 * The pieces of `text`: phrases a line may break between, each kept on one line (`keep`) unless wider
 * than `max` characters. The last piece holds two words or more and is about `min` characters wide,
 * taking in whole phrases before it while it stays within `max`; a last phrase wider than `max` keeps
 * only its last words together, if they fit within `max`. A long text (a paragraph, over three times `max`) keeps only its end,
 * at least 20 characters (a fair part of its long lines): its lines are long enough to break anywhere.
 */
export function phrases(text: string, min = 12, max = 28): Piece[] {
	// a run of white space that a line may break at becomes one space, also when a no-break space stands
	// among it ('Heat, \u00a0 and'); a run of no-break spaces alone stays
	text = text.replace(/[\s\u0085]*(?:[^\S\u00a0\u2007\u202f]|\u0085)[\s\u0085]*/g, ' ').trim();
	if (!text) return [];
	const long = width(text) > 3 * max;
	if (long) min = Math.max(min, 20);
	const ws = tokens(text);
	const groups: string[][] = [];
	ws.forEach((w, i) => {
		const prev = ws[i - 1];
		// a joining word inside a name ('Journal of Building …'), but not one between two institutions' names
		const name = IN_NAME.has(bare(w)) && capital(prev) && capital(ws[i + 1]) && !institution(prev) && !institution(ws[i + 1]);
		const opens = i > 0 && (/[,;:.!?]$/.test(prev) || (OPEN.has(bare(w)) && !OPEN.has(bare(prev)) && !name));
		if (opens || !groups.length) groups.push([w]);
		else groups[groups.length - 1].push(w);
	});
	const join = (gs: string[][]) => gs.flat().join(' ');

	let k = groups.length - 1;
	while (k > 0) {
		const end = join(groups.slice(k));
		if (words(end) >= 2 && width(end) >= min) break;
		if (words(end) >= 2 && width(join(groups.slice(k - 1))) > max) break;
		k--;
	}
	const pieces: Piece[] = long
		? k > 0
			? [{ text: join(groups.slice(0, k)), keep: false }]
			: []
		: groups.slice(0, k).map((g) => ({ text: g.join(' '), keep: width(g.join(' ')) <= max }));
	const end = groups.slice(k).flat();
	if (width(end.join(' ')) <= max) return [...pieces, { text: end.join(' '), keep: true }];
	// too wide to keep whole: its last words, two or more and about `min` characters, stay together
	// (taking in a word before them only while they stay within `max`)
	let i = end.length - 1;
	while (i > 0) {
		const tail = end.slice(i).join(' ');
		if (words(tail) >= 2 && width(tail) >= min) break;
		if (words(tail) >= 2 && width(end.slice(i - 1).join(' ')) > max) break;
		i--;
	}
	// (if even the last two words are wider than `max`, the column may be too narrow for them: the end is not
	// tied, and its phrases stay as they are, or in a long text it is filled like the rest)
	const tail = end.slice(i).join(' ');
	if (words(tail) < 2 || width(tail) > max)
		return long
			? [...pieces, { text: end.join(' '), keep: false }]
			: [...pieces, ...groups.slice(k).map((g) => ({ text: g.join(' '), keep: width(g.join(' ')) <= max }))];
	const head = end.slice(0, i).join(' ');
	const last = pieces.at(-1);
	// one word left before them ('and') goes with the phrase before it, so it never stands on a line alone
	if (i === 1 && last?.keep && width(`${last.text} ${head}`) <= max) last.text += ` ${head}`;
	else if (i > 0) pieces.push({ text: head, keep: false });
	return [...pieces, { text: tail, keep: true }];
}
