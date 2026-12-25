// A new building, taught by a whole city: the second place. One building stands dark: it has not lived a day. Those about it
// have run for a year. The light of their days pours out of their windows, first from one alone, then from one house after
// another, and runs in streams of dots into a neural network that stands large between them and the new one. What it keeps of
// them runs on as light into the windows of the new building, and there it draws what it expects of the next day: three hours to
// a column, and as many storeys lit as it will need power. The more of them teach it, the closer that comes to what the day then
// brings, which runs across its front as a line of dots, and the fewer days of its own it needs.
//
// On a view that is wider than high all of it goes across, from the city on the left to the new building on the right. On one
// that is higher than wide the new building stands in the middle, with the city on either side of it: the light goes up there,
// through the network over its roof, and down into it.
//
// Everything stands in the place's camera space (x right, y up, z away; cloud.ts). Where it stands is set on the view (`Lay`)
// and carried from there into the depth. What is seen is a function of two times: how far the story has got, which the
// scroll tells, and the seconds that go by, in which the dots run on along as much of their way as the story has opened.
import { face } from './building.js';
import type { Win } from './cloud.js';
import { clamp, mix, smooth, smoother } from './ease.js';
import type { Kind } from './places.js';
import { common, LEAN } from './shaders.js';
import { hushed, type Hush } from './water.js';
import { hall } from './windows.js';

/** What the pictures say: how many days a new building has to watch itself before it can tell its next day as well as one that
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
/** What it expects of one day when it has lived through a single one itself and so many have taught it: the power of every three
 *  hours, in storeys of its front. Of all the days of the same runs this is the one whose forecasts are off by as much as on the
 *  middle one of them, however many teach. */
export const EXPECTS: [teachers: number, storeys: number[]][] = [
	[0, [5.7, 6.2, 7.5, 8.4, 8.2, 7.8, 6.5, 5.8]],
	[1, [2.3, 3, 5.3, 7.1, 6.6, 7.5, 4.5, 2.4]],
	[2, [1.5, 1.9, 4.7, 5.7, 4.8, 5.9, 3.1, 1.3]],
	[3, [1.5, 1.6, 5.3, 5.2, 4.9, 5, 2.9, 1.6]],
	[5, [1.4, 2, 5.5, 6.9, 6.1, 6.9, 3.5, 1.9]],
	[8, [1.2, 1.1, 2.5, 5.5, 5.4, 6.2, 3.4, 1.2]],
	[12, [1.1, 1.2, 3.5, 6.2, 5.2, 6, 2.8, 1.3]],
	[20, [1.1, 0.8, 3.1, 6.1, 5.6, 6.3, 2.9, 1.1]],
	[30, [0.9, 0.9, 3.4, 6.5, 5.7, 6.5, 3.2, 1]],
	[45, [1.1, 1.1, 3.8, 6.5, 5.8, 6.6, 3.1, 1.1]]
];
/** and what the day then came to */
export const CAME = [0.94, 0.97, 4.26, 6.7, 5.31, 6.37, 3, 1.03];
/** all the buildings of the city, with the new one */
export const ALL = 46;
/** those that teach it */
export const MOST = ALL - 1;

export function daysAfter(teachers: number): number {
	const i = TEACH.findLastIndex(([n]) => n <= teachers), [n0, d0] = TEACH[Math.max(0, i)], next = TEACH[i + 1];
	if (!next || n0 === teachers) return d0;
	const [n1, d1] = next;
	return Math.max(1, Math.round(Math.exp(mix(Math.log(d0), Math.log(d1), (teachers - n0) / (n1 - n0)))));
}

/** what it expects of the hours of a column when so many teach (between those that were tried, too) */
const expects = (teachers: number, column: number) => {
	const i = Math.max(0, EXPECTS.findLastIndex(([n]) => n <= teachers)), [n0, was] = EXPECTS[i], next = EXPECTS[i + 1];
	return next ? mix(was[column], next[1][column], Math.log((1 + teachers) / (1 + n0)) / Math.log((1 + next[0]) / (1 + n0))) : was[column];
};

/** When things happen (s of the story). */
export const BEAT = {
	dark: 0.05,
	/** the days of the first teacher set out, reach the network, come through it, and reach the windows */
	one: 0.2,
	come: 1.2,
	think: 0.75,
	give: 0.55,
	/** what the day came to runs across the windows */
	came: [3.3, 4] as const,
	/** the building by the plaza goes into the streams, and leaves the view to the city behind it */
	shed: [3.85, 4.95] as const,
	/** the second teacher joins, and the last */
	more: 4.25,
	last: 8.1,
	/** how long after it has joined a teacher has made its difference */
	after: 0.45,
	told: 9
};
/** when the teacher of this number (1 the building by the plaza) joins: each sooner after the last */
export const joinsAt = (i: number) => (i <= 1 ? BEAT.one : mix(BEAT.more, BEAT.last, Math.pow((i - 2) / (MOST - 2), 0.6)));
/** and when it counts */
export const countsAt = (i: number) => (i <= 1 ? BEAT.one + BEAT.come + BEAT.think + BEAT.give : joinsAt(i) + BEAT.after);

// ── the plaza ──────────────────────────────────────────────────────────────────────────────────────────────────────

type V3 = [number, number, number];
/** where the ground lies, how high a storey is, how wide a bay */
const GROUND = -0.18, STOREY = 0.26, BAY = 0.32;
/** how far over the photographer the eye rises */
const RISE = 0.34;
/** the building in the middle of the photograph, which is the new one: its left end, its width, how far off it stands, its roof */
const HALL = { x: -1.31, w: 2.56, z: 7, top: 1.775 };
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
/** the windows of the new building from the upper left, and those of its ground floor */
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
const PANES = 56, STOREYS = 7;
/** storey of a window (0 the ground floor) and its column */
const storeyOf = (i: number) => (i < 48 ? 6 - Math.floor(i / 8) : 0);
const paneOf = (storey: number, column: number) => (storey ? (6 - storey) * 8 : 48) + column;
/** the middle of a window, where the photograph has it (but for the way it leans there) */
const paneAt = (storey: number, column: number): V3 => {
	const y = -((storey ? hall.y0 + (6 - storey) * hall.dy : LOW.v) - 0.685) * 0.6 * HALL.z;
	return [(hall.x0 + column * hall.dx - 0.5) * (16 / 9) * 0.6 * HALL.z + LEAN * (y - GROUND), y, HALL.z];
};

/** 1 the building on the left and the ground before it, 2 the new one, 3 what else there is on the right */
export const zoneOf = (u: number, v: number) => {
	if (v > 0.735) return u < 0.31 ? 1 : u < 0.69 ? 0 : 3;
	if (u < 0.291) return 1;
	if (u > 0.324 && u < 0.668 && v > 0.2) return 2;
	return u >= 0.668 ? 3 : 0;
};

// ── where everything stands ────────────────────────────────────────────────────────────────────────────────────────

