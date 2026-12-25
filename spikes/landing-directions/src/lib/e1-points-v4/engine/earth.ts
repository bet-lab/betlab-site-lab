// The fourth place: a summer kept in the ground, and the houses it warms.
//
// Four houses stand round a lawn. The view goes down to the grass, the lawn sinks away, and the earth under it lies open:
// a round of boreholes, cold and blue from the winter before. All summer the sun rains on the roofs and the rooms are
// cooled; the warmth of both runs down the concrete of the houses and on down the strings under their columns, and the
// ground turns from blue to amber, from its middle outward. In autumn the sun comes down between the houses, touches the
// lawn and sets into the ground, where its warmth stays. Then it snows, and the houses stand blue with cold. The same way
// back: warmth climbs the strings to the foot of every column, a heat pump lifts it there, and it goes up inside the columns
// and out along the floors, storey by storey, until every room is warm from its floor up. What faces the night stays as cold
// as the night: a house that is warm is blue outside, and what glows within is neither a lamp's light nor a fire's.
//
// The year is a number: how many months have gone by since the first of April. Where the sun stands, how much it rains or
// snows, how warm the ground is, the houses, the air outside: all of it follows from that month (only the hour at which the
// heating comes on is the clock's), so a reader who takes the year in hand moves everything at once. The warmth of the
// ground is computed (store.ts). One colour stands for one temperature wherever it is met, in the ground, in the water, in
// concrete, in a room or in the snow: ice blue at -5 °C, dark at 14, a dull ember at 18, orange at 22, amber at 28.
import { EYE, LENS_K, mulberry32, type Grid } from './cloud.js';
import { mix, smooth, smoother } from './ease.js';
import type { Kind } from './places.js';
import { common, wind } from './shaders.js';
import { ACROSS, BOWL, COVER, DEEP, DEPTH, FIELD, GAP, LIFTED, POWER, RANGE, RINGS, SNAPS, STEP, WATER } from './store.js';
import { Turns } from './turns.js';
import { hushBox, hushed, hushedIn, water } from './water.js';

const GROUND = -EYE;
/** how high the eye stands over the ground once it has gone down to it */
const LOW = 0.022;
/** how far off the two houses in the middle stand, and the store under them */
const FAR = 6.1;
/** a metre, in the measure of the photograph: the columns of those houses stand 3 m apart, as far as the boreholes, and the
 *  first of them as far from the middle of the lawn. Each stands on one */
export const METRE = 0.0879;
/** the rim of the store (m), and how deep it is there */
const RIM = GAP * (RINGS + 0.5);
/** pieces a line is drawn in */
export const PIPE = 48;
/** height of a storey (m) */
const STOREY = 2.72;
/** where in a storey its rooms are seen (of its height), and how far apart the dots of a room are (of those of the concrete) */
const PANE = [0.05, 0.92] as const, TINT = 1.3;

// ── the clock of the place (s), and the year (months since the first of April) ────────────────────────────────────

export const BEAT = {
	/** the view goes down to the ground (it is on its way as the place comes up) */
	down: [-0.3, 1.45],
	/** the year sets out in spring; the sun comes down to the lawn, and is there until it sets; the first frost, in
	 *  November; the first of December, and of January, where the year stays */
	spring: 0.7,
	low: 4.8,
	set: 5.8,
	frost: 7.3,
	advent: 8.7,
	winter: 10.4,
	/** the heat pump comes on: the warmth is at the foot of the columns, has gone through, and is in the rooms */
	lift: 6.8,
	foot: 8.05,
	floors: 9.9,
	rooms: 11
} as const;
/** the middle of July, whose heat is used later; the month the place comes to rest in */
export const JULY = 3.5, JANUARY = 9;
const START = 0.35;
/** how far along its way the warmth has to have come for all the houses to be warm (m, with what it takes to soak in) */
const WARM = 18;

/** how far the year has come. It stands almost still in October, with the sun on the lawn, and in January, with the houses warm */
export function monthAt(t: number): number {
	const { spring, low, set, frost, advent, winter } = BEAT;
	if (t <= spring) return START;
	if (t >= winter) return JANUARY;
	const at = [spring, low, set, frost, advent, winter], m = [START, 5.95, 6.3, 7.35, 8, JANUARY], v = [0, 0.3, 0.3, 0.6, 0.5, 0];
	const i = at.findIndex((x) => t < x) - 1, d = at[i + 1] - at[i], s = (t - at[i]) / d, r = 1 - s;
	return (1 + 2 * s) * r * r * m[i] + s * r * r * d * v[i] + s * s * (3 - 2 * s) * m[i + 1] - s * s * r * d * v[i + 1];
}

/** the snapshots of the store (from the first of May) on either side of a month, and how far it is between them */
const snap = (m: number): [number, number, number] => {
	const s = ((m - 1) * 2 + 2 * SNAPS) % SNAPS, i = Math.floor(s) % SNAPS;
	return [i, (i + 1) % SNAPS, s - Math.floor(s)];
};
const bytes = Uint8Array.from(atob(FIELD), (c) => c.charCodeAt(0));
const degrees = (b: number) => RANGE[0] + (b / 255) * (RANGE[1] - RANGE[0]);
/** the ground in the middle of the store, half way down (°C) */
export function coreAt(m: number): number {
	const [a, b, f] = snap(m), deep = (COVER + DEPTH / 2) / STEP[1], j = Math.floor(deep), g = deep - j;
	const of = (s: number) => mix(bytes[(s * DEEP + j) * ACROSS], bytes[(s * DEEP + j + 1) * ACROSS], g);
	return degrees(mix(of(a), of(b), f));
}
/** heat that goes into the store (kW; less than 0: that comes out of it) */
export const powerAt = (m: number) => {
	const [a, b, f] = snap(m);
	return mix(POWER[a], POWER[b], f);
};
/** the air outside (°C): 26 in July and August, -5 in January */
export const outsideAt = (m: number) => 10.5 + 15.5 * Math.cos((2 * Math.PI * (m - 3.6)) / 12);

/** The field, finer: a smooth surface through its points, for the picture to be read from. 0…1 of RANGE, r · depth · snapshot. */
export const FINE = [64, 72] as const;
async function fineField(turns: Turns): Promise<Float32Array> {
	const [w, h] = FINE, out = new Float32Array(w * h * SNAPS);
	const cubic = (p: number[], t: number) => p[1] + 0.5 * t * (p[2] - p[0] + t * (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3] + t * (3 * (p[1] - p[2]) + p[3] - p[0])));
	for (let s = 0; s < SNAPS; s++) {
		const at = (i: number, j: number) => bytes[(s * DEEP + Math.min(DEEP - 1, Math.max(0, j))) * ACROSS + Math.min(ACROSS - 1, Math.abs(i))] / 255;
		for (let y = 0; y < h; y++) {
			if (turns.due()) await turns.rest();
			for (let x = 0; x < w; x++) {
				const u = (x / (w - 1)) * (ACROSS - 1), v = (y / (h - 1)) * (DEEP - 1), i = Math.floor(u), j = Math.floor(v);
				out[(s * h + y) * w + x] = cubic([-1, 0, 1, 2].map((b) => cubic([-1, 0, 1, 2].map((a) => at(i + a, j + b)), u - i)), v - j);
			}
		}
	}
	return out;
}

