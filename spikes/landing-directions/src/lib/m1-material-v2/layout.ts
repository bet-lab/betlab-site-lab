// Where the picture sits, for the canvas. The same numbers are written out once more in the
// styles of Stage.svelte and StillList.svelte (the plain <img> under the canvas, and the copy
// that hangs off the object); change them together.

export type Box = { x: number; y: number; w: number; h: number };

/** Logical size of each plate. Stills, clip frames and breath overlays of a variant are all
 *  stretched into the same rectangle, so they register whatever their pixel size. */
export const PLATE = {
	/** Landscape render, 16:9. */
	d: { w: 1912, h: 1080 },
	/** Portrait plate, in px of a 390 × 844 screen. The object's box on it is OBJECT. */
	m: { w: 645, h: 1080 }
} as const;

/** Portrait: the object on its plate and on the screen. */
export const OBJECT = { x: 104, y: 176, w: 440, h: 378 } as const;
/** Top of the object under the header, and its smallest distance from the left edge. */
const TOP = 96;
const SIDE = 14;
/** Height kept for the header gap above and the index, the copy and the two doors below. */
const RESERVE = 416;
const MIN_H = 200;

/** Landscape: how far below the plate box the picture may hang (share of its height) before the
 *  floor shadow is lost, and the smallest share of the picture that must stay in view. */
const HANG = 0.105;
const SEEN = 0.71;

/**
 * Portrait picture on a pin of `w × h` CSS px. The object is 440 px wide on a tall phone and runs
 * off the right edge; on a shorter screen it shrinks (and centres once it fits) so the copy block
 * under it keeps its place.
 */
export function portrait(w: number, h: number): Box {
	const oh = Math.min(OBJECT.h, Math.max(MIN_H, h - RESERVE));
	const s = oh / OBJECT.h;
	const left = Math.max(SIDE, (w - OBJECT.w * s) / 2);
	return { x: left - OBJECT.x * s, y: TOP - OBJECT.y * s, w: PLATE.m.w * s, h: PLATE.m.h * s };
}

/**
 * Landscape picture inside a plate box of `w × h` CSS px: cover, centred. In a very wide window
 * that would cut the floor shadow, so the picture first slides up (until the shadow's lower edge
 * meets the box) and then stops growing; the canvas continues its backdrop sideways.
 */
export function landscape(w: number, h: number): Box {
	const ratio = PLATE.d.w / PLATE.d.h;
	const ih = Math.min(Math.max(w / ratio, h), h / SEEN);
	const hang = Math.min((ih - h) / 2, ih * HANG);
	return { x: (w - ih * ratio) / 2, y: h + hang - ih, w: ih * ratio, h: ih };
}
