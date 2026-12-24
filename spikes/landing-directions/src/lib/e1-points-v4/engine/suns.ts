// The second place, told anew: a building that practises ten thousand days before its first morning.
//
// A new building stands at the water's edge, dark: it has no days of its own yet. The buildings around it have years of
// them. Their light rises, runs together through a network of layers and goes into the new one, which can now imagine a
// day. That night it practises. A silver sun rises over it, crosses the sky and leaves its way there; then another, on
// another day of the year; soon there are hundreds at a time, and their ways close into a dome, as on the photographs
// that are left open to the sun for months. Then the morning comes, with the one sun that is real, in gold.
//
// The sky is the real one of the lab's city (35.15° north, seen towards the south: up on the left, down on the right). A
// storey of the building is one of its days of practice, from the first at the foot to the ten-thousandth under the roof,
// and of its eight windows as many are lit as the share of the time that is comfortable after so much practice.
import { face } from './building.js';
import { mulberry32 } from './cloud.js';
import { clamp, mix, smooth, smoother } from './ease.js';
import { learned } from './learned.js';
import type { Kind } from './places.js';
import { common, wind } from './shaders.js';
import { water } from './water.js';

// ── the hours ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** When (s of the story, which the scroll tells) what happens: the photograph goes and the town stands · the neighbours give their light, and it has arrived · the
 *  first day of practice begins, and the last · the real sun comes up, and has come to where it slows down · the number stands */
export const BEAT = { fade: 0.05, stand: 0.05, give: 1.1, taken: 3.9, first: 4.2, last: 8.7, dawn: 9.3, high: 12, told: 11 };
/** how long (s) the first sun is on its way, and the last ones */
const FLIGHT: [number, number] = [1.45, 0.95];
/** days of practice */
export const DAYS = learned.practiceDays;

/** a number of days on the line from the first (0) to the last (1): each step of it is so many times as many */
export const lineOf = (days: number) => Math.log(Math.max(1, days)) / Math.log(DAYS);
export const daysOf = (q: number) => Math.exp(clamp(q) * Math.log(DAYS));
/** when a day of practice begins: the first few one after the other, then more and more at once */
const HURRY = 0.6;
const beginAt = (q: number) => BEAT.first + (BEAT.last - BEAT.first) * q ** HURRY;
const flightOf = (q: number) => mix(FLIGHT[0], FLIGHT[1], smooth(0, 0.6, q));
/** how far the practice has come, on that line */
export const practisedAt = (t: number) => clamp((t - BEAT.first) / (BEAT.last - BEAT.first)) ** (1 / HURRY);

// ── the sky ───────────────────────────────────────────────────────────────────────────────────────────────────────

const RAD = Math.PI / 180;
const LAT = 35.15 * RAD;
/** how far north of the equator the sun stands on a day of the year (radians), and how far ahead of the clock it is (as an angle) */
export const northOf = (day: number) => 23.44 * RAD * Math.sin((2 * Math.PI * (284 + day)) / 365);
const aheadOf = (day: number) => {
	const b = (2 * Math.PI * (day - 81)) / 364;
	return (9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)) * 0.25 * RAD;
};
/** the angle the sun has turned through between its rise and noon */
const riseOf = (north: number) => Math.acos(Math.min(1, Math.max(-1, -Math.tan(LAT) * Math.tan(north))));
/** the real day: the eleventh of April */
const REAL = northOf(101);

/** the first days, each on another height of the sky; the others fall where they may */
const FIRST = [222, 338, 170, 66, 300, 134, 28, 258, 355, 196, 88, 312];
/** The days whose ways are drawn: a few hundred stand for the ten thousand, as the sun has only 183 ways to go. For each:
 *  0 how far north, when it begins, how long it flies, where on the line of days · 1 how far ahead of the clock, how clouded, how
 *  bright, seed */
export function daysFor(many: number): Float32Array {
	const rand = mulberry32(41), out = new Float32Array(many * 8), lone = FIRST.length, q0 = lineOf(lone);
	for (let k = 0; k < many; k++) {
		// (as many more in every step of the line as there are days in it)
		const q = k < lone ? lineOf(k + 1) : q0 + (1 - q0) * (Math.log((k + 1) / lone) / Math.log(many / lone));
		const day = k < lone ? FIRST[k] : rand() * 365, r = rand(), c = rand(), seed = rand();
		out.set([northOf(day), beginAt(q) + (k < lone ? 0 : 0.05 * rand()), flightOf(q), q], k * 4);
		out.set([aheadOf(day), k === 0 ? 0.12 : k < 5 ? 0.3 * c : c * c * 0.85, k < 5 ? 0.8 : r, seed], (many + k) * 4);
	}
	return out;
}

// ── where everything stands on a view ─────────────────────────────────────────────────────────────────────────────

type House = {
	/** x of its left end, its width and height, how far back it stands (0 in front), storeys and windows side by side, look */
	x: number;
	w: number;
	h: number;
	back: number;
	rows: number;
	cols: number;
	look: number;
	seed: number;
	/** its top storeys are narrower: how many, and from which window to which */
	set: [rows: number, from: number, to: number];
};
export type Lay = {
	w: number;
	h: number;
	/** the view's size against the one the numbers were set for */
	k: number;
	/** y of the water's far edge */
	water: number;
	/** x of the new building's middle, and the radius of the sky round it */
	mid: number;
	round: number;
	/** from how many of those radii away the sky is seen: it opens toward the eye */
	off: number;
	/** the new building: x, y of its roof, width and height, a window's lot */
	tower: { x: number; y: number; w: number; h: number; bay: number; floor: number };
	houses: House[];
	/** the angle before noon at which the real sun slows down */
	halt: number;
	kind: Kind;
};
export const STOREYS = 16, BAYS = 8;
/** the wall over its topmost windows, in storeys */
const CROWN = 0.55;

const lays = new Map<string, Lay>();
export function layOf(w: number, h: number, kind: Kind, head = false): Lay {
	const key = `${w} ${h} ${kind} ${head}`, had = lays.get(key);
	if (had) return had;
	const door = kind === 'door', phone = kind === 'phone', top = door ? 0 : w <= 900 ? 56 : 64;
	const water = Math.round(h * (door ? (h > 1.8 * w ? 0.67 : 0.74) : phone ? 0.6 : 0.685));
	const mid = w / 2;
	// the dome stands under the head line; on a view taller than wide its sides go out of the picture
	const high = (water - top - (door ? 0.05 * h : phone ? 0.155 * h : 0.018 * h)) / 0.905;
	const round = door ? Math.min(high, (h > 1.8 * w ? 1.12 : 0.98) * w) : phone ? Math.min(high, 1.12 * w) : Math.min(high, 0.62 * w);
	const th = round * (door ? 0.62 : phone ? 0.59 : 0.69), tw = Math.min(th * 0.565, w * (door ? 0.4 : 0.34));
	const bay = tw / BAYS, floor = th / (STOREYS + CROWN);
	const lay: Lay = {
		w,
		h,
		k: door ? Math.max(0.4, th / 340) : Math.min(1.25, Math.max(0.45, h / 900)),
		water,
		mid,
		round,
		off: 2.4,
		tower: { x: mid - tw / 2, y: water - th, w: tw, h: th, bay, floor },
		houses: [],
		halt: (door || phone ? 21 : 45) * RAD,
		kind
	};
	// The neighbours, two deep on either side, lower than half of it. They are lowest where the ways of the suns come down to the
	// water, and leave a gap for those of the summer: there the dome closes with what the water has of it.
	const rand = mulberry32(door ? 12 : phone ? 9 : 14), size = th / 410;
	for (const side of [-1, 1]) {
		for (const back of [1, 0]) {
			let from = tw / 2 + (door || phone ? 12 : back ? 66 : 84) * size;
			const many = door || phone ? (back ? 2 : 3) : back ? 5 : 6, room = (w / 2 - from) / many;
			for (let i = 0; i < many || from < w / 2; i++) {
				if (kind === 'wide' && from > 0.99 * round && from < 1.09 * round) from = 1.09 * round;
				const full = Math.max(room * (0.66 + 0.6 * rand()), 30 * size), d = (from + full / 2) / round;
				const low = kind === 'wide' ? smooth(0.42, 0.62, d) * (1 - smooth(1.08, 1.16, d)) : 0;
				const tall = (back ? mix(mix(132, 206, rand()), mix(64, 104, rand()), low) : mix(mix(74, 150, rand()), mix(40, 74, rand()), low)) * size * (i === 0 ? 0.8 : 1);
				const lot = (back ? 12.5 : 15.5) * size * (0.9 + 0.25 * rand()), rows = Math.max(3, Math.round(tall / lot)), cols = Math.max(2, Math.round(full / (lot * 1.16)));
				const wd = full - (back ? 9 : 5) * size * rand(), top = rand() < 0.55 && rows > 4 && cols > 3 ? 1 + Math.floor(rand() * Math.min(4, rows / 2.4)) : 0, a = Math.floor(rand() * (cols * 0.45)), b = Math.min(cols, a + Math.max(2, Math.round(cols * (0.4 + 0.25 * rand()))));
				lay.houses.push({ x: side < 0 ? mid - from - wd : mid + from, w: wd, h: rows * lot, back, rows, cols, look: Math.floor(rand() * 5), seed: Math.floor(rand() * 9000), set: [top, a, b] });
				from += full;
			}
		}
	}
	if (lays.size > 24) lays.clear();
	lays.set(key, lay);
	return lay;
}