/** a layer of the network: its first node and its last on the view (px), how far off it stands, and how many it has */
type Layer = { a: [number, number]; b: [number, number]; z: number; n: number };
/** a stretch of the city: x of its two ends (px of the view), and how high it stands over the horizon at either */
type Span = { from: number; to: number; high: [number, number] };
export type Lay = {
	key: string;
	w: number;
	h: number;
	f: number;
	/** y of the horizon (px of the view), and x of the middle */
	level: number;
	mid: number;
	/** the light goes up on either side of the new building, through the network, and down into it (a view that is higher than
	 *  wide); or across the view, from the city on the left to the new building on the right */
	down: boolean;
	/** how far the new building is moved from where it was photographed: to the side, and off */
	move: [number, number];
	layers: Layer[];
	/** the city, and how far off its rows are, with how many houses in each */
	city: { spans: Span[]; rows: [z: number, n: number][] };
	/** share of the lanes, and px of the view for one of the design */
	share: number;
	scale: number;
};

const LAYERS = [9, 7, 4, 6];

export function layOf(w: number, h: number, f: number, mid: number, kind: Kind, head: boolean): Lay {
	const key = `${w} ${h} ${f.toFixed(1)} ${mid.toFixed(1)} ${kind} ${head}`, down = kind !== 'wide' || w < 0.95 * h;
	const move = (x: number, z: number): [number, number] => [((x - mid) / f) * z - HALL.x, z - HALL.z];
	if (down) {
		// (between what is written over it, which is nothing on a page of its own, and what is written under it)
		const top = kind === 'door' ? 0.05 * h : kind === 'phone' ? (head ? 0.14 * h : Math.max(200, 0.235 * h)) : 0.13 * h, foot = kind === 'door' ? 0.9 * h : kind === 'phone' ? 0.617 * h : 0.66 * h, all = foot - top;
		const wide = Math.min(0.6 * w, 0.7 * all), z = (HALL.w * f) / wide, roof = foot - ((HALL.top - GROUND) * f) / z, level = foot - ((RISE - GROUND) * f) / z;
		const first = top + 0.085 * all, last = roof - 0.09 * all;
		const layer = (i: number, half: number, bow: number, z: number): Layer => {
			const y = mix(first, last, [0, 0.27, 0.5, 0.74, 1][i]) + bow * all;
			return { a: [mid - half, y], b: [mid + half, y], z, n: LAYERS[i] ?? hall.cols };
		};
		return {
			key, w, h, f, level, mid, down,
			move: move(mid - wide / 2, z),
			layers: [layer(0, 0.42 * w, 0, 1.9), layer(1, 0.32 * w, 0, 2.2), layer(2, 0.15 * w, 0, 2.55), layer(3, 0.25 * w, 0, 2.95), layer(4, 0.4 * wide, 0, 3.4)],
			city: {
				spans: [{ from: -0.03 * w, to: mid - wide / 2 - 0.02 * w, high: [0.36 * all, 0.2 * all] }, { from: 1.03 * w, to: mid + wide / 2 + 0.02 * w, high: [0.4 * all, 0.2 * all] }],
				rows: [[1.12, 4], [1.45, 6], [1.9, 8], [2.5, 11], [3.3, 15]].map(([far, n]) => [far * z, n])
			},
			share: kind === 'door' ? 0.42 : kind === 'phone' ? 0.6 : 0.8,
			scale: kind === 'door' ? 0.42 : Math.min(1, Math.max(0.6, all / 620))
		};
	}
	// (its foot stays clear of the number under it, with room for the hours between them: on a low view it stands a little higher)
	const half = w < 1.25 * h, wide = (half ? 0.362 : 0.318) * w, right = (half ? 0.94 : 0.944) * w, type = (least: number, x: number, y: number, most: number) => Math.min(most, Math.max(least, Math.min(x * w, y * h)));
	const under = Math.min(0.09 * h, Math.max(36, 0.16 * h - 60)) + 1.45 * (type(15, 0.0112, 0.0185, 20) + 2 * type(17, 0.013, 0.021, 23)) + 1.02 * type(40, 0.05, 0.082, 104);
	const level = Math.min((head ? 0.6 : 0.585) * h, h - under - 34 - ((RISE - GROUND) * wide) / HALL.w);
	const layer = (i: number, x: number, top: number, low: number, z: number): Layer => ({ a: [x * w, top * h], b: [x * w, low * h], z, n: LAYERS[i] ?? STOREYS });
	return {
		key, w, h, f, level, mid, down,
		move: move(right - wide, (HALL.w * f) / wide),
		layers: [layer(0, 0.345, 0.19, 0.65, 1.9), layer(1, 0.394, 0.228, 0.6, 2.2), layer(2, 0.443, 0.312, 0.52, 2.55), layer(3, 0.492, 0.258, 0.585, 2.95), layer(4, 0.541, 0.282, 0.668, 3.4)],
		city: { spans: [{ from: -0.03 * w, to: 0.242 * w, high: [0.33 * h, 0.13 * h] }], rows: [[16, 4], [21, 6], [28, 8], [37, 11], [48, 15]] },
		share: half ? 0.75 : 1,
		scale: Math.min(w / 1440, h / 900)
	};
}
/** a point of the view (px), so far off */
const from = (l: Lay, x: number, y: number, z: number): V3 => [((x - l.mid) / l.f) * z, RISE - ((y - l.level) / l.f) * z, z];

const nodeAt = (l: Lay, layer: number, i: number): V3 => {
	const { a, b, z, n } = l.layers[layer], q = n > 1 ? i / (n - 1) : 0.5, off = Math.abs(q - 0.5) * 2;
	// (each layer bows a little, so that it is seen to stand in the depth)
	return from(l, mix(a[0], b[0], q) - (l.down ? 0 : off * off * 0.006 * l.w), mix(a[1], b[1], q) + (l.down ? off * off * 0.016 * l.h : 0), z * (1 - 0.05 * off * off));
};

// ── the ways ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** when a dot passes each of the points its way is laid through (share of its time): into the network, and out of it */
export const KNOTS = { into: [0, 0.12, 0.34, 0.6, 0.86, 1], out: [0, 0.14, 0.42, 0.74, 0.93, 1] };
const K = 6;
/** the rows of the table: a point and a direction for each knot, as they are on the view (over the length of the lens, from its
 *  middle and the horizon), and how far off (as a logarithm); then what there is to know of the lane; the nodes of the
 *  network; its lines: from, to, and which nodes they join */
export const ROW = { lane: K * 2, node: K * 2 + 1, from: K * 2 + 2, to: K * 2 + 3, line: K * 2 + 4 };
export const ROWS = K * 2 + 5;

export type House = { x: number; z: number; w: number; d: number; foot: number; high: number; bays: number; floors: number; seed: number };
export type Ways = {
	key: string;
	table: Float32Array;
	/** lanes from the first teacher, from the city, and to the windows; dots in each */
	lanes: [number, number, number];
	dots: [number, number, number];
	nodes: number;
	lines: number;
	town: House[];
	/** where the building by the plaza runs to as it comes apart */
	mouth: V3;
};

const rng = (seed: number) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (a: number, b: number) => Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1;

/** lanes to each window */
const EACH = 4;
/** what share of its dots a way has, that is this long (1: as long as they come) */
const share = (long: number, least: number) => Math.max(least, clamp(long));

