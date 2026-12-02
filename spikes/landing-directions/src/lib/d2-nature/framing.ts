// How the dusk city photo is framed on a viewport, and where the light flow runs.
// The photo is an oblique aerial (it has a sky), so it is never rotated: phones take a tall
// slice through the lit offices, the water and the bridge.

export type Framing = {
	/** displayed image rectangle in CSS px, top-left origin */
	offX: number;
	offY: number;
	dispW: number;
	dispH: number;
	/** centre of the opening mask and of the gentle zoom (CSS px) */
	focus: { x: number; y: number };
	/** jittered-grid cell size in CSS px (sets the dot count) */
	cell: number;
	/** dot diameter multiplier */
	dot: number;
	portrait: boolean;
	flow: Flow;
};

/**
 * The flow is a set of lanes along one direction. Wide and loose where it starts, gathered into
 * a single bright stream where it leaves the screen. All lengths in CSS px.
 */
export type Flow = {
	origin: { x: number; y: number };
	dir: { x: number; y: number };
	/** visible length along `dir` */
	len: number;
	/** off-screen run-out on both ends, so wrapping never shows */
	margin: number;
	/** lane spread where the flow starts / ends */
	spread0: number;
	spread1: number;
	/** sway of the centre line */
	wave: number;
	/** grain jitter around a lane where it starts / ends */
	jit0: number;
	jit1: number;
	/** convergence happens between these fractions of `len` */
	convA: number;
	convB: number;
};

const PHOTO_ASPECT = 2400 / 1598;
// Points of interest in the photo (u, v from the top-left).
const CITY = { u: 0.52, v: 0.52 };
const PHONE_CITY = { u: 0.6, v: 0.5 };

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export function frame(w: number, h: number): Framing {
	const portrait = w / h < 0.9;
	const extra = portrait ? 1.08 : 1.15;
	let dispW = Math.max(w, h * PHOTO_ASPECT) * extra;
	let dispH = dispW / PHOTO_ASPECT;
	if (dispH < h) {
		dispH = h * extra;
		dispW = dispH * PHOTO_ASPECT;
	}
	const c = portrait ? PHONE_CITY : CITY;
	const anchor = portrait ? { x: 0.5, y: 0.47 } : { x: 0.5, y: 0.5 };
	const offX = clamp(anchor.x * w - c.u * dispW, w - dispW, 0);
	const offY = clamp(anchor.y * h - c.v * dispH, h - dispH, 0);

	let flow: Flow;
	if (portrait) {
		// a tall plume: wide and loose behind the sentence, rising into one thread at the top
		const dx = 0.1;
		const dy = -1;
		const n = Math.hypot(dx, dy);
		flow = {
			origin: { x: w * 0.46, y: h * 1.02 },
			dir: { x: dx / n, y: dy / n },
			len: h * 1.0,
			margin: h * 0.25,
			spread0: w * 0.42,
			spread1: w * 0.014,
			wave: w * 0.09,
			jit0: w * 0.05,
			jit1: w * 0.01,
			convA: 0.08,
			convB: 0.8
		};
	} else {
		// runs left to right just below the middle, gathering toward the right edge
		flow = {
			origin: { x: 0, y: h * 0.56 },
			dir: { x: 1, y: 0 },
			len: w,
			margin: w * 0.2,
			spread0: h * 0.2,
			spread1: h * 0.01,
			wave: h * 0.065,
			jit0: h * 0.028,
			jit1: h * 0.007,
			convA: 0.06,
			convB: 0.78
		};
	}
	return {
		offX,
		offY,
		dispW,
		dispH,
		focus: { x: offX + c.u * dispW, y: offY + c.v * dispH },
		cell: portrait ? 4.0 : 4.4,
		dot: portrait ? 0.85 : 0.92,
		portrait,
		flow
	};
}

/** Screen (CSS px, top-left) -> texture coordinate (flipY texture: v = 0 at the bottom). */
export function screenToTex(f: Framing, x: number, y: number): [number, number] {
	return [(x - f.offX) / f.dispW, 1 - (y - f.offY) / f.dispH];
}
