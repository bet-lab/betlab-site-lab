// How the overhead photo is framed on a given viewport, and where the story's anchors land.
// The photo is a nadir (straight-down) shot, so it has no true "up": on portrait screens it is
// turned 90° counter-clockwise, which turns a landscape frame into a natural portrait one.

export type Framing = {
	/** 0 = as shot, 1 = rotated 90° counter-clockwise */
	rot: 0 | 1;
	/** displayed image rectangle in CSS px, top-left origin */
	offX: number;
	offY: number;
	dispW: number;
	dispH: number;
	/** where the building sits on screen (CSS px) — the zoom target */
	house: { x: number; y: number };
	/** building footprint on screen, CSS px (finer dots inside it keep it readable) */
	houseR: number;
	/** centre of the opening mask (CSS px) */
	focus: { x: number; y: number };
	/** borehole x positions as fractions of the viewport width */
	bores: number[];
	/** jittered-grid cell size in CSS px (sets the dot count) */
	cell: number;
	/** dot diameter multiplier (phones use smaller dots so the building keeps its shape) */
	dot: number;
	portrait: boolean;
};

// Points of interest in the original photo, as (u, v) with v measured from the top.
const HOUSE = { u: 0.57, v: 0.73 };
/** building footprint width as a fraction of the photo's width */
const HOUSE_W = 0.095;
const CLEARING = { u: 0.5, v: 0.6 };
const PHOTO_ASPECT = 2400 / 1798;

/** Original-photo (u, v) -> the (rotated) frame's (u, v). */
function toFrame(rot: 0 | 1, u: number, v: number) {
	return rot ? { u: v, v: 1 - u } : { u, v };
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export function frame(w: number, h: number): Framing {
	const portrait = w / h < 0.9;
	const rot: 0 | 1 = portrait ? 1 : 0;
	const aspect = rot ? 1 / PHOTO_ASPECT : PHOTO_ASPECT;
	const extra = portrait ? 2.2 : 2.05;
	let dispW = Math.max(w, h * aspect) * extra;
	let dispH = dispW / aspect;
	if (dispH < h) {
		dispH = h * extra;
		dispW = dispH * aspect;
	}
	// frame the building, leaning a little toward the open snow of the clearing
	const wHouse = portrait ? 0.7 : 0.6;
	const fc = toFrame(
		rot,
		HOUSE.u * wHouse + CLEARING.u * (1 - wHouse),
		HOUSE.v * wHouse + CLEARING.v * (1 - wHouse)
	);
	// desktop: building a touch left of centre so the sunlit trees fill the right side
	const anchor = portrait ? { x: 0.5, y: 0.4 } : { x: 0.47, y: 0.46 };
	const offX = clamp(anchor.x * w - fc.u * dispW, w - dispW, 0);
	const offY = clamp(anchor.y * h - fc.v * dispH, h - dispH, 0);
	const hp = toFrame(rot, HOUSE.u, HOUSE.v);
	return {
		rot,
		offX,
		offY,
		dispW,
		dispH,
		house: { x: offX + hp.u * dispW, y: offY + hp.v * dispH },
		houseR: HOUSE_W * (rot ? dispH : dispW),
		focus: { x: offX + fc.u * dispW, y: offY + fc.v * dispH },
		bores: portrait ? [0.28, 0.72] : [0.26, 0.42, 0.58, 0.74],
		cell: portrait ? 4.4 : 4.6,
		dot: portrait ? 0.8 : 1,
		portrait
	};
}

/** Screen (CSS px, top-left) -> texture coordinate (flipY texture: v = 0 at the bottom). */
export function screenToTex(f: Framing, x: number, y: number): [number, number] {
	const eu = (x - f.offX) / f.dispW;
	const ev = (y - f.offY) / f.dispH;
	// inverse of toFrame
	const u = f.rot ? 1 - ev : eu;
	const v = f.rot ? eu : ev;
	return [u, 1 - v];
}
