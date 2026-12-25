// One photograph holds the whole page: the front of a building on the day four kinds of partners are at work on it,
// 1600 × 1200 units. The camera stands before all of it, goes up to each of the four, and back. The same frame was
// taken twice more on an evening after the work was done, before the lamps were lit and after.
import type { Cam } from '../walk/cam.js';

export const W = 1600;
export const H = 1200;

export type Who = 'energy' | 'design' | 'support' | 'build';
/** From the left to the right: they measure, draw, check and build. */
export const WHO: Who[] = ['energy', 'design', 'support', 'build'];

/** Where each group stands: the middle of what has to be seen of it, and how wide and high that is. */
const SPOT: Record<Who, { x: number; y: number; w: number; h: number }> = {
	energy: { x: 307, y: 814, w: 214, h: 212 },
	design: { x: 572, y: 858, w: 218, h: 214 },
	support: { x: 777, y: 880, w: 212, h: 214 },
	build: { x: 1066, y: 598, w: 332, h: 336 }
};
/** Nearer than this, in px to a unit, the photograph has nothing more to show. */
const NEAREST = 3.6;
/** Where the last view ends, in front of the plants along the wall: from there the page itself goes on down the picture. */
export const FOOT = 951;
/** The left end of the last view on a stage too narrow for the whole building: its door, and the reading room beside that. */
const DOOR = 178;

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(lo, hi), Math.max(lo, v));

/** The camera before one of the four, in a stage `w` px wide with `h` px of it free of words. */
export function spotCam(who: Who, w: number, h: number): Cam {
	const s = SPOT[who];
	const k = Math.max(w / W, Math.min(w / s.w, h / s.h, NEAREST));
	return { k, x: clamp(s.x - w / k / 2, 0, W - w / k), y: clamp(s.y - h / k / 2, 0, H - h / k) };
}

/** The camera before the finished building, from its roof down to the plants. */
export function lastCam(w: number, h: number): Cam {
	const k = Math.max(w / W, h / FOOT);
	const wide = w / k;
	return { k, x: clamp(wide < 1330 ? DOOR : (W - wide) / 2, 0, W - wide), y: FOOT - h / k };
}

/** The lamps, in the order they go on: the entrance and the four windows of the reading room, then the two floors over
 *  them. For each the part of the picture it lights, and how softly that ends: at the sides, at the top and at the foot. */
export type Lamp = { x: number; y: number; w: number; h: number; soft: [number, number, number] };
const COLS = [
	[253, 359],
	[492, 601],
	[750, 861],
	[1006, 1118],
	[1269, 1383]
] as const;
const PIERS = [186, 424, 678, 934, 1191, 1446] as const;
const ground = PIERS.slice(1).map((right, i): Lamp => ({ x: PIERS[i] - 20, y: 684, w: right - PIERS[i] + 40, h: 300, soft: [40, 8, 90] }));
const floor = (top: number) => COLS.map(([a, b]): Lamp => ({ x: a - 10, y: top - 8, w: b - a + 20, h: 120, soft: [8, 6, 8] }));
export const LAMPS: Lamp[] = [...ground, ...floor(475), ...floor(257)];
