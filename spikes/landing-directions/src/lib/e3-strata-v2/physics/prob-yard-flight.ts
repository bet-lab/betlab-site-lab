// How what is bought in prob-yard.ts leaves the yard and becomes part of the building: the solar panels go to the roof, the
// insulation's boards to the east wall, layer on layer, the heat pumps to their pads at its side. Each is a plain solid in the
// world of the photograph (m: x to the east, y to the north, z up; the building's south front at y = 0), seen by the camera the
// photograph has.
//
// What each looks like comes from the photographs themselves: every corner of it knows where in the picture of the yard it was,
// and where in the picture of the finished flight it will be (`a`, `b`). So it begins as the very thing in the yard and ends as
// the very thing on the building, and is the one going over into the other between.
import { FRAMES, type FrameId } from '../scenes.js';
import { BOUGHT } from './prob-yard-story.js';
import { SHEETS, type At } from './prob-yard-sheets.js';

type V3 = readonly [number, number, number];
/** a turn, x y z w */
type Q4 = readonly [number, number, number, number];

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** 0 before 0, 1 after 1, at rest at both */
const calm = (u: number) => {
	const k = clamp(u);
	return k * k * k * (k * (6 * k - 15) + 10);
};

// ---- the camera ----------------------------------------------------------------------------------------------------------------
/** where it looks (`to`, m), from which side (`az`, ° from the south to the east) and how far; its height; how far the picture is
 *  moved up its film, in widths. 45 mm on a film 36 wide, held level */
const CAMERAS: Record<FrameId, { az: number; to: readonly [number, number]; far: number; eye: number; up: number }> = {
	L: { az: 41, to: [12, -2.5], far: 31.5, eye: 7.2, up: -0.085 },
	V: { az: 43, to: [13.6, -3.9], far: 23.4, eye: 8.6, up: -0.17 }
};
const LENS = 45 / 36;
export type Camera = (p: V3) => V3;
/** a place in the world → in the photograph, as (x·q, y·q, q), x and y 0–1 across and down it, q how far off it is, m */
export const cameraOf = (frame: FrameId): Camera => {
	const { az, to, far, eye, up } = CAMERAS[frame];
	const { w, h } = FRAMES[frame];
	const [s, c] = [Math.sin((az * Math.PI) / 180), Math.cos((az * Math.PI) / 180)];
	const from: V3 = [to[0] + far * s, to[1] - far * c, eye];
	const tall = w / h;
	return ([x, y, z]) => {
		const [dx, dy, dz] = [x - from[0], y - from[1], z - from[2]];
		const q = c * dy - s * dx;
		return [0.5 * q + LENS * (c * dx + s * dy), (0.5 + up * tall) * q - LENS * tall * dz, q];
	};
};

// ---- the building and the yard -------------------------------------------------------------------------------------------------
/** the roof's fall; its height over a place y */
const FALL = Math.tan((20 * Math.PI) / 180);
const EAVES = 3.32;
const roof = (y: number) => EAVES + y * FALL;
/** the east wall: its face, and where it begins and ends */
const WALL = { x: 16.18, y: [-0.4, 8.68] as const };
/** the things' places in the yard: the first of each row, and the way to the next */
const YARD: Record<FrameId, { S: (k: number) => readonly [number, number]; I: (k: number) => readonly [number, number]; H: (k: number) => readonly [number, number] }> = {
	L: { S: (k) => [17 - 1.46 * k, -5.2], I: (k) => [18.1 - 1.72 * k, -9.7], H: (k) => [20.3, -3 + 1.4 * k] },
	V: { S: (k) => (k < 5 ? [17.7 - 1.45 * k, -8] : [16.9 - 1.45 * (k - 5), -4.7]), I: (k) => [18.9 - 1.42 * k, -11.3], H: (k) => [19.35, -3.7 + 1.36 * k] }
};
/** a thing's place on the ground in the yard, m (for its words) */
export const yardAt = (frame: FrameId, row: 'S' | 'I' | 'H', k: number) => YARD[frame][row](k);

/** a panel, three to a row; how a rack in the yard holds it */
const PANEL = { w: 1.134, h: 1.762, t: 0.035, tilt: (33 * Math.PI) / 180, step: 1.16 };
/** a board: its size, how many lie on a pallet, and how far apart */
const BOARD = { w: 1.8, h: 0.9, t: 0.05, high: 14, step: 0.0535, first: 0.145 };
/** the pads at the wall, from the inmost */
const PADS = { x: 17.75, y: [7.35, 5.85, 4.35, 2.85, 1.35] };

