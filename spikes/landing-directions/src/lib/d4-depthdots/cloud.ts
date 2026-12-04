// Turns a colour grid and a depth grid into a cloud of dots (CPU, once per cloud and view).
//
// One grid pixel = one candidate dot. Its colour is the mean colour of that cell of the photograph,
// its distance comes from the depth grid. Dots stay where they are for the whole page; only the
// camera moves. Very dark cells (night sky, black water) are mostly dropped, the rest keep a thin
// sprinkle so the sky still has a grain.
import { LENS_K, type CloudDef, type View } from './scenes.js';

export type Cloud = {
	count: number;
	/** xyz in the cloud's own camera space, w = cell scale while the dots still cover the photo */
	pos: Float32Array;
	/** u, v, random, size factor */
	uvr: Float32Array;
	/** r, g, b, lit flag (0/255) */
	col: Uint8Array;
	/** Bright dots (index list) near any uv, for the band to leave from or land on. */
	bright: Uint32Array;
	zRange: [number, number];
	aspect: number;
};

export type Grid = { w: number; h: number; data: Uint8ClampedArray };

export function mulberry32(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Decode an image at its own size and read its pixels. */
export async function loadGrid(url: string, signal?: AbortSignal): Promise<Grid> {
	const res = await fetch(url, { signal });
	if (!res.ok) throw new Error(`${url}: ${res.status}`);
	const blob = await res.blob();
	// No colour management or premultiplication: the grid values are data, not a picture.
	const bmp = await createImageBitmap(blob, {
		colorSpaceConversion: 'none',
		premultiplyAlpha: 'none'
	});
	const c = document.createElement('canvas');
	c.width = bmp.width;
	c.height = bmp.height;
	const ctx = c.getContext('2d', { willReadFrequently: true });
	if (!ctx) throw new Error('2d context');
	ctx.drawImage(bmp, 0, 0);
	bmp.close();
	const img = ctx.getImageData(0, 0, c.width, c.height);
	return { w: img.width, h: img.height, data: img.data };
}

export type BuildOpts = {
	/** Share of ordinary dots kept (phones keep fewer). */
	density: number;
	seed: number;
};

export function buildCloud(def: CloudDef, view: View, color: Grid, depth: Grid, opts: BuildOpts): Cloud {
	const { w, h } = color;
	const aspect = def.aspect[view];
	const [c0, c1] = def.crop[view];
	const i0 = Math.max(0, Math.floor(c0 * w));
	const i1 = Math.min(w, Math.ceil(c1 * w));
	const rand = mulberry32(opts.seed);
	const { near, far, gamma } = def.z;
	const dw = depth.w, dh = depth.h;

	const n = (i1 - i0) * h;
	const pos = new Float32Array(n * 4);
	const uvr = new Float32Array(n * 4);
	const col = new Uint8Array(n * 4);
	const bright: number[] = [];

	const dAt = (i: number, j: number) => {
		const x = Math.min(dw - 1, Math.max(0, Math.round(((i + 0.5) / w) * dw - 0.5)));
		const y = Math.min(dh - 1, Math.max(0, Math.round(((j + 0.5) / h) * dh - 0.5)));
		const q = depth.data[(y * dw + x) * 4] / 255;
		return q * q;
	};

	let k = 0;
	for (let j = 0; j < h; j++) {
		for (let i = i0; i < i1; i++) {
			const o = (j * w + i) * 4;
			const r = color.data[o], g = color.data[o + 1], b = color.data[o + 2];
			const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
			// Dark cells (night sky, black water) keep a thin sprinkle; the share falls smoothly with
			// brightness so no edge appears where it changes. While the dots still cover the photo, a
			// kept dark dot grows to cover the cells dropped around it.
			const keep = (lum < 0.03 ? 0.1 : 0.16 + 0.84 * smooth(0.03, 0.2, lum)) * opts.density;
			if (rand() > keep) continue;

			// Depth, dithered by one 8-bit step so nothing lines up in visible slices.
			const d0 = dAt(i, j);
			const step = (2 * Math.sqrt(d0) + 1 / 255) / 255;
			const d = Math.min(1, Math.max(0, d0 + (rand() - 0.5) * step));
			// A dot right on a depth step belongs to neither side: drop it.
			const gx = Math.abs(dAt(i + 1, j) - dAt(i - 1, j));
			const gy = Math.abs(dAt(i, j + 1) - dAt(i, j - 1));
			if (gx + gy > 0.16) continue;

			const z = near + (far - near) * Math.pow(d, gamma);
			const u = (i + 0.5 + (rand() - 0.5) * 0.72) / w;
			const v = (j + 0.5 + (rand() - 0.5) * 0.72) / h;
			pos[k * 4] = (u - 0.5) * aspect * LENS_K * z;
			pos[k * 4 + 1] = -(v - 0.5) * LENS_K * z;
			pos[k * 4 + 2] = z;
			pos[k * 4 + 3] = Math.min(2.6, 1 / Math.sqrt(keep));
			const lit = lum > 0.55;
			uvr[k * 4] = u;
			uvr[k * 4 + 1] = v;
			uvr[k * 4 + 2] = rand();
			uvr[k * 4 + 3] = 0.72 + 0.48 * smooth(0.18, 0.85, lum);
			col[k * 4] = r;
			col[k * 4 + 1] = g;
			col[k * 4 + 2] = b;
			col[k * 4 + 3] = lit ? 255 : 0;
			if (lum > 0.42) bright.push(k);
			k++;
		}
	}
	return {
		count: k,
		pos: pos.subarray(0, k * 4),
		uvr: uvr.subarray(0, k * 4),
		col: col.subarray(0, k * 4),
		bright: Uint32Array.from(bright),
		zRange: [near, far],
		aspect
	};
}

function smooth(a: number, b: number, x: number) {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
}

/** Local position of the cloud at a uv (nearest bright dot within a depth range), for anchors. */
export function pointNear(c: Cloud, u: number, v: number, zMin = 0, zMax = Infinity): [number, number, number] {
	let best = -1, bd = Infinity;
	const list = c.bright.length ? c.bright : null;
	const n = list ? list.length : c.count;
	for (let t = 0; t < n; t++) {
		const k = list ? list[t] : t;
		const z = c.pos[k * 4 + 2];
		if (z < zMin || z > zMax) continue;
		const du = (c.uvr[k * 4] - u) * c.aspect, dv = c.uvr[k * 4 + 1] - v;
		const dd = du * du + dv * dv;
		if (dd < bd) {
			bd = dd;
			best = k;
		}
	}
	if (best < 0) return [0, 0, 6];
	return [c.pos[best * 4], c.pos[best * 4 + 1], c.pos[best * 4 + 2]];
}

/** Bright dots within `radius` (uv, aspect-corrected) of a point and a depth range; widens until it finds some. */
export function brightAround(c: Cloud, u: number, v: number, radius: number, zMin = 0, zMax = Infinity): number[] {
	for (let r = radius; r < 2; r *= 1.6) {
		const out: number[] = [];
		for (let t = 0; t < c.bright.length; t++) {
			const k = c.bright[t];
			const z = c.pos[k * 4 + 2];
			if (z < zMin || z > zMax) continue;
			const du = (c.uvr[k * 4] - u) * c.aspect, dv = c.uvr[k * 4 + 1] - v;
			if (du * du + dv * dv < r * r) out.push(k);
		}
		if (out.length > 40) return out;
	}
	return Array.from(c.bright.slice(0, 200));
}
