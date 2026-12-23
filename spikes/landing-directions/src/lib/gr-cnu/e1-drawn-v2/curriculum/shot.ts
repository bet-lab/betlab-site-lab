// The page's time. The stage is pinned while the page scrolls REEL screens under it: before the two sheets, the second round
// of drawing on both, the two laid one over the other, made one drawing, taken up, and the building after the work. Everything
// on the stage is a function of one number, 0 – 1 — except the opening, which plays by the clock once its picture has come
// (the one building steps apart into two, each gets its paper, and what is there is drawn), and is over at once for a
// reader who scrolls. Where the title leaves no room for two (`tight`), the one building gets the paper and all of that
// drawing, and it comes apart into the two when the title has gone.
import { clamp, smooth } from '../poc/land/timeline.js';

const ORDER = ['first', 'deep', 'both', 'slide', 'one', 'lift', 'last'] as const;
export type Kind = (typeof ORDER)[number];
/** In screens of scrolling. One is as long as the other. */
const LEN: Record<'roomy' | 'tight', Record<Kind, number>> = {
	roomy: { first: 0.24, deep: 0.86, both: 0.12, slide: 0.8, one: 0.64, lift: 0.84, last: 0.3 },
	tight: { first: 0.34, deep: 1.06, both: 0.1, slide: 0.68, one: 0.62, lift: 0.72, last: 0.28 }
};
export const REEL = ORDER.reduce((a, kind) => a + LEN.roomy[kind], 0);

export type Moment = { kind: Kind; t: number };
export function moment(p: number, tight: boolean): Moment {
	const len = LEN[tight ? 'tight' : 'roomy'];
	let left = p * REEL;
	for (const kind of ORDER) {
		if (left < len[kind]) return { kind, t: clamp(left / len[kind]) };
		left -= len[kind];
	}
	return { kind: 'last', t: 1 };
}
/** How far through a piece of the page's time it is: 0 before it, 1 after it. */
export const through = (m: Moment, kind: Kind) => (m.kind === kind ? m.t : ORDER.indexOf(m.kind) > ORDER.indexOf(kind) ? 1 : 0);

// ── the opening, in ms ──
const span = (from: number, to: number) => (ms: number) => clamp((ms - from) / (to - from));
const eased = (from: number, to: number) => (ms: number) => smooth(from, to, ms);
export type Opening = {
	/** How far the two are apart; how far the paper has come down over each; how far the drawing of what is there has come. */
	apart: (ms: number) => number;
	laid: readonly [(ms: number) => number, (ms: number) => number];
	drawn: (ms: number) => number;
	long: number;
};
export const openingOf = (tight: boolean): Opening =>
	tight
		? { apart: () => 0, laid: [eased(500, 1700), eased(500, 1700)], drawn: span(1450, 3700), long: 3700 }
		: { apart: eased(450, 1850), laid: [eased(1650, 2650), eased(1870, 2870)], drawn: span(2450, 4500), long: 4500 };

// ── after it ──
/** Where the title had to go first: how far the two have come apart since. */
export const parted = (t: number) => smooth(0.02, 0.42, t);
/** The second round of drawing. */
export const deepen = (t: number, tight: boolean) => clamp((t - (tight ? 0.48 : 0.04)) / (tight ? 0.5 : 0.92));
/** The two sheets on their way over one another. */
export const over = (t: number) => smooth(0.1, 1, t);
/** How far what lies under the upper sheet has been traced on it. */
export const traced = (t: number) => clamp((t - 0.3) / 0.65);
/** How far the one sheet has been taken up. */
export const lifted = (t: number) => smooth(0.02, 1, t);
