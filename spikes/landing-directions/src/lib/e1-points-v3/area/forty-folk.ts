// The people of the office in dots (office-folk.ts): sixteen of them in three gestures each, by which the forty are drawn.
// Every dot of somebody has its place in all three, near one another, so that one who turns cold draws their arms in and
// does not fall to dust; and every gesture has its outline, by which who stands in front hides who stands behind.
import { seeded } from './math.js';
import { OFFICE } from './office-folk.js';
import type { Feels } from './forty-votes.js';
import { Plate } from './plate.js';

/** m to the width of the sheet, and where the feet and the middle of everybody are on it */
const SHEET = 4.8, FEET = 0.45, MIDDLE = 0.15;
export const FIGURES = 16;
/** the cells of an outline, m and how many */
export const CELL = 0.03;
export const ACROSS = 30;
export const UP = 62;

export type Gesture = {
	/** m from the middle and from the floor, by dot */
	x: Float32Array;
	y: Float32Array;
	tone: Float32Array;
	/** what of it is there: `mask[row * ACROSS + column]`, rows from the floor up */
	mask: Uint8Array;
};
export type Figure = {
	/** how high it is, m */
	high: number;
	/** by how they feel: too cold, fine, too warm */
	as: Record<Feels, Gesture>;
};

const ROW = 29;
/** an order of dots by which those of two gestures come to lie on each other: from the floor up in rows, along each */
function rows(x: Float32Array, y: Float32Array): Uint16Array {
	const all = Array.from(y.keys()).sort((a, b) => y[a] - y[b]);
	for (let i = 0; i < all.length; i += ROW) all.splice(i, ROW, ...all.slice(i, i + ROW).sort((a, b) => x[a] - x[b]));
	return Uint16Array.from(all);
}
/** which dot of `b` each dot of `a` becomes: by rows first, then two change places wherever both are nearer for it */
function pairs(a: Gesture, b: Gesture): Uint16Array {
	const n = a.x.length, ra = rows(a.x, a.y), rb = rows(b.x, b.y), to = new Uint16Array(n), next = seeded(7);
	for (let i = 0; i < n; i++) to[ra[i]] = rb[i];
	const far = (i: number, j: number) => (a.x[i] - b.x[j]) ** 2 + (a.y[i] - b.y[j]) ** 2;
	for (let turn = 0; turn < 14; turn++)
		for (let q = 0; q < n; q++) {
			const i = ra[q], j = ra[Math.min(n - 1, q + 1 + Math.floor(next() * ROW * 3))], u = to[i], v = to[j];
			if (far(i, v) + far(j, u) < far(i, u) + far(j, v)) {
				to[i] = v;
				to[j] = u;
			}
		}
	return to;
}

/** All of them with `more` of every hundred of the dots that go beyond the few of a small picture. */
export function figures(more: number): Figure[] {
	const plate = new Plate(OFFICE), { at, of, n, few } = plate, by = Array.from({ length: 3 * FIGURES }, () => [] as number[]);
	const got = new Float32Array(3 * FIGURES);
	for (let i = 0; i < n; i++) {
		const g = of[4 * i + 1];
		if (i >= few) {
			got[g] += more / 100;
			if (got[g] < 1) continue;
			got[g]--;
		}
		by[g].push(i);
	}
	const gesture = (g: number): Gesture => {
		const x = Float32Array.from(by[g], (i) => (at[2 * i] - MIDDLE) * SHEET), y = Float32Array.from(by[g], (i) => (FEET - at[2 * i + 1]) * SHEET), tone = Float32Array.from(by[g], (i) => of[4 * i] / 255), mask = new Uint8Array(ACROSS * UP);
		const wide = by[g].length > 500 ? 1 : 1.5;
		for (let i = 0; i < x.length; i++) {
			const cx = x[i] / CELL + ACROSS / 2, cy = y[i] / CELL;
			for (let r = Math.max(0, Math.round(cy - wide)); r <= Math.min(UP - 1, Math.round(cy + wide) - 1); r++)
				for (let c = Math.max(0, Math.round(cx - wide)); c <= Math.min(ACROSS - 1, Math.round(cx + wide) - 1); c++) mask[r * ACROSS + c] = 1;
		}
		return { x, y, tone, mask };
	};
	return Array.from({ length: FIGURES }, (_, f) => {
		const fine = gesture(3 * f + 1);
		const like = (g: Gesture): Gesture => {
			const to = pairs(fine, g), take = (a: Float32Array) => Float32Array.from(to, (j) => a[j]);
			return { x: take(g.x), y: take(g.y), tone: take(g.tone), mask: g.mask };
		};
		return { high: fine.y.reduce((a, b) => Math.max(a, b), 0), as: { [-1]: like(gesture(3 * f + 2)), 0: fine, 1: like(gesture(3 * f)) } as Figure['as'] };
	});
}
