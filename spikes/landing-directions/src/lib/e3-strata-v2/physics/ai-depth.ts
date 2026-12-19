// The landing's AI scene in perspective (`?ai=k|l`, scenes.ts `trialPhoto`): an avenue of office blocks
// seen from high above it, the machines on their roofs (air handlers, condensing units, fans), and the
// block's forecast drawn with the photograph's own camera (depth-cam.ts), so that it stands among the
// buildings: it recedes with the avenue, is finer and fainter far off, and passes behind the buildings
// nearer to the camera (the render's depth, at half the frame's size: `ai-depth-<frame>-depth.png`).
// Each tells the loop: the machines' readings are gathered, the model forecasts, and its decisions go
// back to the machines. Nothing crawls along a drawn line: grains drift through the air, strokes grow
// and fade, light swells and settles.
// - `k` time along the avenue: the block's load stands over the avenue's middle, the measured hours near
//   the camera as a pale veil standing in the avenue like glass, its top line marked with a grain at each
//   hour, and the forecast going on down the avenue into the haze as a band that widens with the hours
//   ahead. Faint lines always join the present to each machine. The readings rise from the roofs as fine
//   grains and gather at the present, which swells; the forecast's middle line is drawn on from the
//   present; the lines back down to the machines grow bright, and each roof takes a ring of light; then
//   an hour passes and the whole moves one hour nearer
// - `l` a forecast over each roof: a little above every building with machines in view stands its own
//   load, seen side on, on a faint axis of the hours with a tick at each: the hours measured as a fine
//   ink line up to the present, and from it a pale cloud of fine grains, the next hours, narrow near the
//   present and wider ahead, with its middle and its edges drawn faintly through it. A few fine grains
//   rise from the machines to the present, which swells; the cloud opens out from it hour by hour; then
//   grains fall back onto the machines, whose roofs take a ring of light. The buildings take their turns
import type { FrameId, MakePainter, View } from '../scenes.js';
import { ownMedia } from '../scenes.js';
import { bump, clamp, ease, lensOf, type Cam3, type Crop, type Lens, type V3 } from './depth-cam.js';
import { claimAI, ownsAI } from './ai-owner.js';

const CAM: Cam3 = { pos: [55, 80, 110], target: [-6, 8, -150], fov: 34 };
const CROP: Record<FrameId, Crop> = { L: [0, 0.25, 1, 1], V: [0.15, 0, 0.95, 1] };

/** the machines on the roofs (their tops, m), their roof's height, and their building */
type Machine = { p: V3; roof: number; b: number };
const MACHINES: readonly Machine[] = [
	{ p: [47.5, 35.2, -2.4], roof: 33.6, b: 0 },
	{ p: [46.9, 35.2, 9.7], roof: 33.6, b: 0 },
	{ p: [30.8, 35.2, -5.5], roof: 33.6, b: 0 },
	{ p: [46.7, 35.2, 31.6], roof: 33.6, b: 0 },
	{ p: [30.1, 28.8, -54.4], roof: 27.2, b: 1 },
	{ p: [47.7, 28.8, -47.0], roof: 27.2, b: 1 },
	{ p: [32.8, 21.5, -112.3], roof: 19.9, b: 2 },
	{ p: [48.1, 21.5, -125.1], roof: 19.9, b: 2 },
	{ p: [38.1, 24.9, -197.7], roof: 23.3, b: 3 },
	{ p: [-46.7, 30.3, -109.8], roof: 28.7, b: 4 },
	{ p: [-39.1, 30.3, -123.7], roof: 28.7, b: 4 },
	{ p: [-30.7, 32.7, -42.6], roof: 31.1, b: 5 },
	{ p: [-49.5, 25.1, -216.4], roof: 23.5, b: 6 },
	{ p: [-39.7, 25.1, -212.3], roof: 23.5, b: 6 }
];

// the scene's colours, quiet (as `d`–`g`, physics/ai-quiet.ts): the measured in ink, the forecast and the
// decisions in blue, the readings on their way a lighter ink, light a pale blue
const INK = 'hsl(214, 26%, 27%)';
const MIST = 'hsl(212, 30%, 42%)';
const BLUE = 'hsl(210, 48%, 47%)';
const PALE = 'hsl(206, 60%, 88%)';
const VEIL = 'hsla(206, 60%, 88%, 1)';
const VEIL_OUT = 'hsla(206, 60%, 88%, 0)';
const TAU = Math.PI * 2;

/**
 * Depth edges along the view, m: a thing between EDGES[k] and EDGES[k + 1] passes behind whatever the
 * photograph shows nearer than EDGES[k].
 */
const EDGES = [0, 110, 135, 160, 190, 225, 265, 310, 365, 430, 510, 620, 1e9];
const binOf = (z: number) => {
	let k = 0;
	while (k < EDGES.length - 2 && z >= EDGES[k + 1]) k++;
	return k;
};

/**
 * What the photograph shows nearer than each depth edge, as masks over its frame, made from the render's
 * depth (grey = 255 · 80 m / depth) once it has loaded; and a scratch canvas to draw one depth's things in
 * before they are cut by the mask and laid on the front.
 */
