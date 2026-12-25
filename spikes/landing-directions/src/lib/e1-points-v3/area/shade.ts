// A summer day in a street, with trees and without: what a clear day early in August feels like there, by the age of
// the trees. The table is the outcome of a model of the street that is too long for the page: Gwangju, a street of 20 m
// that runs from south to north between buildings of 15 m, two rows of zelkovas set out as young trees of 4 m, 5 m from the
// walls and 8 m from each other. For every half hour it follows the sun and the light of the sky down into the street,
// what pavement and walls give off, and what all that feels like (UTCI) to somebody who walks along the sunnier
// pavement; the air is as warm under the trees as beside them, 26 °C in the night and 33.5 °C at three.
import { clamp, mix } from './math.js';

/** m: how wide the street is, how high the buildings, where the two rows stand, how far the trees of a row are apart */
export const STREET = { wide: 20, high: 15, rows: [5, 15], apart: 8 } as const;
/** the hours of the day it knows, and the oldest trees */
export const DAWN = 6, DUSK = 20, OLD = 40;
/** the years the reader can set: with thirty all that changes has changed */
export const LAST = 30;
/** a tree `y` years after it is set out: how high, how wide its crown, how high its lowest branches, m */
export const tree = (y: number) => ({ high: 4 + 12 * (1 - Math.exp(-y / 18)), wide: 1.6 + 10.4 * (1 - Math.exp(-y / 17)), low: 2.2 + 1.4 * (1 - Math.exp(-y / 12)) });
/** whether the crowns of a row touch one another */
export const meet = (y: number) => tree(y).wide >= STREET.apart;
/** where the sun stands: `up` how high (radians); as parts of a step towards it: to the `east`, to the `north`, `high` */
export function sun(h: number) {
	const lat = (35.17 * Math.PI) / 180, dec = (17.7 * Math.PI) / 180, w = ((h - 12) * Math.PI) / 12;
	const high = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(w);
	return { up: Math.asin(high), high, east: -Math.cos(dec) * Math.sin(w), north: Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(w) };
}
/** how warm the air is, °C */
export const air = (h: number) => 26 + 7.5 * Math.exp(-(((h - 15) / 5.2) ** 2));
/** what it feels like from here on is a strain, and a danger (the bounds of UTCI's strong and very strong heat stress) */
export const STRAIN = 32, DANGER = 38;

