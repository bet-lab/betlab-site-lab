// The world is one long studio wall with a single beam of light running left to right.
// Eight plates (pictures) stand along it; the camera travels along the beam as the page scrolls.
// Every horizontal measure here is in plate widths, with the first plate centred on 0.

import { PLATE_H, PLATE_W } from './media.js';

export const AR = PLATE_W / PLATE_H;
/** Height of the beam inside every plate, as a fraction of the plate height. */
export const BEAM = 0.7293;
/** On narrow stages a plate is this many stage widths wide. */
export const NARROW = 1.95;
/** Where the band of plates sits when it is shorter than the stage (0 top, 1 bottom). */
export const DROP = 0.5;
/** Softness of the edge where the light is arriving, in plate widths. */
export const SOFT = 0.05;

export type PlateId =
	| 'hero'
	| 'mol'
	| 'heat'
	| 'forecast'
	| 'ml'
	| 'mpc'
	| 'path'
	| 'end';

type PlateSpec = {
	id: PlateId;
	/** Distance from the previous plate's centre. */
	gap: number;
	/** Where the glass starts and ends inside the plate (0..1). */
	a: number;
	b: number;
	/** What the camera frames when the whole of it fits; defaults to the glass. */
	wide?: [number, number];
	/** The plate holds a row of separate pieces. */
	pieces?: boolean;
	/** Where the highest glass begins, from the top of the plate (0..1). */
	top?: number;
};

const SPECS: PlateSpec[] = [
	{ id: 'hero', gap: 0, a: 0.2, b: 0.8 },
	// The five fields, from the scale of a molecule to that of a plant. a and b are where the beam
	// meets the first and leaves the last glass (the turbines' towers; the tank's valve); the turbines
	// are framed by the reach of their blades.
	{ id: 'mol', gap: 0.85, a: 0.329, b: 0.671, top: 0.555 },
	{ id: 'heat', gap: 0.75, a: 0.273, b: 0.725, top: 0.601 },
	{ id: 'forecast', gap: 0.75, a: 0.344, b: 0.656, wide: [0.28, 0.72], top: 0.399 },
	{ id: 'ml', gap: 0.75, a: 0.307, b: 0.693, top: 0.621 },
	{ id: 'mpc', gap: 0.75, a: 0.251, b: 0.748, top: 0.589 },
	{ id: 'path', gap: 0.87, a: 0.148, b: 0.852, pieces: true, top: 0.63 },
	{ id: 'end', gap: 0.93, a: 0.21, b: 0.45, wide: [0.245, 0.725] }
];

export type Plate = {
	id: PlateId;
	index: number;
	/** Centre of the plate in the world. */
	c: number;
	/** Where the light enters and leaves the glass, in the world. */
	entry: number;
	exit: number;
	/** Width of the soft left edge that blends this plate over the one before it (0..1). */
	feather: number;
	/** Where the highest glass begins, from the top of the plate (0..1), where it is known. */
	top?: number;
};

let at = 0;
export const PLATES: Plate[] = SPECS.map((spec, index) => {
	at += spec.gap;
	return {
		id: spec.id,
		index,
		c: at,
		entry: at - 0.5 + spec.a,
		exit: at - 0.5 + spec.b,
		feather: index === 0 ? 0 : 1 - spec.gap,
		top: spec.top
	};
});

export const plate = (id: PlateId) => PLATES.find((p) => p.id === id)!;

export type Frame = {
	w: number;
	h: number;
	/** Plate size and top edge on the stage, in px. */
	wp: number;
	hp: number;
	pt: number;
	/** Half of the stage width, in plate widths. */
	hv: number;
	/** 0 when plates fill the stage height, 1 when they sit in it as a band. */
	band: number;
};

export function frame(w: number, h: number): Frame {
	const hp = Math.min(Math.max(h, w / AR), (w * NARROW) / AR);
	const wp = hp * AR;
	return {
		w,
		h,
		wp,
		hp,
		pt: (h - hp) * (hp > h ? 0.8 : DROP),
		hv: w / (2 * wp),
		band: hp < h - 0.5 ? 1 : 0
	};
}

/** The highest glass on the wall (the turbines' blade tips), from the top of the plate. */
const HIGHEST = Math.min(...SPECS.flatMap((spec) => (spec.top === undefined ? [] : [spec.top])));

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Where the bottom of a field's heading falls on a stage of this size, in pixels from its top, as the
 *  stage's styles set it: under the header (72px at most), a name on one line, and two lines under it.
 *  This is the turbines' heading; the other fields' glass stands lower. */
function headingBottom(w: number, h: number) {
	const name = clamp(Math.min(w * 0.03, h * 0.05), 24, 40) * 1.14;
	const line = clamp(w * 0.012, 15, 17) * 1.5;
	return 72 + clamp(h * 0.055, 18, 60) + name + clamp(h * 0.016, 10, 14) + 2 * line;
}

/** Whether a stage of this size holds a field's heading above its glass, with 16px between them. A stage
 *  wide for its height shows the plates large and crops their tops; past this, the page is laid out
 *  still. */
export function holdsWords(w: number, h: number) {
	const f = frame(w, h);
	return f.pt + f.hp * HIGHEST >= headingBottom(w, h) + 16;
}

