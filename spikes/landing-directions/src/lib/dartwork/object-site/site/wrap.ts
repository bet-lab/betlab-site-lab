// Where a line of the company's text may break. The words stay as the company wrote them; only the
// spaces between some of them change. In running text a range of numbers, a numbered reference
// ("Section 4.2") and the name of an institution stay whole. In a heading or a short line, besides,
// no line ends on a word that leans on the next one ("for", "and", "of"), and the last word never
// stands alone on a line. U+00A0 holds two words together; U+2060 holds a dash to the numbers on
// either side of it.
const NB = ' ';
const WJ = '⁠';

/** Names in the company's text that must stay on one line. */
const NAMES = ['Chonnam National University', 'University of Cambridge', 'Chemical and Biomolecular Engineering'].map(
	(n) => [new RegExp(n.replaceAll(' ', '[ \\u00a0]'), 'g'), n.replaceAll(' ', NB)] as const
);

/** Words that lean on the word after them. */
const LEAN = /(?<=^|\s)(a|an|the|of|for|and|or|in|on|at|to|by|with|from|as|is|be|via|into|per|than) (?=\S)/gi;

/** A number that belongs to the word before it. */
const NUMBERED = /\b(Sections?|Fig\.|Figure|Table|Chapter|Eq\.|No\.) (?=\d)/g;

/** A unit that belongs to the number before it. */
const UNIT = /(\d) (?=(?:°[CF]|%|K|W|kW|kWh|MW|MWh|h|min|s|ms|m|mm|cm|km|g|kg)(?![\p{L}\d]))/gu;

/** How many letters may be held together at the end of a line of the largest heading, so that the
 * held words still fit its narrowest column; smaller text can hold more. */
const PAIR = 20;

/** Running text: ranges, numbered references and names kept whole. */
export const line = (s: string) =>
	NAMES.reduce((t, [find, held]) => t.replace(find, held), s)
		.replace(NUMBERED, `$1${NB}`)
		.replace(UNIT, `$1${NB}`)
		.replace(/(\d)([–-])(\d)/g, `$1${WJ}$2${WJ}$3`);

const lean = (s: string) => s.replace(LEAN, `$1${NB}`);

