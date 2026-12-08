// How each state is looked at and lit: where the camera is, where the picture sits on the
// screen, and the lights the metal reflects. One set for a wide screen, one for a tall one; the
// page blends between them by the shape of the viewport, and between two states while the front
// between them crosses the surface.

import type { SurfaceState } from './content.js';

export type Look = {
	/** Downward pitch of the camera and half of its vertical field of view, in degrees. */
	pitch: number;
	fov: number;
	/** Where the picture's centre sits, as a share of the viewport (x from the left, y from the top). */
	at: [number, number];
	/** The way the picture runs into the distance: degrees to the right of straight ahead. */
	turn: number;
	/** Light along the horizon, the fill of the sky, and what distance fades into. */
	glow: [number, number, number];
	fill: [number, number, number];
	haze: [number, number, number];
	/** Two soft panels of light: degrees to the right, degrees up, half width, half height, edge, colour. */
	key: [number, number, number, number, number, number, number, number];
	bar: [number, number, number, number, number, number, number, number];
	/** A ring of light with a few bright points on it: radius, thickness, colour. */
	ring: [number, number, number, number, number];
	/** Lamps overhead and behind the viewer: only slopes that face the viewer show them. */
	top: [number, number, number];
	/** The tint of the metal. */
	metal: [number, number, number];
};

const mul = (c: [number, number, number], k: number): [number, number, number] => [
	c[0] * k,
	c[1] * k,
	c[2] * k
];

const WARM: [number, number, number] = [1, 0.955, 0.9];
const COOL: [number, number, number] = [0.86, 0.91, 0.98];
const ICE: [number, number, number] = [0.76, 0.9, 1];
const AMBER: [number, number, number] = [1, 0.6, 0.28];
const VIOLET: [number, number, number] = [0.84, 0.85, 1];
const GOLD: [number, number, number] = [1, 0.9, 0.72];
const TEAL: [number, number, number] = [0.8, 0.96, 0.93];
const NONE: [number, number, number, number, number] = [0.2, 0.01, 0, 0, 0];

