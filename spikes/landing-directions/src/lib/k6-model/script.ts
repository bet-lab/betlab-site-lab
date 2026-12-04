// The scroll script: scroll position (in screens) → where the lens is, how far it is opened,
// which reading it should show and which sentence stands beside it. Pure functions, no DOM.

import type { Plate, Reading, Spot } from './plate.js';

/** Screens the stage stays pinned for. */
export const PINNED = 4.2;

/** What stands in the text column. */
export type Copy = 'intro' | 'reading' | 'wide' | 'door';

export interface Beat {
	/** lens centre, fractions of the plate's original render */
	u: number;
	v: number;
	/** 0 = a lens, 1 = opened over the whole screen */
	open: number;
	reading: Reading;
	copy: Copy;
}

const T = {
	plant: [0, 0.65],
	toTower: [0.65, 1.05],
	tower: [1.05, 1.4],
	toHomes: [1.4, 1.8],
	homes: [1.8, 2.15],
	toCentre: [2.15, 2.5],
	grow: [2.5, 3.0],
	wide: [3.0, 3.4],
	close: [3.4, 3.85]
} as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const span = (p: number, [a, b]: readonly [number, number]) => clamp01((p - a) / (b - a));
/** ease in and out, a touch softer at the ends than a cubic */
export const ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const add = ([u, v]: Spot, du: number, dv: number): Spot => [u + du, v + dv];

/** A shallow arc from a to b: the lens is carried, not dragged along a ruler. */
function arc(a: Spot, b: Spot, t: number, bend: number): Spot {
	const mx = (a[0] + b[0]) / 2;
	const my = (a[1] + b[1]) / 2;
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const cx = mx - dy * bend;
	const cy = my + dx * bend;
	const k = 1 - t;
	return [k * k * a[0] + 2 * k * t * cx + t * t * b[0], k * k * a[1] + 2 * k * t * cy + t * t * b[1]];
}

export function beat(plate: Plate, p: number): Beat {
	const s = plate.spots;
	// Each stop drifts a little while it is held, so a slow scroll always moves something.
	const plant0 = add(s.plant, 0.018, 0.004);
	const plant1 = add(s.plant, -0.022, -0.012);
	const tower0 = add(s.tower, 0, -0.045);
	const tower1 = add(s.tower, 0.008, 0.05);
	const homes0 = add(s.homes, -0.03, 0);
	const homes1 = add(s.homes, 0.012, 0.03);

	let at: Spot;
	if (p < T.plant[1]) at = [lerp(plant0[0], plant1[0], span(p, T.plant)), lerp(plant0[1], plant1[1], span(p, T.plant))];
	else if (p < T.toTower[1]) at = arc(plant1, tower0, ease(span(p, T.toTower)), 0.16);
	else if (p < T.tower[1]) at = [lerp(tower0[0], tower1[0], span(p, T.tower)), lerp(tower0[1], tower1[1], span(p, T.tower))];
	else if (p < T.toHomes[1]) at = arc(tower1, homes0, ease(span(p, T.toHomes)), -0.14);
	else if (p < T.homes[1]) at = [lerp(homes0[0], homes1[0], span(p, T.homes)), lerp(homes0[1], homes1[1], span(p, T.homes))];
	else if (p < T.toCentre[1]) at = arc(homes1, s.centre, ease(span(p, T.toCentre)), 0.12);
	else if (p < T.grow[1]) at = s.centre;
	else if (p < T.wide[1]) at = arc(s.centre, s.rest, ease(span(p, T.wide)), 0);
	else at = s.rest;

	const open = p < T.wide[1] ? ease(span(p, T.grow)) : 1 - ease(span(p, T.close));

	// The reading turns over in the middle of each move.
	let reading: Reading = 'heat';
	if (p >= 0.85 && p < 1.6) reading = 'frame';
	else if (p >= 1.6 && p < 2.32) reading = 'points';

	let copy: Copy = 'intro';
	if (p >= 3.6) copy = 'door';
	else if (p >= 2.2) copy = 'wide';
	else if (p >= 0.35) copy = 'reading';

	return { u: at[0], v: at[1], open, reading, copy };
}

/** Representative scroll positions, for captures and the static composition. */
export const MOMENTS = { open: 0, heat: 0.5, frame: 1.25, points: 2.0, wide: 3.2, door: PINNED } as const;
