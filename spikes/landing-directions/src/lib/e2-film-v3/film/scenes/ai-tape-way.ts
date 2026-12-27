// Where the paper of ?ai=d runs: the street in metres (x to the right, y away from the camera, z up), the camera that took its
// photograph, and the way of every strip through it.
//
// A strip is paid out as a party streamer is: one end is held at a window, a roll flies ahead and leaves the paper lying in the
// air behind it, so the print keeps its place while the roll gets thinner. A record nobody takes loses its roll and hangs from
// its window. What bends does so by its directions, not by its places: a strip keeps its length whatever it does.
import { clamp } from '../types.js';

/** The photograph is so many times as wide as it is high. */
export const SHAPE = 4 / 3;
/** The camera: where it stands (over y = 0), its focal length in widths of the photograph, and how far down the photograph its
 *  horizon lies (0 … 1 of its height). */
export const CAM = { x: -1.5, z: 8.6, f: 0.9813, horizon: 0.5623 } as const;
/** What a frame of `w` × `h` px shows of the photograph (left, top, width, height, 0 … 1), and the point of it kept in view:
 *  on a wide window the band the paper runs through; where it is narrower than the photograph the windows the records leave as
 *  well as the building they go to; on one held upright that building, all but its last window, and as much of the old fronts. */
export const focusOf = (w: number, h: number, upright: boolean): [number, number] => (upright ? [0.5, 0.42] : [0.55, 0.296 + 0.1 * clamp((w / h - 1.78) / 2.2)]);
export const viewOf = (w: number, h: number, upright: boolean): [number, number, number, number] => {
	const [fx, fy] = focusOf(w, h, upright);
	const shape = w / h;
	const [zw, zh] = shape > SHAPE ? [1, SHAPE / shape] : [shape / SHAPE, 1];
	return [(1 - zw) * fx, (1 - zh) * fy, zw, zh];
};
/** The plane of the old fronts (x), that of the new building's front (y) with its left edge there (x), and the opening of its
 *  terrace (x, x, z, z). */
export const [OLD, NEW, EDGE] = [-10, 40, -3.61];
export const MOUTH = [-0.6, 6.8, 7.95, 10.75] as const;

const ease = (x: number) => {
	const u = clamp(x);
	return u * u * (3 - 2 * u);
};

type V3 = readonly [number, number, number];
/** The point at depth `y` that stands at (`sx`, `sy`) of the photograph (0 … 1). */
const at = (sx: number, sy: number, y: number): V3 => [CAM.x + ((sx - 0.5) * y) / CAM.f, y, CAM.z + ((CAM.horizon - sy) * y) / (CAM.f * SHAPE)];

/** Points along a strip that are worked out, and those of them its roll takes while it has one. */
export const POINTS = 240;
const ROUND = 72;
/** Numbers to a point: its place and its day; the direction across the paper and half its width; the direction it faces and how
 *  far inside its roll it is. */
export const STRIDE = 12;

const STEPS = 420;
/** A way: places evenly spaced along it, the direction it goes at each, and how long it is (m). */
type Way = { p: Float32Array; t: Float32Array; len: number };

