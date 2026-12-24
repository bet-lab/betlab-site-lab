// The city that teaches itself: the second place. The building on the left has watched itself for half a year. The light of
// those days pours out of its windows, a wide and restless river of dots that crosses the wet plaza right before the eye,
// and runs through the layers of a neural network. What comes out is combed into even threads, one bundle for each storey
// of the building in the middle, whose dark windows light up floor by floor: it has learned what the first one
// knew, and sooner. The two of them teach the third; then the lesson goes from roof to roof through a whole city, and with
// every building that teaches, the next one needs fewer days: the last needs one.
//
// Everything stands in the place's camera space (x right, y up, z away; cloud.ts), on planes measured from the plate, and
// is a function of two times: how far the story has got, which the scroll tells, and the seconds that go by, in which the dots
// run on along as much of their way as the story has opened. A dot of the river is found from its number and the two.
import { face } from './building.js';
import type { Win } from './cloud.js';
import { clamp, mix, smooth, smoother } from './ease.js';
import type { Kind } from './places.js';
import { common } from './shaders.js';
import { hushed } from './water.js';
import { hall } from './windows.js';

/** What the pictures say: how many days a building has to watch itself before it can tell its next day as well as one that
 *  has learned alone for half a year, when so many others have taught it. */
export const TEACH: [teachers: number, days: number][] = [
	[0, 180],
	[1, 151],
	[2, 109],
	[3, 90],
	[5, 72],
	[8, 43],
	[12, 11],
	[20, 3],
	[30, 1],
	[45, 1]
];
/** all the buildings of the city, with the three of the photograph */
export const ALL = 46;

export function daysAfter(teachers: number): number {
	const i = TEACH.findLastIndex(([n]) => n <= teachers), [n0, d0] = TEACH[Math.max(0, i)], next = TEACH[i + 1];
	if (!next || n0 === teachers) return d0;
	const [n1, d1] = next;
	return Math.max(1, Math.round(Math.exp(mix(Math.log(d0), Math.log(d1), (teachers - n0) / (n1 - n0)))));
}

/** When things happen (s of the story). A lesson: from when to when its dots set out, how long the first of them take to come
 *  through, and how much sooner a lane that begins later ends (share of its delay); `way`: how long (s that go by) a dot is on
 *  its way, whatever the story does. */
export const BEAT = {
	dark: 0.1,
	alone: 0.15,
	one: { from: 0.2, to: 4.3, comes: 2.35, way: 2.5, wane: 0.4 },
	two: { from: 3.75, to: 5.3, comes: 2.15, way: 2.2, wane: 0.4 },
	/** the city: each of its houses has its own threads, which reach it when its turn comes */
	all: { from: 4.9, to: 7.6, comes: 2.1, way: 2.1, wane: -0.35 },
	/** and back: what the city has learned goes to the building that began it, thin and slow, and does not end */
	home: { from: 8.3, to: 1e6, comes: 2.5, way: 5.3, wane: 0 },
	first: 2.5,
	second: 5.8,
	town: 7,
	last: 9.3,
	told: 9.6
};

// ── the plaza ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** where the ground lies, and how high a storey is */
const GROUND = -0.18, STOREY = 0.26;
/** the front of the building on the left is a plane along the view */
const leftX = (z: number) => -1.23 + 0.05 * (z - 2.4);
/** its lit windows: how far off, how high, and how bright */
const FROM: [z: number, y: number, k: number][] = [
	[2.36, 0.546, 1], [2.36, 0.796, 1],
	[2.77, 0.02, 1], [2.77, 0.546, 1], [2.77, 1.046, 1],
	[3.3, 0.02, 1], [3.3, 0.546, 1], [3.3, 1.046, 1], [3.3, 1.296, 1],
	[3.84, 0.02, 0.8], [3.84, 0.796, 0.5], [3.84, 1.046, 1], [3.84, 1.296, 1],
	[4.37, 0.02, 0.8], [4.37, 0.796, 0.5], [4.37, 1.296, 1],
	[4.9, 0.02, 0.4], [4.9, 0.546, 0.8], [4.9, 1.046, 0.8]
];
/** the building in the middle: its windows from the upper left, and those of its ground floor */
const LOW = { v: 0.69, h: 0.05, lit: '01101111' };
export const panes = (): Win[] => [
	...Array.from({ length: hall.rows * hall.cols }, (_, i) => {
		const u = hall.x0 + (i % hall.cols) * hall.dx, v = hall.y0 + Math.floor(i / hall.cols) * hall.dy;
		return { u0: u - hall.ww / 2, v0: v - hall.wh / 2, u1: u + hall.ww / 2, v1: v + hall.wh / 2, lit: hall.lit[i] === '1' };
	}),
	...Array.from({ length: hall.cols }, (_, i) => {
		const u = hall.x0 + i * hall.dx;
		return { u0: u - hall.ww / 2, v0: LOW.v - LOW.h / 2, u1: u + hall.ww / 2, v1: LOW.v + LOW.h / 2, lit: LOW.lit[i] === '1' };
	})
];
/** storey of a window (0 the ground floor) and its column */
const storeyOf = (i: number) => (i < 48 ? 6 - Math.floor(i / 8) : 0);
const HALL = 7;
const paneAt = (storey: number, column: number): V3 => [(hall.x0 + column * hall.dx - 0.5) * (16 / 9) * 0.6 * HALL, -((storey ? hall.y0 + (6 - storey) * hall.dy : LOW.v) - 0.685) * 0.6 * HALL, HALL];
/** the building on the right shows its long side to the plaza: how high its storeys are, and how far off its windows */
const RIGHT = { x: 2.85, y: [-0.02, 0.27, 0.56, 0.86], z: [6.75, 7.3, 7.9, 8.5, 9.2, 9.9, 10.6] };

/** 1 the building on the left and the ground before it, 2 the one in the middle, 3 the one on the right; the lamps of the plaza are nobody's */
export const zoneOf = (u: number, v: number) => {
	if (Math.hypot((u - 0.715) * 1.78, v - 0.657) < 0.03 || Math.hypot((u - 0.816) * 1.78, v - 0.634) < 0.035) return 0;
	if (v > 0.735) return u < 0.31 ? 1 : u < 0.69 ? 2 : 3;
	if (u < 0.291) return 1;
	if (u > 0.324 && u < 0.668 && v > 0.2) return 2;
	return u > 0.704 && v > 0.29 ? 3 : 0;
};

// ── the ways of the river ──────────────────────────────────────────────────────────────────────────────────────────

type V3 = [number, number, number];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const toward = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** when a dot passes each of the points its way is laid through (share of its time) */
export const KNOTS = [0, 0.08, 0.19, 0.31, 0.405, 0.49, 0.56, 0.625, 0.69, 0.775, 0.865, 0.945, 1];
const K = KNOTS.length;
/** the rows of the table: a point and a direction for each knot, then what there is to know of the lane; the nodes of the network,
 *  its lines (from, to), the threads from roof to roof (from, to) */
export const ROW = { lane: K * 2, node: K * 2 + 1, from: K * 2 + 2, to: K * 2 + 3, roof: K * 2 + 4, over: K * 2 + 5 };
export const ROWS = K * 2 + 6;
/** how many nodes each layer has: many things go in, few go through, and one comes out for each storey */
const LAYERS = [7, 5, 4, 7];

export type Ways = {
	key: string;
	table: Float32Array;
	/** lanes of the three lessons and of the way back, and dots in each */
	lanes: [number, number, number, number];
	dots: [number, number, number, number];
	nodes: number;
	lines: number;
	threads: number;
	/** threads that reach the houses up to this number */
	upto: number[];
	town: House[];
};