export function waysOf(l: Lay): Ways {
	const town = townOf(l), k = l.share;
	const own_ = town[MOST - 1], windows = own_ ? firstOf(own_) : FROM.map(([z, y, lit]): [V3, number] => [[leftX(z), y, z], lit]), others = town.slice(0, MOST - 1);
	// (the first of the city to join are few, and each of them gives the more)
	const givers = others.flatMap((_, no) => new Array<number>(Math.max(2, Math.round((no < 9 ? 13 : no < 20 ? 6 : 3) * k))).fill(no));
	const lanes: Ways['lanes'] = [windows.length * Math.max(3, Math.round(6 * k)), givers.length, PANES * Math.max(2, Math.round(EACH * k))];
	const dots: Ways['dots'] = [150, 120, 120].map((n) => Math.round(n * Math.sqrt(k))) as Ways['dots'];
	const W = lanes[0] + lanes[1] + lanes[2], table = new Float32Array(W * ROWS * 4), rand = rng(17);
	const put = (row: number, i: number, v: number[]) => table.set(v, (row * W + i) * 4);
	let lane = 0;
	/** a way: four points that draw it on the view (px, and how far off), over how wide a patch its dots set out, or land, what
	 *  share of them it has (a short one would be crowded), and how far along it is clear of the city */
	const lay = (four: [V3, V3, V3, V3], knots: number[], patch: [number, number], many: number, own: [tone: number, late: number, seed: number, kind: number], free = 0) => {
		const [a, b, c, d] = four.map(([x, y, z]): V3 => [(x - l.mid) / l.f, (l.level - y) / l.f, Math.log(z)]);
		knots.forEach((u, i) => {
			const v = 1 - u, on = (k: 0 | 1 | 2) => v * v * v * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c[k] + u * u * u * d[k];
			const run = (k: 0 | 1 | 2) => 3 * (v * v * (b[k] - a[k]) + 2 * v * u * (c[k] - b[k]) + u * u * (d[k] - c[k]));
			put(i * 2, lane, [on(0), on(1), on(2), i === 0 ? patch[0] / l.f : i === 1 ? patch[1] / l.f : i === 2 ? many : i === 3 ? free : 0]);
			put(i * 2 + 1, lane, [run(0), run(1), run(2), 0]);
		});
		put(ROW.lane, lane, own);
		lane++;
	};
	const { layers, down } = l, many = layers[0].n;
	/** when a way (its two middle points this far along it) has come so far across */
	const passes = (far: number, b: number, c: number) => {
		let u = 0;
		while (u < 1 && 3 * (1 - u) * (1 - u) * u * b + 3 * (1 - u) * u * u * c + u * u * u < far) u += 0.02;
		return u;
	};
	const seen = (p: V3): [number, number] => [l.mid + (p[0] / p[2]) * l.f, l.level - ((p[1] - RISE) / p[2]) * l.f];
	/** what comes from higher on the view (or, over the new building, from farther to the left) goes into the network higher:
	 *  the strands lie side by side, and do not cross */
	const nodesFor = (from: V3[]) => {
		const rank = from.map((p, i) => ({ i, y: seen(p)[down ? 0 : 1] })).sort((a, b) => a.y - b.y);
		return rank.reduce((all, { i }, r) => ((all[i] = Math.round(((r + 0.5) / rank.length) * many - 0.5)), all), new Array<number>(from.length).fill(0));
	};
	/** a strand: out of the windows, up into the air, toward the eye, and level into its node */
	const strand = (p: V3, patch: [number, number], node: number, lift: number, near: number, own: [tone: number, late: number, seed: number, kind: number]) => {
		const n = nodeAt(l, 0, node), [sx, sy] = seen(p), [nx, ny] = seen(n), far = nx - sx, z = p[2];
		if (down) {
			// (up beside the new building, over the network, and into it from above)
			const over = 0.04 * l.h + 0.34 * lift, out = Math.sign(sx - l.mid) || 1, aside = Math.abs(far) > 0.14 * l.w ? 0.4 * far : -out * 0.11 * l.w;
			lay([[sx, sy, z], [sx + 0.03 * l.w * out, mix(sy, ny, 0.9), z ** 0.55 * n[2] ** 0.45], [nx - aside, ny - over, n[2] * 0.86], [nx, ny, n[2]]], KNOTS.into, patch, share((sy - ny + 0.5 * Math.abs(far)) / (0.36 * l.h), 0.3), own, 0.16);
			return;
		}
		const edge = (l.city.spans[0].to - sx) / far;
		lay([[sx, sy, z], [sx + 0.16 * far, sy - lift, z ** (1 - near) * n[2] ** near], [nx - 0.46 * far, ny - 0.12 * lift, n[2] * 0.84], [nx, ny, n[2]]], KNOTS.into, patch, share(far / (0.31 * l.w), 0.26), own, passes(edge, 0.16, 0.54));
	};
	// the first teacher: out of each of its lit windows
	const to = nodesFor(windows.map(([p]) => p));
	for (let i = 0; i < lanes[0]; i++) {
		const w = i % windows.length, [p, lit] = windows[w], z = p[2];
		strand(p, [own_ ? (0.1 * l.f) / z : (0.13 * l.f * 1.23) / (z * z), (0.07 * l.f) / z], to[w], 0.07 * l.h * (0.4 + 0.9 * hash(w, 3.1)), 0.3, [lit, 0.05 * hash(w, 8.8) + rand() * 0.2, w, 0]);
	}
	// the city: every house gives a strand, out of all the windows of its upper storeys
	const homes = others.map((b, no): V3 => [b.x + b.w * (0.4 + 0.2 * hash(no, 2.7)), b.foot + b.high * 0.7, b.z]), into = nodesFor(homes);
	for (let i = 0; i < lanes[1]; i++) {
		const no = givers[i], b = others[no];
		strand(homes[no], [(0.36 * b.w * l.f) / b.z, (0.22 * b.high * l.f) / b.z], into[no], l.h * (0.1 + 0.16 * hash(no, 4.4)), 0.12 + 0.4 * hash(no, 7.9), [0.85 + 0.3 * rand(), joinsAt(no + 2) - BEAT.more + 0.1 * rand(), 100 + no, 1]);
	}
	// out of the network: the last of its layers has a node for each storey (or each bay), and from it the light goes to every
	// window there: to the farther ones it runs along between them
	const last = l.f / (HALL.z + l.move[1]), size: [number, number] = [0.44 * hall.ww * (16 / 9) * 0.6 * HALL.z * last, 0.42 * hall.wh * 0.6 * HALL.z * last];
	for (let i = 0; i < lanes[2]; i++) {
		const w = i % PANES, storey = Math.floor(w / 8), column = w % 8, n = nodeAt(l, 4, down ? column : STOREYS - 1 - storey), q = paneAt(storey, column), e: V3 = [q[0] + l.move[0], q[1], q[2] + l.move[1]];
		const [ex, ey] = seen(e), [nx, ny] = seen(n), own: [number, number, number, number] = [1, 0.05 * (down ? STOREYS - storey : column) + 0.1 * rand(), 3000 + i, 2 + paneOf(storey, column)];
		if (down) {
			const far = ey - ny, side = ((column < 4 ? -0.5 : 0.5) * hall.dx * (16 / 9) * 0.6 * HALL.z * last * Math.min(1, 0.3 + STOREYS - 1 - storey)) / 0.75;
			lay([[nx, ny, n[2]], [mix(nx, ex, 0.6) + side, ny + 0.32 * far, n[2] * 1.04], [ex + side, ey - 0.26 * far, e[2] * 0.66], [ex, ey, e[2]]], KNOTS.out, size, share(far / (0.24 * l.h), 0.4), own);
			continue;
		}
		const far = ex - nx, rise = (0.5 * hall.dy * 0.6 * HALL.z * last * Math.min(1, 0.4 + column)) / 0.75;
		lay([[nx, ny, n[2]], [nx + 0.3 * far, mix(ny, ey, 0.5) - rise, n[2] * 1.04], [ex - 0.24 * far, ey - rise, e[2] * 0.66], [ex, ey, e[2]]], KNOTS.out, size, share(far / (0.3 * l.w), 0.4), own);
	}
	// the network
	let nodes = 0, lines = 0;
	const first: number[] = [];
	layers.forEach(({ n }, layer) => {
		first.push(nodes);
		for (let i = 0; i < n; i++) put(ROW.node, nodes++, [...nodeAt(l, layer, i), layer]);
	});
	for (let layer = 0; layer < 4; layer++)
		for (let i = 0; i < layers[layer].n; i++)
			for (let j = 0; j < layers[layer + 1].n; j++) {
				put(ROW.from, lines, [...nodeAt(l, layer, i), layer]);
				put(ROW.to, lines, [...nodeAt(l, layer + 1, j), hash(i + layer * 9, j)]);
				put(ROW.line, lines++, [first[layer] + i, first[layer + 1] + j, hash(i * 1.7 + layer * 5.3, j * 2.3 + 4.1), 0]);
			}
	return { key: l.key, table, lanes, dots, nodes, lines, town, mouth: from(l, layers[0].a[0] - 0.05 * l.w, 0.42 * l.h, 2.2) };
}

