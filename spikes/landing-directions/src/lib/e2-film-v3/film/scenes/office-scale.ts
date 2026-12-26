// The office's room and the scale its people are read on (office.ts): seven points of thermal sensation (ASHRAE 55, ISO
// 7730), −3 cold … 0 neutral … +3 hot, as the predicted mean vote (PMV) places someone on it from six inputs.
//
// The scale's colour runs from white at 0 (neutral) through red towards +3 (hot) and through blue towards −3 (cold): the
// red–blue diverging scheme (ColorBrewer RdBu, its middle made white), its stops met in OKLab and opened up near the middle
// so that the room's own spread (to about ±1.4) shows in it.
import { clamp } from '../types.js';

/** The room: its air and its surfaces (°C), the humidity (%), and the air's speed (m/s: nearly still). */
export const ROOM = { ta: 23, tr: 23, rh: 30, v: 0.1 };
/** Full sun on someone seated by the window raises their mean radiant temperature by this (K): the effect of direct sun
 *  through glazing on a seated body, as ASHRAE 55's SolarCal estimates it for a low winter sun. */
export const SUN_DTR = 12;
/** Under the ceiling slot's fall of air: this much cooler (K) and faster (m/s) at its fullest. */
export const JET = { dt: 2, dv: 0.3 };

/** The six inputs of one person's PMV: the air's temperature round them, the mean radiant temperature of what they see, the
 *  air's speed (relative to a moving body), the humidity, their activity and their clothing. */
export type Inputs = { ta: number; tr: number; v: number; rh: number; met: number; clo: number };

/** ASHRAE 55's limits of PMV for a comfortable room. */
export const COMFORT = 0.5;
/** The scale's ends. */
export const SCALE = 3;
export const within = (p: number) => Math.abs(p) <= COMFORT;
/** Where a PMV sits along the scale (0..1). */
export const toAxis = (p: number) => clamp((p + SCALE) / (2 * SCALE));
/** A PMV as it is written out in full. */
export const signed = (p: number) => `${p > 0.005 ? '+' : p < -0.005 ? '−' : ''}${Math.abs(p).toFixed(2)}`;

/** The scheme's stops, −3 … +3 (ColorBrewer RdBu, eleven classes; its middle, #f7f7f7, made white). */
const STOPS = ['#053061', '#2166ac', '#4393c3', '#92c5de', '#d1e5f0', '#ffffff', '#fddbc7', '#f4a582', '#d6604d', '#b2182b', '#67001f'];
/** How the scale is opened up near its middle: a PMV p sits at sign(p)·(|p|/3)^OPEN along the stops. */
export const OPEN = 0.75;
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const toLab = (hex: string) => {
	const [r, g, b] = [1, 3, 5].map((k) => lin(parseInt(hex.slice(k, k + 2), 16) / 255));
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
	];
};
export const LAB = STOPS.map(toLab);
/** Where a PMV sits along the stops (0 … 10). */
const along = (p: number) => {
	const x = clamp(p / SCALE, -1, 1);
	return (Math.sign(x) * Math.abs(x) ** OPEN + 1) * 0.5 * (STOPS.length - 1);
};
/** The scale's colour at a PMV, in OKLab. */
export const labAt = (p: number) => {
	const x = along(p);
	const k = Math.min(Math.floor(x), STOPS.length - 2);
	const w = x - k;
	return LAB[k].map((v, j) => v + (LAB[k + 1][j] - v) * w);
};
/** …and as CSS (sRGB), for the panel and the note. */
export const cssB = (p: number) => {
	const [L_, a, b] = labAt(p);
	const l = (L_ + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L_ - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L_ - 0.0894841775 * a - 1.291485548 * b) ** 3;
	const rgb = [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	];
	return `rgb(${rgb.map((c) => Math.round(clamp(gam(clamp(c))) * 255)).join(' ')})`;
};
/** The axis in that colour end to end, white at its middle (49 stops, evenly spaced). */
export const RAMP_B = Array.from({ length: 49 }, (_, k) => cssB(-SCALE + (k / 48) * 2 * SCALE));
/** The colour of a dot or a mark: white within the comfort range, the scale's outside it. */
export const dotB = (p: number) => (within(p) ? '#fff' : cssB(p));