const wayOf = (pts: readonly V3[]): Way => {
	const dist = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
	const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
	// a centripetal Catmull-Rom curve through the points, carried on past its two ends
	const P = [mix(pts[1], pts[0], 2), ...pts, mix(pts[pts.length - 2], pts[pts.length - 1], 2)];
	const q: V3[] = [];
	for (let i = 1; i < P.length - 2; i++) {
		const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
		const t1 = Math.sqrt(dist(a, b));
		const t2 = t1 + Math.sqrt(dist(b, c));
		const t3 = t2 + Math.sqrt(dist(c, d));
		for (let k = 0; k < 60; k++) {
			const t = t1 + ((t2 - t1) * k) / 60;
			const [u, v, w] = [mix(a, b, t / t1), mix(b, c, (t - t1) / (t2 - t1)), mix(c, d, (t - t2) / (t3 - t2))];
			q.push(mix(mix(u, v, t / t2), mix(v, w, (t - t1) / (t3 - t1)), (t - t1) / (t2 - t1)));
		}
	}
	q.push(pts[pts.length - 1]);
	const far = [0];
	for (let i = 1; i < q.length; i++) far.push(far[i - 1] + dist(q[i - 1], q[i]));
	const len = far[far.length - 1];
	const p = new Float32Array(STEPS * 3);
	for (let i = 0, j = 1; i < STEPS; i++) {
		const s = (len * i) / (STEPS - 1);
		while (j < far.length - 1 && far[j] < s) j++;
		p.set(mix(q[j - 1], q[j], clamp((s - far[j - 1]) / (far[j] - far[j - 1] || 1))), i * 3);
	}
	// (its bends eased a little more)
	const e = new Float32Array(p);
	for (let n = 0; n < 40; n++) {
		for (let i = 3; i < p.length - 3; i++) e[i] = (p[i - 3] + 2 * p[i] + p[i + 3]) / 4;
		p.set(e);
	}
	const t = new Float32Array(STEPS * 3);
	for (let i = 0; i < STEPS; i++) {
		const [a, b] = [Math.max(i - 1, 0) * 3, Math.min(i + 1, STEPS - 1) * 3];
		const d: V3 = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
		const l = Math.hypot(...d) || 1;
		t.set([d[0] / l, d[1] / l, d[2] / l], i * 3);
	}
	return { p, t, len };
};

/** What a strip wanders by, along it (`s`, in lengths of its waves) and in time: about -1 … 1, its waves running from the held
 *  end. Each strip has its own (`of`: three numbers to a wave, and its weight). */
const wavesOf = (seed: number) => {
	let x = seed;
	const r = () => ((x = (x * 16807) % 2147483647) / 2147483647);
	for (let i = 0; i < 9; i++) r();
	return Array.from({ length: 4 }, () => [0.6 + r(), 0.35 + 0.45 * r(), 6.28 * r(), (0.5 + 0.5 * r()) / 3] as const);
};
type Waves = ReturnType<typeof wavesOf>;
const wander = (of: Waves, s: number, t: number) => {
	let v = 0;
	for (const [a, b, c, w] of of) v += w * Math.sin(6.28 * a * s - b * t + c);
	return v;
};

export type Strip = {
	/** Its rows of the data: what is on it, and what is on it from the day `joint` on. */
	rows: [number, number];
	joint: number;
	/** How wide it is and how long a day of it (m); the day at its held end. */
	wide: number;
	day: number;
	first: number;
	way: Way;
	/** How it hangs instead, and the direction across it then. */
	hang?: Way;
	side?: V3;
	/** How far it leans over, along it (0 … 1). */
	lean(x: number): number;
	sway: number;
	roll: number;
	waves: [Waves, Waves, Waves];
};
const strip = (o: Pick<Strip, 'rows' | 'way' | 'lean'> & Partial<Strip> & { seed: number }): Strip => ({
	joint: 1e3,
	wide: 0.5,
	day: 0.56,
	first: 0,
	sway: 0.1,
	roll: 0.34,
	waves: [wavesOf(o.seed), wavesOf(o.seed + 50), wavesOf(o.seed + 90)],
	...o
});

/** An old front's window: its middle along the street and up it, a little toward its open sash. Every strip has a building of
 *  its own. */
const from = (y: number, z: number): V3[] => [[OLD - 1.4, y, z], [OLD, y, z]];
/** How a strip hangs from such a window: over its sill (`z`) and `drop` m down the wall, its loose end curling out as paper
 *  off a roll does; and turned from the wall to the viewer, who would see no more than its edge if it lay flat. */
