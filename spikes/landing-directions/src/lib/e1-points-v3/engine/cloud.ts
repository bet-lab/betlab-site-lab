// Turns a colour grid and a depth grid into the dots of a place (CPU, once per place and view).
//
// One grid cell = one candidate dot. Its colour is the mean colour of that cell of the photograph,
// its distance comes from the depth grid. The dots stay where they are; only the camera moves.
// Very dark cells (night sky, black water) keep a thin sprinkle so the dark still has a grain.
// Cells inside a window keep every dot and remember which window they belong to, so a scene can
// switch its windows on and off.

/** Plate height ÷ distance at the place's own viewpoint. */
export const LENS_K = 0.6;
/** Camera height above the ground of every plate, in scene units. */
export const EYE = 0.16;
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
	/** two numbers the scene's window program reads (offset · period, or layer · wave bits) */
	a: number;
	b: number;
};

export type CloudSpec = {
	aspect: number;
	/** height of the horizon in the plate (0 top … 1 bottom): the plates are shot with a shifted lens */
	horizon: number;
	density: number;
	/** share of the dark cells that keep a dot */
	dark: number;
	/** share of the sky and the darkest cells that keep a dot (a place whose film moves through its dark keeps more) */
	night?: number;
	seed: number;
	windows?: Win[];
	/** 0 for most dots; 1–3 name regions a scene dims while its dots work there */
	zone?: (u: number, v: number) => number;
	/** [distance, brightness]: dots farther and darker than this thin out as the sky does */
	far?: [number, number];
	/** a plate photographed by day: its dots are laid like ink on a light ground, so what they keep is what is
	 *  dark (the dark of a cell counts where a night plate counts its light), and its windows show their own glass */
	day?: boolean;
};