/** Where the sun stands on the view: so far turned from noon, so far north. */
export function sunAt(l: Lay, turned: number, north = REAL): [x: number, y: number] {
	const x = Math.cos(north) * Math.sin(turned), y = Math.sin(LAT) * Math.sin(north) + Math.cos(LAT) * Math.cos(north) * Math.cos(turned), z = Math.sin(LAT) * Math.cos(north) * Math.cos(turned) - Math.cos(LAT) * Math.sin(north);
	const near = l.off / (l.off + z);
	return [l.mid + l.round * x * near, l.water - l.round * y * near];
}
/** y of the dome's outer edge over a point of the view, left of its middle. */
export function edgeAt(l: Lay, x: number): number {
	const north = 23.44 * RAD, rise = riseOf(north);
	for (let i = 0; i <= 48; i++) {
		const p = sunAt(l, -rise * (1 - i / 48), north);
		if (p[0] >= x) return p[1];
	}
	return l.water - l.round;
}
/** How far the real sun has turned at a time of the story; `rest`: how long that has been over (the sun goes on, slowly). */
export function turnedAt(l: Lay, t: number, rest = 0): number {
	const rise = -riseOf(REAL) - 0.01, q = clamp((t - BEAT.dawn) / (BEAT.high - BEAT.dawn));
	// (it looks over the roofs slowly, then goes up)
	const on = mix(q * q * (3 - 2 * q), 1 - (1 - q) ** 2.2, 0.8 * q);
	return mix(rise, -l.halt, on) + 0.32 * (1 - Math.exp(-rest / 60));
}

// ── the network ───────────────────────────────────────────────────────────────────────────────────────────────────

/** The table the shaders read it from: so many columns, and rows of four numbers for
 *  0, 1 its lines: x, y and the way they set out in, at either end · 2 layer, side, seed, strength · 3 its nodes: x, y, layer, size
 *  4 the ways of the light: the line it takes in each of the three layers, seed · 5 the house it comes from: x, y, w, h */
export const COLS = 256, ROWS = 6;
export const WAYS = 128;
export type Net = { table: Float32Array; lines: number; nodes: number };

/** `run`: how long the place has been seen (it sways a little all the while) */
export function netOf(l: Lay, run: number, table: Float32Array): Net {
	const rand = mulberry32(31), put = (row: number, i: number, a: number, b: number, c: number, d: number) => table.set([a, b, c, d], (row * COLS + i) * 4);
	const { mid, water: foot, tower, w, kind } = l, size = tower.h / 410, slim = kind !== 'wide';
	const crown: [number, number] = [mid, tower.y - 26 * size];
	let lines = 0, nodes = 0, ways = 0;
	const sway = (i: number, f: number) => [Math.sin(run * 0.31 + i * 2.1 + f) * 2.4 * size, Math.sin(run * 0.24 + i * 1.3 + f * 2) * 2.8 * size];
	type P = { x: number; y: number; line?: number };
	for (const side of [-1, 1]) {
		const half = w / 2 - tower.w / 2;
		/** a layer hangs from the roof of the new building down toward the edge of the view, as the cable of a bridge does */
		const layer = (many: number, from: number, to: number, low: number, high: number, f: number): P[] =>
			Array.from({ length: many }, (_, i) => {
				const q = many > 1 ? i / (many - 1) : 0.5, s = sway(i + f * 7, f);
				return { x: mid + side * (tower.w / 2 + half * mix(from, to, q)) + s[0], y: foot - tower.h * mix(high, low, 1 - (1 - q) ** 1.6) + s[1] };
			});
		const ones = layer(slim ? 4 : 6, 0.2, slim ? 1.02 : 1.0, 0.7, 0.82, 1), twos = layer(3, 0.13, slim ? 0.8 : 0.62, 0.93, 1.03, 2);
		const roofs = l.houses.filter((h) => (h.x + h.w / 2 - mid) * side > 0).sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid)).map((h) => ({ x: Math.min(w - 6, Math.max(6, h.x + h.w / 2)), y: foot - h.h - 9 * size, h }));
		const link = (a: P, b: P, la: number, sa: [number, number], sb: [number, number], k: number) => {
			if (lines >= COLS) return -1;
			const d = Math.hypot(b.x - a.x, b.y - a.y);
			put(0, lines, a.x, a.y, sa[0] * d, sa[1] * d);
			put(1, lines, b.x, b.y, sb[0] * d, sb[1] * d);
			put(2, lines, la, side, rand(), k);
			return lines++;
		};
		const inward = -side, near = (from: P, to: P[], many: number) => to.map((p, i) => ({ p, i, d: Math.abs(p.x - from.x - inward * 40 * size) })).sort((a, b) => a.d - b.d).slice(0, many);
		const up1: { from: number; to: number; line: number }[] = [], up2: { from: number; to: number; line: number }[] = [], up3: number[] = [];
		roofs.forEach((r, i) => near(r, ones, 3).forEach(({ p, i: j }, n) => up1.push({ from: i, to: j, line: link(r, p, 0, [0, -1.0], [inward * 0.75, -0.55], n ? 0.6 : 1) })));
		ones.forEach((a, i) => twos.forEach((b, j) => up2.push({ from: i, to: j, line: link(a, b, 1, [inward * 0.9, -0.35], [inward * 0.95, -0.2], 1) })));
		twos.forEach((a, i) => (up3[i] = link(a, { x: crown[0], y: crown[1] }, 2, [inward * 0.95, -0.3], [inward * 0.45, 0.75], 1)));
		for (const r of roofs) put(3, nodes++, r.x, r.y, 0, 2.1);
		for (const p of ones) put(3, nodes++, p.x, p.y, 1, 3.5);
		for (const p of twos) put(3, nodes++, p.x, p.y, 2, 4.6);
		for (let i = 0; i < WAYS / 2; i++) {
			const h = Math.floor(rand() * roofs.length), all = up1.filter((e) => e.from === h), a = all[Math.floor(rand() ** 1.5 * all.length)], b = up2.filter((e) => e.from === a.to)[Math.floor(rand() * twos.length)], { h: house } = roofs[h];
			put(4, ways, a.line, b.line, up3[b.to], rand());
			put(5, ways++, house.x, foot - house.h, house.w, house.h);
		}
	}
	put(3, nodes++, crown[0], crown[1], 3, 6.4);
	return { table, lines, nodes };
}

// ── the town ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** floats kept for each piece of a house, and the most pieces a view has */
export const PIECE = 28;
export const PIECES = 3600;

export type SunsState = {
	/** how far the story has got, how long the place has been seen, and how long the story has been over (s) */
	clock: number;
	run: number;
	rest: number;
	/** how far the practice has come (on the line of days); where a reader has put it, and how far the story was then */
	at: number;
	asked?: number;
	askedAt: number;
	/** how far that still is from where the story has it, on its way back there */
	off: number;
	pieces: Float32Array;
	table: Float32Array;
};
export const newSuns = (): SunsState => ({ clock: -1, run: 0, rest: 0, at: 0, askedAt: 0, off: 0, pieces: new Float32Array(PIECES * PIECE), table: new Float32Array(COLS * ROWS * 4) });

