// The landing's sheets, each on the picture it was measured on: 0 the neighbourhood behind the studio window, 1 – 5
// the five buildings in the order the camera meets them. Whatever the shape of the screen, a sheet lies wholly on it:
// here is which paper a sheet has there, and which part of the picture is shown so that it does.
import type { Quad } from '../../about/pencil.js';
import type { Plan } from './hand.js';
import { W, type Rect } from './media.js';
import { FX, STILLS, clamp } from './timeline.js';
import { village } from './s0.js';
import { house } from './s1.js';
import { library } from './s2.js';
import { tenement } from './s3.js';
import { roof } from './s4.js';
import { lane } from './s5.js';

export const SHEETS: readonly Plan[] = [village, house, library, tenement, roof, lane];

/** Where the words stand: over the picture beside the sheet, the same on a low screen where they take more of it, or under the picture. */
export type Words = 'beside' | 'low' | 'under';

/** Which paper a sheet has where `w` units of its picture are on the screen: the narrower one wherever the words need the room. */
const kind = (w: number, words: Words) => (w <= 640 ? 'p' : words === 'under' || (words === 'beside' && w > 1210) ? 'd' : 'f');

/**
 * The paper a sheet has where this part of its picture is on the screen. On a screen so wide that the picture is cut above
 * and below, the paper is shorter: clear of the header, and of the edge where the picture melts into the ground.
 */
export function paperOf(plan: Plan, part: Rect, words: Words = 'beside'): Quad {
	const q = plan.paper[kind(part.w, words)];
	const [a, b, c, d] = q;
	const down = Math.max(0, part.y + part.h * 0.115 - Math.min(a[1], b[1]));
	const up = Math.max(0, Math.max(c[1], d[1]) - part.y - part.h * (words === 'under' ? 0.9 : 0.98));
	return down || up ? [[a[0], a[1] + down], [b[0], b[1] + down], [c[0], c[1] - up], [d[0], d[1] - up]] : q;
}

/** How near the side of the screen a paper may come, in the picture's units. */
const EDGE = 16;
/** The sheet laid at a still: each building has two, before the work and after it. */
const sheetAtStill = (i: number) => +(/^h(\d)/.exec(STILLS[i])?.[1] ?? 0);

/**
 * Where the wide cut's crop holds at still i, across (0 – 1), on a screen that shows `w` units of it: where the scene
 * wants it, moved only as far as its paper needs to lie wholly on the screen. With the words under the picture nothing
 * has to be kept free for them: the paper in the middle.
 */
export function fxOf(i: number, w: number, words: Words): number {
	const room = W - w;
	const k = sheetAtStill(i);
	if (!k || room < 1) return FX[i];
	const [a, b, c, d] = SHEETS[k].paper[kind(w, words)];
	const left = Math.min(a[0], d[0]);
	const right = Math.max(b[0], c[0]);
	const want = words === 'under' ? (left + right - w) / 2 : FX[i] * room;
	return clamp(Math.min(Math.max(want, right + EDGE - w), left - EDGE), 0, room) / room;
}
