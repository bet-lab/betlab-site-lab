// Turns a colour grid and a depth grid into the dots of a place (CPU, once per place and view).
//
// One grid cell = one candidate dot. Its colour is the mean colour of that cell of the photograph,
// its distance comes from the depth grid. The dots stay where they are; only the camera moves.
// Very dark cells (night sky, black water) keep a thin sprinkle so the dark still has a grain.
// Cells inside a window keep every dot, and an unlit window holds the light of a lit one, so that a scene can
// switch its windows on.
import { Turns } from './turns.js';

/** Plate height ÷ distance at the place's own viewpoint. */
export const LENS_K = 0.6;
/** Camera height above the ground of every plate, in scene units. */
export const EYE = 0.16;
/** so many dots between one look at the clock and the next */
const MANY = 4096;
const Z_UNIT = 0.5;
const Z_FAR = 13;

export type Grid = { w: number; h: number; data: Uint8ClampedArray };

export type Win = {
	u0: number;
	v0: number;
	u1: number;
	v1: number;
	/** how the photograph shows it */
	lit: boolean;
};

export type CloudSpec = {
	aspect: number;
	/** height of the horizon in the plate (0 top … 1 bottom): the plates are shot with a shifted lens */
	horizon: number;
	density: number;
	/** share of the dark cells that keep a dot */
	dark: number;
	seed: number;
	windows?: Win[];
	/** 0 for most dots; 1–3 name regions a scene dims while its dots work there */
	zone?: (u: number, v: number) => number;
	/** [distance, brightness]: dots farther and darker than this thin out as the sky does; a third number is the
	 *  brightness for those that are not blue (walls, which stand out against the glow of the sky) */
	far?: [number, number, number?];
	/** the picture is only this part of the plate (u from, to, v from, to), and only what stands nearer than `within` counts */
	part?: [number, number, number, number];
	within?: number;
	/** the distance of a point put right where the depth map leans (a wall an eye goes up to has to be flat) */
	level?: (u: number, v: number, z: number) => number;
	/** dots of this kind come first in the buffer (they can be drawn without the rest) */
	first?: (u: number, v: number) => boolean;
	/** the ground goes on below the plate's lower edge, toward the eye, down to this v (a portrait view has room there) */
	foot?: number;
};

export type Cloud = {
	count: number;
	/** how many of them come first (0 where nothing was asked for) */
	lead: number;
	pos: Float32Array;
	uvr: Float32Array;
	col: Uint8Array;
	/** the window a dot belongs to (-1: none), and its zone */
	aux: Float32Array;
	zRange: [number, number];
};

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
	const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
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

/** Decode an image for a texture: its values as they are. */
export async function loadPicture(url: string, signal?: AbortSignal): Promise<ImageBitmap> {
	const res = await fetch(url, { signal });
	if (!res.ok) throw new Error(`${url}: ${res.status}`);
	return createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
}

const smooth = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** The same picture on a coarser grid: every cell is the mean of the cells it covers. */
export async function coarser(g: Grid, w: number, h: number, turns = new Turns()): Promise<Grid> {
	if (w >= g.w && h >= g.h) return g;
	const out = new Uint8ClampedArray(w * h * 4);
	for (let j = 0; j < h; j++) {
		if (turns.due()) await turns.rest();
		const y0 = Math.floor((j * g.h) / h), y1 = Math.max(y0 + 1, Math.floor(((j + 1) * g.h) / h));
		for (let i = 0; i < w; i++) {
			const x0 = Math.floor((i * g.w) / w), x1 = Math.max(x0 + 1, Math.floor(((i + 1) * g.w) / w));
			let r = 0, gg = 0, b = 0;
			for (let y = y0; y < y1; y++) {
				for (let x = x0; x < x1; x++) {
					const o = (y * g.w + x) * 4;
					r += g.data[o];
					gg += g.data[o + 1];
					b += g.data[o + 2];
				}
			}
			const n = (y1 - y0) * (x1 - x0), o = (j * w + i) * 4;
			out[o] = r / n;
			out[o + 1] = gg / n;
			out[o + 2] = b / n;
			out[o + 3] = 255;
		}
	}
	return { w, h, data: out };
}