/** The houses that teach after the first, in the order they join; and last the first itself, where the building by the plaza is
 *  not on the view. */
function townOf(l: Lay): House[] {
	const rand = rng(11), out: (House & { d0: number })[] = [], { spans, rows } = l.city;
	const build = (x: number, z: number, bays: number, floors: number, d0: number) => out.push({ x: ((x - l.mid) / l.f) * z - (bays * BAY) / 2, z, w: bays * BAY, d: bays * BAY * (0.6 + 0.5 * rand()), foot: GROUND, high: floors * STOREY + 0.12, bays, floors, seed: out.length + 1, d0 });
	rows.forEach(([z0, all], r) => {
		for (let c = 0; c < all; c++) {
			const { from: x0, to: x1, high } = spans[c % spans.length], n = Math.ceil((all - (c % spans.length)) / spans.length), u = (Math.floor(c / spans.length) + 0.5 + 0.24 * (rand() - 0.5)) / n, across = Math.abs(x1 - x0);
			const z = z0 * (0.95 + 0.1 * rand()), slim = rand(), wide = (across / n) * (0.44 + 0.4 * slim) * (1 + 0.14 * r) * (z / l.f);
			// (each row looks over the one before it, and the slim ones stand higher than the wide)
			const top = mix(high[0], high[1], u ** 0.8) * (0.26 + 0.185 * r) * (1.3 - 0.6 * slim) * (0.66 + 0.6 * rand());
			build(mix(x0, x1, 0.95 * u), z, Math.max(2, Math.round(wide / BAY)), Math.max(3, Math.round((RISE + (top / l.f) * z - GROUND) / STOREY)), r * 0.28 + rand() * 1.2);
		}
	});
	// (the near ones first, and one after another into another part of the network)
	const many = l.layers[0].n, side = (b: House) => (l.down ? b.x + b.w / 2 : -(b.foot + 0.7 * b.high - RISE)) / b.z;
	const parts = Array.from({ length: many }, (): typeof out => []);
	[...out].sort((a, b) => side(a) - side(b)).forEach((b, rank) => parts[Math.floor((rank * many) / out.length)].push(b));
	for (const part of parts) part.sort((a, b) => a.d0 - b.d0);
	const town: House[] = [];
	for (let i = 0; town.length < out.length; i++) {
		const next = parts[(i * 4 + 3) % many].shift();
		if (next) town.push((({ d0: _, ...h }) => h)(next));
	}
	if (l.down) {
		const { from: x0, to: x1 } = spans[0], z = 0.98 * (HALL.z + l.move[1]);
		out.length = 0;
		build(mix(x0, x1, 0.56), z, Math.max(2, Math.round(((x1 - x0) * 0.8 * z) / l.f / BAY)), 6, 0);
		const { d0: _, ...first } = out[0];
		town.push({ ...first, seed: MOST });
	}
	return town;
}
/** the windows of a house that gives before all the others */
const firstOf = (b: House): [V3, number][] =>
	Array.from({ length: b.bays * b.floors }, (_, i): [V3, number] => [[b.x + ((i % b.bays) + 0.5) * BAY, b.foot + (Math.floor(i / b.bays) + 0.5) * STOREY, b.z], 0.7 + 0.3 * hash(i, 1.9)]);

/** (houses this far off are drawn finer than what stands near: their windows are small) */
const FINE = 0.7;
/** numbers written for each house: x, z, width, depth · foot, height, bays, storeys · how far it is lit, how far it stands, its
 *  flash, its seed · dots across the front, up, across the side, which side is seen */
export const HOUSE = 16;

export type LessonState = {
	/** how far the story has got, and how long the place has been seen (s) */
	clock: number;
	run: number;
	/** how many teach, as the handle has it or as the story does; how many have joined it so far */
	n: number;
	joined: number;
	/** what the handle asks for (none: the story leads), and how far the story was then · whether the number is the handle's,
	 *  or still on its way back from there */
	asked?: number;
	askedAt: number;
	own: boolean;
	lay: Lay;
	ways: Ways;
	/** how brightly each window of the new building burns: as high in each column as it expects to need power (storeys) */
	panes: Float32Array;
	high: number[];
	houses: Float32Array;
	/** how far the eye has risen over the plaza */
	risen: number;
	/** how far the building by the plaza has gone into the streams, how quiet the wet ground is */
	shed: number;
	dark: number;
	/** how much of the network there is: it comes up as the eye does */
	mind: number;
	/** how far the days have come through the network (0 its first layer … 4 its last … 5 the windows), and how much it knows */
	front: number;
	know: number;
	/** where the eye is */
	cam: V3;
	f: number;
	shift: [number, number];
	focus: number;
	aperture: number;
	/** what the city is quieter behind */
	before: Hush[];
	/** how much finer than the rest its houses are drawn */
	fine: number;
};
export type Look = { cam: V3; f: number; shift: [number, number]; focus: number; aperture: number };

/** the handle's number goes after the hand with this pace (1/s) */
const PACE = 7;
/** How much the network knows when so many teach: each further teacher brings a little less than the one before, but there is
 *  something left for the last of them to bring. */
const knows = (teachers: number) => clamp(Math.log(1 + teachers) / Math.log(ALL)) ** 1.1;

