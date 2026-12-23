// The page's time. The stage is pinned while the page scrolls REEL screens under it: before the whole front, up to each of
// the four in turn, and back, while the evening after the work comes over the wall from where it was being built, as far as
// the door, and the lamps go on.
import { clamp, smooth } from '../poc/land/timeline.js';

/** Before everything; on the way to the i-th; before it; on the way back; before the finished building. */
export type Kind = 'open' | 'go' | 'at' | 'back' | 'last';
type Seg = { kind: Kind; i: number; len: number };
/** `len` is in screens of scrolling. */
const SEGS: Seg[] = [
	{ kind: 'open', i: 0, len: 0.12 },
	{ kind: 'go', i: 0, len: 0.46 },
	{ kind: 'at', i: 0, len: 0.2 },
	{ kind: 'go', i: 1, len: 0.32 },
	{ kind: 'at', i: 1, len: 0.2 },
	{ kind: 'go', i: 2, len: 0.32 },
	{ kind: 'at', i: 2, len: 0.2 },
	{ kind: 'go', i: 3, len: 0.42 },
	{ kind: 'at', i: 3, len: 0.22 },
	{ kind: 'back', i: 3, len: 1.06 },
	{ kind: 'last', i: 3, len: 0.2 }
];
export const REEL = SEGS.reduce((a, s) => a + s.len, 0);
const START = SEGS.map((_, i) => SEGS.slice(0, i).reduce((a, s) => a + s.len, 0) / REEL);

export type Moment = { kind: Kind; i: number; t: number };
export function moment(p: number): Moment {
	let n = 0;
	for (let j = 0; j < SEGS.length; j++) if (p >= START[j]) n = j;
	const end = n + 1 < SEGS.length ? START[n + 1] : 1;
	const { kind, i } = SEGS[n];
	return { kind, i, t: clamp((p - START[n]) / (end - START[n])) };
}

// ── on the way back ──
/** How far the camera is. */
export const away = (t: number) => smooth(0, 0.62, t);
/** How far the evening has come over the day, from the right to the left. */
export const evening = (t: number) => smooth(0.06, 0.6, t);
/** How far the j-th of `n` lamps is on: once the evening has come to the door, that one first and then the rest of the
 *  ground floor, two or three of them at a time. */
export const lamp = (j: number, n: number, t: number) => smooth(0, 1, clamp((t - 0.62 - (j / n) * 0.27) / 0.09));
/** The street lamp and the neighbours' windows. */
export const all = (t: number) => smooth(0.88, 1, t);
