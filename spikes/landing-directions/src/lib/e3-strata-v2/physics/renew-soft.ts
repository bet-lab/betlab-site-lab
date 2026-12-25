// Renewable energy systems, the landing's ground in quieter versions (`?geo=d` … `h`, renew.ts `a` · `b` ·
// `c` are the first three). What the scene says is the same in every one: in summer the heat pumps put
// the houses' heat into the ground round the boreholes; in winter they take it back out for the houses.
// These versions say it with the photograph rather than over it: the soil itself warms and cools, its
// grains change colour where they lie, thin isotherms spread from the boreholes, the house and the
// ground share one slow breath of light, or the heat is a cloud of grains that wander out and are drawn
// back in. The pipes, where they are drawn, are hairlines. Colours are the scene's two (warm · cool), with
// little saturation and little opacity; nothing travels along a line.
// - `d` the soil's photograph is warmed and cooled round each house's boreholes (a soft-light grade of the
//   photograph's own soil, one rounded body a house), a little after the season, while the houses and the
//   lawn take the season's light (warm in summer, cold in winter)
// - `e` the soil's grains (a stipple drawn from the photograph) change colour where they lie, one by one,
//   as the heat conducted from the boreholes reaches them; in winter frost settles on the lawn grain by grain
// - `f` two isotherms a season, hairlines, spread from the boreholes like slow ripples (the heat equation on
//   the section), the last season's moving out as the next one's begins; the lawn frosts in winter
// - `g` one breath between each house and the ground under it: in summer a veil of warm light sinks from
//   the house into the ground, which warms; in winter it rises back and the house's windows glow in the
//   cold daylight, the ground under it turning cool
// - `h` the heat as a cloud of fine grains: in summer they leave the boreholes and wander out into the
//   soil (a random walk, as conduction is), the soil warming where they gather; in winter they are drawn
//   back to the boreholes and taken in
import type { FrameId, Painter, PainterSetup, View } from '../scenes.js';
import { media, px } from '../scenes.js';

export type Place = { houses: number[][]; top: number; pipe: number; bottom: number; risers: number[] };

export const SOFT = ['d', 'e', 'f', 'g', 'h'] as const;
export type Soft = (typeof SOFT)[number];
export const isSoft = (k: string): k is Soft => (SOFT as readonly string[]).includes(k);

/**
 * The parts of the photograph these versions grade, per frame (shares of the photograph): each house's
 * front (from under the eaves to the foot of its walls), the lawn between the houses and the cut, and the
 * top of the highest roof.
 */
const PARTS: Record<FrameId, { fronts: [number, number, number, number][]; lawn: [number, number]; roofs: number }> = {
	L: {
		fronts: [
			[0.03, 0.44, 0.325, 0.607],
			[0.366, 0.44, 0.626, 0.607],
			[0.676, 0.44, 0.955, 0.607]
		],
		lawn: [0.614, 0.688],
		roofs: 0.37
	},
	V: {
		fronts: [
			[0.045, 0.447, 0.456, 0.617],
			[0.542, 0.447, 0.93, 0.617]
		],
		lawn: [0.634, 0.703],
		roofs: 0.392
	}
};

/** a year, s */
const PERIOD = 12;
/** the season: +1 summer (heat into the ground), −1 winter; turning smoothly, as a breath */
const season = (t: number) => Math.tanh(1.8 * Math.sin((2 * Math.PI * t) / PERIOD)) / Math.tanh(1.8);
/** time since the season last turned, s, and whether it turned to summer */
const turnOf = (t: number) => {
	const half = PERIOD / 2;
	const n = Math.floor(t / half);
	return { since: t - n * half, summer: ((n % 2) + 2) % 2 === 0 };
};
/** the motion begins at the end of a winter: the summer is a second away */
const BEGIN = 2 * PERIOD - 1.2;
/**
 * The still composition's moment, per version: well into a summer, the ground full of its heat (`d` ·
 * `e` · `f` · `h`); `g` early in a winter, the heat on its way back up into the houses.
 */
const STILL: Record<Soft, number> = { d: 2 * PERIOD + 4.2, e: 2 * PERIOD + 4.6, f: 2 * PERIOD + 4.4, g: 2 * PERIOD + 7.6, h: 2 * PERIOD + 5.4 };

type RGB = readonly [number, number, number];
/** the scene's two colours, quieter than the first versions' (hsl 24° 88 % · 198° 70 %) */
const WARM: RGB = [222, 146, 96];
const COOL: RGB = [112, 152, 190];
/** stronger ends for blends that only move the photograph's own colours (soft light, colour) */
const WARM_BLEND: RGB = [255, 150, 70];
const COOL_BLEND: RGB = [70, 140, 220];
const PAPER: RGB = [250, 248, 242];
const INK: RGB = [34, 36, 40];
const FROST: RGB = [236, 242, 248];
/** `h`: a grain of heat, light and warm against the soil */
const EMBER: RGB = [255, 196, 146];
/** `g`: a lit window */
const GLOW: RGB = [255, 190, 120];
const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
	const k = clamp((x - a) / (b - a));
	return k * k * (3 - 2 * k);
};

// ——— the photograph, kept once per file for every painter that grades it ———
type Photo = { img: HTMLImageElement; ready: boolean; failed: boolean; waiters: Set<() => void> };
const photos = new Map<string, Photo>();
const photoOf = (file: string, then: () => void): Photo | undefined => {
	if (typeof Image === 'undefined') return undefined;
	let p = photos.get(file);
	if (!p) {
		const img = new Image();
		img.decoding = 'async';
		const q: Photo = { img, ready: false, failed: false, waiters: new Set() };
		img.onload = () => {
			q.ready = true;
			for (const w of q.waiters) w();
			q.waiters.clear();
		};
		img.onerror = () => {
			q.failed = true;
			q.waiters.clear();
		};
		img.src = media(file);
		photos.set(file, q);
		p = q;
	}
	if (!p.ready && !p.failed) p.waiters.add(then);
	return p;
};
/** the painter that last drew on a canvas: a photograph that arrives late redraws only for it */
const owner = new WeakMap<HTMLCanvasElement, symbol>();

const canvas = (w = 1, h = 1) => {
	if (typeof document === 'undefined') return null;
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	return c;
};

