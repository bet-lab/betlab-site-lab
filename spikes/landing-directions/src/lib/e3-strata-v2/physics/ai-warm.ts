// The landing's AI scene in the evening light (`?ai=m`, scenes.ts `trialPhoto`): an office campus seen
// from high above at the end of the day, its blocks round a long plaza, machines on every roof, and the
// nearest block cut open along its front like a section model, its five floors in view. Everything is
// drawn with the photograph's own camera (depth-cam.ts), so it stands in the campus: it recedes down the
// plaza, is finer and fainter far off, and passes behind the blocks nearer to the camera (the render's
// depth, at half the frame's size: `ai-warm-<frame>-depth.png`).
//
// The campus's load stands in the plaza, on its long axis: the hours measured as slender stalks rising
// from the paving to the load at each hour, joined at their tops by a fine line of ink; the present a
// brighter stalk; and from it, down the plaza into the haze, the forecast as a soft band that widens with
// the hours ahead, its middle drawn through it. One turn of the loop (8 s): the machines' readings rise
// from the roofs as fine grains through the air and gather at the present, which swells (the model); the
// band unrolls ahead from it (the forecast); fine lines grow from the present down to the machines, each
// roof takes a ring of light, and the cut block's floors take the cool of the decision (pre-cooling ahead
// of the afternoon's peak); then an hour passes and the whole steps one hour nearer. Nothing crawls along
// a drawn line: grains drift through the air, strokes grow and fade, light swells and settles.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { ownMedia } from '../scenes.js';
import { bump, clamp, ease, lensOf, type Cam3, type Crop, type Lens, type V3 } from './depth-cam.js';

const CAM: Cam3 = { pos: [78, 70, 84], target: [-6, 6, -46], fov: 34 };
const CROP: Record<FrameId, Crop> = { L: [0, 0.14, 1, 0.89], V: [0.06, 0, 0.86, 1] };

/** the machines on the roofs as the photograph shows them (their tops, m), their roof's height, their block */
type Machine = { p: V3; roof: number; b: number };
const MACHINES: readonly Machine[] = [
	{ p: [-38.1, 34.2, -48.5], roof: 32, b: 2 },
	{ p: [-31.8, 34.2, -54.8], roof: 32, b: 2 },
	{ p: [-28.6, 34.2, -64.8], roof: 32, b: 2 },
	{ p: [-18.7, 28.2, -103.8], roof: 26, b: 6 },
	{ p: [-6.6, 28.2, -110.0], roof: 26, b: 6 },
	{ p: [15.7, 30.2, -57.0], roof: 28, b: 3 },
	{ p: [20.8, 30.2, -65.8], roof: 28, b: 3 },
	{ p: [28.5, 30.2, -53.3], roof: 28, b: 3 },
	{ p: [29.1, 30.2, -65.6], roof: 28, b: 3 },
	{ p: [-30.9, 26.2, -13.1], roof: 24, b: 1 },
	{ p: [-20.3, 26.2, -11.7], roof: 24, b: 1 },
	{ p: [-20.1, 26.2, -5.2], roof: 24, b: 1 },
	{ p: [18.7, 22.2, -14.3], roof: 20, b: 0 },
	{ p: [25.3, 22.2, -5.4], roof: 20, b: 0 },
	{ p: [28.3, 22.2, -11.8], roof: 20, b: 0 },
	{ p: [13.6, 22.2, -4.6], roof: 20, b: 0 }
];
/** the cut block's floors in its section (z = 0): x from, x to, and each floor's height (m) */
const CUT = { x0: 2.6, x1: 29.4, floors: [0, 4, 8, 12, 16, 20] };

/** the hours' axis across the plaza beside the cut block, square to the view: where the oldest hour shown stands
 * (x, z, m; the tall photograph, narrower, has it in front of the block's corner; a low box, which keeps the
 * roofs, has it farther back in the plaza, higher in the view), its direction on the paving, and an hour's
 * length along it at most (m) */