// ── what is there ─────────────────────────────────────────────────────────────────────────────────────────────────

/** The front of a house: a wall that stands upright on a line of the ground. */
export type Front = {
	/** that line, from the axis of its first column to that of its last: x, z · x, z */
	line: [number, number, number, number];
	/** how many bays there are between them, and how much of the wall goes on before the first and after the last (bays) */
	bays: number;
	ends: [number, number];
	/** y of its foot, of the two floors over the lowest, and of the eaves */
	levels: [number, number, number, number];
	/** half the width of a column, along the line */
	half: number;
};
export type Earth = {
	fronts: Front[];
	/** the roofs on the plate, corner by corner (u, v) */
	roofs: [number, number][][];
};
export type EarthData = {
	/** the dots. In the ground: across, down, toward the back (m) · on the grass and the roofs: x, y, z · rank (0…1) */
	pos: Float32Array;
	/** how bright, how large, its own time · what it is (0 the ground, 1 the grass, 2 a roof, 3 the sun) */
	own: Float32Array;
	count: number;
	/** the dots of the houses: x, y, z, rank */
	wall: Float32Array;
	/** how far along the way of the warmth (m from the lawn) · how far off the concrete it lies (m) · where in its bay (-1…1) and in its storey (0 its floor … 1) */
	way: Float32Array;
	/** 0 concrete and what is next to it, 1 a room behind its window · its own chance · how light the photograph is there · house and storey */
	kind: Float32Array;
	walls: number;
	/** the lines. A leg of a borehole: across, toward the back (m), its ring, 0 down or 1 up, 2 one of those the columns stand on */
	pipes: Float32Array;
	many: number;
	/** where a drop of sun or a flake comes down: x, y, z · 1 on a roof */
	falls: Float32Array;
	drops: number;
	/** how warm the ground is (see FINE) */
	field: Float32Array;
};

/** `dots`: dots of the ground; `fine`: how far apart those of the houses are (of the height of the plate); `down`: how deep the
 *  ground goes on (m), where a view is so high that it is seen under the store. */