export async function buildCloud(spec: CloudSpec, color: Grid, depth: Grid, turns = new Turns()): Promise<Cloud> {
	const { w, h } = color;
	const { aspect, horizon } = spec;
	const rand = mulberry32(spec.seed);
	const dw = depth.w, dh = depth.h;

	// the part of the plate the grid covers: where it starts, and how much of it there is
	const [pu0, pu1, pv0, pv1] = spec.part ?? [0, 1, 0, 1], pw = pu1 - pu0, ph = pv1 - pv0;
	const zCell = (i: number, j: number) => {
		const x = Math.min(dw - 1, Math.max(0, Math.round((pu0 + ((i + 0.5) / w) * pw) * dw - 0.5)));
		const y = Math.min(dh - 1, Math.max(0, Math.round((pv0 + ((j + 0.5) / h) * ph) * dh - 0.5)));
		const o = (y * dw + x) * 4;
		const inv = (depth.data[o] * 256 + depth.data[o + 1]) / 65535, z = Math.min(Z_FAR, Z_UNIT / Math.max(inv, 1e-4));
		return spec.level ? spec.level(pu0 + ((i + 0.5) / w) * pw, pv0 + ((j + 0.5) / h) * ph, z) : z;
	};

	// which window a cell belongs to
	const wins = spec.windows ?? [];
	const owner = new Int16Array(w * h).fill(-1);
	wins.forEach((win, id) => {
		// on a coarse grid a small window still owns the cell at its middle
		const ic = Math.min(w - 1, Math.floor(((win.u0 + win.u1) / 2) * w)), jc = Math.min(h - 1, Math.floor(((win.v0 + win.v1) / 2) * h));
		const i0 = Math.min(ic, Math.max(0, Math.ceil(win.u0 * w - 0.5))), i1 = Math.max(ic, Math.min(w - 1, Math.floor(win.u1 * w - 0.5)));
		const j0 = Math.min(jc, Math.max(0, Math.ceil(win.v0 * h - 0.5))), j1 = Math.max(jc, Math.min(h - 1, Math.floor(win.v1 * h - 0.5)));
		for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) owner[j * w + i] = id;
	});
	const lit = wins.map((x, id) => (x.lit ? id : -1)).filter((id) => id >= 0);

	// the rows of ground below the plate
	const under = spec.foot ? Math.round(h * (spec.foot - 1)) : 0;
	const n = w * (h + under);
	const pos = new Float32Array(n * 4);
	const uvr = new Float32Array(n * 4);
	const col = new Uint8Array(n * 4);
	const aux = new Float32Array(n * 2);
	let zMin = Infinity, zMax = 0;

	let k = 0;
	for (let j = 0; j < h; j++) {
		if (turns.due()) await turns.rest();
		for (let i = 0; i < w; i++) {
			const id = owner[j * w + i];
			let o = (j * w + i) * 4;
			if (id >= 0 && !wins[id].lit && lit.length) {
				// an unlit window holds the light of a lit one, at the same place inside the frame
				const me = wins[id], donor = wins[lit[(id * 7 + 3) % lit.length]];
				const fu = ((i + 0.5) / w - me.u0) / (me.u1 - me.u0), fv = ((j + 0.5) / h - me.v0) / (me.v1 - me.v0);
				const di = Math.min(w - 1, Math.max(0, Math.floor((donor.u0 + fu * (donor.u1 - donor.u0)) * w)));
				const dj = Math.min(h - 1, Math.max(0, Math.floor((donor.v0 + fv * (donor.v1 - donor.v0)) * h)));
				o = (dj * w + di) * 4;
			}
			const r = color.data[o], g = color.data[o + 1], b = color.data[o + 2];
			const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
			const z0 = zCell(i, j);
			if (spec.within !== undefined && z0 > spec.within) continue;
			// Dark cells keep a thin sprinkle; the share falls smoothly with brightness so no edge shows
			// where it changes. The open sky keeps least of all: it is the quiet part of every place.
			const sky = (z0 >= Z_FAR - 0.01 && lum < 0.2) || (spec.far !== undefined && z0 > spec.far[0] && lum < (b > r * 1.12 ? spec.far[1] : (spec.far[2] ?? spec.far[1])));
			const keep = id >= 0 ? 1 : sky ? 0.04 : (lum < 0.02 ? 0.1 : spec.dark + (1 - spec.dark) * smooth(0.02, 0.13, lum)) * spec.density;
			// the plate has no top edge: its sky thins out toward it
			if (rand() > keep * smooth(0, 0.09, pv0 + ((j + 0.5) / h) * ph)) continue;

			// A dot right on a depth step belongs to neither side: drop it.
			if (id < 0) {
				const gx = Math.abs(zCell(i + 1, j) - zCell(i - 1, j)), gy = Math.abs(zCell(i, j + 1) - zCell(i, j - 1));
				if (gx + gy > 0.22 * z0 + 0.05) continue;
			}
			// dithered a little so nothing lines up in visible slices; and as far off as the surface is right where the dot
			// lies in its cell, or an eye that comes near would find the ground laid in rows
			const dither = 1 + (rand() - 0.5) * 0.012, du = (rand() - 0.5) * 0.72, dv = (rand() - 0.5) * 0.72;
			const lean = id < 0 ? (zCell(i, j + Math.sign(dv)) - z0) * Math.abs(dv) : 0;
			const z = (z0 + (Math.abs(lean) < 0.08 * z0 ? lean : 0)) * dither;
			const u = pu0 + ((i + 0.5 + du) / w) * pw;
			const v = pv0 + ((j + 0.5 + dv) / h) * ph;
			pos[k * 4] = (u - 0.5) * aspect * LENS_K * z;
			pos[k * 4 + 1] = -(v - horizon) * LENS_K * z;
			pos[k * 4 + 2] = z;
			// while the dots still cover the photograph, a kept dot grows to cover the cells dropped around it
			pos[k * 4 + 3] = Math.min(sky ? 5.2 : 2.6, 1 / Math.sqrt(keep));
			uvr[k * 4] = u;
			uvr[k * 4 + 1] = v;
			uvr[k * 4 + 2] = rand();
			uvr[k * 4 + 3] = 0.72 + 0.48 * smooth(0.18, 0.85, lum);
			col[k * 4] = r;
			col[k * 4 + 1] = g;
			col[k * 4 + 2] = b;
			col[k * 4 + 3] = id >= 0 ? (wins[id].lit ? 255 : 0) : lum > 0.55 ? 255 : 0;
			aux[k * 2] = id;
			aux[k * 2 + 1] = spec.zone ? spec.zone(u, v) : 0;
			if (z < zMin) zMin = z;
			if (z > zMax) zMax = z;
			k++;
		}
	}

	// The ground below the plate is made of what lies along its lower edge: the same grain, light and dark mixed anew (so
	// that nothing repeats), on the same floor, which comes nearer from row to row.
	for (let j = 0; j < under; j++) {
		if (turns.due()) await turns.rest();
		for (let i = 0; i < w; i++) {
			const si = Math.min(w - 1, Math.max(0, i + Math.round((rand() - 0.5) * 5))), sj = h - 1 - Math.floor(rand() * h * 0.07);
			const o = (sj * w + si) * 4, r = color.data[o], g = color.data[o + 1], b = color.data[o + 2];
			const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
			const keep = (lum < 0.02 ? 0.1 : spec.dark + (1 - spec.dark) * smooth(0.02, 0.13, lum)) * spec.density;
			if (rand() > keep) continue;
			const u = (i + rand()) / w, v = 1 + (j + rand()) / h;
			const z = zCell(i, h - 1) * ((1 - horizon) / (v - horizon));
			pos[k * 4] = (u - 0.5) * aspect * LENS_K * z;
			pos[k * 4 + 1] = -(v - horizon) * LENS_K * z;
			pos[k * 4 + 2] = z;
			pos[k * 4 + 3] = Math.min(2.6, 1 / Math.sqrt(keep));
			uvr[k * 4] = u;
			uvr[k * 4 + 1] = v;
			uvr[k * 4 + 2] = rand();
			uvr[k * 4 + 3] = 0.72 + 0.48 * smooth(0.18, 0.85, lum);
			col[k * 4] = r;
			col[k * 4 + 1] = g;
			col[k * 4 + 2] = b;
			col[k * 4 + 3] = lum > 0.55 ? 255 : 0;
			aux[k * 2] = -1;
			aux[k * 2 + 1] = spec.zone ? spec.zone(u, v) : 0;
			k++;
		}
	}

	// Shuffle, so that the first share of the buffer is an even thinning of the whole place (the
	// small views draw only a share).
	const order = new Uint32Array(k);
	for (let i = 0; i < k; i++) order[i] = i;
	for (let i = k - 1; i > 0; i--) {
		if (i % MANY === 0 && turns.due()) await turns.rest();
		const j = Math.floor(rand() * (i + 1));
		const t = order[i];
		order[i] = order[j];
		order[j] = t;
	}
	let lead = 0;
	if (spec.first) {
		const some: number[] = [], rest: number[] = [];
		for (const i of order) (spec.first(uvr[i * 4], uvr[i * 4 + 1]) ? some : rest).push(i);
		order.set(some);
		order.set(rest, some.length);
		lead = some.length;
	}
	/** the first k of them in that order, n numbers each */
	const take = async <T extends Float32Array | Uint8Array>(src: T, out: T, n = 4) => {
		for (let i = 0; i < k; i++) {
			if (i % MANY === 0 && turns.due()) await turns.rest();
			for (let c = 0; c < n; c++) out[i * n + c] = src[order[i] * n + c];
		}
		return out;
	};
	return {
		count: k,
		lead,
		pos: await take(pos, new Float32Array(k * 4)),
		uvr: await take(uvr, new Float32Array(k * 4)),
		col: await take(col, new Uint8Array(k * 4)),
		aux: await take(aux, new Float32Array(k * 2), 2),
		zRange: [zMin, Math.min(zMax, 12)]
	};
}
