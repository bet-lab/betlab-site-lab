// The page's time. The stage is pinned while the page scrolls REEL screens under it: the whole campus on the desk, down to
// the one building, and before it, where the floor the school is on is coloured in.
import { clamp, smooth } from '../poc/land/timeline.js';

/** Before the whole sheet; on the way down; before the building. */
export type Kind = 'open' | 'go' | 'here';
type Seg = { kind: Kind; len: number };
/** `len` is in screens of scrolling. */
const SEGS: Seg[] = [
	{ kind: 'open', len: 0.08 },
	{ kind: 'go', len: 1.12 },
	{ kind: 'here', len: 0.34 }
];
export const REEL = SEGS.reduce((a, s) => a + s.len, 0);
const START = SEGS.map((_, i) => SEGS.slice(0, i).reduce((a, s) => a + s.len, 0) / REEL);

export type Moment = { kind: Kind; t: number };
export function moment(p: number): Moment {
	let n = 0;
	for (let j = 0; j < SEGS.length; j++) if (p >= START[j]) n = j;
	const end = n + 1 < SEGS.length ? START[n + 1] : 1;
	return { kind: SEGS[n].kind, t: clamp((p - START[n]) / (end - START[n])) };
}

// ── on the way down ──
/** How far the camera is. */
export const down = (t: number) => smooth(0, 1, t);
/** How far the lamplit photograph has given way to plain paper. */
export const plain = (t: number) => smooth(0.34, 0.78, t);
/** How far the last drawing, the building and what is round it, is left alone on the paper. */
export const alone = (t: number) => smooth(0.6, 0.86, t);
/** What is said before the building. */
export const said = (t: number) => smooth(0.8, 1, t);
/** How far the floor is coloured in, once the camera has all but come to rest. */
export const coloured = (kind: Kind, t: number) => (kind === 'here' ? smooth(0, 1, clamp(0.42 + (t / 0.5) * 0.58)) : kind === 'go' ? smooth(0, 1, clamp((t - 0.86) / 0.14) * 0.42) : 0);