export async function buildEarth(e: Earth, plate: { aspect: number; horizon: number }, colour: Grid, depth: Grid, dots: number, fine: number, down: number, seed: number, turns = new Turns()): Promise<EarthData> {
	const rand = mulberry32(seed), pos: number[] = [], own: number[] = [];
	const put = (x: number, y: number, z: number, bright: number, size: number, what: number) => {
		pos.push(x, y, z, rand());
		own.push(bright, size, rand(), what);
	};
	// the ground: as many dots on every part of the view, each somewhere between the front of the store and its back
	// (fewer where nothing ever gets warm)
	const all = 46, deep = 30, side = Math.sqrt((2 * 26 * deep) / dots);
	for (let y = side / 2; y < Math.max(deep, down); y += side) {
		if (turns.due()) await turns.rest();
		for (let x = -all + side / 2; x < all; x += side) {
			if (y > deep && (Math.abs(x) > 26 || rand() > 0.5)) continue;
			const off = Math.hypot(x / (RIM + 2), y / (DEPTH + 3));
			if (rand() > mix(1, 0.34, smooth(0.95, 1.5, off)) && !(y < 2.6 && Math.abs(x) < 40)) continue;
			const s = rand();
			put(x + (rand() - 0.5) * side, y + (rand() - 0.5) * side, (rand() * 2 - 1) * RIM, 0.35 + 1.3 * s * s, 0.6 + 0.5 * rand(), 0);
		}
	}
	for (let i = 0; i < dots * 0.12; i++) {
		const z = 1.3 + 5 * rand();
		put((rand() * 2 - 1) * (0.62 * z + 0.3), GROUND + 0.002 + 0.005 * rand(), z, 0.4 + 0.6 * rand(), 0.6 + 0.4 * rand(), 1);
	}
	const zOf = (u: number, v: number) => {
		const o = (Math.min(depth.h - 1, Math.floor(v * depth.h)) * depth.w + Math.min(depth.w - 1, Math.max(0, Math.floor(u * depth.w)))) * 4;
		return Math.min(13, 0.5 / Math.max((depth.data[o] * 256 + depth.data[o + 1]) / 65535, 1e-4));
	};
	const falls: number[] = [];
	for (const r of e.roofs)
		for (let i = 0; i < dots * 0.05; i++) {
			const s = rand(), t = rand(), at = (k: 0 | 1) => (r[0][k] * (1 - s) + r[1][k] * s) * (1 - t) + (r[3][k] * (1 - s) + r[2][k] * s) * t, u = at(0), v = at(1), z = zOf(u, v);
			if (z > 9) continue;
			const p = [(u - 0.5) * plate.aspect * LENS_K * z, -(v - plate.horizon) * LENS_K * z, z];
			put(p[0], p[1], p[2], 0.5 + 0.5 * rand(), 0.66 + 0.4 * rand(), 2);
			if (i % 6 === 0) falls.push(...p, 1);
		}
	// what does not come down on a roof comes down on the lawn
	for (let i = falls.length / 4; i > 0; i--) {
		const z = 1.2 + 4.6 * rand();
		falls.push((rand() * 2 - 1) * (0.55 * z + 0.4), GROUND, z, 0);
	}
	// (mixed, for a share of them to be a share of every part)
	const order = Array.from({ length: falls.length / 4 }, (_, i) => i);
	for (let i = order.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[order[i], order[j]] = [order[j], order[i]];
	}
	// the sun: a disc of dots, laid like the seeds of a sunflower
	const disc = 300;
	for (let i = 0; i < disc; i++) {
		const r = Math.sqrt((i + 0.5) / disc), a = i * 2.399963;
		put(r * Math.cos(a), r * Math.sin(a), 0, 1, 1, 3);
	}

	// The fronts of the houses once more, dot by dot on the plate, finer than the photograph's own: each knows how far the
	// warmth has to go to it, up the nearest column and out along a floor.
	const wall: number[] = [], way: number[] = [], kind: number[] = [], ratio = plate.aspect * LENS_K;
	for (const [n, f] of e.fronts.entries()) {
		const [ax, az, bx, bz] = f.line, dx = (bx - ax) / f.bays, dz = (bz - az) / f.bays, pitch = Math.hypot(dx, dz), y = f.levels;
		const corner = (s: number) => [ax + dx * s, az + dz * s], us = [-f.ends[0], f.bays + f.ends[1]].map((s) => corner(s)[0] / corner(s)[1] / ratio + 0.5);
		for (let v = 0.3; v < 0.72; v += fine) {
			if (turns.due()) await turns.rest();
			for (let u = Math.max(0.001, Math.min(...us)); u < Math.min(0.999, Math.max(...us)); u += fine / plate.aspect) {
				const pu = u + ((rand() - 0.5) * 0.8 * fine) / plate.aspect, pv = v + (rand() - 0.5) * 0.8 * fine, tan = (pu - 0.5) * ratio;
				// where the ray of the dot meets the wall
				const s = (tan * az - ax) / (dx - tan * dz), z = az + dz * s, high = -(pv - plate.horizon) * LENS_K * z;
				if (!(s > -f.ends[0] && s < f.bays + f.ends[1]) || high < GROUND || high > y[3] + 0.026) continue;
				const col = Math.min(f.bays, Math.max(0, Math.round(s))), over = high < y[1] ? 0 : high < y[2] ? 1 : 2;
				const aside = Math.abs(s - col) * pitch, up = high - GROUND, low = high - y[over], top = y[over + 1] - high;
				// off the column, off the floor under it and the one over it (m)
				const c = Math.max(0, aside - f.half) / METRE;
				// (under the lowest floor there is only what the columns stand on)
				if (high < y[0] && c > 0.25) continue;
				const below = Math.max(0, low - 0.012) / METRE, above = Math.max(0, top - (over === 2 ? 0.024 : 0.012)) / METRE, off = Math.min(c, below, above);
				const far = off === c ? up / METRE : ((below < above ? y[over] : y[over + 1]) - GROUND) / METRE + 0.55 * (c + 0.3);
				const t = low / (y[over + 1] - y[over]), bay = 2 * (s - Math.floor(s)) - 1, b = s < 0 || s > f.bays ? 2 - Math.abs(bay) : bay, o = (Math.min(colour.h - 1, Math.floor(pv * colour.h)) * colour.w + Math.min(colour.w - 1, Math.floor(pu * colour.w))) * 4;
				const light = (0.2126 * colour.data[o] + 0.7152 * colour.data[o + 1] + 0.0722 * colour.data[o + 2]) / 255;
				// (a room goes from column to column and from its floor to its ceiling: its wall is seen through once it is warm)
				if ((s > 0 && s < f.bays && c > 0.06 && t > PANE[0] && t < PANE[1]) || off > 0.9) continue;
				wall.push(tan * z, high, z, rand());
				way.push(far, off, b, t);
				kind.push(0, rand(), light, n + 0.1 * over);
			}
		}
		// the rooms, in rows like a printed tint
		for (let i = 0; i < f.bays; i++)
			for (let over = 0; over < 3; over++) {
				const edge = (f.half + 0.06 * METRE) / pitch, [x0, z0] = corner(i + edge), [x1, z1] = corner(i + 1 - edge), tall = (y[over + 1] - y[over]) * (PANE[1] - PANE[0]);
				const many = Math.max(4, Math.round(Math.abs(x1 / z1 - x0 / z0) / LENS_K / (TINT * fine))), rows = Math.max(4, Math.round((2 * tall) / (z0 + z1) / LENS_K / (TINT * fine)));
				for (let b = 0; b < rows; b++)
					for (let a = 0; a < many; a++) {
						const s = i + edge + ((1 - 2 * edge) * (a + (b % 2 ? 0.75 : 0.25))) / many, t = mix(PANE[0], PANE[1], (b + 0.5) / rows), [x, z] = corner(s), at = x / z / ratio + 0.5;
						if (at < 0.001 || at > 0.999) continue;
						// (every other one of every other row last, where there is room for fewer)
						wall.push(x, y[over] + (y[over + 1] - y[over]) * t, z, ((a % 2) + 2 * (b % 2) + rand()) / 4);
						way.push((y[over] - GROUND) / METRE + 0.4, 0, 2 * (s - i) - 1, t);
						kind.push(1, rand(), 0, n + 0.1 * over);
					}
			}
	}

	// Five rings round the first borehole, in the pattern of a honeycomb. Seen from the lawn they stand in line behind one
	// another; the row through the middle is the one the columns of the houses stand on
	const pipes: number[] = [];
	for (let i = -RINGS; i <= RINGS; i++)
		for (let j = -RINGS; j <= RINGS; j++) {
			const ring = Math.max(Math.abs(i), Math.abs(j), Math.abs(i + j));
			if (ring > RINGS) continue;
			if (j === 0 && i !== 0) pipes.push(GAP * i, 0, ring, 2);
			else for (const leg of [0, 1]) pipes.push(GAP * (i + j / 2), GAP * j * Math.sqrt(0.75), ring, leg);
		}
	return {
		pos: Float32Array.from(pos),
		own: Float32Array.from(own),
		count: pos.length / 4,
		wall: Float32Array.from(wall),
		way: Float32Array.from(way),
		kind: Float32Array.from(kind),
		walls: wall.length / 4,
		pipes: Float32Array.from(pipes),
		many: pipes.length / 4,
		falls: Float32Array.from(order.flatMap((i) => falls.slice(i * 4, i * 4 + 4))),
		drops: order.length,
		field: await fineField(turns)
	};
}

// ── where it stands on a view, and how far it is ──────────────────────────────────────────────────────────────────

export type Lay = {
	w: number;
	h: number;
	/** the lens that shows the whole (CSS px) */
	f: number;
	shift: [number, number];
	/** x of the middle of the store, y of the ground over it (px of the view), px for a metre there */
	x: number;
	y: number;
	px: number;
	/** the sun: y in the height of summer, and as it lies on the lawn, its radius (px) */
	sun: [number, number, number];
	/** how many of the ground's dots it takes (0…1) */
	even: number;
	/** the view's size against the one the numbers were set for */
	k: number;
};

/** The houses stand on the line of the ground in the upper part of the view, the store right under them, as wide as they are
 *  (`page`: the head of the topic's own page, where the words run right across under it). */
export function layOf(w: number, h: number, kind: Kind, page = false): Lay {
	const door = kind === 'door', phone = kind === 'phone', low = page && kind === 'wide', head = door ? 0 : phone ? 56 : 64;
	const f = door ? Math.min(2.05 * w, 1.36 * h) : Math.max(0.99 * w, Math.min(phone ? 1.98 * w : 2.02 * w, low ? 1.62 * h : 1.77 * h));
	// (a roof's top stands about a sixth of the focal length over the ground's line)
	const line = door ? 0.46 * h : head + 0.172 * f + (phone ? 0.125 * h : low ? 0.01 * h : Math.min(56, 0.064 * h));
	const px = (f * METRE) / FAR, y = line + (f * LOW) / FAR, top = line - 0.144 * f, k = Math.min(1.2, Math.max(0.5, px / 23)), r = (door ? 24 : phone ? 22 : 34) * (door || phone ? 1 : k);
	return { w, h, f, shift: [0, line - h / 2], x: w / 2, y, px, sun: [mix(head, top, door ? 0.42 : phone ? 0.62 : 0.4), y - r, r], even: Math.min(1, (px / (phone ? 11 : door ? 13 : 19)) ** 2), k };
}
/** y of a depth under the lawn (m) */
export const yOf = (l: Lay, metres: number) => l.y + metres * l.px;

