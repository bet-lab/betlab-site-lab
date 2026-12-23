// The turn of a season out of doors, each place in its own time (renew-one.ts). Two pictures of one view, summer's and
// winter's, are never laid half through each other: a tree gives up its leaves a clump at a time, and frost comes over
// the lawn from the shaded and the low places, blade by blade, so that nearly every place is in the one or in the other.
//
// The order is made here, from slow noise and from summer's own light and shade, on a sheet a good deal smaller than the
// view: what lies under a place's edge is soft, and never a dot.

import type { Sheet } from './lit-cells.js';

/** a piece of the sheet, px, and the part of the whole turn (0–1) that something in it turns in */
export type Tile = { x: number; y: number; w: number; h: number; from: number; to: number };
export type Turn = {
	sheet: Sheet;
	px: ImageData;
	/** of each px: when it turns, 0–255, and 256 × how much of a lawn it is, 0–7 */
	at: Uint16Array;
	/** the pieces winter has anything in */
	tiles: readonly Tile[];
	/** how far the turn has come on the sheet, 0 summer to 1 winter */
	s: number;
};

/** px the sheet has at most */
const MOST = 420_000;
/** how much of the whole turn one place takes for its own: a leaf little; the lawn, one stuff in two colours, more */
const TAKES = [0.1, 0.4] as const;
const takesOf = (zone: number) => TAKES[0] + ((TAKES[1] - TAKES[0]) * zone) / 7;
/** px a piece of the sheet is wide and high: only those are worked out again in which something turns */
const TILE = 40;
/** rows of the wide picture: no lawn is seen above the first; between them it is told from the leaves before it by its
 *  yellower and lighter green; and there is nothing else below the last */
const LAWN = [600, 800, 900] as const;

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const hash = (n: number) => {
	const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return v - Math.floor(v);
};

/** `to` with so much of a slow noise more, its cells `cx` × `cy` px */
const grain = (to: Float32Array, w: number, h: number, cx: number, cy: number, much: number, seed: number) => {
	const n = Math.ceil(w / cx) + 2;
	const grid = Float32Array.from({ length: n * (Math.ceil(h / cy) + 2) }, (_, i) => much * hash(seed + i));
	const [ix, fx] = [new Uint16Array(w), new Float32Array(w)];
	for (let x = 0; x < w; x++) {
		ix[x] = x / cx;
		fx[x] = ease(x / cx - ix[x]);
	}
	for (let y = 0, p = 0; y < h; y++) {
		const j = Math.floor(y / cy);
		const f = ease(y / cy - j);
		const [a, b] = [j * n, (j + 1) * n];
		for (let x = 0; x < w; x++, p++) {
			const [i, u] = [ix[x], fx[x]];
			const up = grid[a + i] + (grid[a + i + 1] - grid[a + i]) * u;
			to[p] += up + (grid[b + i] + (grid[b + i + 1] - grid[b + i]) * u - up) * f;
		}
	}
};

/** each px as the mean of what is within `r` px of it, along the rows and then, a step on, down the columns */
function* even(of: Float32Array, w: number, h: number, r: number): Generator<void, Float32Array> {
	const across = new Float32Array(of.length);
	for (let y = 0, o = 0; y < h; y++, o += w) {
		let [sum, count] = [0, 0];
		for (let i = 0; i < Math.min(w, r); i++, count++) sum += of[o + i];
		for (let i = 0; i < w; i++) {
			if (i + r < w) [sum, count] = [sum + of[o + i + r], count + 1];
			if (i - r > 0) [sum, count] = [sum - of[o + i - r - 1], count - 1];
			across[o + i] = sum / count;
		}
	}
	yield;
	// all the columns at once, a row at a time: as it lies in the memory
	const to = new Float32Array(of.length);
	const sums = new Float64Array(w);
	let count = Math.min(h, r);
	for (let j = 0, q = 0; j < count; j++) for (let x = 0; x < w; x++, q++) sums[x] += across[q];
	for (let y = 0, q = 0; y < h; y++) {
		const [more, less] = [y + r < h ? (y + r) * w : -1, y - r > 0 ? (y - r - 1) * w : -1];
		if (more >= 0) count++;
		if (less >= 0) count--;
		for (let x = 0; x < w; x++, q++) {
			if (more >= 0) sums[x] += across[more + x];
			if (less >= 0) sums[x] -= across[less + x];
			to[q] = sums[x] / count;
		}
	}
	return to;
}

