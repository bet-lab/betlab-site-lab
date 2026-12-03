// Camera math for the nested zoom. Everything is in image uv (0..1, y down).
import { scenes, type Rect } from './scenes.js';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Anchor rectangle of scene k (where scene k-1 sits), height derived from the crop aspect. */
export function anchorRect(k: number): Rect {
	const sc = scenes[k];
	const prev = scenes[k - 1];
	const a = sc.anchor!;
	const crop = sc.crop ?? { x: 0, y: 0, w: 1, h: 1 };
	const innerAspect = (crop.w * prev.size[0]) / (crop.h * prev.size[1]);
	const outerAspect = sc.size[0] / sc.size[1];
	const h = (a.w * outerAspect) / innerAspect;
	return { x: a.cx - a.w / 2, y: a.cy - h / 2, w: a.w, h };
}

export function cropRect(k: number): Rect {
	return scenes[k].crop ?? { x: 0, y: 0, w: 1, h: 1 };
}

/** Cover view of scene k on a screen of the given aspect, centred on its anchor when it has one. */
export function coverView(k: number, screenAspect: number): Rect {
	const sc = scenes[k];
	const imgAspect = sc.size[0] / sc.size[1];
	let w = 1;
	let h = 1;
	if (screenAspect > imgAspect) h = imgAspect / screenAspect;
	else w = screenAspect / imgAspect;
	let fx = 0.5;
	let fy = 0.5;
	if (sc.anchor) {
		// lean toward the anchor so the previous scene does not leave the frame on a tall phone
		fx = 0.5 + (sc.anchor.cx - 0.5) * 0.9;
		fy = 0.5 + (sc.anchor.cy - 0.5) * 0.9;
	} else if (sc.id === 'room') {
		fx = 0.5;
		fy = 0.42;
	}
	return { x: clamp(fx - w / 2, 0, 1 - w), y: clamp(fy - h / 2, 0, 1 - h), w, h };
}

/** Map a rect given in inner (scene k-1) uv into outer (scene k) uv. */
export function innerToOuter(k: number, r: Rect): Rect {
	const A = anchorRect(k);
	const C = cropRect(k);
	return {
		x: A.x + ((r.x - C.x) / C.w) * A.w,
		y: A.y + ((r.y - C.y) / C.h) * A.h,
		w: (r.w / C.w) * A.w,
		h: (r.h / C.h) * A.h
	};
}

export type Frame = {
	/** Index of the outer (background) scene. */
	outer: number;
	/** Inner scene index or -1. */
	inner: number;
	/** Transition progress 0..1 (0 when holding). */
	f: number;
	/** View rect in outer uv. */
	view: Rect;
	/** Marker rect (outer uv) and its alpha. */
	mark: Rect;
	markA: number;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Camera for continuous scene position s (0..n-1). */
export function frameAt(s: number, screenAspect: number): Frame {
	const n = scenes.length;
	s = clamp(s, 0, n - 1);
	const k = Math.floor(s);
	const f = s - k;
	const none = { x: 0, y: 0, w: 0, h: 0 };
	if (k >= n - 1 || f < 1e-4) {
		// holding on scene k; keep the marker of where we came from
		const view = coverView(k, screenAspect);
		return {
			outer: k,
			inner: -1,
			f: 0,
			view,
			mark: k > 0 ? anchorRect(k) : none,
			markA: k > 0 ? 1 : 0
		};
	}
	const o = k + 1;
	const start = innerToOuter(o, coverView(k, screenAspect));
	const end = coverView(o, screenAspect);
	const w = Math.exp(lerp(Math.log(start.w), Math.log(end.w), f));
	const g = (w - start.w) / (end.w - start.w || 1);
	const view = {
		x: lerp(start.x, end.x, g),
		y: lerp(start.y, end.y, g),
		w,
		h: w * (start.h / start.w)
	};
	// marker: the anchor of the new outer appears late in the move; the previous marker (inside the
	// inner scene) fades out early
	let mark = anchorRect(o);
	let markA = clamp((f - 0.45) / 0.3, 0, 1);
	if (f < 0.4 && k > 0) {
		mark = innerToOuter(o, anchorRect(k));
		markA = 1 - clamp(f / 0.3, 0, 1);
	}
	return { outer: o, inner: k, f, view, mark, markA };
}