const down = (y: number, z: number, drop: number) => ({
	hang: wayOf([
		[OLD - 1.2, y, z + 0.1],
		[OLD, y, z + 0.08],
		[OLD + 0.28, y, z - 0.04],
		[OLD + 0.46, y + 0.02, z - 0.34 * drop],
		[OLD + 0.42, y - 0.02, z - 0.68 * drop],
		[OLD + 0.46, y - 0.06, z - 0.88 * drop],
		[OLD + 0.6, y - 0.24, z - drop]
	]),
	side: [0.8, 0.6, 0] as V3,
	lean: () => 0
});

const DAY = 0.62;
/** The new building's own record: so many days, and so much paper. */
const OWN_DAYS = 14;
export const OWN = OWN_DAYS * DAY;
/** How much of it lies on the terrace while it hangs over the edge (behind which it is out of sight), and how high it goes over
 *  that (m). */
const LIES = 1.9;
const FLOOR = MOUTH[2] + 0.05;

/** The strips: the four whose records are alike, the two that are not, and the new building's own with the days it has not
 *  lived yet on the end of it. They stand in the order they are drawn in: wherever two of them cross, the one that comes later
 *  here is the nearer. On a window held upright, which shows the middle of the photograph and less of its width, the
 *  paper is wider, and the new building's own comes down toward the viewer, its face turned up. */