/** `t`: how far the story has got; `run`: how long the place has been seen. */
export function sunsAt(s: SunsState, t: number, run: number): SunsState {
	const dt = run - s.run, jump = s.clock < 0 || dt < 0 || dt > 0.5, now = practisedAt(t);
	// (who scrolls on, or back, hands the days over to the story again)
	if (jump || Math.abs(t - s.askedAt) > 0.35) s.asked = undefined;
	if (jump) s.off = s.rest = 0;
	else if (s.asked !== undefined) s.off = s.at + (s.asked - s.at) * (1 - Math.exp(-dt / 0.12)) - now;
	else s.off = Math.abs(s.off) < 0.004 ? 0 : s.off * Math.exp(-dt / 0.12);
	s.at = now + s.off;
	s.rest = t >= BEAT.high ? s.rest + dt : s.rest * Math.exp(-Math.max(0, dt) / 0.3);
	s.clock = t;
	s.run = run;
	return s;
}

/** the days are where a reader has put them, or on their way back from there */
export const byHand = (s: SunsState) => s.asked !== undefined || s.off !== 0;

/** The photograph goes from the left, and the town stands where it has been: x of the front and how wide it is, both in
 *  widths of the view. */
export const leftAt = (t: number): [number, number] => [mix(-0.2, 1.2, clamp((t - BEAT.fade) / 1.25)), 0.36];
/** when the town stands at a place across the view (0…1) */
const standAt = (x: number) => BEAT.stand + 0.85 * clamp(x);

const rooms = (want: string) => Array.from({ length: face.cols * face.rows }, (_, i) => i).filter((i) => face.lit[i] === want);
const LIT = rooms('1'), DARK = rooms('0');
const hashed = (n: number) => {
	const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};
/** which of its windows a storey lights: so many of them, here and there */
const LAMPS = learned.floors.map(({ comfort }, f) => {
	const order = Array.from({ length: BAYS }, (_, b) => b).sort((a, b) => hashed(f * 3.7 + a * 11.3 + 2) - hashed(f * 3.7 + b * 11.3 + 2));
	return order.map((_, b) => (order.indexOf(b) < Math.round(comfort * BAYS) ? 1 : 0));
});
/** what a house looks like: the margins of its glass at the sides and over and under it, and how many of its rooms are lit */
const LOOKS: [mx: number, my: number, lit: number][] = [
	[0.15, 0.17, 0.62],
	[0.03, 0.26, 0.7],
	[0.2, 0.12, 0.55],
	[0.1, 0.2, 0.6],
	[0.24, 0.2, 0.66]
];

/** Every window of the town at a time of the clock, written into `s.pieces`; returns how many there are.
 *  A piece: its box on the view (x, y, w, h) · where its wall is in the picture (u, v, and how much of it) · its glass: the look lit
 *  and the look dark (u, v each) · the glass inside the piece (x from, to, y from, to; 0…1) · silver, amber, freshly lit, alpha ·
 *  how far its walls stand, 1 it is one of the new building's, depth, seed · its dots across and down, how much light its room has in
 *  the dark, x of the near edge of a wall that goes back (0: it faces the eye) */
export function townAt(s: SunsState, l: Lay, t: number, cell: number): number {
	const out = s.pieces, { water: foot, tower, houses, mid, w } = l, size = tower.h / 410;
	const dots = (x: number, c = cell) => Math.max(2, Math.round(x / c));
	let k = 0;
	const put = (x: number, y: number, wd: number, hg: number, seed: number, glass: [number, number], how: [number, number, number, number], stands: number, own: number, z: number, dim: number, c: number, near = 0, bare = false) => {
		if (stands <= 0.002 || k >= PIECES) return;
		const lit = LIT[Math.floor(hashed(seed + 0.5) * LIT.length)], dark = DARK[Math.floor(hashed(seed + 9.5) * DARK.length)], [mx, my] = glass;
		out.set(
			[
				x, y, wd, hg,
				face.x0 + ((seed % 10) - 0.5) * face.dx, bare ? face.top : face.y0 + ((seed % 6) - 0.5) * face.dy, face.dx, bare ? 0.03 : face.dy,
				face.x0 + (lit % 10) * face.dx - face.ww / 2, face.y0 + Math.floor(lit / 10) * face.dy - face.wh / 2, face.x0 + (dark % 10) * face.dx - face.ww / 2, face.y0 + Math.floor(dark / 10) * face.dy - face.wh / 2,
				bare ? 2 : mx, bare ? 2 : 1 - mx, bare ? 2 : my, bare ? 2 : 1 - my * 0.8,
				...how,
				stands, own, z, seed % 4096,
				dots(wd, c), dots(hg, c), dim, near
			],
			k++ * PIECE
		);
	};
	// the neighbours, and how brightly each gives
	const give = smooth(BEAT.give - 0.3, BEAT.give + 0.5, t) * (1 - smooth(BEAT.taken - 1.4, BEAT.taken, t)), morning = smooth(BEAT.dawn + 0.4, BEAT.high, t);
	houses.forEach((h, i) => {
		const at = standAt((h.x + h.w / 2) / w) + 0.12 * h.back, bay = h.w / h.cols, floor = h.h / h.rows, z = h.back ? 0.5 : 0.3, look = LOOKS[h.look], c = cell * (h.back ? 0.92 : 1);
		/** a wall beside it goes back towards the middle of the view, where the eye stands */
		const left = h.x + h.w < mid, deep = (left ? mid - h.x - h.w : h.x - mid) * (h.back ? 0.05 : 0.085), edge = left ? h.x + h.w : h.x, from = left ? edge : edge - deep;
		for (let f = 0; f < h.rows; f++) {
			const y = foot - (f + 1) * floor, on = smooth(at + 0.25 * (f / h.rows), at + 0.3 + 0.25 * (f / h.rows), t);
			if (on <= 0) continue;
			const high = f >= h.rows - h.set[0], c0 = high ? h.set[1] : 0, c1 = high ? h.set[2] : h.cols;
			for (let b = c0; b < c1; b++) {
				const seed = h.seed + i * 37 + f * 60 + b * 7, r = hashed(seed + 77), lamps = r < look[2] ? 1 : 0;
				put(h.x + b * bay, y, bay, floor, seed, [look[0], look[1]], [0, lamps * (1 - 0.25 * morning) * (h.back ? 0.62 : 1), lamps * give * (0.4 + 0.6 * hashed(seed + 5)) * 0.8, on], on, 0, z, h.back ? 0.55 : 1, c);
			}
			if (deep > 5 * size && !high) put(from, y, deep, floor, h.seed + f * 60 + 3, [0.2, 0.2], [0, hashed(h.seed + f * 13) < 0.3 ? 0.8 : 0, 0, on], on, 0, z + 0.02, h.back ? 0.5 : 0.8, c, edge, deep < 11);
		}
		// what stands on its roof
		const on = smooth(at + 0.3, at + 0.6, t), top = foot - h.h, x0 = h.set[0] ? h.x + h.set[1] * bay : h.x, wd = h.set[0] ? (h.set[2] - h.set[1]) * bay : h.w, n = Math.max(1, Math.round(wd / (22 * size)));
		for (let b = 0; b < n; b++) put(x0 + (b * wd) / n, top - 5 * size, wd / n, 5 * size, h.seed + b, [0, 0], [0, 0, 0, on], on, 0, z, 0.8, c, 0, true);
		if (h.look % 2 === 0) for (let b = 0; b < 2; b++) put(x0 + wd * (0.26 + 0.2 * b), top - 17 * size, wd * 0.2, 12 * size, h.seed + 40 + b, [0, 0], [0, 0, 0, on], on, 0, z + 0.03, 0.7, c, 0, true);
	});
	// The new building. What it has been given goes down through it once, from the roof; then its storeys hold what the days of
	// practice have come to, and in the morning its lamps come on, from the side of the sun.
	const { x, y, bay, floor } = tower, stands = smooth(standAt(0.5) + 0.1, standAt(0.5) + 0.8, t), fine = cell * 0.86, asked = byHand(s);
	const turned = smooth(BEAT.dawn, BEAT.high, t);
	for (let f = 0; f < STOREYS; f++) {
		const { day } = learned.floors[f], q = lineOf(day), begin = beginAt(q), fly = flightOf(q);
		for (let b = 0; b < BAYS; b++) {
			const seed = 5000 + f * 41 + b * 7, h = (b + 0.5) / BAYS, ok = LAMPS[f][b];
			// (they come on one after the other as the sun of that day goes over the sky)
			const come = asked ? smooth(q - 0.012, q + 0.012, s.at) : smooth(begin + fly * (0.06 + 0.84 * h), begin + fly * (0.06 + 0.84 * h) + 0.22, t);
			const since = asked ? 9 : t - begin - fly * (0.1 + 0.84 * h);
			const lit = ok * come, fresh = ok * come * Math.exp(-Math.max(0, since) / 0.4);
			// (where it was not comfortable its lamp goes on for a moment, and out)
			const tried = asked ? 0 : (1 - ok) * come * Math.exp(-Math.max(0, since) / 0.22) * 0.55;
			const poured = t - BEAT.taken + 0.75 - 0.045 * (STOREYS - 1 - f), given = 0.42 * smooth(0, 0.3, poured) * (1 - smooth(BEAT.first - 0.1, BEAT.first + 0.8, t)) * (0.6 + 0.4 * hashed(seed));
			const sun = smooth(0, 0.32, turned * 1.35 - 0.62 * h - 0.25 * (f / STOREYS));
			put(x + b * bay, foot - (f + 1) * floor, bay, floor, seed, [0.12, 0.17], [Math.max(lit * (1 - sun), given, tried), lit * sun, Math.max(fresh, 0), stands], stands, 1, 0.1, 1, fine);
		}
	}
	for (let b = 0; b < BAYS; b++) {
		put(x + b * bay, y, bay, CROWN * floor, 6000 + b, [0, 0], [0, 0, 0, stands], stands, 1, 0.1, 1, fine, 0, true);
		if (b > 1 && b < 6) put(x + b * bay, y - 0.62 * floor, bay, 0.62 * floor, 6100 + b, [0, 0], [0, 0, 0, stands], stands, 1, 0.12, 0.8, fine, 0, true);
	}
	return k;
}