const AXES: Record<FrameId, readonly { x: number; z: number }[]> = {
	L: [
		{ x: 36.6, z: -11.8 },
		{ x: 34, z: -26 }
	],
	V: [{ x: 32.5, z: 4 }]
};
const DIR = { dx: 0.8398, dz: -0.5428 };
const DS = 1.25;
/** the hours shown: measured (behind the present) and ahead */
const PAST = 3;
const AHEAD = 10;
/** an hour's length and the heights, as fractions of the most, tried in turn until the chart stands whole in the box */
const LENGTHS = [1, 0.85, 0.7, 0.58, 0.48] as const;
const HEIGHTS = [1, 0.85, 0.72, 0.6, 0.5, 0.42, 0.35] as const;

/** the campus's load at an hour of the day (a working day's shape), and what was measured (a little off it) */
const shape = (h: number) => {
	const d = ((h % 24) + 24) % 24;
	return 0.32 + 0.42 * Math.exp(-(((d - 14.5) / 4.2) ** 2)) + 0.12 * Math.exp(-(((d - 9.5) / 1.6) ** 2));
};
const noise = (h: number) => {
	const s = Math.sin(h * 127.1 + 311.7) * 43758.5453;
	return (s - Math.floor(s) - 0.5) * 0.07;
};
/** the forecast's spread (half the band, in load) at `i` hours ahead */
const spread = (i: number) => 0.05 + 0.032 * i;

// the evening's colours: the measured in a warm ink, the forecast and the decisions in a dusk blue, light warm
const INK = 'hsl(24, 22%, 26%)';
const BLUE = 'hsl(210, 40%, 44%)';
const BAND = 'hsl(208, 46%, 62%)';
const GLOW = [255, 214, 160] as const;
const GLOW_RGB = `rgb(${GLOW.join(',')})`;
const COOLED = 'hsl(204, 56%, 76%)';

const CYCLE = 8;
/** the phases of a turn, s */
const T = { rise: [0, 2.2], swell: [1.7, 2.7], unroll: [2.3, 4.3], down: [4.1, 5.5], cool: [4.6, 7.6], step: [6.6, 8] } as const;
const GROW = [1.5, 2.4] as const;
const BAND_OUT = [T.step[0], T.step[0] + 0.8] as const;
const DOWN_OUT = [6.4, 7.6] as const;
/** how long a roof's ring takes to open once its decision has reached it, s */
const RING = 0.8;

/** depth edges along the view, m: a thing between EDGES[k] and EDGES[k + 1] passes behind what stands nearer than EDGES[k] */
const EDGES = [0, 118, 130, 142, 156, 170, 186, 204, 1e9];
const binOf = (z: number) => {
	let k = 0;
	while (k < EDGES.length - 2 && z >= EDGES[k + 1]) k++;
	return k;
};

const seeded = (seed: number) => () => {
	seed = (seed * 1664525 + 1013904223) >>> 0;
	return seed / 4294967296;
};

/** the painter that a canvas's late depth picture may still draw for: the last made for it (any of the AI's) */
const OWNER = new WeakMap<HTMLCanvasElement, object>();
export const claimAI = (c: HTMLCanvasElement) => {
	const me = {};
	OWNER.set(c, me);
	return me;
};
/** the loop goes on where it was when the stage makes a new painter on the same canvas (a turn of the screen) */
const CLOCKS = new WeakMap<HTMLCanvasElement, { clock: number; hour: number }>();