export type Cloud = {
	count: number;
	pos: Float32Array;
	uvr: Float32Array;
	col: Uint8Array;
	aux: Float32Array;
	zRange: [number, number];
	aspect: number;
	horizon: number;
	/** distance of the plate at a point of the picture */
	zAt: (u: number, v: number) => number;
	/** where a point of the picture stands in the place's space */
	at: (u: number, v: number, z?: number) => [number, number, number];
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

/**
 * The grids' bytes, kept for the page's life (compressed, a few hundred KB each): a place drawn again — the ground
 * turned, or a page come back to — decodes them again but does not ask for them again. Bytes that failed — the
 * fetch, or the decoding of what it brought — are dropped, so they can be asked for anew (only the entry they
 * are, never one put there since). The fetch is shared, so it is not called off with one load; a load called
 * off stops at the next step instead.
 */
const bytes = new Map<string, Promise<Blob>>();
const drop = (url: string, got: Promise<Blob>) => {
	if (bytes.get(url) === got) bytes.delete(url);
};
function bytesOf(url: string): Promise<Blob> {
	let got = bytes.get(url);
	if (!got) {
		const p = fetch(url).then((res) => {
			if (!res.ok) throw new Error(`${url}: ${res.status}`);
			return res.blob();
		});
		p.catch(() => drop(url, p));
		bytes.set(url, (got = p));
	}
	return got;
}

/** Decode an image at its own size and read its pixels. */
export async function loadGrid(url: string, signal?: AbortSignal): Promise<Grid> {
	const got = bytesOf(url);
	const blob = await got;
	if (signal?.aborted) throw new DOMException('the load was called off', 'AbortError');
	// No colour management or premultiplication: the grid values are data, not a picture.
	let bmp: ImageBitmap;
	try {
		bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
	} catch (e) {
		drop(url, got);
		throw e;
	}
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

const smooth = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** The same picture on a coarser grid: every cell is the mean of the cells it covers. */
export function coarser(g: Grid, w: number, h: number): Grid {
	if (w >= g.w && h >= g.h) return g;
	const out = new Uint8ClampedArray(w * h * 4);
	for (let j = 0; j < h; j++) {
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

export function buildCloud(spec: CloudSpec, color: Grid, depth: Grid): Cloud {
	const { w, h } = color;
	const { aspect, horizon } = spec;
	const rand = mulberry32(spec.seed);
	const dw = depth.w, dh = depth.h;

	const zCell = (i: number, j: number) => {
		const x = Math.min(dw - 1, Math.max(0, Math.round(((i + 0.5) / w) * dw - 0.5)));
		const y = Math.min(dh - 1, Math.max(0, Math.round(((j + 0.5) / h) * dh - 0.5)));
		const o = (y * dw + x) * 4;
		const inv = (depth.data[o] * 256 + depth.data[o + 1]) / 65535;
		return Math.min(Z_FAR, Z_UNIT / Math.max(inv, 1e-4));
	};
	const zAt = (u: number, v: number) => zCell(Math.floor(u * w), Math.floor(v * h));
	const at = (u: number, v: number, z = zAt(u, v)): [number, number, number] => [(u - 0.5) * aspect * LENS_K * z, -(v - horizon) * LENS_K * z, z];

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

	const n = w * h;
	const pos = new Float32Array(n * 4);
	const uvr = new Float32Array(n * 4);
	const col = new Uint8Array(n * 4);
	const aux = new Float32Array(n * 4);
	let zMin = Infinity, zMax = 0;

	let k = 0;
	for (let j = 0; j < h; j++) {
		for (let i = 0; i < w; i++) {
			const id = owner[j * w + i];
			let o = (j * w + i) * 4;
			if (id >= 0 && !wins[id].lit && lit.length && !spec.day) {
				// an unlit window holds the light of a lit one, at the same place inside the frame
				const me = wins[id], donor = wins[lit[(id * 7 + 3) % lit.length]];
				const fu = ((i + 0.5) / w - me.u0) / (me.u1 - me.u0), fv = ((j + 0.5) / h - me.v0) / (me.v1 - me.v0);
				const di = Math.min(w - 1, Math.max(0, Math.floor((donor.u0 + fu * (donor.u1 - donor.u0)) * w)));
				const dj = Math.min(h - 1, Math.max(0, Math.floor((donor.v0 + fv * (donor.v1 - donor.v0)) * h)));
				o = (dj * w + di) * 4;
			}
			const r = color.data[o], g = color.data[o + 1], b = color.data[o + 2];
			const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
			// what a dot carries: its light on a dark ground, its dark on a light one
			const ink = spec.day ? 1 - lum : lum;
			const z0 = zCell(i, j);
			// Dark cells keep a thin sprinkle; the share falls smoothly with brightness so no edge shows
			// where it changes. The open sky keeps least of all: it is the quiet part of every place.
			const sky = (z0 >= Z_FAR - 0.01 && ink < 0.2) || (spec.far !== undefined && z0 > spec.far[0] && ink < spec.far[1]);
			const keep = id >= 0 ? 1 : sky ? (spec.night ?? 0.04) : (ink < 0.02 ? Math.max(0.1, spec.night ?? 0) : spec.dark + (1 - spec.dark) * smooth(0.02, 0.13, ink)) * spec.density;
			// the plate has no top edge: its sky thins out toward it
			if (rand() > keep * smooth(0, 0.09, (j + 0.5) / h)) continue;

			// A dot right on a depth step belongs to neither side: drop it.
			if (id < 0) {
				const gx = Math.abs(zCell(i + 1, j) - zCell(i - 1, j)), gy = Math.abs(zCell(i, j + 1) - zCell(i, j - 1));
				if (gx + gy > 0.22 * z0 + 0.05) continue;
			}
			// dithered a little so nothing lines up in visible slices
			const z = z0 * (1 + (rand() - 0.5) * 0.012);
			const u = (i + 0.5 + (rand() - 0.5) * 0.72) / w;
			const v = (j + 0.5 + (rand() - 0.5) * 0.72) / h;
			pos[k * 4] = (u - 0.5) * aspect * LENS_K * z;
			pos[k * 4 + 1] = -(v - horizon) * LENS_K * z;
			pos[k * 4 + 2] = z;
			// while the dots still cover the photograph, a kept dot grows to cover the cells dropped around it
			pos[k * 4 + 3] = Math.min(sky ? 5.2 : 2.6, 1 / Math.sqrt(keep));
			uvr[k * 4] = u;
			uvr[k * 4 + 1] = v;
			uvr[k * 4 + 2] = rand();
			uvr[k * 4 + 3] = 0.72 + 0.48 * smooth(0.18, 0.85, ink);
			col[k * 4] = r;
			col[k * 4 + 1] = g;
			col[k * 4 + 2] = b;
			// lit: a window lit in the photograph, a bright dot that breathes (by day no window is lit, nothing breathes)
			col[k * 4 + 3] = spec.day ? 0 : id >= 0 ? (wins[id].lit ? 255 : 0) : lum > 0.55 ? 255 : 0;
			aux[k * 4] = id;
			aux[k * 4 + 1] = spec.zone ? spec.zone(u, v) : 0;
			aux[k * 4 + 2] = id >= 0 ? wins[id].a : 0;
			aux[k * 4 + 3] = id >= 0 ? wins[id].b : 0;
			if (z < zMin) zMin = z;
			if (z > zMax) zMax = z;
			k++;
		}
	}

	// Shuffle, so that the first share of the buffer is an even thinning of the whole place (the
	// small views draw only a share).
	const order = new Uint32Array(k);
	for (let i = 0; i < k; i++) order[i] = i;
	for (let i = k - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		const t = order[i];
		order[i] = order[j];
		order[j] = t;
	}
	const take = <T extends Float32Array | Uint8Array>(src: T, out: T) => {
		for (let i = 0; i < k; i++) {
			const s = order[i] * 4, d = i * 4;
			out[d] = src[s];
			out[d + 1] = src[s + 1];
			out[d + 2] = src[s + 2];
			out[d + 3] = src[s + 3];
		}
		return out;
	};
	return {
		count: k,
		pos: take(pos, new Float32Array(k * 4)),
		uvr: take(uvr, new Float32Array(k * 4)),
		col: take(col, new Uint8Array(k * 4)),
		aux: take(aux, new Float32Array(k * 4)),
		zRange: [zMin, Math.min(zMax, 12)],
		aspect,
		horizon,
		zAt,
		at
	};
}
