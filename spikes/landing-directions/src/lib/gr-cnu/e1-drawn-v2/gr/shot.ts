// The page's time. The stage is pinned while the page scrolls REEL screens under it: before the wall, back to the whole
// building, the sheet of tracing paper over it and off it again, out over the neighbourhood, and the sheet over that.
// Everything on the stage is a function of one number, 0 – 1 — except the wall's own opening, which plays by the clock
// once its pictures have come, and is over at once for a reader who scrolls.
import { clamp, smooth } from '../poc/land/timeline.js';

export type Kind = 'wall' | 'back' | 'house' | 'stand' | 'far' | 'town' | 'rest';
/** `len` is in screens of scrolling. */
export const SEGS: { kind: Kind; len: number }[] = [
	{ kind: 'wall', len: 0.24 },
	{ kind: 'back', len: 0.72 },
	{ kind: 'house', len: 1.24 },
	{ kind: 'stand', len: 0.28 },
	{ kind: 'far', len: 0.72 },
	{ kind: 'town', len: 1.1 },
	{ kind: 'rest', len: 0.12 }
];
export const REEL = SEGS.reduce((a, s) => a + s.len, 0);
const START = SEGS.map((_, i) => SEGS.slice(0, i).reduce((a, s) => a + s.len, 0) / REEL);

export type Moment = { kind: Kind; t: number };
export function moment(p: number): Moment {
	let i = 0;
	for (let n = 0; n < SEGS.length; n++) if (p >= START[n]) i = n;
	const end = i + 1 < SEGS.length ? START[i + 1] : 1;
	return { kind: SEGS[i].kind, t: clamp((p - START[i]) / (end - START[i])) };
}
/** Before (-1), in (0) or after (1) a piece of the page's time. */
export const side = (m: Moment, kind: Kind) => Math.sign(SEGS.findIndex((s) => s.kind === m.kind) - SEGS.findIndex((s) => s.kind === kind));

// ── the opening ──────────────────────────────────────────────────────────────────────────────────

/** When each of the five comes over the wall from the right, in ms, and how long it is on its way. */
const COMES = [300, 1000, 1500, 2000, 2500] as const;
const LONG = 1250;
/** How long the opening is. */
export const OPENING = COMES[4] + LONG;
/** The opening's clock may not pass the coming of a picture that is not there yet. */
export const until = (has: (i: number) => boolean) => COMES.find((_, i) => !has(i)) ?? OPENING;
/** How far the edge of the i-th has come, 0 – 1. The thermal image passes over the whole wall; the rest slow down into their places. */
export function come(i: number, ms: number) {
	const t = clamp((ms - COMES[i]) / LONG);
	return i ? 1 - (1 - t) ** 3 : t * t * (3 - 2 * t);
}

// ── the sheet over the neighbourhood ─────────────────────────────────────────────────────────────

/** How far the roll has laid it. */
export const spread = (t: number) => smooth(0, 0.2, t);
/** How far the drawing of the i-th of `n` buildings is: one after another, two or three under way at a time. */
export const sketched = (i: number, n: number, t: number) => clamp((t - 0.15 - (i * 0.6) / (n - 1)) / 0.23);