type LayOver = (x: CanvasRenderingContext2D, w: number, h: number) => void;

/** The order, a step at a time. `summer` and `winter` lay each picture over a sheet of the size they are given; `k` is
 *  the view's px to one of the wide picture, `top` the wide picture's row the view begins at. Left before its last step,
 *  it gives its sheet back. */
export function* turnSteps(
	vw: number,
	vh: number,
	k: number,
	top: number,
	summer: LayOver,
	winter: LayOver,
	sheetOf: (w: number, h: number, read?: boolean) => Sheet | undefined
): Generator<void, Turn | undefined> {
	const m = Math.min(1, Math.sqrt(MOST / Math.max(1, vw * vh)));
	const [w, h] = [Math.max(1, Math.round(vw * m)), Math.max(1, Math.round(vh * m))];
	const sheet = sheetOf(w, h, true);
	if (!sheet) return;
	let turn: Turn | undefined;
	try {
		return (turn = yield* order(sheet, w, h, k * m, top, summer, winter));
	} finally {
		if (!turn) sheet.c.width = sheet.c.height = 1;
	}
}

function* order(sheet: Sheet, w: number, h: number, u: number, top: number, summer: LayOver, winter: LayOver): Generator<void, Turn> {
	const look = (lay: LayOver) => {
		sheet.x.imageSmoothingQuality = 'high';
		sheet.x.clearRect(0, 0, w, h);
		lay(sheet.x, w, h);
		return sheet.x.getImageData(0, 0, w, h).data;
	};
	const rime = look(winter);
	yield;
	const leaf = look(summer);
	yield;
	// what does not turn (the building) has no part in how light it is round a place
	const light = new Float32Array(w * h);
	const green = new Float32Array(w * h);
	const own = new Float32Array(w * h);
	for (let i = 0, p = 0; i < light.length; i++, p += 4)
		if (rime[p + 3] > 8) {
			light[i] = 0.3 * leaf[p] + 0.59 * leaf[p + 1] + 0.11 * leaf[p + 2];
			green[i] = leaf[p + 1] - leaf[p + 2];
			own[i] = 1;
		}
	yield;
	/** how light it is round a place, and how green, within so many px of the wide picture */
	const wideOf = (r: number) => Math.max(1, Math.round(r * u));
	const over = (sum: Float32Array, of: Float32Array) => {
		for (let i = 0; i < sum.length; i++) sum[i] /= Math.max(1e-3, of[i]);
		return sum;
	};
	const some = yield* even(own, w, h, wideOf(14));
	yield;
	const near = over(yield* even(light, w, h, wideOf(14)), some);
	yield;
	const yellow = over(yield* even(green, w, h, wideOf(14)), some);
	yield;
	const more = yield* even(own, w, h, wideOf(75));
	yield;
	const wide = over(yield* even(light, w, h, wideOf(75)), more);
	yield;
	/** 0–7: how much of a lawn it is */
	const zone = new Uint8Array(w * h);
	for (let y = 0, i = 0; y < h; y++) {
		const at = top + (y + 0.5) / u;
		const [may, must] = [ease((at - LAWN[0]) / 40), ease((at - LAWN[1]) / (LAWN[2] - LAWN[1]))];
		for (let x = 0; x < w; x++, i++) zone[i] = Math.round(7 * Math.max(must, may * ease((yellow[i] + 0.25 * (near[i] - 100) - 28) / 9)));
	}
	yield;
	const trees = new Float32Array(w * h);
	grain(trees, w, h, 64 * u, 58 * u, 0.55, 11);
	yield;
	grain(trees, w, h, 27 * u, 25 * u, 0.45, 5011);
	yield;
	const lawn = new Float32Array(w * h);
	grain(lawn, w, h, 420 * u, 130 * u, 0.55, 23);
	yield;
	grain(lawn, w, h, 150 * u, 46 * u, 0.27, 7023);
	yield;
	grain(lawn, w, h, 52 * u, 17 * u, 0.18, 9023);
	for (let i = 0; i < light.length; i++) {
		// a leaf in the light goes first; a blade in the shade of the others does, and a lawn in the shade of a tree
		const fine = (light[i] - near[i]) / 60;
		trees[i] -= 0.2 * fine;
		lawn[i] += 0.62 * fine + (0.22 * (wide[i] - 90)) / 90;
	}
	yield;
	const px = sheet.x.createImageData(w, h);
	/** when each turns by its place among them all, so that as much turns in every moment */
	const ranks = (of: Float32Array, lawn: boolean) => {
		const sum = new Float32Array(1026);
		const bin = (v: number) => (v <= -1 ? 0 : v >= 2 ? 1023 : ((v + 1) * 341) | 0);
		let n = 0;
		for (let i = 0; i < of.length; i++)
			if (own[i] && zone[i] > 3 === lawn) {
				sum[bin(of[i]) + 1]++;
				n++;
			}
		for (let i = 1; i < sum.length; i++) sum[i] += sum[i - 1];
		return (v: number) => {
			const b = clamp01((v + 1) / 3) * 1023;
			const i = b | 0;
			return n ? (sum[i] + (sum[i + 1] - sum[i]) * (b - i)) / n : 0.5;
		};
	};
	const [tree, field] = [ranks(trees, false), ranks(lawn, true)];
	yield;
	const at = new Uint16Array(w * h);
	for (let i = 0; i < at.length; i++) {
		const q = zone[i] / 7;
		at[i] = 256 * zone[i] + Math.round(255 * ((q < 1 ? (1 - q) * tree(trees[i]) : 0) + (q > 0 ? q * field(lawn[i]) : 0)));
	}
	yield;
	const tiles: Tile[] = [];
	for (let y = 0; y < h; y += TILE)
		for (let x = 0; x < w; x += TILE) {
			const [x1, y1] = [Math.min(w, x + TILE), Math.min(h, y + TILE)];
			// (the px next to it are laid half over it)
			let any = false;
			for (let j = Math.max(0, y - 1); j < Math.min(h, y1 + 1) && !any; j++)
				for (let i = Math.max(0, x - 1); i < Math.min(w, x1 + 1) && !any; i++) any = rime[4 * (j * w + i) + 3] > 0;
			if (!any) continue;
			let [from, to] = [1, 0];
			for (let j = y; j < y1; j++)
				for (let i = x, q = j * w + x; i < x1; i++, q++) {
					const takes = takesOf(at[q] >> 8);
					const when = (at[q] & 255) / 255 / (1 + takes);
					if (when < from) from = when;
					if (when + takes / (1 + takes) > to) to = when + takes / (1 + takes);
				}
			tiles.push({ x, y, w: x1 - x, h: y1 - y, from, to });
		}
	// nothing of winter on it yet
	sheet.x.clearRect(0, 0, w, h);
	return { sheet, px, at, tiles, s: 0 };
}
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

