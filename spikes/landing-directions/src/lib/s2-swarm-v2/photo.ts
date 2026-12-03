// The one photograph: how it is framed on a viewport, the dot grid sampled from it, and the
// subset of dots that leaves the photo as the swarm. Colours are sampled on the CPU so a swarm
// dot is exactly the dot it replaces. Browser-only (uses createImageBitmap / OffscreenCanvas).
import { rng, sstep } from './geom.js';

export type Framing = {
	offX: number;
	offY: number;
	dispW: number;
	dispH: number;
	focus: { x: number; y: number };
	cell: number;
	dot: number;
	portrait: boolean;
};

const CITY = { u: 0.52, v: 0.52 };
const PHONE_CITY = { u: 0.6, v: 0.5 };
const clampN = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export function frame(w: number, h: number, ASPECT = 2400 / 1598): Framing {
	const portrait = w / h < 0.9;
	const extra = portrait ? 1.08 : 1.12;
	let dispW = Math.max(w, h * ASPECT) * extra;
	let dispH = dispW / ASPECT;
	if (dispH < h) {
		dispH = h * extra;
		dispW = dispH * ASPECT;
	}
	const c = portrait ? PHONE_CITY : CITY;
	const offX = clampN(0.5 * w - c.u * dispW, w - dispW, 0);
	const offY = clampN((portrait ? 0.47 : 0.5) * h - c.v * dispH, h - dispH, 0);
	return {
		offX,
		offY,
		dispW,
		dispH,
		focus: { x: offX + c.u * dispW, y: offY + c.v * dispH },
		cell: portrait ? 4.2 : 4.5,
		dot: portrait ? 0.85 : 0.92,
		portrait
	};
}

export type PhotoData = {
	f: Framing;
	w: number;
	h: number;
	/** full dot grid (the photo layer): x, y, size, r, g, b, rand1, rand2, swarm flag */
	grid: Float32Array;
	gridCount: number;
	/** swarm, sorted left to right: index into the grid */
	swarm: Int32Array;
};

export const GRID_STRIDE = 9;

/** grade a sampled colour the same way for every consumer (sRGB 0..1) */
function grade(r: number, g: number, b: number, k: number): [number, number, number] {
	let l = 0.299 * r + 0.587 * g + 0.114 * b;
	r = l + (r - l) * 1.12;
	g = l + (g - l) * 1.12;
	b = l + (b - l) * 1.12;
	r = (r - 0.5) * 1.08 + 0.5;
	g = (g - 0.5) * 1.08 + 0.5;
	b = (b - 0.5) * 1.08 + 0.5;
	l = 0.299 * r + 0.587 * g + 0.114 * b;
	const warm = sstep(0.4, 0.9, l);
	r += 0.03 * warm;
	g += 0.012 * warm;
	b -= 0.025 * warm;
	const m = 0.95 + (k - 0.5) * 0.16;
	return [clampN(r * m, 0, 1), clampN(g * m, 0, 1), clampN(b * m, 0, 1)];
}

