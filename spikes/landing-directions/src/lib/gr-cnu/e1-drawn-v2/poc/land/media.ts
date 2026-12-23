// Where the landing's pictures are: the ones drawn again for this landing, and every frame of its clips, in
// static/sites/gr-cnu/e1-drawn-v2/media/land/; the rest where the studies they come from keep them (none of them
// in the repository; what each file is stands in the MEDIA.md beside each folder).
//
// It also knows how the pictures lie on one another. Every still is 16:9 and is measured here in
// units of half its pixels (1360 × 765). The window, the close view of its paper and the views out of
// it share one space — the close view is the window's paper, cut out and drawn again, so it sits at
// CROP inside the window picture — and the pencil lines of the opening are drawn in that space.
import { asset } from '$app/paths';
import { FOCUS, FX, STILLS, clamp } from './timeline.js';

/** `asset` is typed by the app's own files; these are built from data. */
const file = asset as unknown as (path: string) => string;
/** This landing's own: the window at dawn with its paper and at dusk without it, the house and the lane after the work (the lane before it too, cut upright round its house), the library and the roof with the houses behind them already mended, the neighbourhood with the five buildings mended, the clips, the grain of the paper and its roll, the pictures under the walk. */
const OWN = /^[dp]\/(k0|k0-poster|k0c|k0d|h1a|h2[ab]|h4[ab]|h5a|k6)\.webp$|^p\/h5b\.webp$|^[dp]\/r\d\/|^(trace|roll|lesson-thermal|lesson-model|n1)\.webp$/;
/** The neighbourhood once the work is done, from E1. */
const E1 = /^[dp]\/k6f\.webp$/;

/** A picture of the landing. */
export const media = (name: string) =>
	file(OWN.test(name) ? `/sites/gr-cnu/e1-drawn-v2/media/land/${name}` : E1.test(name) ? `/sites/gr-cnu/e1-drawn/media/walk/${name}` : `/sites/gr-cnu/drawn/media/${name}`);

/**
 * One cut of the walk. The wide cut is the film as it was shot (16:9); the upright one is a 4:5
 * crop of the same film that follows the part of each scene the scene is about.
 */
export type Cut = {
	dir: 'd' | 'p';
	/** the cut is already cropped to its scene: it holds the middle */
	cropped: boolean;
	/** no words stand over the picture: what each scene is about keeps to the middle of it */
	bare: boolean;
};

export const WIDE: Cut = { dir: 'd', cropped: false, bare: false };
/** The same film above its words, on a screen held upright but not much taller than wide. */
export const ABOVE: Cut = { dir: 'd', cropped: false, bare: true };
export const TALL: Cut = { dir: 'p', cropped: true, bare: true };

export const still = (cut: Cut, i: number) => media(`${cut.dir}/${STILLS[i]}.webp`);
export const frame = (cut: Cut, run: number, n: number) => media(`${cut.dir}/r${run}/${String(n).padStart(3, '0')}.webp`);

export type Rect = { x: number; y: number; w: number; h: number };

export const W = 1360;
export const H = 765;
/** Where the close view of the paper lies inside the window picture. */
export const CROP: Rect = { x: 500, y: 198, w: 645, h: 363 };
/** The stills drawn in the close view's space: the close view, the view out and the dusk pair. */
const CLOSE = new Set(['k0c', 'k1', 'k6', 'k6f']);
/** The stills that share the window's space. */
const WINDOW = new Set(['k0', 'k0d', ...CLOSE]);

/** The space a still's lines are drawn in: the window's for the window and its views, its own otherwise. */
export const spaceOf = (i: number) => (WINDOW.has(STILLS[i]) ? 'window' : STILLS[i]);

/** From a still's own units to its space's units, and back. */
export function toSpace(i: number, r: Rect): Rect {
	if (!CLOSE.has(STILLS[i])) return r;
	const k = CROP.w / W;
	return { x: CROP.x + r.x * k, y: CROP.y + r.y * k, w: r.w * k, h: r.h * k };
}
export function fromSpace(i: number, r: Rect): Rect {
	if (!CLOSE.has(STILLS[i])) return r;
	const k = CROP.w / W;
	return { x: (r.x - CROP.x) / k, y: (r.y - CROP.y) / k, w: r.w / k, h: r.h / k };
}

/** The part of a still a cut's picture shows, in the still's own units. */
export function region(cut: Cut, i: number): Rect {
	if (cut.dir === 'd') return { x: 0, y: 0, w: W, h: H };
	const w = (H * 4) / 5;
	const x = Math.max(0, Math.min(W - w, FOCUS[i] * W - w / 2));
	return { x: Math.round(x * 2) / 2, y: 0, w, h: H };
}

/** Where a cut's crop holds across still i in a box of this shape (0 – 1, as CSS object-position). */
export function holds(cut: Cut, i: number, bw: number, bh: number) {
	if (cut.cropped) return 0.5;
	const spare = W - (bw / Math.max(1, bh)) * H;
	return cut.bare && spare > 0 ? clamp((FOCUS[i] * W - (W - spare) / 2) / spare) : FX[i];
}

/**
 * The part of a still that covers a box of this shape (as CSS `object-fit: cover` does, holding
 * `fx` across), in the still's own units.
 */
export function cover(cut: Cut, i: number, bw: number, bh: number, fx: number): Rect {
	const r = region(cut, i);
	const s = Math.max(bw / r.w, bh / r.h);
	const w = bw / s;
	const h = bh / s;
	return { x: r.x + (r.w - w) * fx, y: r.y + (r.h - h) / 2, w, h };
}

/** Between two rectangles of the same shape: the size changes evenly in scale, not in length. */
export function between(a: Rect, b: Rect, t: number): Rect {
	const w = a.w * Math.pow(b.w / a.w, t);
	const h = a.h * Math.pow(b.h / a.h, t);
	// the point that stays put while the size changes: so the zoom heads straight for b
	const k = a.w === b.w ? t : (a.w - w) / (a.w - b.w);
	return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w, h };
}