const rng = (seed: number) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (a: number, b: number) => Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1;

/** Where the network stands: the middle of its first layer and of its last, and how tall each is (half). */
type Stand = { a: V3; b: V3; tall: [number, number]; bow: number };
const STAND: Record<'wide' | 'slim' | 'half', Stand> = {
	wide: { a: [-0.03, 0.125, 2.0], b: [0.72, 0.11, 3.3], tall: [0.165, 0.165], bow: 0.03 },
	slim: { a: [-0.13, 0.12, 2.35], b: [0.33, 0.14, 3.5], tall: [0.16, 0.17], bow: 0.02 },
	// (a window about as wide as tall: the name of the place stands on the left of it)
	half: { a: [-0.02, 0.16, 2.3], b: [0.68, 0.17, 3.35], tall: [0.15, 0.17], bow: 0.03 }
};

/** where the eye is in the end, and the sky the way back goes through: how far to the right of it and up (÷ z), and z */
const EYE: V3 = [0.03, 0.34, -0.12];
const HOME: Record<'wide' | 'slim', V3[]> = {
	wide: [[0.5, 0.215, 17], [0.33, 0.262, 15], [0.16, 0.302, 12.6], [0.01, 0.326, 9.8], [-0.12, 0.332, 7.4], [-0.235, 0.316, 5.4], [-0.31, 0.262, 4]],
	slim: [[0.32, 0.23, 17], [0.22, 0.27, 15], [0.13, 0.3, 12.6], [0.05, 0.325, 9.8], [-0.03, 0.335, 7.4], [-0.1, 0.32, 5.4], [-0.16, 0.27, 4.2]]
};
/** the upper windows of the first building */
const HIGH = FROM.filter(([z, y]) => y > 0.5 && z < 4.5);
/** a point on a smooth line through these, which stand evenly along it */
const along = (p: V3[], u: number): V3 => {
	const n = p.length - 1, i = Math.min(n - 1, Math.floor(u * n)), t = u * n - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)];
	return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)) as V3;
};