export async function samplePhoto(img: ImageBitmap | HTMLImageElement, w: number, h: number, swarmN: number): Promise<PhotoData> {
	const f = frame(w, h, img.width / img.height);
	const c = f.cell;
	// one sample pixel per grid cell: the browser's high-quality downscale does the averaging
	const sw = Math.max(8, Math.round(f.dispW / c));
	const sh = Math.max(8, Math.round(f.dispH / c));
	const bmp = await createImageBitmap(img, { resizeWidth: sw, resizeHeight: sh, resizeQuality: 'high' });
	const cv = new OffscreenCanvas(sw, sh);
	const ctx = cv.getContext('2d');
	if (!ctx) throw new Error('2d context unavailable');
	ctx.drawImage(bmp, 0, 0);
	bmp.close();
	const px = ctx.getImageData(0, 0, sw, sh).data;

	const rand = rng(20261203);
	const margin = c * 3;
	const cols = Math.ceil((w + margin * 2) / c);
	const rows = Math.ceil((h + margin * 2) / c);
	const n = cols * rows;
	const grid = new Float32Array(n * GRID_STRIDE);
	const weight = new Float32Array(n);
	for (let j = 0, k = 0; j < rows; j++) {
		for (let i = 0; i < cols; i++, k++) {
			const x = -margin + (i + 0.5 + (rand() - 0.5) * 0.95) * c;
			const y = -margin + (j + 0.5 + (rand() - 0.5) * 0.95) * c;
			const sx = clampN(Math.floor(((x - f.offX) / f.dispW) * sw), 0, sw - 1);
			const sy = clampN(Math.floor(((y - f.offY) / f.dispH) * sh), 0, sh - 1);
			const o = (sy * sw + sx) * 4;
			const r1 = rand();
			const r2 = rand();
			const [r, g, b] = grade(px[o] / 255, px[o + 1] / 255, px[o + 2] / 255, rand());
			const size = (3 + Math.pow(rand(), 1.6) * 5) * f.dot;
			const base = k * GRID_STRIDE;
			grid[base] = x;
			grid[base + 1] = y;
			grid[base + 2] = size;
			grid[base + 3] = r;
			grid[base + 4] = g;
			grid[base + 5] = b;
			grid[base + 6] = r1;
			grid[base + 7] = r2;
			grid[base + 8] = 0;
			// the swarm favours lights and saturated colour, and only dots that are on screen
			const l = 0.299 * r + 0.587 * g + 0.114 * b;
			const mx = Math.max(r, g, b);
			const sat = mx > 0 ? (mx - Math.min(r, g, b)) / mx : 0;
			const lit = sstep(0.35, 0.75, l);
			const on = x > 4 && x < w - 4 && y > 4 && y < h - 4 ? 1 : 0;
			weight[k] = on * (0.25 + 1.6 * lit + 0.9 * sat);
		}
	}
	// weighted sample without replacement (key = u^(1/w)), keep the largest keys
	const keys: { k: number; v: number }[] = [];
	for (let k = 0; k < n; k++) {
		if (weight[k] <= 0) continue;
		keys.push({ k, v: Math.pow(rand(), 1 / weight[k]) });
	}
	keys.sort((a, b) => b.v - a.v);
	const chosen = keys.slice(0, Math.min(swarmN, keys.length)).map((e) => e.k);
	chosen.sort((a, b) => grid[a * GRID_STRIDE] - grid[b * GRID_STRIDE]);
	for (const k of chosen) grid[k * GRID_STRIDE + 8] = 1;
	return { f, w, h, grid, gridCount: n, swarm: Int32Array.from(chosen) };
}

/** JS copy of the shader's organic opening mask (1 inside). */
export function blobMask(f: Framing, w: number, h: number, x: number, y: number, open: number, t: number, soft: number) {
	const dx = x - f.focus.x;
	const dy = y - f.focus.y;
	const a = Math.atan2(dy, dx);
	const r = Math.hypot(dx, dy);
	const rmax = Math.hypot(w, h) * 0.66;
	const wob =
		1 + 0.17 * Math.sin(3 * a + t * 0.55 + 1.3) + 0.09 * Math.sin(5 * a - t * 0.8) + 0.05 * Math.sin(9 * a + 2 + t * 0.3);
	const R = open * rmax * wob;
	if (R <= 0) return 0;
	return sstep(R, R * (1 - soft), r);
}

/** v2: JS copy of the shader's turn (photo -> dots); see engine.ts MASK. */
export const TURN_W = 0.15;
export function litOf(r: number, g: number, b: number) {
	const l = 0.299 * r + 0.587 * g + 0.114 * b;
	return sstep(0.3, 0.58, l) * sstep(0.05, 0.3, r - b);
}
export function turnK(f: Framing, w: number, h: number, x: number, y: number, lit: number, r: number, turn: number) {
	const dx = x - f.focus.x;
	const dy = y - f.focus.y;
	const a = Math.atan2(dy, dx);
	const wob = 1 + 0.13 * Math.sin(3 * a + 1.3) + 0.06 * Math.sin(5 * a + 0.4) + 0.03 * Math.sin(11 * a);
	const dist = Math.min((Math.hypot(dx, dy) / (Math.hypot(w, h) * 0.58)) * wob, 1);
	const spread = 0.2 + 0.62 * dist + 0.03 * r;
	const delay = spread + (0.02 + 0.16 * r - spread) * lit;
	return Math.min(1, Math.max(0, (turn - delay) / TURN_W));
}
