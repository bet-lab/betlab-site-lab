// What the models draw over the plates. Every curve here is computed from a small formula (the
// assumptions are listed in notes/r4-twin.md), in the pixels of the plate it is drawn on.
import { PLANT_AT } from './plates.js';

type Pt = readonly [number, number];
const r1 = (n: number) => Math.round(n * 10) / 10;
const path = (pts: Pt[]) => 'M' + pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L');
const range = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

/** A repeatable stand-in for measurement noise. */
const noise = (seed: number) => () => {
	seed = (seed * 1664525 + 1013904223) % 4294967296;
	return seed / 4294967296 - 0.5;
};

/* ── the plant ─────────────────────────────────────────────────────────────────────────────── */

/** Output of the panel over a day, as a share of its peak: a clear-sky curve with an afternoon of
 *  passing cloud. */
const sun = (u: number) => Math.sin(Math.PI * (0.06 + 0.9 * u)) ** 1.5 * (1 - 0.22 * Math.exp(-(((u - 0.68) / 0.09) ** 2)));
/** How far the forecast can be off, growing with how far ahead it looks. */
const doubt = (u: number) => 0.035 + 0.2 * u ** 0.8;

const T = PLANT_AT.panelTop;
const FC = { x0: T.x0, x1: T.x1 + 40, base: 742, height: 150 };
const fx = (u: number) => FC.x0 + (FC.x1 - FC.x0) * u;
const fy = (v: number) => FC.base - FC.height * Math.max(0, Math.min(1.12, v));
const us = range(48);

/** The forecast drawn above the panel: the expected output and the band it may fall in. */
export const forecast = {
	base: `M${FC.x0} ${FC.base}H${FC.x1}`,
	mean: path(us.map((u) => [fx(u), fy(sun(u))])),
	band: path([...us.map((u): Pt => [fx(u), fy(sun(u) + doubt(u))]), ...[...us].reverse().map((u): Pt => [fx(u), fy(sun(u) - doubt(u))])]) + 'Z',
	label: { x: (FC.x0 + FC.x1) / 2, y: FC.base - FC.height * 1.12 - 8 }
};

const P = PLANT_AT.pump;
const SC = { x0: P.x0 + 8, x1: P.x1 - 8, base: 1070, height: 58, slots: 12 };
/** The heat pump follows the panel: off, half or full load in each of twelve slots. */
const load = Array.from({ length: SC.slots }, (_, i) => {
	const v = sun((i + 0.5) / SC.slots);
	return v > 0.62 ? 1 : v > 0.3 ? 0.5 : 0;
});
const slot = (SC.x1 - SC.x0) / SC.slots;

/** The schedule drawn over the heat pump: one stepped line, the slots it runs in. */
export const schedule = {
	base: `M${SC.x0} ${SC.base}H${SC.x1}`,
	steps:
		`M${SC.x0} ${SC.base}` +
		load.map((v, i) => `V${r1(SC.base - SC.height * v)}H${r1(SC.x0 + slot * (i + 1))}`).join('') +
		`V${SC.base}`,
	label: { x: (SC.x0 + SC.x1) / 2, y: SC.base - SC.height - 8 }
};

const K = PLANT_AT.tank;
/** A charged, stratified tank: hot water on top, a thin thermocline, cold water below. The share
 *  of the way from cold to hot at a height (0 at the top, 1 at the bottom). */
const warmth = (z: number) => 0.5 * (1 - Math.tanh((z - 0.56) / 0.2));
const LAYERS = 7;

/** The heat in the tank, as layers: the hotter, the deeper the red; the cold ones grey. */
export const store = {
	layers: Array.from({ length: LAYERS }, (_, i) => {
		const y0 = K.top + ((K.bottom - K.top) * i) / LAYERS;
		return { x: K.x0, y: r1(y0), w: K.x1 - K.x0, h: r1((K.bottom - K.top) / LAYERS), warm: r1(warmth((i + 0.5) / LAYERS) * 100) / 100 };
	}),
	label: { x: (K.x0 + K.x1) / 2, y: K.top - 172 }
};

/* ── the research areas ────────────────────────────────────────────────────────────────────── */

/** Probabilistic decision making: each size of heat pump with the spread of what it would cost
 *  over the years, drawn as a density over the unit. The narrow one is the choice. */
const UNITS = [
	{ x0: 120, x1: 455, top: 710, mu: 0.52, sd: 0.3 },
	{ x0: 502, x1: 905, top: 625, mu: 0.5, sd: 0.21 },
	{ x0: 952, x1: 1445, top: 545, mu: 0.5, sd: 0.115 },
	{ x0: 1493, x1: 1928, top: 332, mu: 0.44, sd: 0.25 }
];
export const spreads = UNITS.map((unit, i) => {
	const base = unit.top - 36;
	const height = Math.min(150, 15 / unit.sd);
	const at = (u: number): Pt => [unit.x0 + (unit.x1 - unit.x0) * u, base - height * Math.exp(-0.5 * ((u - unit.mu) / unit.sd) ** 2)];
	return {
		base: `M${unit.x0} ${base}H${unit.x1}`,
		curve: path(range(40).map(at)),
		/** the expected value, a tick down to the base */
		mean: `M${r1(at(unit.mu)[0])} ${r1(at(unit.mu)[1])}V${base}`,
		chosen: i === 2
	};
});

