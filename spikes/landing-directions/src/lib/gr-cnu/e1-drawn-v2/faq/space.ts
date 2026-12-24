// The room the questions are asked in, and where everything stands in it. Its photograph is measured in units, 1333 to its
// width and 1000 to its height. Each thing is a picture of its own with its shadow, cut out of that photograph, so it can be
// laid on the empty room, or on the paper over it, where it stood.
import type { Cam, Rect } from '../walk/cam.js';

/** The room itself first; then the things, from the farthest to the nearest. The lines of plan.ts say by number whose they are. */
export const THINGS = ['room', 'window', 'sheets', 'poster', 'table', 'photos', 'laptop', 'files', 'model', 'person', 'stools', 'steps'] as const;
export type Thing = Exclude<(typeof THINGS)[number], 'room'>;
export const ORDER = THINGS.slice(1) as Thing[];

/** The whole photograph. */
export const WHOLE: Rect = { x: 0, y: 0, w: 1333.333, h: 1000 };

/** Where the picture of each thing lies. */
export const LIES: Record<Thing, Rect> = {
	window: { x: 867.58, y: 49.087, w: 465.753, h: 474.886 },
	sheets: { x: 472.032, y: 86.758, w: 391.781, h: 97.717 },
	poster: { x: 472.032, y: 206.906, w: 131.963, h: 181.279 },
	table: { x: 603.025, y: 206.621, w: 199.087, h: 133.562 },
	photos: { x: 603.881, y: 341.039, w: 196.804, h: 78.995 },
	laptop: { x: 627.854, y: 493.721, w: 148.402, h: 104.452 },
	files: { x: 779.11, y: 530.822, w: 202.626, h: 61.644 },
	model: { x: 958.904, y: 351.027, w: 342.466, h: 245.434 },
	person: { x: 251.142, y: 242.58, w: 291.096, h: 610.731 },
	stools: { x: 536.53, y: 670.662, w: 385.274, h: 305.365 },
	steps: { x: 878.995, y: 642.123, w: 454.338, h: 322.489 }
};

/** What the eye goes to when its question is opened: the thing and a little of what is round it. */
export const LOOK: Record<Thing, Rect> = {
	window: { x: 880, y: 46, w: 453, h: 478 },
	sheets: { x: 462, y: 66, w: 412, h: 140 },
	poster: { x: 440, y: 196, w: 196, h: 202 },
	table: { x: 588, y: 192, w: 230, h: 160 },
	photos: { x: 592, y: 330, w: 220, h: 102 },
	laptop: { x: 604, y: 478, w: 196, h: 126 },
	files: { x: 770, y: 508, w: 214, h: 104 },
	model: { x: 948, y: 336, w: 352, h: 268 },
	person: { x: 250, y: 236, w: 246, h: 590 },
	stools: { x: 560, y: 660, w: 356, h: 296 },
	steps: { x: 950, y: 634, w: 344, h: 312 }
};

/** What is seen with it, so that what hangs beside it is not cut off. */
const WITH: Partial<Record<Thing, { x: number; w: number }>> = {
	table: { x: 464, w: 348 },
	photos: { x: 464, w: 348 }
};

/** Where a press means it, the nearest first. */
export const TOUCH: readonly (readonly [Thing, Rect])[] = [
	['steps', { x: 978, y: 646, w: 290, h: 280 }],
	['stools', { x: 572, y: 672, w: 330, h: 266 }],
	['person', { x: 278, y: 246, w: 190, h: 566 }],
	['model', { x: 970, y: 360, w: 292, h: 230 }],
	['laptop', { x: 636, y: 496, w: 126, h: 94 }],
	['files', { x: 788, y: 532, w: 178, h: 52 }],
	['photos', { x: 604, y: 341, w: 194, h: 77 }],
	['table', { x: 604, y: 208, w: 194, h: 128 }],
	['poster', { x: 474, y: 208, w: 126, h: 176 }],
	['sheets', { x: 474, y: 88, w: 388, h: 94 }],
	['window', { x: 882, y: 50, w: 451, h: 474 }]
];

/** The lower part of the room: from over the heads of those in it to its foot. */
const HEADS = 800;

/**
 * A stage: its size in px, the pixels to a px, and whether the questions are beside it or under it. So much of it is not the
 * picture's: at its top what is hidden under the head of the page, at its left what the title stands on, of the `words` px it
 * takes as the page opens.
 */
export type Stage = { w: number; h: number; ratio: number; beside: boolean; top: number; side: number; words: number };

/**
 * The whole room, as the style sheet of the stage lays it too while the page is at its top. Over the questions it draws back
 * as its top goes under the head of the page, so that no one in it loses their head, and comes to the middle as the title goes.
 */
export function homeOn({ w, h, beside, top, side, words }: Stage): Cam {
	if (beside) {
		const k = Math.min(w / 1128, h / 960);
		const spare = h - WHOLE.h * k;
		return { k, x: -Math.min(w - WHOLE.w * k, -120 * k) / k, y: -Math.min(spare, Math.max(0, spare * 0.42 - 24)) / k };
	}
	const k = Math.min(w / 1083.333, h / WHOLE.h, (h - top) / HEADS);
	const spare = w - WHOLE.w * k;
	return { k, x: -(spare > 0 ? spare * (words ? 0.5 + (0.5 * side) / words : 0.5) : spare) / k, y: WHOLE.h - h / k };
}

/** The view that has a thing in the middle of what can be seen of the stage: from its `top` down, and right of the title and of what the edge fades over there (`soft`); at most `most` px to a unit. */
export function viewOf(t: Thing, { w, h, top, side }: Stage, soft: number, most: number): Cam {
	const [r, by] = [LOOK[t], WITH[t]];
	const [vw, vh] = [w - side - soft, h - top];
	const k = Math.min((vw * 0.96) / r.w, (vh * 0.94) / r.h, by ? vw / by.w : most, most);
	// never past the end of the photograph where that can be helped
	const hold = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
	let x = r.x + r.w / 2 - (w - vw / 2) / k;
	if (by) x = hold(x, by.x + by.w - w / k, by.x - (side + soft) / k);
	return {
		k,
		x: hold(x, -side / k, WHOLE.w - w / k),
		y: hold(r.y + r.h / 2 - (top + vh / 2) / k, -top / k, WHOLE.h - h / k)
	};
}
