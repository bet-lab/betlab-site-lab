// The second place: a day that has not come yet, stood up as a skyline.
//
// The light of the buildings' windows rises and gathers in a network over them. It runs down through the network, layer
// after layer, and what comes out below is tomorrow: a tower of blue light for every hour, as many storeys high as the
// buildings will need power in it. The evening stands out over everything else. So the network acts on it before it has
// come: the cars that would charge then charge at night, the tanks that would fill then fill at noon, and the top storeys
// of the evening fly there. Then the day itself comes: the sun goes over the city, the sky with it, and where it has been
// the light of the forecast has turned into real houses with their windows lit. It comes to rest in the evening, at the
// peak that is not there, with the last hours still ahead.
import { face } from './building.js';
import { mulberry32 } from './cloud.js';
import { clamp, mix, smooth, smoother } from './ease.js';
import type { Kind } from './places.js';
import { common, wind } from './shaders.js';
import { water } from './water.js';

// ── the day ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** kW in a storey */
export const STOREY = 10;
/** A cool day in March, for a block of flats, offices and shops: what it takes in each hour (in storeys), and what of that
 *  goes into heat and into cars (kW; the rest always runs). */
const NEED = [6, 5, 5, 5, 5, 7, 9, 12, 13, 12, 12, 11, 10, 10, 10, 10, 12, 16, 20, 21, 18, 14, 10, 8];
const HEAT = [24, 24, 24, 26, 28, 36, 46, 60, 60, 48, 40, 34, 30, 28, 28, 30, 36, 46, 54, 56, 52, 44, 34, 28];
const CARS = [6, 2, 0, 0, 0, 0, 0, 0, 0, 4, 6, 4, 2, 0, 0, 2, 10, 34, 56, 56, 36, 20, 12, 8];
/** share of the heat of an hour that can come out of a tank filled before */
const TANK = 0.5;
/** the hours a car can as well be charged in, and those a tank is filled in (noon: the mildest air for the heat pump) */
const NIGHT: [number, number] = [0, 6], NOON: [number, number] = [11, 16];
/** how the day turns out against what was expected (storeys) */
const TURNED = [0, -1, 0, 0, 0, 0, 1, 0, 0, -1, 1, 0, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, 1, 0];

type Move = {
	/** the tower it leaves and the storey it was, the tower it goes to and the storey it becomes */
	from: number;
	at: number;
	to: number;
	on: number;
	/** when it goes, and how long it flies (s) */
	go: number;
	fly: number;
};
export type Day = {
	/** towers, and how many hours each stands for */
	n: number;
	hours: number;
	/** storeys: as expected, as planned, as it came */
	was: number[];
	plan: number[];
	real: number[];
	moves: Move[];
	/** the highest tower as expected, and as planned */
	peak: number;
	cap: number;
};

/** When (s) what happens: the lights leave the windows · the photograph goes · the forecast comes out, from the first hour to
 *  the last · the evening is taken down · the day comes, and has gone · the number stands */
export const BEAT = { rise: 0.3, fade: 1.15, first: 1.95, last: 4.05, shift: 4.7, dawn: 6.7, end: 11.4, told: 10.9 };
/** how long a tower takes to stand up, and how long a light takes from a window to the network */
const STAND = 0.55, CLIMB = 1.15;

const days: Record<number, Day> = {};
/** The day in so many towers. The evening is lowered as far as what it holds can wait: cars plug in anyway and can charge
 *  later, and a part of the heat can come out of a tank. What waits goes where there is least. */
export function dayOf(n: number): Day {
	if (days[n]) return days[n];
	const hours = 24 / n, mean = (a: number[], i: number) => a.slice(i * hours, (i + 1) * hours).reduce((s, x) => s + x, 0) / hours;
	const each = Array.from({ length: n }, (_, i) => i), was = each.map((i) => Math.round(mean(NEED, i)));
	const tank = each.map((i) => (TANK * mean(HEAT, i)) / STOREY), waits = each.map((i) => mean(CARS, i) / STOREY + tank[i]);
	const peak = Math.max(...was);
	let cap = peak;
	while (was.every((f, i) => f - cap + 1 <= waits[i])) cap--;
	const plan = was.map((f) => Math.min(f, cap)), within = ([a, b]: [number, number]) => each.filter((i) => (i + 0.5) * hours >= a && (i + 0.5) * hours < b);
	const lowest = (span: [number, number]) => within(span).reduce((a, b) => (plan[b] < plan[a] ? b : a));
	// from the top of the evening down, one storey after the other
	const off = was.flatMap((f, i) => Array.from({ length: Math.max(0, f - cap) }, (_, k) => ({ from: i, at: f - 1 - k, car: k < f - cap - Math.min(f - cap, Math.round(tank[i])) }))).sort((a, b) => b.at - a.at || a.from - b.from);
	const moves: Move[] = off.map(({ from, at, car }, k) => {
		const to = lowest(car ? NIGHT : NOON);
		plan[to]++;
		return { from, at, to, on: 0, go: BEAT.shift + (0.95 * k) / off.length, fly: 0.95 + (0.5 * (from - to)) / n };
	});
	// (which storey each becomes is settled by who comes first)
	for (const i of each) moves.filter((m) => m.to === i).sort((a, b) => a.go + a.fly - b.go - b.fly).forEach((m, k) => (m.on = was[i] + k));
	const real = plan.map((f, i) => Math.min(cap, f + TURNED[i * hours]));
	return (days[n] = { n, hours, was, plan, real, moves, peak, cap });
}

/** when the tower of an hour stands up */
const outAt = (i: number, n: number) => mix(BEAT.first, BEAT.last - STAND, i / (n - 1));
/** the hour the day comes to rest at, and those at which the sun is up and down */
export const REST = 20;
const SUN = { up: 6.4, down: 18.7 };
/** the hour of the day the place has come to: it sets out and comes to rest gently */
export const nowAt = (t: number) => {
	const x = clamp((t - BEAT.dawn) / (BEAT.end - BEAT.dawn));
	return REST * mix(x, x * x * (3 - 2 * x), 0.6);
};
/** how much of the light of an hour is day, and how much the glow round a sun that stands low */
export const lightAt = (hour: number): [day: number, glow: number] => {
	const near = (a: number, w: number) => Math.exp(-(((hour - a) / w) ** 2));
	return [smooth(SUN.up - 0.6, SUN.up + 2.6, hour) * (1 - smooth(SUN.down - 2.2, SUN.down + 0.7, hour)), Math.min(1, near(SUN.up + 0.3, 1.3) + near(SUN.down + 0.3, 1.9))];
};

// ── where everything stands on a view ─────────────────────────────────────────────────────────────────────────────

/** the parapet over the topmost storey, in storeys · how much smaller the back of a house is seen than its front */
const CROWN = 0.42, BACK = 0.07;

