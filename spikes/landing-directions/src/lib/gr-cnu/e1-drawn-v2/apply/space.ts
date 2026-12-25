// Where things lie in the photograph of the old house and the people before it. Units: 1700 to the width of the photograph as
// it was taken; the pictures go on past it on both sides and over the roof. A wide screen and an upright phone have their own.
import type { Cam, Rect } from '../walk/cam.js';
import { clamp } from '../walk/timeline.js';

export type Cut = 'd' | 'p';
export const CUTS = ['d', 'p'] as const;

/** What each picture shows: all there is, and closer up the part the page opens on. */
export const LIES: Record<Cut, Rect> = { d: { x: -499, y: -200, w: 2698, h: 1156.25 }, p: { x: 452, y: -350, w: 815.5, h: 1450 } };
export const NEAR: Record<Cut, Rect> = { d: { x: 300, y: 370, w: 1100, h: 586.25 }, p: { x: 662, y: 230, w: 378, h: 726.25 } };
/** The house whole as the page ends on it, for a screen that would show the first of them larger than it is. */
export const HOUSE: Rect = { x: -60, y: -60, w: 1840, h: 1016.25 };
/** The one in the middle, with the shadow at their feet: laid over any of the others. */
export const ONE: Rect = { x: 512, y: 575, w: 410, h: 347 };
/** What the pencil draws lies in here (person.ts); the style sheet of Stage.svelte lays this part of the photograph out. */
export const DRAWN: Rect = { x: 620, y: 570, w: 300, h: 365 };
/** The same place as the four pictures of the choosing show it. */
export const SPOT: Rect = { x: 681, y: 530, w: 340, h: 425 };

/** The edge of the roof, under the open sky; just under the shoes; the foot of the photograph; the middle of the five. */
const [ROOF, SHOES, FOOT, MIDDLE] = [140, 924, 956.25, 860];

/**
 * The last view on a stage of w × h px: the house whole under as much sky as the words there take (`clear` px), and the five
 * before it. A low, wide stage gives up the ground before their feet to be filled from side to side; one that is wider still has
 * the paper at its sides.
 */
export function whole(cut: Cut, first: Cam, w: number, h: number, clear: number): Cam {
	const r = LIES[cut];
	const roomy = (h - clear) / (FOOT - ROOF);
	const filled = Math.min(w / r.w, (h - clear) / (SHOES - ROOF));
	const k = Math.min(first.k, Math.max(h / r.h, cut === 'd' ? Math.max(roomy, filled) : Math.max(w / r.w, Math.min(w / 640, roomy))));
	const wide = w / k;
	return {
		k,
		x: wide > r.w ? r.x + (r.w - wide) / 2 : clamp(MIDDLE - wide / 2, r.x, r.x + r.w - wide),
		y: clamp(ROOF - clear / k, Math.max(r.y, SHOES - h / k), (cut === 'd' ? FOOT : r.y + r.h) - h / k)
	};
}
