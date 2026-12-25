// What hangs from the ceiling when the classroom has a ventilation unit: a flat closed case on four rods, two round pipes
// from it through the wall over the windows, and a round duct that turns at its other end and runs along the room over
// the desks, with three square outlets under it. Nobody sees into the case. The light of the two streams that cross in it
// shines through a little: the air that leaves gives its warmth to the air that comes in.
import type { Eye, Line, P3 } from './breath-view.js';
import { clamp } from './math.js';

/** A thing in the room: flat faces, which hide what is behind them, and the lines of their edges. */
export type Thing = { faces: P3[][]; lines: Line[] };
type Span = readonly [number, number];
const put = (t: Thing, more: Thing) => {
	t.faces.push(...more.faces);
	t.lines.push(...more.lines);
	return t;
};
export const ring = (p: P3[]): P3[] => [...p, p[0]];
/** a box, all its edges at one strength */
function box([x0, x1]: Span, [y0, y1]: Span, [z0, z1]: Span, a: number): Thing {
	const p = (x: number, y: number, z: number): P3 => [x, y, z], low = [p(x0, y0, z0), p(x1, y0, z0), p(x1, y1, z0), p(x0, y1, z0)], top = [p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)];
	return { faces: [low, top, ...low.map((_, i) => [low[i], low[(i + 1) % 4], top[(i + 1) % 4], top[i]])], lines: [{ pts: ring(low), a }, { pts: ring(top), a }, ...low.map((q, i) => ({ pts: [q, top[i]], a }))] };
}
/** A round pipe along a level way, as an eye sees it: its two edges, and the half of its seams that is turned to the
 *  eye. `seams`: at which of its places it has one. */
