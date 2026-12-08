// What the large word does while it is on screen: the work of its field, done by the letters of
// its name. An act changes only what type can change: the two axes of the variable font (weight,
// width), where a letter sits and how it is turned, how present it is, and, for heat alone, its
// colour. `a` runs from 0 to 1 with the scroll; `t` is seconds, for the little that keeps moving
// when the page is still.

export type ActId = 'lattice' | 'warm' | 'focus' | 'shape' | 'settle';

/** A copy of the letter. Its place is given from the centre of the letter's own box, in px. */
export type Echo = {
	dx: number;
	dy: number;
	o: number;
	sc?: number;
	rot?: number;
	/** Axes of its own; without them it has the letter's. */
	axes?: [number, number];
};

export type Offset = {
	/** Displacement of the letter's centre, px. */
	dx: number;
	dy: number;
	sc: number;
	/** Degrees. */
	rot: number;
	/** Presence of the letter itself, 0..1. */
	o: number;
	echoes?: Echo[];
	/** Colour at the left edge, the middle and the right edge of the letter. */
	tint?: [string, string, string];
};

export type Row = {
	/** The baseline of the line of type, px from the top of the stage. */
	base: number;
};

export type ActCtx = {
	n: number;
	/** Font size of the word, px. */
	em: number;
	/** Centre of each letter where the line of type puts it (at a = 0). */
	nat: { x: number; y: number }[];
	/** Which line each letter is on, and the lines. */
	row: number[];
	rows: Row[];
	/** The part of the stage the word may use. */
	area: { l: number; t: number; w: number; h: number };
	/** Displacement a pointer has given each letter, px. */
	kick: Float32Array;
	/** A tall, narrow screen. */
	tall: boolean;
	/** 1 while the act is on stage; falls to 0 as the word leaves. */
	gain: number;
};

/** What the word is fitted to: the room, the width of its widest line per px of type, its lines. */
export type Fit = { w: number; h: number; per: number; lines: number; tall: boolean };

export type Act = {
	/** Copies kept ready behind each letter. */
	echoes: number;
	/** Keeps moving while the page is still. */
	live: boolean;
	/** Answers to the pointer. */
	spring: boolean;
	/** Each letter keeps a box of one width, whatever its axes do. */
	pitch: boolean;
	/** May be broken over lines on a tall, narrow screen. */
	breaks: boolean;
	/** Rules drawn with the word: one for each line it may have. */
	rules: number;
	/** Where the word sits in its room. */
	valign: 'start' | 'center' | 'end';
	/** Distance between two lines of the word, em. */
	lead: number;
	/** The axes that make the word as wide as it gets. It is fitted to its room as it is then. */
	wide: [number, number];
	size(fit: Fit): number;
	axes(a: number, t: number, i: number, ctx: ActCtx): [wght: number, wdth: number];
	pose(a: number, t: number, i: number, ctx: ActCtx): Offset;
	/** Rule k: from x0 to x1 at height y, px on the stage. */
	rule?(a: number, t: number, k: number, ctx: ActCtx): { x0: number; x1: number; y: number } | null;
};