const makeOcclusion = (frame: FrameId) => {
	let masks: (HTMLCanvasElement | null)[] = [];
	let ready = false;
	let onReady: (() => void) | undefined;
	if (typeof document !== 'undefined') {
		const img = new Image();
		img.decoding = 'async';
		img.onload = () => {
			const w = img.naturalWidth;
			const h = img.naturalHeight;
			const c = document.createElement('canvas');
			c.width = w;
			c.height = h;
			const g = c.getContext('2d', { willReadFrequently: true });
			if (!g) return;
			g.drawImage(img, 0, 0);
			const grey = g.getImageData(0, 0, w, h).data;
			masks = EDGES.map((e, k) => {
				if (k === 0 || e > 1e8) return null;
				const m = document.createElement('canvas');
				m.width = w;
				m.height = h;
				const mx = m.getContext('2d');
				if (!mx) return null;
				const d = mx.createImageData(w, h);
				const at = (255 * 80) / e;
				for (let i = 0; i < w * h; i++) if (grey[i * 4] > at) d.data[i * 4 + 3] = 255;
				mx.putImageData(d, 0, 0);
				return m;
			});
			ready = true;
			onReady?.();
		};
		img.src = ownMedia(`ai-depth-${frame === 'L' ? 'l' : 'v'}-depth.png`);
	}
	const scratch = typeof document === 'undefined' ? null : document.createElement('canvas');
	const sx = scratch?.getContext('2d');
	return {
		get ready() {
			return ready;
		},
		set onReady(f: (() => void) | undefined) {
			onReady = f;
		},
		size(w: number, h: number, d: number) {
			if (!scratch || !sx) return;
			scratch.width = Math.max(1, Math.round(w * d));
			scratch.height = Math.max(1, Math.round(h * d));
			sx.setTransform(d, 0, 0, d, 0, 0);
		},
		/** draw each depth's things (far first) in the scratch, cut them by what stands nearer, lay them on `ctx` */
		layer(ctx: CanvasRenderingContext2D, view: View, d: number, draw: (c: CanvasRenderingContext2D, bin: number) => boolean) {
			if (!scratch || !sx) return;
			for (let k = EDGES.length - 2; k >= 0; k--) {
				sx.save();
				sx.setTransform(1, 0, 0, 1, 0, 0);
				sx.clearRect(0, 0, scratch.width, scratch.height);
				sx.restore();
				if (!draw(sx, k)) continue;
				const m = masks[k];
				if (m) {
					sx.save();
					sx.globalCompositeOperation = 'destination-out';
					sx.imageSmoothingEnabled = true;
					sx.drawImage(m, view.ox, view.oy, view.dw, view.dh);
					sx.restore();
				}
				ctx.save();
				ctx.setTransform(1, 0, 0, 1, 0, 0);
				ctx.drawImage(scratch, 0, 0);
				ctx.restore();
			}
			void d;
		}
	};
};

/** a seeded random */
const seeded = (seed: number) => () => {
	seed = (seed * 1664525 + 1013904223) >>> 0;
	return seed / 4294967296;
};
const frac = (x: number) => x - Math.floor(x);

/** a point on a quadratic curve through the air */
const quad = (a: readonly number[], c: readonly number[], b: readonly number[], k: number, out: number[]) => {
	const u = 1 - k;
	out[0] = u * u * a[0] + 2 * u * k * c[0] + k * k * b[0];
	out[1] = u * u * a[1] + 2 * u * k * c[1] + k * k * b[1];
	out[2] = u * u * a[2] + 2 * u * k * c[2] + k * k * b[2];
	return out;
};

/** the block's load over the hours (0–1), and what was measured: a little rougher than the model's */
const load = (h: number) => 0.5 + 0.26 * Math.sin(h * 0.52) + 0.13 * Math.sin(h * 1.31 + 1) + 0.08 * Math.sin(h * 0.23 - 0.4);
const rough = (h: number) => 0.05 * Math.sin(h * 2.7 + 0.3) + 0.035 * Math.sin(h * 4.1 + 2);

/** one turn of the loop, s */
const CYCLE = 9.6;