// On a wide screen the words lie at the lower left. Every light a level surface would show
// stands to the right of straight ahead, so its mirror image falls beside the words, not under
// them: `key` is a broad soft panel that gives the water its body, `bar` a thin bright strip
// that the waves break into lines.
const WIDE: Record<SurfaceState, Look> = {
	open: {
		pitch: 18.5,
		fov: 25,
		at: [0.66, 0.6],
		turn: 0,
		glow: WARM,
		fill: mul(COOL, 0.013),
		haze: mul(WARM, 0.5),
		key: [30, 27, 0.3, 0.09, 0.2, ...mul(COOL, 0.17)],
		bar: [30, 16, 0.38, 0.007, 0.01, ...mul(WARM, 0.5)],
		ring: NONE,
		top: mul(WARM, 0.8),
		metal: [0.93, 0.95, 0.985]
	},
	lattice: {
		pitch: 20.5,
		fov: 24,
		at: [0.62, 0.56],
		turn: 0,
		glow: mul(ICE, 1.05),
		fill: mul(ICE, 0.016),
		haze: mul(ICE, 0.5),
		key: [12, 34, 0.5, 0.22, 0.1, ...mul(ICE, 0.42)],
		bar: [-34, 16, 0.4, 0.02, 0.02, ...mul(ICE, 0.7)],
		ring: NONE,
		top: mul(ICE, 1.0),
		metal: [0.9, 0.95, 1]
	},
	molten: {
		pitch: 19.5,
		fov: 26,
		at: [0.62, 0.52],
		turn: 0,
		glow: mul(AMBER, 0.8),
		fill: [0.012, 0.0085, 0.008],
		haze: mul(AMBER, 0.3),
		key: [24, 36, 0.3, 0.1, 0.1, 0.1, 0.085, 0.075],
		bar: [-30, 14, 0.4, 0.012, 0.02, ...mul(AMBER, 0.28)],
		ring: NONE,
		top: [0.5, 0.4, 0.34],
		metal: [1, 0.94, 0.88]
	},
	resolve: {
		pitch: 33.5,
		fov: 25,
		at: [0.655, 0.5],
		turn: 0,
		glow: mul(VIOLET, 0.5),
		fill: mul(VIOLET, 0.011),
		haze: mul(VIOLET, 0.02),
		key: [44, 20, 0.16, 0.04, 0.12, ...mul(VIOLET, 0.06)],
		bar: [0, 80, 0.01, 0.006, 0.01, 0, 0, 0],
		ring: [0.215, 0.0052, ...mul(VIOLET, 1.5)],
		top: mul(VIOLET, 0.3),
		metal: [0.93, 0.94, 1]
	},
	practice: {
		pitch: 22.5,
		fov: 28,
		at: [0.7, 0.6],
		turn: 0,
		glow: mul(GOLD, 0.95),
		fill: mul(COOL, 0.014),
		haze: mul(GOLD, 0.46),
		key: [30, 34, 0.34, 0.12, 0.22, ...mul(WARM, 0.2)],
		bar: [34, 19, 0.3, 0.008, 0.012, ...mul(GOLD, 0.5)],
		ring: NONE,
		top: [1.25, 1.2, 1.1],
		metal: [0.97, 0.96, 0.95]
	},
	steady: {
		pitch: 16.5,
		fov: 25,
		at: [0.62, 0.55],
		turn: 0,
		glow: mul(TEAL, 0.95),
		fill: mul(TEAL, 0.013),
		haze: mul(TEAL, 0.46),
		key: [32, 25, 0.28, 0.08, 0.2, ...mul(TEAL, 0.17)],
		bar: [32, 14, 0.36, 0.007, 0.01, ...mul(TEAL, 0.5)],
		ring: NONE,
		top: mul(TEAL, 0.9),
		metal: [0.93, 0.97, 0.97]
	},
	align: {
		pitch: 17.5,
		fov: 25,
		at: [0.66, 0.5],
		turn: 0,
		glow: WARM,
		fill: mul(COOL, 0.013),
		haze: mul(WARM, 0.5),
		key: [30, 22, 0.3, 0.07, 0.18, ...mul(COOL, 0.2)],
		bar: [28, 12, 0.36, 0.007, 0.01, ...mul(WARM, 0.5)],
		ring: NONE,
		top: mul(WARM, 0.8),
		metal: [0.93, 0.95, 0.985]
	},
	swell: {
		pitch: 18.5,
		fov: 25,
		at: [0.66, 0.5],
		turn: 0,
		glow: mul(WARM, 0.9),
		fill: mul(COOL, 0.013),
		haze: mul(WARM, 0.45),
		key: [32, 20, 0.28, 0.06, 0.18, ...mul(COOL, 0.22)],
		bar: [30, 10, 0.36, 0.007, 0.01, ...mul(WARM, 0.5)],
		ring: NONE,
		top: mul(WARM, 0.7),
		metal: [0.93, 0.95, 0.985]
	},
	still: {
		pitch: 15.5,
		fov: 25,
		at: [0.72, 0.56],
		turn: 0,
		glow: mul(WARM, 1.75),
		fill: mul(WARM, 0.016),
		haze: mul(WARM, 0.85),
		key: [34, 24, 0.22, 0.07, 0.2, ...mul(WARM, 0.14)],
		bar: [34, 13, 0.3, 0.006, 0.01, ...mul(WARM, 0.4)],
		ring: NONE,
		top: mul(WARM, 0.7),
		metal: [0.95, 0.95, 0.97]
	}
};