const gone = new Uint8ClampedArray(256 * 8);
/** The sheet as the turn has come so far, 0 summer to 1 winter: opaque where winter is. The pieces it has changed in since it
 *  was last asked for, those side by side as one. */
export const turnTo = (turn: Turn, s: number): Pick<Tile, 'x' | 'y' | 'w' | 'h'>[] => {
	const { sheet, px, at, tiles } = turn;
	const [a, b] = [Math.min(turn.s, s), Math.max(turn.s, s)];
	turn.s = s;
	const out: Pick<Tile, 'x' | 'y' | 'w' | 'h'>[] = [];
	if (a === b) return out;
	for (let z = 0; z < 8; z++) {
		const takes = takesOf(z);
		for (let i = 0; i < 256; i++) gone[256 * z + i] = 255 * ease((s * (1 + takes) - i / 255) / takes);
	}
	const { data, width } = px;
	for (const { x, y, w, h, from, to } of tiles) {
		if (from >= b || to <= a) continue;
		for (let j = y; j < y + h; j++) for (let q = j * width + x, end = q + w; q < end; q++) data[4 * q + 3] = gone[at[q]];
		const last = out.at(-1);
		if (last && last.y === y && last.x + last.w === x) last.w += w;
		else out.push({ x, y, w, h });
	}
	for (const { x, y, w, h } of out) sheet.x.putImageData(px, 0, 0, x, y, w, h);
	return out;
};