let made: readonly [boolean, readonly Strip[]] | null = null;
export const stripsOf = (upright: boolean): readonly Strip[] => {
	if (made?.[0] !== upright) made = [upright, upright ? tall() : wide()];
	return made[1];
};
const wide = (): Strip[] => [
	strip({
		rows: [3, 3],
		seed: 36,
		way: wayOf([...from(45.7, 11.9), at(0.345, 0.4705, 43.6), at(0.39, 0.4815, 41), at(0.445, 0.5, 39.2), at(0.505, 0.5265, 39), at(0.552, 0.5432, 40.6), at(0.596, 0.5465, 43.1)]),
		lean: (x) => -0.2 * Math.sin(4 * x)
	}),
	strip({ rows: [4, 4], seed: 58, way: wayOf([...from(38.43, 11.66), at(0.298, 0.4505, 37.7), at(0.311, 0.4488, 36.9), at(0.3145, 0.4488, 36.7)]), ...down(38.43, 11.05, 1.5) }),
	strip({ rows: [5, 5], seed: 47, way: wayOf([...from(25.18, 11.96), at(0.199, 0.3875, 24.7), at(0.228, 0.392, 24.1), at(0.238, 0.3945, 24)]), ...down(25.18, 11.3, 1.68) }),
	strip({
		rows: [2, 2],
		seed: 25,
		way: wayOf([...from(31.58, 15.42), at(0.265, 0.272, 31), at(0.312, 0.284, 29.6), at(0.372, 0.3215, 29.6), at(0.44, 0.389, 32.4), at(0.508, 0.464, 37), at(0.552, 0.5068, 40.4), at(0.598, 0.5165, 43.1)]),
		lean: (x) => 0.22 * Math.sin(4 * x + 1)
	}),
	strip({
		rows: [1, 1],
		seed: 3,
		way: wayOf([...from(14.73, 12.12), at(-0.01, 0.248, 14.4), at(0.07, 0.2503, 14), at(0.17, 0.2765, 15.2), at(0.28, 0.3328, 18.6), at(0.385, 0.4115, 24), at(0.475, 0.494, 31.5), at(0.545, 0.5293, 38.4), at(0.568, 0.5338, 41), at(0.6, 0.5345, 43.1)]),
		lean: (x) => 0.3 * Math.sin(5.2 * x)
	}),
	strip({
		rows: [0, 0],
		seed: 14,
		way: wayOf([...from(21.58, 8.56), at(0.165, 0.5535, 21.2), at(0.235, 0.5607, 21.2), at(0.33, 0.5678, 24.6), at(0.43, 0.5668, 30.6), at(0.52, 0.5597, 36.8), at(0.56, 0.5555, 40.4), at(0.6, 0.5525, 43.1)]),
		lean: (x) => -0.24 * Math.sin(4.4 * x)
	}),
	strip({
		rows: [6, 7],
		joint: OWN_DAYS,
		seed: 51,
		wide: 0.9,
		day: DAY,
		sway: 0.06,
		roll: 0.42,
		way: wayOf([at(0.574, 0.5205, 43.7), at(0.599, 0.5212, 42.7), at(0.622, 0.5232, 41.7), at(0.643, 0.5277, 40.6), at(0.668, 0.5395, 38.8), at(0.696, 0.559, 35.6), at(0.724, 0.577, 31), at(0.752, 0.588, 25), at(0.79, 0.585, 19.2), at(0.842, 0.555, 14.8), at(0.908, 0.518, 12), at(0.99, 0.4693, 10.6), at(1.11, 0.4325, 9.8)]),
		hang: wayOf([[6.2, NEW + LIES, FLOOR - 0.2], [6.2, NEW + 0.36, FLOOR - 0.18], [6.2, NEW + 0.08, FLOOR - 0.02], [6.2, NEW - 0.04, FLOOR - 0.01], [6.2, NEW - 0.14, MOUTH[2] - 0.12], [6.2, NEW - 0.16, MOUTH[2] - 1.2], [6.2, NEW - 0.14, MOUTH[2] - 4], [6.2, NEW - 0.2, MOUTH[2] - (OWN - LIES) + 0.7], [6.2, NEW - 0.42, MOUTH[2] - (OWN - LIES) + 0.2], [6.2, NEW - 0.8, MOUTH[2] - (OWN - LIES) + 0.05]]),
		side: [1, 0, 0],
		lean: (x) => -0.34 * Math.sin(clamp((x - 0.2) / 0.7) * Math.PI)
	})
];
const tall = (): Strip[] =>
	wide().map((o, k) => {
		const big = { ...o, wide: 0.78, day: 0.86, roll: 0.42 };
		// (the second front is out of the picture here, and what falls hangs a little apart)
		if (k === 2) return { ...big, way: wayOf([...from(34.9, 11.9), at(0.27, 0.426, 34), at(0.286, 0.4245, 33.2), at(0.294, 0.4252, 33)]), ...down(34.9, 11.4, 2.1) };
		if (k === 1) return { ...big, way: wayOf([...from(41.9, 11.8), at(0.31, 0.447, 41.3), at(0.323, 0.4375, 40.5), at(0.3285, 0.435, 40.2)]), ...down(41.9, 11, 2.1) };
		// (no name of the area stands under it here: it keeps below what hangs)
		if (k === 5) return { ...big, way: wayOf([...from(21.58, 8.56), at(0.165, 0.5578, 21.2), at(0.235, 0.569, 21.2), at(0.33, 0.5795, 24.6), at(0.43, 0.575, 30.6), at(0.52, 0.563, 36.8), at(0.56, 0.557, 40.4), at(0.6, 0.5525, 43.1)]) };
		if (o.joint > 1e2) return big;
		return {
			...big,
			wide: 1.15,
			day: DAY,
			way: wayOf([at(0.566, 0.5195, 43.6), at(0.586, 0.52, 42.6), at(0.603, 0.5225, 41.6), at(0.6135, 0.531, 40.4), at(0.612, 0.551, 38.6), at(0.6, 0.585, 35.8), at(0.583, 0.632, 32), at(0.568, 0.69, 27.2), at(0.559, 0.752, 22.2), at(0.566, 0.825, 17.4), at(0.59, 0.907, 13.4), at(0.625, 1.0, 10.4), at(0.66, 1.1, 8.4)]),
			lean: (x: number) => -0.1 - 1.15 * ease(x / 0.3)
		};
	});

const P = new Float32Array(POINTS * 3);
const S = new Float32Array(POINTS);
const H = new Float32Array(POINTS);

/** Lay a strip: `head` m of it are out, `limp` (0 … 1) how far it has gone from flying to hanging, at the time `t` (s). Writes
 *  its points into `out`, from the `k`th strip's place on, and says how many metres of it there are. `end`: where it ends (m),
 *  where that is before its way does (paper that has no more on it). */