/** `lift`: how much higher the network hangs, where a title stands before it */
export function waysOf(slim: boolean, half: boolean, share: number, lift = 0): Ways {
	const lanes: Ways['lanes'] = [440, 300, 344, 96].map((n) => Math.round(n * share)) as Ways['lanes'], dots: Ways['dots'] = [400, 320, 300, 260].map((n) => Math.round(n * Math.sqrt(share))) as Ways['dots'];
	const W = lanes[0] + lanes[1] + lanes[2] + lanes[3], table = new Float32Array(W * ROWS * 4), rand = rng(slim ? 41 : 17), stand = STAND[half ? 'half' : slim ? 'slim' : 'wide'], over = half ? 0.1 : 0;
	const g = () => (rand() + rand() + rand() - 1.5) / 1.5;
	const put = (row: number, i: number, v: number[]) => table.set(v, (row * W + i) * 4);
	/** a node of the network */
	const node = (layer: number, i: number): V3 => {
		const t = layer / 3, q = LAYERS[layer] > 1 ? i / (LAYERS[layer] - 1) - 0.5 : 0, high = mix(stand.tall[0], stand.tall[1], t) * (LAYERS[layer] / 7) ** 0.45;
		const at = add(toward(stand.a, stand.b, t), [0, lift, 0]);
		return [at[0] + stand.bow * Math.sin(Math.PI * t), at[1] + q * 2 * high, at[2] - 0.12 * Math.sin(Math.PI * t) + Math.abs(q) * 0.06];
	};
	const axis = add(stand.b, stand.a, -1), speed = 1 / (KNOTS[8] - KNOTS[5]);
	let lane = 0;
	// (where the window is narrow for its height the river comes nearer, and is thinner for it)
	const lay = (points: V3[], first: V3, last: V3, tone: number, late: number, storey: number, seed: number, free = false) => {
		points.forEach((p, k) => {
			let m: V3;
			if (k === 0) m = first;
			else if (k === K - 1) m = last;
			else {
				const h = KNOTS[k + 1] - KNOTS[k - 1];
				m = add(points[k + 1], points[k - 1], -1).map((x) => x / h) as V3;
				// through the network the threads run along it: they meet in a node and part behind it
				if (!free && k >= 5 && k <= 8) m = toward(m, axis.map((x) => x * speed) as V3, 0.8);
			}
			put(k * 2, lane, [...p, 0]);
			put(k * 2 + 1, lane, [...m, 0]);
		});
		put(ROW.lane, lane, [tone * (half ? 1.7 : share < 0.5 ? 1.6 : 1), late, storey, seed]);
		lane++;
	};
	const total = FROM.reduce((a, f) => a + f[2], 0);
	// The river is braided of strands: each comes out of one lit window, and its lanes keep near one another.
	type Strand = { z: number; y: number; r: V3; k: number };
	const strandOf = (): Strand => {
		let r = rand() * total;
		const [z, y] = FROM.find((f) => (r -= f[2]) <= 0) ?? FROM[0];
		return { z, y, r: [g(), g(), g()], k: 0.22 + 1.5 * rand() ** 2.2 };
	};
	const strands = Array.from({ length: 30 }, strandOf);
	/** a point on that window */
	const source = ({ z, y }: Strand): V3 => {
		const at = z + (rand() - 0.5) * 0.36;
		return [leftX(at), y + (rand() - 0.5) * (y < 0.1 ? 0.18 : 0.13), at];
	};
	const raised = (way: V3[]) => way.map((p, k): V3 => add(p, [0, lift * [0, 0, 0.3, 0.7, 1][k], 0]));
	/** and the way from there down to the network */
	const pour = (s: V3, { r }: Strand): V3[] => {
		const [r1, r2, r3] = r.map((x) => x + 0.13 * g());
		return slim
			? raised([s, [-0.74 + 0.1 * r1, mix(s[1], 1.25, 0.7) + 0.1 * r2, 2.7 + 0.2 * r3], [-0.42 + 0.12 * r1, 0.98 + 0.16 * r2, 2.1 + 0.22 * r3], [-0.29 + over * 0.6 + 0.1 * r1, 0.6 + 0.13 * r2, 1.55 + 0.22 * r3], [-0.21 + over + 0.06 * r1, 0.3 + 0.1 * r2, 1.6 + 0.14 * r3]])
			: raised([s, add(s, [0.24 + 0.12 * r1, 0, -0.2 - 0.1 * r3]), [-0.78 + 0.15 * r1, mix(s[1], 0.56, 0.62) + 0.10 * r2, 2.05 + 0.26 * (s[2] - 3.4) + 0.26 * r3], [-0.42 + 0.13 * r1, 0.41 + 0.17 * r2, 1.42 + 0.30 * r3], [-0.17 + 0.07 * r1, 0.30 + 0.13 * r2, 1.52 + 0.2 * r3]]);
	};
	/** what the building in the middle gives, once it has learned: it falls from its own windows, straight into the network */
	const second = (): V3[] => {
		const s = paneAt(1 + Math.floor(rand() * 6), Math.floor(rand() * 8)), r1 = g(), r2 = g(), r3 = g(), [x, y, z] = stand.a;
		return raised([add(s, [0.1 * g(), 0.05 * g(), 0]), [s[0] * 0.95, s[1] * 0.94 + 0.05, 6], [mix(x, s[0], 0.6) + 0.05 * r1, mix(y + 0.36, s[1], 0.42) + 0.04 * r2, z + 2.5 + 0.3 * r3], [x + 0.17 * s[0] + 0.05 * r1, y + 0.24 + 0.15 * s[1] + 0.05 * r2, z + 0.95 + 0.2 * r3], [x - 0.03 + 0.05 * s[0] + 0.03 * r1, y + 0.17 + 0.06 * s[1] + 0.035 * r2, z + 0.24 + 0.08 * r3]]);
	};
	/** and through it: the last node is that of a storey */
	const pass = (from: V3, last: number): V3[] => {
		// (what comes in high goes in high)
		const top = Math.min(6, Math.max(0, Math.round((from[1] - lift - 0.32) / 0.09 * 3 + 3 + g() * 2.4)));
		return [node(0, top), node(1, Math.floor(rand() * LAYERS[1])), node(2, Math.floor(rand() * LAYERS[2])), node(3, last)];
	};
	for (let i = 0; i < lanes[0]; i++) {
		// one after the other, every window gets its threads
		const w = i % 56, storey = Math.floor(w / 8), column = w % 8, m = Math.floor(i / 56), strand = strands[Math.floor(rand() * strands.length)], s = source(strand), way = pour(s, strand), net = pass(way[4], storey), end = paneAt(storey, column);
		const c = column - 3.5, k = storey - 3, f = (m + 0.5) / Math.ceil(lanes[0] / 56) - 0.5;
		// (one thread for each window, which opens over its glass)
		const e: V3 = [end[0] + f * 0.17, end[1] + (rand() - 0.5) * 0.09, end[2]], a = rand() * 6.283, thin = 0.006 * Math.sqrt(rand()), dx = thin * Math.cos(a), dy = thin * Math.sin(a);
		const n = net[3];
		const out: V3[] = slim
			? [add(n, [0.1 + c * 0.006 + dx, 0.06 + k * 0.01 + dy, 0.42]), [(half ? 0.74 : 0.34) + c * (half ? 0.085 : 0.06) + dx, 0.36 + k * 0.12 + dy, 4.9 - c * 0.04], [end[0] * 0.92 + 0.04 + dx * 2, end[1] * 0.96 + 0.02 + dy * 2, 6.15]]
			: [add(n, [0.27 + c * 0.02 + dx, 0.045 + k * 0.012 + dy, 0.36 - c * 0.02]), [1.10 + c * 0.11 + dx * 1.5, 0.52 + k * 0.16 + dy * 1.5, 4.6 - c * 0.1], [end[0] * 0.92 + 0.16 + dx * 2, end[1] * 0.97 + 0.03 + dy * 2, 6.15]];
		lay([...way, ...net, ...out, e], [3.2, 0, -0.8], [-0.2, 0, 9], strand.k, rand() * 0.45, storey, i);
	}
	for (let i = 0; i < lanes[1]; i++) {
		const storey = i % 4, bay = Math.floor(i / 4) % RIGHT.z.length, own = i % 5 < 2;
		let way: V3[], much = (half ? 0.5 : 1) * (0.45 + 0.8 * rand() ** 1.6);
		if (own) {
			const strand = strands[Math.floor(rand() * strands.length)];
			way = pour(source(strand), strand);
			much = strand.k;
		}
		else way = second();
		const net = pass(way[4], Math.min(6, storey * 2)), n = net[3], y = RIGHT.y[storey], z = RIGHT.z[bay] + (rand() - 0.5) * 0.4, b = bay - 3;
		const end: V3 = [RIGHT.x, y + (rand() - 0.5) * 0.1, z];
		const out: V3[] = [add(n, [0.3 + b * 0.008, 0.05, 0.36 + b * 0.02]), [1.45 - b * 0.02, 0.4 + (storey - 1.5) * 0.16 + b * 0.02, 4.7 + b * 0.24], [2.35, y * 0.96 + 0.05, z - 0.55]];
		lay([...way, ...net, ...out, end], own ? [3.2, 0, -0.8] : [0, 0, -8], [7, 0, 3], much, rand() * 0.4, storey, 1000 + i);
	}
	// the city: the threads rise from the network between the two buildings, and part over the roofs like the crown of a tree
	const town = townOf(slim);
	for (let i = 0; i < lanes[2]; i++) {
		const no = i % town.length, b = town[no], own = i % 3 > 0, strand = strands[Math.floor(rand() * strands.length)], way = own ? pour(source(strand), strand) : second();
		const roof: V3 = [b.x + b.w / 2 + 0.03 * g(), b.foot + b.high - 0.02, b.z + 0.1], at = roof[0] / roof[2], up = roof[1] / roof[2];
		const net = pass(way[4], no % 7), n = net[3], a = rand() * 6.283, thin = 0.008 * Math.sqrt(rand()), dx = thin * Math.cos(a), dy = thin * Math.sin(a), side = at - (slim ? 0.14 : 0.2);
		const out: V3[] = slim
			? [add(n, [0.1 + side * 0.1 + dx, 0.1 + dy, 0.4]), [(0.13 + side * 0.5) * 5.2 + dx * 2, (0.10 + 0.06 * hash(no, 1.1)) * 5.2 + dy * 2, 5.2], [(at - side * 0.2) * b.z * 0.62 + dx * 3, (up + 0.03 * hash(no, 2.3)) * b.z * 0.62 + dy * 3, b.z * 0.62]]
			: [add(n, [0.26 + side * 0.3 + dx, 0.06 + 0.05 * hash(no, 3.1) + dy, 0.4]), [(0.24 + side * 0.55) * 5.4 + dx * 2, (0.11 + 0.08 * hash(no, 1.1)) * 5.4 + dy * 2, 5.4], [(at - side * 0.24) * b.z * 0.62 + dx * 3, (up - 0.012 + 0.03 * hash(no, 2.3)) * b.z * 0.62 + dy * 3, b.z * 0.62]];
		lay([...way, ...net, ...out, roof], own ? [3.2, 0, -0.8] : [0, 0, -8], [side * b.z * 1.6, -0.36 * b.z, b.z * 2.4], own ? 0.5 + strand.k : half ? 0.5 : 1, litAt(no + 3) - BEAT.all.from - BEAT.all.comes + 0.1 * rand(), no % 7, 2000 + i);
	}
	// and back: from every roof a thread, all of them plaited into one, over the sky and into the windows of the first
	const path = slim ? HOME.slim : HOME.wide;
	for (let i = 0; i < lanes[3]; i++) {
		const no = Math.floor((i * town.length) / lanes[3]), b = town[no], plait = i % 6, a = rand() * 6.283, loose = 0.2 * Math.sqrt(rand());
		const [z1, y1] = HIGH[i % HIGH.length], end: V3 = [leftX(z1), y1 + (rand() - 0.5) * 0.13, z1 + (rand() - 0.5) * 0.36];
		const roof: V3 = [b.x + b.w * (0.2 + 0.6 * rand()), b.foot + b.high, b.z + 0.1];
		const seen = (p: V3): V3 => { const z = p[2] - EYE[2]; return [(p[0] - EYE[0]) / z, (p[1] - EYE[1]) / z, Math.log(z)]; };
		const s0 = seen(roof), s1 = seen(end);
		// (it begins to part over the roof, and comes down as a veil)
		const way: V3[] = [...path.map(([x, y, z], k): V3 => toward([x, y, Math.log(z)], s1, [0.42, 0.14, 0.03][path.length - 1 - k] ?? 0)), s1];
		// (each joins it where it passes over: the river grows from roof to roof)
		const into = Math.min(0.5, clamp(way.findIndex(([x]) => x < s0[0] - 0.02) / (way.length - 1) - 0.12)) + 0.05 * rand();
		const points = KNOTS.map((u): V3 => {
			const v = mix(into, 1, u), [x, y, lz] = toward(s0, along(way, v), smooth(0, 0.34, u)), z = Math.exp(lz), thick = (slim ? 0.8 : 1) * mix(0.009, 0.017, smooth(0.2, 0.8, v)) * (1 - smooth(0.8, 1, v)) * smooth(0, 0.24, u);
			const turn = (plait / 6) * 6.283 + v * 11, dx = Math.cos(turn) * 0.9 + Math.cos(a) * loose, dy = Math.sin(turn) * 0.55 + Math.sin(a) * loose;
			return [EYE[0] + (x + dx * thick) * z, EYE[1] + (y + dy * thick) * z, EYE[2] + z + Math.sin(turn + 1.2) * thick * z];
		});
		const e = points[K - 1], d = points[K - 2], h = (KNOTS[K - 1] - KNOTS[K - 2]) * 1;
		lay(points, add(points[1], points[0], -1).map((x) => x / KNOTS[1]) as V3, add(e, d, -1).map((x) => x / h) as V3, 0.8 + 0.4 * rand(), 0.5 * (litAt(no + 3) - BEAT.town) + 0.2 * rand(), plait, 3000 + i, true);
	}
	let nodes = 0, lines = 0;
	LAYERS.forEach((n, l) => {
		for (let i = 0; i < n; i++) {
			put(ROW.node, nodes++, [...node(l, i), l]);
			if (l < 3) for (let j = 0; j < LAYERS[l + 1]; j++) {
				put(ROW.from, lines, [...node(l, i), l]);
				put(ROW.to, lines++, [...node(l + 1, j), hash(i + l * 9, j)]);
			}
		}
	});
	// the roofs, and which of those before it teach each of them
	const roofs: V3[] = [[leftX(3.6) - 0.2, 1.42, 3.9], [0, 1.96, 7.3], [3.1, 1.32, 7.6], ...town.map((h): V3 => [h.x + h.w / 2, h.foot + h.high, h.z + h.d * 0.3])];
	const upto = [0, 0, 0];
	let threads = 0;
	for (let i = 3; i < roofs.length; i++) {
		// (the nearest on the view: what stands far behind one another would cross half the sky)
		const near = roofs.map((r, j) => ({ j, d: Math.hypot(r[0] / r[2] - roofs[i][0] / roofs[i][2], (r[1] / r[2] - roofs[i][1] / roofs[i][2]) * 1.3) + 0.004 * Math.abs(r[2] - roofs[i][2]) + (j < 1 ? 9 : 0) })).slice(0, i).filter(({ j }) => j > 0).sort((a, b) => a.d - b.d).slice(0, i % 3 === 0 ? 3 : 2);
		for (const { j } of near) {
			if (threads >= W) break;
			put(ROW.roof, threads, [...roofs[j], litAt(i) + 0.3]);
			put(ROW.over, threads++, [...roofs[i], hash(i, j)]);
		}
		upto[i] = threads;
	}
	return { key: `${slim} ${half} ${share} ${lift}`, table, lanes, dots, nodes, lines, threads, upto, town };
}

