// Where the two halves of a scene stand, for any screen and any moment of the scroll. Pure numbers:
// the component measures the text, this file places the pictures, and the same numbers can be
// checked without a browser.
//
// Three shapes of screen:
//   wide  — a desktop or a landscape tablet. The halves start as a spread on the page's margins,
//           slide together until they touch, then grow as one band to the screen's width.
//   tall  — a phone or a portrait tablet. Each half fills half the screen's width and shows only the
//           side that meets the other; the halves come in from the screen's edges and touch in the
//           middle. Nothing grows.
//   short — a landscape phone or any screen under 560px high. As wide, but only the scene's name
//           stays beside the band; the rest of its words follow below the pinned stage.

export type Mode = 'wide' | 'tall' | 'short';

/** The same queries the stylesheet uses, so the words and the pictures agree on the shape. */
export const TALL_Q = '(max-width: 1024px) and (orientation: portrait)';
export const SHORT_Q = '(max-height: 559px)';

export function modeOf(): Mode {
	if (matchMedia(TALL_Q).matches) return 'tall';
	if (matchMedia(SHORT_Q).matches) return 'short';
	return 'wide';
}

/** One half of the photograph, as the files have it: 16:9. */
export const HALF = 16 / 9;

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const fit = (lo: number, v: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** What the component measured. */
export type Measure = {
	mode: Mode;
	/** the stage's size */
	W: number;
	H: number;
	/** the header's height */
	head: number;
	/** the block of words above the band */
	titleH: number;
	/** the block below the band (the two answers, or the name), 0 when there is none on the stage */
	belowH: number;
};

/** Where things stand once a screen is known; it changes only when the screen does. */
export type Frame = {
	mode: Mode;
	W: number;
	pad: number;
	/** top of the words above the band */
	titleTop: number;
	/** top of the band at its largest, and its middle */
	bandTop: number;
	cy: number;
	/** each half at its largest (the band at full width, or as large as the screen lets it) */
	wmax: number;
	hmax: number;
	/** each half when the scene arrives, and the gap between them then */
	w0: number;
	gap0: number;
	/** below the band to the words under it */
	gapC: number;
	/** a phone: how far each half starts outside its place */
	shift0: number;
};

export function frameOf(m: Measure): Frame {
	const { mode, W, H, head, titleH, belowH } = m;
	const pad = fit(20, 0.044 * W, 64);
	const minTop = fit(12, 0.03 * H, 40);
	const gapT = fit(12, 0.03 * H, 32);
	const gapC = mode === 'short' ? 12 : 16;
	const bottom = fit(12, 0.03 * H, 32);
	const below = belowH > 0 ? gapC + belowH : 0;

	if (mode === 'tall') {
		const room = H - head - minTop - titleH - gapT - below - bottom;
		const hmax = Math.max(120, Math.min(0.66 * W, 0.45 * H, room));
		const total = titleH + gapT + hmax + below;
		const titleTop = head + Math.max(minTop, (H - head - bottom - total) / 2);
		const bandTop = titleTop + titleH + gapT;
		return { mode, W, pad, titleTop, bandTop, cy: bandTop + hmax / 2, wmax: W / 2, hmax, w0: W / 2, gap0: 0, gapC, shift0: 0.34 * W };
	}

	const room = H - head - minTop - titleH - gapT - below - bottom;
	const hmax = Math.max(80, Math.min((W / 2) / HALF, room));
	const wmax = hmax * HALF;
	const total = titleH + gapT + hmax + below;
	const titleTop = head + Math.max(minTop, (H - head - bottom - total) / 2);
	const bandTop = titleTop + titleH + gapT;
	const w0 = Math.min(720, 0.36 * W, 0.72 * wmax);
	// the halves arrive as a spread sitting on the page's margins; on a narrow screen the gap keeps a floor
	const gap0 = Math.max(0.08 * W, W - 2 * pad - 2 * w0);
	return { mode, W, pad, titleTop, bandTop, cy: bandTop + hmax / 2, wmax, hmax, w0, gap0, gapC, shift0: 0 };
}

/** One moment: `j` how far the halves have come together (0 – 1), `k` how far the band has grown (0 – 1). */
export type Place = {
	/** the left half: its inner edge's distance from the middle (negative: it overlaps), and its scale */
	x: number;
	s: number;
	/** each half's size now */
	w: number;
	h: number;
	/** the left edge of the words under the left half and under the right one, and their top */
	capLx: number;
	capRx: number;
	capY: number;
};

export function placeOf(f: Frame, j: number, k: number): Place {
	if (f.mode === 'tall') {
		// a hairline of paper would show where two moving edges meet: at rest they overlap by a pixel
		const x = lerp(f.shift0, -0.5, j);
		return { x, s: 1, w: f.wmax, h: f.hmax, capLx: f.pad, capRx: f.pad, capY: f.bandTop + f.hmax + f.gapC };
	}
	const w = lerp(f.w0, f.wmax, k);
	const h = w / HALF;
	const g = lerp(f.gap0, -1, j);
	const x = g / 2;
	const mid = f.W / 2;
	return {
		x,
		s: w / f.wmax,
		w,
		h,
		capLx: Math.max(f.pad, mid - x - w),
		capRx: mid + Math.max(0, x) + 0,
		capY: f.cy + h / 2 + f.gapC
	};
}

/** The scroll's beats for each kind of scene: p is how far through its pinned stretch the page is (0 – 1). */
export type Kind = 'open' | 'field' | 'reveal';

export function beatsOf(kind: Kind, mode: Mode, p: number, auto: number) {
	if (mode === 'tall') {
		const j = kind === 'open' ? Math.max(auto, ease(clamp(p / 0.2))) : ease(clamp((p - 0.04) / 0.5));
		return { j, k: 0, swap: kind === 'open' && p >= 0.25 };
	}
	if (kind === 'open') {
		return { j: Math.max(auto, ease(clamp(p / 0.12))), k: ease(clamp((p - 0.26) / 0.5)), swap: p >= 0.14 };
	}
	return { j: ease(clamp((p - 0.04) / 0.36)), k: ease(clamp((p - 0.5) / 0.36)), swap: false };
}