function tube(way: P3[], r: number, eye: Eye, a: number, seams: number[]): Thing {
	const t: Thing = { faces: [], lines: [] }, sides: [P3[], P3[]] = [[], []];
	way.forEach((c, i) => {
		const p = way[Math.max(0, i - 1)], q = way[Math.min(way.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l;
		// where the round just turns away from the eye
		const u = (eye.x - c[0]) * nx + (eye.y - c[1]) * ny, v = eye.z - c[2], to = Math.atan2(v, u), half = Math.acos(clamp(r / Math.hypot(u, v), 0, 1)), on = (w: number, s = r): P3 => [c[0] + s * Math.cos(w) * nx, c[1] + s * Math.cos(w) * ny, c[2] + s * Math.sin(w)];
		sides[0].push(on(to - half));
		sides[1].push(on(to + half));
		if (seams.includes(i)) t.lines.push({ pts: Array.from({ length: 19 }, (_, k) => on(to - half + (k / 9) * half, r + 0.006)), a: 0.4 * a });
	});
	for (const s of sides) t.lines.push({ pts: s, a });
	for (let i = 1; i < way.length; i++) t.faces.push([sides[0][i - 1], sides[0][i], sides[1][i], sides[1][i - 1]]);
	return t;
}

/** m: the case, across the room, into it and high */
export const CASE = { x: [1.8, 3.4] as Span, y: [1.3, 2.4] as Span, z: [2.17, 2.57] as Span };
const MID = 1.85, BEND = 0.3;
/** the pipes to the outside: where along the wall and how high the used air goes out and the fresh air comes in */
const GONE = { y: 1.5, z: 2.49 }, NEW = { y: 2.2, z: 2.48 }, PIPE = 0.09;
/** the duct over the desks */
const DUCT = { x: 3.95, z: 2.42, r: 0.13, end: 7.5 };
/** its outlets, how far into the room; and the opening under the case for the used air */
export const DOWN = [3.1, 5.0, 6.9], OUTLET = { x: DUCT.x, z: 2.16 };
const GRILLE = { x: [2.72, 3.22] as Span, y: [1.5, 2.2] as Span };
const CEILING = 2.7;

/** the way of the duct from the case on, round its bend */
function along(): P3[] {
	const { x, z, end } = DUCT, out: P3[] = [[CASE.x[1], MID, z], [CASE.x[1] + 0.1, MID, z]];
	for (let i = 0; i <= 8; i++) {
		const w = (i / 8) * (Math.PI / 2);
		out.push([x - BEND + BEND * Math.sin(w), MID + BEND - BEND * Math.cos(w), z]);
	}
	for (let y = MID + BEND + 0.2; y < end; y += 0.65) out.push([x, y, z]);
	return [...out, [x, end, z]];
}

/** the whole of it, as it is seen from an eye */
export function device(eye: Eye): Thing {
	const { x: [x0, x1], y: [y0, y1], z: [z0, z1] } = CASE, t = put({ faces: [], lines: [] }, box(CASE.x, CASE.y, CASE.z, 0.9)), l = (pts: P3[], a: number) => t.lines.push({ pts, a });
	// its two doors in front, and the four rods it hangs on: no more than hints, what goes through it is to be seen
	l([[(x0 + x1) / 2, y0, z0], [(x0 + x1) / 2, y0, z1]], 0.3);
	for (const x of [x0 + 0.12, x1 - 0.12]) for (const y of [y0, y1]) l([[x, y, z1], [x, y, CEILING]], 0.45);
	// the opening for the used air
	const { x: [g0, g1], y: [h0, h1] } = GRILLE;
	l(ring([[g0, h0, z0], [g1, h0, z0], [g1, h1, z0], [g0, h1, z0]]), 0.7);
	for (let i = 1; i < 6; i++) l([[g0 + (i / 6) * (g1 - g0), h0, z0], [g0 + (i / 6) * (g1 - g0), h1, z0]], 0.3);
	for (const { y, z } of [GONE, NEW]) put(t, tube(Array.from({ length: 10 }, (_, i): P3 => [(i / 9) * x0, y, z]), PIPE, eye, 0.7, [0]));
	const way = along();
	put(t, tube(way, DUCT.r, eye, 0.75, [2, 10, ...way.map((_, i) => i).filter((i) => i > 11 && i % 4 === 1)]));
	for (const y of DOWN) {
		const x = DUCT.x, { z } = OUTLET, sq = (h: number, at: number): P3[] => [[x - h, y - h, at], [x + h, y - h, at], [x + h, y + h, at], [x - h, y + h, at]], a = sq(0.13, z + 0.07), b = sq(0.27, z);
		put(t, box([x - 0.11, x + 0.11], [y - 0.11, y + 0.11], [z + 0.07, DUCT.z - 0.1], 0.35));
		t.faces.push(b, ...b.map((_, i) => [a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]]));
		l(ring(b), 0.95);
		if (y < 6) l(ring(sq(0.14, z)), 0.35);
		b.forEach((q, i) => l([a[i], q], 0.45));
	}
	for (const y of [2.6, 4.1, 6.0]) l([[DUCT.x, y, DUCT.z + DUCT.r], [DUCT.x, y, CEILING]], 0.35);
	return t;
}

/** A way of the air: its places, at each of them how warm it is and how much of its light is seen, 0…1. */
export type Way = { pts: P3[]; warm: number[]; lit: number[] };
/** The ways of the two streams through the case: the fresh one dips and rises, the used one rises from the opening the
 *  other way, and in the middle of it they cross. */
const COMES: P3[] = [[1.95, 2.08, 2.42], [2.2, 2.0, 2.31], [2.5, 1.9, 2.26], [2.72, 1.78, 2.34], [2.95, 1.75, 2.43]], GOES: P3[] = [[2.82, 1.68, 2.26], [2.6, 1.6, 2.35], [2.36, 1.55, 2.44], [2.1, 1.52, 2.48]];
/** `k`: which of the threads of a stream, −1…1 */
export function freshIn(k: number): Way {
	const o = 0.05 * k, { y, z } = NEW;
	const duct = along().filter((_, i) => i && i !== 3 && i !== 5 && i !== 7 && i !== 9).map(([a, b, c]): P3 => [a, b, c + o]);
	return {
		pts: [[-1.4, y, z + o], [-0.7, y, z + o], [0, y, z + o], [1.3, y, z + o], ...COMES.map(([a, b, c]): P3 => [a, b, c + o]), ...duct],
		warm: [0, 0, 0, 0, 0, 0.2, 0.55, 0.9, 1, ...duct.map(() => 1)],
		lit: [0.6, 0.6, 0.6, 0.55, 0.42, 0.42, 0.42, 0.42, 0.42, ...duct.map((_, i) => 0.42 * (1 - i / duct.length))]
	};
}
export function usedOut(k: number): Way {
	const o = 0.05 * k, { y, z } = GONE, x = 2.97 + 0.19 * k;
	return {
		pts: [[x + 0.75 * k + 0.2, 3.3 + 0.5 * k * k, 1.5], [x + 0.35 * k + 0.1, 2.5, 1.8], [x, MID, CASE.z[0]], ...GOES.map(([a, b, c]): P3 => [a, b, c + o]), [CASE.x[0], y, z + o], [0, y, z + o], [-0.7, y, z + o], [-1.4, y, z + o]],
		warm: [1, 1, 1, 0.95, 0.5, 0.15, 0, 0, 0, 0, 0],
		lit: [0, 0.8, 1, 0.42, 0.42, 0.42, 0.42, 0.55, 0.6, 0.6, 0.6]
	};
}
/** the way a breath takes with the used air, from the opening in the case on */
export const USED: P3[] = [[2.97, MID, CASE.z[0]], [2.4, MID, 2.4], [CASE.x[0], GONE.y, GONE.z], [0, GONE.y, GONE.z], [-0.6, GONE.y - 0.3, 2.3]];