// ── the city behind it ─────────────────────────────────────────────────────────────────────────────────────────────

export type House = { x: number; z: number; w: number; d: number; foot: number; high: number; bays: number; floors: number; seed: number };
/** when the building of this number (0 the one on the left) has learned enough to light up: each sooner after the last */
export const litAt = (i: number) => (i <= 0 ? 0 : i === 1 ? BEAT.first : i === 2 ? BEAT.second : mix(BEAT.town, BEAT.last - 0.35, Math.pow((i - 3) / (ALL - 4), 0.58)));

/** The houses in the order they learn in: outward from the two that stand on the plaza. */
function townOf(slim: boolean): House[] {
	const rand = rng(5), out: (House & { d0: number })[] = [], rows = [11.5, 15, 19.5, 25], n = ALL - 3;
	for (let i = 0; i < n; i++) {
		const r = i % 4, col = Math.floor(i / 4), z = rows[r] * (0.94 + 0.12 * rand()), cols = Math.ceil(n / 4);
		// where it stands on the view (x ÷ z), wider than the frame so that the city has no end
		const at = mix(slim ? -0.26 : -0.2, slim ? 0.32 : 0.5, (col + 0.5 * (r % 2) + 0.25 + 0.36 * (rand() - 0.5)) / cols);
		const wide = (0.05 + 0.03 * rand()) * z, bays = Math.max(3, Math.round(wide / 0.32));
		// (tall where the sky between the two buildings is open)
		const hill = Math.exp(-(((at - 0.2) / 0.13) ** 2)), top = Math.min(0.292 + 0.014 * rand(), 0.10 + 0.026 * r + 0.075 * hill * (0.45 + 0.55 * rand()) + 0.06 * rand() + (Math.abs(at) < 0.14 ? 0.085 : 0));
		const floors = Math.round((0.35 + top * z - GROUND) / STOREY);
		out.push({ x: at * z - (bays * 0.32) / 2, z, w: bays * 0.32, d: bays * 0.32 * (0.6 + 0.5 * rand()), foot: GROUND, high: floors * STOREY + 0.12, bays, floors, seed: i + 1, d0: Math.abs(at - 0.2) + 0.012 * r + 0.05 * rand() });
	}
	return out.sort((a, b) => a.d0 - b.d0).map(({ d0: _, ...h }) => h);
}

/** numbers written for each house: x, z, width, depth · foot, height, bays, storeys · how far it is lit, how far it stands, its
 *  flash, its seed · dots across the front, up, across the side, which side is seen */
export const HOUSE = 16;

export type TaughtState = {
	/** how far the story has got, and how long the place has been seen (s) */
	clock: number;
	run: number;
	/** stands in a door: the first lesson goes on and on */
	door: boolean;
	/** how many buildings have learned (with the first), as the handle has it or as the clock does */
	n: number;
	/** what the handle asks for (none: the story leads), and how far the story was then · whether the number is the handle's,
	 *  or still on its way back from there */
	asked?: number;
	askedAt: number;
	own: boolean;
	ways: Ways;
	panes: Float32Array;
	/** storeys the light has climbed in the middle and on the right · how brightly the first gives · how far the photograph's own
	 *  lights are out */
	climb: [number, number, number, number];
	houses: Float32Array;
	/** where the eye is */
	cam: V3;
	f: number;
	shift: [number, number];
	focus: number;
	aperture: number;
	w: number;
	h: number;
	/** how clear the network stands, and how much of the river's body is seen */
	net: number;
};

export type Look = { cam: V3; f: number; shift: [number, number]; focus: number; aperture: number };

/** the handle's number goes after the hand with this pace (1/s) */
const PACE = 7;

