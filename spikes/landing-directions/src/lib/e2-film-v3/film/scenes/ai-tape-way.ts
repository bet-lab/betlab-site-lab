// Where the paper of ?ai=d runs: the street in metres (x to the right, y away from the camera, z up), the camera that took its
// photograph, and the way of every strip through it.
//
// A strip is paid out as a party streamer is: one end is held at a window, a roll flies ahead and leaves the paper lying in the
// air behind it, so the print keeps its place while the roll gets thinner. The new building's own hangs from its terrace at
// first, with all the paper there is nothing on yet still on the roll. What bends does so by its directions, not by its places: a
// strip keeps its length whatever it does (to two hundredths of it: its sway and the easing of its bends are not measured out).
import { clamp } from '../types.js';

/** The photograph is so many times as wide as it is high. */
export const SHAPE = 4 / 3;
/** The camera: where it stands (over y = 0), its focal length in widths of the photograph, and how far down the photograph its
 *  horizon lies (0 … 1 of its height). */
export const CAM = { x: -1.5, z: 8.6, f: 0.9813, horizon: 0.5623 } as const;
/** The point of the photograph kept in view on a wide window: lower where that is wider than `from` for its height, by `more`
 *  where it is by `over` (and by little of it at first: `bend`). */
export const FOCUS = { x: 0.55, y: 0.296, more: 0.21, from: 1.78, over: 2.2, bend: 1.5 } as const;
/** …and on a phone on its side, where the panel is a line along the picture's foot: what hangs from the terrace stands over it. */
export const LOW = '(max-height: 520px) and (orientation: landscape)';
/** The same of a window of `w` × `h` px: worked out, for a list of LOW that is kept tells of a new size a step late in Safari. */
export const lowOf = (w: number, h: number) => h <= 520 && w > h;
export const FOCUS_LOW = { x: 0.55, y: 0.36, more: 0.19, from: 1.78, over: 1, bend: 1 } as const;
/** What a frame of `w` × `h` px shows of the photograph (left, top, width, height, 0 … 1), and the point of it kept in view:
 *  on a wide window the band the paper runs through; where it is narrower than the photograph the windows the records leave as
 *  well as the building they go to; on one held upright that building, all but its last window, and as much of the old fronts. */