export type City = {
	w: number;
	h: number;
	/** the view's size against the one the numbers were set for */
	k: number;
	/** y of the water's far edge */
	water: number;
	day: Day;
	/** windows side by side in a tower */
	cols: number;
	/** from one tower to the next, a tower's width, a storey's height, x of the first tower */
	pitch: number;
	wide: number;
	floor: number;
	left: number;
	/** the network, from over the reader's head to the skyline: the y of each of its layers, how many nodes it has, how much
	 *  wider than the skyline it is, and how large they are */
	layers: { y: number; many: number; wide: number; size: number }[];
	door: boolean;
};

export function cityOf(w: number, h: number, kind: Kind): City {
	const door = kind === 'door', phone = kind === 'phone', head = door ? 0 : w <= 900 ? 56 : 64;
	const day = dayOf(door ? 8 : phone ? 12 : 24), { n } = day;
	const pad = door ? 0.07 * w : Math.min(112, Math.max(20, 0.044 * w)), water = Math.round(h * (door ? 0.8 : phone ? 0.6 : 0.7));
	// (beside it stands the rail of dots)
	const right = w - pad - (door || phone ? 0 : 26), pitch = (right - pad) / (n - 0.14), wide = 0.86 * pitch, cols = wide > 37 ? 3 : 2;
	// the network stands over the highest tower: at least so high, and the storeys take what is left, unless they came out too slim
	const top = head + (door ? 0.06 * h : phone ? 24 : 0.03 * h), span = (water - head) * (phone ? 0.27 : 0.29), air = (phone ? 0.046 : 0.03) * h;
	const floor = Math.min((water - top - span - air) / (day.peak + CROWN), (wide / cols) * 1.14);
	const low = water - floor * (day.peak + CROWN) - air, high = Math.max(top, low - 0.36 * (water - head));
	const many = door ? [4, 5, 6, 8] : phone ? [5, 7, 9, 12] : [8, 12, 17, 24];
	return {
		w,
		h,
		k: Math.min(1.25, Math.max(0.45, h / 900)),
		water,
		day,
		cols,
		pitch,
		wide,
		floor,
		left: pad,
		layers: many.map((many, l) => ({ many, y: mix(high, low, [0, 0.42, 0.75, 1][l]), wide: [1.34, 1.17, 1.06, 1][l], size: [1.9, 1.4, 1.1, 0.9][l] })),
		door
	};
}
/** x of an hour of the day */
export const xAt = (c: City, hour: number) => c.left - (c.pitch - c.wide) / 2 + (hour / c.day.hours) * c.pitch;
export const hourFrom = (c: City, x: number) => ((x - c.left + (c.pitch - c.wide) / 2) / c.pitch) * c.day.hours;

/** the lit windows of the photograph (u, v), from which the network gathers its light */
const LIGHTS: [number, number][] = [
	[0.022, 0.26], [0.086, 0.323], [0.154, 0.126], [0.156, 0.386], [0.089, 0.636], [0.111, 0.701], [0.155, 0.646], [0.16, 0.704], [0.203, 0.207], [0.204, 0.095], [0.204, 0.55], [0.203, 0.689], [0.202, 0.652], [0.239, 0.166], [0.239, 0.693], [0.267, 0.311], [0.267, 0.486], [0.266, 0.689],
	[0.442, 0.301], [0.477, 0.301], [0.519, 0.301], [0.597, 0.301], [0.642, 0.301], [0.355, 0.362], [0.396, 0.361], [0.442, 0.362], [0.477, 0.362], [0.642, 0.362], [0.355, 0.425], [0.396, 0.425], [0.476, 0.426], [0.519, 0.425], [0.639, 0.425], [0.355, 0.488], [0.396, 0.487], [0.443, 0.488], [0.476, 0.488], [0.519, 0.487], [0.596, 0.487], [0.639, 0.488], [0.358, 0.55], [0.443, 0.55], [0.476, 0.55], [0.517, 0.55], [0.6, 0.551], [0.64, 0.55], [0.6, 0.614], [0.636, 0.614], [0.394, 0.69], [0.442, 0.69], [0.516, 0.69], [0.56, 0.69], [0.6, 0.69], [0.639, 0.69],
	[0.718, 0.577], [0.727, 0.612], [0.75, 0.559], [0.763, 0.552], [0.778, 0.591], [0.778, 0.639], [0.794, 0.635], [0.814, 0.521], [0.814, 0.576], [0.818, 0.637], [0.836, 0.506], [0.837, 0.566], [0.862, 0.492], [0.862, 0.555], [0.89, 0.476], [0.89, 0.543], [0.835, 0.697], [0.894, 0.695], [0.992, 0.387], [0.988, 0.467], [0.985, 0.54], [0.985, 0.7]
];

/** The table the shaders read the lines from: so many columns, and rows of four numbers for
 *  0 the edges of the network: x, y from, x, y to · 1 where along the day, which layer, seed, how strong
 *  2 its nodes: x, y, where along the day, layer
 *  3 the lights that climb: x, y from, x, y to · 4 when, how long, seed
 *  5 the storeys that fly: x, y from, x, y to · 6 how high, when, how long
 *  7 the towers: x, y of the roof as expected, as planned, half the width */
export const LINES = 256, ROWS = 8;
/** dots on an edge · on a climbing light · on a flight · on the way from the network down to a tower · on a wire to its roof */
export const DOTS = { edge: 52, light: 72, flight: 64, fall: 90, sun: 22, now: 900, wire: 64 };
/** wires from the network to the roof of a tower */
export const WIRES = 3;

export type Net = { table: Float32Array; edges: number; nodes: number; lights: number; flights: number };

/** The sky at some hours: at the edge of the world, over the roofs, half way up and at the top of the view, first on the side
 *  of the sun, then away from it. */