/** `now`: how far the story has got; `run`: how long the place has been seen. */
export function lessonAt(s: LessonState | undefined, now: number, run: number, kind: Kind, w: number, h: number, lens: Look, head: boolean, cell: number): LessonState {
	const t = now, l = layOf(w, h, lens.f, w / 2 + lens.shift[0], kind, head);
	s ??= { clock: -1, run, n: 0, joined: 0, askedAt: 0, own: false, lay: l, ways: waysOf(l), panes: new Float32Array(64), high: new Array<number>(hall.cols).fill(0), houses: new Float32Array(MOST * HOUSE), risen: 0, shed: 0, dark: 0, mind: 0, front: 0, know: 0, cam: [0, 0, 0], f: 1, shift: [0, 0], focus: 6, aperture: 0, before: [], fine: kind === 'door' ? 1 : FINE };
	if (s.lay.key !== l.key) {
		s.lay = l;
		s.ways = waysOf(l);
	}
	const dt = Math.max(0, Math.min(0.1, run - s.run));
	// (who scrolls on, or back, hands the number over to the story again)
	if (t < BEAT.told || run < s.run || Math.abs(t - s.askedAt) > 0.35) s.asked = undefined;
	s.clock = t;
	s.run = run;
	// the eye rises over the plaza, so that the wet ground opens, and goes a little to and fro
	const rise = smoother(0, 2, t), sway = Math.sin(run * 0.21), near = smoother(0.2, 3, t);
	s.cam = [lens.cam[0] + 0.05 * sway * near, RISE * rise + 0.012 * Math.sin(run * 0.17 + 1) * near, 0];
	s.risen = rise;
	s.f = lens.f;
	s.shift = [lens.shift[0] + ((0.05 * sway * near) / 5) * lens.f, mix(h / 2 + lens.shift[1], l.level, rise) - h / 2];
	s.focus = mix(lens.focus, 2.4, near);
	s.aperture = mix(lens.aperture, kind === 'door' ? 0.002 : 0.0045, near);
	// who teaches
	let clocked = 0, joined = 0;
	for (let i = 1; i <= MOST; i++) {
		if (countsAt(i) <= t) clocked = i;
		if (joinsAt(i) <= t) joined = i;
	}
	const goal = s.asked ?? clocked;
	s.own = s.asked !== undefined || (s.own && Math.abs(s.n - goal) > 0.4);
	s.n = s.own ? s.n + (goal - s.n) * (1 - Math.exp(-dt * PACE)) : clocked;
	s.joined = s.own ? s.n : joined;
	const { own } = s;
	s.dark = smooth(BEAT.dark, BEAT.dark + 0.6, t);
	s.shed = smooth(BEAT.shed[0], BEAT.shed[1], t);
	s.mind = smooth(l.down ? 0.8 : 0.3, 1.5, t);
	s.front = Math.max(0, ((t - BEAT.one - BEAT.come) / BEAT.think) * 4);
	if (s.front > 4) s.front = 4 + clamp((t - BEAT.one - BEAT.come - BEAT.think) / BEAT.give);
	// the new building: its windows draw the day it expects, the later hours a little after the earlier ones, and draw it anew with
	// every teacher
	const since = t - countsAt(Math.max(1, clocked)), step = own || clocked <= 1 ? 1 : smooth(0, 0.28, since), first = own ? 1 : clocked ? since / 0.4 : 0;
	s.know = own ? knows(s.n) : clocked > 1 ? mix(knows(clocked - 1), knows(clocked), step) : knows(clocked) * smooth(0, 1, first);
	for (let i = 0; i < hall.cols; i++) s.high[i] = own ? expects(s.n, i) : clocked > 1 ? mix(expects(clocked - 1, i), expects(clocked, i), step) : expects(1, i) * smooth(0, 1, first - 0.07 * i);
	for (let i = 0; i < PANES; i++) s.panes[i] = clamp(1.5 * (s.high[i % hall.cols] - storeyOf(i)) - 0.15) * mix(0.86, 1.14, hash(i, 5.1));
	s.ways.town.forEach((b, i) => {
		// (the building by the plaza has gone into the streams by the time the handle can be turned: the first who teaches is the first of these)
		const no = i < MOST - 1 ? i + 2 : 1, on = no === 1 ? (own ? clamp(s!.n) : 1) : own ? clamp(s!.n - i) : smooth(-0.35, 0.35, t - joinsAt(no)), there = no === 1 ? smooth(0, 0.5, t) : smooth(BEAT.shed[0] + 0.15, BEAT.shed[1] - 0.2, t - 0.1 * Math.log(b.z / 10));
		const px = s!.f / Math.max(0.1, b.z - s!.cam[2]) / (cell * s!.fine), side = b.x + b.w / 2 > s!.cam[0] ? -1 : 1, sx = Math.max(0, side < 0 ? b.x - s!.cam[0] : s!.cam[0] - b.x - b.w) / (b.z + b.d);
		s!.houses.set([b.x, b.z, b.w, b.d, b.foot, b.high, b.bays, b.floors, on, there, on * (1 - on) * 4, b.seed, Math.ceil(b.w * px), Math.ceil(b.high * px), Math.ceil(Math.min(b.d, sx * b.d) * px + 1), side], i * HOUSE);
	});
	const { a, b } = l.layers[0], [bx, by] = l.layers[4].b;
	s.before = [{ at: [(a[0] + (l.down ? b[0] : bx)) / 2, (a[1] + (l.down ? by : b[1])) / 2, Math.abs((l.down ? b[0] : bx) - a[0]) / 2, Math.abs((l.down ? by : b[1]) - a[1]) / 2], a: 0.62, soft: 0.05 * w }];
	return s;
}

/** A point of the place on the view. */
export const seenAt = (s: LessonState, p: V3): [number, number] => {
	const z = Math.max(0.05, p[2] - s.cam[2]);
	return [s.lay.w / 2 + s.shift[0] + (s.f * (p[0] - s.cam[0])) / z, s.lay.h / 2 + s.shift[1] - (s.f * (p[1] - s.cam[1])) / z];
};
/** A point of the new building's front, by its windows: so many columns from its left end, so many storeys up. */
export const faceAt = (s: LessonState, across: number, up: number): V3 => {
	const low = Math.max(0, Math.min(STOREYS - 2, Math.floor(up - 0.5))), y = mix(paneAt(low, 0)[1], paneAt(low + 1, 0)[1], up - 0.5 - low), [x] = paneAt(0, 0);
	return [x + (paneAt(0, 1)[0] - x) * (across - 0.5) + LEAN * (y - paneAt(0, 0)[1]) + s.lay.move[0], y, HALL.z + s.lay.move[1]];
};
/** the middle of the new building's front */
export const frontOf = (s: LessonState): V3 => [HALL.x + HALL.w / 2 + s.lay.move[0], 0.5 * HALL.top, HALL.z + s.lay.move[1]];
/** where it stands on the ground */
export const footOf = (s: LessonState): V3 => [HALL.x + HALL.w / 2 + s.lay.move[0], GROUND, HALL.z + s.lay.move[1]];
/** over the middle of its roof */
export const roofOf = (s: LessonState): V3 => [HALL.x + HALL.w / 2 + s.lay.move[0], HALL.top + 0.27, HALL.z + s.lay.move[1]];

// ── what draws it ──────────────────────────────────────────────────────────────────────────────────────────────────

const deep = /* glsl */ `
float deepOf(float z) { return 1.0006252 - 0.10003126 / z; }
`;
/** where the wet ground mirrors a point, and how much of it (its slabs, and their joints) */
const wetted = /* glsl */ `
float wetted(inout vec3 p, float r, float down) {
	float up = p.y - ${GROUND.toFixed(2)};
	if (up < 0.0) return 0.0;
	up += down * r * r;
	float high = uCam.y - ${GROUND.toFixed(2)}, part = high / (high + up);
	vec2 on = vec2(uCam.x + (p.x - uCam.x) * part, uCam.z + (p.z - uCam.z) * part), slab = on / vec2(0.19, 0.095);
	float row = floor(slab.y);
	slab.x += 0.5 * mod(row, 2.0);
	vec2 in_ = abs(fract(slab) - 0.5);
	p.y = ${GROUND.toFixed(2)} - up;
	return exp(-1.5 * up) * mix(0.45, 1.0, smoothstep(0.5, 0.40, in_.y) * smoothstep(0.5, 0.46, in_.x)) * (0.45 + 0.55 * hash(vec2(floor(slab.x), row)));
}
`;