// ——— contours of a grid (marching squares), chained into lines ———
/** the lines where a grid `T` (nx × ny) crosses `level`, as flat [x0, y0, x1, y1, …] in grid units */
const contour = (T: Float32Array, nx: number, ny: number, level: number, seen: Int32Array, pts: Float32Array): number[][] => {
	// every cell edge the level crosses gets a point; edges: 2 per node (right, down)
	const id = (i: number, j: number, down: 0 | 1) => (j * nx + i) * 2 + down;
	const at = (k: number) => [pts[k * 2], pts[k * 2 + 1]];
	const links = new Map<number, number[]>();
	const link = (a: number, b: number) => {
		(links.get(a) ?? links.set(a, []).get(a)!).push(b);
		(links.get(b) ?? links.set(b, []).get(b)!).push(a);
	};
	const cross = (i: number, j: number, down: 0 | 1) => {
		const k = id(i, j, down);
		const a = T[j * nx + i];
		const b = down ? T[(j + 1) * nx + i] : T[j * nx + i + 1];
		const f = clamp((level - a) / (b - a || 1e-6));
		pts[k * 2] = down ? i : i + f;
		pts[k * 2 + 1] = down ? j + f : j;
		return k;
	};
	for (let j = 0; j < ny - 1; j++)
		for (let i = 0; i < nx - 1; i++) {
			const a = T[j * nx + i] > level ? 1 : 0;
			const b = T[j * nx + i + 1] > level ? 1 : 0;
			const c = T[(j + 1) * nx + i + 1] > level ? 1 : 0;
			const d = T[(j + 1) * nx + i] > level ? 1 : 0;
			const n = a | (b << 1) | (c << 2) | (d << 3);
			if (n === 0 || n === 15) continue;
			const top = () => cross(i, j, 0);
			const right = () => cross(i + 1, j, 1);
			const bottom = () => cross(i, j + 1, 0);
			const left = () => cross(i, j, 1);
			switch (n) {
				case 1:
				case 14:
					link(left(), top());
					break;
				case 2:
				case 13:
					link(top(), right());
					break;
				case 3:
				case 12:
					link(left(), right());
					break;
				case 4:
				case 11:
					link(right(), bottom());
					break;
				case 6:
				case 9:
					link(top(), bottom());
					break;
				case 7:
				case 8:
					link(left(), bottom());
					break;
				case 5:
				case 10: {
					const mid = (T[j * nx + i] + T[j * nx + i + 1] + T[(j + 1) * nx + i + 1] + T[(j + 1) * nx + i]) / 4 > level;
					if ((n === 5) === mid) {
						link(left(), bottom());
						link(top(), right());
					} else {
						link(left(), top());
						link(right(), bottom());
					}
					break;
				}
			}
		}
	// walk the links into lines, starting from the open ends first
	seen.fill(0);
	const lines: number[][] = [];
	const walk = (start: number) => {
		const line: number[] = [];
		let prev = -1;
		let cur = start;
		for (;;) {
			seen[cur] = 1;
			const p = at(cur);
			line.push(p[0], p[1]);
			const next = (links.get(cur) ?? []).find((k) => k !== prev && !seen[k]);
			if (next === undefined) {
				// a closed loop comes back to its start
				if ((links.get(cur) ?? []).includes(start) && line.length > 4) line.push(line[0], line[1]);
				break;
			}
			prev = cur;
			cur = next;
		}
		if (line.length >= 6) lines.push(line);
	};
	for (const [k, ns] of links) if (ns.length === 1 && !seen[k]) walk(k);
	for (const k of links.keys()) if (!seen[k]) walk(k);
	return lines;
};