// ── the shaders ───────────────────────────────────────────────────────────────────────────────────────────────────

const piece = /* glsl */ `
layout(location = 0) in vec4 iBox;
layout(location = 1) in vec4 iWall;
layout(location = 2) in vec4 iLook;
layout(location = 3) in vec4 iPane;
layout(location = 4) in vec4 iHow;     // silver · amber · freshly lit · alpha
layout(location = 5) in vec4 iMore;    // how far its walls stand · 1 the new building · depth · seed
layout(location = 6) in vec4 iGrid;    // its dots across and down · how much light it has · x of the near edge of a wall that goes back (0: it faces the eye)
`;

/** the windows and walls of the town */
export const paneVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
${piece}
uniform sampler2D uFace;
uniform vec2 uGlass;
uniform float uDot;
uniform float uGain;
uniform float uDark;
uniform float uDay;        // how far the morning has come
uniform float uShine;      // how much light the dome gives
uniform float uMid;        // x of the new building
uniform vec4 uTower;       // x, y, w, h of it
${common}
${water}
vec2 goneBack(vec2 p) { return iGrid.w == 0.0 ? p : vec2(p.x, uWater + (p.y - uWater) * (0.5 * uRes.x - p.x) / (0.5 * uRes.x - iGrid.w)); }
float lumOf(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

void main() {
	float id = float(gl_VertexID);
	if (iHow.w <= 0.002 || id >= iGrid.x * iGrid.y) { cull(); return; }
	float seed = iMore.w, r1 = hash(vec2(id * 0.37 + 1.0, seed * 0.13 + 3.1)), r2 = hash(vec2(id * 0.71 + 2.0, seed * 0.17 + 7.7)), r3 = hash(vec2(id * 0.53 + 3.0, seed * 0.11 + 11.3)), r4 = hash(vec2(id * 0.29 + 5.0, seed * 0.19 + 17.9));
	vec2 p = (vec2(mod(id, iGrid.x), floor(id / iGrid.x)) + 0.5 + (vec2(r3, r4) - 0.5) * 0.6) / iGrid.xy;
	vec2 scr = goneBack(iBox.xy + p * iBox.zw);
	bool glass = iPane.x < 1.5 && p.x > iPane.x && p.x < iPane.y && p.y > iPane.z && p.y < iPane.w, own = iMore.y > 0.5;
	float al = 1.0, lum;
	vec3 col;
	if (glass) {
		vec2 at = (p - iPane.xz) / (iPane.yw - iPane.xz);
		vec3 lit = textureLod(uFace, iLook.xy + at * uGlass, own ? 0.0 : 1.0).rgb, dark = textureLod(uFace, iLook.zw + at * uGlass, 0.0).rgb;
		float tone = hash(vec2(seed * 0.7, 2.7)), ll = lumOf(lit), on = max(iHow.x, iHow.y);
		vec3 amber = lit * mix(vec3(1.05, 0.76, 0.45), vec3(1.0, 0.92, 0.79), tone * tone) * mix(0.72, 1.3, hash(vec2(seed * 0.9, 4.0)));
		vec3 silver = mix(vec3(0.20, 0.27, 0.42), vec3(0.84, 0.92, 1.08), smoothstep(0.08, 0.85, ll)) * (0.16 + 0.82 * ll) * mix(0.72, 1.16, tone);
		vec3 off = dark * vec3(0.70, 0.84, 1.08) * (1.0 + 0.8 * uShine) + vec3(0.008, 0.012, 0.02);
		col = mix(off, mix(silver, amber, iHow.y / max(0.001, iHow.x + iHow.y)), on);
		col *= 1.0 + 0.9 * iHow.z;
		al = mix(0.5, 1.0, on) * iGrid.z;
		lum = lumOf(col);
	} else {
		if (r1 >= iMore.x) { cull(); return; }
		vec3 shot = textureLod(uFace, iWall.xy + p * iWall.zw, 0.0).rgb;
		lum = lumOf(shot);
		shot *= 0.17 / max(0.17, lum);
		float keep = lum < 0.02 ? 0.12 : mix(uDark, 1.0, smoothstep(0.02, 0.13, lum));
		if (own) keep = mix(keep, 1.0, 0.25);
		if (r2 > keep) { cull(); return; }
		// the new one stands in the light of the sky, the others in that of their windows
		col = shot * (own ? mix(vec3(0.84, 0.98, 1.26), vec3(1.40, 1.04, 0.72) * mix(1.5, 0.62, smoothstep(uTower.x, uTower.x + uTower.z, scr.x)), uDay) * (1.12 + 0.5 * uShine) : vec3(1.30, 1.06, 0.82) * 0.82);
		al = 0.86 * iGrid.z;
	}
	// A wall that goes back is dark, unless the morning sun falls on it: that is the case on the right of the view.
	if (iGrid.w != 0.0) {
		float lit = uDay * step(uMid, iBox.x);
		col = col * mix(glass ? 0.46 : 0.42, 1.0, lit) + (glass ? vec3(0.10, 0.055, 0.02) : vec3(0.34, 0.19, 0.09) * (0.4 + 2.2 * lum)) * lit;
	}
	float bright = 1.0, soft = 0.0, dot = uDot * (0.76 + 0.46 * smoothstep(0.18, 0.85, lum));
	if (uMirror > 0.5) {
		float up = uWater - scr.y;
		if (r1 > (glass ? 0.85 : 0.4) || iGrid.w != 0.0) { cull(); return; }
		scr = mirrored(scr, 0.94);
		scr.y += glass ? -log(max(0.03, r2)) * (26.0 * uK + 0.22 * up) - 9.0 * uK : (r2 - 0.4) * 10.0 * uK;
		if (scr.y < uWater + 1.0) { cull(); return; }
		scr = rippled(scr, r1, bright);
		float k = loom(scr.y, r3, soft);
		if (r4 > 1.25 / k) { cull(); return; }
		dot *= k;
		al *= 0.7 * exp(-(scr.y - uWater) / ((uRes.y - uWater) * (uRes.y > 1.5 * uRes.x ? 1.05 : 0.61))) * bright * (glass ? 1.0 : 0.5) * mix(1.0, 0.36, smoothstep(1.0, 2.6, k));
	}
	al *= quiet(scr, uWater);
	if (glass) al *= mix(0.3, 1.0, smoothstep(uNav - 6.0, uNav + 60.0, scr.y));
	finish(scr, dot, soft, pow(col, vec3(0.8)) * uGain, al * iHow.w * uAlpha, 1.0);
	gl_Position.z = iMore.z - 0.02;
}
`;

/** The sky as it is seen from here. */
const dome = /* glsl */ `
uniform vec4 uDome;        // x of the new building, the radius of the sky round it, from how many of those away it is seen, a small turn
const float SN = ${Math.sin(LAT).toFixed(6)}, CN = ${Math.cos(LAT).toFixed(6)};
float riseAt(float north) { return acos(clamp(-SN / CN * tan(north), -1.0, 1.0)); }
// where the sun stands, so far turned from noon and so far north: x to the west, y up, z to the south
vec3 stands(float turned, float north) {
	float c = cos(north), h = c * cos(turned);
	return vec3(c * sin(turned), SN * sin(north) + CN * h, SN * h - CN * sin(north));
}
vec2 seenAt(vec3 d) {
	float c = cos(uDome.w), s = sin(uDome.w);
	d.xz = vec2(c * d.x - s * d.z, s * d.x + c * d.z);
	float near = uDome.z / (uDome.z + d.z);
	return vec2(uDome.x, uWater) + uDome.y * near * vec2(d.x, -d.y);
}
// how far a sun has come on its way
float gone(float go) { go = clamp(go, 0.0, 1.0); return mix(go, go * go * (3.0 - 2.0 * go), 0.4); }
`;

/** The lines of the network: from node to node, setting out and arriving in a direction of their own. */
const net = /* glsl */ `
uniform sampler2D uNet;
uniform float uWork;       // how far the story has got (what only runs, runs by uTime)
vec4 cell(int row, float i) { return texelFetch(uNet, ivec2(int(i + 0.5), row), 0); }
vec2 along(float line, float s) {
	vec4 a = cell(0, line), b = cell(1, line);
	float s2 = s * s, s3 = s2 * s;
	return (2.0 * s3 - 3.0 * s2 + 1.0) * a.xy + (s3 - 2.0 * s2 + s) * a.zw * 0.9 + (3.0 * s2 - 2.0 * s3) * b.xy + (s3 - s2) * b.zw * 0.9;
}
float bell(float x, float w) { return exp(-x * x / (w * w)); }
// How strongly it is alight somewhere (0 at the roofs of the neighbours … 3 at that of the new building). While they give, their
// light runs in, beat after beat; while the new one practises its days go through it; in the morning what it has learned runs
// out again.
float alight(float deep, float seed) {
	float gives = smoothstep(${(BEAT.give + 0.1).toFixed(2)}, ${(BEAT.give + 0.4).toFixed(2)}, uWork - 0.36 * deep) * (1.0 - smoothstep(${(BEAT.taken - 0.9).toFixed(2)}, ${(BEAT.taken - 0.5).toFixed(2)}, uWork - 0.2 * deep));
	float tries = smoothstep(${(BEAT.first + 0.3).toFixed(2)}, ${(BEAT.first + 0.9).toFixed(2)}, uWork) * (1.0 - smoothstep(${(BEAT.last - 0.6).toFixed(2)}, ${BEAT.last.toFixed(2)}, uWork)), back = smoothstep(${(BEAT.high - 0.8).toFixed(2)}, ${(BEAT.high - 0.2).toFixed(2)}, uWork);
	float a = gives * bell(mod(uTime - 0.36 * deep - 0.12 * seed, 1.16) - 0.58, 0.17);
	a += 0.42 * tries * bell(mod(uTime - 0.2 * deep, 1.24) - 0.62, 0.24);
	a += 0.5 * back * bell(mod(uTime, 3.4) - 0.35 - 0.42 * (3.0 - deep) - 0.2 * seed, 0.26);
	float swell = 0.5 + 0.5 * sin(deep * 2.1 - uTime * 1.3 + seed * 6.0);
	return a + 0.16 * swell * swell;
}
`;

/** Ribbons: the ways of the suns, the way of the real one, and the lines of the network. */
export const silkVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uDays;
uniform float uKind;       // 0 the days of practice · 1 the real day · 2 the network
uniform float uMany;       // vertices along one of them
uniform float uAll;        // how many days there are
uniform float uWide;
uniform float uHalo;       // 1: the glow round them
uniform float uEach;       // how bright one is among all the others
uniform float uCrowd;      // how far they have become a crowd
uniform float uShow;       // how much of their light is left
uniform float uAsk;        // how far the practice has come where a reader has set it (else -1)
uniform vec4 uReal;        // the real sun: how far north, turned how far, how strong
uniform float uDay;        // how far the morning has come
${common}
${water}
${dome}
${net}
out vec4 vInk;
out vec2 vSide;
out vec3 vDay;             // turned how far · how clouded · seed

void main() {
	float i = float(gl_InstanceID), j = float(gl_VertexID >> 1), side = float(gl_VertexID & 1) * 2.0 - 1.0, q = j / (uMany - 1.0), wide = uWide, a;
	vec2 p, d;
	vec3 col;
	vDay = vec3(0.0, -1.0, 0.0);
	if (uKind < 0.5) {
		vec4 day = texelFetch(uDays, ivec2(gl_InstanceID, 0), 0), how = texelFetch(uDays, ivec2(gl_InstanceID, 1), 0);
		float rise = riseAt(day.x), go = (uWork - day.y) / day.z, head = rise * (2.0 * gone(go) - 1.0), turned = min(rise * (2.0 * q - 1.0), head);
		if (go <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
		vec3 at = stands(turned, day.x);
		p = seenAt(at);
		d = seenAt(stands(turned + 0.01, day.x)) - p;
		// one by one they are lines of light; in the crowd each is a thread of it
		float lone = 1.0 - uCrowd;
		a = uEach * mix(1.0, 0.3 + 1.5 * how.z * how.z, uCrowd);
		// the light just left behind
		float flying = 1.0 - smoothstep(1.0, 1.5, go);
		a *= 1.0 + flying * mix(2.4, 1.5, lone) * exp(-(head - turned) / 0.32);
		wide *= mix(0.7 + 0.6 * how.w, 1.7, lone);
		a *= smoothstep(-0.004, 0.05, at.y) * mix(0.42, 1.0, smoothstep(0.0, 0.26, at.y)) * (1.0 + 0.14 * sin(turned * 2.6 - uTime * 0.42 + how.w * 6.3)) * uShow;
		if (uAsk >= 0.0) a *= smoothstep(day.w - 0.006, day.w + 0.012, uAsk);
		col = vec3(0.80, 0.885, 1.0);
		vDay = vec3(turned, how.y, how.w);
	} else if (uKind < 1.5) {
		// (behind it the way it has come; before it, once it has slowed down, the rest of that day as a thread)
		float rise = riseAt(uReal.x), turned = rise * (2.0 * q - 1.0), to = mix(uReal.y, rise, uReal.w);
		bool ahead = turned > uReal.y;
		turned = min(turned, to);
		vec3 at = stands(turned, uReal.x);
		p = seenAt(at);
		d = seenAt(stands(turned + 0.01, uReal.x)) - p;
		a = uReal.z * smoothstep(-0.004, 0.05, at.y) * (ahead ? 0.5 + 0.9 * (1.0 - uReal.w) * exp(-(to - turned) / 0.25) : mix(0.62, 1.0, exp(-(uReal.y - turned) / 0.5)));
		if (ahead) wide *= uHalo > 0.5 ? 0.6 : 0.62;
		col = mix(vec3(1.0, 0.52, 0.24), vec3(1.0, 0.76, 0.40), smoothstep(0.0, 0.5, at.y));
	} else {
		vec4 b = cell(2, i);
		p = along(i, q);
		d = along(i, min(1.0, q + 0.02)) - along(i, max(0.0, q - 0.02));
		float lit = alight(b.x + q, b.z), there = smoothstep(0.0, 0.7, uWork - ${(BEAT.give - 0.5).toFixed(2)} - 0.3 * (b.x + q));
		a = there * uShow * (0.17 + 0.95 * lit) * b.w;
		// (only what is alight glows: the glow round a line at rest cannot be seen, and takes as long to draw as all the rest)
		wide *= uHalo > 0.5 ? 1.35 * smoothstep(0.10, 0.42, lit) : mix(0.8, 1.35, min(1.0, lit));
		col = mix(vec3(1.0, 0.72, 0.42), vec3(0.72, 0.84, 1.0), smoothstep(0.3, 1.9, b.x + q));
		col = mix(col, vec3(0.92, 0.96, 1.0), 0.6 * smoothstep(1.0, 2.6, b.x + q) * min(1.0, lit));
		// (in the morning it takes on the warmth of the day, and stands out from the silver behind it)
		col = mix(col, mix(vec3(0.96, 0.82, 0.66), vec3(0.98, 0.96, 0.92), smoothstep(0.3, 1.6, b.x + q)), uDay);
		a *= (1.0 + 0.7 * uDay) * mix(1.0, smoothstep(40.0 * uK, 170.0 * uK, length(p - seenAt(stands(uReal.y, uReal.x)))), uReal.z);
	}
	if (uHalo > 0.5) a *= 0.06;
	d = normalize(d + vec2(1e-5, 0.0));
	vec2 scr = p + vec2(-d.y, d.x) * side * (wide * 0.5 + 1.0);
	float nav = 1.0 - smoothstep(uNav, uNav + 48.0, scr.y);
	a *= (1.0 - max(0.9 * textMask(scr), nav * 0.8)) * quiet(scr, uWater) * calm(scr) * uAlpha;
	vInk = vec4(col, a);
	vSide = vec2(side * (wide * 0.5 + 1.0), wide * 0.5);
	gl_Position = vec4(scr.x / uRes.x * 2.0 - 1.0, 1.0 - scr.y / uRes.y * 2.0, uKind < 1.5 ? 0.9 : 0.0, 1.0);
}
`;
/** how much of the sun comes through the clouds of a day, along its way */
const clouds = /* glsl */ `
float n1(float x, float s) {
	float i = floor(x), f = fract(x);
	f = f * f * (3.0 - 2.0 * f);
	return mix(fract(sin(i * 127.1 + s * 311.7) * 43758.5453), fract(sin((i + 1.0) * 127.1 + s * 311.7) * 43758.5453), f);
}
float through(vec3 day) {
	if (day.y < 0.0) return 1.0;
	float c = 0.6 * n1(day.x * 5.0 + 40.0, day.z) + 0.3 * n1(day.x * 14.0 + 90.0, day.z) + 0.1 * n1(day.x * 46.0 + 300.0, day.z);
	return mix(0.1, 1.0, smoothstep(day.y - 0.16, day.y + 0.12, c));
}
`;
export const silkFrag = /* glsl */ `#version 300 es
precision highp float;
uniform float uHalo;
in vec4 vInk;
in vec2 vSide;
in vec3 vDay;
${clouds}
out vec4 o;
void main() {
	float r = abs(vSide.x), f = max(0.0, 1.0 - r / (vSide.y + 1.0));
	float a = vInk.a * (uHalo > 0.5 ? f * f : 1.0 - smoothstep(vSide.y - 0.5, vSide.y + 0.7, r)) * through(vDay);
	if (a <= 0.0006) discard;
	o = vec4(vInk.rgb * a, 0.0);
}
`;

/** Dots found from their number alone. */
export const moteVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uDays;
uniform float uKind;       // 0 the sky · 1 the water's edge · 2 the dome in the water · 3 the full hours · 4 the suns of practice · 5 the real sun · 6 its light on the water · 7 nodes · 8 what the neighbours give · 9 what the new one gives back
uniform vec2 uGrid;
uniform float uAll;
uniform float uCell;
uniform float uDot;
uniform float uGo;         // how far the place has left the photograph
uniform float uCrowd;
uniform float uShow;
uniform float uAsk;
uniform float uDay;        // how far the morning has come
uniform vec4 uReal;
uniform vec4 uTower;       // x, y, w, h of the new building
${common}
${water}
${dome}
${net}
${clouds}
float vnoise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
const vec3 SILVER = vec3(0.80, 0.885, 1.0);

void main() {
	float id = float(gl_VertexID), bright = 1.0, soft = 0.0;
	float r1 = hash(vec2(id * 0.731, 1.3)), r2 = hash(vec2(id * 0.517, 7.1)), r3 = hash(vec2(id * 0.913, 3.7)), r4 = hash(vec2(id * 0.377, 5.9));
	if (uKind < 0.5) {
		// the night, and the morning that comes into it from the left
		float i = mod(id, uGrid.x), j = floor(id / uGrid.x);
		vec2 scr = vec2(i - 0.5 + (r1 - 0.5) * 0.76, j + 0.5 + (r2 - 0.5) * 0.76) * uCell, sun = seenAt(stands(uReal.y, uReal.x));
		float up = (uWater - scr.y) / uWater;
		vec3 col = mix(vec3(0.050, 0.080, 0.133), vec3(0.018, 0.032, 0.058), smoothstep(0.0, 0.8, up));
		// (the light of the dome hangs in the air under it)
		vec2 e = vec2(scr.x - uDome.x, uWater - scr.y) / uDome.y;
		float rr = length(vec2(e.x / 1.02, e.y / 0.9));
		col += SILVER * 0.10 * uCrowd * uShow * smoothstep(1.12, 0.9, rr) * smoothstep(0.25, 0.8, rr);
		float side = bell(scr.x - (uDome.x - 0.80 * uDome.y), 0.23 * uRes.x + 80.0 * uK), low = exp(-up * 6.5);
		vec2 q = vec2(scr.x / (230.0 * uK) + uTime * 0.012, up * 15.0);
		float cloud = 0.62 * vnoise(q) + 0.38 * vnoise(q * vec2(2.3, 2.1) + 7.0);
		vec3 dawn = mix(vec3(0.17, 0.18, 0.25), mix(vec3(0.60, 0.36, 0.13), vec3(1.0, 0.60, 0.18), smoothstep(0.45, 1.0, low)), smoothstep(0.12, 0.6, low));
		dawn *= (0.24 * exp(-up * 1.8) + 0.30 * exp(-up * 6.0)) * (1.0 + (cloud - 0.5) * 0.9);
		col = mix(col, col * vec3(1.0, 0.86, 0.62), uDay * side * low) + dawn * uDay * (0.10 + 0.95 * side);
		float d = length((scr - sun) * vec2(1.0, 1.06)) / uK;
		col += uReal.z * (vec3(1.0, 0.70, 0.33) * 0.40 * exp(-d / 44.0) + vec3(1.0, 0.58, 0.26) * 0.22 * exp(-d / 150.0));
		// (the first suns of practice shine into it as the real one does, in silver)
		if (uWork > ${BEAT.first.toFixed(2)} && uWork < ${(BEAT.first + 3.4).toFixed(2)}) for (int k = 0; k < 7; k++) {
			vec4 day = texelFetch(uDays, ivec2(k, 0), 0);
			float go = (uWork - day.y) / day.z;
			if (go <= 0.0 || go >= 1.0) continue;
			vec3 at = stands(riseAt(day.x) * (2.0 * gone(go) - 1.0), day.x);
			float far = length(scr - seenAt(at)) / uK;
			col += smoothstep(0.0, 0.10, at.y) * (1.0 - smoothstep(0.9, 1.0, go)) * mix(1.0, 0.45, float(k) / 6.0) * (vec3(0.78, 0.88, 1.0) * 0.30 * exp(-far / 26.0) + vec3(0.50, 0.66, 1.0) * 0.12 * exp(-far / 95.0));
		}
		float lum = dot(col, vec3(0.2126, 0.7152, 0.0722)), b = smoothstep(0.02, 0.36, lum), al = 0.9;
		bool star = r3 > 0.9965 && up > 0.12;
		if (star) {
			col = mix(vec3(0.70, 0.78, 0.95) * (0.3 + 0.7 * r4), col, smoothstep(0.08, 0.2, lum));
			al = 0.75 + 0.25 * sin(uTime * (0.6 + r4 * 1.7) + r4 * 90.0);
		} else if (r3 > mix(0.10, 1.0, b)) { cull(); return; }
		float size = uDot * (star ? 0.75 + 0.6 * r4 : mix(0.55, 1.0, b));
		if (uMirror > 0.5) {
			if (star || r4 > 0.55) { cull(); return; }
			scr = rippled(mirrored(scr, 0.62), r2, bright);
			float k = loom(scr.y, r1, soft);
			if (r2 > 1.25 / k) { cull(); return; }
			size *= k;
			al *= 0.6 * bright * exp(-up * 1.5) * mix(1.0, 0.36, smoothstep(1.0, 2.6, k));
		}
		finish(scr, size, soft, col * 1.35, al * uGo * uAlpha * quiet(scr, uWater), 0.9);
		gl_Position.z = 0.95;
		return;
	}
	if (uKind < 1.5) {
		// the stone at the water's edge; before the first day a light runs along it, from the new building to where the sun comes up
		float x = (id + r1) / uGrid.x * uRes.x, run = clamp((uWork - ${(BEAT.first - 0.55).toFixed(2)}) / 0.6, 0.0, 1.0), head = mix(uDome.x, uDome.x - 0.98 * uDome.y, run * run * (3.0 - 2.0 * run));
		float here = run > 0.0 && run < 1.0 ? smoothstep(120.0 * uK, 0.0, x - head) * step(head, x) : 0.0;
		finish(vec2(x, uWater + (r2 - 0.5) * 3.4 * uK), uDot * mix(0.7, 1.25, here), 0.0, mix(vec3(0.17, 0.20, 0.24), SILVER * 1.5, here), 0.8 * uGo * uAlpha, 1.0);
		return;
	}
	if (uKind < 3.5) {
		// the days: what the water has of them, and where each stood at the full hours (day after day these draw an eight)
		bool hours = uKind > 2.5;
		float k = hours ? floor(id / 13.0) : floor(r3 * uAll), hour = mod(id, 13.0) - 6.0;
		vec4 day = texelFetch(uDays, ivec2(int(k), 0), 0), how = texelFetch(uDays, ivec2(int(k), 1), 0);
		float rise = riseAt(day.x), go = (uWork - day.y) / day.z, head = rise * (2.0 * gone(go) - 1.0);
		float turned = hours ? hour * 0.261799 + how.x : rise * (2.0 * r1 - 1.0);
		if (go <= 0.0 || turned > head || abs(turned) > rise) { cull(); return; }
		vec3 at = stands(turned, day.x);
		vec2 scr = seenAt(at);
		float lone = 1.0 - uCrowd, clear_ = through(vec3(turned, how.y, how.w)), al = uShow * smoothstep(0.0, 0.05, at.y) * mix(0.42, 1.0, smoothstep(0.0, 0.26, at.y)) * clear_, size = uDot;
		if (uAsk >= 0.0) al *= smoothstep(day.w - 0.006, day.w + 0.012, uAsk);
		if (hours) {
			al *= mix(0.62, 0.95, lone) * (0.8 + 0.2 * sin(uTime * (0.5 + r4) + r4 * 60.0));
			finish(scr, uDot * mix(0.5, 0.9, lone), 0.0, vec3(0.92, 0.96, 1.0), al * uAlpha * quiet(scr, uWater), 1.0);
			gl_Position.z = 0.88;
			return;
		}
		al *= mix(0.5, 0.3, lone) * (1.0 + 2.0 * exp(-(head - turned) / 0.3) * (1.0 - smoothstep(1.0, 1.5, go)));
		float up = uWater - scr.y;
		scr = mirrored(scr, 0.5);
		scr.y += (r2 - 0.4) * 8.0 * uK;
		if (scr.y < uWater + 1.0) { cull(); return; }
		scr = rippled(scr, r4, bright);
		float l = loom(scr.y, r2, soft);
		if (r4 > 1.25 / l) { cull(); return; }
		al *= 0.75 * bright * bright * mix(1.0, 0.4, smoothstep(1.0, 2.6, l)) * exp(-(scr.y - uWater) / (460.0 * uK));
		finish(scr, size * 0.9 * l, soft, SILVER, al * uAlpha * quiet(scr), 1.0);
		return;
	}
	if (uKind < 4.5) {
		// the suns of practice: two dots each, the sun and the light round it
		float k = floor(id * 0.5);
		bool glow = mod(id, 2.0) > 0.5;
		vec4 day = texelFetch(uDays, ivec2(int(k), 0), 0);
		float go = (uWork - day.y) / day.z;
		if (go <= 0.0 || go >= 1.0) { cull(); return; }
		vec3 at = stands(riseAt(day.x) * (2.0 * gone(go) - 1.0), day.x);
		vec2 scr = seenAt(at);
		float lone = 1.0 - smoothstep(0.02, 0.6, day.w), al = smoothstep(-0.01, 0.06, at.y) * mix(0.55, 1.0, lone), size = mix(2.6, 23.0, lone * lone) * uK;
		if (glow) { size *= 5.4; soft = 2.0; al *= mix(0.14, 0.24, lone); }
		if (uMirror > 0.5) {
			if (k < 12.0 || glow) { cull(); return; }
			scr = mirrored(scr, 0.5);
			al *= 0.4;
			soft = 1.6;
			size *= 1.4;
		}
		finish(scr, size, max(soft, 0.35), vec3(0.93, 0.97, 1.0) * (glow ? 1.0 : 1.5), al * uAlpha * quiet(scr, uWater), 1.0);
		gl_Position.z = 0.86;
		return;
	}
	if (uKind < 5.5) {
		// the real one
		vec3 at = stands(uReal.y, uReal.x);
		vec2 scr = seenAt(at);
		float low = 1.0 - smoothstep(0.0, 0.5, at.y), size = (id < 0.5 ? 52.0 : id < 1.5 ? 150.0 : id < 2.5 ? 380.0 : 44.0) * uK, al = id < 0.5 ? 1.0 : id < 1.5 ? 0.34 : id < 2.5 ? 0.10 : 0.55;
		// (not before it is over the water: until then the roofs hide it)
		al *= smoothstep(10.0 * uK, 44.0 * uK, uWater - scr.y);
		if (uReal.z * al <= 0.0) { cull(); return; }
		vec3 col = id < 0.5 ? mix(vec3(1.0, 0.86, 0.56), vec3(1.0, 0.62, 0.30), low) : mix(vec3(1.0, 0.66, 0.30), vec3(1.0, 0.45, 0.18), low);
		if (id > 2.5) col = vec3(1.0, 0.92, 0.70);
		finish(scr, size, id < 0.5 ? 0.10 : 2.0, col * (id < 0.5 ? 1.35 : id > 2.5 ? 1.6 : 1.0), al * uReal.z * uAlpha, 0.0);
		gl_Position.z = 0.8;
		return;
	}
	if (uKind < 6.5) {
		// its light on the water: a road of it, wider the nearer it comes (and one of silver for each of the first of practice)
		vec2 sun = seenAt(stands(uReal.y, uReal.x));
		float strong = uReal.z * smoothstep(20.0 * uK, 130.0 * uK, uWater - sun.y);
		bool first = uGrid.x > 0.5;
		if (first) {
			vec4 day = texelFetch(uDays, ivec2(int(mod(id, uGrid.x)), 0), 0);
			float go = (uWork - day.y) / day.z, turned = riseAt(day.x) * (2.0 * gone(go) - 1.0);
			if (go <= 0.0 || go >= 1.0) { cull(); return; }
			sun = seenAt(stands(turned, day.x));
			strong = 0.8 * sin(3.1416 * go);
		}
		float s = pow(r1, 1.25), y = uWater + 2.0 + s * (uRes.y - uWater), wide = (16.0 + 105.0 * s) * uK;
		float g = (r2 + r3 + r4 - 1.5) * 1.5;
		vec2 scr = vec2(sun.x + g * wide, y);
		scr = rippled(scr, r3, bright);
		float l = loom(scr.y, r2, soft), al = strong * exp(-g * g * 1.6) * bright * mix(0.95, 0.3, s) * mix(1.0, 0.36, smoothstep(1.0, 2.6, l));
		if (r4 > 1.25 / l) { cull(); return; }
		finish(scr, uDot * l, soft, first ? SILVER : vec3(1.0, 0.68, 0.36), al * uAlpha * quiet(scr), 1.0);
		return;
	}
	if (uKind < 7.5) {
		// the nodes: a point of light, and a little of it round it
		float k = floor(id / 3.0), part = mod(id, 3.0);
		vec4 a = cell(3, k);
		float lit = alight(a.z, 0.5), there = smoothstep(0.0, 0.5, uWork - ${(BEAT.give - 0.45).toFixed(2)} - 0.3 * a.z), size = a.w * 2.0 * uK * (1.0 + 0.35 * min(1.0, lit));
		vec3 col = mix(mix(vec3(1.0, 0.80, 0.54), vec3(0.82, 0.90, 1.0), smoothstep(0.2, 1.6, a.z)), vec3(0.98, 0.94, 0.86), 0.85 * uDay);
		float al = there * uShow * mix(1.0, smoothstep(40.0 * uK, 150.0 * uK, length(a.xy - seenAt(stands(uReal.y, uReal.x)))), uReal.z) * (part < 0.5 ? 0.62 + 0.6 * lit : part < 1.5 ? 0.10 + 0.22 * lit : 0.03 + 0.09 * lit);
		finish(a.xy, part < 0.5 ? size : part < 1.5 ? size * 3.4 : size * 8.0, part < 0.5 ? 0.3 : 2.0, col * (part < 0.5 ? 1.25 : 1.0), al * uAlpha * quiet(a.xy), 1.0);
		return;
	}
	// What the neighbours give: it leaves their windows, runs together in the nodes of each layer and into the roof of the new
	// building, amber at first and silver in the end. It is a stream with a body: some of it passes close by the eye.
	bool back = uKind > 8.5;
	float way = mod(id, ${WAYS}.0), r5 = hash(vec2(id * 0.193, 8.3)), r6 = hash(vec2(id * 0.617, 2.9)), s, much = 1.0;
	vec4 lines = cell(4, way), house = cell(5, way);
	if (back) {
		// (in the morning a little of it goes the other way: the new one teaches too)
		if (uWork < ${(BEAT.high - 0.8).toFixed(2)} + 0.8 * r2) { cull(); return; }
		s = 1.0 - (mod(uTime - 0.3, 3.4) - 0.9 * r1) / 1.9;
	} else {
		// (how far it has come in, and how much is still to come, is the story's; along that way it runs by itself)
		float late = 0.5 * r2;
		s = fract(uTime / (1.5 + 0.45 * r2) + r1);
		much = smoothstep(0.0, 0.1, (uWork - ${BEAT.give.toFixed(2)} - late) / 1.1 - s) * (1.0 - smoothstep(0.0, 0.1, (uWork - ${(BEAT.taken - 1.4).toFixed(2)} - late) / 0.9 - s));
	}
	if (s <= 0.0 || s >= 1.0 || much <= 0.0) { cull(); return; }
	if (!back) s = mix(s, s * s * (3.0 - 2.0 * s), 0.5);
	const float A = 0.42, B = 0.7;
	vec2 from = house.xy + vec2(0.08 + 0.84 * r3, 0.06 + 0.86 * r4) * house.zw, p;
	float deep = s < A ? s / A : s < B ? 1.0 + (s - A) / (B - A) : 2.0 + (s - B) / (1.0 - B);
	p = along(deep < 1.0 ? lines.x : deep < 2.0 ? lines.y : lines.z, fract(min(deep, 2.9999)));
	// (it sets out from the window it was the light of, not from the roof)
	if (deep < 1.0) p = mix(from + vec2(0.0, -30.0 * uK * deep), p, smoothstep(0.0, 0.85, deep));
	float g1 = (r5 + hash(vec2(id * 0.811, 4.1)) - 1.0) * 1.7, g2 = (r6 + hash(vec2(id * 0.437, 6.7)) - 1.0) * 1.7, g3 = hash(vec2(id * 0.291, 9.7)) * 2.0 - 1.0;
	float body = mix(40.0, 7.0, smoothstep(0.4, 2.6, deep)) * smoothstep(0.0, 0.5, deep) * (1.0 - 0.62 * bell(deep - 1.0, 0.16) - 0.62 * bell(deep - 2.0, 0.16)) * (1.0 - 0.7 * smoothstep(2.6, 3.0, deep));
	p += vec2(g1, g2) * body * uK + vec2(sin(uTime * 0.9 + r5 * 40.0), cos(uTime * 0.8 + r6 * 40.0)) * 2.0 * uK;
	// so close by the eye: larger, softer, and farther from the middle of the view
	float close = pow(max(0.0, g3), 5.0) * smoothstep(0.1, 0.6, deep) * (1.0 - smoothstep(2.0, 2.8, deep));
	p += (p - vec2(uDome.x, 0.42 * uRes.y)) * close * 0.35;
	vec3 col = mix(mix(vec3(1.0, 0.66, 0.30), vec3(1.0, 0.84, 0.58), r6), vec3(0.86, 0.93, 1.0), smoothstep(0.9, 2.3, deep + 0.4 * (r5 - 0.5)));
	float al = smoothstep(0.0, 0.05, s) * (1.0 - smoothstep(0.96, 1.0, s)) * mix(0.34, 1.0, r2 * r2) * mix(1.0, 0.44, smoothstep(1.2, 2.6, deep)), size = uDot * mix(0.55, 1.5, r3 * r3 * r3);
	size *= 1.0 + 11.0 * close;
	al *= mix(1.0, 0.2, smoothstep(0.0, 0.35, close));
	al *= back ? 0.8 : much;
	if (uMirror > 0.5) {
		if (close > 0.1 || r5 > 0.6) { cull(); return; }
		float up = uWater - p.y;
		p = rippled(mirrored(p, 0.8), r2, bright);
		al *= 0.42 * bright * exp(-up / (230.0 * uK));
	}
	finish(p, size, smoothstep(0.0, 0.4, close) * 1.2, col, al * uAlpha * quiet(p), 1.0);
}
`;
export { wind };
export const settled = (t: number) => 1 - 0.42 * smooth(BEAT.last + FLIGHT[1] - 0.1, BEAT.dawn + 0.9, t);
export const crowdAt = (q: number) => smoother(0.2, 0.82, q);
/** How many ways are drawn by then, of so many; and how bright one of them is, so that the sky grows brighter evenly. */
const drawnBy = (q: number, many: number) => Math.max(1, FIRST.length * (many / FIRST.length) ** ((q - lineOf(FIRST.length)) / (1 - lineOf(FIRST.length))));
export const eachAt = (q: number, many: number) => 0.74 * Math.min(1, (FIRST.length * 1.2) / drawnBy(q, many)) ** 0.44;
/** the real sun: how far north, turned how far, how strong, how far the rest of its day is drawn ahead of it */
export const realAt = (l: Lay, t: number, rest: number): [number, number, number, number] => [REAL, turnedAt(l, t, rest), smooth(BEAT.dawn - 0.25, BEAT.dawn + 0.4, t), smoother(BEAT.dawn + 0.95, BEAT.dawn + 1.95, t)];
/** The sky turns a little while it fills, so that its depth is seen, and comes to rest before the morning. */
export const yawAt = (t: number, run: number) => 0.12 * (1 - smoother(BEAT.first, BEAT.dawn, t)) + 0.01 * Math.sin(run * 0.21);
export const dayAt = (t: number) => smooth(BEAT.dawn - 0.2, BEAT.high, t);
/** how much of the network is seen: it steps back while the building practises */
export const netShown = (t: number) => mix(mix(1, 0.5, smooth(BEAT.taken, BEAT.first + 0.8, t)), 0.66, smooth(BEAT.dawn + 0.6, BEAT.high, t));