export const makeAIDepth: MakePainter = ({ front, frame, trial, dpr }) => {
	const kind: 'k' | 'l' = trial === 'l' ? 'l' : 'k';
	const occ = makeOcclusion(frame);
	const me = claimAI(front.canvas);
	let view: View | undefined;
	let lens: Lens | undefined;
	let clock = 0;
	let calm = false;
	const q = [0, 0, 0];
	const r3 = [0, 0, 0];
	/** scratch points, so that a frame makes no arrays: a place, a curve's middle, the present */
	const P = [0, 0, 0];
	const C3 = [0, 0, 0];
	const NOW = [0, 0, 0];
	const put = (o: number[], x: number, y: number, z: number) => {
		o[0] = x;
		o[1] = y;
		o[2] = z;
		return o;
	};
	/** the machines in view (index into MACHINES), and their place */
	let seen: number[] = [];
	const mx = new Float32Array(MACHINES.length);
	const my = new Float32Array(MACHINES.length);
	const mz = new Float32Array(MACHINES.length);
	/** inside the box, with room */
	const inside = (x: number, y: number, pad = 8) => !!view && x >= pad && x <= view.W - pad && y >= pad && y <= view.H - pad;
	/** a curve through the air (a → c → b) stays inside the box, with room */
	const curveInside = (ln: Lens, a: readonly number[], c: readonly number[], b: readonly number[], pad = 4) => {
		for (let s = 0; s <= 12; s++) {
			ln.at(quad(a, c, b, s / 12, r3), q);
			if (!inside(q[0], q[1], pad)) return false;
		}
		return true;
	};
	/** a ring of this radius on a machine's roof stays inside the box */
	const ringInside = (ln: Lens, m: Machine, radius: number, pad = 3) => {
		for (let i = 0; i < 12; i++) {
			const th = (i / 12) * TAU;
			ln.at([m.p[0] + radius * Math.cos(th), m.roof, m.p[2] + radius * Math.sin(th)], q);
			if (!inside(q[0], q[1], pad)) return false;
		}
		return true;
	};

	/** a ring of light on a roof round a machine: a circle on the roof, seen in perspective */
	const ring = (c: CanvasRenderingContext2D, ln: Lens, m: Machine, radius: number, a: number, fill: number) => {
		if (a <= 0.005) return;
		const y = m.roof + 0.05;
		c.beginPath();
		for (let i = 0; i <= 28; i++) {
			const th = (i / 28) * TAU;
			ln.at(put(P, m.p[0] + radius * Math.cos(th), y, m.p[2] + radius * Math.sin(th)), q);
			if (i === 0) c.moveTo(q[0], q[1]);
			else c.lineTo(q[0], q[1]);
		}
		c.closePath();
		if (fill > 0) {
			c.fillStyle = PALE;
			c.globalAlpha = fill;
			c.fill();
		}
		c.strokeStyle = BLUE;
		c.globalAlpha = a;
		c.lineWidth = 0.9;
		c.stroke();
	};

	// ================================================================ `k`: time along the avenue
	const ZN = -120;
	const STEP = 10;
	const H0 = 9;
	const HL = 13;
	/** the avenue's samples between the first measured hour (z0) and the forecast's end (zf) */
	let z0 = -30;
	let zf = -400;
	const NS = 200;
	/** samples per hour along the avenue (2.5 m apart, an hour every STEP m) */
	const HOUR = 4;
	const sz = new Float32Array(NS);
	const sx = new Float32Array(NS);
	const sTop = new Float32Array(NS);
	const sRoad = new Float32Array(NS);
	const sLo = new Float32Array(NS);
	const sHi = new Float32Array(NS);
	const sMid = new Float32Array(NS);
	const sD = new Float32Array(NS);
	let ns = 0;
	let nowIx = 0;
	/** the hour the present is at, which moves on by one each turn */
	let hour0 = 0;

	const spread = (lead: number) => 0.025 + 0.15 * Math.sqrt(Math.max(0, lead) / 28);
	const mean = (h: number) => load(h) + rough(hour0) * Math.exp(-(h - hour0) / 3);

	/** the avenue's reach in the box: from the present out to where the fence or band would leave it */
	const reach = (ln: Lens) => {
		const ok = (z: number, top: number, bottom: number) => {
			ln.at([0, top, z], q);
			const a = inside(q[0], q[1], 12);
			ln.at([0, bottom, z], q);
			return a && inside(q[0], q[1], 12);
		};
		z0 = ZN;
		for (let z = ZN; z <= -24; z += 2) {
			if (!ok(z, H0 + HL * 1.05, 0)) break;
			z0 = z;
		}
		zf = ZN;
		for (let z = ZN; z >= -420; z -= 3) {
			const lead = (ZN - z) / STEP;
			if (!ok(z, H0 + HL * (1.05 + spread(lead) * 2.2), H0 - HL * spread(lead) * 2.2)) break;
			zf = z;
		}
	};

	const sample = (ln: Lens) => {
		const span = z0 - zf;
		ns = Math.max(2, Math.min(NS, Math.round(span / 2.5) + 1));
		nowIx = 0;
		for (let i = 0; i < ns; i++) {
			const z = z0 - (i / (ns - 1)) * span;
			sz[i] = z;
			if (z >= ZN) nowIx = i;
		}
		sz[nowIx] = ZN;
		void ln;
	};

	/** the fence and band at the present hour (positions of every sample) */
	const shape = (ln: Lens) => {
		for (let i = 0; i < ns; i++) {
			const z = sz[i];
			const h = hour0 + (ZN - z) / STEP;
			const past = z >= ZN;
			const v = past ? load(h) + rough(h) : mean(h);
			ln.at(put(P, 0, H0 + HL * v, z), q);
			sx[i] = q[0];
			sTop[i] = q[1];
			sD[i] = q[2];
			ln.at(put(P, 0, 0, z), q);
			sRoad[i] = q[1];
			if (past) {
				sLo[i] = sHi[i] = sMid[i] = sTop[i];
				continue;
			}
			const s = spread((ZN - z) / STEP);
			ln.at(put(P, 0, H0 + HL * (v - 1.9 * s), z), q);
			sLo[i] = q[1];
			ln.at(put(P, 0, H0 + HL * (v + 1.9 * s), z), q);
			sHi[i] = q[1];
			sMid[i] = sTop[i];
		}
	};

	/** the haze: far things fainter */
	const haze = (d: number) => 1 - 0.7 * clamp((d - 200) / 380);

	type Phase = { t: number; n: number };
	const phaseOf = (t: number): Phase => ({ t: t - Math.floor(t / CYCLE) * CYCLE, n: Math.floor(t / CYCLE) });

	/** the readings: each machine lets go a small breath of fine grains, which drift up and gather at the present */
	const GRAINS = 26;
	const motes = (c: CanvasRenderingContext2D, ln: Lens, bin: number, p: number, still: boolean) => {
		const now = put(NOW, 0, H0 + HL * (load(hour0) + rough(hour0)), ZN);
		let any = false;
		c.fillStyle = MIST;
		for (const i of seen) {
			const m = MACHINES[i];
			const lift = 8 + 5 * frac(i * 0.37);
			for (let j = 0; j < GRAINS; j++) {
				const h1 = frac(i * 0.618 + j * 0.7548);
				const h2 = frac(i * 0.414 + j * 0.5698);
				const start = 0.1 + 1.5 * h1;
				const k = still ? 0.12 + 0.7 * h1 : (p - start) / (1.7 + 0.5 * h2);
				if (k <= 0 || k >= 1) continue;
				// each grain its own way through the air, loosely together
				const ctrl = put(C3, (m.p[0] + now[0]) / 2 + (h2 - 0.5) * 9, Math.max(m.p[1], now[1]) + lift + (h1 - 0.5) * 5, (m.p[2] + now[2]) / 2 + (frac(j * 0.31 + i * 0.17) - 0.5) * 9);
				quad(m.p, ctrl, now, still ? k : ease(k), r3);
				ln.at(r3, q);
				if (binOf(q[2]) !== bin) continue;
				const a = still ? 0.65 : clamp(k / 0.12) * clamp((1 - k) / 0.25);
				const r = clamp(0.16 * ln.scale(q[2]), 1.1, 2.1) * (0.8 + 0.4 * h2);
				c.globalAlpha = a * haze(q[2]);
				c.beginPath();
				c.arc(q[0], q[1], r, 0, TAU);
				c.fill();
				any = true;
			}
		}
		return any;
	};

	/** the decisions: a fine stroke grows from the present down to each machine, then fades */
	const strokes = (c: CanvasRenderingContext2D, ln: Lens, bin: number, p: number, still: boolean) => {
		const now = put(NOW, 0, H0 + HL * (load(hour0) + rough(hour0)), ZN);
		let any = false;
		c.lineCap = 'round';
		c.strokeStyle = BLUE;
		for (const i of seen) {
			const m = MACHINES[i];
			const ctrl0 = put(C3, (m.p[0] + now[0]) / 2, Math.max(m.p[1], now[1]) + 2.5, (m.p[2] + now[2]) / 2);
			// the loop's ways, always there, faint: which machines the forecast hears and answers
			if (!still) {
				c.globalAlpha = 0.36 * haze(mz[i]);
				c.lineWidth = 0.9;
				c.beginPath();
				let wx = 0;
				let wy = 0;
				for (let s = 0; s <= 18; s++) {
					quad(now, ctrl0, m.p, s / 18, r3);
					ln.at(r3, q);
					if (s > 0 && binOf(q[2]) === bin) {
						c.moveTo(wx, wy);
						c.lineTo(q[0], q[1]);
						any = true;
					}
					wx = q[0];
					wy = q[1];
				}
				c.stroke();
			}
			const start = 4.6 + 0.6 * frac(i * 0.43);
			const k = still ? 1 : clamp((p - start) / 1.4);
			if (k <= 0) continue;
			const fade = still ? 1 : 1 - clamp((p - start - 1.4 - 0.4) / 1.0);
			if (fade <= 0) continue;
			const ctrl = ctrl0;
			const g = ease(k);
			const n = 18;
			let px = 0;
			let py = 0;
			for (let s = 0; s <= n; s++) {
				const u = (s / n) * g;
				quad(now, ctrl, m.p, u, r3);
				ln.at(r3, q);
				if (s > 0 && binOf(q[2]) === bin) {
					c.globalAlpha = 0.9 * fade * haze(q[2]);
					c.lineWidth = clamp(0.13 * ln.scale(q[2]), 1, 1.8);
					c.beginPath();
					c.moveTo(px, py);
					c.lineTo(q[0], q[1]);
					c.stroke();
					any = true;
				}
				px = q[0];
				py = q[1];
			}
		}
		return any;
	};

	/** the machines answering: a ring of light opens on the roof round each */
	const rings = (c: CanvasRenderingContext2D, ln: Lens, bin: number, p: number, still: boolean) => {
		let any = false;
		for (const i of seen) {
			if (binOf(mz[i]) !== bin) continue;
			const m = MACHINES[i];
			const start = 4.6 + 0.6 * frac(i * 0.43) + 1.4;
			const k = still ? 0.55 : (p - start) / 1.8;
			if (k <= 0 || k >= 1) continue;
			ring(c, ln, m, 1.4 + 3.2 * ease(k), 0.6 * (1 - k) * haze(mz[i]), 0.16 * bump(k, 0, 1) * haze(mz[i]));
			any = true;
		}
		return any;
	};

	/** the fence (the measured hours), the band (the forecast) and its middle line, in one depth's range */
	const fence = (c: CanvasRenderingContext2D, ln: Lens, bin: number, p: number, n: number, still: boolean) => {
		let lo = -1;
		let hi = -1;
		for (let i = 0; i < ns; i++)
			if (binOf(sD[i]) === bin) {
				if (lo < 0) lo = i;
				hi = i;
			}
		if (lo < 0) return false;
		// one sample over each side, so that the depths join
		const a = Math.max(0, lo - 1);
		const b = Math.min(ns - 1, hi + 1);
		// the filled shapes only on to the next depth's first sample, so that they meet without overlapping
		const fa = lo;
		c.lineCap = 'butt';
		// where the fence stands: its foot along the avenue's middle
		c.strokeStyle = INK;
		c.lineWidth = 1;
		c.globalAlpha = 0.22 * haze(sD[a]);
		c.beginPath();
		c.moveTo(sx[a], sRoad[a]);
		for (let i = a + 1; i <= b; i++) c.lineTo(sx[i], sRoad[i]);
		c.stroke();
		// the measured hours: a pale veil from the avenue up to the load, lighter than the road, so that it
		// stands in the air like glass, stronger in its upper half
		const pe = Math.min(b, nowIx);
		if (a < pe) {
			const f = haze(sD[(a + pe) >> 1]);
			if (fa < pe) {
				// the near end comes in softly over the first ten samples, in every depth that holds some of them
				// (one gradient along the same samples, so that the depths meet without a step)
				const e = Math.min(nowIx, 10);
				if (fa < e) {
					const g = c.createLinearGradient(sx[0], sTop[0], sx[e], sTop[e]);
					g.addColorStop(0, VEIL_OUT);
					g.addColorStop(1, VEIL);
					c.fillStyle = g;
				} else c.fillStyle = PALE;
				c.globalAlpha = 0.36 * f;
				c.beginPath();
				c.moveTo(sx[fa], sTop[fa]);
				for (let i = fa + 1; i <= pe; i++) c.lineTo(sx[i], sTop[i]);
				for (let i = pe; i >= fa; i--) c.lineTo(sx[i], (sTop[i] + sRoad[i]) / 2);
				c.closePath();
				c.fill();
				c.globalAlpha = 0.16 * f;
				c.beginPath();
				c.moveTo(sx[fa], (sTop[fa] + sRoad[fa]) / 2);
				for (let i = fa + 1; i <= pe; i++) c.lineTo(sx[i], (sTop[i] + sRoad[i]) / 2);
				for (let i = pe; i >= fa; i--) c.lineTo(sx[i], sRoad[i]);
				c.closePath();
				c.fill();
			}
			// the measured load's line along the tops, a grain at each hour
			c.globalAlpha = 0.9 * f;
			c.lineWidth = clamp(0.16 * ln.scale(sD[a]), 1, 1.8);
			c.beginPath();
			c.moveTo(sx[a], sTop[a]);
			for (let i = a + 1; i <= pe; i++) c.lineTo(sx[i], sTop[i]);
			c.stroke();
			c.fillStyle = INK;
			for (let i = nowIx - HOUR; i >= a; i -= HOUR) {
				c.globalAlpha = 0.75 * haze(sD[i]);
				c.beginPath();
				c.arc(sx[i], sTop[i], clamp(0.16 * ln.scale(sD[i]), 1.1, 2), 0, TAU);
				c.fill();
			}
		}
		// the present stands on the avenue: one fine upright
		if (nowIx >= a && nowIx <= b) {
			c.globalAlpha = 0.55 * haze(sD[nowIx]);
			c.lineWidth = clamp(0.1 * ln.scale(sD[nowIx]), 0.8, 1.3);
			c.beginPath();
			c.moveTo(sx[nowIx], sTop[nowIx]);
			c.lineTo(sx[nowIx], sRoad[nowIx]);
			c.stroke();
		}
		// the forecast: a soft band of the loads that may come, wider with the hours ahead, its edges drawn
		if (b > nowIx) {
			const s0 = Math.max(a, nowIx);
			const f = haze(sD[(s0 + b) >> 1]);
			const f0 = Math.max(fa, nowIx);
			if (f0 < b) {
				c.fillStyle = BLUE;
				c.globalAlpha = 0.3 * f;
				c.beginPath();
				c.moveTo(sx[f0], sLo[f0]);
				for (let i = f0 + 1; i <= b; i++) c.lineTo(sx[i], sLo[i]);
				for (let i = b; i >= f0; i--) c.lineTo(sx[i], sHi[i]);
				c.closePath();
				c.fill();
			}
			c.strokeStyle = BLUE;
			c.lineWidth = clamp(0.07 * ln.scale(sD[s0]), 0.7, 1);
			c.globalAlpha = 0.42 * f;
			c.beginPath();
			c.moveTo(sx[s0], sLo[s0]);
			for (let i = s0 + 1; i <= b; i++) c.lineTo(sx[i], sLo[i]);
			c.moveTo(sx[s0], sHi[s0]);
			for (let i = s0 + 1; i <= b; i++) c.lineTo(sx[i], sHi[i]);
			c.stroke();
			// its middle line, drawn on from the present each turn, and let go as the hour passes
			// (hidden until it is drawn on, every turn: the last turn's line has gone with its hour)
			const grow = still ? 1 : p < 3 ? 0 : clamp((p - 3) / 2);
			const gone = still ? 0 : clamp((p - 7.8) / 0.8);
			const until = nowIx + Math.round(ease(grow) * (ns - 1 - nowIx));
			if (until > s0 && gone < 1) {
				c.lineWidth = clamp(0.15 * ln.scale(sD[s0]), 1, 1.6);
				for (let i = s0; i < Math.min(b, until); i++) {
					c.globalAlpha = 0.9 * (1 - gone) * haze(sD[i]);
					c.beginPath();
					c.moveTo(sx[i], sMid[i]);
					c.lineTo(sx[i + 1], sMid[i + 1]);
					c.stroke();
				}
			}
		}
		return true;
	};

	/** the present: a point of light on the fence that swells as the readings come in */
	const present = (c: CanvasRenderingContext2D, ln: Lens, bin: number, p: number, still: boolean) => {
		const d = sD[nowIx];
		if (binOf(d) !== bin) return false;
		const x = sx[nowIx];
		const y = sTop[nowIx];
		const sc = ln.scale(d);
		const swell = still ? 0.7 : 0.35 + 0.65 * bump(p, 1.6, 4.4);
		const r = (2.6 + 3.6 * swell) * sc;
		const g = c.createRadialGradient(x, y, 0, x, y, r);
		g.addColorStop(0, 'hsla(206, 70%, 92%, 0.85)');
		g.addColorStop(0.35, 'hsla(208, 60%, 70%, 0.35)');
		g.addColorStop(1, 'hsla(210, 48%, 47%, 0)');
		c.globalAlpha = 0.5 + 0.5 * swell;
		c.fillStyle = g;
		c.beginPath();
		c.arc(x, y, r, 0, TAU);
		c.fill();
		c.globalAlpha = 0.9;
		c.fillStyle = INK;
		c.beginPath();
		c.arc(x, y, clamp(0.35 * sc, 1.4, 2.6), 0, TAU);
		c.fill();
		return true;
	};

	/**
	 * The machines whose loop fits in the box: the present (at its lowest and highest), the readings' widest
	 * ways up to it, the decision's stroke down, the ring on the roof. A small box keeps fewer of them.
	 */
	const fitK = (ln: Lens) => {
		const ok: number[] = [];
		for (const i of seen) {
			const m = MACHINES[i];
			let good = ringInside(ln, m, 4.6);
			const lift = 8 + 5 * frac(i * 0.37);
			for (const v of [0.05, 1.0]) {
				if (!good) break;
				const now: V3 = [0, H0 + HL * v, ZN];
				ln.at(now, q);
				good = inside(q[0], q[1], 6) && curveInside(ln, now, [(m.p[0] + now[0]) / 2, Math.max(m.p[1], now[1]) + 2.5, (m.p[2] + now[2]) / 2], m.p);
				for (const dx of [-4.5, 4.5])
					for (const dz of [-4.5, 4.5])
						good = good && curveInside(ln, m.p, [(m.p[0] + now[0]) / 2 + dx, Math.max(m.p[1], now[1]) + lift + 2.5, (m.p[2] + now[2]) / 2 + dz], now);
			}
			if (good) ok.push(i);
		}
		seen = ok;
	};

	const drawK = (t: number, still: boolean) => {
		if (!view || !lens) return;
		const ln = lens;
		const v = view;
		const { t: p, n } = still ? { t: 6.4, n: 1 } : phaseOf(t);
		// the hour moves on near the end of each turn
		hour0 = n + (still ? 0 : ease(clamp((p - 8.0) / 1.2)));
		shape(ln);
		occ.layer(front, v, dpr.front, (c, bin) => {
			let any = fence(c, ln, bin, p, n, still);
			any = present(c, ln, bin, p, still) || any;
			any = rings(c, ln, bin, p, still) || any;
			any = strokes(c, ln, bin, p, still) || any;
			any = motes(c, ln, bin, p, still) || any;
			c.globalAlpha = 1;
			return any;
		});
	};

	// ================================================================ `l`: a forecast over each roof
	// the hours run across the picture (level, to the camera's right) and the loads up and down, so that a
	// building's forecast is seen side on wherever it stands; it is a cloud, so it keeps its depth
	const RISE = 6;
	const SWING = 3.2;
	const LEN = 22;
	const AHEAD_H = 7;
	const BEHIND_H = 4;
	const NC = 520;
	const NT = 8;
	const NM = 24;
	/** the hours on the axis, measured and ahead */
	const NK = BEHIND_H + AHEAD_H + 1;
	const spreadL = (f: number) => 0.15 + 2.3 * Math.sqrt(f);
	const loadB = (b: number, h: number) => load(b * 3.1 + h);
	type Cone = {
		b: number;
		len: number;
		A: V3;
		ms: number[];
		d: number;
		ax: number;
		ay: number;
		x: Float32Array;
		y: Float32Array;
		f: Float32Array;
		/** where each grain sets out from: the middle, as many hours ahead */
		ox: Float32Array;
		oy: Float32Array;
		s: Float32Array;
		a: Float32Array;
		tx: Float32Array;
		ty: Float32Array;
		lx: Float32Array;
		ly: Float32Array;
		/** the hours' axis at the present's height, from the first hour measured to the last ahead, and its ticks */
		kx: Float32Array;
		ky0: Float32Array;
		ky1: Float32Array;
		/** the spread's edges (1.9 sd) over and under the middle */
		ex: Float32Array;
		ey: Float32Array;
		fx: Float32Array;
		fy: Float32Array;
	};
	let cones: Cone[] = [];
	const ahead: V3 = (() => {
		const fx = CAM.target[0] - CAM.pos[0];
		const fz = CAM.target[2] - CAM.pos[2];
		const n = Math.hypot(fx, fz);
		return [-fz / n, 0, fx / n];
	})();
	const toward: V3 = [ahead[2], 0, -ahead[0]];
	/** a place in a building's forecast: `h` hours ahead (behind if < 0), `up` m over its path, `side` m toward the camera */
	const conePt = (A: V3, b: number, len: number, h: number, up: number, side: number, out: number[]) => {
		const along = (h / AHEAD_H) * len;
		const lift = SWING * ((h <= 0 ? loadB(b, h) + rough(b * 3.1 + h) - rough(b * 3.1) : loadB(b, h)) - loadB(b, 0));
		out[0] = A[0] + ahead[0] * along + toward[0] * side;
		out[1] = A[1] + lift + up;
		out[2] = A[2] + ahead[2] * along + toward[2] * side;
		return out;
	};
	const p3 = [0, 0, 0];
	/** the whole forecast, its measured hours and its widest spread, inside the box at this length */
	const fits = (ln: Lens, A: V3, b: number, len: number) => {
		for (const h of [-BEHIND_H, 0, AHEAD_H * 0.5, AHEAD_H]) {
			const w = h > 0 ? 2.4 * spreadL(h / AHEAD_H) : 0.5;
			for (const up of [-w, w]) {
				ln.at(conePt(A, b, len, h, up, 0, p3), q);
				if (!inside(q[0] - 14, q[1], 8) || !inside(q[0] + 14, q[1], 8)) return false;
			}
		}
		return true;
	};
	/** how far (m) the present may stand before or after its machines' middle, nearest first */
	const SHIFTS = [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, 12];
	const conesLayout = (ln: Lens) => {
		cones = [];
		for (let b = 0; b < 7; b++) {
			const ms = seen.filter((i) => MACHINES[i].b === b);
			if (!ms.length) continue;
			const all = MACHINES.filter((m) => m.b === b);
			const mid: V3 = [all.reduce((s, m) => s + m.p[0], 0) / all.length, all[0].roof + RISE, all.reduce((s, m) => s + m.p[2], 0) / all.length];
			// as long as the box allows (the present a little to one side of its machines, if that lets it
			// be longer), and not too short to read
			let A: V3 = mid;
			let len = 0;
			for (let l = LEN; l >= 6 && !len; l -= 1)
				for (const back of SHIFTS) {
					const at: V3 = [mid[0] - ahead[0] * back, mid[1], mid[2] - ahead[2] * back];
					if (fits(ln, at, b, l)) {
						A = at;
						len = l;
						break;
					}
				}
			if (!len) continue;
			// the machines whose readings, decisions and ring stay in the box
			const near = ms.filter((i) => {
				const m = MACHINES[i];
				return curveInside(ln, m.p, upCtrl(m, A), A) && curveInside(ln, A, downCtrl(m, A), m.p) && ringInside(ln, m, 3.4);
			});
			if (!near.length) continue;
			ln.at(A, q);
			const ax = q[0];
			const ay = q[1];
			const d = q[2];
			const rand = seeded(97 + b * 13);
			const x = new Float32Array(NC);
			const y = new Float32Array(NC);
			const f = new Float32Array(NC);
			const ox = new Float32Array(NC);
			const oy = new Float32Array(NC);
			const s = new Float32Array(NC);
			const a = new Float32Array(NC);
			for (let i = 0; i < NC; i++) {
				// evenly over the cone's face, which widens as the root of the hours ahead
				const fi = 0.03 + 0.97 * Math.pow(rand(), 2 / 3);
				const u1 = Math.max(1e-6, rand());
				const u2 = rand();
				const rr = Math.sqrt(-2 * Math.log(u1));
				const g1 = clamp(rr * Math.cos(TAU * u2), -2.4, 2.4);
				const g2 = clamp(rr * Math.sin(TAU * u2), -2.4, 2.4);
				const sd = spreadL(fi);
				ln.at(conePt(A, b, len, fi * AHEAD_H, 0, 0, p3), q);
				ox[i] = q[0];
				oy[i] = q[1];
				conePt(A, b, len, fi * AHEAD_H, g1 * sd, g2 * sd * 0.5, p3);
				ln.at(p3, q);
				x[i] = q[0];
				y[i] = q[1];
				f[i] = fi;
				s[i] = clamp(0.06 * ln.scale(q[2]), 0.4, 0.8);
				// fainter toward the cone's edges
				a[i] = clamp(1 - 0.22 * Math.abs(g1) - 0.25 * fi, 0.25, 1);
			}
			const tx = new Float32Array(NT);
			const ty = new Float32Array(NT);
			for (let i = 0; i < NT; i++) {
				ln.at(conePt(A, b, len, -((i + 1) / NT) * BEHIND_H, 0, 0, p3), q);
				tx[i] = q[0];
				ty[i] = q[1];
			}
			const lx = new Float32Array(NM + 1);
			const ly = new Float32Array(NM + 1);
			const ex = new Float32Array(NM + 1);
			const ey = new Float32Array(NM + 1);
			const fx = new Float32Array(NM + 1);
			const fy = new Float32Array(NM + 1);
			for (let i = 0; i <= NM; i++) {
				const h = (i / NM) * AHEAD_H;
				ln.at(conePt(A, b, len, h, 0, 0, p3), q);
				lx[i] = q[0];
				ly[i] = q[1];
				ln.at(conePt(A, b, len, h, 1.9 * spreadL(i / NM), 0, p3), q);
				ex[i] = q[0];
				ey[i] = q[1];
				ln.at(conePt(A, b, len, h, -1.9 * spreadL(i / NM), 0, p3), q);
				fx[i] = q[0];
				fy[i] = q[1];
			}
			const kx = new Float32Array(NK);
			const ky0 = new Float32Array(NK);
			const ky1 = new Float32Array(NK);
			for (let i = 0; i < NK; i++) {
				const along = ((i - BEHIND_H) / AHEAD_H) * len;
				ln.at(put(p3, A[0] + ahead[0] * along, A[1] - 0.3, A[2] + ahead[2] * along), q);
				kx[i] = q[0];
				ky0[i] = q[1];
				ln.at(put(p3, A[0] + ahead[0] * along, A[1] + 0.3, A[2] + ahead[2] * along), q);
				ky1[i] = q[1];
			}
			cones.push({ b, len, A, ms: near, d, ax, ay, x, y, f, ox, oy, s, a, tx, ty, lx, ly, kx, ky0, ky1, ex, ey, fx, fy });
		}
	};

	/** the readings' way up from a machine to its building's present (on the hours' near side), and the decisions' way down (on the far side) */
	const upCtrl = (m: Machine, A: V3, o: number[] = [0, 0, 0]) => put(o, (m.p[0] + A[0]) / 2 - ahead[0] * 1.6, Math.max(m.p[1], A[1]) + 0.8, (m.p[2] + A[2]) / 2 - ahead[2] * 1.6);
	const downCtrl = (m: Machine, A: V3, o: number[] = [0, 0, 0]) => put(o, (m.p[0] + A[0]) / 2 + ahead[0] * 1.6, Math.max(m.p[1], A[1]) - 0.4, (m.p[2] + A[2]) / 2 + ahead[2] * 1.6);

	/** each building's place in the round: near and far take turns */
	const offsetOf = (b: number) => frac(b * 0.382) * CYCLE;
	const dot = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
		c.beginPath();
		c.arc(x, y, r, 0, TAU);
		c.fill();
	};

	const drawCone = (c: CanvasRenderingContext2D, ln: Lens, cone: Cone, p: number, still: boolean) => {
		const fh = haze(cone.d);
		const A = cone.A;
		const sc = ln.scale(cone.d);
		const out = still ? 0 : clamp((p - 8.2) / 1.0);
		// the readings rise from the building's machines, on the hours' near side, and gather at its present
		c.fillStyle = MIST;
		for (const i of cone.ms) {
			const m = MACHINES[i];
			const ctrl = upCtrl(m, A, C3);
			for (let j = 0; j < 9; j++) {
				const start = 0.15 + 0.17 * j + 0.25 * frac(i * 0.618);
				const k = still ? 0.12 + 0.095 * j : (p - start) / 1.4;
				if (k <= 0 || k >= 1) continue;
				quad(m.p, ctrl, A, still ? k : ease(k), r3);
				ln.at(r3, q);
				c.globalAlpha = (still ? 0.7 : clamp(k / 0.15) * clamp((1 - k) / 0.2) * 0.85) * fh;
				dot(c, q[0], q[1], clamp(0.14 * ln.scale(q[2]), 0.9, 1.6));
			}
		}
		// the present: a little light that swells as they come in, round a point of ink
		const swell = still ? 0.5 : bump(p, 1.0, 3.4);
		if (swell > 0.01) {
			const r = (0.9 + 1.3 * swell) * sc;
			const g = c.createRadialGradient(cone.ax, cone.ay, 0, cone.ax, cone.ay, r);
			g.addColorStop(0, 'hsla(206, 70%, 92%, 0.8)');
			g.addColorStop(1, 'hsla(210, 48%, 47%, 0)');
			c.globalAlpha = (0.3 + 0.7 * swell) * fh;
			c.fillStyle = g;
			dot(c, cone.ax, cone.ay, r);
		}
		c.fillStyle = INK;
		c.globalAlpha = 0.8 * fh;
		dot(c, cone.ax, cone.ay, clamp(0.2 * sc, 1.1, 2));
		// the measured hours behind it: a fine line of ink into the present, a grain at each hour
		const seen1 = still ? 1 : 0.4 + 0.6 * clamp((p - 1.0) / 1.2) * (1 - out);
		c.strokeStyle = INK;
		c.lineWidth = clamp(0.06 * sc, 0.6, 1);
		c.globalAlpha = 0.65 * fh * seen1;
		c.beginPath();
		c.moveTo(cone.ax, cone.ay);
		for (let i = 0; i < NT; i++) c.lineTo(cone.tx[i], cone.ty[i]);
		c.stroke();
		const tr = clamp(0.08 * sc, 0.6, 1.1);
		for (let i = 0; i < NT; i += 2) {
			c.globalAlpha = (0.7 - i * 0.06) * fh * seen1;
			dot(c, cone.tx[i], cone.ty[i], tr);
		}
		// the hours' axis at the present's height, a tick at each hour, faint: a building's own chart
		c.strokeStyle = INK;
		c.lineWidth = 0.7;
		c.globalAlpha = 0.3 * fh * Math.max(seen1, 1 - out);
		c.beginPath();
		c.moveTo(cone.kx[0], (cone.ky0[0] + cone.ky1[0]) / 2);
		c.lineTo(cone.kx[NK - 1], (cone.ky0[NK - 1] + cone.ky1[NK - 1]) / 2);
		for (let i = 0; i < NK; i++) {
			c.moveTo(cone.kx[i], cone.ky0[i]);
			c.lineTo(cone.kx[i], cone.ky1[i]);
		}
		c.stroke();
		// the forecast: from the present on, hour by hour, the middle spreads into the cloud of what may come,
		// holds, then fades
		const open = still ? 1 : clamp((p - 2.6) / 0.3);
		if (open > 0 && out < 1) {
			c.fillStyle = BLUE;
			for (let i = 0; i < NC; i++) {
				const k = still ? 1 : ease(clamp((p - 2.7 - 2.0 * cone.f[i]) / 1.1));
				if (k <= 0) continue;
				c.globalAlpha = 0.8 * cone.a[i] * fh * (1 - out) * Math.min(1, k * 2);
				dot(c, cone.ox[i] + (cone.x[i] - cone.ox[i]) * k, cone.oy[i] + (cone.y[i] - cone.oy[i]) * k, cone.s[i]);
			}
			// its middle, drawn on from the present
			const until = still ? NM : Math.floor(ease(clamp((p - 2.6) / 2.2)) * NM);
			// a pale veil between its edges, so that its widening reads against the roofs
			if (until > 0) {
				// softening out at its far end, the hours it does not reach
				const g = c.createLinearGradient(cone.lx[0], cone.ly[0], cone.lx[until], cone.ly[until]);
				g.addColorStop(0, VEIL);
				g.addColorStop(0.7, VEIL);
				g.addColorStop(1, VEIL_OUT);
				c.fillStyle = g;
				c.globalAlpha = 0.28 * fh * (1 - out);
				c.beginPath();
				c.moveTo(cone.ex[0], cone.ey[0]);
				for (let i = 1; i <= until; i++) c.lineTo(cone.ex[i], cone.ey[i]);
				for (let i = until; i >= 0; i--) c.lineTo(cone.fx[i], cone.fy[i]);
				c.closePath();
				c.fill();
				c.fillStyle = BLUE;
			}
			c.strokeStyle = BLUE;
			c.lineWidth = clamp(0.07 * sc, 0.7, 1.1);
			c.globalAlpha = 0.8 * fh * (1 - out);
			if (until > 0) {
				c.beginPath();
				c.moveTo(cone.lx[0], cone.ly[0]);
				for (let i = 1; i <= until; i++) c.lineTo(cone.lx[i], cone.ly[i]);
				c.stroke();
				// and, fainter, the edges of what may come
				c.globalAlpha = 0.42 * fh * (1 - out);
				c.lineWidth = clamp(0.05 * sc, 0.7, 0.95);
				c.beginPath();
				c.moveTo(cone.ex[0], cone.ey[0]);
				for (let i = 1; i <= until; i++) c.lineTo(cone.ex[i], cone.ey[i]);
				c.moveTo(cone.fx[0], cone.fy[0]);
				for (let i = 1; i <= until; i++) c.lineTo(cone.fx[i], cone.fy[i]);
				c.stroke();
			}
		}
		// the decisions fall back onto the machines, on the hours' far side, and each roof takes a ring of light
		c.fillStyle = BLUE;
		for (const i of cone.ms) {
			const m = MACHINES[i];
			const start = 5.0 + 0.3 * frac(i * 0.43);
			const ctrl = downCtrl(m, A, C3);
			for (let j = 0; j < 3; j++) {
				const k = still ? 0.3 + 0.25 * j : (p - start - 0.22 * j) / 1.1;
				if (k <= 0 || k >= 1) continue;
				quad(A, ctrl, m.p, still ? k : k * k, r3);
				ln.at(r3, q);
				c.globalAlpha = (still ? 0.7 : clamp(k / 0.12) * clamp((1 - k) / 0.15) * 0.8) * fh;
				dot(c, q[0], q[1], clamp(0.15 * ln.scale(q[2]), 1, 1.7));
			}
			const k = still ? 0.45 : (p - start - 1.1) / 1.8;
			if (k > 0 && k < 1) ring(c, ln, m, 0.8 + 2.6 * ease(k), 0.7 * (1 - k) * fh, 0.18 * bump(k, 0, 1) * fh);
		}
	};

	const drawL = (t: number, still: boolean) => {
		if (!view || !lens) return;
		const ln = lens;
		occ.layer(front, view, dpr.front, (c, bin) => {
			let any = false;
			for (const cone of cones) {
				if (binOf(cone.d) !== bin) continue;
				const p = still ? 6.0 : phaseOf(t + CYCLE - offsetOf(cone.b)).t;
				drawCone(c, ln, cone, p, still);
				any = true;
			}
			c.globalAlpha = 1;
			return any;
		});
	};

	// ================================================================
	const draw = (t: number, still: boolean) => {
		front.save();
		front.setTransform(1, 0, 0, 1, 0, 0);
		front.clearRect(0, 0, front.canvas.width, front.canvas.height);
		front.restore();
		if (!view || !lens || !occ.ready) return;
		if (kind === 'k') drawK(t, still);
		else drawL(t, still);
	};
	// a still drawn before the depths had loaded is drawn again when they have
	occ.onReady = () => {
		if (calm && ownsAI(front.canvas, me)) draw(clock, true);
	};

	return {
		resize(v) {
			view = v;
			lens = lensOf(CAM, CROP, v);
			occ.size(v.W, v.H, dpr.front);
			seen = [];
			MACHINES.forEach((m, i) => {
				lens!.at(m.p, q);
				mx[i] = q[0];
				my[i] = q[1];
				mz[i] = q[2];
				if (inside(q[0], q[1], 10)) seen.push(i);
			});
			if (kind === 'k') {
				reach(lens);
				sample(lens);
				fitK(lens);
			} else conesLayout(lens);
		},
		frame(_t, dt) {
			if (!view) return;
			calm = false;
			clock += dt;
			draw(clock, false);
		},
		still() {
			calm = true;
			draw(clock, true);
		}
	};
};