/** The streams into the network, and those out of it: every dot from its number and the time. */
export const flowVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uWays;
uniform float uKnots[${K}];
uniform vec4 uRun;        // from when on its dots set out, till when, how long (of the story) the first of them take to the end · 1: these go to the windows
uniform float uWay;       // how long (s) a dot is on its way
uniform vec2 uLane;       // its first lane, dots in a lane
uniform float uWork;
uniform float uOnly;      // of the city, only those that join before this
uniform float uDot;
uniform float uAlpha;
uniform float uMirror;    // 1: in the wet ground
uniform vec4 uPanes[16];  // how brightly each window of the new building burns
uniform float uScale;     // px of the view for one of the design
uniform vec2 uFace;       // the upper left corner of the new building's front on the view
${common}
${hushed}
${wetted}

vec3 at(int row, int lane) { return texelFetch(uWays, ivec2(lane, row), 0).xyz; }

void main() {
	int per = int(uLane.y + 0.5), lane = gl_VertexID / per, col = lane + int(uLane.x + 0.5);
	float n = float(gl_VertexID - lane * per), l = float(col);
	vec4 own = texelFetch(uWays, ivec2(col, ${ROW.lane}), 0);
	bool out_ = uRun.w > 0.5;
	float r1 = hash(vec2(n * 0.731 + 1.0, l * 0.317 + 2.3)), r2 = hash(vec2(n * 0.517 + 3.0, l * 0.713 + 7.1)), r3 = hash(vec2(n * 0.913 + 5.0, l * 0.531 + 3.7)), r4 = hash(vec2(n * 0.377 + 7.0, l * 0.911 + 5.9));
	// (it runs by itself; how much of the way it has, from the first of it to the last, is the story's)
	float s = fract(uTime / uWay - own.y * 0.37 - n / uLane.y), set = uWork - s * uRun.z - uRun.x - own.y;
	float there = smoothstep(0.0, 0.16, set) * smoothstep(0.0, 0.3, uRun.y - own.y * 0.6 - uWork + s * 0.8);
	if (own.w > 0.5 && own.w < 1.5) there *= smoothstep(0.0, 0.12, uOnly - own.y);
	float pane = 1.0;
	if (out_) {
		int w = int(own.w - 1.5);
		pane = smoothstep(0.0, 0.5, uPanes[w >> 2][w & 3]);
	}
	if (there * pane <= 0.0) { cull(); return; }
	int k = 0;
	for (int i = 1; i < ${K - 1}; i++) if (s >= uKnots[i]) k = i;
	float h = uKnots[k + 1] - uKnots[k], t = (s - uKnots[k]) / h, t2 = t * t, t3 = t2 * t;
	vec3 v = at(k * 2, col) * (2.0 * t3 - 3.0 * t2 + 1.0) + at(k * 2 + 1, col) * h * (t3 - 2.0 * t2 + t) + at(k * 2 + 2, col) * (3.0 * t2 - 2.0 * t3) + at(k * 2 + 3, col) * h * (t3 - t2);
	// three kinds of it: dust that gives it its body, grains, and a few that are large and loose
	float kind = r3 < 0.62 ? 0.0 : r3 < 0.93 ? 1.0 : 2.0;
	vec3 g = vec3(r1 + r2 + fract(r3 * 17.3) - 1.5, r4 + fract(r1 * 23.7) + fract(r2 * 13.1) - 1.5, fract(r4 * 19.9) + fract(r3 * 7.9) - 1.0);
	// it sets out from all over the windows, drifts wide, and draws together; and from the network it spreads until it settles
	vec2 patch_ = vec2(texelFetch(uWays, ivec2(col, 0), 0).w, texelFetch(uWays, ivec2(col, 2), 0).w);
	if (fract(r4 * 41.3 + r1 * 3.1) > texelFetch(uWays, ivec2(col, 4), 0).w) { cull(); return; }
	// (what comes from the city is a thread over its houses, and swells as it leaves them)
	float free = own.w > 0.5 && !out_ ? texelFetch(uWays, ivec2(col, 6), 0).w : 0.0, clear = own.w > 0.5 && !out_ ? smoothstep(free - 0.18, free + 0.12, s) : 1.0;
	float open = out_ ? smoothstep(0.0, 0.3, s) * (1.0 - smoothstep(0.7, 1.0, s)) : smoothstep(0.0, 0.22, s) * pow(1.0 - s, 1.15) * 1.25 * mix(0.3, 1.0, clear);
	float wide = (out_ ? (kind < 0.5 ? 10.0 : kind < 1.5 ? 13.0 : 26.0) : (kind < 0.5 ? 40.0 : kind < 1.5 ? 50.0 : 96.0)) * uScale;
	v.xy += (vec2(r1, r2) * 2.0 - 1.0) * patch_ * (out_ ? smoothstep(0.62, 1.0, s) : 1.0 - smoothstep(0.0, 0.3, s));
	v.xy += g.xy * (wide * open + (out_ ? 4.0 : 7.0) * uScale) / uF;
	v.z += g.z * open * 0.22;
	// (one slow swell goes through all of it)
	v.xy += vec2(3.0, 9.0) * uScale * open * sin(v.yx * vec2(9.0, 7.0) + vec2(0.0, 2.1) - uTime * vec2(0.5, 0.7) + s * 5.0) / uF;
	float z = exp(v.z);
	vec3 p = vec3(v.x * z, ${RISE.toFixed(2)} + v.y * z, z);
	float wet = 1.0;
	if (uMirror > 0.5) {
		wet = wetted(p, r4, 0.3);
		if (wet <= 0.0) { cull(); return; }
	}
	vec3 q = p - uCam;
	if (q.z < 0.3) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -60.0 || scr.x > uRes.x + 60.0 || scr.y < -60.0 || scr.y > uRes.y + 60.0) { cull(); return; }
	// the dust is the night's blue, the grains the light of their windows; what the network gives is white, and a lamp where it lands
	float leaf = hash(vec2(own.z * 0.71, 3.3)), tone = 0.6 * fract(r3 * 7.7) + 0.4 * hash(vec2(own.z * 1.31, 9.1));
	vec3 amber = tone < 0.45 ? vec3(1.0, 0.64, 0.28) : tone < 0.72 ? vec3(1.0, 0.79, 0.48) : vec3(1.0, 0.92, 0.78);
	vec3 blue = mix(vec3(0.34, 0.52, 0.98), vec3(0.58, 0.74, 1.0), r2), lamp = vec3(1.0, 0.80, 0.52), white = vec3(0.80, 0.89, 1.0), hue;
	float al, core = uDot;
	if (out_) {
		float pulse = 0.5 + 0.5 * sin(6.2832 * (s * 1.5 - uTime * 0.45) + leaf * 0.8);
		hue = mix(kind < 0.5 ? mix(blue, white, 0.5) : white, lamp, smoothstep(0.55, 0.95, s));
		al = (0.30 + 0.70 * pulse * pulse) * smoothstep(0.0, 0.06, s) * (1.0 - smoothstep(0.985, 1.0, s)) * pane;
		// (over its front it goes by quietly, until it lands: there the windows are to be read)
		vec2 in_ = smoothstep(uFace - 24.0, uFace + 30.0, scr);
		al *= 1.0 - 0.6 * in_.x * in_.y * (1.0 - smoothstep(0.84, 0.97, s));
		core *= kind < 0.5 ? 0.52 : kind < 1.5 ? mix(0.72, 1.0, r1) : mix(1.1, 1.5, r1);
	} else {
		float swell = 0.5 + 0.5 * sin(s * 13.0 - uTime * 1.7 + leaf * 1.8);
		hue = mix(kind < 0.5 && tone > 0.30 ? blue : amber, white, 0.8 * smoothstep(0.84, 1.0, s));
		al = own.x * (kind < 0.5 ? 0.82 : 0.95) * mix(0.62, 1.12, swell * swell) * (own.w > 0.5 ? smoothstep(0.0, 0.10, s) * mix(0.2, 1.0, clear) : smoothstep(0.0, 0.05, s)) * mix(1.0, 0.42, smoothstep(0.72, 1.0, s));
		core *= kind < 0.5 ? 0.55 : kind < 1.5 ? mix(0.80, 1.15, r1) : mix(1.4, 2.0, r1);
	}
	core *= clamp(pow(2.4 / q.z, 0.4), 0.62, 1.7);
	float energy, soft, size = lens(core, q.z, energy, soft);
	al *= there * thin(energy, r2);
	if (uMirror > 0.5) al *= 1.6 * wet;
	al *= mix(0.3, 1.0, smoothstep(uNav - 6.0, uNav + 60.0, scr.y));
	finish(scr, size, soft, hue * 1.25, al * uAlpha * quiet(scr), 1.0);
}
`;

/** how long (s) one of its thoughts takes to begin after another, and how far (in beats) each layer is behind the one before */
const THINK = 2.3;
/** how large a node is (on the view, over the length of the lens and the root of how far off it is) */
const RAD = 0.0098;
/** The network: its lines and its nodes. What comes in goes through it layer by layer, each time through other nodes. */
export const webVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uWays;
uniform float uKind;      // 0 a line · 1 a node
uniform float uScale;     // px of the view for one of the design
uniform vec2 uGrid;       // dots in each · how much of it there is
uniform vec2 uMind;       // how far the days have come through it, and how much it knows
uniform float uDot;
uniform float uAlpha;
uniform float uMirror;
${common}
${hushed}
${wetted}

// a thought at a layer: how bright its front is here now, and which one it is
vec2 thought(float layer) {
	float b = uTime / ${THINK.toFixed(2)} - layer * 0.15, one = floor(b), p = (b - one) * ${THINK.toFixed(2)};
	return vec2(smoothstep(0.0, 0.07, p) * exp(-p * 2.3), one);
}
// how much a node has to say in it
float says(float node, float one) {
	float a = hash(vec2(node * 1.93 + 3.1, mod(one, 61.0) * 2.17 + 1.7));
	return smoothstep(0.30, 0.95, a);
}

void main() {
	float id = float(gl_VertexID), i = floor(id / uGrid.x), n = mod(id, uGrid.x);
	float r1 = hash(vec2(id * 0.731, 1.3)), r2 = hash(vec2(id * 0.517, 7.1)), r3 = hash(vec2(id * 0.913, 3.7));
	vec3 p, col, cool = vec3(0.42, 0.62, 1.0), white = vec3(0.90, 0.95, 1.0), warm = vec3(1.0, 0.86, 0.62);
	float al, size = uDot;
	if (uKind < 0.5) {
		vec4 a = texelFetch(uWays, ivec2(int(i), ${ROW.from}), 0), b = texelFetch(uWays, ivec2(int(i), ${ROW.to}), 0), c = texelFetch(uWays, ivec2(int(i), ${ROW.line}), 0);
		// (it goes from the rim of the one to the rim of the other)
		vec2 pa = a.xy / a.z, pb = b.xy / b.z, to = pb - pa;
		float long_ = length(to), v = mix(${RAD} / sqrt(a.z) * a.z / b.z / long_, 1.0 - ${RAD} / sqrt(b.z) * b.z / a.z / long_, (n + 0.5) / uGrid.x), layer = a.w + v, on = smoothstep(0.0, 0.35, uMind.x - layer);
		p = mix(a.xyz, b.xyz, v);
		// (at first every line carries a little; what it learns is which of them to use)
		float much = mix(0.30 + 0.25 * b.w, 1.5 * c.z * c.z * c.z * c.z + 0.12 * b.w, uMind.y);
		vec2 now = thought(layer);
		float lit = now.x * says(c.x, now.y) * much * on;
		// (one that carries something is a strand of light)
		p.xy += vec2(-to.y, to.x) / long_ * (r1 + r2 - 1.0) * (0.5 + 3.4 * min(1.0, 1.6 * lit) + 1.1 * min(1.0, much) * on) * sqrt(max(0.0, 4.0 * v * (1.0 - v))) * uScale / uF * p.z;
		col = mix(cool, mix(white, warm, 1.0 - smoothstep(0.0, 1.6, layer)), min(1.0, 2.5 * lit + 0.3 * on * much));
		al = 0.10 + 0.34 * much * mix(0.35, 1.0, on) + 1.5 * lit;
		size *= mix(0.42, 0.62, min(1.0, 2.0 * lit + 0.6 * much * on));
	} else {
		vec4 a = texelFetch(uWays, ivec2(int(i), ${ROW.node}), 0);
		float on = smoothstep(0.0, 0.3, uMind.x - a.w + 0.15), rim = step(uGrid.x * 0.74, n), many = uGrid.x * 0.74;
		vec2 now = thought(a.w);
		float lit = now.x * (0.25 + 0.75 * says(i, now.y)) * on;
		float ph = rim > 0.5 ? 6.2832 * (n - many) / (uGrid.x - many) : n * 2.39996, rad = rim > 0.5 ? 1.0 : 0.74 * sqrt((n + 0.5) / many);
		p = a.xyz + vec3(cos(ph), sin(ph), 0.0) * rad * ${RAD} * sqrt(a.z) * (1.0 + 0.16 * lit);
		col = mix(cool, mix(white, warm, 1.0 - smoothstep(0.0, 1.6, a.w)), max(0.35 * on, min(1.0, 1.6 * lit)));
		al = rim > 0.5 ? 0.45 + 0.5 * on + 0.6 * lit : 0.10 + 0.26 * on + 1.5 * lit;
		size *= rim > 0.5 ? 0.56 : 0.66;
	}
	float wet = 1.0;
	if (uMirror > 0.5) {
		wet = wetted(p, r3, 0.12);
		if (wet <= 0.0) { cull(); return; }
	}
	vec3 q = p - uCam;
	if (q.z < 0.2) { cull(); return; }
	vec2 scr = toScreen(q);
	float energy, soft;
	size = lens(size * clamp(2.6 / q.z, 0.8, 1.35), q.z, energy, soft);
	al *= thin(energy, r1) * uGrid.y * mix(0.3, 1.0, smoothstep(uNav - 6.0, uNav + 60.0, scr.y)) * (uMirror > 0.5 ? 0.8 * wet : 1.0);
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
/** the ground mirrors one in so many of its dots */
export const THIN = 1.7 / FINE ** 2;

/** The houses of the city, their walls and windows read from the photographed facade. */
export const houseVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
${house}
uniform sampler2D uFace;
uniform float uDot;
uniform float uAlpha;
uniform float uFar;       // how far off the last of them stand
uniform float uMirror;    // 1: the foot of its front, in the wet ground
${common}
${hushed}
${deep}
${wetted}
const int LIT[${LIT.length}] = int[${LIT.length}](${LIT.join(', ')});
const int DARK[${DARK.length}] = int[${DARK.length}](${DARK.join(', ')});

void main() {
	float id = float(gl_VertexID) * (uMirror > 0.5 ? ${THIN.toFixed(2)} : 1.0), wide = iGrid.x * iGrid.y, all = wide + iGrid.z * iGrid.y;
	if (iOn.y <= 0.002 || id >= all) { cull(); return; }
	bool side = id >= wide;
	float across = side ? iGrid.z : iGrid.x, own = side ? id - wide : id, seed = iOn.w;
	float r1 = hash(vec2(id * 0.37 + 1.0, seed * 0.13 + 3.1)), r3 = hash(vec2(id * 0.53 + 3.0, seed * 0.11 + 11.3)), r4 = hash(vec2(id * 0.29 + 5.0, seed * 0.19 + 17.9));
	vec2 p = (vec2(mod(own, across), floor(own / across)) + 0.5 + (vec2(r3, r4) - 0.5) * 0.9) / vec2(across, iGrid.y);
	// (it is there dot by dot, as what stood before it goes)
	if (iOn.y < 0.999 && fract(r3 * 13.7 + 0.21) > iOn.y) { cull(); return; }
	vec3 w = side ? vec3(iGrid.w < 0.0 ? iAt.x : iAt.x + iAt.z, iBox.x + p.y * iBox.y, iAt.y + p.x * iAt.w) : vec3(iAt.x + p.x * iAt.z, iBox.x + p.y * iBox.y, iAt.y);
	float up = w.y, wet = 1.0;
	if (uMirror > 0.5) {
		wet = wetted(w, r4, 0.5);
		if (wet < 0.02) { cull(); return; }
	}
	vec3 q = w - uCam;
	vec2 scr = toScreen(q);
	if (scr.x < -20.0 || scr.x > uRes.x + 20.0 || scr.y < -20.0 || scr.y > uRes.y + 20.0) { cull(); return; }
	float bays = side ? max(2.0, floor(iBox.z * iAt.w / iAt.z + 0.5)) : iBox.z;
	vec2 in_ = vec2(p.x * bays, p.y * iBox.y / ${STOREY.toFixed(2)});
	float bay = floor(in_.x), storey = floor(in_.y), key = bay * 7.3 + storey * 3.1 + seed * 11.0 + (side ? 57.0 : 0.0);
	float r5 = hash(vec2(key, 1.7)), r6 = hash(vec2(key, 5.1)), r7 = hash(vec2(key, 9.3));
	bool roof = storey >= iBox.w;
	// (some rooms stay dark)
	float on = roof || r5 > 0.72 ? 0.0 : smoothstep(0.0, 1.0, iOn.x * (iBox.w * 1.15 + 2.0) - storey - 1.5 * r6);
	int room = on > 0.02 ? LIT[int(r7 * ${LIT.length}.0) % ${LIT.length}] : DARK[int(r7 * ${DARK.length}.0) % ${DARK.length}];
	vec2 cell = vec2(float(room % ${face.cols}), float(room / ${face.cols})), at = vec2(${face.x0}, ${face.y0}) + (cell + vec2(fract(in_.x), 1.0 - fract(in_.y)) - 0.5) * vec2(${face.dx}, ${face.dy});
	vec3 shot = roof ? vec3(0.055) : textureLod(uFace, at, 0.0).rgb;
	float lum = dot(shot, vec3(0.2126, 0.7152, 0.0722)), far = iAt.y / uFar;
	vec3 col;
	float al = 1.0;
	if (lum > 0.27) {
		vec3 lamp = mix(vec3(lum), shot, 0.7) * mix(vec3(1.06, 0.84, 0.58), vec3(1.0, 0.94, 0.86), r6 * r6) * mix(0.55, 1.15, r7);
		// (as it gives, its light goes up and down)
		float breath = 0.5 + 0.5 * sin(uTime * 1.1 - iAt.x * 0.4 + seed * 1.7);
		col = lamp * on * (1.05 + 1.2 * iOn.z + 0.32 * breath * breath);
	} else {
		if (r1 > mix(0.42, 1.0, smoothstep(0.02, 0.13, lum))) { cull(); return; }
		col = (shot + 0.012) * mix(vec3(0.55, 0.78, 1.15), vec3(1.05, 0.90, 0.76), min(1.0, iOn.x * 1.4)) * mix(0.7, 1.05, iOn.x);
	}
	// (each has a light of its own, and an edge that the sky draws)
	col *= mix(vec3(1.0, 0.86, 0.70), vec3(1.0, 1.04, 1.12), hash(vec2(seed, 4.7))) * mix(0.75, 1.15, hash(vec2(seed, 8.3)));
	float edge = max(step(1.0 - 1.4 / iGrid.y, p.y), side ? 0.0 : max(step(p.x, 1.2 / across), step(1.0 - 1.2 / across, p.x)));
	col = mix(col, mix(vec3(0.13, 0.19, 0.31), vec3(0.30, 0.34, 0.44), min(1.0, iOn.x)), edge * 0.8);
	col *= side ? 0.5 : 1.0;
	// (far off the night lies between)
	al *= mix(1.0, 0.58, smoothstep(0.25, 1.0, far)) * (0.5 + 0.5 * smoothstep(0.0, 0.5, up - ${GROUND.toFixed(2)}));
	if (uMirror > 0.5) al *= 1.1 * wet * step(0.27, lum);
	al *= mix(0.3, 1.0, smoothstep(uNav - 6.0, uNav + 60.0, scr.y));
	finish(scr, uDot * (0.74 + 0.46 * smoothstep(0.18, 0.85, lum)), 0.0, pow(col, vec3(0.8)) * 1.5, al * uAlpha * quiet(scr), 1.0);
	if (uMirror < 0.5) gl_Position.z = deepOf(q.z * 0.996);
}
`;
/** What each of them hides of those behind it. */
export const hideVert = /* glsl */ `#version 300 es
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
	float y = iBox.x + c.y * iBox.y;
	vec3 p = uSide > 0.5 ? vec3(iGrid.w < 0.0 ? iAt.x : iAt.x + iAt.z, y, iAt.y + c.x * iAt.w) : vec3(iAt.x + c.x * iAt.z, y, iAt.y);
	vec3 q = p - uCam;
	vA = iOn.y;
	gl_Position = vec4(2.0 * (uShift.x * q.z + uF * q.x) / uRes.x, -2.0 * (uShift.y * q.z - uF * q.y) / uRes.y, 1.0006252 * q.z - 0.10003126, q.z);
}
`;
export const hideFrag = /* glsl */ `#version 300 es
precision highp float;
in float vA;
uniform vec4 uInk;
out vec4 o;
void main() {
	if (vA < 0.02) discard;
	o = uInk;
}
`;
