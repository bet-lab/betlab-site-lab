// Where the place lies. It was photographed from where the desk was, so it is told in the units of the desk's photograph
// (../courses/space.ts), and the building stands exactly where its model does.
import { LIES, type Cut } from '../courses/space.js';
import type { Rect } from '../walk/media.js';
import { clamp } from '../walk/timeline.js';

/** The part of the place each picture of it shows. An upright phone's goes on past the desk's, to the neighbours on the left. */
export const PLACE: Record<Cut, Rect> = { d: LIES.d, p: { x: 430, y: -200, w: 650, h: 1205.5 } };
/** The forecourt has a second picture, from before anybody stood in it. */
export const YARD: Rect = { x: 590, y: 640, w: 310, h: 265 };
/** What the last view has in its middle, across. */
const MIDDLE: Record<Cut, number> = { d: 862, p: 730 };

/** The last view, from the first: as much of the place as its picture has, on a stage of the same shape. */
export function whole(cut: Cut, first: Rect): Rect {
	const { x, y, w, h } = PLACE[cut];
	const wide = Math.min(w, (h * first.w) / first.h);
	// a stage so wide that the first view has the whole width already
	if (first.w >= wide) return first;
	const tall = (wide * first.h) / first.w;
	return { x: clamp(MIDDLE[cut] - wide / 2, x, x + w - wide), y: y + h - tall, w: wide, h: tall };
}

/** The view `t` of the way from one to the other. */
export const between = (a: Rect, b: Rect, t: number): Rect => ({
	x: a.x + (b.x - a.x) * t,
	y: a.y + (b.y - a.y) * t,
	w: a.w + (b.w - a.w) * t,
	h: a.h + (b.h - a.h) * t
});
