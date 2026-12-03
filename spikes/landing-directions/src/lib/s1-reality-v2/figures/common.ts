// Shared pieces for the S1 figures: the topic stage frame (photo on one side, text on the other,
// photo on top on phones), the palette, and helpers to hand dots to paths and points.
import { clamp, hex, resample, type Pt, type Rect } from '../geom.js';
import type { DotIn, DotOut, GpuPath, Stroke } from '../types.js';

export const C = {
	ink: hex('#141412'),
	ochre: hex('#a8662b'),
	warm: hex('#c47a35'),
	slate: hex('#3f5d74'),
	sage: hex('#6f7f74'),
	cream: hex('#f5f1e8'),
	stone: hex('#8b867b')
};

export const isPhone = (w: number) => w < 760;

/** Photo rectangle for a topic stage. `side` is where the photo sits on desktop. */
export function topicFrame(w: number, h: number, side: 'left' | 'right'): Rect {
	if (isPhone(w)) {
		const top = 76;
		return { x: 16, y: top, w: w - 32, h: Math.round(Math.min(h * 0.5, (w - 32) * 1.18)) };
	}
	const m = Math.max(40, Math.round(w * 0.04));
	const top = 100;
	const bottom = 64;
	const pw = Math.round(Math.min(w * 0.6, 980));
	const x = side === 'right' ? w - m - pw : m;
	return { x, y: top, w: pw, h: h - top - bottom };
}

/** Rank of each dot by luminance, 0 = darkest .. 1 = brightest. */
export function lumRank(dots: DotIn[]): Float32Array {
	const idx = dots.map((_, i) => i).sort((a, b) => dots[a].lum - dots[b].lum);
	const rank = new Float32Array(dots.length);
	idx.forEach((d, k) => (rank[d] = k / Math.max(1, dots.length - 1)));
	return rank;
}

/** Fraction along a monotone path closest to a point, using its dominant axis. */
export function paramOn(path: Pt[], x: number, y: number): number {
	const a = path[0];
	const b = path[path.length - 1];
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	return Math.abs(dx) >= Math.abs(dy) ? clamp((x - a.x) / (dx || 1)) : clamp((y - a.y) / (dy || 1));
}

export function rider(
	path: number,
	s: number,
	off: number,
	speed: number,
	size: number,
	color: [number, number, number],
	alpha = 1,
	extra: Partial<DotOut> = {}
): DotOut {
	return { path, s, off, speed, x: 0, y: 0, size, color, alpha, ...extra };
}

export function settle(
	x: number,
	y: number,
	size: number,
	color: [number, number, number],
	alpha = 1,
	extra: Partial<DotOut> = {}
): DotOut {
	return { path: -1, s: 0, off: 0, speed: 0, x, y, size, color, alpha, ...extra };
}

/** A dot that leaves and fades away, drifting `dx, dy` from where it was. */
export function dissolve(d: DotIn, dx: number, dy: number, delay = 0): DotOut {
	return settle(d.x + dx, d.y + dy, 1, d.c, 0, { delay });
}

/** Evenly spaced points along a polyline (for outlines made of dots). */
export function spaced(pts: Pt[], gap: number): Pt[] {
	let L = 0;
	for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
	const n = Math.max(2, Math.round(L / gap));
	return resample(pts, n);
}

/** A GPU path with a constant half width. */
export const gp = (pts: Pt[], hw: number | number[] = 1, q: number | number[] = 0): GpuPath => ({
	pts: resample(pts),
	hw,
	q
});

export const stroke = (pts: Pt[], cls: string, from: number, to: number, close = false): Stroke => ({
	pts,
	cls,
	from,
	to,
	close
});

/** Fills a list of slots with dots, nearest-ish first: sorts both by a sweep key so flights stay short. */
export function fillSlots<T extends { x: number; y: number }>(
	dots: number[],
	all: DotIn[],
	slots: T[],
	key: (x: number, y: number) => number
): Map<number, T> {
	const ds = dots.slice().sort((a, b) => key(all[a].x, all[a].y) - key(all[b].x, all[b].y));
	const ss = slots.slice().sort((a, b) => key(a.x, a.y) - key(b.x, b.y));
	const out = new Map<number, T>();
	const n = Math.min(ds.length, ss.length);
	for (let k = 0; k < n; k++) {
		// spread the dots evenly over the slots when there are more dots than slots
		const di = ds[Math.floor((k * ds.length) / n)];
		out.set(di, ss[k]);
	}
	return out;
}

export function shuffleIdx(n: number, r: () => number): number[] {
	const a = Array.from({ length: n }, (_, i) => i);
	for (let i = n - 1; i > 0; i--) {
		const j = Math.floor(r() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}