export const lay = (o: Strip, out: Float32Array, k: number, head: number, limp: number, t: number, end = o.way.len) => {
	const L = o.way.len;
	const laid = clamp(head, 0.02, end);
	const left = L - laid;
	const grown = o.joint < 1e3 ? clamp((laid - o.joint * o.day) / 1.5) : 1;
	const R = left > 0.4 && limp < 1 && laid < end - 0.01 ? (0.05 + (o.roll - 0.05) * Math.sqrt(Math.min(left / 30, 1))) * (1 - limp) * grown : 0;
	const turns = R ? 3.1 * Math.min(1, R / 0.1) : 0;
	const round = turns > 0.05 ? ROUND : 0;
	const flat = POINTS - round;
	const step = laid / (flat - 1);
	const { p, t: way } = o.way;
	const other = o.hang;
	const own = o.joint < 1e3;
	const of = (a: Float32Array, len: number, s: number, c: number) => {
		const x = clamp(s / len) * (STEPS - 1);
		const i = Math.min(Math.floor(x), STEPS - 2);
		return a[i * 3 + c] + (a[(i + 1) * 3 + c] - a[i * 3 + c]) * (x - i);
	};
	// The places: along its way; or, while it goes from flying to hanging, by its directions from the held end on. Its loose end
	// goes first, and is the last to come back.
	if (limp > 0 && other) {
		let [x, y, z] = [0, 0, 0];
		for (let i = 0; i < flat; i++) {
			const s = step * i;
			const h = ease(limp * 1.45 - 0.45 * (1 - clamp(s / other.len)));
			H[i] = h;
			S[i] = s;
			if (!i) for (let c = 0; c < 3; c++) P[c] = o.way.p[c] + (other.p[c] - o.way.p[c]) * h;
			else {
				// (from inside the terrace it goes over the edge, not through the wall under it: no steeper than straight to the edge)
				const [dy, dz] = [P[i * 3 - 2] - NEW + 0.03, Math.max(P[i * 3 - 1] - FLOOR - ((1 - h) * o.wide) / 2, 0)];
				if (own && dy > 0 && z * dy < Math.min(y, 0) * dz) {
					const m = x * Math.hypot(dy, dz);
					const l = Math.hypot(m, dy, dz);
					[x, y, z] = [m / l, -dy / l, -dz / l];
				}
				P[i * 3] = P[i * 3 - 3] + x * step;
				P[i * 3 + 1] = P[i * 3 - 2] + y * step;
				P[i * 3 + 2] = P[i * 3 - 1] + z * step;
			}
			x = of(way, L, s, 0) * (1 - h) + of(other.t, other.len, s, 0) * h;
			y = of(way, L, s, 1) * (1 - h) + of(other.t, other.len, s, 1) * h;
			z = of(way, L, s, 2) * (1 - h) + of(other.t, other.len, s, 2) * h;
			const l = Math.hypot(x, y, z) || 1;
			[x, y, z] = [x / l, y / l, z / l];
		}
	} else
		for (let i = 0; i < flat; i++) {
			const s = step * i;
			S[i] = s;
			H[i] = 0;
			for (let c = 0; c < 3; c++) P[i * 3 + c] = of(p, L, s, c);
		}
	const [wa, wb, wc] = o.waves;
	const side = o.side ?? [0, 0, 1];
	const at0 = k * POINTS * STRIDE;
	let [tx, ty, tz, ux, uy, uz, nx, ny, nz, px, py, pz] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
	for (let i = 0; i < flat; i++) {
		const [a, b] = [Math.max(i - 1, 0) * 3, Math.min(i + 1, flat - 1) * 3];
		[tx, ty, tz] = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
		let l = Math.hypot(tx, ty, tz) || 1;
		[tx, ty, tz] = [tx / l, ty / l, tz / l];
		const h = H[i];
		// across: upright while it flies, along its wall while it hangs
		const [rx, ry, rz] = [side[0] * h, side[1] * h, 1 - h + side[2] * h];
		const d = tx * rx + ty * ry + tz * rz;
		[ux, uy, uz] = [rx - d * tx, ry - d * ty, rz - d * tz];
		l = Math.hypot(ux, uy, uz) || 1;
		[ux, uy, uz] = [ux / l, uy / l, uz / l];
		[nx, ny, nz] = [ty * uz - tz * uy, tz * ux - tx * uz, tx * uy - ty * ux];
		const s = S[i];
		const phi = o.lean(s / L) * (1 - h) + 0.12 * wander(wb, s / 8, t) * clamp(s / 2);
		const [co, si] = [Math.cos(phi), Math.sin(phi)];
		[ux, uy, uz, nx, ny, nz] = [ux * co + nx * si, uy * co + ny * si, uz * co + nz * si, nx * co - ux * si, ny * co - uy * si, nz * co - uz * si];
		const held = clamp(s / 2.2) * (h > 0 ? 1 : clamp((L - s) / 3));
		const off = held * (o.sway * (1 - 0.35 * h) * wander(wa, s / 6, t) + (0.01 / o.wide) * wander(wb, s / 1.7, 0.8 * t));
		const lift = o.sway * 0.55 * held * (1 - h) * wander(wc, s / 9, t);
		px = P[i * 3] + nx * off;
		py = P[i * 3 + 1] + ny * off;
		pz = P[i * 3 + 2] + nz * off + lift;
		const j = at0 + i * STRIDE;
		out[j] = px;
		out[j + 1] = py;
		out[j + 2] = pz;
		out[j + 3] = o.first + s / o.day;
		out[j + 4] = ux;
		out[j + 5] = uy;
		out[j + 6] = uz;
		out[j + 7] = o.wide / 2;
		out[j + 8] = nx;
		out[j + 9] = ny;
		out[j + 10] = nz;
		out[j + 11] = 0;
	}
	// (what it faces, by the places it has now: its ripples catch the light)
	for (let i = 0; i < flat; i++) {
		const j = at0 + i * STRIDE;
		const [a, b] = [i ? j - STRIDE : j, i < flat - 1 ? j + STRIDE : j];
		const [x, y, z] = [out[b] - out[a], out[b + 1] - out[a + 1], out[b + 2] - out[a + 2]];
		const [vx, vy, vz] = [y * out[j + 6] - z * out[j + 5], z * out[j + 4] - x * out[j + 6], x * out[j + 5] - y * out[j + 4]];
		const l = Math.hypot(vx, vy, vz) || 1;
		out[j + 8] = vx / l;
		out[j + 9] = vy / l;
		out[j + 10] = vz / l;
	}
	// the roll it is paid out from, in front of the paper it leaves: what is seen of it is the paper's back
	if (round) {
		const d = tx * nx + ty * ny + tz * nz;
		let [ax, ay, az] = [tx - d * nx, ty - d * ny, tz - d * nz];
		const l = Math.hypot(ax, ay, az) || 1;
		[ax, ay, az] = [ax / l, ay / l, az / l];
		const turn = (turns * 2 * Math.PI) / round;
		let s = laid;
		for (let i = 1; i <= round; i++) {
			const th = turn * i;
			const r = Math.max(R - 0.01 * th, 0.03);
			const [co, si] = [Math.cos(th), Math.sin(th)];
			s += r * turn;
			const j = at0 + (flat + i - 1) * STRIDE;
			out[j] = px + nx * R + (si * ax - co * nx) * r;
			out[j + 1] = py + ny * R + (si * ay - co * ny) * r;
			out[j + 2] = pz + nz * R + (si * az - co * nz) * r;
			out[j + 3] = o.first + s / o.day;
			out[j + 4] = ux;
			out[j + 5] = uy;
			out[j + 6] = uz;
			out[j + 7] = o.wide / 2;
			out[j + 8] = co * nx - si * ax;
			out[j + 9] = co * ny - si * ay;
			out[j + 10] = co * nz - si * az;
			out[j + 11] = clamp(th / (2 * Math.PI));
		}
	}
	return laid;
};