export type EarthState = {
	clock: number;
	/** the month the year has come to; the one the reader has asked for */
	now: number;
	asked?: number;
	/** how far the reader has the year in hand (0: it follows the clock, 1: the hand, and the heating the month), where the
	 *  hand has brought it, and how far the story was when it was asked for */
	hand: number;
	held: number;
	askedAt: number;
	/** how long the place has been seen (s) */
	run: number;
	lay: Lay;
	/** how far the view has gone down (0…1), how far the ground has opened, where the eye stands then */
	down: number;
	open: number;
	cam: [number, number, number];
	/** which snapshot of the store it is */
	snap: number;
	/** heat on its way: 1 all it can be, down into the ground, -1 up out of it */
	flow: number;
	/** the water as it comes to each ring, and as it leaves (°C) */
	water: number[];
	/** the sun in the sky: y of its middle (px of the view), its light, how high it stands in the year (0…1) */
	sun: [number, number, number];
	/** how much of the sun comes down, how much snow, how much of it lies */
	rain: number;
	snow: number;
	cover: number;
	/** the eye opens in the dark of the year, for the ground to be seen in its colours */
	eye: number;
	/** the air outside, the concrete and the rooms as they are with nobody heating them, and the rooms as they are heated (°C) */
	air: [number, number, number, number];
	/** how far the warmth has come along its way (m from the lawn), into the rooms (0…1), how much there is of it (0…1) */
	front: [number, number, number];
	/** the lights of the photograph: how bright over y, and under it, that y */
	hearth: [number, number, number];
};

/** `t`: how far its story has got (s); `run`: how long the place has been seen; `page`: the head of the topic's own page */
export function earthAt(was: EarthState | undefined, t: number, run: number, page: boolean, kind: Kind, w: number, h: number, cam: [number, number, number]): EarthState {
	const own = monthAt(t), dt = was ? run - was.run : 0, jump = !was || dt < 0 || dt > 0.5;
	// (who scrolls on, or back, hands the year over to the story again)
	const asked = jump || Math.abs(t - was.askedAt) > 0.35 ? undefined : was.asked, ease = 1 - Math.exp(-dt / 0.12);
	const near = jump ? 0 : was.hand + ((asked === undefined ? 0 : 1) - was.hand) * ease, hand = near < 0.002 ? 0 : near, held = jump || was.hand === 0 ? own : was.held + ((asked ?? was.held) - was.held) * ease;
	const now = mix(own, held, hand);
	const down = smoother(BEAT.down[0], BEAT.down[1], t), sway = 0.045 * Math.sin((run * 2 * Math.PI) / 23) * down;
	const lay = was?.lay.w === w && was.lay.h === h ? was.lay : layOf(w, h, kind, page);
	const high = 0.5 + 0.5 * Math.cos((2 * Math.PI * (now - 2.7)) / 12), [a, b, f] = snap(now), kw = powerAt(now), open = smooth(0.4, 0.94, down);
	const cold = smooth(6.6, 7.4, now) * (1 - smooth(10.7, 11.7, now)), out = outsideAt(now);
	// The sun goes up and down with the year: over the roofs in June, on the lawn in October, and from then on under it. (It
	// has come up out of the lawn as the view got there.)
	const over = (high - 0.36) / 0.64, rise = smoother(0.6, 2.2, t), stand = over > 0 ? mix(lay.sun[1], lay.sun[0], over ** 0.8) : lay.sun[1] - over * 14 * lay.px;
	// The houses: cooled to 18 °C in summer; with nobody heating them they would follow the air outside. The clock turns the
	// heating on, and the warmth goes its way up through them; with the year in hand they are as warm as the month has them
	const alone = smooth(6.3, 7.5, now) * (1 - smooth(11.4, 12.4, now)), need = smooth(6.5, 7.1, now) * (1 - smooth(11.5, 12, now));
	const { lift, foot, floors, rooms } = BEAT, far = t < foot ? mix(-DEPTH - 2, -0.6, smooth(lift, foot, t) ** 0.8) : t < foot + 0.3 ? mix(-0.6, 0.5, (t - foot) / 0.3) : mix(0.5, WARM, ((t - foot - 0.3) / (floors - foot - 0.3)) ** 1.15);
	return Object.assign(was ?? {}, {
		clock: t,
		now,
		asked,
		hand,
		held,
		askedAt: was?.askedAt ?? 0,
		run,
		lay,
		down,
		open,
		cam: [cam[0] + sway, cam[1] + (GROUND + LOW - cam[1]) * down, cam[2] * (1 - down)],
		snap: a + f,
		flow: Math.sign(kw) * smooth(1, 26, Math.abs(kw)),
		water: WATER[a].map((x, i) => mix(x, WATER[b][i], f)),
		sun: [mix(lay.sun[1] + 3.2 * lay.sun[2], stand, rise), open * mix(0.5, 1, smooth(0.2, 0.7, high)) * smooth(-0.32, -0.1, over), high],
		rain: open * smooth(0.3, 0.8, high) * smooth(0.9, 1.9, t),
		snow: open * cold,
		cover: open * smooth(6.9, 7.8, now) * (1 - smooth(10.5, 11.6, now)),
		eye: mix(0.92, 2, smooth(7.3, 8.9, now)) * mix(1, 1.45, 1 - smooth(1.2, 3, now)),
		air: [out, mix(mix(18, 20, smooth(5, 6.4, now)), out + 2.5, alone), mix(mix(26, 21, smooth(4.4, 6, now) + 1 - smooth(0.4, 1.8, now)), out + 3.5, alone), mix(26, 21, smooth(4.4, 6, now) + 1 - smooth(0.4, 1.8, now))],
		front: [mix(far, WARM, hand), mix(smooth(foot + 0.5, rooms, t), 1, hand), need],
		hearth: [mix(1, mix(0.1, 0.03, cold), smooth(0.3, 1.3, t)), mix(1, mix(0.1, 0.03, cold), smooth(0.3, 1.3, t)), 0]
	} satisfies EarthState);
}

// ── the shaders ───────────────────────────────────────────────────────────────────────────────────────────────────