export const makeAIWarm: MakePainter = ({ front, frame }) => {
	const me = claimAI(front.canvas);
	let view: View | undefined;
	let lens: Lens | undefined;
	const kept = CLOCKS.get(front.canvas);
	const st = { clock: kept?.clock ?? 0, hour: kept?.hour ?? 11 };
	CLOCKS.set(front.canvas, st);
	let clock = st.clock;
	/** the hour of the day at the present (steps by one each turn) */
	let hour = st.hour;
	let stillShown = false;
	const q = [0, 0, 0];
	const r = [0, 0, 0];
	// the axis, an hour's length along it and the heights, as fitted to the box
	let ax = AXES[frame][0];
	let ds = DS;
	let hk = 1;
	/** the load (0–1) as a height over the paving, m */
	const yOf = (load: number) => (3 + 19 * load) * hk;
	/** the place on the paving `u` hours from the present (past behind, forecast ahead) */
	const alongX = (u: number) => ax.x + DIR.dx * (u + PAST) * ds;
	const alongZ = (u: number) => ax.z + DIR.dz * (u + PAST) * ds;

	// ---------------------------------------------------------------- what stands nearer: masks from the depth
	let masks: (HTMLCanvasElement | null)[] = [];
	const doc = typeof document !== 'undefined';
	const scratch = doc ? document.createElement('canvas') : null;
	const sx = scratch?.getContext('2d') ?? null;
	if (doc) {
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
			// a late picture draws again only into a stage that is still there, and still this painter's
			if (view && front.canvas.isConnected && OWNER.get(front.canvas) === me) draw(clock, stillShown);
		};
		img.src = ownMedia(`ai-warm-${frame === 'L' ? 'l' : 'v'}-depth.png`);
	}

	// ---------------------------------------------------------------- the layout for the box
	/** the machines in the box (10 px in from its edges) */
	let shown: number[] = [];
	let mAt: number[][] = [];
	let mScale: number[] = [];
	/** each machine's widest ring that stays inside the frame, m */
	let mRad: number[] = [];
	/** the grains: for each shown machine, a few, each with its start, its spread and its lift */
	type Grain = { m: number; at: number; dx: number; dz: number; lift: number; r: number };
	let grains: Grain[] = [];
	/** the present's place in the box, the scale there, a line width there */
	let now = [0, 0];
	let lw = 1.5;
	let floorsAt: number[][] = [];
	/** whether the present (with its light) stands wholly inside the frame */
	let nowIn = false;
	/** each shown machine's decision path in the box: up from the present, over the roofs, down to it (ARC points) */
	const ARC = 16;
	let arcs: Float32Array[] = [];
	/** whether a box point stands inside the frame, `m` px in from its edges */
	const inb = (x: number, y: number, m: number) => !!view && x >= m && y >= m && x <= view.W - m && y <= view.H - m;
	/** whether the point (x, y, z) of the scene stands in the box, `m` px in */
	const sees = (ln: Lens, x: number, y: number, z: number, m: number) => {
		P3[0] = x;
		P3[1] = y;
		P3[2] = z;
		ln.at(P3, r);
		return inb(r[0], r[1], m);
	};
	/** the hour's length and the heights: the most that keeps the chart whole in the box, its feet first */
	const fitChart = (ln: Lens) => {
		const feet = () => {
			for (let u = -PAST - 1; u <= AHEAD; u++) if (!sees(ln, alongX(u), 0, alongZ(u), 4)) return false;
			return true;
		};
		const tops = () => {
			// the present with its light; the measured stalks; the band's top at its widest
			P3[0] = alongX(0);
			P3[1] = yOf(1);
			P3[2] = alongZ(0);
			ln.at(P3, r);
			const lwAt = clamp(0.16 * ln.scale(r[2]), 1.3, 3);
			if (!inb(r[0], r[1], 16 * lwAt * 1.2 + 2)) return false;
			for (let u = -PAST - 1; u < 0; u++) if (!sees(ln, alongX(u), yOf(1), alongZ(u), 6)) return false;
			for (let u = 1; u <= AHEAD; u++) if (!sees(ln, alongX(u), yOf(1.2), alongZ(u), 4)) return false;
			return true;
		};
		const axes = AXES[frame];
		for (let x = 0; x < axes.length; x++) {
			ax = axes[x];
			for (let a = 0; a < LENGTHS.length; a++) {
				ds = DS * LENGTHS[a];
				if (!feet()) continue;
				for (let b = 0; b < HEIGHTS.length; b++) {
					hk = HEIGHTS[b];
					if (tops()) return;
				}
			}
		}
		// nothing stands whole: the first axis at its smallest (the parts outside are left out as they are drawn)
		ax = axes[0];
		ds = DS * LENGTHS[LENGTHS.length - 1];
		hk = HEIGHTS[HEIGHTS.length - 1];
	};
	const layout = (v: View, ln: Lens) => {
		fitChart(ln);
		shown = [];
		mAt = [];
		mScale = [];
		mRad = [];
		for (let i = 0; i < MACHINES.length; i++) {
			const m = MACHINES[i];
			ln.at(m.p, q);
			mAt[i] = [q[0], q[1]];
			mScale[i] = ln.scale(q[2]);
			// shown only if its light and a ring round it (as drawn, with its stroke) stay inside the frame:
			// the widest of 6, 4.5 or 3 m that does
			const sc = mScale[i];
			const lit = inb(q[0], q[1], Math.max(10, clamp(0.9 * sc, 5, 22) + 2));
			const pad = 2 + clamp(0.12 * sc, 0.8, 2.2);
			mRad[i] = 0;
			for (let w = 6; lit && w >= 3; w -= 1.5) {
				let ok = true;
				for (let s = 0; ok && s < 24; s++) {
					const th = (s / 24) * Math.PI * 2;
					ok = sees(ln, m.p[0] + w * Math.cos(th), m.roof + 0.2, m.p[2] + w * Math.sin(th), pad);
				}
				if (ok) {
					mRad[i] = w;
					break;
				}
			}
			if (mRad[i] > 0) shown.push(i);
		}
		const rand = seeded(42);
		grains = [];
		for (const m of shown)
			for (let k = 0; k < 9; k++)
				grains.push({ m, at: 0.05 + 0.5 * rand(), dx: (rand() - 0.5) * 7, dz: (rand() - 0.5) * 7, lift: 8 + 10 * rand(), r: 0.6 + 0.6 * rand() });
		// the present: the reading measured at this hour, as its stalk shows it
		const p0 = [alongX(0), yOf(measured(hour)), alongZ(0)];
		ln.at(p0, q);
		now = [q[0], q[1]];
		lw = clamp(0.16 * ln.scale(q[2]), 1.3, 3);
		nowIn = inb(now[0], now[1], 16 * lw * 1.2 + 2);
		// the decisions' paths: a curve through the air from the present over the roofs to each machine,
		// as high as the box allows (straight if no curve fits)
		const P = [0, 0, 0];
		arcs = MACHINES.map((m) => {
			const out = new Float32Array(ARC * 2);
			for (const lift of [12, 6, 0]) {
				const c = [(p0[0] + m.p[0]) / 2, Math.max(p0[1], m.p[1]) + lift, (p0[2] + m.p[2]) / 2];
				let ok = true;
				for (let k = 0; k < ARC; k++) {
					const u = k / (ARC - 1);
					const a = (1 - u) * (1 - u);
					const b = 2 * u * (1 - u);
					const d = u * u;
					for (let j = 0; j < 3; j++) P[j] = a * p0[j] + b * c[j] + d * m.p[j];
					ln.at(P, r);
					out[2 * k] = r[0];
					out[2 * k + 1] = r[1];
					if (!inb(r[0], r[1], 3)) ok = false;
				}
				if (ok) break;
			}
			return out;
		});
		floorsAt = [];
		for (let f = 0; f < CUT.floors.length - 1; f++) {
			const y0 = CUT.floors[f] + 0.15;
			const y1 = CUT.floors[f + 1] - 0.45;
			const pts: number[] = [];
			for (const p of [
				[CUT.x0, y0, 0],
				[CUT.x1, y0, 0],
				[CUT.x1, y1, 0],
				[CUT.x0, y1, 0]
			]) {
				ln.at(p, q);
				pts.push(q[0], q[1]);
			}
			// a floor only where the frame holds it whole
			let ok = true;
			for (let k = 0; k < 8; k += 2) ok = ok && inb(pts[k], pts[k + 1], 2);
			if (ok) floorsAt.push(pts);
		}
	};

	// ---------------------------------------------------------------- the load in the plaza
	/** the load at a step from the present (−PAST … AHEAD), measured behind it and forecast ahead */
	const measured = (h: number) => clamp(shape(h) + noise(h), 0.05, 1);
	const P3 = [0, 0, 0];
	/** P3's place on the paving `u` hours from the present */
	const along = (u: number) => {
		P3[0] = alongX(u);
		P3[2] = alongZ(u);
	};
	/** the stalks, the measured line, the present and the band, drawn into one depth's range */
	const curtain = (c: CanvasRenderingContext2D, ln: Lens, bin: number, slide: number, unroll: number, swell: number, grow: number, bandA: number) => {
		let any = false;
		// the stalks of the hours measured, and the present's (brighter), which grows as its reading comes in;
		// the oldest goes out at the near end as the hours step
		c.lineCap = 'round';
		for (let i = -PAST; i <= 0; i++) {
			const a = i === -PAST ? 1 - ease(slide) : 1;
			const g = i === 0 ? grow : 1;
			if (a < 0.02 || g < 0.02) continue;
			P3[1] = 0;
			along((i - slide));
			ln.at(P3, q);
			if (binOf(q[2]) !== bin) continue;
			any = true;
			P3[1] = yOf(measured(hour + i)) * g;
			ln.at(P3, r);
			const sc = ln.scale(q[2]);
			// a stalk only where the frame holds it whole, its foot and its grain
			if (!inb(q[0], q[1], 3) || !inb(r[0], r[1], 6)) continue;
			c.strokeStyle = INK;
			c.globalAlpha = (i === 0 ? 0.9 : 0.62) * a;
			c.lineWidth = clamp((i === 0 ? 0.24 : 0.15) * sc, 1.6, i === 0 ? 3.6 : 2.6);
			c.beginPath();
			c.moveTo(q[0], q[1]);
			c.lineTo(r[0], r[1]);
			c.stroke();
			// the reading's grain at the top
			c.fillStyle = INK;
			c.globalAlpha = 0.9 * a * g;
			c.beginPath();
			c.arc(r[0], r[1], clamp(0.22 * sc, 1.8, 4) * (i === 0 ? 1 + 0.5 * swell : 1), 0, Math.PI * 2);
			c.fill();
		}
		// the measured line through the stalks' tops, piece by piece (each piece in its own depth range)
		c.strokeStyle = INK;
		c.lineWidth = lw * 1.1;
		for (let i = -PAST; i < 0; i++) {
			const a = (i === -PAST ? 1 - ease(slide) : 1) * (i === -1 ? grow : 1);
			if (a < 0.02) continue;
			const za = (i - slide);
			const zb = (i + 1 - slide);
			along((za + zb) / 2);
			P3[1] = 0;
			ln.at(P3, q);
			if (binOf(q[2]) !== bin) continue;
			any = true;
			c.globalAlpha = 0.85 * a;
			P3[1] = yOf(measured(hour + i));
			along(za);
			ln.at(P3, q);
			// the piece into the present reaches its stalk's top as it grows
			P3[1] = yOf(measured(hour + i + 1)) * (i === -1 ? grow : 1);
			along(zb);
			ln.at(P3, r);
			if (!inb(q[0], q[1], 3) || !inb(r[0], r[1], 3)) continue;
			c.beginPath();
			c.moveTo(q[0], q[1]);
			c.lineTo(r[0], r[1]);
			c.stroke();
		}
		// the hours' line on the paving under them, the stalks' feet on it, out under the band into the haze
		c.lineWidth = lw * 0.7;
		for (let i = -PAST; i < AHEAD; i++) {
			const za = (i - slide);
			const zb = (i + 1 - slide);
			P3[1] = 0;
			along((za + zb) / 2);
			ln.at(P3, q);
			if (binOf(q[2]) !== bin) continue;
			along(za);
			ln.at(P3, q);
			along(zb);
			ln.at(P3, r);
			if (!inb(q[0], q[1], 3) || !inb(r[0], r[1], 3)) continue;
			any = true;
			c.globalAlpha = (i === -PAST ? 1 - ease(slide) : 1) * 0.42 * (1 - 0.7 * clamp(i / AHEAD));
			c.beginPath();
			c.moveTo(q[0], q[1]);
			c.lineTo(r[0], r[1]);
			c.stroke();
		}
		if (bandA < 0.02) return any;
		// the band ahead, as quads between hours, unrolled as far as `unroll` (0–1 of the hours ahead)
		const reach = unroll * AHEAD;
		for (let i = 0; i < AHEAD; i++) {
			if (i >= reach) break;
			const k1 = Math.min(i + 1, reach);
			const za = (i - slide);
			const zb = (k1 - slide);
			P3[1] = 0;
			along((za + zb) / 2);
			ln.at(P3, q);
			if (binOf(q[2]) !== bin) continue;
			any = true;
			const ha = hour + i;
			const hb = hour + k1;
			const ma = i === 0 ? measured(hour) : shape(ha);
			const mb = shape(hb);
			const sa = i === 0 ? 0 : spread(i);
			const sb = spread(k1);
			// the far hours dissolve into the haze
			const far = (1 - 0.75 * (i / AHEAD)) * bandA;
			const pts = quad(ln, za, zb, ma + sa, mb + sb, mb - sb, ma - sa);
			// a piece of the band only where the frame holds it whole
			if (!inb(pts[0], pts[1], 3) || !inb(pts[2], pts[3], 3) || !inb(pts[4], pts[5], 3) || !inb(pts[6], pts[7], 3)) continue;
			c.fillStyle = BAND;
			c.globalAlpha = 0.5 * far;
			c.beginPath();
			c.moveTo(pts[0], pts[1]);
			c.lineTo(pts[2], pts[3]);
			c.lineTo(pts[4], pts[5]);
			c.lineTo(pts[6], pts[7]);
			c.closePath();
			c.fill();
			// its edges, faint, and its middle
			c.strokeStyle = BLUE;
			c.lineWidth = lw * 0.6;
			c.globalAlpha = 0.55 * far;
			c.beginPath();
			c.moveTo(pts[0], pts[1]);
			c.lineTo(pts[2], pts[3]);
			c.moveTo(pts[6], pts[7]);
			c.lineTo(pts[4], pts[5]);
			c.stroke();
			P3[1] = yOf(ma);
			along(za);
			ln.at(P3, q);
			P3[1] = yOf(mb);
			along(zb);
			ln.at(P3, r);
			c.lineWidth = lw * 1.3;
			c.globalAlpha = 0.95 * far;
			c.beginPath();
			c.moveTo(q[0], q[1]);
			c.lineTo(r[0], r[1]);
			c.stroke();
		}
		return any;
	};
	const QP = [0, 0, 0, 0, 0, 0, 0, 0];
	/** four corners in the axis' plane: (za, upper a), (zb, upper b), (zb, lower b), (za, lower a), as box points */
	const corner = (ln: Lens, k: number, z: number, load: number) => {
		P3[1] = yOf(clamp(load, 0, 1.2));
		along(z);
		ln.at(P3, q);
		QP[2 * k] = q[0];
		QP[2 * k + 1] = q[1];
	};
	const quad = (ln: Lens, za: number, zb: number, ua: number, ub: number, lb: number, la: number) => {
		corner(ln, 0, za, ua);
		corner(ln, 1, zb, ub);
		corner(ln, 2, zb, lb);
		corner(ln, 3, za, la);
		return QP;
	};

	/** draw each depth's part of the load (far first), cut by what stands nearer, onto the front */
	const layered = (ln: Lens, v: View, slide: number, unroll: number, swell: number, grow: number, bandA: number) => {
		if (!scratch || !sx) return;
		for (let k = EDGES.length - 2; k >= 0; k--) {
			sx.save();
			sx.setTransform(1, 0, 0, 1, 0, 0);
			sx.clearRect(0, 0, scratch.width, scratch.height);
			sx.restore();
			sx.save();
			const any = curtain(sx, ln, k, slide, unroll, swell, grow, bandA);
			sx.restore();
			if (!any) continue;
			const m = masks[k];
			if (m) {
				sx.save();
				sx.globalCompositeOperation = 'destination-out';
				sx.imageSmoothingEnabled = true;
				sx.drawImage(m, v.ox, v.oy, v.dw, v.dh);
				sx.restore();
			}
			front.save();
			front.setTransform(1, 0, 0, 1, 0, 0);
			front.drawImage(scratch, 0, 0);
			front.restore();
		}
	};

	// ---------------------------------------------------------------- the readings, the decisions, the light
	/** a soft warm light of radius 1 at the origin, made once and drawn scaled */
	const halo = (() => {
		const g = front.createRadialGradient(0, 0, 0, 0, 0, 1);
		g.addColorStop(0, `rgba(${GLOW[0]},${GLOW[1]},${GLOW[2]},0.72)`);
		g.addColorStop(1, `rgba(${GLOW[0]},${GLOW[1]},${GLOW[2]},0)`);
		return g;
	})();
	const light = (x: number, y: number, R: number, a: number) => {
		if (a < 0.01 || R <= 0) return;
		front.save();
		front.globalAlpha = a;
		front.fillStyle = halo;
		front.translate(x, y);
		front.scale(R, R);
		front.fillRect(-1, -1, 2, 2);
		front.restore();
	};
	/** the readings rising from the machines as grains through the air to the present (k: 0–1 of their flight; dim for the still) */
	const rise = (p: number, dim: number) => {
		if (!nowIn) return;
		front.save();
		front.fillStyle = INK;
		for (let gi = 0; gi < grains.length; gi++) {
			const g = grains[gi];
			const k = dim ? g.at + 0.35 : clamp((p - g.at * (T.rise[1] - T.rise[0]) * 0.6) / ((T.rise[1] - T.rise[0]) * 0.55));
			if (!dim && (k <= 0 || k >= 1)) continue;
			const a = mAt[g.m];
			const kk = ease(clamp(k));
			// a curve up from the machine, out over its spread, and in to the present
			const u = 1 - kk;
			const cx = (a[0] + now[0]) / 2 + g.dx * mScale[g.m] * 0.3;
			const cy = Math.min(a[1], now[1]) - g.lift * mScale[g.m] * 0.35;
			const x = u * u * a[0] + 2 * u * kk * cx + kk * kk * now[0];
			const y = u * u * a[1] + 2 * u * kk * cy + kk * kk * now[1];
			front.globalAlpha = dim ? 0.32 : 0.9 * Math.sin(Math.PI * clamp(k));
			const s = clamp(g.r * 0.11 * mScale[g.m], 1.1, 2.8);
			if (!inb(x, y, 3)) continue;
			front.fillRect(x - s / 2, y - s / 2, s, s);
		}
		front.restore();
	};
	/** the present swelling as the readings come in: a soft light round it */
	const swellAt = (s: number) => {
		if (s < 0.02 || !nowIn) return;
		light(now[0], now[1], 16 * lw * (0.6 + 0.6 * s), s);
	};
	/** the decisions: a fine line grows from the present to each machine, in turn (k: 0–1), then stays a while;
	 *  its start goes with the present as the hours slide (sx, sy: how far the present has moved, px) */
	const down = (k: number, fade: number, sx: number, sy: number) => {
		if (!nowIn) return;
		front.save();
		front.strokeStyle = BLUE;
		front.lineCap = 'round';
		front.lineWidth = lw;
		const n = shown.length;
		for (let j = 0; j < n; j++) {
			const m = shown[j];
			const kk = clamp((k - (j / n) * 0.4) / 0.6);
			if (kk <= 0) continue;
			const path = arcs[m];
			if (!path) continue;
			const e = ease(kk) * (ARC - 1);
			const last = Math.floor(e);
			front.globalAlpha = 0.75 * fade;
			front.beginPath();
			front.moveTo(path[0] + sx, path[1] + sy);
			for (let k = 1; k <= last; k++) {
				const w = 1 - k / (ARC - 1);
				front.lineTo(path[2 * k] + sx * w, path[2 * k + 1] + sy * w);
			}
			if (last < ARC - 1) {
				const f = e - last;
				const w = 1 - e / (ARC - 1);
				front.lineTo(path[2 * last] + (path[2 * last + 2] - path[2 * last]) * f + sx * w, path[2 * last + 1] + (path[2 * last + 3] - path[2 * last + 1]) * f + sy * w);
			}
			front.stroke();
		}
		front.restore();
	};
	/** a ring of light on each roof the decision has reached, opening from the moment its line arrives
	 *  (p: the time in the turn, s; or all open, for the still) */
	const rings = (p: number, fade: number, all: boolean) => {
		if (!lens || fade < 0.02) return;
		front.save();
		const n = shown.length;
		for (let j = 0; j < n; j++) {
			const m = shown[j];
			const arrive = T.down[0] + ((j / n) * 0.4 + 0.6) * (T.down[1] - T.down[0]);
			const reached = all ? 1 : clamp((p - arrive) / RING);
			if (reached <= 0) continue;
			const M = MACHINES[m];
			// a ring on the roof round the machine, in perspective (opening to its widest, 3–6 m), its light warm
			const rad = mRad[m] * (0.5 + 0.5 * reached);
			front.strokeStyle = GLOW_RGB;
			front.lineWidth = clamp(0.12 * mScale[m], 0.8, 2.2);
			front.globalAlpha = 0.85 * fade * (1 - 0.5 * reached);
			front.beginPath();
			for (let s = 0; s <= 24; s++) {
				const th = (s / 24) * Math.PI * 2;
				P3[0] = M.p[0] + rad * Math.cos(th);
				P3[1] = M.roof + 0.2;
				P3[2] = M.p[2] + rad * Math.sin(th);
				lens!.at(P3, q);
				if (s === 0) front.moveTo(q[0], q[1]);
				else front.lineTo(q[0], q[1]);
			}
			front.stroke();
			// and the machine's own light
			const a = mAt[m];
			light(a[0], a[1], clamp(0.9 * mScale[m], 5, 22), fade * reached);
		}
		front.restore();
	};
	/** the cut block's floors taking the decision's cool, floor by floor from the top */
	const cool = (k: number) => {
		if (k < 0.02) return;
		front.save();
		front.fillStyle = COOLED;
		const n = floorsAt.length;
		for (let f = 0; f < n; f++) {
			const a = clamp(k * 1.6 - ((n - 1 - f) / n) * 0.6);
			if (a <= 0) continue;
			const pts = floorsAt[f];
			front.globalAlpha = 0.3 * a;
			front.beginPath();
			front.moveTo(pts[0], pts[1]);
			for (let i = 2; i < pts.length; i += 2) front.lineTo(pts[i], pts[i + 1]);
			front.closePath();
			front.fill();
		}
		front.restore();
	};

	const span = (p: number, [a, b]: readonly [number, number]) => clamp((p - a) / (b - a));

	const draw = (t: number, still: boolean) => {
		front.save();
		front.setTransform(1, 0, 0, 1, 0, 0);
		front.clearRect(0, 0, front.canvas.width, front.canvas.height);
		front.restore();
		if (!view || !lens || view.W < 2 || view.H < 2) return;
		if (still) {
			// one picture of the loop: the readings' grains on their way, faint; the present; the band whole;
			// the decisions down to every machine and their light; the floors cooled
			layered(lens, view, 0, 1, 0.5, 1, 1);
			rise(0, 1);
			down(1, 0.55, 0, 0);
			rings(0, 1, true);
			cool(0.7);
			return;
		}
		const p = ((t % CYCLE) + CYCLE) % CYCLE;
		const slide = ease(span(p, T.step));
		const unroll = ease(span(p, T.unroll));
		// the band is there from its unrolling until the hour steps on (it goes out as the hours slide)
		const bandA = p < T.unroll[0] ? 0 : 1 - ease(span(p, BAND_OUT));
		const swell = bump(p, T.swell[0], T.swell[1]);
		const grow = ease(span(p, GROW));
		layered(lens, view, slide, unroll, swell, grow, bandA);
		rise(p, 0);
		swellAt(swell);
		const d = span(p, T.down);
		const dFade = 1 - ease(span(p, DOWN_OUT));
		if (d > 0) {
			// where the present has slid to, as its stalk shows it
			let sx = 0;
			let sy = 0;
			if (slide > 0) {
				P3[1] = yOf(measured(hour));
				along(-slide);
				lens.at(P3, q);
				sx = q[0] - now[0];
				sy = q[1] - now[1];
			}
			down(d, dFade, sx, sy);
			rings(p, dFade, false);
		}
		cool(bump(p, T.cool[0], T.cool[1]));
	};

	return {
		resize(v) {
			view = v;
			lens = lensOf(CAM, CROP, v);
			const d = v.W > 0 ? front.canvas.width / v.W : 1;
			if (scratch && sx) {
				scratch.width = Math.max(1, Math.round(v.W * d));
				scratch.height = Math.max(1, Math.round(v.H * d));
				sx.setTransform(d, 0, 0, d, 0, 0);
			}
			layout(v, lens);
			draw(clock, stillShown);
		},
		frame(_t, dt) {
			if (!view || !lens) return;
			const before = Math.floor(clock / CYCLE);
			clock += dt;
			stillShown = false;
			if (Math.floor(clock / CYCLE) !== before) {
				hour += 1;
				layout(view, lens);
			}
			st.clock = clock;
			st.hour = hour;
			draw(clock, false);
		},
		still() {
			stillShown = true;
			draw(clock, true);
		}
	};
};