export const focusOf = (w: number, h: number, upright: boolean, low = false): [number, number] => {
	if (upright) return [0.5, 0.42];
	const { x, y, more, from, over, bend } = low ? FOCUS_LOW : FOCUS;
	return [x, y + more * clamp((w / h - from) / over) ** bend];
};
export const viewOf = (w: number, h: number, upright: boolean, low = false): [number, number, number, number] => {
	const [fx, fy] = focusOf(w, h, upright, low);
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

/** Points along a strip that are worked out, and those of them its roll takes: for its one end that is seen, and once round. */
export const POINTS = 256;
const DISC = 41;
const TURN = 31;
/** Numbers to a point: its place and its day; the direction across the paper and half its width; the direction it faces and how
 *  far it is wound about its roll (turns; `ENDS`: it is of the roll's end). */
export const STRIDE = 12;
export const ENDS = 10;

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

/** The directions of a way with its bends drawn out over `by` m to either side: how paper lies that is no longer bent over an
 *  edge. */
const rounded = ({ t, len }: Way, by: number) => {
	const out = new Float32Array(t.length);
	const wide = (by * (STEPS - 1)) / len;
	const reach = Math.ceil(2.5 * wide);
	for (let i = 0; i < STEPS; i++) {
		const d = [0, 0, 0];
		for (let k = -reach; k <= reach; k++) {
			const [j, w] = [clamp(i + k, 0, STEPS - 1) * 3, Math.exp((-k * k) / (2 * wide * wide))];
			for (let c = 0; c < 3; c++) d[c] += w * t[j + c];
		}
		const l = Math.hypot(...d) || 1;
		out.set([d[0] / l, d[1] / l, d[2] / l], i * 3);
	}
	return out;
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

/** An opening in a wall, in the wall's plane: along it (from, to) and up it. */
export type Gap = readonly [number, number, number, number];
export type Strip = {
	/** Its rows of the data: what is on it, and what is on it from the day `joint` on. */
	rows: [number, number];
	joint: number;
	/** The day at its held end (below 0: paper from before the record began, with nothing on it), the day its record ends with,
	 *  and which day of the year its first one is. */
	first: number;
	days: number;
	year: number;
	/** How wide it is, how long a day of it, and how thick its roll with all of it on (m). */
	wide: number;
	day: number;
	roll: number;
	/** The window it comes out of. */
	gap: Gap;
	/** How much of it is held out of its window at first (m), and whether it is one of those that go on from there. */
	held: number;
	goes: boolean;
	way: Way;
	/** How it hangs instead, and how much of what hangs is still blank (m); the same with its bend over the edge drawn out (as it
	 *  is taken up), and the direction across it. */
	hang?: Way;
	blank: number;
	eased?: Float32Array;
	side?: V3;
	/** How far it leans over, along it (0 … 1). */
	lean(x: number): number;
	sway: number;
	waves: [Waves, Waves, Waves];
};

/** How long a day is on every strip (m): so what two weeks are of a year is seen. On a window held upright, which shows the
 *  middle of the photograph and less of its width, the paper is larger. */
const DAY = 0.14;
const TALL = 0.2;
/** The new building's own record: so many days, on paper of which this much lies on the terrace, blank (m; the second on a
 *  window held upright, where a day takes more of the paper). */
const OWN_DAYS = 14;
const LEAD = 1.2;
const LEAD_TALL = 0.7;
/** Its hanging part goes over the terrace's edge from this height, and reaches down to that one, over the door to the street: under
 *  the two weeks the paper is blank. */
const FLOOR = MOUTH[2] + 0.05;
const DOWN = 3.95;
const blankOf = (day: number) => MOUTH[2] - DOWN - OWN_DAYS * day;
/** How far inside its window a strip's way begins (m). */
export const INSIDE = 1.4;

const strip = (o: Pick<Strip, 'rows' | 'way' | 'lean'> & Partial<Strip> & { seed: number }): Strip => ({
	eased: o.hang && rounded(o.hang, 0.55),
	blank: 0,
	joint: 1e3,
	first: 0,
	days: 312,
	year: 53,
	wide: 0.56,
	day: DAY,
	roll: 0.15,
	gap: [-1e3, 1e3, -1e3, 1e3],
	held: 1.6,
	goes: true,
	sway: 0.09,
	waves: [wavesOf(o.seed), wavesOf(o.seed + 50), wavesOf(o.seed + 90)],
	...o
});

/** Where the four meet they lie flat on one another. */
const flush = (x: number) => 1 - ease((x - 0.82) / 0.16);

/** An old front's window: from where along the street to where, from how high to how high. Every strip has a building of its
 *  own, and comes out of the middle of its window. */
const from = ([a, b, c, d]: Gap): V3[] => [[OLD - INSIDE, (a + b) / 2, (c + d) / 2], [OLD, (a + b) / 2, (c + d) / 2]];
const WINDOW = {
	near: [13.9, 15.6, 11.3, 12.9],
	first: [21.09, 22.5, 8, 9.33],
	second: [24.73, 25.99, 11.33, 12.84],
	third: [31.02, 32.38, 14.82, 16.1],
	thirdLow: [34.28, 35.64, 11.46, 12.97],
	fourth: [38, 39.35, 11.07, 12.49],
	fourthFar: [40.94, 42.23, 11.05, 12.47],
	fifth: [44.93, 46.38, 11.38, 12.8]
} as const satisfies Record<string, Gap>;

/** How the new building's own record hangs: over the terrace's edge, the roll of all its blank paper leaning on the wall below. */
const hangs = (lead: number, roll: number) => {
	const drop = MOUTH[2] - DOWN;
	return wayOf([
		[6.1, NEW + lead, FLOOR + 0.02],
		[6.1, NEW + 0.55 * lead, FLOOR + 0.03],
		[6.1, NEW + 0.2, FLOOR + 0.02],
		[6.1, NEW + 0.02, FLOOR],
		[6.1, NEW - 0.1, MOUTH[2] - 0.12],
		[6.1, NEW - 0.12 - 0.35 * roll, MOUTH[2] - 0.45 * drop],
		[6.1, NEW - 0.12 - 1.7 * roll, MOUTH[2] - drop + 0.1],
		[6.1, NEW - 0.12 - 2.3 * roll, MOUTH[2] - 1.4 * drop]
	]);
};

/** The strips: the four whose records are alike, the two that are not, and the new building's own with the days it has not
 *  lived yet on the end of it. They stand in the order they are drawn in: wherever two of them cross, the one that comes later
 *  here lies over the other. (It is the nearer of the two as well, but in the terrace: the four go in under the new one's own,
 *  though one of them comes 0.4 m before it, 41 m away.) */
let made: readonly [boolean, readonly Strip[]] | null = null;
export const stripsOf = (upright: boolean): readonly Strip[] => {
	if (made?.[0] !== upright) made = [upright, upright ? tall() : wide()];
	return made[1];
};
const wide = (): Strip[] => [
	strip({
		rows: [12, 12],
		seed: 36,
		gap: WINDOW.fifth,
		held: 5,
		way: wayOf([...from(WINDOW.fifth), at(0.345, 0.476, 43.6), at(0.39, 0.4935, 41.4), at(0.445, 0.513, 39.8), at(0.505, 0.529, 39.4), at(0.555, 0.5325, 40.4), at(0.606, 0.5262, 42)]),
		lean: (x) => -0.2 * Math.sin(4 * x) * flush(x)
	}),
	strip({ rows: [16, 16], days: 84, goes: false, seed: 58, gap: WINDOW.fourth, held: 5.4, way: wayOf([...from(WINDOW.fourth), at(0.306, 0.449, 37.6), at(0.345, 0.4435, 36.6), at(0.395, 0.4435, 36), at(0.44, 0.45, 35.8)]), lean: (x) => 0.2 * x }),
	strip({ rows: [17, 17], days: 84, goes: false, seed: 47, gap: WINDOW.second, held: 4.4, way: wayOf([...from(WINDOW.second), at(0.197, 0.3875, 24.6), at(0.24, 0.3945, 23.8), at(0.29, 0.4055, 23.4), at(0.33, 0.4175, 23.4)]), lean: (x) => -0.2 * x }),
	strip({
		rows: [8, 8],
		seed: 25,
		gap: WINDOW.third,
		held: 5.2,
		way: wayOf([...from(WINDOW.third), at(0.265, 0.272, 31), at(0.312, 0.284, 29.6), at(0.372, 0.3215, 29.6), at(0.44, 0.389, 32.4), at(0.508, 0.464, 37), at(0.556, 0.5075, 40), at(0.606, 0.5252, 41.9)]),
		lean: (x) => 0.22 * Math.sin(4 * x + 1) * flush(x)
	}),
	strip({
		rows: [0, 0],
		seed: 3,
		gap: WINDOW.near,
		held: 5,
		way: wayOf([...from(WINDOW.near), at(-0.01, 0.248, 14.4), at(0.07, 0.2503, 14), at(0.17, 0.2765, 15.2), at(0.28, 0.3328, 18.6), at(0.385, 0.4115, 24), at(0.475, 0.494, 31.5), at(0.54, 0.5235, 38.2), at(0.572, 0.527, 40.4), at(0.606, 0.5257, 41.9)]),
		lean: (x) => 0.3 * Math.sin(5.2 * x) * flush(x)
	}),
	strip({
		rows: [4, 4],
		seed: 14,
		gap: WINDOW.first,
		held: 4.2,
		way: wayOf([...from(WINDOW.first), at(0.165, 0.5535, 21.2), at(0.235, 0.5607, 21.2), at(0.33, 0.5678, 24.6), at(0.43, 0.5668, 30.6), at(0.52, 0.557, 37), at(0.565, 0.5425, 39.9), at(0.606, 0.5265, 41.9)]),
		lean: (x) => -0.24 * Math.sin(4.4 * x) * flush(x)
	}),
	strip({
		rows: [18, 19],
		joint: OWN_DAYS,
		first: -LEAD / DAY,
		days: OWN_DAYS + 299,
		year: 52,
		seed: 51,
		wide: 0.95,
		sway: 0.06,
		roll: 0.17,
		way: wayOf([at(0.588, 0.5232, 41.7), at(0.612, 0.5235, 41), at(0.64, 0.5278, 40.2), at(0.668, 0.5395, 38.6), at(0.696, 0.559, 35.6), at(0.724, 0.577, 31), at(0.752, 0.588, 25), at(0.79, 0.585, 19.2), at(0.842, 0.555, 14.8), at(0.908, 0.518, 12), at(0.99, 0.4693, 10.6), at(1.11, 0.4325, 9.8)]),
		hang: hangs(LEAD, 0.17),
		blank: blankOf(DAY),
		side: [1, 0, 0],
		lean: (x) => -0.34 * Math.sin(clamp((x - 0.2) / 0.7) * Math.PI)
	})
];
const tall = (): Strip[] =>
	wide().map((o, k) => {
		const big = { ...o, wide: 0.86, day: TALL, roll: 0.19 };
		// (the second front is out of the picture here)
		if (k === 2) return { ...big, gap: WINDOW.thirdLow, held: 2.2, way: wayOf([...from(WINDOW.thirdLow), at(0.285, 0.436, 34), at(0.33, 0.443, 33.2), at(0.375, 0.452, 33)]) };
		if (k === 1) return { ...big, gap: WINDOW.fourthFar, held: 2.2, way: wayOf([...from(WINDOW.fourthFar), at(0.34, 0.462, 41.3), at(0.37, 0.466, 40.5), at(0.41, 0.473, 40.2)]) };
		// (no name of the area stands under it here: it keeps below what hangs)
		if (k === 5) return { ...big, way: wayOf([...from(WINDOW.first), at(0.165, 0.5578, 21.2), at(0.235, 0.569, 21.2), at(0.33, 0.5795, 24.6), at(0.43, 0.575, 30.6), at(0.52, 0.56, 37), at(0.565, 0.5435, 39.9), at(0.606, 0.5265, 41.9)]) };
		if (o.joint > 1e2) return big;
		const down = hangs(LEAD_TALL, 0.22);
		return {
			...big,
			wide: 1.25,
			roll: 0.22,
			first: -LEAD_TALL / TALL,
			way: wayOf([at(0.588, 0.5232, 41.7), at(0.612, 0.5235, 41), at(0.637, 0.5265, 40.2), at(0.657, 0.5355, 39.3), at(0.663, 0.5535, 38), at(0.65, 0.587, 35.4), at(0.622, 0.635, 31.8), at(0.594, 0.69, 27.2), at(0.573, 0.752, 22.2), at(0.57, 0.825, 17.4), at(0.59, 0.907, 13.4), at(0.625, 1.0, 10.4), at(0.66, 1.1, 8.4)]),
			hang: down,
			blank: blankOf(TALL),
			eased: rounded(down, 0.55),
			lean: (x: number) => -0.1 - 1.15 * ease(x / 0.3)
		};
	});
/** How much of a strip is out while it hangs: its blank beginning, all there is of a record on it, and blank paper again (m). */
export const hung = (o: Strip) => (o.joint - o.first) * o.day + o.blank;

const P = new Float32Array(POINTS * 3);
const S = new Float32Array(POINTS);
const H = new Float32Array(POINTS);
/** Lay a strip: `head` m of it are out, `limp` (0 … 1) how far it has gone from flying to hanging, at the time `t` (s); the
 *  rest is on the roll at its end. Writes its points into `out`, from the `k`th strip's place on, and says how thick the roll
 *  is (its radius, m). */
export const lay = (o: Strip, out: Float32Array, k: number, head: number, limp: number, t: number) => {
	const L = o.way.len;
	const laid = clamp(head, 0.02, L);
	const flat = POINTS - DISC - TURN;
	const step = laid / (flat - 1);
	const { p, t: way } = o.way;
	const other = o.hang;
	const eased = o.eased;
	const of = (a: Float32Array, len: number, s: number, c: number) => {
		const x = clamp(s / len) * (STEPS - 1);
		const i = Math.min(Math.floor(x), STEPS - 2);
		return a[i * 3 + c] + (a[(i + 1) * 3 + c] - a[i * 3 + c]) * (x - i);
	};
	const falls = (s: number) => (other ? ease(limp * 1.45 - 0.45 * (1 - clamp(s / other.len))) : 0);
	// The places: along its way; or, where it may hang as well, by its directions from the held end on, whether it does or not (so
	// that it is nowhere else the moment it flies). Its loose end goes first, and is the last to come back.
	for (let i = 0; i < flat; i++) {
		const s = step * i;
		const h = falls(s);
		H[i] = h;
		S[i] = s;
		if (!other) for (let c = 0; c < 3; c++) P[i * 3 + c] = of(p, L, s, c);
		else if (!i) for (let c = 0; c < 3; c++) P[c] = p[c] + (other.p[c] - p[c]) * h;
		else {
			const [m, g] = [s - step / 2, falls(s - step / 2)];
			const [sharp, round] = [g * g * g, g - g * g * g];
			const to = (c: number) => of(way, L, m, c) * (1 - g) + of(other.t, other.len, m, c) * sharp + of(eased!, other.len, m, c) * round;
			let [x, y, z] = [to(0), to(1), to(2)];
			let l = Math.hypot(x, y, z) || 1;
			[x, y, z] = [x / l, y / l, z / l];
			// (from inside the terrace it goes over the edge, not through the wall under it: no steeper than straight to the edge, for
			// as much of this piece as is inside. So nothing leaps where the paper, sliding over it, brings the next piece there)
			const [dy, dz] = [P[i * 3 - 2] - NEW + 0.03, Math.max(P[i * 3 - 1] - FLOOR - ((1 - g) * o.wide) / 2, 0)];
			if (dy > 0 && z * dy < Math.min(y, 0) * dz) {
				const [far, down] = [Math.hypot(dy, dz), Math.hypot(y, z)];
				const k = Math.min(far / (step * down), 1);
				[y, z] = [y + ((-dy / far) * down - y) * k, z + ((-dz / far) * down - z) * k];
				l = Math.hypot(x, y, z) || 1;
				[x, y, z] = [x / l, y / l, z / l];
			}
			P[i * 3] = P[i * 3 - 3] + x * step;
			P[i * 3 + 1] = P[i * 3 - 2] + y * step;
			P[i * 3 + 2] = P[i * 3 - 1] + z * step;
		}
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
		// (it is held at one end, and a flying one comes to rest where it goes in; what hangs has the weight of its roll on it)
		const loose = clamp(s / 2.2) * (1 - (1 - h) * (1 - clamp((L - s) / 3)));
		const phi = o.lean(s / L) * (1 - h) + 0.1 * wander(wb, s / 8, t) * clamp(s / 2) * (1 - 0.7 * h);
		const [co, si] = [Math.cos(phi), Math.sin(phi)];
		[ux, uy, uz, nx, ny, nz] = [ux * co + nx * si, uy * co + ny * si, uz * co + nz * si, nx * co - ux * si, ny * co - uy * si, nz * co - uz * si];
		const off = loose * (o.sway * (1 - 0.8 * h) * wander(wa, s / 6, t) + (0.011 / o.wide) * (1 - 0.6 * h) * wander(wb, s / 1.7, 0.8 * t));
		const lift = o.sway * 0.55 * loose * (1 - h) * wander(wc, s / 9, t);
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
		out[j + 11] = 0;
	}
	// (what it faces, by the places it has now: its ripples catch the light)
	for (let i = 0; i < flat; i++) {
		const j = at0 + i * STRIDE;
		const [a, b] = [i ? j - STRIDE : j, i < flat - 1 ? j + STRIDE : j];
		const [x, y, z] = [out[b] - out[a], out[b + 1] - out[a + 1], out[b + 2] - out[a + 2]];
		const [vx, vy, vz] = [y * out[j + 6] - z * out[j + 5], z * out[j + 4] - x * out[j + 6], x * out[j + 5] - y * out[j + 4]];
		const l = Math.hypot(vx, vy, vz) || 1;
		[tx, ty, tz, nx, ny, nz] = [x, y, z, vx / l, vy / l, vz / l];
		out[j + 8] = nx;
		out[j + 9] = ny;
		out[j + 10] = nz;
	}
	// the roll it is paid out from, on the print's side of it: so the print is wound inside, and what is seen of the roll is the
	// paper's bare back. It is closed at the end that is turned to the viewer (which is drawn first, a little way in: the paper's edge lies over it)
	const left = clamp(((o.days - o.first) * o.day - laid) / ((o.days - o.first) * o.day));
	const R = Math.sqrt(0.004 + (o.roll * o.roll - 0.004) * left);
	const d = tx * nx + ty * ny + tz * nz;
	let [ax, ay, az] = [tx - d * nx, ty - d * ny, tz - d * nz];
	const l = Math.hypot(ax, ay, az) || 1;
	[ax, ay, az] = [ax / l, ay / l, az / l];
	const [cx, cy, cz] = [px + nx * R, py + ny * R, pz + nz * R];
	const end = ((CAM.x - cx) * ux - cy * uy + (CAM.z - cz) * uz < 0 ? -1 : 1) * (o.wide / 2 - 0.01);
	for (let i = 0; i < DISC + TURN; i++) {
		const disc = i < DISC;
		const th = (2 * Math.PI * (disc ? i / (DISC - 1) : i - DISC)) / (disc ? 1 : TURN - 1);
		const [co, si] = [Math.cos(th), Math.sin(th)];
		const [fx, fy, fz] = [ax * si - nx * co, ay * si - ny * co, az * si - nz * co];
		const j = at0 + (flat + i) * STRIDE;
		const [r, e] = disc ? [0.49 * R, end] : [R, 0];
		out[j] = cx + fx * r + ux * e;
		out[j + 1] = cy + fy * r + uy * e;
		out[j + 2] = cz + fz * r + uz * e;
		out[j + 3] = o.first + (laid + th * r) / o.day;
		const [across, face] = disc ? [[fx, fy, fz], [ux * Math.sign(e), uy * Math.sign(e), uz * Math.sign(e)]] : [[ux, uy, uz], [-fx, -fy, -fz]];
		out[j + 4] = across[0];
		out[j + 5] = across[1];
		out[j + 6] = across[2];
		out[j + 7] = disc ? r : o.wide / 2;
		out[j + 8] = face[0];
		out[j + 9] = face[1];
		out[j + 10] = face[2];
		out[j + 11] = disc ? ENDS : th / (2 * Math.PI);
	}
	return R;
};