const lit = /* glsl */ `
uniform highp sampler3D uField;   // the warmth of the ground: outward, down, through the year (0…1 of ${RANGE[0]}…${RANGE[1]} °C)
uniform float uSnap;
uniform float uOpen;              // how far the ground has opened
uniform vec4 uStore;              // x of its middle, y of the ground over it (px), px for a metre · how much heat is on its way: down into the ground, less than 0: up out of it
uniform vec4 uSun;                // x, y, radius (px) · its light
uniform float uEye;               // how far the eye has opened
uniform vec4 uWeather;            // sun that comes down · snow · how much of it lies · how high the sun stands in the year
uniform vec4 uAir;                // the air outside · the concrete and the rooms with nobody heating them · the rooms as they are heated (°C)
uniform vec3 uFront;              // how far the warmth has come along its way (m from the lawn) · into the rooms · how much there is of it
const float GROUND = ${GROUND};
const float RIM = ${RIM.toFixed(2)}, DEPTH = ${DEPTH.toFixed(1)}, COVER = ${COVER.toFixed(1)}, GAP = ${GAP.toFixed(1)};
// °C at so many metres outward and down
float warmth(float r, float d) {
	vec2 at = vec2(min(r / ${((ACROSS - 1) * STEP[0]).toFixed(1)}, 1.0), clamp(d / ${((DEEP - 1) * STEP[1]).toFixed(1)}, 0.0, 1.0));
	vec3 size = vec3(textureSize(uField, 0));
	float t = texture(uField, vec3((at * (size.xy - 1.0) + 0.5) / size.xy, (uSnap + 0.5) / size.z)).r;
	return mix(${RANGE[0].toFixed(1)}, ${RANGE[1].toFixed(1)}, t);
}
// One colour for one temperature, wherever it is met: ice, deep blue, slate, the dark, a dull ember, orange, amber
vec3 inkAt(float c) {
	// (dark at 14: one half of the scale is nothing to the other)
	if (c < 14.0) {
		vec3 a = mix(vec3(0.62, 0.81, 1.0), vec3(0.22, 0.42, 0.92), smoothstep(-5.0, 5.0, c));
		a = mix(a, vec3(0.18, 0.29, 0.54), smoothstep(5.0, 10.0, c));
		return mix(a, vec3(0.15, 0.075, 0.06), smoothstep(10.0, 14.0, c));
	}
	vec3 a = mix(vec3(0.15, 0.075, 0.06), vec3(0.63, 0.235, 0.085), smoothstep(14.0, 18.0, c));
	a = mix(a, vec3(0.94, 0.40, 0.12), smoothstep(18.0, 22.0, c));
	a = mix(a, vec3(1.0, 0.53, 0.17), smoothstep(22.0, 25.0, c));
	return mix(a, vec3(1.0, 0.71, 0.33), smoothstep(25.0, 30.0, c));
}
// and how much of it shows: the further from that dark, the more
float glowAt(float c) { return c < 14.0 ? 0.9 * pow(min((14.0 - c) / 19.0, 1.0), 0.7) : 1.05 * pow(min((c - 14.0) / 13.0, 1.0), 0.85); }
// long swells of light go with the heat, the whole way at once, from the bottom of a string to the eaves (m from the lawn)
float swell(float along) {
	float s = 0.5 + 0.5 * cos(6.2832 * (along / 17.0 + sign(uStore.w) * uTime * 0.3));
	return s * s * abs(uStore.w);
}
// the houses do not warm all at the same moment
float lag(float house) { return house < 0.5 ? 1.5 : house < 1.5 ? 0.0 : house < 2.5 ? 0.7 : 2.1; }
`;

/** The light itself, in one sheet: the glow of the sun, of the ground, and of the cold air. What is the same all over it is
 *  found at its corners. */
