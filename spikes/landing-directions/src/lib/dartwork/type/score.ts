// The score: how much scroll each part of the pinned stage takes, in screens. It is built from
// the number of fields, so the page is as long as the list in content.ts makes it.

export const SPAN = {
	/** The opening sentence, at rest. */
	open: 0.06,
	/** The opening sentence becomes the first question. */
	first: 0.36,
	/** A question, at rest. */
	ask: 0.08,
	/** The hidden letters are found and become the word. */
	find: 0.32,
	/** The word does what its field does. */
	act: 0.3,
	/** The word, at rest. */
	hold: 0.05,
	/** The word and what is left of the question become the next sentence. */
	reform: 0.3,
	/** The way the work goes, at rest. */
	about: 0.3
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
	const aboutAt = at + SPAN.about * 0.4;
	add('about', n);
	return { segs, total: at, askAt, aboutAt };
}
