// Still 2D drawing of one stage step: used when motion is reduced or WebGL is missing, and for
// the small looping replay in the closing frame. Same layouts and colour roles as the GL stage,
// but each shape is fitted to its own box (the stage compositions leave room for overlay text).
import { buildLayouts, CAM_Z, STEP_LAYOUT, type LayoutSet } from './layouts.js';
import { dotStyle } from './palette.js';

const cache = new Map<string, LayoutSet>();

export function layoutsFor(N: number, w: number, h: number) {
	const mobile = w / h < 0.9;
	const key = `${N}:${mobile}:${(w / h).toFixed(2)}`;
	let set = cache.get(key);
	if (!set) {
		set = buildLayouts(N, w / h, mobile);
		cache.set(key, set);
	}
	return set;
}

/**
 * Screen positions (x, y, scale) of one layout, projected like the GL camera and then fitted into
 * a w × h box with `pad` px of margin, keeping proportions.
 */
export function fitted(set: LayoutSet, layout: number, w: number, h: number, pad = 24) {
	const a = set.layouts[layout];
	const W = w / h;
	const out = new Float32Array(set.N * 3);
	let x0 = Infinity,
		x1 = -Infinity,
		y0 = Infinity,
		y1 = -Infinity;
	for (let i = 0; i < set.N; i++) {
		const o = i * 4;
		const k = CAM_Z / (CAM_Z - a[o + 2]);
		const sx = ((a[o] * k) / W + 1) * 0.5 * w;
		const sy = (1 - a[o + 1] * k) * 0.5 * h;
		out[i * 3] = sx;
		out[i * 3 + 1] = sy;
		out[i * 3 + 2] = k;
		if (sx < x0) x0 = sx;
		if (sx > x1) x1 = sx;
		if (sy < y0) y0 = sy;
		if (sy > y1) y1 = sy;
	}
	const s = Math.min((w - pad * 2) / Math.max(1, x1 - x0), (h - pad * 2) / Math.max(1, y1 - y0), 1.6);
	const ox = (w - (x1 - x0) * s) / 2 - x0 * s;
	const oy = (h - (y1 - y0) * s) / 2 - y0 * s;
	for (let i = 0; i < set.N; i++) {
		out[i * 3] = out[i * 3] * s + ox;
		out[i * 3 + 1] = out[i * 3 + 1] * s + oy;
	}
	return out;
}

/** Draw step `step` of `set` into a 2D canvas sized w × h CSS pixels. */
export function drawStep(g: CanvasRenderingContext2D, set: LayoutSet, step: number, w: number, h: number, size = 1.6) {
	const a = set.layouts[STEP_LAYOUT[step]];
	const pos = fitted(set, STEP_LAYOUT[step], w, h);
	g.clearRect(0, 0, w, h);
	const seeds = seedsFor(set.N);
	for (let i = 0; i < set.N; i++) {
		const [r, gg, b, al, s] = dotStyle(step, a[i * 4 + 3], seeds[i]);
		g.fillStyle = `rgba(${(r * 255) | 0},${(gg * 255) | 0},${(b * 255) | 0},${al.toFixed(3)})`;
		const d = size * s * pos[i * 3 + 2];
		g.beginPath();
		g.arc(pos[i * 3], pos[i * 3 + 1], d / 2, 0, Math.PI * 2);
		g.fill();
	}
}

let seedCache: Float32Array | null = null;
/** Same seed sequence as dots-gl (Park–Miller), second component of each point's triple. */
export function seedsFor(N: number) {
	if (seedCache && seedCache.length >= N) return seedCache;
	const out = new Float32Array(N);
	let s = 12345;
	for (let i = 0; i < N; i++) {
		s = (s * 16807) % 2147483647;
		s = (s * 16807) % 2147483647;
		out[i] = s / 2147483647;
		s = (s * 16807) % 2147483647;
	}
	seedCache = out;
	return out;
}