export const glowVert = /* glsl */ `#version 300 es
precision highp float;
uniform vec4 uSheet;       // x, y, width, height
uniform vec2 uRes;
uniform float uTime;
uniform float uAlpha;
${hushed}
${hushBox}
${lit}
out vec2 vAt;
flat out vec3 vCore;       // the light of the store in the dark round it
flat out vec3 vCold;       // that of the cold air
flat out vec3 vLift;       // that at the foot of a column
flat out vec3 vTone;       // that of the sun
void main() {
	toldIn();
	float core = warmth(2.5, COVER + 0.5 * DEPTH);
	vCore = inkAt(core) * glowAt(core) * uEye * uOpen;
	vCold = inkAt(uAir.x) * smoothstep(8.0, -4.0, uAir.x) * uOpen;
	vLift = inkAt(27.0) * uFront.z * (0.8 + 0.5 * swell(0.0)) * uOpen;
	vTone = mix(vec3(1.0, 0.56, 0.22), vec3(1.0, 0.70, 0.32), smoothstep(0.3, 0.7, uWeather.w)) * uSun.w;
	vAt = uSheet.xy + vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * uSheet.zw;
	gl_Position = vec4(vAt.x / uRes.x * 2.0 - 1.0, 1.0 - vAt.y / uRes.y * 2.0, 0.0, 1.0);
}
`;
export const glowFrag = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uNav;
uniform vec3 uGust;
float hash(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}
${wind}
${water}
${lit}
${hushedIn}
in vec2 vAt;
flat in vec3 vCore;
flat in vec3 vCold;
flat in vec3 vLift;
flat in vec3 vTone;
out vec4 o;
void main() {
	vec2 p = vAt, m = (p - uStore.xy) / uStore.z;
	vec3 light = vec3(0.0);
	float below = smoothstep(-0.15, 0.35, m.y);
	if (m.y > 0.0) {
		// the ground's own warmth
		float c = warmth(length(vec2(m.x, 3.0)), m.y);
		light += inkAt(c) * glowAt(c) * uEye * 0.40 * uOpen * smoothstep(0.0, 0.7, m.y);
		// (and its light in the dark round it, as the sun has it in the air)
		float far = max(length(vec2(m.x / RIM, m.y / (DEPTH + COVER))) - 0.86, 0.0);
		light += vCore * (0.12 * exp(-far * 5.0) + 0.05 * exp(-far * 1.6)) * smoothstep(0.0, 2.0, m.y);
	} else {
		// the cold of a winter night stands over the snow
		if (uAir.x < 8.0) light += vCold * (0.085 * exp(m.y / 9.0) + 0.03 * exp(m.y / 22.0));
	}
	// where a column stands on its string the heat pump lifts the warmth
	if (abs(m.y) < 3.0 && uFront.z > 0.0) {
		float x = abs(m.x), k = clamp(floor(x / GAP + 0.5), 1.0, 5.0), house = m.x < 0.0 ? 1.0 : 2.0, there = smoothstep(-1.2, 0.4, uFront.x - lag(house) * 0.5);
		vec2 d = vec2(x - k * GAP, (m.y + 0.35) * 0.72);
		// (no more than the concrete itself, or it is a lamp at its foot)
		light += vLift * there * (0.030 * exp(-dot(d, d) * 2.2) + 0.030 * exp(-length(d) * 1.1));
	}
	// the sun, and the air round it; what has gone under the lawn is the ground's
	if (uSun.w > 0.0) {
		float r = length((p - uSun.xy) / uSun.z), off = max(r - 1.0, 0.0);
		float air = dot(vec3(0.50, 0.17, 0.10), exp(-off * vec3(0.95, 0.28, 0.1)));
		light += vTone * (air * mix(0.85, 1.0, uWeather.w) * (1.0 - 0.5 * below) + 0.30 * (1.0 - smoothstep(0.90, 1.03, r)) * (1.0 - smoothstep(-0.10, 0.02, m.y)));
	}
	light *= uAlpha * quietIn(p) * calm(p) * (1.0 - 0.8 * (1.0 - smoothstep(uNav, uNav + 48.0, p.y)));
	// (so soft a light would show its steps)
	light += (hash(p + fract(uTime)) - 0.5) / 255.0 * step(0.004, max(light.r, light.b));
	o = vec4(max(light, 0.0), 0.0);
}
`;

/** The dots: of the ground, of the grass, of the roofs, of the sun. */
export const soilVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPos;
layout(location = 1) in vec4 aOwn;
uniform float uDot;
uniform float uGain;
uniform float uShare;
uniform float uEven;          // of the dots of the ground, where a metre of it is small: as many to a stretch of the view as elsewhere
${common}
${water}
${lit}
// The ground is one even field: the dark the name stands in must have no edge there
float spoken(vec2 p) {
	float d = length(max(abs(p - uText.xy) - uText.zw, 0.0)) / mix(76.0, 190.0, smoothstep(600.0, 1100.0, uRes.x));
	return 1.0 - 0.9 * uTextA * (1.0 - smoothstep(0.0, 1.0, d));
}

void main() {
	float what = aOwn.w, r = aOwn.z, al, core, near = 0.0;
	if (what < 2.5 && aPos.w > (what < 0.5 ? uShare * uEven : uShare)) { cull(); return; }
	vec3 col;
	vec2 scr;
	if (what < 0.5) {
		// (what stands further back lies a little higher: the eye is over the ground)
		scr = uStore.xy + aPos.xy * uStore.z * (1.0 - 0.0045 * aPos.z);
		if (scr.x < -20.0 || scr.x > uRes.x + 20.0 || scr.y > uRes.y + 20.0) { cull(); return; }
		float c = warmth(length(aPos.xz), aPos.y), g = glowAt(c) * uEye;
		// it breathes: long slow swells, each dot a little on its own
		float heave = 0.5 + 0.5 * sin(aPos.x * 0.21 + aPos.y * 0.17 - uTime * 0.55 + 1.3 * sin(aPos.z * 0.3 + uTime * 0.21));
		float ember = mix(0.84, 1.1, heave) * (0.86 + 0.14 * sin(uTime * (0.5 + r) + r * 60.0));
		vec3 rock = vec3(0.060, 0.062, 0.072) * aOwn.x * (1.0 - 0.7 * smoothstep(14.0, 33.0, aPos.y));
		// far down it comes nearer to the eye, larger and out of focus, in the light of the store: on a phone the words stand over it
		near = smoothstep(20.0, 46.0, aPos.y);
		if (near > 0.0) {
			float mid = warmth(2.5, COVER + 0.5 * DEPTH), under = exp(-aPos.x * aPos.x / 260.0);
			rock = rock * (1.0 - 0.5 * near) + inkAt(mid) * glowAt(mid) * uEye * (0.035 + 0.13 * under) * near * aOwn.x * mix(0.7, 1.2, heave);
		}
		col = rock + inkAt(c) * g * aOwn.x * ember * 0.86 * smoothstep(0.0, 0.7, aPos.y);
		// the houses at the sides have theirs through the ground right under the lawn, out from the store in winter and in to it in summer
		float side = abs(aPos.x) - RIM + 3.0;
		if (side > 0.0 && aPos.y < 2.6) {
			float come = uStore.w > 0.0 ? uStore.w * smoothstep(1.0, 1.4, uWeather.w + 0.6) : uFront.z * smoothstep(0.0, 5.0, uFront.x + 9.0 - side * 0.55);
			float warm = mix(19.0, 23.0, swell(-side * 0.8)), deep = (aPos.y - 0.9 - 0.3 * sin(aPos.x * 0.5)) / 0.62;
			col += inkAt(warm) * glowAt(warm) * come * smoothstep(0.0, 4.0, side) * exp(-deep * deep) * aOwn.x * 0.8;
		}
		al = uOpen * smoothstep(0.0, 0.5, aPos.y) * (1.0 - smoothstep(34.0, 45.0, abs(aPos.x)));
		core = uDot * aOwn.y * (0.72 + 0.42 * min(g, 1.0)) * (1.0 + near * (1.2 + 2.6 * r * r));
	} else if (what < 2.5) {
		vec3 q = aPos.xyz - uCam;
		if (q.z < 0.5) { cull(); return; }
		scr = toScreen(q);
		if (scr.x < -40.0 || scr.x > uRes.x + 40.0) { cull(); return; }
		if (what < 1.5) {
			// (seen from so low the ground is a line: it turns white with the snow, and takes the warmth that goes through it)
			col = mix(vec3(0.13, 0.17, 0.10) + vec3(0.12, 0.08, 0.02) * uWeather.x, vec3(0.86, 0.92, 1.0) * 0.46, uWeather.z) * aOwn.x;
			float x = abs((scr.x - uStore.x) / uStore.z), d = x - GAP * clamp(floor(x / GAP + 0.5), 1.0, 5.0);
			col = mix(col, inkAt(${LIFTED.toFixed(1)}) * aOwn.x, uFront.z * smoothstep(-1.5, 0.0, uFront.x) * exp(-d * d * 14.0));
			al = uOpen * 0.9;
		} else {
			// the panels take in the sun: a slow sheen goes over them; in winter they are white
			float sheen = 0.55 + 0.45 * sin(length(scr - uSun.xy) / uRes.y * 30.0 - uTime * 1.7 + r * 1.4);
			col = vec3(1.0, 0.66, 0.27) * uWeather.x * (0.34 + 0.62 * sheen * sheen) * aOwn.x + vec3(0.74, 0.83, 1.0) * uWeather.z * 0.42 * aOwn.x + vec3(0.13, 0.18, 0.29) * (1.0 - max(uWeather.x, uWeather.z)) * aOwn.x;
			al = 1.0;
		}
		core = uDot * aOwn.y;
	} else {
		scr = uSun.xy + aPos.xy * uSun.z;
		// (it sets behind the lawn; what it leaves in the ground is the ground's own light)
		float out2 = dot(aPos.xy, aPos.xy);
		col = mix(vec3(1.0, 0.74, 0.40), vec3(1.0, 0.80, 0.48), smoothstep(0.3, 0.7, uWeather.w)) * mix(1.0, 0.8, out2);
		al = uSun.w * (1.0 - smoothstep(-0.12, 0.02, (scr.y - uStore.y) / uStore.z));
		core = uSun.z * mix(0.118, 0.052, out2 * out2);
	}
	al *= uAlpha * quiet(scr);
	if (what < 0.5) al *= spoken(scr);
	if (al <= 0.002) { cull(); return; }
	finish(scr, max(core, 0.8), near, col * uGain, al, what < 0.5 ? 0.0 : 1.0);
}
`;

/** The houses, dot by dot: the concrete the warmth goes through, what is next to it, and the rooms behind their windows. */
export const concreteVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPos;
layout(location = 1) in vec4 aWay;
layout(location = 2) in vec4 aKind;
uniform float uDot;
uniform float uGain;
uniform float uShare;
${common}
${water}
${lit}