const NIGHT_SKY = [0.05, 0.08, 0.133, 0.042, 0.068, 0.114, 0.028, 0.047, 0.082, 0.018, 0.032, 0.058];
const SKY: [hour: number, near: number[], far: number[]][] = [
	[0, NIGHT_SKY, NIGHT_SKY],
	[4.6, [0.09, 0.1, 0.14, 0.056, 0.076, 0.12, 0.03, 0.05, 0.088, 0.018, 0.033, 0.06], NIGHT_SKY],
	[5.8, [0.6, 0.33, 0.21, 0.32, 0.21, 0.23, 0.105, 0.12, 0.205, 0.028, 0.05, 0.1], [0.13, 0.15, 0.22, 0.095, 0.12, 0.185, 0.05, 0.075, 0.135, 0.022, 0.04, 0.078]],
	[6.8, [0.92, 0.55, 0.3, 0.68, 0.41, 0.32, 0.28, 0.27, 0.37, 0.065, 0.11, 0.2], [0.33, 0.29, 0.34, 0.23, 0.235, 0.31, 0.105, 0.145, 0.24, 0.036, 0.066, 0.13]],
	[8.6, [0.62, 0.56, 0.48, 0.44, 0.45, 0.47, 0.2, 0.28, 0.39, 0.056, 0.115, 0.21], [0.32, 0.375, 0.42, 0.23, 0.31, 0.385, 0.11, 0.185, 0.285, 0.038, 0.088, 0.162]],
	[12.5, [0.36, 0.44, 0.49, 0.26, 0.36, 0.45, 0.125, 0.215, 0.33, 0.044, 0.1, 0.185], [0.31, 0.39, 0.45, 0.225, 0.32, 0.41, 0.11, 0.19, 0.3, 0.039, 0.092, 0.172]],
	[16.6, [0.72, 0.55, 0.39, 0.5, 0.43, 0.4, 0.2, 0.26, 0.37, 0.054, 0.105, 0.2], [0.32, 0.36, 0.41, 0.23, 0.295, 0.37, 0.108, 0.175, 0.275, 0.037, 0.083, 0.157]],
	[18.3, [0.98, 0.5, 0.25, 0.73, 0.37, 0.28, 0.3, 0.23, 0.34, 0.066, 0.092, 0.18], [0.31, 0.255, 0.32, 0.21, 0.205, 0.295, 0.1, 0.13, 0.225, 0.036, 0.06, 0.122]],
	[20, [0.92, 0.43, 0.21, 0.62, 0.3, 0.245, 0.25, 0.175, 0.285, 0.05, 0.068, 0.138], [0.225, 0.19, 0.265, 0.155, 0.155, 0.245, 0.078, 0.1, 0.18, 0.029, 0.049, 0.098]],
	[22, [0.24, 0.15, 0.16, 0.13, 0.11, 0.165, 0.05, 0.065, 0.115, 0.02, 0.036, 0.066], [0.075, 0.095, 0.15, 0.056, 0.078, 0.13, 0.034, 0.053, 0.092, 0.019, 0.034, 0.061]],
	[24, NIGHT_SKY, NIGHT_SKY]
];
/** its colours at an hour: four on the side of the sun, then four away from it */
export function skyAt(hour: number): number[] {
	const b = Math.max(1, SKY.findIndex(([h]) => h >= hour)), [h0, ...from] = SKY[b - 1], [h1, ...to] = SKY[b], q = smooth(0, 1, (hour - h0) / (h1 - h0));
	return from.flatMap((side, i) => side.map((x, j) => mix(x, to[i][j], q)));
}

/** where a place of the photograph's plate stands on the view (px) */
export type At = (u: number, v: number) => [number, number];

export function netOf(c: City, at: At, t: number, table: Float32Array): Net {
	const rand = mulberry32(17), put = (row: number, i: number, a: number, b: number, d: number, e: number) => table.set([a, b, d, e], (row * LINES + i) * 4);
	const last = c.layers.length - 1, x0 = c.left + c.wide / 2, half = ((c.day.n - 1) * c.pitch) / 2, mid = x0 + half;
	// (the eye goes slowly forward: what is over it moves more than what is far)
	const on = 1 - Math.exp(-t / 9);
	const nodes = c.layers.map(({ y, many, wide }, l) => Array.from({ length: many }, (_, i): [number, number, number] => {
		const u = (2 * i) / (many - 1) - 1, near = 1 - l / last;
		return [mid + half * u * wide * (1 + 0.09 * near * on), y - near * (26 * u * u + 10 * on) * c.k + Math.sin(i * 2.4 + l * 1.7 + t * 0.35) * 2.2 * near * c.k, (u + 1) / 2];
	}));
	let edges = 0, many = 0;
	nodes.forEach((all, l) => {
		all.forEach(([x, y, u]) => {
			put(2, many++, x, y, u, l);
			nodes[l + 1]?.forEach(([p, q, v]) => {
				if (Math.abs(v - u) * (all.length - 1) > 1.72 || edges >= LINES) return;
				put(0, edges, x, y, p, q);
				put(1, edges++, (u + v) / 2, l, rand(), 0.55 + 0.45 * rand());
			});
		});
	});
	// each light climbs to one of the nearest nodes overhead
	const first = nodes[0].filter(([x]) => x > -30 && x < c.w + 30);
	let lights = 0;
	for (const [u, v] of LIGHTS) {
		const [x, y] = at(u, v), r = rand(), when = rand(), long = rand();
		if (x < -20 || x > c.w + 20 || y < nodes[0][0][1] + 60) continue;
		const to = first[Math.min(first.length - 1, Math.max(0, Math.round((x / c.w) * (first.length - 1) + (r - 0.5) * 1.6)))];
		put(3, lights, x, y, to[0], to[1]);
		put(4, lights++, BEAT.rise + 0.75 * when, CLIMB * (0.8 + 0.4 * long), r, 0);
	}
	const { moves } = c.day, at0 = (i: number) => c.left + i * c.pitch + c.wide / 2, up = (f: number) => c.water - (f + 0.5) * c.floor;
	moves.forEach((m, i) => {
		put(5, i, at0(m.from), up(m.at), at0(m.to), up(m.on));
		put(6, i, liftOf(c, m), m.go, m.fly, rand());
	});
	const roof = (f: number) => c.water - (f + CROWN) * c.floor;
	for (let i = 0; i < c.day.n; i++) put(7, i, at0(i), roof(c.day.was[i]), roof(c.day.plan[i]), c.wide / 2);
	return { table, edges, nodes: many, lights, flights: moves.length };
}
/** how high a storey flies over the straight way (px) */
const liftOf = (c: City, m: Move) => c.floor * (2.2 + (6.5 * (m.from - m.to)) / c.day.n);

// ── the towers ────────────────────────────────────────────────────────────────────────────────────────────────────

/** floats kept for each piece of a tower, and the most pieces a view has */
export const PIECE = 28;
export const PIECES = 5 * (NEED.reduce((a, b) => a + b, 0) + 24 * 4 + 40);

export type SkylineState = {
	/** how far the story has got, and how long the place has been seen (s) */
	clock: number;
	run: number;
	/** the hour the day has come to; where a reader has put it, and how far the story was then */
	now: number;
	asked?: number;
	askedAt: number;
	/** what the highest evening tower stands at, and stood at (storeys) */
	pieces: Float32Array;
	table: Float32Array;
};
export const newSkyline = (): SkylineState => ({ clock: -1, run: 0, now: 0, askedAt: 0, pieces: new Float32Array(PIECES * PIECE), table: new Float32Array(LINES * ROWS * 4) });

type Four = [number, number, number, number];
/** the windows of the photographed facade that are lit, and those that are not */
const rooms = (want: string) => Array.from({ length: face.cols * face.rows }, (_, i) => i).filter((i) => face.lit[i] === want);
const LIT = rooms('1'), DARK = rooms('0');
const hashed = (n: number) => {
	const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};

/** The hour the day has come to, at a time of the clock. */
export function skylineAt(s: SkylineState, t: number, run: number): SkylineState {
	const dt = run - s.run, jump = s.clock < 0 || dt < 0 || dt > 0.5;
	// (who scrolls on, or back, hands the day over to the story again)
	if (jump || Math.abs(t - s.askedAt) > 0.35) s.asked = undefined;
	const goal = s.asked ?? nowAt(t);
	s.now = jump ? goal : s.now + (goal - s.now) * (1 - Math.exp(-dt / 0.12));
	s.clock = t;
	s.run = run;
	return s;
}