/** AI-driven forecasting and control: what the mast has measured, what the model expects next and
 *  how sure it is, and the moves the controller plans from it. */
export const outlook = (() => {
	const now = 745;
	const level = 150;
	const jitter = noise(7);
	let v = 0;
	const seen: Pt[] = range(46).map((u) => {
		v = 0.82 * v + jitter() * 34;
		return [250 + (now - 250) * u, level + v + 18 * Math.sin(u * 5.2)];
	});
	const last = seen[seen.length - 1][1];
	const ahead = (u: number) => level + (last - level) * Math.exp(-u * 5) - 26 * Math.sin(u * 3.4) * u ** 0.6;
	const wide = (u: number) => 5 + 66 * Math.sqrt(u);
	const x = (u: number) => now + (1510 - now) * u;
	const steps = 9;
	const w = (1510 - 1165) / steps;
	const moves = Array.from({ length: steps }, (_, i) => {
		const u = (1165 + w * (i + 0.5) - now) / (1510 - now);
		return Math.round((0.5 + (ahead(u) - level) / 60) * 4) / 4;
	});
	const y = (m: number) => r1(452 - 54 * Math.max(0, Math.min(1, m)));
	return {
		seen: path(seen),
		mean: path(range(40).map((u) => [x(u), ahead(u)])),
		band: path([...range(40).map((u): Pt => [x(u), ahead(u) - wide(u)]), ...range(40).reverse().map((u): Pt => [x(u), ahead(u) + wide(u)])]) + 'Z',
		now: `M${now} ${r1(last - 22)}V${r1(last + 22)}`,
		base: 'M1165 452H1510',
		/** the move applied now, and the ones planned after it */
		first: `M1165 ${y(moves[0])}H${r1(1165 + w)}`,
		rest: `M${r1(1165 + w)} ${y(moves[0])}` + moves.slice(1).map((m, i) => `V${y(m)}H${r1(1165 + w * (i + 2))}`).join('')
	};
})();

/** Exergy analysis: the same heat on its way from the tank to the room. The exergy share of heat at
 *  a temperature T, with the outdoor air at T0, is 1 − T0 / T (both in kelvin). */
const T0 = 273.15;
export const exergyShare = (celsius: number) => 1 - T0 / (celsius + 273.15);
const pct = (v: number) => (v * 100).toFixed(1);
export const quality = (() => {
	const y = 336;
	const h = 26;
	/** along the plate: the tank, the pipe, the radiator (water cooling as it gives off heat), the room */
	const temp = (x: number) => (x < 920 ? 60 : x < 1840 ? 60 - (20 * (x - 920)) / 920 : 20);
	const top = exergyShare(60);
	const cuts = [255, 498, 920, 1150, 1380, 1610, 1840, 1960];
	return {
		y,
		h,
		x0: cuts[0],
		x1: cuts[cuts.length - 1],
		/** the band in pieces; each as deep a red as its exergy share */
		parts: cuts.slice(0, -1).map((x, i) => {
			const share = exergyShare(temp((x + cuts[i + 1]) / 2));
			return { x, w: cuts[i + 1] - x, deep: r1((share / top) * 100) / 100 };
		}),
		stations: [
			{ x: 255, what: 'Tank, 60 °C', share: pct(exergyShare(60)) },
			{ x: 920, what: 'Radiator, 50 °C', share: pct(exergyShare(50)) },
			{ x: 1840, what: 'Room, 20 °C', share: pct(exergyShare(20)) }
		]
	};
})();

/** Renewable energy systems: two sources with opposite characters. The sun over a day, and the
 *  ground, whose yearly swing of temperature dies out with depth (amplitude ∝ e^(−z/d)). */
export const sources = (() => {
	const s = { x0: 690, x1: 1120, base: 205, height: 122 };
	const g = { x: 1712, top: 340, bottom: 940, swing: 96, depth: 0.27 };
	const side = (sign: number) =>
		path(range(36).map((u): Pt => [g.x + sign * g.swing * Math.exp(-u / g.depth), g.top + (g.bottom - g.top) * u]));
	return {
		sunBase: `M${s.x0} ${s.base}H${s.x1}`,
		sun: path(range(40).map((u): Pt => [s.x0 + (s.x1 - s.x0) * u, s.base - s.height * Math.sin(Math.PI * u) ** 1.3])),
		surface: `M${g.x - g.swing - 18} ${g.top}H${g.x + g.swing + 18}`,
		summer: side(1),
		winter: side(-1),
		/** the temperature the ground keeps all year */
		steady: `M${g.x} ${g.top}V${g.bottom}`
	};
})();

/** Indoor and urban environment: lines of equal temperature between a cold window and a seated
 *  person. Cooled air falls along the glass and spreads over the floor, so the lines lean out
 *  towards the feet. */
export const field = range(4).map((_, i) => {
	const top = 952 + i * 30;
	const floor = 1004 + i * 61;
	const y0 = 128;
	const y1 = 1046;
	return {
		curve: path(range(32).map((u): Pt => [top + (floor - top) * u ** 2.5, y0 + (y1 - y0) * u])),
		/** the one that reaches the ankles */
		reach: i === 4
	};
});