void main() {
	if (aPos.w > uShare) { cull(); return; }
	vec3 q = aPos.xyz - uCam;
	if (q.z < 0.5) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -20.0 || scr.x > uRes.x + 20.0) { cull(); return; }
	float r = aKind.y, r2 = fract(r * 57.31), house = floor(aKind.w + 0.05), storey = floor((aKind.w - house) * 10.0 + 0.5), late = lag(house), c, k, core = uDot * (0.62 + 0.3 * r2);
	bool filling = uStore.w > 0.0;
	if (aKind.x < 0.5) {
		// Concrete. Outside it stays as cold as the night. The warmth comes up inside the columns and goes out along the floors
		float along = aWay.x, off = aWay.y, side = abs(aWay.z), slab = 1.0 - smoothstep(0.72, 0.8, side), near = exp(-off / mix(0.2, 0.26, slab)), wave = swell(along);
		float past = uFront.x - along - late - off * 3.0 - 0.9 * (r - 0.5), come = uFront.z * smoothstep(0.0, 2.6, past / 2.0);
		k = near * (0.6 + 1.6 * aKind.z) * (0.45 + 0.9 * r2);
		if (filling) {
			// (in summer it is cool, and what it has taken from the rooms and the roof runs down it)
			c = uAir.y + 8.0 * wave * near;
			k *= (0.42 + 0.5 * wave) * (c < 14.0 ? 0.42 : 0.6);
		} else {
			// (the floor over the topmost rooms is the roof's: nothing warms it)
			float flat1 = slab * step(min(abs(aWay.w), abs(1.0 - aWay.w)), 0.056) * step(along, 7.4), inner = 1.0 - smoothstep(0.03, 0.12, abs(1.0 - side));
			// (the water comes up in pipes within the columns and runs through the floors: they are what is brightest)
			float w = come * max(flat1, inner * step(along, 6.4) * mix(1.0, 0.45 + 0.55 * wave, smoothstep(2.0, 8.0, past)));
			c = w > 0.02 ? ${LIFTED.toFixed(1)} : uAir.y;
			k = w > 0.02 ? w * (0.8 + 0.92 * r2) * (0.85 + 0.4 * wave) : k * (c < 14.0 ? 0.34 : 0.78) * mix(1.0, 0.62, come);
		}
	} else {
		// A room. With nobody heating it there is frost on its window; as it gets warm its wall is seen through, and the warmth
		// stands in it like a printed tint, thick over the floor and thin under the ceiling, with slow swells going up through it
		float b = aWay.z, t = aWay.w, n = 0.5 + 0.5 * sin(b * 3.3 + house * 2.1 + storey * 1.3 + 1.6 * sin(t * 4.6 - uTime * 0.52 + b * 1.9) + uTime * 0.17);
		float come = uFront.z * smoothstep(0.0, 0.42, uFront.y * 1.75 - 0.24 * storey - 0.11 * late - 0.5 * t - 0.04 * r2);
		if (come > 0.0 && !filling) {
			float high = (t - ${PANE[0]}) / ${(PANE[1] - PANE[0]).toFixed(2)}, rise = 0.5 + 0.5 * sin(6.2832 * (high * 0.8 - uTime * 0.11) + b * 0.8 + house * 2.1 + storey * 1.3);
			float full = (1.0 - smoothstep(0.0, 0.84, high)) * (0.84 + 0.26 * rise);
			if (full < 0.06) { cull(); return; }
			c = mix(uAir.z, uAir.w + 4.5 * exp(-high * 3.0), come);
			core = uDot * ${TINT.toFixed(1)} * mix(0.22, 1.0, full) * mix(0.5, 1.0, come);
			k = c < 14.0 ? 0.0 : mix(0.28, 0.5, full);
		} else {
			// (the glass: between the panels over and under it, and in three panes)
			float glass = step(storey < 0.5 ? 0.05 : 0.25, t) * step(t, 0.77) * step(0.035, abs(b + 0.42)) * step(0.035, abs(b - 0.46)) * step(abs(b), 0.687);
			float edge = max(abs(b), abs(t - 0.5) * 1.9), ice = mix(0.22, 1.0, smoothstep(0.35, 1.0, edge + 0.3 * (r2 - 0.5)));
			c = uAir.z;
			k = glass * (c < 14.0 ? 0.36 * ice * (0.4 + r2) : (0.42 + 0.4 * n) * 0.42 * mix(0.4, 1.2, t) * (0.65 + 0.45 * r2));
		}
	}
	vec3 col = inkAt(c) * glowAt(c) * k;
	// (what is neither warm nor cold still stands there in the light of the night)
	if (aKind.x < 0.5) col += vec3(0.085, 0.115, 0.18) * exp(-aWay.y / 0.24) * (0.5 + 0.8 * r2) * (1.0 - 0.45 * smoothstep(14.0, 18.0, c));
	float al = uOpen * uAlpha * quiet(scr);
	if (al * max(col.r, col.b) <= 0.004) { cull(); return; }
	finish(scr, max(core, 0.8), 0.0, col * uGain, al, 1.0);
}
`;

/** The strings: down a borehole and up again; those the columns stand on have their light go on up the column. */
export const pipeVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPipe;
uniform float uWide;          // width of a line (CSS px)
uniform float uAura;          // 1: the light round it
uniform float uTemp[7];       // the water as it comes to each ring, and as it leaves (°C)
${common}
${water}
${lit}
out float vAcross;
out float vHalf;
void main() {
	vSoft = 0.0; vPx = 1.0; vAcross = 0.0; vHalf = 1.0; vAlpha = 0.0; vCol = vec3(0.0);
	gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
	if (uOpen <= 0.0) return;
	bool stands = aPipe.w > 1.5, filling = uStore.w > 0.0;
	// (the two legs of a borehole, a hand apart, have one light round them: a little wider than each had, and as bright as both)
	if (uAura > 0.5 && aPipe.w > 0.5 && !stands) return;
	float s = float(gl_VertexID >> 1) / ${PIPE}.0, edge = float(gl_VertexID & 1) * 2.0 - 1.0, wide = uWide, ring = aPipe.z;
	float bottom = -COVER - DEPTH * sqrt(1.0 - pow(ring * GAP / ${BOWL.toFixed(1)}, 2.0)), along = mix(bottom, stands ? ${(3 * STOREY).toFixed(2)} : 0.0, s), scale = 1.0 - 0.0045 * aPipe.y;
	vec2 at = uStore.xy + vec2(aPipe.x * scale + (stands || uAura > 0.5 ? 0.0 : (aPipe.w - 0.5) * 0.17), -along * scale) * uStore.z;
	float own = warmth(length(aPipe.xy), -along), wave = swell(along), house = aPipe.x < 0.0 ? 1.0 : 2.0, a, c;
	// (how far the warmth has come up it)
	float come = filling ? 1.0 : uFront.z * smoothstep(0.0, 3.0, uFront.x - along);
	if (along < 0.0) {
		// the water brings its warmth down; what comes up is the ground's own
		c = filling ? uTemp[int(ring + 0.5)] : own;
		float still = (stands ? 0.16 : 0.055) * (0.4 + 0.6 * glowAt(own)), crest = filling ? 0.0 : come * (1.0 - come) * 4.0 * step(uFront.x, 17.5);
		a = still + come * ((stands ? 0.9 : 0.24) * wave + (stands ? 0.4 : 0.12) * crest + (stands && !filling ? 0.16 : 0.0)) * mix(0.55, 1.0, glowAt(c));
		if (!filling) a *= 0.75;
		if (stands) wide *= 1.5;
		a *= smoothstep(0.0, 0.06, s) * (stands ? 1.0 : smoothstep(0.0, -2.2, along) * mix(0.62, 1.0, 0.5 - aPipe.y / (2.0 * RIM)));
		if (uAura > 0.5) { wide = (stands ? 1.5 : 1.584) * uStore.z; a = (filling ? 1.0 : 0.62) * (stands ? 0.2 : 0.0852) * come * (0.25 + wave) * smoothstep(0.0, 0.1, s); }
	} else {
		float shine = filling ? wave : uFront.z * smoothstep(0.0, 2.6, uFront.x - along - lag(house)) * (0.62 + 0.5 * wave);
		c = filling ? 25.0 : mix(${LIFTED.toFixed(1)}, 26.0, along / 7.0);
		if (uAura > 0.5) wide = (stands ? 1.5 : 1.584) * uStore.z;
		a = uAura > 0.5 ? (filling ? 0.06 : 0.09) * (stands ? 1.0 : 1.894) * shine : 0.0;
	}
	vHalf = 0.5 * wide * uDpr;
	vAcross = edge * (vHalf + 1.0);
	at.x += edge * (0.5 * wide + 1.0 / uDpr);
	vCol = inkAt(c);
	vAlpha = a * uOpen * uAlpha * quiet(at) * calm(at);
	gl_Position = vec4(at.x / uRes.x * 2.0 - 1.0, 1.0 - at.y / uRes.y * 2.0, 0.0, 1.0);
}
`;
export const pipeFrag = /* glsl */ `#version 300 es
precision highp float;
in vec3 vCol;
in float vAlpha;
in float vSoft;
in float vPx;
in float vAcross;
in float vHalf;
uniform float uAura;
out vec4 o;
void main() {
	float d = vAcross / vHalf, a = vAlpha * (uAura > 0.5 ? exp(-d * d * 4.5) - 0.011 : clamp(vHalf + 0.5 - abs(vAcross), 0.0, 1.0));
	if (a <= 0.0008) discard;
	o = vec4(vCol * a, 0.0);
}
`;