/** What the house of a tower looks like: its windows (a pane's margins at the sides and over and under it, how many of them are
 *  lit), how much narrower it is than its lot, and what stands on its roof (0 nothing, 1 a storey set back, 2 a mast). */
type Look = { mx: number; my: number; lit: number; slim: number; roof: number };
const KINDS: Look[] = [
	{ mx: 0.15, my: 0.17, lit: 0.84, slim: 0, roof: 1 },
	{ mx: 0.03, my: 0.25, lit: 0.95, slim: 0.04, roof: 0 },
	{ mx: 0.2, my: 0.1, lit: 0.8, slim: 0.1, roof: 2 },
	{ mx: 0.1, my: 0.2, lit: 0.78, slim: 0.05, roof: 1 },
	{ mx: 0.24, my: 0.2, lit: 0.86, slim: 0, roof: 0 }
];
const lookOf = (i: number) => KINDS[[0, 3, 1, 4, 0, 2, 3, 1, 0, 4, 1, 3, 0, 1, 4, 2, 0, 3, 2, 0, 3, 1, 4, 0][i % 24]];

/** Every window of every tower at a time of the clock, written into `s.pieces`; returns how many there are.
 *  A piece: its box on the view (x, y, w, h) · where its wall is in the picture (u, v, and how much of it) · its glass: the
 *  look lit and the look dark (u, v each) · the glass inside the piece (x from, to, y from, to; 0…1) · forecast, real,
 *  freshly turned, alpha · how far its walls stand, its hour, depth, seed · its dots across and down, 1 the lamps are out (and
 *  2 more for a storey the plan has moved), x of the near edge of a wall that goes back (0: it faces the eye) */
export function towersAt(s: SkylineState, c: City, t: number, cell: number): number {
	const { day, cols, pitch, wide, floor, left, water, door } = c, { n, hours, was, plan, real, moves } = day, out = s.pieces;
	const down = Math.max(2, Math.round(floor / cell)), dots = (w: number) => Math.max(2, Math.round(w / cell));
	let k = 0;
	const put = (tower: number, x0: number, w: number, bays: number, y: number, f: number, blue: number, amber: number, flash: number, a: number, walls: number, z: number, near = 0, moved = false) => {
		if (a <= 0.004 || k + bays > PIECES) return;
		const { mx, my, lit: share } = lookOf(tower), bay = w / bays, across = dots(bay);
		for (let i = 0; i < bays; i++) {
			const seed = tower * 100 + f * 4 + i + (near ? 5000 : 0), lit = LIT[Math.floor(hashed(seed + 0.5) * LIT.length)], dark = DARK[Math.floor(hashed(seed + 9.5) * DARK.length)], o = k++ * PIECE;
			out[o] = x0 + i * bay;
			out[o + 1] = y;
			out[o + 2] = bay;
			out[o + 3] = floor;
			out[o + 4] = face.x0 + ((seed % 10) - 0.5) * face.dx;
			out[o + 5] = face.y0 + ((f % 6) - 0.5) * face.dy;
			out[o + 6] = face.dx;
			out[o + 7] = face.dy;
			out[o + 8] = face.x0 + (lit % 10) * face.dx - face.ww / 2;
			out[o + 9] = face.y0 + Math.floor(lit / 10) * face.dy - face.wh / 2;
			out[o + 10] = face.x0 + (dark % 10) * face.dx - face.ww / 2;
			out[o + 11] = face.y0 + Math.floor(dark / 10) * face.dy - face.wh / 2;
			out[o + 12] = mx;
			out[o + 13] = 1 - mx;
			out[o + 14] = my;
			out[o + 15] = 1 - my * 0.8;
			out[o + 16] = blue;
			out[o + 17] = amber;
			out[o + 18] = flash;
			out[o + 19] = a;
			out[o + 20] = walls;
			out[o + 21] = (tower + 0.5) * hours;
			out[o + 22] = z;
			out[o + 23] = seed;
			out[o + 24] = across;
			out[o + 25] = down;
			out[o + 26] = (hashed(seed + 77) > (moved ? 0.94 : near ? 0.36 : share) ? 1 : 0) + (moved ? 2 : 0);
			out[o + 27] = near;
		}
	};
	/** a part of a house without windows */
	const wall = (tower: number, x: number, y: number, w: number, h: number, seed: number, r: number, z = 0.2, near = 0) => {
		if (k >= PIECES) return;
		const o = k++ * PIECE;
		out.set([x, y, w, h, face.x0 + ((seed % 10) - 0.5) * face.dx, face.top, face.dx, 0.03, 0, 0, 0, 0, 2, 2, 2, 2, 0, 1, 0, r, r, (tower + 0.5) * hours, z, 9000 + tower * 40 + (seed % 40), dots(w), Math.max(1, Math.round(h / cell)), 0, near], o);
	};
	/** a house on its lot: x and width of its front · x and width of the wall beside it that goes back towards the middle of the
	 *  view, where the eye stands, and x of that wall's near edge */
	const lotOf = (i: number, x = left + i * pitch) => {
		const { slim } = lookOf(i), w = wide * (1 - slim), x0 = x + (wide * slim) / 2, x1 = x0 + w, mid = c.w / 2;
		const side = x1 < mid ? (mid - x1) * BACK : x0 > mid ? (x0 - mid) * BACK : 0;
		return { x0, w, side, from: x1 < mid ? x1 : x0 - side, near: x1 < mid ? x1 : x0 };
	};
	/** how far the day has come to a tower's storey (it comes on from below) */
	const come = (i: number, f: number) => clamp((s.now / hours - i - 0.12 - (0.55 * f) / Math.max(6, real[i])) / 0.3);
	for (let i = 0; i < n; i++) {
		const { x0, w, side, from, near } = lotOf(i), out0 = outAt(i, n), kept = Math.min(was[i], plan[i]);
		for (let f = 0; f < Math.max(kept, real[i]); f++) {
			const y = water - (f + 1) * floor, r = f < real[i] ? come(i, f) : 0, gone = f >= real[i] ? come(i, f) : 0;
			const at = out0 + STAND * (f / Math.max(5, was[i])), b = f < kept ? smooth(at, at + 0.14, t) : 0;
			const fresh = b * Math.exp(-Math.max(0, t - at) / 0.28) + r * Math.exp(-Math.max(0, s.now / hours - i - 0.4) / 0.5);
			put(i, x0, w, cols, y, f, b * (1 - r), r, fresh, Math.max(b * (1 - gone), r), r, 0.2, 0, f >= was[i] && f < plan[i]);
			if (r <= 0 || side < 3) continue;
			if (side < 13) wall(i, from, y, side, floor, 8 + f, r, 0.3, near);
			else put(i, from, side, side > 28 ? 2 : 1, y, f, 0, r, 0.4 * fresh, r, r, 0.3, near);
		}
		// the storeys of the evening that go, and what stays to be seen of them
		for (let f = plan[i]; f < was[i]; f++) {
			const m = moves.find((q) => q.from === i && q.at === f);
			if (!m) continue;
			const y = water - (f + 1) * floor, at = out0 + STAND * (f / was[i]), b = smooth(at, at + 0.14, t), off = smooth(m.go, m.go + 0.35, t);
			put(i, x0, w, cols, y, f, b, 0, b * Math.exp(-Math.max(0, t - at) / 0.28), b * mix(1, 0.44, off), 0, 0.24, 0, t >= m.go);
		}
	}
	for (const m of moves) {
		const q = smoother(0, 1, (t - m.go) / m.fly);
		if (t < m.go) continue;
		const at0 = lotOf(m.from), at1 = lotOf(m.to), y0 = water - (m.at + 1) * floor, y1 = water - (m.on + 1) * floor, r = m.on < real[m.to] ? come(m.to, m.on) : 0, gone = m.on >= real[m.to] ? come(m.to, m.on) : 0;
		const land = Math.exp(-Math.max(0, t - m.go - m.fly) / 0.35);
		// (once the day has come to it, it stands among the storeys of its house)
		if (r > 0) put(m.to, at1.x0, at1.w, cols, y1, m.on, 1 - r, 0, 0, 1 - r, 0, 0.21, 0, true);
		else put(q < 0.5 ? m.from : m.to, mix(at0.x0, at1.x0, q), mix(at0.w, at1.w, q), cols, mix(y0, y1, q) - liftOf(c, m) * 4 * q * (1 - q), q < 0.5 ? m.at : m.on, 1, 0, q < 1 ? smooth(0, 0.12, q) : land, 1 - gone, 0, 0.16, 0, true);
	}
	// what stands on the roofs of the houses that have come
	for (let i = 0; i < n && !door; i++) {
		const r = come(i, real[i]), { roof } = lookOf(i), { x0, w, side, from, near } = lotOf(i), y = water - (real[i] + CROWN) * floor;
		if (r <= 0) continue;
		wall(i, x0, y, w, CROWN * floor, 0, r);
		if (side >= 3) wall(i, from, y, side, CROWN * floor, 1, r, 0.3, near);
		// (another house farther back closes the gap to the next one)
		const next = i + 1 < n ? come(i + 1, 0) : 0, low = Math.min(real[i], real[i + 1] ?? 0) - 1 - 2.4 * hashed(i + 40), gap = x0 + w;
		if (next > 0) wall(i, gap - 1, water - low * floor, left + (i + 1) * pitch + (wide * lookOf(i + 1).slim) / 2 - gap + 2, low * floor, 4, Math.min(r, next), 0.42);
		if (roof === 1) wall(i, x0 + w * 0.24, y - 0.95 * floor, w * 0.46, 0.95 * floor, 2, r, 0.34);
		if (roof === 2) wall(i, x0 + w * 0.5 - cell * 0.5, y - 2.3 * floor, cell, 2.3 * floor, 3, r, 0.34);
	}
	return k;
}