/** `now`: how far the story has got; `run`: how long the place has been seen. */
export function taughtAt(s: TaughtState | undefined, now: number, run: number, kind: Kind, w: number, h: number, lens: Look, head: boolean, cell: number): TaughtState {
	// (behind a door the first lesson does not end)
	const door = kind === 'door', t = door ? Math.min(now, 4.2) : now, lift = head && !door ? 0.2 : 0;
	const slim = w / 2 / lens.f < 0.36, half = slim && kind === 'wide', share = door ? 0.42 : kind === 'phone' ? 0.6 : half ? 0.7 : 1, key = `${slim} ${half} ${share} ${lift}`;
	s ??= { clock: -1, run, n: 0, askedAt: 0, own: false, door, ways: waysOf(slim, half, share, lift), panes: new Float32Array(64), climb: [0, 0, 0, 0], houses: new Float32Array((ALL - 3) * HOUSE), cam: [0, 0, 0], f: 1, shift: [0, 0], focus: 6, aperture: 0, w, h, net: 0 };
	if (s.ways.key !== key) s.ways = waysOf(slim, half, share, lift);
	const dt = Math.max(0, Math.min(0.1, run - s.run));
	// (who scrolls on, or back, hands the number over to the story again)
	if (t < BEAT.last || run < s.run || Math.abs(t - s.askedAt) > 0.35) s.asked = undefined;
	// (a door much taller than wide steps back, so that the river, the network and the building all stand in it)
	const thin = 1 - smooth(0.13, 0.23, w / 2 / lens.f);
	s.clock = t;
	s.run = run;
	s.door = door;
	s.w = w;
	s.h = h;
	// the eye rises over the plaza, so that the wet ground opens under the river, goes a little to the side all the while, and
	// looks up when the city stands
	const rise = smoother(0.1, 2.9, t), up = smoother(6.4, 9.1, t), sway = Math.sin(run * 0.22);
	s.cam = [lens.cam[0] - 0.12 * thin + 0.13 * smoother(0.3, 5.8, t) - 0.1 * up + 0.025 * sway * rise, lens.cam[1] + 0.34 * rise, lens.cam[2] + 0.1 * smoother(0.6, 4.3, t) - 0.22 * up];
	const low = kind !== 'wide' || half ? 0 : head ? 1 : smooth(1.68, 1.95, w / h);
	const horizon = h / 2 + lens.shift[1], want = kind === 'wide' && !head ? mix(0.585, 0.69 + 0.05 * low, up) * h : kind === 'phone' && !head ? mix(0.485, 0.53, up) * h : horizon + ((kind === 'phone' ? 0.045 : 0.02 * low) * up - 0.07 * thin) * h;
	// (and where the window is low, or a title stands under the city: the sky over it stays open)
	s.f = lens.f * mix(1, 0.78, thin) * (1 - (head ? 0.06 : 0.1) * up * low);
	s.shift = [lens.shift[0], mix(horizon, want, rise) - h / 2];
	const net = smoother(1.5, 3, t);
	s.focus = mix(mix(lens.focus, 3.1, net), 8, smoother(4.6, 6.8, t));
	s.aperture = mix(lens.aperture, kind === 'door' ? 0.004 : 0.0125, smooth(0.1, 1.2, t));
	s.net = smooth(1, 2, t) * (1 - smooth(9.7, 10.4, t)) * mix(1, 0.4, thin);
	// who has learned
	const by = Array.from({ length: ALL }, (_, i) => litAt(i)), clocked = by.filter((x) => x <= t).length;
	const goal = s.asked ?? clocked;
	s.own = s.asked !== undefined || (s.own && Math.abs(s.n - goal) > 0.4);
	s.n = s.own ? s.n + (goal - s.n) * (1 - Math.exp(-dt * PACE)) : clocked;
	const { own, n } = s;
	/** how far the light has climbed in a building (0…1) */
	const lit = (i: number, long: number) => (own ? clamp(n - i) : clamp((t - by[i]) / long));
	// (the first is brighter again as the city's own days come back to it)
	const back = smooth(BEAT.home.from + BEAT.home.comes, BEAT.home.from + BEAT.home.comes + 1.4, t) * (own ? clamp(n / (ALL - 1)) : 1);
	s.climb = [lit(1, 1.75) * 8.4, lit(2, 0.9) * 5.2, 1.15 - 0.3 * smooth(3.9, 4.9, t) + back * (0.32 + 0.1 * Math.sin(run * 1.1)), smooth(BEAT.dark, BEAT.dark + 0.9, t)];
	for (let i = 0; i < 56; i++) {
		const storey = storeyOf(i), r = hash(i, 3.7), was = (i < 48 ? hall.lit[i] : LOW.lit[i - 48]) === '1' ? 1 - smooth(0, 0.18, t - BEAT.dark - 0.65 * hash(i, 9.1)) : 0;
		const on = smooth(0, 0.7, s.climb[0] - storey - 0.75 * r) * (hash(i, 5.3) > 0.9 ? 0.1 : mix(0.82, 1.12, r));
		// (the network stands before the ground floor: that one waits until the lesson is over)
		const wait = (storey || own ? 1 : mix(0.16, 1, smooth(4.3, 5.6, t))) * (own ? 1 : 1 - 0.45 * smooth(4.2, 4.8, t) * (1 - smooth(5.5, 6.5, t)));
		s.panes[i] = Math.max(was, on * wait * (1 + 1.5 * Math.exp(-Math.max(0, s.climb[0] - storey - 0.75 * r - 0.5) * 1.7)));
	}
	s.ways.town.forEach((b, i) => {
		const no = i + 3, on = own ? clamp(n - no) : clamp((t - by[no]) / 0.8), there = own ? 1 : smoother(-1.15, -0.3, t - by[no]);
		const px = s!.f / Math.max(0.1, b.z - s!.cam[2]) / cell, side = b.x + b.w / 2 > s!.cam[0] ? -1 : 1, sx = Math.max(0, side < 0 ? b.x - s!.cam[0] : s!.cam[0] - b.x - b.w) / (b.z + b.d);
		s!.houses.set([b.x, b.z, b.w, b.d, b.foot, b.high, b.bays, b.floors, on, there, on * (1 - on) * 4, b.seed, Math.ceil(b.w * px), Math.ceil(b.high * px), Math.ceil(Math.min(b.d, sx * b.d) * px + 1), side], i * HOUSE);
	});
	return s;
}

/** A point of the place on the view. */
export const seenAt = (s: TaughtState, p: V3): [number, number] => {
	const z = Math.max(0.05, p[2] - s.cam[2]);
	return [s.w / 2 + s.shift[0] + (s.f * (p[0] - s.cam[0])) / z, s.h / 2 + s.shift[1] - (s.f * (p[1] - s.cam[1])) / z];
};
/** where the number of each of the three stands */
export const ROOFS: [V3, V3, V3] = [[-1.24, 1.42, 4.3], [0, 2.0, 7], [2.95, 1.25, 7.4]];
/** on the wall of the first, under the windows that the way back goes into */
export const ENTRY: V3 = [-1.68, 0.98, 4.3];

// ── what draws it ──────────────────────────────────────────────────────────────────────────────────────────────────

const deep = /* glsl */ `
float deepOf(float z) { return 1.0006252 - 0.10003126 / z; }
`;

/** The river: every dot of it from its number and the time. */
export const riverVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uWays;
uniform float uKnots[${K}];
uniform vec4 uRun;        // the lesson: from when to when its dots set out, how long the first take to come through · how much sooner a late lane ends
uniform float uWay;       // how long (s) a dot is on its way
uniform vec2 uLane;       // its first lane, dots in a lane
uniform float uWork;
uniform float uDot;
uniform float uAlpha;
uniform float uMirror;    // 1: in the wet ground
uniform float uBody;      // 1: the glow the river has around it, in large soft dots
${common}
${hushed}

vec3 at(int row, int lane) { return texelFetch(uWays, ivec2(lane, row), 0).xyz; }