// --- The scroll script -------------------------------------------------------------------------

/** How long the camera takes to reach each plate and how long it stays, in screens of scroll. */
const TRAVEL = [0, 0.45, 0.38, 0.38, 0.38, 0.38, 0.4, 0.4];
const STAY = [0.08, 0.18, 0.18, 0.18, 0.18, 0.18, 0.4, 0.28];
const DRIFT = 0.012;

export type Stop = { arrive: number; leave: number; from: number; to: number };
export type Script = { stops: Stop[]; length: number; cam: Curve; head: Curve };

/** Where the camera rests on a plate: centred when the glass fits, otherwise it pans across it. */
function rest(index: number, hv: number): [number, number] {
	const spec = SPECS[index];
	const base = PLATES[index].c - 0.5;
	const reach = hv * 0.86;
	const fits = (r: [number, number]) => r[1] - r[0] <= 2 * reach;
	let range: [number, number] = [spec.a, spec.b];
	if (spec.wide && fits(spec.wide)) range = spec.wide;
	if (fits(range)) {
		const mid = base + (range[0] + range[1]) / 2;
		// The first screen starts exactly on its composition; the others drift through theirs.
		return index === 0 ? [mid, mid + DRIFT] : [mid - DRIFT, mid + DRIFT];
	}
	const from = base + range[0] + reach;
	const to = base + range[1] - reach;
	// The first screen rests on the end where the light leaves the glass.
	return index === 0 ? [to, to + DRIFT] : [from, to];
}

export function script(hv: number): Script {
	const stops: Stop[] = [];
	let t = 0;
	for (let i = 0; i < PLATES.length; i++) {
		const arrive = t + TRAVEL[i];
		const leave = arrive + STAY[i];
		const [from, to] = rest(i, hv);
		stops.push({ arrive, leave, from, to });
		t = leave;
	}
	const camKeys: [number, number][] = [];
	for (const s of stops) camKeys.push([s.arrive, s.from], [s.leave, s.to]);

	// The light waits at the face of the next piece of glass while the camera sets off, crosses the
	// glass as it comes into view, then runs on to the piece after it.
	const wait = (i: number) => PLATES[i].entry - 0.012;
	const lead = hv * 0.6;
	const headKeys: [number, number][] = [[0, wait(1)]];
	for (let i = 1; i < PLATES.length; i++) {
		const s = stops[i];
		const start = stops[i - 1].leave;
		const span = s.arrive - start;
		const lit = PLATES[i].exit + 0.03;
		const next = i + 1 < PLATES.length ? wait(i + 1) : PLATES[i].c + 0.6;
		const pans = s.to - s.from > 4 * DRIFT;
		headKeys.push([start + span * 0.52, wait(i)]);
		if (pans || SPECS[i].pieces) {
			// A row of pieces lights up one piece at a time while the camera stays with it. Where the
			// camera has to pan across the row, the light keeps a little ahead of it.
			const first = PLATES[i].entry + (PLATES[i].exit - PLATES[i].entry) * 0.26;
			headKeys.push([s.arrive, pans ? Math.min(lit, s.from + lead) : first]);
			headKeys.push([s.arrive + (s.leave - s.arrive) * 0.72, lit]);
			headKeys.push([s.leave, next]);
		} else {
			headKeys.push([start + span * 0.92, lit]);
			headKeys.push([s.arrive + Math.min(0.14, (s.leave - s.arrive) * 0.7), next]);
		}
	}
	return { stops, length: t, cam: curve(camKeys), head: curve(headKeys) };
}

/** Total scroll length of the pinned stage in screens; the same on every screen size. */
export const LENGTH = TRAVEL.reduce((a, b) => a + b, 0) + STAY.reduce((a, b) => a + b, 0);

// --- Monotone cubic interpolation (Fritsch–Carlson): smooth, and it never overshoots a key. ------

export type Curve = (x: number) => number;

export function curve(keys: [number, number][]): Curve {
	const n = keys.length;
	const xs = keys.map((k) => k[0]);
	const ys = keys.map((k) => k[1]);
	const d: number[] = [];
	for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i] || 1e-9));
	const m: number[] = [d[0]];
	for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
	m.push(d[n - 2]);
	for (let i = 0; i < n - 1; i++) {
		if (d[i] === 0) {
			m[i] = 0;
			m[i + 1] = 0;
			continue;
		}
		const a = m[i] / d[i];
		const b = m[i + 1] / d[i];
		const s = a * a + b * b;
		if (s > 9) {
			const k = 3 / Math.sqrt(s);
			m[i] = k * a * d[i];
			m[i + 1] = k * b * d[i];
		}
	}
	return (x: number) => {
		if (x <= xs[0]) return ys[0];
		if (x >= xs[n - 1]) return ys[n - 1];
		let i = 0;
		while (x > xs[i + 1]) i++;
		const h = xs[i + 1] - xs[i];
		const t = (x - xs[i]) / h;
		const t2 = t * t;
		const t3 = t2 * t;
		return (
			(2 * t3 - 3 * t2 + 1) * ys[i] +
			(t3 - 2 * t2 + t) * h * m[i] +
			(-2 * t3 + 3 * t2) * ys[i + 1] +
			(t3 - t2) * h * m[i + 1]
		);
	};
}