/** The letters a piece of text shows (an entity such as `&amp;` is one). */
const size = (t: string) => t.replace(/&#?\w+;/g, '_').length;
/** Whether a piece holds a word, not only signs ("(", "→", "&"). */
const isWord = (t: string) => /[\p{L}\p{N}]/u.test(t.replace(/&#?\w+;/g, ''));

/**
 * The end of a text held together until it holds two words: signs between them ("per job (", "table
 * → type-specific") ride along. A text that begins with a space and is one word holds on to the
 * markup before it (code, a formula). Nothing is held if the held end would pass `pair` letters.
 */
const lastTwo = (s: string, pair: number) => {
	const [, body, end] = /^([\s\S]*?)(\s*)$/.exec(s) ?? ['', s, ''];
	const parts = body.split(' ');
	let from = parts.length - 1;
	let words = isWord(parts[from]) ? 1 : 0;
	while (from > 0 && words < 2 && parts[from - 1] !== '') {
		from--;
		if (isWord(parts[from])) words++;
	}
	const lead = from === 1 && parts[0] === '';
	const held = parts.slice(from).join(NB);
	if (from === parts.length - 1 && !lead) return s;
	if (size(held) >= pair) return s;
	return lead ? `${NB}${held}${end}` : `${parts.slice(0, from).join(' ')}${from > 0 ? ' ' : ''}${held}${end}`;
};

/** Words held together that would grow wider than `pair` letters let go of the first hold. */
const cap = (s: string, pair: number) =>
	s
		.split(' ')
		.map((held) => (held.length > pair ? held.replace(NB, ' ') : held))
		.join(' ');

/**
 * A heading, a name in a list, a line of one or two rows: no leaning word at a line's end and no
 * last word alone, as far as the words held together fit `pair` letters; then as `line`.
 */
export const title = (s: string, pair = PAIR) => line(cap(lean(lastTwo(s, pair)), pair));

/** A paragraph short enough to even out its lines (`text-wrap: balance`) instead of only mending its end. */
export const short = (s: string) => s.length < 300;

const SKIP = new Set(['math', 'pre', 'code', 'script', 'style']);
const VOID = new Set(['br', 'hr', 'img', 'source', 'wbr', 'col', 'input', 'meta', 'link']);
const HEADING = /^h[1-6]$/;
/** Elements whose content is text up to their own end tag: a `<` inside them opens nothing. */
const RAW = new Set(['script', 'style']);
/**
 * A comment, kept whole (an unclosed one runs to the end, as in a browser), or a tag: a name after `<`
 * or `</`, then its attributes, where a quoted value may hold `>`.
 */
const TAG = /<!--[\s\S]*?(?:-->|$)|<\/?[a-zA-Z][^>"']*(?:(?:"[^"]*"|'[^']*')[^>"']*)*>/;
/**
 * An opening tag read as a browser reads it: attribute by attribute, a quoted value taken whole (never
 * read for a name), the first of a name kept, a `/` inside an unquoted value part of it — so the tag
 * closes itself only with a `/` standing just before `>`.
 */
const readTag = (tag: string) => {
	const rest = tag.replace(/^<[^\t\n\f\r />]+/, '').slice(0, -1);
	const attrs = new Map<string, string>();
	let selfClosing = false;
	const step = /[\t\n\f\r ]+|\/|([^\t\n\f\r />][^\t\n\f\r />=]*)(?:[\t\n\f\r ]*=[\t\n\f\r ]*(?:"([^"]*)"|'([^']*)'|([^\t\n\f\r >]*)))?/y;
	for (let at = 0; at < rest.length; at = step.lastIndex) {
		step.lastIndex = at;
		const m = step.exec(rest)!;
		if (m[0] === '/') selfClosing = step.lastIndex === rest.length;
		else if (m[1]) {
			const name = m[1].toLowerCase();
			if (!attrs.has(name)) attrs.set(name, m[2] ?? m[3] ?? m[4] ?? '');
		}
	}
	return { attrs, selfClosing };
};
/** Elements of other vocabularies, the only ones a browser lets close themselves with `/>`. */
const FOREIGN = new Set(['math', 'svg']);
/** The blocks whose last two words are held together, with how many letters they may hold. */
const ENDS: Record<string, number> = { h2: 24, h3: 24, h4: 24, li: PAIR, figcaption: PAIR, td: 30, th: 30 };

/**
 * The same for a body of plain tags (a post): running text as `line`, headings as `title`, the end of
 * a heading, an item, a caption or a table cell held together, and a short paragraph marked
 * `class="short"`. Formulas and code are left as they are; with `box`, each formula on its own line
 * (`<math display="block">`) stands in a `<span>` of that class, for a box that scrolls it, and with
 * `tableBox` each table in a `<div>` of that class (the table itself stays a table: made a box that
 * scrolls and takes the focus, it would no longer be read as one).
 */
export const tidyHtml = (html: string, { box, tableBox }: { box?: string; tableBox?: string } = {}) => {
	const out: string[] = [];
	/** The open elements, each with the place in `out` of its own tag and of the texts inside it. */
	const open: { name: string; at: number; texts: number[]; boxed?: 'span' | 'div' }[] = [];
	const skipped = () => open.some((o) => SKIP.has(o.name));
	/** Hold the end of an element's text: of its last text that has a word, signs after it riding along. */
	const end = (el: { name: string; texts: number[] }) => {
		const pair = ENDS[el.name];
		const at = el.texts.findLast((t) => isWord(out[t]));
		if (pair && at !== undefined) out[at] = cap(lastTwo(out[at], pair), pair);
		el.texts = [];
	};
	const text = (piece: string) => {
		if (!piece) return;
		if (skipped()) {
			out.push(piece);
			return;
		}
		const heading = open.some((o) => HEADING.test(o.name));
		out.push(heading ? lean(line(piece)) : line(piece));
		for (const o of open) o.texts.push(out.length - 1);
	};
	const tags = new RegExp(TAG.source, 'g');
	let from = 0;
	for (let m = tags.exec(html); m; m = tags.exec(html)) {
		text(html.slice(from, m.index));
		from = tags.lastIndex;
		const piece = m[0];
		if (piece.startsWith('<!--')) {
			out.push(piece);
			continue;
		}
		// A tag's name runs to white space, `/` or `>` (so `script-tag` is not `script`).
		const head = /^<(\/?)([a-zA-Z][^\t\n\f\r />]*)/.exec(piece)!;
		const name = head[2].toLowerCase();
		const tag = head[1] ? undefined : readTag(piece);
		const closed = !!tag?.selfClosing && (FOREIGN.has(name) || open.some((o) => FOREIGN.has(o.name)));
		const formula = !!box && name === 'math' && tag?.attrs.get('display')?.trim().toLowerCase() === 'block' && !skipped();
		const table = !!tableBox && name === 'table' && !!tag && !skipped();
		const boxed = formula ? 'span' : table ? 'div' : undefined;
		if (boxed) out.push(`<${boxed} class="${formula ? box : tableBox}">`);
		out.push(piece);
		// A formula written as one self-closing tag has no end tag to close its box after.
		if (boxed && closed) out.push(`</${boxed}>`);
		if (head[1]) {
			const at = open.map((o) => o.name).lastIndexOf(name);
			if (at < 0) continue;
			const el = open[at];
			open.length = at;
			end(el);
			if (el.boxed) out.push(`</${el.boxed}>`);
			// A short paragraph (not one inside a formula or code) evens out its lines.
			const inner = out.slice(el.at + 1, -1).join('').replace(new RegExp(TAG.source, 'g'), '');
			if (name === 'p' && out[el.at] === '<p>' && !skipped() && short(inner)) out[el.at] = '<p class="short">';
		} else if (name === 'br') {
			// A line the text breaks by hand ends like a block.
			const el = open.findLast((o) => ENDS[o.name]);
			if (el) end(el);
		} else if (!VOID.has(name) && !closed) {
			open.push({ name, at: out.length - 1, texts: [], boxed });
			if (RAW.has(name)) {
				// Up to its own end tag (the name whole, in any case, then ASCII white space, `/` or `>`),
				// which the next turn reads as a tag.
				const endTag = new RegExp(`</${name}(?=[\\t\\n\\f\\r />])`, 'gi');
				endTag.lastIndex = from;
				const stop = endTag.exec(html)?.index ?? html.length;
				out.push(html.slice(from, stop));
				from = tags.lastIndex = stop;
			}
		}
	}
	text(html.slice(from));
	return out.join('');
};
