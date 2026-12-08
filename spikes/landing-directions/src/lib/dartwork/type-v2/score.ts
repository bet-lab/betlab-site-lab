// The score: how much scroll each part of the pinned stage takes, in screens. It is built from
// the number of fields, so the page is as long as the list in content.ts makes it.

export const SPAN = {
	/** The opening, at rest: its own letters have already moved. */
	open: 0.08,
	/** The opening gives way to the first question. */
	first: 0.34,
	/** A question, at rest. */
	ask: 0.08,
	/** The hidden letters are found and become the word. */
	find: 0.3,
	/** The word does what its field does. */
	act: 0.4,
	/** The word, at rest. */
	hold: 0.08,
	/** The word leaves and the next sentence is written. */
	reform: 0.24,
	/** The way the work goes: three steps, one after another. */
	about: 0.55
};

export type Kind = 'open' | 'first' | 'ask' | 'find' | 'act' | 'hold' | 'reform' | 'about';
export type Seg = { kind: Kind; i: number; from: number; to: number };

export function score(n: number) {
	const segs: Seg[] = [];
	let at = 0;
	const add = (kind: Kind, i: number) => {
		segs.push({ kind, i, from: at, to: at + SPAN[kind] });
		at += SPAN[kind];
	};
	add('open', -1);
	add('first', -1);
	const askAt: number[] = [];
	for (let i = 0; i < n; i++) {
		askAt.push(at + SPAN.ask * 0.5);
		add('ask', i);
		add('find', i);
		add('act', i);
		add('hold', i);
		add('reform', i);
	}
	const aboutAt = at + SPAN.about * 0.16;
	add('about', n);
	return { segs, total: at, askAt, aboutAt };
}