/** What comes down: in summer the sun, in winter snow. Each falls toward its own place on a roof or on the lawn. */
export const rainVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aTo;
uniform float uSnows;         // 1: flakes, 0: light
uniform float uSize;
${common}
${water}
${lit}
out vec2 vIn;
out vec2 vBox;
void main() {
	vSoft = 0.0; vPx = 1.0; vAlpha = 0.0; vCol = vec3(0.0); vIn = vec2(0.0); vBox = vec2(1.0);
	gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
	float id = float(gl_InstanceID), r1 = hash(vec2(id * 0.731, 1.3)), r2 = hash(vec2(id * 0.517, 7.1)), r3 = hash(vec2(id * 0.913, 3.7));
	float much = uSnows > 0.5 ? uWeather.y : uWeather.x;
	if (uSnows < 0.5) much *= 0.25;
	if (r3 > much) return;
	vec3 q = aTo.xyz - uCam;
	if (q.z < 0.5) return;
	vec2 to = toScreen(q), dir, at;
	if (uSnows > 0.5 && (to.x < -60.0 || to.x > uRes.x + 60.0)) return;
	float near = clamp(3.0 / q.z, 0.4, 1.6), longer, wide, al;
	vec3 col;
	if (uSnows < 0.5) {
		// Light: it goes out all round the sun, as evenly as the dots lie on its disc, and ends in the air or on the lawn
		float turn = 6.2832 * fract(id * 0.618034), from = 1.45 * uSun.z, reach = mix(2.4, 7.0, r1 * r1) * uSun.z;
		dir = vec2(cos(turn), sin(turn));
		if (dir.y > 0.0) reach = min(reach, (uStore.y - uSun.y) / max(dir.y, 0.001) - from);
		if (reach < 0.4 * uSun.z) return;
		float s = fract(uTime * (22.0 + 16.0 * r1) * uSize / reach + r2 * 37.0), far = reach * s;
		at = uSun.xy + dir * (from + far);
		longer = min(mix(24.0, 84.0, r1) * uSize, far + 1.0);
		wide = 1.1;
		al = 0.46 * exp(-far / (3.2 * uSun.z)) * smoothstep(0.0, 0.2, s) * (1.0 - smoothstep(0.7, 1.0, s));
		col = vec3(1.0, 0.74, 0.36);
	} else {
		float high = to.y + 30.0, s = fract(uTime * (0.075 + 0.045 * r1) * near + r2 * 37.0);
		at = vec2(to.x + (1.0 - s) * 46.0 * uSize + 9.0 * sin(uTime * (0.5 + 0.5 * r2) + r2 * 40.0), to.y - high * (1.0 - s));
		dir = vec2(0.0, 1.0);
		wide = mix(1.6, 3.6, r1 * r1 * r1) * near;
		longer = wide * 1.35;
		al = 0.85 * smoothstep(1.0, 0.985, s);
		col = vec3(0.84, 0.90, 1.0);
	}
	vec2 side = vec2(-dir.y, dir.x), corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
	vBox = vec2(wide, longer) * 0.5 + 1.0;
	vIn = corner * vBox;
	at += side * vIn.x + dir * (vIn.y - (uSnows < 0.5 ? longer * 0.5 : 0.0));
	vCol = col;
	vAlpha = al * uOpen * uAlpha * smoothstep(0.0, uSnows > 0.5 ? 0.2 : 0.05, much - r3) * quiet(at) * calm(at) * (1.0 - 0.8 * (1.0 - smoothstep(uNav, uNav + 48.0, at.y)));
	gl_Position = vec4(at.x / uRes.x * 2.0 - 1.0, 1.0 - at.y / uRes.y * 2.0, 0.0, 1.0);
}
`;
export const rainFrag = /* glsl */ `#version 300 es
precision highp float;
in vec3 vCol;
in float vAlpha;
in float vSoft;
in float vPx;
in vec2 vIn;
in vec2 vBox;
uniform float uSnows;
out vec4 o;
void main() {
	vec2 d = vIn / vBox;
	// (light is drawn out into a line that is brightest at its head)
	float a = uSnows > 0.5 ? 1.0 - smoothstep(0.55, 1.0, length(d)) : (1.0 - smoothstep(0.35, 1.0, abs(d.x))) * smoothstep(-1.0, 0.8, d.y) * (1.0 - smoothstep(0.86, 1.0, d.y));
	a *= vAlpha;
	if (a <= 0.002) discard;
	o = vec4(vCol * a, 0.0);
}
`;