// a row for a street without trees, then one for trees of 0, 5, … 40 years; a column for every half hour from six on
/** tenths of a °C it feels like */
const FEELS = [
	[273, 279, 285, 291, 298, 331, 356, 365, 373, 381, 388, 395, 402, 403, 409, 413, 416, 416, 414, 393, 362, 353, 343, 333, 323, 312, 300, 293, 287],
	[273, 278, 284, 291, 297, 328, 354, 363, 371, 378, 386, 392, 399, 400, 406, 410, 413, 414, 412, 390, 361, 352, 342, 333, 322, 312, 300, 293, 287],
	[272, 277, 282, 288, 294, 315, 340, 345, 352, 357, 366, 374, 382, 383, 387, 389, 393, 394, 395, 376, 355, 348, 339, 330, 321, 312, 300, 294, 288],
	[271, 274, 279, 284, 289, 303, 326, 330, 332, 339, 345, 352, 362, 365, 365, 369, 372, 377, 380, 363, 349, 343, 336, 328, 319, 311, 301, 295, 289],
	[269, 272, 276, 280, 284, 291, 300, 315, 315, 322, 328, 334, 341, 345, 349, 353, 355, 363, 355, 348, 343, 338, 332, 325, 318, 310, 302, 296, 290],
	[269, 271, 274, 278, 282, 287, 294, 302, 308, 315, 321, 327, 334, 338, 343, 346, 349, 350, 348, 344, 340, 336, 330, 324, 317, 310, 303, 297, 291],
	[269, 271, 273, 277, 280, 285, 292, 299, 306, 312, 318, 325, 331, 336, 340, 344, 347, 347, 346, 342, 339, 335, 330, 323, 317, 310, 303, 297, 292],
	[269, 271, 273, 277, 280, 285, 291, 298, 305, 312, 318, 324, 330, 335, 340, 344, 346, 346, 345, 342, 339, 335, 330, 323, 317, 310, 303, 297, 292],
	[269, 271, 273, 277, 280, 285, 291, 298, 305, 312, 318, 324, 330, 335, 340, 344, 346, 346, 345, 342, 339, 335, 330, 323, 317, 310, 303, 297, 292],
	[269, 271, 273, 277, 280, 285, 291, 297, 304, 312, 318, 324, 330, 335, 340, 344, 345, 345, 345, 342, 339, 335, 330, 323, 317, 310, 303, 297, 292]
];
/** °C of the ground, the mean across the street */
const GROUND = [
	[28, 28, 28, 28, 28, 29, 31, 34, 37, 41, 45, 49, 53, 55, 56, 55, 54, 51, 48, 45, 42, 39, 37, 36, 34, 33, 32, 30, 30],
	[28, 28, 28, 28, 28, 29, 31, 33, 37, 40, 44, 48, 52, 55, 55, 55, 53, 51, 48, 45, 42, 39, 37, 36, 34, 33, 32, 31, 30],
	[28, 28, 28, 28, 28, 28, 30, 32, 35, 38, 41, 45, 48, 50, 51, 50, 49, 47, 45, 42, 40, 38, 36, 35, 34, 33, 32, 31, 30],
	[28, 28, 28, 28, 28, 28, 30, 31, 33, 35, 37, 40, 43, 44, 45, 44, 44, 43, 41, 40, 38, 37, 36, 34, 34, 32, 32, 31, 30],
	[28, 28, 28, 28, 28, 28, 29, 30, 31, 32, 34, 36, 38, 39, 39, 39, 39, 38, 38, 37, 36, 35, 35, 34, 33, 32, 32, 31, 30],
	[28, 28, 28, 28, 28, 28, 29, 29, 30, 31, 32, 34, 35, 36, 37, 37, 37, 36, 36, 36, 35, 35, 34, 34, 33, 32, 32, 31, 30],
	[29, 28, 28, 28, 28, 28, 28, 29, 30, 31, 32, 33, 34, 35, 36, 36, 36, 36, 36, 35, 35, 35, 34, 34, 33, 32, 32, 31, 30],
	[29, 28, 28, 28, 28, 28, 28, 29, 30, 31, 32, 33, 34, 34, 35, 36, 36, 36, 36, 35, 35, 35, 34, 34, 33, 32, 32, 31, 30],
	[29, 28, 28, 28, 28, 28, 28, 29, 30, 31, 32, 33, 34, 34, 35, 35, 36, 36, 36, 35, 35, 35, 34, 34, 33, 32, 32, 31, 30],
	[29, 28, 28, 28, 28, 28, 28, 29, 30, 31, 32, 33, 34, 34, 35, 35, 36, 36, 36, 35, 35, 35, 34, 34, 33, 32, 32, 31, 30]
];
/** `y`: the age of the trees, or null for a street without */
function read(of: readonly (readonly number[])[], y: number | null, h: number): number {
	const j = clamp((h - DAWN) * 2, 0, 28), a = Math.min(27, Math.floor(j)), row = (r: number) => mix(of[r][a], of[r][a + 1], j - a);
	if (y === null) return row(0);
	const i = clamp(y / 5, 0, 8), b = Math.min(7, Math.floor(i));
	return mix(row(1 + b), row(2 + b), i - b);
}
export const feels = (y: number | null, h: number) => read(FEELS, y, h) / 10;
export const ground = (y: number | null, h: number) => read(GROUND, y, h);
/** how long it feels hotter than `t` on that day, h */
export function above(t: number, y: number | null): number {
	let n = 0;
	for (let k = 0; k < 840; k++) if (feels(y, DAWN + (k + 0.5) / 60) > t) n++;
	return n / 60;
}