/** The photograph goes from the left, a little ahead of the towers that come out of the network: x of the front and how wide it
 *  is, both in widths of the view. */
export const leftAt = (t: number): [number, number] => [mix(-0.15, 1.15, clamp((t - BEAT.fade - 0.2) / 2.1)), 0.3];
/** the hours the sun is up and down */
export const sunUp = [SUN.up, SUN.down] as const;

// ── the shaders ───────────────────────────────────────────────────────────────────────────────────────────────────

const piece = /* glsl */ `
layout(location = 0) in vec4 iBox;     // x, y, w, h (px of the view)
layout(location = 1) in vec4 iWall;    // u, v of its corner in the picture, and how much of it
layout(location = 2) in vec4 iLook;    // u, v of the glass: lit, dark
layout(location = 3) in vec4 iPane;    // where the glass is in it: x from, to, y from, to
layout(location = 4) in vec4 iHow;     // forecast · real · freshly turned · alpha
layout(location = 5) in vec4 iMore;    // how far its walls stand · its hour · depth · seed
layout(location = 6) in vec4 iGrid;    // its dots across and down · 1 the lamps are out, and 2 more: the plan has moved it · x of the near edge of a wall that goes back (0: it faces the eye)
`;
/** a wall that goes back gets lower towards the place on the water's edge before which the eye stands */
const goesBack = /* glsl */ `
vec2 goneBack(vec2 p) { return iGrid.w == 0.0 ? p : vec2(p.x, uWater + (p.y - uWater) * (0.5 * uRes.x - p.x) / (0.5 * uRes.x - iGrid.w)); }
`;

