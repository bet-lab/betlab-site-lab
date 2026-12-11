// The light of a room. A room is lit in the colours of its person's research areas, dot by dot: every
// dot takes one of those colours, so a room of one area shines in that colour and a room of several
// mixes them in the eye, the way the site's pictures are made of dots. A person with no areas yet
// has the plain light of a lamp. Every room has the same lamp, the same number of dots and the same
// strength: only the colours differ, never the amount.
import { areasOf, type Person } from '#lib/site/people.js';
import { topics } from '#lib/site/topics.js';

export type RGB = [number, number, number];

/** OKLCH to sRGB (0…255), clipped. */
export const oklch = (L: number, C: number, h: number): RGB => {
	const a = C * Math.cos((h * Math.PI) / 180);
	const b = C * Math.sin((h * Math.PI) / 180);
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	const lin = [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	];
	return lin.map((x) => {
		const c = Math.min(1, Math.max(0, x));
		return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
	}) as RGB;
};

/** The light of a lamp, for a person with no areas. */
export const LAMP: RGB = oklch(0.9, 0.035, 82);
/** The colour an area's light takes at night. */
export const areaLight = (hue: number): RGB => oklch(0.8, 0.12, hue);

/** The colours of a person's room: one per research area, or the lamp. */
export const lightOf = (p: Person): RGB[] => {
	const ids = areasOf(p);
	return ids.length ? ids.map((id) => areaLight(topics.find((t) => t.id === id)!.hue)) : [LAMP];
};

export const css = ([r, g, b]: RGB, a = 1) => `rgb(${r} ${g} ${b} / ${a})`;

/** A steady random number for a cell (0…1). */
export const hash = (x: number, y: number, s = 0) => {
	let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	h ^= h >>> 16;
	return (h >>> 0) / 4294967296;
};

const smooth = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/**
 * How much light reaches a point of a room (0…1): a row of lamps under the ceiling, its light
 * falling into the room and pooling on the floor, and a very little everywhere. u, v run 0…1 across
 * and down the room; aspect is its width over its height; at is where along the ceiling the lamps hang.
 */
export const field = (u: number, v: number, aspect: number, at = 0.5) => {
	// a wide room is lit by the same lamp: its light covers less of the width
	const spread = 0.3 * (aspect <= 1 ? 1 : aspect ** -0.55);
	const du = (u - at) / spread;
	const lamp = Math.exp(-du * du) * Math.exp(-((v / 0.5) ** 2));
	const pool = 0.24 * Math.exp(-(((u - at) / (spread * 0.85)) ** 2)) * Math.exp(-(((1 - v) / 0.07) ** 2));
	const fill = 0.05 + 0.05 * (1 - v);
	return Math.min(1, 0.95 * lamp + pool + fill);
};

/**
 * Which of a room's colours a dot takes: the row of lamps is split into one length per colour, and
 * the light under each length takes its colour, the lengths meeting in a dither of both.
 */
export const tone = (u: number, n: number, r: number, at = 0.5, span = 0.5) => {
	if (n < 2) return 0;
	const x = ((u - at) / span + 0.5) * n - 0.5;
	const lo = Math.floor(x);
	const k = r < x - lo ? lo + 1 : lo;
	return Math.min(n - 1, Math.max(0, k));
};

export type Box = { x: number; y: number; w: number; h: number };

/** Light kept away from the words in a room (1 = untouched, down to 0.22 right behind them), with a
 *  soft round edge so no box shows. */
export const shade = (x: number, y: number, boxes: Box[], reach = 40) => {
	let k = 1;
	for (const b of boxes) {
		const dx = Math.max(b.x - x, 0, x - (b.x + b.w));
		const dy = Math.max(b.y - y, 0, y - (b.y + b.h));
		k = Math.min(k, 0.22 + 0.78 * smooth(-6, Math.max(reach, b.h * 0.8), Math.hypot(dx, dy)));
	}
	return k;
};