export const REGULAR: [number, number] = [430, 100];
/** Distance between the lines of a word that says nothing else. */
export const LEAD = 0.84;

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
	const x = clamp(v);
	return x * x * (3 - 2 * x);
};
const ease = (v: number) => {
	const x = clamp(v);
	return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** A fixed number in 0..1 for letter i, stream k. */
export const rnd = (i: number, k: number) => {
	const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
	return s - Math.floor(s);
};
const none = (): Offset => ({ dx: 0, dy: 0, sc: 1, rot: 0, o: 1 });
/** As large as the room allows: the full width, or the full height. */
const fill = (f: Fit, lead = LEAD, head = 1) => Math.min(f.w / f.per, f.h / ((f.lines - 1) * lead + head));

// ---- molecules: the letters of one line lock into a unit cell, and the cell repeats ----------

const CELL_X = 0.7;
const CELL_Y = 0.82;
const TILES = 6;
type Tiling = {
	cols: number;
	rows: number;
	sc: number;
	/** How many cells stand above one another. */
	deep: number;
	tiles: { x: number; y: number; far: number }[];
};
const tilings = new WeakMap<object, Tiling>();
/** How the cell is repeated over the room: the arrangement that covers most of it. */
const tiling = (n: number, em: number, area: ActCtx['area']): Tiling => {
	const made = tilings.get(area);
	if (made) return made;
	const cols = Math.ceil(Math.sqrt(n));
	const rows = Math.ceil(n / cols);
	const perX = cols * CELL_X * em;
	const perY = rows * CELL_Y * em;
	let best = { tx: 1, ty: 1, sc: 0.7, cover: 0 };
	for (let tx = 1; tx <= TILES; tx++) {
		for (let ty = 1; tx * ty <= TILES; ty++) {
			if (tx * ty < Math.min(4, TILES)) continue;
			const sc = Math.min(area.w / (tx * perX), (area.h * 0.98) / (ty * perY), 1.5);
			const cover = tx * ty * sc * sc;
			if (cover > best.cover) best = { tx, ty, sc, cover };
		}
	}
	const tiles: Tiling['tiles'] = [];
	for (let y = 0; y < best.ty; y++) {
		for (let x = 0; x < best.tx; x++) {
			if (x + y > 0) tiles.push({ x: x * perX, y: y * perY, far: x + y });
		}
	}
	const out = { cols, rows, sc: best.sc, deep: best.ty, tiles };
	tilings.set(area, out);
	return out;
};
const lattice: Act = {
	echoes: TILES - 1,
	live: true,
	spring: false,
	pitch: false,
	breaks: false,
	rules: 0,
	valign: 'center',
	lead: LEAD,
	wide: REGULAR,
	size: (f) => Math.min(f.w / f.per, f.h * 0.62),
	axes: () => REGULAR,
	pose(a, t, i, { n, em, nat, area, gain }) {
		const { cols, rows, sc, deep, tiles } = tiling(n, em, area);
		const col = i % cols;
		const row = Math.floor(i / cols);
		const tx = area.l + (col + 0.5) * CELL_X * em * sc;
		const ty = area.t + area.h / 2 + (row - (rows * deep - 1) / 2) * CELL_Y * em * sc;
		const e = ease(a * 2.1 - i * 0.05);
		const hum = e * em * 0.004;
		const dx = (tx - nat[i].x) * e + Math.sin(t * 2.3 + i * 1.7) * hum;
		const dy = (ty - nat[i].y) * e + Math.cos(t * 1.9 + i * 2.3) * hum;
		const now = 1 + (sc - 1) * e;
		return {
			...none(),
			dx,
			dy,
			sc: now,
			echoes: tiles.map((c) => ({
				dx: dx + c.x * now,
				dy: dy + c.y * now,
				sc: now,
				// the crystal grows outwards from the first cell, each ring fainter than the last
				o:
					gain *
					0.5 *
					Math.pow(0.66, c.far - 1) *
					smooth((a - 0.36 - 0.13 * (c.far - 1) - i * 0.012) / 0.22)
			}))
		};
	}
};

// ---- heat: warmth enters at one end, spreads through the word, swells it, and rises ----------

const INK = [11, 11, 12];
const WARM = [240, 62, 20];
const GLOW = [255, 134, 38];
const RISERS = 3;
/** How warm the word is at u (0 its left end, 1 its right) once the scroll has come to a. */
const warmth = (a: number, u: number) => smooth((a * 1.42 - u * 0.92) / 0.5);
const colour = (a: number, t: number, u: number, gain: number) => {
	const h = Math.pow(warmth(a, u), 0.8) * gain;
	// once it is warm it does not stand still: a brighter band keeps travelling through it
	const band = h * (0.5 + 0.5 * Math.sin(Math.PI * 2 * (u * 0.9 - t * 0.11)));
	const c = INK.map((v, k) => {
		const warm = WARM[k] + (GLOW[k] - WARM[k]) * 0.7 * band;
		return Math.round(v + (warm - v) * h);
	});
	return `rgb(${c[0]},${c[1]},${c[2]})`;
};
const warm: Act = {
	echoes: RISERS,
	live: true,
	spring: false,
	pitch: false,
	breaks: true,
	rules: 0,
	valign: 'end',
	lead: LEAD,
	wide: [350, 120],
	size: (f) => fill(f, LEAD, 1.08) * 0.985,
	axes(a, t, i, { n }) {
		const h = warmth(a, (i + 0.5) / n);
		// thin and narrow when cold; what is warm takes more room, and pushes what is beside it
		return [120 + 230 * h + 7 * h * Math.sin(t * 1.3 - i * 0.9), 62 + 58 * h];
	},
	pose(a, t, i, { n, em, gain }) {
		const h = warmth(a, (i + 0.5) / n);
		const echoes: Echo[] = [];
		for (let k = 0; k < RISERS; k++) {
			// warm air leaves the letter upwards, again and again
			const f = (t * 0.17 + k / RISERS + rnd(i, 7) * 0.31) % 1;
			echoes.push({
				dx: Math.sin(f * 5 + i * 1.9 + k) * em * 0.018,
				dy: -em * (0.03 * h + 0.34 * f),
				sc: 1 + 0.035 * f,
				o: gain * h * 0.2 * Math.pow(Math.sin(Math.PI * f), 1.3)
			});
		}
		return {
			...none(),
			dy: -0.03 * em * h,
			echoes,
			tint: [colour(a, t, i / n, gain), colour(a, t, (i + 0.5) / n, gain), colour(a, t, (i + 1) / n, gain)]
		};
	}
};

// ---- inference: a letter that could be in many places comes to rest in one -------------------

const GUESSES = 7;
const focus: Act = {
	echoes: GUESSES,
	live: true,
	spring: false,
	pitch: false,
	breaks: true,
	rules: 0,
	valign: 'center',
	lead: LEAD,
	wide: REGULAR,
	size: (f) => fill(f) * 0.94,
	axes: (a) => [150 + 280 * Math.pow(clamp(a), 1.3), 100],
	pose(a, t, i, { em, gain }) {
		const left = 1 - ease(a);
		// the guesses close in step by step: each reading rules some of them out
		const far = em * Math.pow(left, 1.15);
		const echoes: Echo[] = [];
		for (let k = 0; k < GUESSES; k++) {
			const turn = Math.PI * 2 * rnd(i, k + 11) + t * 0.2 * (k % 2 ? 1 : -1);
			const r = 0.3 + 0.7 * rnd(i, k + 23);
			const out = clamp(a * (GUESSES + 2) - k * 0.9 - 1.2);
			echoes.push({
				dx: Math.cos(turn) * far * 0.46 * r,
				dy: Math.sin(turn) * far * 0.3 * r,
				o: gain * 0.24 * Math.pow(left, 0.55) * (1 - 0.7 * out)
			});
		}
		return { ...none(), o: 0.05 + 0.95 * Math.pow(clamp(a), 2.2), echoes };
	}
};

// ---- learning: every pass sets the word again a line lower, and less wrong -------------------

const passes = (tall: boolean) => (tall ? 5 : 4);
/** How wrong the word still is on line k. */
const wrong = (k: number, K: number) => Math.pow(1 - k / (K - 1), 1.7);
type Mould = { W: number; D: number; dy: number; sc: number; rot: number };
const mould = (i: number): Mould => ({
	W: 140 + 340 * rnd(i, 1),
	D: 64 + 60 * rnd(i, 2),
	dy: (rnd(i, 3) - 0.5) * 0.3,
	sc: 0.78 + 0.44 * rnd(i, 4),
	rot: (rnd(i, 5) - 0.5) * 17
});
const bent = (m: Mould, err: number): [number, number] => [430 + (m.W - 430) * err, 100 + (m.D - 100) * err];
const shape: Act = {
	echoes: 4,
	live: false,
	spring: false,
	pitch: true,
	breaks: false,
	rules: 0,
	valign: 'start',
	lead: LEAD,
	wide: REGULAR,
	size: (f) => {
		const K = passes(f.tall);
		// on a wide screen the passes step to the right as they go down, so one takes half the width
		return Math.min((f.w * (f.tall ? 1 : 0.5)) / f.per, f.h / ((K - 1) * 0.94 + 1.04));
	},
	axes(a, _t, i, { tall }) {
		const { err } = pass(a, passes(tall));
		return bent(mould(i), err);
	},
	pose(a, _t, i, { n, em, nat, area, tall, gain }) {
		const K = passes(tall);
		const { at, err } = pass(a, K);
		const wide = nat[n - 1].x - nat[0].x + 0.7 * em;
		const stepX = tall ? 0 : Math.max(0, (area.w - wide) / (K - 1));
		const stepY = Math.min(1.16 * em, (area.h - 1.02 * em) / (K - 1));
		const m = mould(i);
		const echoes: Echo[] = [];
		for (let k = 0; k < K - 1; k++) {
			// what a pass leaves behind stays where it was set, as it was
			const e = wrong(k, K);
			echoes.push({
				dx: (k - at) * stepX,
				dy: (k - at) * stepY + m.dy * em * e,
				sc: 1 + (m.sc - 1) * e,
				rot: m.rot * e,
				axes: bent(m, e),
				o: gain * (0.14 + 0.08 * k) * smooth((at - k) / 0.3)
			});
		}
		// the echoes are placed from the letter, which has itself moved down
		const dx = at * stepX;
		const dy = at * stepY;
		for (const e of echoes) {
			e.dx += dx;
			e.dy += dy;
		}
		return {
			...none(),
			dx,
			dy: dy + m.dy * em * err,
			sc: 1 + (m.sc - 1) * err,
			rot: m.rot * err,
			echoes
		};
	}
};
/** Which line the word is on (a whole number when it rests), and how wrong it still is. */
function pass(a: number, K: number) {
	const u = clamp((a - 0.03) / 0.93) * (K - 1);
	const k = Math.min(K - 2, Math.floor(u));
	const f = ease((u - k) / 0.72);
	const from = wrong(k, K);
	return { at: k + f, err: from + (wrong(k + 1, K) - from) * f };
}

// ---- control: the target line is drawn ahead, and the letters come to rest on it -------------

/** How far the line of row r has been drawn, 0..1 and a little beyond. */
const drawn = (a: number, r: number, R: number) => clamp(clamp((a - 0.04) / 0.86) * R - r) * 1.12;
const held = (a: number, i: number, { nat, area, row, rows }: ActCtx) => {
	const u = (nat[i].x - area.l) / area.w;
	// the line is there before the letter gives in to it
	return smooth((drawn(a, row[i], rows.length) - u - 0.03) / 0.17);
};
const settle: Act = {
	echoes: 0,
	live: true,
	spring: true,
	pitch: false,
	breaks: true,
	rules: 2,
	valign: 'center',
	lead: 1.12,
	wide: REGULAR,
	size: (f) => Math.min(f.w / f.per, f.h / ((f.lines - 1) * 1.12 + 1.5)) * 0.985,
	axes: (a, _t, i, ctx) => [330 + 100 * held(a, i, ctx), 100],
	pose(a, t, i, ctx) {
		const { em, kick } = ctx;
		const lock = held(a, i, ctx);
		const loose = 1 - lock;
		const swing = Math.PI * 2 * a * 2.3 + i * 0.9;
		return {
			...none(),
			dx: loose * em * 0.018 * Math.sin(swing * 0.7 + t * 0.9),
			dy:
				loose * em * (0.17 * Math.sin(swing) + 0.03 * Math.sin(t * 1.5 + i * 1.3)) +
				// it does not stop dead: it rings once, a little, and is still
				em * 0.03 * Math.sin(lock * Math.PI * 2.5) * loose * lock * 4 +
				kick[i],
			rot: loose * (8 * Math.cos(swing) + 2 * Math.sin(t * 1.2 + i))
		};
	},
	rule(a, _t, k, { em, area, rows }) {
		const row = rows[k];
		if (!row) return null;
		const far = Math.min(1, drawn(a, k, rows.length));
		if (far <= 0) return null;
		return { x0: area.l, x1: area.l + area.w * far, y: row.base + em * 0.045 };
	}
};

export const ACTS: Record<ActId, Act> = { lattice, warm, focus, shape, settle };