// A tall screen looks down more steeply. The words lie along the bottom, so the lights hang
// low enough for their mirror images to fall in the upper half, and the picture sits there too.
const TALL: Record<SurfaceState, Partial<Look>> = {
	open: {
		pitch: 23,
		fov: 31,
		at: [0.5, 0.4],
		key: [3, 14, 0.2, 0.07, 0.14, ...mul(COOL, 0.2)],
		bar: [0, 7, 0.3, 0.007, 0.01, ...mul(WARM, 0.5)]
	},
	lattice: {
		pitch: 24,
		fov: 31,
		at: [0.5, 0.4],
		key: [2, 30, 0.3, 0.2, 0.1, ...mul(ICE, 0.42)],
		bar: [-8, 12, 0.3, 0.02, 0.02, ...mul(ICE, 0.6)]
	},
	molten: {
		pitch: 24,
		fov: 31,
		at: [0.5, 0.38],
		key: [6, 30, 0.2, 0.1, 0.1, 0.09, 0.08, 0.07],
		bar: [-6, 10, 0.3, 0.012, 0.02, ...mul(AMBER, 0.28)]
	},
	resolve: {
		pitch: 39,
		fov: 31,
		at: [0.5, 0.36],
		ring: [0.135, 0.0045, ...mul(VIOLET, 1.5)],
		key: [12, 20, 0.08, 0.03, 0.08, ...mul(VIOLET, 0.05)]
	},
	practice: {
		pitch: 26,
		fov: 31,
		at: [0.64, 0.5],
		turn: 16,
		key: [2, 22, 0.2, 0.1, 0.16, ...mul(GOLD, 0.2)],
		bar: [0, 10, 0.3, 0.008, 0.012, ...mul(GOLD, 0.5)]
	},
	steady: {
		pitch: 22,
		fov: 31,
		at: [0.5, 0.42],
		key: [2, 14, 0.2, 0.07, 0.14, ...mul(TEAL, 0.18)],
		bar: [0, 7, 0.3, 0.007, 0.01, ...mul(TEAL, 0.5)]
	},
	align: {
		pitch: 22,
		fov: 31,
		at: [0.5, 0.36],
		key: [3, 13, 0.2, 0.06, 0.14, ...mul(COOL, 0.2)],
		bar: [0, 6, 0.3, 0.007, 0.01, ...mul(WARM, 0.5)]
	},
	swell: {
		pitch: 23,
		fov: 31,
		at: [0.5, 0.36],
		key: [3, 13, 0.2, 0.06, 0.14, ...mul(COOL, 0.2)],
		bar: [0, 6, 0.3, 0.007, 0.01, ...mul(WARM, 0.5)]
	},
	still: {
		pitch: 21,
		fov: 31,
		at: [0.5, 0.36],
		key: [3, 10, 0.2, 0.05, 0.14, ...mul(WARM, 0.14)],
		bar: [0, 5, 0.3, 0.006, 0.01, ...mul(WARM, 0.4)]
	}
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Blends two looks. Every field is a number or a list of numbers. */
export function blend(a: Look, b: Look, k: number): Look {
	if (k <= 0) return a;
	if (k >= 1) return b;
	const out = {} as Record<string, number | number[]>;
	for (const key of Object.keys(a) as (keyof Look)[]) {
		const x = a[key];
		const y = b[key];
		out[key] =
			typeof x === 'number'
				? mix(x, y as number, k)
				: (x as number[]).map((v, i) => mix(v, (y as number[])[i], k));
	}
	return out as unknown as Look;
}

/** The look of a state on a viewport of this shape (width over height). */
export function lookFor(state: SurfaceState, aspect: number): Look {
	const wide = WIDE[state];
	const k = Math.min(1, Math.max(0, (aspect - 0.62) / 0.63));
	return blend({ ...wide, ...TALL[state] }, wide, k);
}

/** How far each state stands up from the plane, in camera heights. 0: the view ray is not marched. */
export const RELIEF: Record<SurfaceState, number> = {
	open: 0,
	lattice: 0.09,
	molten: 0,
	resolve: 0,
	practice: 0.25,
	steady: 0,
	align: 0,
	swell: 0,
	still: 0
};