void main() {
	int per = int(uLane.y + 0.5), lane = gl_VertexID / per, col = lane + int(uLane.x + 0.5);
	float n = float(gl_VertexID - lane * per), l = float(lane);
	vec4 own = texelFetch(uWays, ivec2(col, ${ROW.lane}), 0);
	float r1 = hash(vec2(n * 0.731 + 1.0, l * 0.317 + 2.3)), r2 = hash(vec2(n * 0.517 + 3.0, l * 0.713 + 7.1)), r3 = hash(vec2(n * 0.913 + 5.0, l * 0.531 + 3.7)), r4 = hash(vec2(n * 0.377 + 7.0, l * 0.911 + 5.9));
	// when it set out, and how far it has come
	// (it runs by itself; how much of the way it has, from the first of the lesson to the last, is the story's)
	float s = mod(uTime - own.y - n / uLane.y * uWay, uWay) / uWay, out0 = uWork - s * uRun.z, there = smoothstep(0.0, 0.18, out0 - uRun.x - own.y) * smoothstep(0.0, 0.18, uRun.y - uRun.w * own.y - out0);
	if (there <= 0.0) { cull(); return; }
	// loose before the network, in order behind it (and all the way back)
	bool home = own.w > 2999.5;
	float loose = home ? 0.0 : smoothstep(0.05, 0.24, s) * (1.0 - smoothstep(0.37, ${KNOTS[5].toFixed(3)}, s)), order = home ? 1.0 : smoothstep(${KNOTS[8].toFixed(3)}, ${(KNOTS[8] + 0.1).toFixed(3)}, s);
	s = clamp(s + loose * (r4 - 0.5) * 0.075, 0.0, 0.9999);
	int k = 0;
	for (int i = 1; i < ${K - 1}; i++) if (s >= uKnots[i]) k = i;
	float h = uKnots[k + 1] - uKnots[k], t = (s - uKnots[k]) / h, t2 = t * t, t3 = t2 * t;
	vec3 p = at(k * 2, col) * (2.0 * t3 - 3.0 * t2 + 1.0) + at(k * 2 + 1, col) * h * (t3 - 2.0 * t2 + t) + at(k * 2 + 2, col) * (3.0 * t2 - 2.0 * t3) + at(k * 2 + 3, col) * h * (t3 - t2);
	// the river is as deep as it is wide, and one slow swell goes through all of it
	vec3 g = vec3(r1 + r2 - 1.0, r2 + r3 - 1.0, r3 + r1 - 1.0);
	// (half of it runs in fine threads, the other half drifts beside them, large and soft)
	bool stray = r2 > 0.5;
	p += g * vec3(0.20, 0.17, 0.28) * loose * (stray ? 0.14 + 0.62 * r4 * r4 * r4 * r4 : 0.035);
	p += vec3(0.03, 0.06, 0.05) * loose * (sin(p.zxy * vec3(4.0, 5.0, 3.0) + vec3(0.0, 2.1, 4.0) - uTime * vec3(0.9, 1.3, 0.7)) + 0.5 * sin(p.yzx * vec3(11.0, 8.0, 9.0) + vec3(1.0, 0.0, 3.0) + uTime * vec3(1.1, -0.8, 1.0)));
	p += (vec3(r1, r2, r3) - 0.5) * mix(0.007, 0.004, order);
	p.y += order * (1.0 - smoothstep(0.86, 0.96, s)) * 0.016 * sin(s * 24.0 - uTime * 1.5 + own.z * 0.5);
	float wet = 1.0;
	if (uMirror > 0.5) {
		float up = p.y - ${GROUND.toFixed(2)};
		if (up < 0.0) { cull(); return; }
		up += 0.30 * r4 * r4;
		float high = uCam.y - ${GROUND.toFixed(2)}, part = high / (high + up);
		vec2 on = vec2(uCam.x + (p.x - uCam.x) * part, uCam.z + (p.z - uCam.z) * part);
		if (on.y > 6.7 || on.x < -1.12) { cull(); return; }
		vec2 slab = on / vec2(0.19, 0.095);
		float row = floor(slab.y);
		slab.x += 0.5 * mod(row, 2.0);
		vec2 in_ = abs(fract(slab) - 0.5);
		wet = exp(-1.5 * up) * mix(0.45, 1.0, smoothstep(0.5, 0.40, in_.y) * smoothstep(0.5, 0.46, in_.x)) * (0.45 + 0.55 * hash(vec2(floor(slab.x), row)));
		p.y = ${GROUND.toFixed(2)} - up;
	}
	vec3 q = p - uCam;
	if (q.z < 0.22) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -90.0 || scr.x > uRes.x + 90.0 || scr.y < -90.0 || scr.y > uRes.y + 90.0) { cull(); return; }
	// the light of its evenings, and of a few cold mornings; the network thinks in white; the last of the way is a lamp again
	float tone = fract(r3 * 3.7 + own.w * 0.37), leaf = hash(vec2(own.w * 0.71, 3.3));
	vec3 amber = tone < 0.42 ? vec3(1.0, 0.60, 0.24) : tone < 0.76 ? vec3(1.0, 0.75, 0.44) : tone < 0.9 ? vec3(1.0, 0.88, 0.70) : vec3(0.46, 0.62, 0.92);
	vec3 white = mix(vec3(0.58, 0.76, 1.0), vec3(1.0, 0.82, 0.58), smoothstep(0.45, 0.9, leaf)), lamp = vec3(1.0, 0.74, 0.40);
	vec3 col_ = mix(amber, white, smoothstep(0.40, 0.60, s));
	col_ = mix(col_, lamp, smoothstep(own.w > 1999.0 ? 0.93 : 0.86, 0.99, s));
	if (home) col_ = mix(mix(lamp, white, smoothstep(0.0, 0.25, s)), vec3(1.0, 0.77, 0.47), smoothstep(0.45, 0.86, s));
	float swell = 0.5 + 0.5 * sin(s * 15.0 - uTime * 1.9 + leaf * 1.4 + p.y * 2.0);
	float al = mix(own.x * (0.42 + 0.3 * r2), mix(1.0, own.x, 0.3) * 0.72, order) * mix(0.6, 1.2, swell * swell);
	// (in the network the lines and nodes carry it; there it is thinner)
	if (home) al *= mix(0.62, 0.95, smoothstep(0.5, 0.75, s)) * mix(1.0, 0.5, smoothstep(0.78, 0.9, s)) * (1.0 - smoothstep(0.9, 1.0, s));
	else al *= mix(1.0, 0.42, smoothstep(0.44, 0.5, s) * (1.0 - smoothstep(0.72, 0.84, s)));
	al *= there * smoothstep(0.0, 0.03, s) * (1.0 - smoothstep(0.985, 1.0, s));
	float core = uDot * mix(mix(0.62, 1.15, r1 * r1), 0.8, order) * clamp(pow(2.7 / q.z, 0.8), mix(0.55, 0.72, order), 2.4);
	if (home) core *= mix(1.0, 0.62, smoothstep(0.75, 0.95, s));
	if (!stray) { core *= mix(1.0, 0.55, loose); al *= mix(1.0, 1.5, loose); }
	if (r1 > 0.988 && loose > 0.2) { core *= 2.0; al *= 1.6; }
	// (a crowd this thick would run together)
	if (uBody < 0.5 && (order > 0.5 ? false : r3 > (stray ? mix(0.62, 0.3, loose) : 0.62))) { cull(); return; }
	float energy, soft, size;
	if (uBody > 0.5) {
		size = uF * (0.10 + 0.07 * r1) / q.z;
		soft = 1.0;
		al *= 0.010 * mix(1.0, 0.4, order);
	} else {
		size = lens(core, q.z, energy, soft);
		al *= thin(energy, r2);
	}
	// (on a narrow view what leaves the network stands close together)
	if (!home && uRes.x < 1.2 * uRes.y) al *= mix(1.0, mix(0.15, 0.45, smoothstep(340.0, 800.0, uRes.x)), smoothstep(0.55, 0.66, s) * (1.0 - smoothstep(0.80, 0.93, s))) * mix(1.0, 0.6, smoothstep(0.47, 0.52, s) * (1.0 - smoothstep(0.64, 0.69, s)));
	if (uMirror > 0.5) al *= 2.4 * wet;
	if (al <= 0.001) { cull(); return; }
	al *= mix(0.3, 1.0, smoothstep(uNav - 6.0, uNav + 60.0, scr.y));
	finish(scr, size, soft, col_ * 1.25, al * uAlpha * quiet(scr), 1.0);
}
`;

/** The three buildings of the plaza stand before the city. */
const veil = /* glsl */ `
bool veiled(vec3 p) {
	vec3 d = p - uCam;
	vec3 a = uCam + d * (6.98 - uCam.z) / d.z;
	if (a.x > -1.27 && a.x < 1.25 && a.y < (a.x > -0.62 && a.x < 0.62 ? 1.90 : 1.775)) return true;
	vec3 b = uCam + d * (6.42 - uCam.z) / d.z;
	if (b.x > 2.86 && b.y < 1.29) return true;
	if (d.x > 0.0) {
		float k = (2.85 - uCam.x) / d.x;
		vec3 c = uCam + d * k;
		if (k < 1.0 && c.z > 6.4 && c.z < 11.2 && c.y < 1.29) return true;
	} else {
		float k = (-1.17 - uCam.x) / d.x;
		vec3 c = uCam + d * k;
		if (k < 1.0 && c.z < 5.15 && c.y < 1.46) return true;
	}
	return false;
}
`;
/** The network, its lines and nodes, and the threads from roof to roof. */
export const netVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uWays;
uniform vec4 uRun[3];
uniform float uKind;      // 0 a line · 1 a node · 2 a thread from roof to roof · 3 a roof
uniform vec2 uGrid;       // dots in each · how much of it there is
uniform float uWork;
uniform float uDot;
uniform float uAlpha;
uniform float uMirror;
${common}
${hushed}
${veil}

float knot(float layer) { return layer < 0.5 ? ${KNOTS[5].toFixed(3)} : layer < 1.5 ? ${KNOTS[6].toFixed(3)} : layer < 2.5 ? ${KNOTS[7].toFixed(3)} : ${KNOTS[8].toFixed(3)}; }
// how much of the river goes through a layer (between two of them: with a fraction)
float full(vec4 run, float at) {
	float a = run.x + run.z * at, b = run.y + run.z * at;
	return smoothstep(a - 0.05, a + 0.5, uWork) * (1.0 - smoothstep(b - 0.5, b + 0.1, uWork));
}
float live(float layer) {
	float a = floor(layer), at = mix(knot(a), knot(min(3.0, a + 1.0)), fract(layer));
	return max(max(full(uRun[0], at), 0.8 * full(uRun[1], at)), full(uRun[2], at));
}

void main() {
	float id = float(gl_VertexID), i = floor(id / uGrid.x), n = mod(id, uGrid.x), v = (n + 0.5) / uGrid.x;
	float r1 = hash(vec2(id * 0.731, 1.3)), r2 = hash(vec2(id * 0.517, 7.1)), r3 = hash(vec2(id * 0.913, 3.7));
	vec3 p, col, cool = vec3(0.52, 0.72, 1.0), white = vec3(0.92, 0.96, 1.0);
	float al, size = uDot, front = 0.0;
	if (uKind < 0.5) {
		vec4 a = texelFetch(uWays, ivec2(int(i), ${ROW.from}), 0), b = texelFetch(uWays, ivec2(int(i), ${ROW.to}), 0);
		p = mix(a.xyz, b.xyz, v);
		float on = live(a.w + v), pulse = 0.5 + 0.5 * sin(v * 5.0 + a.w * 5.0 - uTime * 4.2 + b.w * 6.28);
		col = mix(cool, white, on * pulse);
		al = 0.2 + on * (0.16 + 0.55 * pulse * pulse * pulse);
		size *= 0.5;
	} else if (uKind < 1.5) {
		vec4 a = texelFetch(uWays, ivec2(int(i), ${ROW.node}), 0);
		float on = live(a.w), z = r1 * 2.0 - 1.0, ph = r2 * 6.2832, rad = 0.0135 * pow(r3, 0.4) * (1.0 + 0.35 * on), beat = 0.72 + 0.28 * sin(uTime * 2.6 + i * 2.1);
		p = a.xyz + vec3(sqrt(1.0 - z * z) * vec2(cos(ph), sin(ph)), z).xzy * rad;
		col = mix(cool, vec3(1.0, 0.97, 0.90), on);
		al = 0.36 + 0.95 * on * beat;
		size *= 0.72;
	} else {
		vec4 a = texelFetch(uWays, ivec2(int(i), ${ROW.roof}), 0), b = texelFetch(uWays, ivec2(int(i), ${ROW.over}), 0);
		float go = (uWork - a.w) / 0.5;
		if (go <= 0.0 || v > go) { cull(); return; }
		p = mix(a.xyz, b.xyz, v);
		// (as high as it is long on the view: from the front to the back it does not leap)
		float own = b.w;
		p.y += (0.10 + 0.10 * own) * length(b.xy / b.z - a.xy / a.z) * p.z * 4.0 * v * (1.0 - v);
		// the lesson runs over it once; then what each of them learns goes on running, over and back
		float head = exp(-max(0.0, go - v) * 5.0) * step(v, go), later = fract(uTime * 0.21 + own * 3.0) * 1.7 - 0.2, tail = later - (fract(own * 7.0) > 0.5 ? v : 1.0 - v);
		float again = tail > 0.0 ? exp(-tail * 5.5) : 0.0;
		col = mix(vec3(0.80, 0.88, 1.0), vec3(1.0, 0.80, 0.50), max(head * (1.0 - smoothstep(1.0, 3.0, go)), again));
		al = smoothstep(0.0, 0.6, go) * mix(0.34, 0.2, smoothstep(2.0, 5.0, go)) + 1.3 * smoothstep(0.1, 0.7, go) * head * (1.0 - smoothstep(1.0, 2.6, go)) + 1.5 * again * smoothstep(1.4, 2.4, go);
		size *= 0.6;
		if (uKind > 2.5) {
			// where it arrives
			if (go < 0.95) { cull(); return; }
			float ph = r2 * 6.2832, rad = 0.0026 * b.z * sqrt(r3) * (1.0 + 0.8 * exp(-(go - 1.0) * 1.2));
			p = b.xyz + vec3(cos(ph) * rad, sin(ph) * rad, 0.0);
			col = vec3(1.0, 0.93, 0.80);
			al = 0.4 + 1.4 * exp(-(go - 1.0) * 1.2);
			size = uDot * 0.7;
		}
	}
	vec3 q = p - uCam;
	if (q.z < 0.2 || (uKind > 1.5 && veiled(p))) { cull(); return; }
	if (uMirror > 0.5) {
		q.y = 2.0 * ${GROUND.toFixed(2)} - p.y - 0.14 * r3 * r3 - uCam.y;
		al *= 0.42;
	}
	vec2 scr = toScreen(q);
	float energy, soft;
	size = lens(size * clamp(2.9 / q.z, 0.8, 1.7), q.z, energy, soft);
	al *= thin(energy, r1) * uGrid.y * mix(0.3, 1.0, smoothstep(uNav - 6.0, uNav + 60.0, scr.y));
	finish(scr, size, soft, col, al * uAlpha * quiet(scr), 1.0);
}
`;