export const makeSoft = (setup: PainterSetup, P: Place, kind: Soft): Painter => {
	const { front, back, frame } = setup;
	const dpr = setup.dpr.front;
	const me = Symbol(kind);
	owner.set(front.canvas, me);
	const part = PARTS[frame];
	let view: View | undefined;
	let clock = BEGIN;
	let calm = false;

	// geometry, CSS px
	let W = 0;
	let H = 0;
	let xs: number[][] = [];
	let all: number[] = [];
	let risers: number[] = [];
	let ends: [number, number] = [0, 0];
	let y = { roofs: 0, lawn: [0, 0] as [number, number], top: 0, pipe: 0, bottom: 0, foot: 0 };
	let fronts: [number, number, number, number][] = [];
	let gap = 40;

	// the field on the section, a grid from the cut's top to the box's foot
	const NX = kind === 'f' ? 150 : 120;
	const NY = kind === 'f' ? 52 : 40;
	let T = new Float32Array(NX * NY);
	let U = new Float32Array(NX * NY);
	/** `d` · `g`: how much each cell feels its boreholes (`g`: one row per house); `e` · `f`: the borehole cells */
	let w = new Float32Array(NX * NY);
	let wHouse: Float32Array[] = [];
	/** `g`: how much heat each house's ground holds (+ warm, − cool), following the season late */
	let held: number[] = [];
	/** `g`: how warm each house is inside (0–1), and how cool (0–1) */
	let warmIn: number[] = [];
	let coolIn: number[] = [];

	const grid = canvas(NX, NY);
	const gctx = grid?.getContext('2d');
	const gdata = gctx?.createImageData(NX, NY);
	const mask = canvas(NX, NY);
	const mctx = mask?.getContext('2d');
	const mdata = mctx?.createImageData(NX, NY);
	/** a scratch canvas the size of the front one, where the photograph is graded before it is laid down */
	const work = canvas();
	const wctx = work?.getContext('2d');
	/** `f`: where the frame's sides and the field's foot cut the section, the lines fade out (alpha mask) */
	const edges = canvas();

	let photo: Photo | undefined;
	const redraw = () => {
		if (owner.get(front.canvas) !== me || !view) return;
		draw(clock);
	};

	const rowY = (j: number) => y.top + (j / (NY - 1)) * (y.foot - y.top);
	const colX = (i: number) => (i / (NX - 1)) * W;

	// ——— the photograph's geometry in the box (as the <img> lays it with object-fit: cover) ———
	const fitPhoto = () => {
		const v = view!;
		const nw = photo!.img.naturalWidth;
		const nh = photo!.img.naturalHeight;
		const s = Math.max(v.W / nw, v.H / nh);
		const dw = nw * s;
		const dh = nh * s;
		const fx = Math.abs(v.W - v.dw) > 0.5 ? v.ox / (v.W - v.dw) : 0.5;
		const fy = Math.abs(v.H - v.dh) > 0.5 ? v.oy / (v.H - v.dh) : 0.5;
		return { s, ox: (v.W - dw) * fx, oy: (v.H - dh) * fy, nw, nh };
	};
	/** the photograph's part under the box's rectangle (CSS px), drawn on `c` where it lies */
	const blit = (c: CanvasRenderingContext2D, x0: number, y0: number, w0: number, h0: number) => {
		if (!photo?.ready || !view) return false;
		const f = fitPhoto();
		let sx = (x0 - f.ox) / f.s;
		let sy = (y0 - f.oy) / f.s;
		let sw = w0 / f.s;
		let sh = h0 / f.s;
		if (sx < 0) {
			x0 -= sx * f.s;
			sw += sx;
			sx = 0;
		}
		if (sy < 0) {
			y0 -= sy * f.s;
			sh += sy;
			sy = 0;
		}
		sw = Math.min(sw, f.nw - sx);
		sh = Math.min(sh, f.nh - sy);
		if (sw <= 0 || sh <= 0) return false;
		c.drawImage(photo.img, sx, sy, sw, sh, x0, y0, sw * f.s, sh * f.s);
		return true;
	};
	/** the band of the scratch canvas in use (CSS px): blends and masks are kept to it */
	let band: [number, number] = [0, 0];
	let clipped = false;
	const clearWork = (y0 = 0, y1 = H) => {
		if (!wctx || !work) return;
		if (clipped) wctx.restore();
		clipped = false;
		wctx.setTransform(1, 0, 0, 1, 0, 0);
		wctx.globalCompositeOperation = 'source-over';
		wctx.globalAlpha = 1;
		wctx.clearRect(0, 0, work.width, work.height);
		wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		band = [Math.max(0, Math.floor(y0)), Math.min(H, Math.ceil(y1))];
		wctx.save();
		wctx.beginPath();
		wctx.rect(0, band[0], W, band[1] - band[0]);
		wctx.clip();
		clipped = true;
	};
	const layWork = () => {
		if (!work) return;
		const a = Math.floor(band[0] * dpr);
		const b = Math.min(work.height, Math.ceil(band[1] * dpr));
		if (b <= a) return;
		front.save();
		front.setTransform(1, 0, 0, 1, 0, 0);
		front.globalCompositeOperation = 'source-over';
		front.globalAlpha = 1;
		front.drawImage(work, 0, a, work.width, b - a, 0, a, work.width, b - a);
		front.restore();
	};

	// ——— the fields ———
	/** the ground round one house's row of boreholes: a rounded body (a superellipse, |x|³ + |y|³), so its
	 *  sides are neither a bar's straight edges nor a target's rings */
	const weighRow = (row: number[], reach: number, most: number) => {
		const out = new Float32Array(NX * NY);
		const cx = (row[0] + row[row.length - 1]) / 2;
		const sx = (row[row.length - 1] - row[0]) / 2 + gap * reach;
		const depth = y.bottom - y.pipe;
		const cy = y.pipe + depth * 0.52;
		const sy = depth * 0.62;
		for (let j = 0; j < NY; j++) {
			const dy = Math.abs((rowY(j) - cy) / sy);
			for (let i = 0; i < NX; i++) {
				const dx = Math.abs((colX(i) - cx) / sx);
				out[j * NX + i] = most * Math.exp(-(dx * dx * dx + dy * dy * dy));
			}
		}
		return out;
	};
	/** `d` · `h`: the ground round every house's boreholes */
	const weighColumns = () => {
		const out = new Float32Array(NX * NY);
		for (const row of xs) {
			const one = weighRow(row, 0.62, 0.64);
			for (let k = 0; k < out.length; k++) out[k] = Math.max(out[k], one[k]);
		}
		return out;
	};
	/** `g`: the same, one field per house */
	const weighPools = () => xs.map((row) => weighRow(row, 0.5, 0.8));
	/** `e` · `f`: the cells the boreholes pass through */
	const weighBores = () => {
		const out = new Float32Array(NX * NY);
		for (const x of all) {
			const i = Math.round((x / W) * (NX - 1));
			if (i < 0 || i >= NX) continue;
			for (let j = 0; j < NY; j++) {
				const yy = rowY(j);
				if (yy >= y.pipe && yy <= y.bottom) out[j * NX + i] = 1;
			}
		}
		return out;
	};

	/** `d`: the ground follows the season with its slowness (τ, s) */
	const TAU = 1.8;
	const follow = (t: number, dt: number) => {
		const s = season(t);
		const k = 1 - Math.exp(-dt / TAU);
		for (let i = 0; i < T.length; i++) T[i] += (s * w[i] - T[i]) * k;
	};
	/** `e` · `f`: one step of the heat equation, the boreholes held at the season's temperature */
	const conduct = (t: number, dt: number, spread: number, leak: number) => {
		const dx = W / (NX - 1);
		const dy = Math.max(1, (y.foot - y.top) / (NY - 1));
		const D = spread * gap * gap;
		const n = Math.max(1, Math.ceil((D * dt * (2 / (dx * dx) + 2 / (dy * dy))) / 0.8));
		const h = dt / n;
		const ax = (D * h) / (dx * dx);
		const ay = (D * h) / (dy * dy);
		const s = season(t);
		const hold = Math.min(1, dt * 5);
		for (let k = 0; k < w.length; k++) if (w[k]) T[k] += (s - T[k]) * hold;
		for (let m = 0; m < n; m++) {
			for (let j = 0; j < NY; j++) {
				const up = j > 0 ? -NX : 0;
				const down = j < NY - 1 ? NX : 0;
				for (let i = 0; i < NX; i++) {
					const k = j * NX + i;
					const c = T[k];
					const l = i > 0 ? T[k - 1] : c;
					const r = i < NX - 1 ? T[k + 1] : c;
					U[k] = c + ax * (l + r - 2 * c) + ay * (T[k + up] + T[k + down] - 2 * c) - c * leak * h;
				}
			}
			const swap = T;
			T = U;
			U = swap;
		}
	};
	/** `g`: each house's ground and rooms over the year */
	const breathe = (t: number, dt: number) => {
		const s = season(t);
		const k = 1 - Math.exp(-dt / 2.2);
		const kIn = 1 - Math.exp(-dt / 1.1);
		held = held.map((h) => h + (s - h) * k);
		// the rooms are warm while the heat comes up (winter), cool while it is taken down (summer)
		warmIn = warmIn.map((h) => h + (Math.max(0, -s) - h) * kIn);
		coolIn = coolIn.map((h) => h + (Math.max(0, s) - h) * kIn);
	};

	// ——— `h`: the heat as grains that wander ———
	type Grain = { x: number; y: number; vx: number; vy: number; a: number; going: number };
	let grains: Grain[] = [];
	const MAX_GRAINS = 6000;
	// the scene's own random numbers, started again from a fixed seed wherever the ground is laid out afresh,
	// so the still is the same whenever reduced motion is switched on
	let seedState = 1;
	const rand = () => {
		seedState = (seedState + 0x6d2b79f5) | 0;
		let q = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
		q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q;
		return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
	};
	const gauss = () => {
		let u = 0;
		let v = 0;
		while (u === 0) u = rand();
		while (v === 0) v = rand();
		return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
	};
	const nearestBore = (x: number) => {
		let best = all[0] ?? 0;
		for (const b of all) if (Math.abs(b - x) < Math.abs(best - x)) best = b;
		return best;
	};
	const wander = (t: number, dt: number) => {
		const s = season(t);
		const depth = y.bottom - y.pipe;
		// summer: grains leave every borehole along its length, as many as the season is strong
		if (s > 0.05) {
			const rate = s * all.length * 70 * (depth / 160);
			let n = rate * dt;
			while (n > 0 && grains.length < MAX_GRAINS) {
				if (n < 1 && rand() > n) break;
				n -= 1;
				const b = all[Math.floor(rand() * all.length)];
				grains.push({ x: b + (rand() - 0.5) * gap * 0.12, y: y.pipe + 4 + rand() * (depth - 4), vx: 0, vy: 0, a: 0, going: 0 });
			}
		}
		// a smooth random walk (the velocity relaxes over ~1.2 s), so the cloud spreads as heat conducts:
		// about a borehole's spacing in a summer
		const relax = Math.exp(-dt / 1.2);
		const kick = Math.sqrt(1 - relax * relax) * gap * 0.17;
		const pull = Math.max(0, -s);
		const drift = gap * 0.22 * pull;
		for (const g of grains) {
			g.vx = g.vx * relax + kick * gauss();
			g.vy = g.vy * relax + kick * 0.8 * gauss();
			g.x += g.vx * dt;
			g.y += g.vy * dt;
			// winter: the boreholes are colder than the ground round them, the heat flows back towards them
			if (drift > 0) {
				const dx = nearestBore(g.x) - g.x;
				g.x += Math.sign(dx) * Math.min(Math.abs(dx), drift * dt * Math.min(1, Math.abs(dx) / (gap * 0.2) + 0.4));
				const dy = g.y < y.pipe + 4 ? y.pipe + 4 - g.y : g.y > y.bottom ? y.bottom - g.y : 0;
				g.y += Math.sign(dy) * Math.min(Math.abs(dy), drift * 0.6 * dt);
			}
			// the ground's edges: the cut's top, the box's foot and sides turn grains back
			if (g.y < y.top + 6) {
				g.y = y.top + 6;
				g.vy = Math.abs(g.vy);
			}
			if (g.y > y.foot - 3) {
				g.y = y.foot - 3;
				g.vy = -Math.abs(g.vy);
			}
			if (g.x < 2 || g.x > W - 2) {
				g.x = clamp(g.x, 2, W - 2);
				g.vx = -g.vx;
			}
			// taken in where a borehole is colder than the grain (winter, beside the borehole's length)
			if (pull > 0.15 && !g.going && g.y >= y.pipe - 2 && g.y <= y.bottom + 2 && Math.abs(nearestBore(g.x) - g.x) < 2.5) g.going = 1;
			// a grain comes up slowly as it leaves its borehole (a new one beside the borehole is faint, so the
			// boreholes do not read as dotted lines), and goes quickly when it is taken in
			if (g.going) g.a -= dt / 0.4;
			else g.a = Math.min(1, g.a + dt / 1.6);
			// the far ground takes a little of the heat away as well
			if (rand() < dt * 0.012) g.going = 1;
		}
		grains = grains.filter((g) => !g.going || g.a > 0);
	};

	const advance = (t: number, dt: number) => {
		if (kind === 'd') follow(t, dt);
		else if (kind === 'e') conduct(t, dt, 0.13, 0.03);
		else if (kind === 'f') conduct(t, dt, 0.2, 0.035);
		else if (kind === 'g') breathe(t, dt);
		else wander(t, dt);
	};
	/** the ground as it stands at t, from a year (or two, for the rings of `f`) before */
	const settle = (t: number) => {
		T.fill(0);
		held = xs.map(() => 0);
		warmIn = xs.map(() => 0);
		coolIn = xs.map(() => 0);
		grains = [];
		seedState = 20261218;
		// (`h` needs only the last summer: a winter takes in every grain)
		const from = t - (kind === 'f' ? 2 : kind === 'h' ? 0.75 : 1) * PERIOD;
		const step = 1 / 30;
		for (let u = from; u < t; u += step) advance(u, step);
	};

	const layout = (v: View) => {
		W = v.W;
		H = v.H;
		xs = P.houses.map((h) => h.map((u) => px(v, [u, 0])[0]));
		all = xs.flat();
		y = {
			roofs: px(v, [0, part.roofs])[1],
			lawn: [px(v, [0, part.lawn[0]])[1], px(v, [0, part.lawn[1]])[1]],
			top: px(v, [0, P.top])[1],
			pipe: px(v, [0, P.pipe])[1],
			bottom: px(v, [0, P.bottom])[1],
			foot: v.H
		};
		fronts = part.fronts.map(([a, b, c, d]) => {
			const [x0, y0] = px(v, [a, b]);
			const [x1, y1] = px(v, [c, d]);
			return [x0, y0, x1, y1];
		});
		gap = Math.max(12, xs[0][1] - xs[0][0]);
		ends = [xs[0][0], xs[xs.length - 1][xs[0].length - 1]];
		risers = P.risers.map((u) => px(v, [u, 0])[0]);
		if (kind === 'd' || kind === 'h') w = weighColumns();
		else if (kind === 'e' || kind === 'f') w = weighBores();
		else if (kind === 'g') wHouse = weighPools();
		if (work && wctx) {
			work.width = front.canvas.width;
			work.height = front.canvas.height;
		}
		if (kind === 'e') sow();
		if (kind === 'f') cutEdges();
		// the photograph the grades are made from: the file the box would load, near its drawn size
		const file = frame === 'V' ? 'renew-v-fg-1080.webp' : v.dw * dpr > 1500 ? 'renew-fg-2336.webp' : 'renew-fg-1200.webp';
		photo = photoOf(file, redraw);
		lit = null;
		settle(clock);
	};

	// ——— `e`: the stipple ———
	type Seed = { x: number; y: number; r: number; th: number; i: number; j: number; fx: number; fy: number };
	let soil: Seed[] = [];
	let lawn: Seed[] = [];
	const sow = () => {
		const at = (x: number, yy: number, r: number): Seed => {
			const gi = clamp((x / W) * (NX - 1), 0, NX - 1.001);
			const gj = clamp(((yy - y.top) / (y.foot - y.top)) * (NY - 1), 0, NY - 1.001);
			return { x, y: yy, r, th: rand(), i: Math.floor(gi), j: Math.floor(gj), fx: gi - Math.floor(gi), fy: gj - Math.floor(gj) };
		};
		seedState = 1218;
		const sp = clamp(W / 240, 3.2, 4.6);
		soil = [];
		for (let yy = y.top + sp * 0.8; yy < y.foot; yy += sp * 0.88)
			for (let x = sp * 0.5; x < W; x += sp) {
				const jx = x + (rand() - 0.5) * sp * 0.9;
				const jy = yy + (rand() - 0.5) * sp * 0.8;
				soil.push(at(jx, jy, sp * (0.22 + rand() * 0.18)));
			}
		const lp = clamp(W / 420, 1.8, 2.6);
		lawn = [];
		for (let yy = y.lawn[0]; yy < y.top - 1; yy += lp * 0.85)
			for (let x = lp * 0.5; x < W; x += lp) {
				const jx = x + (rand() - 0.5) * lp;
				const jy = yy + (rand() - 0.5) * lp * 0.8;
				if (jy > y.top - 1.5) continue;
				lawn.push({ ...at(jx, jy, lp * (0.16 + rand() * 0.12)), fy: (jy - y.lawn[0]) / Math.max(1, y.top - y.lawn[0]) });
			}
	};
	const sample = (g: Seed) => {
		const k = g.j * NX + g.i;
		const a = T[k] + (T[k + 1] - T[k]) * g.fx;
		const b = T[k + NX] + (T[k + NX + 1] - T[k + NX]) * g.fx;
		return a + (b - a) * g.fy;
	};

	// ——— drawing ———
	const crisp = (x: number) => Math.round(x * dpr) / dpr + (dpr % 2 === 1 ? 0.5 / dpr : 0);
	/** the boreholes, the shared pipe and the risers, as hairlines */
	const hairlines = (c: CanvasRenderingContext2D, col: RGB, a: number, lw = 1) => {
		c.save();
		c.lineCap = 'round';
		c.strokeStyle = rgba(col, a);
		c.lineWidth = lw;
		c.beginPath();
		// only the boreholes inside the frame: where the frame cuts a house off, its boreholes go with it
		// rather than running out past the edge (the ground's grade still feels them)
		const inside = (x: number) => x >= 4 && x <= W - 4;
		const shown = all.filter(inside);
		for (const x0 of shown) {
			const x = crisp(x0);
			c.moveTo(x, y.pipe);
			c.lineTo(x, y.bottom);
		}
		if (shown.length > 1) {
			const yp = crisp(y.pipe);
			c.moveTo(Math.max(ends[0], shown[0]), yp);
			c.lineTo(Math.min(ends[1], shown[shown.length - 1]), yp);
		}
		for (const x0 of risers) {
			if (!inside(x0) || !shown.length || x0 < shown[0] || x0 > shown[shown.length - 1]) continue;
			const x = crisp(x0);
			c.moveTo(x, Math.max(1, y.top + 3));
			c.lineTo(x, y.pipe);
		}
		c.stroke();
		c.restore();
	};

	/** the grid's field as a blend image (grey where there is none) and as a mask of where it shows */
	const gridImages = (gain: number, reach: number, warm: RGB, cool: RGB) => {
		if (!gdata || !mdata || !gctx || !mctx) return false;
		const g = gdata.data;
		const m = mdata.data;
		for (let k = 0; k < T.length; k++) {
			const c = clamp(T[k], -1, 1);
			const end = c < 0 ? cool : warm;
			const a = Math.min(1, Math.abs(c) * gain);
			g[k * 4] = 128 + (end[0] - 128) * a;
			g[k * 4 + 1] = 128 + (end[1] - 128) * a;
			g[k * 4 + 2] = 128 + (end[2] - 128) * a;
			g[k * 4 + 3] = 255;
			// the mask fades in under the cut's top edge
			const j = Math.floor(k / NX);
			m[k * 4 + 3] = Math.round(255 * smooth(0, reach, Math.abs(c)) * Math.min(1, j / 2.5));
		}
		gctx.putImageData(gdata, 0, 0);
		mctx.putImageData(mdata, 0, 0);
		return true;
	};
	/** lays a grid image over the section */
	const layGrid = (c: CanvasRenderingContext2D, img: HTMLCanvasElement) => {
		c.imageSmoothingEnabled = true;
		c.imageSmoothingQuality = 'high';
		c.drawImage(img, 0, y.top, W, y.foot - y.top);
	};

	/** the houses and the lawn in the season's light, and the sky with them (`d`, `h`) */
	const seasonLight = (s: number, most: number) => {
		const a = Math.abs(s) * most;
		// the sky, behind the houses: a faint warm haze in summer, a cold pale one in winter
		back.save();
		back.setTransform(1, 0, 0, 1, 0, 0);
		back.clearRect(0, 0, back.canvas.width, back.canvas.height);
		back.restore();
		if (a < 0.005) return;
		back.fillStyle = s > 0 ? rgba([255, 222, 184], a * 0.32) : rgba([214, 226, 242], a * 0.42);
		back.fillRect(0, 0, W, y.top);
		if (!wctx || !photo?.ready) return;
		const top = Math.max(0, y.roofs - 8);
		const h = y.top + 1 - top;
		clearWork(top, top + h);
		if (!blit(wctx, 0, top, W, h)) return;
		wctx.globalCompositeOperation = 'multiply';
		wctx.globalAlpha = a;
		wctx.fillStyle = s > 0 ? 'rgb(255,228,196)' : 'rgb(206,222,244)';
		wctx.fillRect(0, top, W, h);
		wctx.globalAlpha = 1;
		wctx.globalCompositeOperation = 'destination-in';
		blit(wctx, 0, top, W, h);
		layWork();
	};

	/** frost on the lawn (`e` · `f`): the lawn's own photograph turned paler and greyer, most at its front
	 *  edge, so the blades stay blades (a white sheet over it read as a pane) */
	const frostVeil = (amount: number, mid = 0.55) => {
		if (amount < 0.01 || !wctx || !photo?.ready) return;
		const y0 = y.lawn[0];
		const h = y.top + 1 - y0;
		clearWork(y0, y0 + h);
		if (!blit(wctx, 0, y0, W, h)) return;
		const ramp = (col: string, a: number) => {
			const g = wctx.createLinearGradient(0, y0, 0, y0 + h);
			g.addColorStop(0, `rgba(${col},0)`);
			g.addColorStop(0.5, `rgba(${col},${mid * a})`);
			g.addColorStop(1, `rgba(${col},${a})`);
			return g;
		};
		wctx.globalCompositeOperation = 'saturation';
		wctx.fillStyle = ramp('150,150,150', 0.7 * amount);
		wctx.fillRect(0, y0, W, h);
		wctx.globalCompositeOperation = 'screen';
		wctx.fillStyle = ramp(FROST.join(','), 0.5 * amount);
		wctx.fillRect(0, y0, W, h);
		wctx.globalCompositeOperation = 'destination-in';
		blit(wctx, 0, y0, W, h);
		layWork();
	};

	const drawD = (t: number) => {
		const s = season(t);
		seasonLight(s, 0.5);
		if (wctx && photo?.ready && gridImages(1, 0.6, WARM_BLEND, COOL_BLEND)) {
			clearWork(y.top, y.foot);
			if (blit(wctx, 0, y.top, W, y.foot - y.top)) {
				wctx.globalCompositeOperation = 'soft-light';
				layGrid(wctx, grid!);
				wctx.globalCompositeOperation = 'destination-in';
				layGrid(wctx, mask!);
				layWork();
			}
		}
		hairlines(front, PAPER, 0.42);
	};

	const drawE = (t: number) => {
		const s = season(t);
		back.save();
		back.setTransform(1, 0, 0, 1, 0, 0);
		back.clearRect(0, 0, back.canvas.width, back.canvas.height);
		back.restore();
		const LEVELS = 6;
		const warmP: Path2D[] = Array.from({ length: LEVELS }, () => new Path2D());
		const coolP: Path2D[] = Array.from({ length: LEVELS }, () => new Path2D());
		const any = new Path2D();
		let n = 0;
		for (const g of soil) {
			const v = sample(g);
			// each grain turns when the heat at it passes its own threshold, so the edge is a stipple
			const a = smooth(0.06 + g.th * 0.3, 0.28 + g.th * 0.42, Math.abs(v));
			if (a < 0.04) continue;
			const L = Math.min(LEVELS - 1, Math.floor(a * LEVELS));
			const p = (v > 0 ? warmP : coolP)[L];
			p.moveTo(g.x + g.r, g.y);
			p.arc(g.x, g.y, g.r, 0, Math.PI * 2);
			any.moveTo(g.x + g.r, g.y);
			any.arc(g.x, g.y, g.r, 0, Math.PI * 2);
			n++;
		}
		if (wctx && photo?.ready && n) {
			clearWork(y.top, y.foot);
			if (blit(wctx, 0, y.top, W, y.foot - y.top)) {
				// the grain's own photograph, its colour moved to the season's (its light kept)
				wctx.globalCompositeOperation = 'color';
				for (let L = 0; L < LEVELS; L++) {
					wctx.globalAlpha = 0.16 + (0.52 * (L + 1)) / LEVELS;
					wctx.fillStyle = rgba(WARM, 1);
					wctx.fill(warmP[L]);
					wctx.fillStyle = rgba(COOL, 1);
					wctx.fill(coolP[L]);
				}
				// a little lighter as well, so a turned grain is a grain of light rather than of paint
				wctx.globalCompositeOperation = 'soft-light';
				for (let L = 0; L < LEVELS; L++) {
					wctx.globalAlpha = (0.35 * (L + 1)) / LEVELS;
					wctx.fillStyle = 'rgb(236,226,214)';
					wctx.fill(warmP[L]);
					wctx.fill(coolP[L]);
				}
				wctx.globalAlpha = 1;
				wctx.globalCompositeOperation = 'destination-in';
				wctx.fillStyle = '#000';
				wctx.fill(any);
				layWork();
			}
		}
		// the lawn: frost settles grain by grain as the winter deepens, and melts as it ends
		// a little after the season, as the soil under it turns a little after it
		const frost = smooth(0.15, 0.9, -season(t - 1.4));
		if (frost > 0) {
			frostVeil(frost * 0.6);
			const p = new Path2D();
			for (const g of lawn) {
				// more towards the lawn's front edge
				if (g.th > frost * (0.55 + 0.45 * g.fy)) continue;
				p.moveTo(g.x + g.r, g.y);
				p.arc(g.x, g.y, g.r, 0, Math.PI * 2);
			}
			front.fillStyle = rgba(FROST, 0.3);
			front.fill(p);
		}
		hairlines(front, PAPER, 0.42);
	};

	let seen: Int32Array | undefined;
	let pts: Float32Array | undefined;
	let S = new Float32Array(NX * NY);
	let S2 = new Float32Array(NX * NY);
	/** the field seen from a little way off: a box blur, twice, across a borehole's spacing (each borehole's own
	 *  column would otherwise put a wave in every line) */
	const soften = () => {
		if (S.length !== T.length) {
			S = new Float32Array(T.length);
			S2 = new Float32Array(T.length);
		}
		const rx = Math.max(1, Math.round(((gap / W) * (NX - 1)) / 2));
		const ry = 2;
		const pass = (from: Float32Array, to: Float32Array, r: number, along: 'x' | 'y') => {
			for (let j = 0; j < NY; j++)
				for (let i = 0; i < NX; i++) {
					let sum = 0;
					let n = 0;
					for (let d = -r; d <= r; d++) {
						const ii = along === 'x' ? i + d : i;
						const jj = along === 'y' ? j + d : j;
						if (ii < 0 || ii >= NX || jj < 0 || jj >= NY) continue;
						sum += from[jj * NX + ii];
						n++;
					}
					to[j * NX + i] = sum / n;
				}
		};
		pass(T, S2, rx, 'x');
		pass(S2, S, ry, 'y');
		pass(S, S2, rx, 'x');
		pass(S2, S, ry, 'y');
		return S;
	};
	/** two isotherms a sign: more rings read as a target */
	const LEVELS_F = [0.1, 0.28];
	const cutEdges = () => {
		const g = edges?.getContext('2d');
		if (!edges || !g) return;
		edges.width = front.canvas.width;
		edges.height = front.canvas.height;
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		const side = clamp(W * 0.05, 14, 44) / W;
		const across = g.createLinearGradient(0, 0, W, 0);
		across.addColorStop(0, 'rgba(0,0,0,0)');
		across.addColorStop(side, 'rgba(0,0,0,1)');
		across.addColorStop(1 - side, 'rgba(0,0,0,1)');
		across.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = across;
		g.fillRect(0, 0, W, H);
		// down the section: in over the first few px under the cut's top edge (where a ring meets the lawn it
		// does not stop short), out over the last stretch above the field's foot or the frame's
		const foot = Math.min(H, y.foot);
		const span = Math.max(1, foot - y.top);
		const fall = clamp(span * 0.16, 12, 48);
		const down = g.createLinearGradient(0, y.top, 0, foot);
		down.addColorStop(0, 'rgba(0,0,0,0)');
		down.addColorStop(Math.min(0.3, 10 / span), 'rgba(0,0,0,1)');
		down.addColorStop(Math.max(0.5, 1 - fall / span), 'rgba(0,0,0,1)');
		down.addColorStop(1, 'rgba(0,0,0,0)');
		g.globalCompositeOperation = 'destination-in';
		g.fillStyle = down;
		g.fillRect(0, 0, W, H);
	};

	const drawF = (t: number) => {
		const s = season(t);
		back.save();
		back.setTransform(1, 0, 0, 1, 0, 0);
		back.clearRect(0, 0, back.canvas.width, back.canvas.height);
		back.restore();
		const F = soften();
		// a breath of colour under the lines, hardly there
		if (gdata && mdata && gctx && mctx && grid) {
			const g = gdata.data;
			for (let k = 0; k < F.length; k++) {
				const c = clamp(F[k], -1, 1);
				const end = c < 0 ? COOL : WARM;
				g[k * 4] = end[0];
				g[k * 4 + 1] = end[1];
				g[k * 4 + 2] = end[2];
				const j = Math.floor(k / NX);
				g[k * 4 + 3] = Math.round(255 * Math.min(0.2, Math.abs(c) * 0.3) * Math.min(1, j / 2.5));
			}
			gctx.putImageData(gdata, 0, 0);
			layGrid(front, grid);
		}
		seen ??= new Int32Array(NX * NY * 2);
		pts ??= new Float32Array(NX * NY * 4);
		const sx = W / (NX - 1);
		const sy = (y.foot - y.top) / (NY - 1);
		// the lines go to the scratch canvas first, to fade out where the section is cut
		const c = wctx ?? front;
		if (wctx) clearWork(y.top - 2, y.foot + 2);
		c.save();
		c.lineJoin = 'round';
		c.lineCap = 'round';
		c.lineWidth = 1.3;
		for (const sign of [1, -1]) {
			LEVELS_F.forEach((lv, n) => {
				const lines = contour(F, NX, NY, sign * lv, seen!, pts!);
				c.strokeStyle = rgba(sign > 0 ? WARM : COOL, 0.55 + n * 0.18);
				c.beginPath();
				for (const L of lines) {
					// a smooth line through the crossings (quadratic curves through their midpoints)
					const X = (k: number) => L[k] * sx;
					const Y = (k: number) => y.top + L[k + 1] * sy;
					c.moveTo(X(0), Y(0));
					for (let k = 2; k < L.length - 2; k += 2) c.quadraticCurveTo(X(k), Y(k), (X(k) + X(k + 2)) / 2, (Y(k) + Y(k + 2)) / 2);
					c.lineTo(X(L.length - 2), Y(L.length - 2));
				}
				c.stroke();
			});
		}
		c.restore();
		if (wctx && edges) {
			wctx.save();
			wctx.setTransform(1, 0, 0, 1, 0, 0);
			wctx.globalCompositeOperation = 'destination-in';
			wctx.drawImage(edges, 0, 0);
			wctx.restore();
			layWork();
		}
		frostVeil(0.55 * smooth(0.2, 0.95, -s), 0.22);
		hairlines(front, INK, 0.38);
	};

	const drawG = (t: number) => {
		const s = season(t);
		const { since, summer } = turnOf(t);
		// the daylight of the season on the houses and the sky (so lit windows in winter read as rooms kept
		// warm, not as evening)
		seasonLight(s, 0.3);
		// the ground under each house, graded from its own photograph: warm as it holds the summer's heat,
		// cool once it has given it back
		for (let k = 0; k < T.length; k++) {
			let v = 0;
			for (let h = 0; h < xs.length; h++) v += held[h] * wHouse[h][k];
			T[k] = v;
		}
		if (wctx && photo?.ready && gridImages(1, 0.6, WARM_BLEND, COOL_BLEND)) {
			clearWork(y.top, y.foot);
			if (blit(wctx, 0, y.top, W, y.foot - y.top)) {
				wctx.globalCompositeOperation = 'soft-light';
				layGrid(wctx, grid!);
				wctx.globalCompositeOperation = 'destination-in';
				layGrid(wctx, mask!);
				layWork();
			}
		}
		// the breath: a veil of warm light between each house and the ground under it, sinking for a few
		// seconds after summer begins (the heat taken down) and rising after winter begins (brought up)
		const travel = smooth(0, 4.2, since);
		const p = summer ? travel : 1 - travel;
		const strength = Math.sin(Math.PI * clamp(since / 5)) * Math.min(1, Math.abs(s) + 0.3);
		if (strength > 0.01 && wctx) {
			clearWork(Math.min(...fronts.map((f) => (f[1] + f[3]) / 2)), y.bottom + 1);
			xs.forEach((row, h) => {
				const f = fronts[Math.min(h, fronts.length - 1)];
				const cx = (row[0] + row[row.length - 1]) / 2;
				const half = Math.max(gap * 1.1, (row[row.length - 1] - row[0]) * 0.62);
				const y0 = (f[1] + f[3]) / 2;
				const y1 = y.bottom;
				const span = y1 - y0;
				const mid = y0 + span * p;
				const g = wctx.createLinearGradient(0, y0, 0, y1);
				for (let k = 0; k <= 12; k++) {
					const u = y0 + (span * k) / 12;
					const d = (u - mid) / (span * 0.3);
					g.addColorStop(k / 12, rgba(WARM, 0.36 * strength * Math.exp(-d * d)));
				}
				wctx.globalCompositeOperation = 'source-over';
				wctx.fillStyle = g;
				wctx.fillRect(cx - half, y0, half * 2, span);
				// soft sides
				const side = wctx.createLinearGradient(cx - half, 0, cx + half, 0);
				side.addColorStop(0, 'rgba(0,0,0,1)');
				side.addColorStop(0.35, 'rgba(0,0,0,0)');
				side.addColorStop(0.65, 'rgba(0,0,0,0)');
				side.addColorStop(1, 'rgba(0,0,0,1)');
				wctx.globalCompositeOperation = 'destination-out';
				wctx.fillStyle = side;
				wctx.fillRect(cx - half, y0, half * 2, span);
			});
			wctx.globalCompositeOperation = 'source-over';
			layWork();
		}
		// the houses: their windows glow warm while the ground's heat warms them, and turn faintly cool
		// while their heat is taken down into the ground
		lit ??= windows();
		if (lit && wctx)
			lit.forEach((L, h) => {
				const warmA = warmIn[h] ?? 0;
				const coolA = coolIn[h] ?? 0;
				if (warmA > 0.01) {
					// the glass lit from inside: its own photograph screened with warm light (its reflections
					// kept), only where the glass is, and a soft bloom round it
					clearWork(L.y, L.y + L.h);
					if (blit(wctx, L.x, L.y, L.w, L.h)) {
						wctx.globalCompositeOperation = 'screen';
						wctx.globalAlpha = 0.45 * warmA;
						wctx.drawImage(L.warm, L.x, L.y, L.w, L.h);
						// and tinted, so the panes keep their own light and dark
						wctx.globalCompositeOperation = 'soft-light';
						wctx.globalAlpha = 0.6 * warmA;
						wctx.drawImage(L.warm, L.x, L.y, L.w, L.h);
						wctx.globalAlpha = 1;
						wctx.globalCompositeOperation = 'destination-in';
						wctx.drawImage(L.warm, L.x, L.y, L.w, L.h);
						layWork();
					}
					front.save();
					front.imageSmoothingEnabled = true;
					front.imageSmoothingQuality = 'high';
					front.globalAlpha = 0.2 * warmA;
					front.drawImage(L.warmSoft, L.x - L.w * 0.02, L.y - L.h * 0.04, L.w * 1.04, L.h * 1.08);
					front.restore();
				}
				if (coolA > 0.01) {
					front.save();
					front.globalAlpha = 0.16 * coolA;
					front.drawImage(L.cool, L.x, L.y, L.w, L.h);
					front.restore();
				}
			});
		hairlines(front, PAPER, 0.42);
	};

	/** `g`: each house's windows (the dark of its front, from the photograph), coloured warm and cool */
	type Lit = { x: number; y: number; w: number; h: number; warm: HTMLCanvasElement; warmSoft: HTMLCanvasElement; cool: HTMLCanvasElement };
	let lit: Lit[] | null = null;
	const windows = (): Lit[] | null => {
		if (!photo?.ready) return null;
		const out: Lit[] = [];
		for (const [x0, y0, x1, y1] of fronts) {
			const w = Math.max(1, Math.ceil((x1 - x0) * dpr));
			const h = Math.max(1, Math.ceil((y1 - y0) * dpr));
			const src = canvas(w, h);
			const sctx = src?.getContext('2d', { willReadFrequently: true });
			if (!src || !sctx) return null;
			sctx.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
			if (!blit(sctx, x0, y0, x1 - x0, y1 - y0)) return null;
			let d: ImageData;
			try {
				d = sctx.getImageData(0, 0, w, h);
			} catch {
				return null;
			}
			const tone = (col: RGB) => {
				const c = canvas(w, h)!;
				const cx = c.getContext('2d')!;
				const o = cx.createImageData(w, h);
				for (let i = 0; i < w * h; i++) {
					const r = d.data[i * 4];
					const g = d.data[i * 4 + 1];
					const b = d.data[i * 4 + 2];
					const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
					// dark glass and doorways, not the light walls; soft at the front's edges
					const px0 = i % w;
					const py0 = Math.floor(i / w);
					const edge = Math.min(1, px0 / (w * 0.04), (w - px0) / (w * 0.04), py0 / (h * 0.06), (h - py0) / (h * 0.06));
					const a = (d.data[i * 4 + 3] / 255) * smooth(0.36, 0.14, lum) * clamp(edge);
					o.data[i * 4] = col[0];
					o.data[i * 4 + 1] = col[1];
					o.data[i * 4 + 2] = col[2];
					o.data[i * 4 + 3] = Math.round(255 * a);
				}
				cx.putImageData(o, 0, 0);
				return c;
			};
			const warm = tone(GLOW);
			const cool = tone([150, 186, 226]);
			// the bloom: the glass drawn small, then laid large
			const soft = canvas(Math.max(1, Math.round(w / 10)), Math.max(1, Math.round(h / 10)))!;
			const qx = soft.getContext('2d')!;
			qx.imageSmoothingEnabled = true;
			qx.imageSmoothingQuality = 'high';
			qx.drawImage(warm, 0, 0, soft.width, soft.height);
			out.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, warm, warmSoft: soft, cool });
		}
		return out;
	};

	const drawH = (t: number) => {
		const s = season(t);
		seasonLight(s, 0.42);
		// the soil where the grains are is the soil that holds the heat: it warms with their number (their
		// density, seen from a little way off); in winter the ground round the boreholes, colder than the
		// soil beyond it, cools
		const pull = Math.max(0, -s);
		T.fill(0);
		for (const g of grains) {
			const i = Math.round((g.x / W) * (NX - 1));
			const j = Math.round(((g.y - y.top) / (y.foot - y.top)) * (NY - 1));
			if (i >= 0 && i < NX && j >= 0 && j < NY) T[j * NX + i] += clamp(g.a);
		}
		const D = soften();
		for (let k = 0; k < T.length; k++) T[k] = 0.58 * (1 - Math.exp(-D[k] * 0.7)) - 0.85 * smooth(0.05, 0.8, pull) * w[k];
		if (wctx && photo?.ready && gridImages(1, 0.6, WARM_BLEND, COOL_BLEND)) {
			clearWork(y.top, y.foot);
			if (blit(wctx, 0, y.top, W, y.foot - y.top)) {
				wctx.globalCompositeOperation = 'soft-light';
				layGrid(wctx, grid!);
				wctx.globalCompositeOperation = 'destination-in';
				layGrid(wctx, mask!);
				layWork();
			}
		}
		// the grains: each a soft point of light, so that where they crowd the ground glows; in winter a grain
		// fades as it nears its borehole, so the boreholes do not read as dotted lines
		const R = clamp(W / 420, 1.8, 2.6);
		const fadeIn = smooth(0.1, 0.5, pull);
		mote ??= moteOf();
		if (mote) {
			front.save();
			for (const g of grains) {
				let a = clamp(g.a);
				if (fadeIn > 0) a *= 1 - fadeIn * (1 - smooth(gap * 0.03, gap * 0.2, Math.abs(nearestBore(g.x) - g.x)));
				if (a <= 0.02) continue;
				front.globalAlpha = a * 0.74;
				front.drawImage(mote, g.x - R, g.y - R, R * 2, R * 2);
			}
			front.restore();
		}
		hairlines(front, PAPER, 0.42);
	};
	/** `h`: one grain's light, drawn once */
	let mote: HTMLCanvasElement | null = null;
	const moteOf = () => {
		const n = 16;
		const c = canvas(n, n);
		const cx = c?.getContext('2d');
		if (!c || !cx) return null;
		const g = cx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
		g.addColorStop(0, rgba(EMBER, 1));
		g.addColorStop(0.35, rgba(EMBER, 0.7));
		g.addColorStop(1, rgba(EMBER, 0));
		cx.fillStyle = g;
		cx.fillRect(0, 0, n, n);
		return c;
	};
	const draw = (t: number) => {
		const ctx = front;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		if (!view) return;
		owner.set(front.canvas, me);
		if (kind === 'd') drawD(t);
		else if (kind === 'e') drawE(t);
		else if (kind === 'f') drawF(t);
		else if (kind === 'g') drawG(t);
		else drawH(t);
	};

	return {
		resize(v) {
			view = v;
			clock = calm ? STILL[kind] : BEGIN;
			layout(v);
		},
		frame(_t, dt) {
			if (!view) return;
			if (calm) {
				// the motion again after a still: from the still's moment
				calm = false;
			}
			clock += dt;
			advance(clock, dt);
			draw(clock);
		},
		still() {
			// the still composition is always the version's own moment, whatever the motion had reached:
			// these versions say little at a season's turn, when the ground is between warm and cool
			calm = true;
			if (!view) return;
			if (clock !== STILL[kind]) {
				clock = STILL[kind];
				settle(clock);
			}
			draw(clock);
		}
	};
};