// ---- turning and going ---------------------------------------------------------------------------------------------------------
const about = (axis: 0 | 1 | 2, a: number): Q4 => {
	const s = Math.sin(a / 2);
	return [axis === 0 ? s : 0, axis === 1 ? s : 0, axis === 2 ? s : 0, Math.cos(a / 2)];
};
const times = (a: Q4, b: Q4): Q4 => [
	a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
	a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
	a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
	a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
];
const between = (a: Q4, b: Q4, k: number): Q4 => {
	const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
	const g = d < 0 ? -1 : 1;
	const o = Math.acos(clamp(Math.abs(d)));
	const [m, n] = o < 1e-4 ? [1 - k, k * g] : [Math.sin((1 - k) * o) / Math.sin(o), (g * Math.sin(k * o)) / Math.sin(o)];
	return [a[0] * m + b[0] * n, a[1] * m + b[1] * n, a[2] * m + b[2] * n, a[3] * m + b[3] * n];
};
/** a turn as three columns: where the thing's own x, y and z point */
const columns = ([x, y, z, w]: Q4): [V3, V3, V3] => [
	[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
	[2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
	[2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]
];
const put = ([a, b, c]: [V3, V3, V3], at: V3, p: V3): V3 => [
	at[0] + a[0] * p[0] + b[0] * p[1] + c[0] * p[2],
	at[1] + a[1] * p[0] + b[1] * p[1] + c[1] * p[2],
	at[2] + a[2] * p[0] + b[2] * p[1] + c[2] * p[2]
];
const along = (a: V3, by: V3, k: number): V3 => [a[0] + by[0] * k, a[1] + by[1] * k, a[2] + by[2] * k];

type Pose = { at: V3; turn: Q4 };
/** One thing on its way: from where to where, by how its path leaves and arrives, m; when it goes and for how long, of the whole
 *  flight. */
type Goes = { from: Pose; to: Pose; out: V3; home: V3; t0: number; long: number };

// ---- the things ----------------------------------------------------------------------------------------------------------------
/** a corner: where it is in the thing as it leaves and as it arrives, and in the two pictures (in the files, as (x·q, y·q, q)) */
type Corner = { p0: V3; p1: V3; a: V3; b: V3 };
type Solid = Goes & {
	kind: 'S' | 'I' | 'H';
	/** which of its row (a row of panels, a layer, a heat pump), and which thing in the yard it is taken from */
	k: number;
	corners: Corner[];
	/** its half sizes and its middle, for its shadow */
	half: V3;
	middle: V3;
	/** the first of its corners in the arrays below */
	first: number;
};

/** the four corners of each side of a box, round it, as triangles */
const SIDES = [
	[4, 5, 6, 7],
	[0, 1, 5, 4],
	[1, 2, 6, 5],
	[2, 3, 7, 6],
	[3, 0, 4, 7]
] as const;
const triangles = <T>(c: readonly T[]) => c.slice(2).flatMap((_, i) => [c[0], c[i + 1], c[i + 2]]);
const box = ([x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], [z0, z1]: readonly [number, number]): V3[] => [
	[x0, y0, z0],
	[x1, y0, z0],
	[x1, y1, z0],
	[x0, y1, z0],
	[x0, y0, z1],
	[x1, y0, z1],
	[x1, y1, z1],
	[x0, y1, z1]
];

/** the boards of one layer on the east wall, cut to it, their joints not over those of the layer beneath: along it and up, m */
const layer = (t: number) => {
	const out: [number, number, number, number][] = [];
	const [from, to] = WALL.y;
	for (let a = from - [0, 0.9][t]; a < to - 0.02; a += BOARD.w) {
		const [a0, a1] = [Math.max(a, from), Math.min(a + BOARD.w, to)];
		for (let b = -[0, 0.45][t]; b < roof(a1); b += BOARD.h) {
			const b0 = Math.max(b, 0.02);
			if (b0 < roof(a1) - 0.02 && b + BOARD.h > 0.06) out.push([a0, a1, b0, b + BOARD.h]);
		}
	}
	return out;
};
/** one of them, cut by the roof: its corners, round it, each with the whole board's corner that it was */
const cut = ([a0, a1, b0, b1]: [number, number, number, number]) => {
	const top = (a: number) => roof(a) - 0.015;
	const at = (b: number) => (b + 0.015 - EAVES) / FALL;
	if (top(a1) <= b0) return;
	const [w, h] = [BOARD.w / 2, BOARD.h / 2];
	const round: { to: [number, number]; from: [number, number] }[] = [
		{ to: [top(a0) > b0 ? a0 : at(b0), b0], from: [-w, -h] },
		{ to: [a1, b0], from: [w, -h] },
		{ to: [a1, Math.min(b1, top(a1))], from: [w, h] },
		{ to: top(a0) < b1 && top(a1) > b1 ? [at(b1), b1] : [a1, Math.min(b1, top(a1))], from: [w, h] },
		{ to: [top(a0) > b0 ? a0 : at(b0), top(a0) > b0 ? Math.min(b1, top(a0)) : b0], from: [-w, h] }
	];
	return { round, middle: [(a0 + a1) / 2, (b0 + b1) / 2] as const };
};

/** the same few turns of chance each time */
const chance = (n: number) => {
	const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return (x - Math.floor(x)) * 2 - 1;
};

/** how dark one alone makes the ground under it: the boards of a stack go up close behind one another */
const SHADES = { S: 0.8, I: 0.22, H: 1 } as const;

/** when each kind goes, of the whole flight: the first panel alone, well before the others */
const WHEN = { first: 0, panels: 0.13, row: 0.045, panel: 0.022, boards: [0.33, 0.45], over: 0.2, pumps: 0.6, pump: 0.045, long: { S: 0.36, I: 0.3, H: 0.3 } } as const;

const solids = (frame: FrameId): Solid[] => {
	const camera = cameraOf(frame);
	const { goods, parts } = SHEETS[frame];
	const { w, h } = FRAMES[frame];
	/** a place in the photograph as a place in a file */
	const into = (sheet: { size: readonly [number, number] }, at: At, [x, y, q]: V3): V3 => [
		(x * w + (at[4] - at[0]) * q) / sheet.size[0],
		(y * h + (at[5] - at[1]) * q) / sheet.size[1],
		q
	];
	const all: Solid[] = [];
	const add = (kind: Solid['kind'], k: number, goes: Goes, size: { half: V3; middle: V3 }, faces: { p0: V3; p1: V3; seen?: V3 }[], end: At, from: Pose = goes.from) => {
		const [t0, t1, ts] = [columns(goes.from.turn), columns(goes.to.turn), columns(from.turn)];
		const corners = faces.map(({ p0, p1, seen }): Corner => ({
			p0,
			p1,
			a: into(goods, goods.at[`${kind}${k}`], camera(seen ? put(ts, from.at, seen) : put(t0, goes.from.at, p0))),
			b: into(parts, end, camera(put(t1, goes.to.at, p1)))
		}));
		all.push({ kind, k, ...goes, ...size, corners, first: 0 });
	};

	// the panels, the top one of a rack first, to the ridge
	const pitch = Math.atan(FALL);
	for (let k = 0; k < BOUGHT.S; k++)
		for (let j = 0; j < 3; j++) {
			const [x, y] = YARD[frame].S(k);
			const tilted = about(0, PANEL.tilt);
			const on = (j: number): Pose => ({ at: [x, y - 0.74 - Math.sin(PANEL.tilt) * 0.052 * j, 0.2 + Math.cos(PANEL.tilt) * 0.052 * j], turn: tilted });
			const flat = columns(about(0, pitch));
			const to: Pose = { at: put(flat, [15.9 - PANEL.w / 2 - k * PANEL.step, 0, roof(0) + 0.22], [0, 1.55 + j * (PANEL.h + 0.022), 0.125]), turn: about(0, pitch) };
			const c = box([-PANEL.w / 2, PANEL.w / 2], [0, PANEL.h], [0, PANEL.t]);
			const lone = !k && j === 2;
			// (their faces in the yard are all as the top one's, which is the one seen there)
			const faces = SIDES.flatMap((s, i) => triangles(s.map((n) => ({ p0: c[n], p1: c[n], seen: i ? undefined : c[n] }))));
			const goes: Goes = {
				from: on(j),
				to,
				out: [0, -0.6, 3.4 + 0.3 * j],
				home: [0, -1.2, 3],
				t0: lone ? WHEN.first : WHEN.panels + WHEN.row * k + WHEN.panel * (2 - j),
				long: WHEN.long.S + (lone ? 0.04 : 0)
			};
			add('S', k, goes, { half: [PANEL.w / 2, PANEL.h / 2, PANEL.t / 2], middle: [0, PANEL.h / 2, 0] }, faces, parts.at.built, on(2));
		}

	// the boards, a pallet to a layer, from the top of the stack to the foot of the wall and up it
	for (let t = 0; t < BOUGHT.I; t++) {
		const made = layer(t)
			.map(cut)
			.filter((c) => c !== undefined)
			.sort((p, q) => Math.round(p.middle[1] / 0.6) - Math.round(q.middle[1] / 0.6) || p.middle[0] - q.middle[0]);
		const [x, y] = YARD[frame].I(t);
		const lies = about(2, Math.PI / 2);
		const on = (l: number): Pose => ({ at: [x, y, BOARD.first + l * BOARD.step], turn: lies });
		for (const [i, { round, middle }] of made.entries()) {
			const level = BOARD.high - 1 - Math.floor((i * BOARD.high) / made.length);
			// (those of one level leave together, one board as two)
			const n = Math.ceil(((BOARD.high - 1 - level) * made.length) / BOARD.high);
			const c = (z: number) => round.map(({ from: f, to: g }) => ({ p0: [f[0], f[1], z] as V3, p1: [g[0] - middle[0], g[1] - middle[1], z] as V3 }));
			const [low, high] = [c(0), c(BOARD.t)];
			const faces = [
				...triangles(high.map((q) => ({ ...q, seen: q.p0 }))),
				...round.flatMap((_, e) => {
					const f = (e + 1) % round.length;
					return triangles([low[e], low[f], high[f], high[e]]);
				})
			];
			const r = (q: number) => chance(t * 97 + i * 5 + q);
			const goes: Goes = {
				from: on(level),
				to: { at: [WALL.x + BOARD.t * t, middle[0], middle[1]], turn: times(about(1, Math.PI / 2), lies) },
				out: [0.8 + 0.3 * r(0), 0.4, 2.2 + 0.35 * r(1)],
				home: [4.2 + 0.4 * r(2), -2 + 0.5 * r(3), 0.7],
				t0: WHEN.boards[t] + (WHEN.over * n) / made.length,
				long: WHEN.long.I
			};
			add('I', t, goes, { half: [BOARD.w / 2, BOARD.h / 2, BOARD.t / 2], middle: [0, 0, BOARD.t / 2] }, faces, parts.at.built, on(BOARD.high - 1));
		}
	}

	// the heat pumps, the farthest first, to the inmost pad
	for (let k = 0; k < BOUGHT.H; k++) {
		const pad = BOUGHT.H - 1 - k;
		const [x, y] = YARD[frame].H(k);
		const level: Q4 = [0, 0, 0, 1];
		const shapes = [box([-0.19, 0.192], [-0.482, 0.482], [0.19, 1.228]), box([-0.215, 0.215], [-0.335, 0.335], [0.085, 0.21])];
		const faces = shapes.flatMap((c) => SIDES.flatMap((s) => triangles(s.map((n) => ({ p0: c[n], p1: c[n] })))));
		const goes: Goes = {
			from: { at: [x, y, -0.1], turn: level },
			to: { at: [PADS.x, PADS.y[pad], 0], turn: level },
			out: [0.5, 0.6, 1.5],
			home: [1.2, -1, 1.4],
			t0: WHEN.pumps + WHEN.pump * pad,
			long: WHEN.long.H
		};
		add('H', k, goes, { half: [0.19, 0.48, 0.5], middle: [0, 0, 0.7] }, faces, parts.at.seat);
	}
	return all;
};

/** A shadow on the ground or on the roof: a patch of the world, its middle, its two half ways, how much softer than hard it is at
 *  either's end (0–1), and how dark. */
export type Shadow = { corners: [V3, V3, V3, V3]; soft: [number, number]; dark: number };

export type Flight = {
	/** how many corners there are, three to a triangle */
	count: number;
	/** what does not change: for each corner a (3) and b (3) */
	fixed: Float32Array;
	/** for each corner, where it is now, as the camera has it (3), how far the thing has gone over into what it will be, and
	 *  whether its own outline is cut from its picture (the heat pumps) */
	now: Float32Array;
	/** all of it as it is at `f`, 0 to `ENDS`; and their shadows */
	at(f: number): Shadow[];
	/** how far the last (`all`) or the first of what is taken from a thing in the yard has gone up from it, 0–1 */
	left(kind: Solid['kind'], k: number, f: number): number;
};

export const makeFlight = (frame: FrameId): Flight => {
	const camera = cameraOf(frame);
	const all = solids(frame);
	let count = 0;
	for (const s of all) {
		s.first = count;
		count += s.corners.length;
	}
	const fixed = new Float32Array(count * 6);
	const now = new Float32Array(count * 5);
	for (const s of all) for (const [i, { a, b }] of s.corners.entries()) fixed.set([...a, ...b], (s.first + i) * 6);

	const shade = (s: Solid, turn: [V3, V3, V3], at: V3, up: number): Shadow | undefined => {
		const c = put(turn, at, s.middle);
		// (it falls straight down: on the roof if that is under it, where the panels go)
		const onRoof = s.kind === 'S' ? clamp((c[1] + 0.3) / 1.1) : 0;
		const floor = onRoof > 0.5 ? roof(c[1]) + 0.22 : 0.01;
		const h = Math.max(0, c[2] - floor);
		const dark = 0.42 * Math.exp(-h / 1.9) * Math.abs(2 * onRoof - 1) * up * SHADES[s.kind] * (onRoof > 0.5 ? 0.6 : 1);
		if (dark < 0.004) return;
		const soft = 0.16 + 0.42 * h;
		/** the two sides that are widest from above */
		const way = turn.map((v, i) => [v[0] * s.half[i], v[1] * s.half[i]] as const).sort((p, q) => Math.hypot(...q) - Math.hypot(...p));
		const [u, v] = [way[0], way[1]].map(([x, y], i) => {
			const n = Math.hypot(x, y);
			const k = n > 1e-3 ? [x / n, y / n] : i ? [-way[0][1] / Math.hypot(...way[0]), way[0][0] / Math.hypot(...way[0])] : [1, 0];
			return { n: n + soft, x: k[0] * (n + soft), y: k[1] * (n + soft) };
		});
		const spot = (p: number, q: number): V3 => {
			const [x, y] = [c[0] + p * u.x + q * v.x, c[1] + p * u.y + q * v.y];
			return [x, y, onRoof > 0.5 ? roof(y) + 0.22 : 0.01];
		};
		return { corners: [spot(-1, -1), spot(1, -1), spot(1, 1), spot(-1, 1)], soft: [Math.min(1, (2 * soft) / u.n), Math.min(1, (2 * soft) / v.n)], dark: dark * Math.min(1, (u.n - soft) / soft + 0.35) * Math.min(1, (v.n - soft) / soft + 0.35) };
	};

	return {
		count,
		fixed,
		now,
		at(f) {
			const shadows: Shadow[] = [];
			for (const s of all) {
				const u = (f - s.t0) / s.long;
				const k = calm(u);
				const [p0, p3] = [s.from.at, s.to.at];
				const [p1, p2] = [along(p0, s.out, 1), along(p3, s.home, 1)];
				const w = 1 - k;
				const [c0, c1, c2, c3] = [w * w * w, 3 * w * w * k, 3 * w * k * k, k * k * k];
				const at: V3 = [0, 1, 2].map((i) => p0[i] * c0 + p1[i] * c1 + p2[i] * c2 + p3[i] * c3) as unknown as V3;
				const turn = columns(between(s.from.turn, s.to.turn, calm((u - 0.08) / 0.74)));
				/** it takes its shape on the wall, and the look it will have there, on its way */
				const shape = calm((u - 0.15) / 0.6);
				const look = calm((u - 0.2) / 0.75);
				for (const [i, { p0: a, p1: b }] of s.corners.entries()) {
					const p: V3 = [a[0] + (b[0] - a[0]) * shape, a[1] + (b[1] - a[1]) * shape, a[2]];
					const o = (s.first + i) * 5;
					now.set(camera(put(turn, at, p)), o);
					now[o + 3] = look;
					now[o + 4] = Number(s.kind === 'H');
				}
				const sh = u > 0 ? shade(s, turn, at, calm(u / 0.3)) : undefined;
				if (sh) shadows.push(sh);
			}
			return shadows;
		},
		left(kind, k, f) {
			let least = 1;
			for (const s of all) if (s.kind === kind && s.k === k) least = Math.min(least, calm((f - s.t0) / (0.4 * s.long)));
			return least;
		}
	};
};
/** When the last of them is home; and when all that has landed is the photograph's again, with the shadows it has round them there:
 *  the flight ends then. */
export const HOME = Math.max(WHEN.pumps + WHEN.pump * 2 + WHEN.long.H, WHEN.boards[1] + WHEN.over + WHEN.long.I);
export const ENDS = HOME + 0.07;