const house = /* glsl */ `
layout(location = 0) in vec4 iAt;      // x of its left edge, z of its front, width, depth
layout(location = 1) in vec4 iBox;     // y of its foot, height, bays, storeys
layout(location = 2) in vec4 iOn;      // how far it is lit, how far it stands, its flash, its seed
layout(location = 3) in vec4 iGrid;    // dots across the front, up, across the side, which side is seen (-1 the left one)
`;
const rooms = (want: string) => Array.from({ length: face.cols * face.rows }, (_, i) => i).filter((i) => face.lit[i] === want);
const LIT = rooms('1'), DARK = rooms('0');

/** The houses of the city, their walls and windows read from the photographed facade. */
export const townVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
${house}
uniform sampler2D uFace;
uniform float uDot;
uniform float uAlpha;
${common}
${hushed}
${deep}
${veil}
const int LIT[${LIT.length}] = int[${LIT.length}](${LIT.join(', ')});
const int DARK[${DARK.length}] = int[${DARK.length}](${DARK.join(', ')});

void main() {
	float id = float(gl_VertexID), wide = iGrid.x * iGrid.y, all = wide + iGrid.z * iGrid.y;
	if (iOn.y <= 0.002 || id >= all) { cull(); return; }
	bool side = id >= wide;
	float across = side ? iGrid.z : iGrid.x, own = side ? id - wide : id, seed = iOn.w;
	float r1 = hash(vec2(id * 0.37 + 1.0, seed * 0.13 + 3.1)), r2 = hash(vec2(id * 0.71 + 2.0, seed * 0.17 + 7.7)), r3 = hash(vec2(id * 0.53 + 3.0, seed * 0.11 + 11.3)), r4 = hash(vec2(id * 0.29 + 5.0, seed * 0.19 + 17.9));
	vec2 p = (vec2(mod(own, across), floor(own / across)) + 0.5 + (vec2(r3, r4) - 0.5) * 0.9) / vec2(across, iGrid.y);
	// it stands up as its lesson comes
	if (p.y > iOn.y) { cull(); return; }
	vec3 w = side ? vec3(iGrid.w < 0.0 ? iAt.x : iAt.x + iAt.z, iBox.x + p.y * iBox.y, iAt.y + p.x * iAt.w) : vec3(iAt.x + p.x * iAt.z, iBox.x + p.y * iBox.y, iAt.y);
	vec3 q = w - uCam;
	if (q.z < 0.3 || veiled(w)) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -20.0 || scr.x > uRes.x + 20.0 || scr.y < -20.0 || scr.y > uRes.y + 20.0) { cull(); return; }
	float bays = side ? max(2.0, floor(iBox.z * iAt.w / iAt.z + 0.5)) : iBox.z;
	vec2 in_ = vec2(p.x * bays, p.y * iBox.y / ${STOREY.toFixed(2)});
	float bay = floor(in_.x), storey = floor(in_.y), key = bay * 7.3 + storey * 3.1 + seed * 11.0 + (side ? 57.0 : 0.0);
	float r5 = hash(vec2(key, 1.7)), r6 = hash(vec2(key, 5.1)), r7 = hash(vec2(key, 9.3));
	bool roof = storey >= iBox.w;
	// the light climbs it storey by storey; some rooms stay dark
	float on = roof || r5 > 0.74 ? 0.0 : smoothstep(0.0, 1.0, iOn.x * (iBox.w * 1.15 + 2.0) - storey - 1.5 * r6);
	int room = on > 0.02 ? LIT[int(r7 * ${LIT.length}.0) % ${LIT.length}] : DARK[int(r7 * ${DARK.length}.0) % ${DARK.length}];
	vec2 cell = vec2(float(room % ${face.cols}), float(room / ${face.cols})), at = vec2(${face.x0}, ${face.y0}) + (cell + vec2(fract(in_.x), 1.0 - fract(in_.y)) - 0.5) * vec2(${face.dx}, ${face.dy});
	vec3 shot = roof ? vec3(0.055) : textureLod(uFace, at, 0.0).rgb;
	float lum = dot(shot, vec3(0.2126, 0.7152, 0.0722));
	bool glass = lum > 0.27;
	vec3 col;
	float al = 1.0;
	if (glass) {
		vec3 warm = mix(vec3(lum), shot, 0.7) * mix(vec3(1.04, 0.88, 0.66), vec3(0.96, 0.97, 0.98), r6 * r6) * mix(0.5, 1.2, r7) * mix(0.5, 1.0, smoothstep(11.0, 16.0, iAt.y));
		// (what it learns next comes in slowly, house after house: none of them is ever done)
		float breath = 0.5 + 0.5 * sin(uTime * 1.3 - iAt.x * 0.55 + seed * 0.9);
		col = warm * on * (0.86 + 1.1 * iOn.z + 0.5 * breath * breath * breath);
	} else {
		if (r1 > mix(0.42, 1.0, smoothstep(0.02, 0.13, lum))) { cull(); return; }
		col = (shot + 0.012) * mix(vec3(0.55, 0.78, 1.15), vec3(1.05, 0.92, 0.80), min(1.0, iOn.x * 1.4)) * mix(0.78, 1.17, iOn.x);
	}
	col *= side ? 0.5 : 1.0;
	// (far off the night lies between)
	al *= mix(1.0, 0.62, smoothstep(11.0, 26.0, iAt.y)) * (0.35 + 0.65 * smoothstep(0.0, 0.6, w.y - ${GROUND.toFixed(2)}));
	al *= mix(0.3, 1.0, smoothstep(uNav - 6.0, uNav + 60.0, scr.y));
	finish(scr, uDot * (0.74 + 0.46 * smoothstep(0.18, 0.85, lum)), 0.0, pow(col, vec3(0.8)) * 1.5, al * uAlpha * quiet(scr), 1.0);
	gl_Position.z = deepOf(q.z * 0.996);
}
`;
/** What each of them hides of those behind it. */
export const townWallVert = /* glsl */ `#version 300 es
precision highp float;
${house}
uniform vec3 uCam;
uniform float uF;
uniform vec2 uRes;
uniform vec2 uShift;
uniform float uSide;
out float vA;
void main() {
	vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
	float y = iBox.x + c.y * iBox.y * iOn.y;
	vec3 p = uSide > 0.5 ? vec3(iGrid.w < 0.0 ? iAt.x : iAt.x + iAt.z, y, iAt.y + c.x * iAt.w) : vec3(iAt.x + c.x * iAt.z, y, iAt.y);
	vec3 q = p - uCam;
	vA = iOn.y;
	gl_Position = vec4(2.0 * (uShift.x * q.z + uF * q.x) / uRes.x, -2.0 * (uShift.y * q.z - uF * q.y) / uRes.y, 1.0006252 * q.z - 0.10003126, q.z);
}
`;
export const townWallFrag = /* glsl */ `#version 300 es
precision highp float;
in float vA;
uniform vec4 uInk;
out vec4 o;
void main() {
	if (vA < 0.02) discard;
	o = uInk;
}
`;