export const towerVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
${piece}
uniform sampler2D uFace;
uniform vec2 uGlass;       // the size of the glass in the picture
uniform float uDot;
uniform float uGain;
uniform float uDark;       // share of the dots a dark part of the picture keeps
uniform vec2 uLight;       // how much of the light of the hour is day, and how much the glow of a low sun
${common}
${water}
${goesBack}
float lumOf(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

void main() {
	float id = float(gl_VertexID);
	if (iHow.w <= 0.002 || id >= iGrid.x * iGrid.y) { cull(); return; }
	float seed = iMore.w, r1 = hash(vec2(id * 0.37 + 1.0, seed * 0.13 + 3.1)), r2 = hash(vec2(id * 0.71 + 2.0, seed * 0.17 + 7.7)), r3 = hash(vec2(id * 0.53 + 3.0, seed * 0.11 + 11.3)), r4 = hash(vec2(id * 0.29 + 5.0, seed * 0.19 + 17.9));
	// one to a cell, off its middle, as in the photograph
	vec2 p = (vec2(mod(id, iGrid.x), floor(id / iGrid.x)) + 0.5 + (vec2(r3, r4) - 0.5) * 0.6) / iGrid.xy;
	vec2 scr = goneBack(iBox.xy + p * iBox.zw);
	bool glass = iPane.x < 1.5 && p.x > iPane.x && p.x < iPane.y && p.y > iPane.z && p.y < iPane.w;
	float day = uLight.x, dusk = uLight.y, al = 1.0, lum;
	vec3 col;
	if (glass) {
		vec2 at = (p - iPane.xz) / (iPane.yw - iPane.xz);
		vec3 lit = textureLod(uFace, iLook.xy + at * uGlass, 1.0).rgb, dark = textureLod(uFace, iLook.zw + at * uGlass, 0.0).rgb;
		float tone = hash(vec2(seed * 0.7, 2.7)), ll = lumOf(lit), moved = step(1.5, iGrid.z), off = iGrid.z - 2.0 * moved;
		vec3 amber = lit * mix(vec3(1.05, 0.76, 0.45), vec3(1.0, 0.92, 0.79), tone * tone) * mix(0.66, 1.3, hash(vec2(seed * 0.9, 4.0)));
		// (by day the sky lies on the glass, and the lamps behind it are paler)
		amber = mix(amber, amber * 0.8 + vec3(0.05, 0.08, 0.11), day);
		amber = mix(amber, dark * vec3(0.70, 0.84, 1.08) + day * vec3(0.05, 0.08, 0.12), off);
		vec3 blue = mix(vec3(0.13, 0.31, 0.72), vec3(0.50, 0.77, 1.0), ll) * (0.45 + 0.75 * ll) * mix(0.75, 1.2, tone) * mix(1.0, 0.3, off);
		col = mix(blue, amber, iHow.y) * (1.0 + 0.9 * iHow.z);
		// (what the plan has moved is told by its pale light: where it was, and where it went)
		col = mix(col, vec3(0.86, 0.95, 1.0) * (0.34 + 0.72 * ll), 0.8 * moved * (1.0 - off));
		col = mix(col, vec3(0.86, 0.95, 1.0) * (0.55 + 0.6 * ll), 0.6 * iHow.z * (1.0 - iHow.y));
		lum = lumOf(col);
	} else {
		// the walls come with the day, dot by dot
		if (r1 >= iMore.x) { cull(); return; }
		vec3 shot = textureLod(uFace, iWall.xy + p * iWall.zw, 0.0).rgb;
		lum = lumOf(shot);
		shot *= 0.17 / max(0.17, lum);
		float light = 0.36 * day * (1.0 - 0.7 * dusk), keep = lum < 0.02 ? 0.12 : mix(uDark, 1.0, smoothstep(0.02, 0.13, lum));
		if (r2 > mix(keep, 1.0, light)) { cull(); return; }
		// they stand in the light of their windows at night, in that of the sky by day, and dark before the glow of the evening
		col = shot * vec3(1.30, 1.06, 0.82) * (1.0 - 0.45 * dusk) + (0.05 + 2.1 * shot) * light * vec3(0.72, 0.82, 0.96);
		al = 0.86;
	}
	if (iGrid.w != 0.0) col *= glass ? 0.46 : 0.38;
	float bright = 1.0, soft = 0.0, dot = uDot * (0.74 + 0.46 * smoothstep(0.18, 0.85, lum));
	if (uMirror > 0.5) {
		float up = uWater - scr.y;
		if (r1 > (glass ? 0.85 : 0.4) || iGrid.w != 0.0) { cull(); return; }
		scr = mirrored(scr, 0.94);
		// (the water draws a light out towards the eye: most of it stays near, a little comes far)
		scr.y += glass ? -log(max(0.03, r2)) * (26.0 * uK + 0.22 * up) - 9.0 * uK : (r2 - 0.4) * 10.0 * uK;
		if (scr.y < uWater + 1.0) { cull(); return; }
		scr = rippled(scr, r1, bright);
		float k = loom(scr.y, r3, soft);
		if (r4 > 1.25 / k) { cull(); return; }
		dot *= k;
		al *= 0.8 * exp(-(scr.y - uWater) / ((uRes.y - uWater) * (uRes.y > 1.5 * uRes.x ? 1.05 : 0.61))) * bright * (glass ? 1.0 : 0.5) * mix(1.0, 0.36, smoothstep(1.0, 2.6, k));
	}
	al *= quiet(scr, uWater);
	if (glass) al *= mix(0.3, 1.0, smoothstep(uNav - 6.0, uNav + 60.0, scr.y));
	finish(scr, dot, soft, pow(col, vec3(0.8)) * uGain, al * iHow.w * uAlpha, 1.0);
	gl_Position.z = iMore.z - 0.02;
}
`;

/** What a house hides once its walls stand: the sky and the sun behind it; and its dark shape in the water, where the ripples
 *  fray its edges. */
export const wallVert = /* glsl */ `#version 300 es
precision highp float;
${piece}
uniform vec2 uRes;
uniform float uWater;
uniform float uMirror;
out float vA;
out vec2 vAt;
out vec2 vEdge;
${goesBack}
void main() {
	vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)), wide = uMirror > 0.5 ? vec2(9.0, 0.0) : vec2(0.0);
	vec2 p = goneBack(iBox.xy - wide + q * (iBox.zw + 2.0 * wide));
	if (uMirror > 0.5) p.y = 2.0 * uWater - p.y;
	// (as long as it is only forecast, the sky shines through)
	vA = max(0.62 * iHow.x, smoothstep(0.1, 0.8, iMore.x)) * iHow.w;
	vAt = p;
	vEdge = iBox.x + vec2(0.0, iBox.z);
	gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, iMore.z, 1.0);
}
`;
export const wallFrag = /* glsl */ `#version 300 es
precision highp float;
in float vA;
in vec2 vAt;
in vec2 vEdge;
uniform vec4 uInk;
uniform vec2 uRes;
uniform vec3 uGust;
uniform float uTime;
uniform float uWater;
uniform float uMirror;
${wind}
out vec4 o;
void main() {
	// (it goes with the wind that takes the building along)
	float a = vA * calm(vAt);
	if (uMirror > 0.5) {
		float s = vAt.y - uWater, x = vAt.x + sin(s * 0.55 - uTime * 1.5 + sin(vAt.x * 0.02)) * (1.0 + s * 0.03);
		a *= smoothstep(-2.0, 2.0, min(x - vEdge.x, vEdge.y - x)) * 0.85 * exp(-s / 260.0);
	}
	if (a < 0.02) discard;
	o = uInk * a;
}
`;

/** Dots that are found from their number alone: the sky of the day, the water's edge, the sun, and the network with all that
 *  runs through it. */
export const lineVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uLines;
uniform float uKind;       // 0 sky · 1 the water's edge · 2 the way of the sun · 3 the sun now · 4 edges · 5 nodes · 6 lights that climb · 7 storeys that fly · 8 from the network down to the towers · 9 its wires to their roofs
uniform vec2 uGrid;        // the sky's cells across and down; else how many dots one thing has
uniform float uCell;
uniform float uDot;
uniform float uWork;       // how far the story has got
uniform float uNow;        // the hour the day has come to
uniform vec4 uDays;        // x of 0:00, px an hour, how high the sun goes (px), hours a tower stands for
uniform vec2 uUp;          // the hours the sun is up and down
uniform vec2 uLight;       // how much of the light of the hour is day, and how much the glow of a low sun
uniform vec3 uSky[8];      // the sky of the hour, from its edge to the top: on the side of the sun, and away from it
uniform float uGo;         // how far the place has left the photograph
${common}
${water}

vec4 line(int row, float i) { return texelFetch(uLines, ivec2(int(i + 0.5), row), 0); }

float vnoise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float highAt(float hour) { return sin(3.14159 * (hour - uUp.x) / (uUp.y - uUp.x)); }
vec2 sunAt(float hour) { return vec2(uDays.x + hour * uDays.y, uWater - uDays.z * highAt(hour)); }
float bell(float x, float w) { return exp(-x * x / (w * w)); }

// How strongly the network is alight somewhere along the day: as the forecast runs down through it, hour after hour, as it
// takes the evening down, and over the hour the day has come to. A slow swell goes through it all the while.
float alight(float along, float layer, float seed) {
	float out0 = mix(${BEAT.first.toFixed(2)}, ${(BEAT.last - STAND).toFixed(2)}, along) - (3.0 - layer) * 0.17 + 0.1;
	float a = 1.0 * bell(uWork - out0, 0.26);
	a += 0.8 * bell(uWork - ${(BEAT.shift - 0.1).toFixed(2)} - abs(along - 0.8) * 1.1 - layer * 0.08, 0.22);
	a += 0.55 * bell(along - uNow / 24.0, 0.05) * smoothstep(${BEAT.dawn.toFixed(1)}, ${(BEAT.dawn + 0.3).toFixed(1)}, uWork) ;
	float swell = 0.5 + 0.5 * sin(along * 9.0 - uTime * 1.5 - layer * 1.2 + seed * 1.2);
	return a + 0.22 * swell * swell * swell;
}

void main() {
	float id = float(gl_VertexID), bright = 1.0, soft = 0.0;
	float r1 = hash(vec2(id * 0.731, 1.3)), r2 = hash(vec2(id * 0.517, 7.1)), r3 = hash(vec2(id * 0.913, 3.7)), r4 = hash(vec2(id * 0.377, 5.9));
	if (uKind < 0.5) {
		// the sky of the hour
		float i = mod(id, uGrid.x), j = floor(id / uGrid.x);
		vec2 scr = vec2(i - 0.5 + (r1 - 0.5) * 0.76, j + 0.5 + (r2 - 0.5) * 0.76) * uCell, sun = sunAt(uNow);
		float up = (uWater - scr.y) / uWater, r = up < 0.35 ? up / 0.35 : up < 0.65 ? 1.0 + (up - 0.35) / 0.3 : min(2.999, 2.0 + (up - 0.65) / 0.35);
		int k = int(r);
		float side = bell(scr.x - clamp(sun.x, 0.0, uRes.x), 0.46 * uRes.x + 150.0 * uK);
		vec3 col = mix(mix(uSky[4 + k], uSky[5 + k], fract(r)), mix(uSky[k], uSky[1 + k], fract(r)), side);
		// long thin clouds
		vec2 q = vec2(scr.x / (230.0 * uK) + uTime * 0.012 + uNow * 0.16, up * 15.0);
		float cloud = 0.62 * vnoise(q) + 0.38 * vnoise(q * vec2(2.3, 2.1) + 7.0);
		col *= 1.0 + (cloud - 0.5) * 1.15 * smoothstep(0.02, 0.2, up) * max(uLight.x * 0.7, uLight.y);
		// the light round the sun
		float d = length((scr - sun) * vec2(1.0, 1.15)) / uK, high = smoothstep(-0.05, 0.12, highAt(uNow));
		col += vec3(1.0, 0.80, 0.52) * high * (0.34 * exp(-d / 70.0) + 0.16 * exp(-d / 240.0));
		float lum = dot(col, vec3(0.2126, 0.7152, 0.0722)), bright_ = smoothstep(0.02, 0.36, lum), al = 0.9;
		bool star = r3 > 0.9965 && up > 0.12;
		if (star) {
			col = mix(vec3(0.70, 0.78, 0.95) * (0.3 + 0.7 * r4), col, smoothstep(0.08, 0.2, lum));
			al = 0.75 + 0.25 * sin(uTime * (0.6 + r4 * 1.7) + r4 * 90.0);
		} else if (r3 > mix(0.10, 1.0, bright_)) { cull(); return; }
		float size = uDot * (star ? 0.75 + 0.6 * r4 : mix(0.55, 1.0, bright_));
		if (uMirror > 0.5) {
			if (star || r4 > 0.55) { cull(); return; }
			scr = rippled(mirrored(scr, 0.62), r2, bright);
			float k = loom(scr.y, r1, soft);
			if (r2 > 1.25 / k) { cull(); return; }
			size *= k;
			al *= 0.6 * bright * exp(-up * 1.5) * mix(1.0, 0.36, smoothstep(1.0, 2.6, k));
		}
		finish(scr, size, soft, col * 1.35, al * uGo * uAlpha * quiet(scr, uWater), 0.9);
		gl_Position.z = 0.9;
		return;
	}
	if (uKind < 1.5) {
		// the stone at the water's edge, and the hour on it
		float x = (id + r1) / uGrid.x * uRes.x, hour = (x - uDays.x) / uDays.y;
		float here = bell(hour - uNow, 0.35) * step(0.01, uNow) * step(uNow, 23.99);
		vec2 scr = vec2(x, uWater + (r2 - 0.5) * 3.4 * uK);
		finish(scr, uDot * mix(0.7, 1.2, here), 0.0, mix(vec3(0.17, 0.20, 0.24), vec3(1.0, 0.86, 0.62), here), 0.8 * uGo * uAlpha, 1.0);
		return;
	}
	if (uKind < 3.5) {
		// the sun: the way it has come, a dot for ten minutes and a larger one for the full hour, and where it is now
		bool now = uKind > 2.5;
		float step_ = floor(id / uGrid.x), hour = now ? uNow : uUp.x + 0.1 + step_ / 6.0, n = mod(id, uGrid.x), a = n * 2.39996, r = sqrt((n + 0.5) / uGrid.x);
		bool full = !now && mod(step_, 6.0) == 3.0;
		// (the way goes after it, and with it)
		float on = now ? smoothstep(-0.12, 0.02, highAt(uNow)) : smoothstep(hour + 0.1, hour + 0.4, uNow) * (1.0 - smoothstep(2.0, 6.0, uNow - hour)) * smoothstep(-0.2, 0.02, highAt(uNow));
		if (on <= 0.0 || (!now && hour > uUp.y - 0.1)) { cull(); return; }
		vec2 scr = sunAt(hour) + vec2(cos(a), sin(a)) * r * (now ? 21.0 : full ? 3.1 : 1.1) * uK;
		float low = 1.0 - smoothstep(0.0, 0.62, highAt(hour));
		vec3 col = mix(vec3(1.0, 0.93, 0.80), vec3(1.0, 0.62, 0.34), low) * (now ? 1.7 : 1.0);
		float al = now ? 1.0 : full ? 0.6 : 0.34;
		if (scr.y > uWater) { cull(); return; }
		if (uMirror > 0.5) {
			float up = uWater - scr.y;
			scr = mirrored(scr, 0.62);
			scr.y += (r2 - 0.4) * (now ? 150.0 : 40.0) * uK;
			if (scr.y < uWater + 1.0) { cull(); return; }
			scr = rippled(scr, r1, bright);
			al *= 0.5 * bright * exp(-up / (420.0 * uK));
		}
		finish(scr, uDot * (now ? 1.1 : 0.8), 0.0, col, al * on * uAlpha * quiet(scr), 0.9);
		// (the houses stand before it)
		gl_Position.z = 0.8;
		return;
	}
	float i = floor(id / uGrid.x), n = mod(id, uGrid.x), q = (n + 0.5) / uGrid.x;
	vec3 cool = vec3(0.46, 0.68, 0.98), white = vec3(0.90, 0.96, 1.0);
	vec2 scr;
	float size = uDot, al;
	vec3 col;
	if (uKind < 4.5) {
		vec4 a = line(0, i), b = line(1, i);
		scr = mix(a.xy, a.zw, q);
		float lit = alight(b.x, b.y + q, b.z) * b.w;
		// (the lines are there as soon as the first lights have arrived)
		float there = smoothstep(${(BEAT.rise + 0.7).toFixed(2)}, ${(BEAT.rise + 1.7).toFixed(2)}, uWork - 0.2 * b.y);
		col = mix(cool * 0.62, white, min(1.0, lit * 0.8));
		al = there * (0.17 + 1.02 * lit) * (1.0 + 1.5 * uLight.x + 0.5 * uLight.y);
		float near = 1.0 - (b.y + q) / 3.0;
		size *= mix(0.42, 0.68, min(1.0, lit)) * (1.0 + 0.7 * near);
		al *= 1.0 - 0.3 * near;
	} else if (uKind < 5.5) {
		vec4 a = line(2, i);
		float lit = alight(a.z, a.w, 0.5), there = smoothstep(${(BEAT.rise + 0.6).toFixed(2)}, ${(BEAT.rise + 1.5).toFixed(2)}, uWork - 0.2 * a.w), t = n * 2.39996, near = 1.0 + 1.3 * (1.0 - a.w / 3.0) * (1.0 - a.w / 3.0), r = sqrt((n + 0.5) / uGrid.x) * mix(2.2, 3.2, min(1.0, lit)) * uK * near;
		scr = a.xy + vec2(cos(t), sin(t)) * r;
		col = mix(cool, white * 1.25, min(1.0, 0.25 + lit));
		al = there * (0.32 + 0.98 * lit) * (1.0 + 0.7 * uLight.x) / near;
		size *= 0.62 * mix(1.0, near, 0.5);
		soft = 0.4 * (near - 1.0);
	} else if (uKind < 6.5) {
		// from a lit window up to the network: a long light, drawn out behind its head
		vec4 a = line(3, i), b = line(4, i);
		float go = (uWork - b.x) / b.y, head = go * go * (3.0 - 2.0 * go) * 1.45, s = head - q * 0.45;
		if (go <= 0.0 || go >= 1.0 || s < 0.0 || s > 1.0) { cull(); return; }
		float e = 1.0 - s, dy = a.y - a.w;
		scr = e * e * e * a.xy + 3.0 * e * e * s * vec2(a.x, a.y - 0.5 * dy) + 3.0 * e * s * s * vec2(a.z, a.w + 0.42 * dy) + s * s * s * a.zw;
		scr += (vec2(r1, r2) - 0.5) * 0.8;
		col = mix(mix(vec3(1.0, 0.78, 0.50), cool, smoothstep(0.35, 0.95, s)), white, (1.0 - q) * (1.0 - q));
		al = (1.0 - q) * (1.0 - q) * smoothstep(0.0, 0.06, s) * 0.95;
		size *= mix(1.0, 0.5, q);
	} else if (uKind < 7.5) {
		// the way a storey flew
		vec4 a = line(5, i), b = line(6, i);
		float go = clamp((uWork - b.y) / b.z, 0.0, 1.0), e = go * go * go * (go * (6.0 * go - 15.0) + 10.0), old = uWork - b.y - b.z * mix(0.35, 1.0, q);
		if (uWork < b.y || q > e) { cull(); return; }
		scr = mix(a.xy, a.zw, q);
		scr.y -= b.x * 4.0 * q * (1.0 - q);
		col = mix(cool, white, 0.35);
		al = 0.42 * exp(-max(0.0, old) / 0.75) * smoothstep(0.0, 0.08, q);
		size *= 0.55;
	} else if (uKind > 8.5) {
		// The towers are the last layer of the network. It takes hold of the evening before the storeys leave it, and through
		// the day of the tower of the hour.
		float w = floor(i / ${WIRES}.0), side = mod(i, ${WIRES}.0) - 1.0, from = w + side, many = 24.0 / uDays.w;
		if (from < 0.0 || from > many - 1.0) { cull(); return; }
		vec4 a = line(2, uGrid.y + from), b = line(7, w);
		float lowered = step(b.y + 1.0, b.z), taken = smoothstep(${BEAT.shift.toFixed(2)} + 0.3, ${BEAT.shift.toFixed(2)} + 1.25, uWork);
		float lit = lowered * smoothstep(${BEAT.shift.toFixed(2)} - 0.6, ${BEAT.shift.toFixed(2)} - 0.15, uWork) * (1.0 - smoothstep(${BEAT.shift.toFixed(2)} + 1.0, ${BEAT.shift.toFixed(2)} + 1.7, uWork));
		lit = max(lit, smoothstep(${BEAT.dawn.toFixed(2)}, ${(BEAT.dawn + 0.4).toFixed(2)}, uWork) * bell(w + 0.5 - (uNow / uDays.w - 0.5), 0.62));
		if (lit < 0.02) { cull(); return; }
		scr = mix(a.xy, vec2(b.x + side * 0.72 * b.w, mix(b.y, b.z, taken) - 2.0), q);
		col = mix(cool, white, 0.4 + 0.5 * lit);
		al = lit * mix(0.95, 0.6, q) * (1.0 + 0.9 * uLight.x);
		size *= 0.6;
	} else {
		// what the network says falls down to where the tower of that hour stands up
		vec4 a = line(2, uGrid.y + i);
		float out0 = mix(${BEAT.first.toFixed(2)}, ${(BEAT.last - STAND).toFixed(2)}, a.z), go = (uWork - out0 + 0.06) / 0.36, foot = uWater;
		float s = go * 1.3 - q * 0.6;
		if (go <= 0.0 || s < 0.0 || s > 1.0) { cull(); return; }
		scr = vec2(a.x + (r1 - 0.5) * 1.2, mix(a.y, foot, s * s));
		col = mix(cool, white, 1.0 - q);
		al = 0.75 * (1.0 - q) * (1.0 - smoothstep(1.0, 1.6, go));
		size *= 0.62;
	}
	if (uMirror > 0.5) {
		float up = uWater - scr.y;
		scr = rippled(mirrored(scr, 0.8), r2, bright);
		al *= 0.34 * bright * exp(-up / (420.0 * uK));
	}
	al *= mix(0.3, 1.0, smoothstep(uNav - 6.0, uNav + 60.0, scr.y));
	finish(scr, size, soft, col, al * uAlpha * quiet(scr), 1.0);
}
`;
