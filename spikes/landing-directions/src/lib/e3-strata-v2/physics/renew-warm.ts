// The landing's ground in the evening light (`?geo=m`, scenes.ts `trialPhoto`): a house and its plot of
// ground cut by one vertical section, like an architectural section model. The cut that opens the house's
// rooms goes on down through the ground (z = 0), and a second cut opens the plot's corner (x = 0); the
// neighbourhood goes on behind into a warm haze. The heat pump stands in the plant room at the house's
// corner. From it the pipes go down 1.5 m under the lawn and along the cuts to three boreholes of a
// vertical closed loop (15 cm wide, 5–6 m apart, each with its U-tube), which go on down past the plot's
// floor (they are 100–200 m deep). Everything is drawn with the photograph's own camera (depth-cam.ts).
//
// The seasons: in summer the heat pump cools the rooms and puts their heat into the ground; in winter it
// takes it back and warms them. The fluid's temperature travels from the heat pump down the pipes as the
// season turns (a colour moving through the pipe, nothing crawling along it). The ground answers as a line
// source does (the Kelvin functions ker and kei of the distance from each borehole: the heat equation's
// periodic answer), later than the season and the later the farther, so each season's warmth or cold
// spreads out round the boreholes on the cut faces while the next one begins at the pipes. The rooms in
// the section take the season's comfort, cool in summer and warm in winter, and frost settles on the lawn
// in winter. The colours are the evening's: a low amber for warmth, a dusk blue for cold, soft-edged.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { clamp, lensOf, type Cam3, type Crop, type Lens, type V3 } from './depth-cam.js';

const CAM: Cam3 = { pos: [42, 38, 46], target: [-10, -6.5, -7], fov: 28 };
const CROP: Record<FrameId, Crop> = { L: [0, 0.06, 1, 0.81], V: [0.1, 0, 0.9, 1] };
/** the plot of ground, m: the lawn is y = 0, the section z = 0, the corner's cut x = 0 */
const PLOT = { x0: -36, y0: -26, z0: -34 };
/** the boreholes (x, z), m: one in the section, two in the corner's cut */
const HOLES: readonly (readonly [number, number])[] = [
	[-4, 0],
	[0, -4],
	[0, -9.7]
];
/** the pipes' depth under the lawn, m (the boreholes' tops) */
const TOP = -1.5;
/** the heat pump's foot in the plant room, and the riser going down from it to the pipes */
const PUMP: V3 = [-8.6, 0.32, -1.4];
const RISER: V3 = [-8.6, TOP, 0];
/** the boreholes' radius and the U-tube legs' half spacing, m; the flow and return pipes' half spacing */
const BORE = 0.075;
const LEG = 0.045;
const PAIR = 0.09;

/** a year, s; the season: +1 summer (heat into the ground), −1 winter, each held a while, then turning */
const PERIOD = 10;
const season = (t: number) => Math.tanh(3 * Math.sin((2 * Math.PI * t) / PERIOD)) / Math.tanh(3);
const ALPHA = 1e-6 * (3.156e7 / PERIOD);
const OMEGA = (2 * Math.PI) / PERIOD;
const HARM = [1, 3, 5, 7] as const;

/** ker and kei (Kelvin functions of order 0), by their series: enough for x ≤ 8, past which they are 0 here */
const kelvin = (x: number): [number, number] => {
	if (x > 8) return [0, 0];
	const h = x / 2;
	const L = Math.log(h) + 0.5772156649015329;
	let ber = 0;
	let bei = 0;
	let sk = 0;
	let si = 0;
	let phi = 0;
	let fact = 1;
	let pow = 1;
	for (let k = 0; k < 30; k++) {
		const n0 = 2 * k;
		const f0 = n0 === 0 ? 1 : fact;
		const t0 = (pow / (f0 * f0)) * (k % 2 ? -1 : 1);
		const phi0 = phi;
		const f1 = f0 * (n0 + 1);
		const phi1 = phi0 + 1 / (n0 + 1);
		const t1 = ((pow * h * h) / (f1 * f1)) * (k % 2 ? -1 : 1);
		ber += t0;
		bei += t1;
		sk += t0 * phi0;
		si += t1 * phi1;
		if (Math.abs(t0) + Math.abs(t1) < 1e-14) break;
		fact = f1 * (n0 + 2);
		phi = phi1 + 1 / (n0 + 2);
		pow *= h * h * h * h;
	}
	return [-L * ber + (Math.PI / 4) * bei + sk, -L * bei - (Math.PI / 4) * ber + si];
};
const HB = HARM.map((n) => {
	let s = 0;
	const m = 400;
	for (let i = 0; i < m; i++) {
		const th = ((i + 0.5) / m) * Math.PI;
		s += (Math.tanh(3 * Math.sin(th)) / Math.tanh(3)) * Math.sin(n * th);
	}
	return (2 / m) * s;
});
const NR = 120;
const RMAX = 16;
const radiusOf = (i: number) => BORE + RMAX * (i / (NR - 1)) ** 2;
const indexOf = (r: number) => Math.min(NR - 1, Math.sqrt(Math.max(0, r - BORE) / RMAX) * (NR - 1));
const KER = HARM.map((n) => Float64Array.from({ length: NR }, (_, i) => kelvin(radiusOf(i) * Math.sqrt((n * OMEGA) / ALPHA))[0]));
const KEI = HARM.map((n) => Float64Array.from({ length: NR }, (_, i) => kelvin(radiusOf(i) * Math.sqrt((n * OMEGA) / ALPHA))[1]));
const SCALE = (() => {
	let most = 0;
	const i = Math.round(indexOf(1.4));
	for (let s = 0; s < 40; s++) {
		const t = (s / 40) * PERIOD;
		let v = 0;
		HARM.forEach((n, h) => (v += HB[h] * (KEI[h][i] * Math.cos(n * OMEGA * t) + KER[h][i] * Math.sin(n * OMEGA * t))));
		most = Math.max(most, v);
	}
	return most;
})();
const COS = new Float64Array(HARM.length);
const SIN = new Float64Array(HARM.length);
/** the ground's change of temperature round one borehole at each radius of the table, at t, −1…1 at the scale */
const groundAt = (t: number, out: Float32Array) => {
	for (let h = 0; h < HARM.length; h++) {
		COS[h] = Math.cos(HARM[h] * OMEGA * t);
		SIN[h] = Math.sin(HARM[h] * OMEGA * t);
	}
	for (let i = 0; i < NR; i++) {
		let v = 0;
		for (let h = 0; h < HARM.length; h++) v += HB[h] * (KEI[h][i] * COS[h] + KER[h][i] * SIN[h]);
		out[i] = v / SCALE;
	}
};
const lookup = (F: Float32Array, k: number) => {
	const i = k | 0;
	return i >= NR - 1 ? F[NR - 1] : F[i] + (F[i + 1] - F[i]) * (k - i);
};
/** the lawn holds the boreholes' warmth back near the top; full from 5 m down */
const taper = (y: number) => {
	const k = clamp((-y + TOP - 0.2) / 3.5);
	return k * k * (3 - 2 * k);
};
/** the deep ground fades into the haze, as the photograph's does */
const deep = (y: number, from: number, to: number) => {
	const k = clamp((-y - from) / (to - from));
	return 1 - k * k * (3 - 2 * k);
};

/** the evening's warmth and cold: a low amber and a dusk blue */
const COOL = [92, 132, 178] as const;
const WARM = [214, 128, 64] as const;
const PALE = [240, 232, 218] as const;
/** the fluid's colour from the winter's cold through a pale neutral to the summer's warmth (21 steps, made once) */
const FLUID = Array.from({ length: 21 }, (_, i) => {
	const s = i / 10 - 1;
	const end = s < 0 ? COOL : WARM;
	const k = Math.abs(s) ** 0.75;
	return `rgb(${end.map((e, j) => Math.round(PALE[j] + (e - PALE[j]) * k)).join(',')})`;
});
const fluidOf = (s: number) => FLUID[Math.round((clamp(s, -1, 1) + 1) * 10)];
/** the rooms' comfort: the same two ends, as light in the air of the rooms (made once) */
const AIR = { warm: `rgb(${[236, 170, 96].join(',')})`, cool: `rgb(${[150, 184, 214].join(',')})` };

/** the summer's still: the warmth at the pipes inside the ring of the winter's cold, which has moved out */
const STILL = 2 * PERIOD + 1.9;
/** how long the fluid takes from the heat pump to the end of the pipes, s */
const TRAVEL = 2.2;

const seeded = (seed: number) => () => {
	seed = (seed * 1664525 + 1013904223) >>> 0;
	return seed / 4294967296;
};

type Hit = { kind: 0 | 1 | 2 | 3; p: V3 };
/** what a ray from the camera meets first: 1 the plot's lawn, 2 the section, 3 the corner's cut, 0 nothing */
const hit = (o: V3, d: readonly number[]): Hit => {
	let best = Infinity;
	let kind: Hit['kind'] = 0;
	let p: V3 = [0, 0, 0];
	let s = -o[1] / d[1];
	if (s > 0) {
		const x = o[0] + s * d[0];
		const z = o[2] + s * d[2];
		if (x >= PLOT.x0 && x <= 0 && z >= PLOT.z0 && z <= 0) {
			best = s;
			kind = 1;
			p = [x, 0, z];
		}
	}
	s = -o[2] / d[2];
	if (s > 0 && s < best) {
		const x = o[0] + s * d[0];
		const y = o[1] + s * d[1];
		if (x >= PLOT.x0 && x <= 0 && y >= PLOT.y0 && y <= 0) {
			best = s;
			kind = 2;
			p = [x, y, 0];
		}
	}
	s = -o[0] / d[0];
	if (s > 0 && s < best) {
		const z = o[2] + s * d[2];
		const y = o[1] + s * d[1];
		if (z >= PLOT.z0 && z <= 0 && y >= PLOT.y0 && y <= 0) {
			kind = 3;
			p = [0, y, z];
		}
	}
	return { kind, p };
};

/**
 * The house as the photograph shows it: walls x −19…−8, z −9…0 (the section), eaves at 6.2 m, the ridge
 * along z at 9.2 m, a little overhang. Convex: a ray meets it if it is inside all its planes somewhere ahead.
 */
const HOUSE: readonly (readonly [number, number, number, number])[] = (() => {
	const [x0, x1, eave, ridge, o] = [-19, -8, 6.2, 9.2, 0.35];
	const xm = (x0 + x1) / 2;
	const w = (x1 - x0) / 2 + o;
	const k = (ridge - eave) / w;
	return [
		[-1, 0, 0, -(x0 - o)],
		[1, 0, 0, x1 + o],
		[0, -1, 0, 0],
		[0, 0, -1, 9],
		[0, 0, 1, 0],
		[-k, 1, 0, eave - (xm - w) * k],
		[k, 1, 0, eave + (xm + w) * k]
	] as const;
})();
const inHouse = (o: V3, d: readonly number[]) => {
	let lo = 0;
	let hi = Infinity;
	for (const [nx, ny, nz, c] of HOUSE) {
		const nd = nx * d[0] + ny * d[1] + nz * d[2];
		const no = nx * o[0] + ny * o[1] + nz * o[2];
		if (Math.abs(nd) < 1e-12) {
			if (no > c) return false;
			continue;
		}
		const s = (c - no) / nd;
		if (nd > 0) hi = Math.min(hi, s);
		else lo = Math.max(lo, s);
		if (lo > hi) return false;
	}
	return true;
};

/** the rooms the section opens, in its plane (x0, x1, y0, y1, m), and the attic's triangle */
const ROOMS: readonly (readonly [number, number, number, number])[] = [
	[-18.7, -12.7, 0.32, 3.0],
	[-12.5, -8.3, 0.32, 3.0],
	[-18.7, -14.2, 3.32, 6.0],
	[-14.0, -8.3, 3.32, 6.0]
];

/** the path of the fluid: from the heat pump down the riser and along the cuts, as pieces with their distance (m) */
type Piece = { a: V3; b: V3; d0: number; d1: number };
const PIPES: Piece[] = (() => {
	const out: Piece[] = [];
	let d = 0;
	const add = (a: V3, b: V3) => {
		const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
		out.push({ a, b, d0: d, d1: d + l });
		d += l;
	};
	// along the plant room's floor to the section, then down the riser in the section
	add(PUMP, [PUMP[0], PUMP[1], 0]);
	add([PUMP[0], PUMP[1], 0], RISER);
	// along the section to the corner, round it, along the corner's cut
	add(RISER, [0, TOP, 0]);
	// to the last borehole's far leg
	add([0, TOP, 0], [0, TOP, HOLES[2][1] - LEG]);
	return out;
})();
/** the distance along the header of each borehole's top */
const HOLE_AT = HOLES.map(([x, z]) => {
	const p = PIPES[2];
	if (z === 0) return p.d0 + Math.abs(x - p.a[0]);
	return PIPES[3].d0 + Math.abs(z);
});
/** a borehole's legs are drawn to this depth (past the plot's floor, faded) */
const BOTTOM = -30;
/** but the boreholes go on down to 150 m: the U-tube's whole length, down and up, m */
const DEPTH = 150;
const LEG_LEN = 2 * (DEPTH + TOP);
/** the return header at distance `d` from the heat pump carries the fluid of the boreholes beyond it, mixed:
 *  each came out along the header, down and up its U-tube, and back along the header to `d` */
const BACK = HOLE_AT.map((_, h) => {
	let s = 0;
	let n = 0;
	for (let k = h; k < HOLE_AT.length; k++) {
		s += 2 * HOLE_AT[k] + LEG_LEN;
		n++;
	}
	return s / n;
});
const backAt = (d: number) => {
	for (let h = 0; h < HOLE_AT.length; h++) if (d <= HOLE_AT[h] + 1e-6) return BACK[h] - d;
	return BACK[HOLE_AT.length - 1] - d;
};
/** the farthest the fluid goes: out, down and up, and back to the heat pump */
const REACH = backAt(0);

/** the season goes on where it was when the stage makes a new painter on the same canvas (a turn of the screen) */
const CLOCKS = new WeakMap<HTMLCanvasElement, number>();

export const makeRenewWarm: MakePainter = ({ back, front }) => {
	let view: View | undefined;
	let lens: Lens | undefined;
	let clock = CLOCKS.get(front.canvas) ?? STILL;
	/** the canvases' device pixels per CSS pixel, read from the canvases at each resize */
	let dpr = 1;
	const F = new Float32Array(NR);
	const q = [0, 0, 0];
	const r = [0, 0, 0];
	const mid = [0, 0, 0];

	// ---------------------------------------------------------------- the cut faces' cells, the lawn's frost
	let cell = 3;
	let cw = 0;
	let ch = 0;
	let lawn = new Int32Array(0);
	let lawnA = new Float32Array(0);
	let cells = new Int32Array(0);
	let cellK = new Float32Array(0);
	let cellA = new Float32Array(0);
	const doc = typeof document !== 'undefined';
	const buf = doc ? document.createElement('canvas') : null;
	const bctx = buf?.getContext('2d');
	let data: ImageData | undefined;

	const cellsLayout = (v: View, ln: Lens) => {
		if (!buf || !bctx) return;
		cell = Math.max(2, Math.round(Math.max(v.W, v.H) / 360));
		cw = Math.max(1, Math.ceil(v.W / cell));
		ch = Math.max(1, Math.ceil(v.H / cell));
		buf.width = cw;
		buf.height = ch;
		data = bctx.createImageData(cw, ch);
		const rand = seeded(7);
		const li: number[] = [];
		const la: number[] = [];
		const idx: number[] = [];
		const ks: number[] = [];
		const as: number[] = [];
		for (let j = 0; j < ch; j++)
			for (let i = 0; i < cw; i++) {
				const d = ln.ray((i + 0.5) * cell, (j + 0.5) * cell);
				const h = hit(CAM.pos, d);
				if (h.kind === 1) {
					if (inHouse(CAM.pos, d)) continue;
					// the frost thins toward the plot's far edges, into the haze
					const far = clamp((-h.p[2] - h.p[0] - 30) / 34);
					li.push(j * cw + i);
					la.push((0.62 + 0.38 * rand()) * (1 - 0.75 * far));
					continue;
				}
				if (h.kind < 2) continue;
				const [x, y, z] = h.p;
				const a = taper(y) * deep(y, 9, 22);
				if (a <= 0.002) continue;
				idx.push(j * cw + i);
				as.push(a);
				for (const [bx, bz] of HOLES) ks.push(indexOf(Math.hypot(x - bx, z - bz)));
			}
		lawn = Int32Array.from(li);
		lawnA = Float32Array.from(la);
		cells = Int32Array.from(idx);
		cellK = Float32Array.from(ks);
		cellA = Float32Array.from(as);
	};

	/** the winter's frost on the plot's lawn, made once for the box: a pale veil and fine crystals in perspective */
	const FROST = [238, 240, 240] as const;
	const frostCv = doc ? document.createElement('canvas') : null;
	const frostLayout = (v: View, ln: Lens) => {
		const fx = frostCv?.getContext('2d');
		if (!frostCv || !fx || !buf || !bctx || !data) return;
		frostCv.width = Math.max(1, Math.round(v.W * dpr));
		frostCv.height = Math.max(1, Math.round(v.H * dpr));
		fx.setTransform(dpr, 0, 0, dpr, 0, 0);
		const px4 = data.data;
		px4.fill(0);
		for (let c = 0; c < lawn.length; c++) {
			const o = lawn[c] * 4;
			px4[o] = FROST[0];
			px4[o + 1] = FROST[1];
			px4[o + 2] = FROST[2];
			px4[o + 3] = Math.round(0.3 * lawnA[c] * 255);
		}
		bctx.putImageData(data, 0, 0);
		fx.imageSmoothingEnabled = true;
		fx.imageSmoothingQuality = 'high';
		fx.drawImage(buf, 0, 0, cw * cell, ch * cell);
		const rand = seeded(1219);
		const n = Math.round(clamp((v.W * v.H) / 30, 3000, 30000));
		fx.fillStyle = 'rgb(248,248,246)';
		for (let i = 0; i < n; i++) {
			const x = PLOT.x0 * rand();
			const z = PLOT.z0 * rand();
			ln.at([x, 0, z], q);
			if (q[0] < 0 || q[0] > v.W || q[1] < 0 || q[1] > v.H) continue;
			if (inHouse(CAM.pos, [x - CAM.pos[0], -CAM.pos[1], z - CAM.pos[2]])) continue;
			const s = clamp(0.035 * ln.scale(q[2]), 0.4, 0.9) * (0.6 + 0.5 * rand());
			fx.globalAlpha = (0.26 + 0.44 * rand()) * (1 - 0.75 * clamp((-z - x - 30) / 34));
			fx.fillRect(q[0] - s / 2, q[1] - s / 2, s, s);
		}
		fx.globalAlpha = 1;
	};
	const frost = (ctx: CanvasRenderingContext2D, t: number) => {
		const cold = clamp(-season(t - 0.6));
		if (!frostCv || cold <= 0.01) return;
		ctx.save();
		ctx.globalAlpha = cold * cold;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.drawImage(frostCv, 0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
	};

	/** the ground's warmth and cold on the cut faces, into the low-resolution buffer, then laid on `ctx` */
	const faceField = (ctx: CanvasRenderingContext2D, most: number, pow: number) => {
		if (!buf || !bctx || !data) return;
		const px4 = data.data;
		px4.fill(0);
		const n = HOLES.length;
		for (let c = 0; c < cells.length; c++) {
			let T = 0;
			for (let b = 0; b < n; b++) T += lookup(F, cellK[c * n + b]);
			const m = clamp(T, -1, 1);
			const end = m < 0 ? COOL : WARM;
			const o = cells[c] * 4;
			px4[o] = end[0];
			px4[o + 1] = end[1];
			px4[o + 2] = end[2];
			px4[o + 3] = Math.round(most * Math.abs(m) ** pow * cellA[c] * 255);
		}
		bctx.putImageData(data, 0, 0);
		ctx.save();
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(buf, 0, 0, cw * cell, ch * cell);
		ctx.restore();
	};

	// ---------------------------------------------------------------- the rooms' comfort, the heat pump
	/** the rooms' openings in the box, and their middles (made at each resize) */
	let rooms: number[][] = [];
	let attic: number[] = [];
	let pumpAt = [0, 0];
	let pumpR = 10;
	const roomsLayout = (ln: Lens) => {
		rooms = ROOMS.map(([x0, x1, y0, y1]) => {
			const pts: number[] = [];
			for (const p of [
				[x0, y0, 0],
				[x1, y0, 0],
				[x1, y1, 0],
				[x0, y1, 0]
			]) {
				ln.at(p, q);
				pts.push(q[0], q[1]);
			}
			return pts;
		});
		attic = [];
		for (const p of [
			[-18.6, 6.25, 0],
			[-8.4, 6.25, 0],
			[-13.5, 8.9, 0]
		]) {
			ln.at(p, q);
			attic.push(q[0], q[1]);
		}
		ln.at([PUMP[0], 0.8, PUMP[2]], q);
		pumpAt = [q[0], q[1]];
		pumpR = clamp(1.6 * ln.scale(q[2]), 6, 60);
	};
	/** the season's comfort in the rooms: the air cool in summer, warm in winter, a little after the heat pump */
	const comfort = (ctx: CanvasRenderingContext2D, t: number) => {
		const s = season(t - 0.9);
		const a = Math.abs(s);
		if (a < 0.02) return;
		ctx.save();
		ctx.fillStyle = s > 0 ? AIR.cool : AIR.warm;
		ctx.globalAlpha = (s > 0 ? 0.34 : 0.3) * a;
		ctx.beginPath();
		for (let k = 0; k <= rooms.length; k++) {
			const pts = k < rooms.length ? rooms[k] : attic;
			ctx.moveTo(pts[0], pts[1]);
			for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
			ctx.closePath();
		}
		ctx.fill();
		ctx.restore();
	};
	/** the heat pump at work: a soft light round it while it runs hard, in the colour of what it sends */
	let pumpGlow: CanvasGradient | undefined;
	let pumpGlowS = 2;
	const pump = (ctx: CanvasRenderingContext2D, t: number) => {
		const s = season(t);
		const a = Math.abs(s);
		if (a < 0.05) return;
		const sign = s > 0 ? 1 : -1;
		if (!pumpGlow || pumpGlowS !== sign) {
			pumpGlow = ctx.createRadialGradient(pumpAt[0], pumpAt[1], 0, pumpAt[0], pumpAt[1], pumpR);
			const c = sign > 0 ? WARM : COOL;
			pumpGlow.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},0.55)`);
			pumpGlow.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
			pumpGlowS = sign;
		}
		ctx.save();
		ctx.globalAlpha = 0.7 * a;
		ctx.fillStyle = pumpGlow;
		ctx.fillRect(pumpAt[0] - pumpR, pumpAt[1] - pumpR, 2 * pumpR, 2 * pumpR);
		ctx.restore();
	};

	// ---------------------------------------------------------------- the pipes and the boreholes
	/** the fluid's season at distance `d` along its path from the heat pump (settled: no travel) */
	const fluidAt = (t: number, d: number, settled: boolean) => season(settled ? t : t - (d / REACH) * TRAVEL);

	/** a straight piece of pipe in the scene, in `n` parts, each with its own fluid colour and strength
	 *  (`back`: the return header, whose fluid has come back from the boreholes beyond each point) */
	const piece = (ctx: CanvasRenderingContext2D, ln: Lens, a: readonly number[], b: readonly number[], d0: number, d1: number, n: number, t: number, settled: boolean, alpha: (k: number) => number, ret: number, back = false) => {
		ln.at(a, q);
		let px = q[0];
		let py = q[1];
		for (let i = 1; i <= n; i++) {
			const k = i / n;
			mid[0] = a[0] + (b[0] - a[0]) * k;
			mid[1] = a[1] + (b[1] - a[1]) * k;
			mid[2] = a[2] + (b[2] - a[2]) * k;
			ln.at(mid, r);
			const km = k - 0.5 / n;
			const al = alpha(km);
			if (al > 0.01) {
				const dk = d0 + (d1 - d0) * km;
				ctx.strokeStyle = fluidOf(ret * fluidAt(t, back ? backAt(dk) : dk, settled));
				ctx.globalAlpha = al;
				ctx.beginPath();
				ctx.moveTo(px, py);
				ctx.lineTo(r[0], r[1]);
				ctx.stroke();
			}
			px = r[0];
			py = r[1];
		}
	};
	const ONE = () => 1;
	const A0: number[] = [0, 0, 0];
	const B0: number[] = [0, 0, 0];
	const C0: number[] = [0, 0, 0];
	const SIDES = [-1, 1] as const;
	/** the drawn leg's fade with depth, for k from the top (0) to the drawn bottom (1) */
	const fade = (k: number) => deep(TOP + (BOTTOM - TOP) * k, 8, -BOTTOM);
	const groutA = (k: number) => 0.42 * fade(k);
	const legA = (k: number) => 0.95 * fade(k);
	/** the pair's offset at a piece's end: one above the other along a run, side by side down the riser */
	const offAt = (p: number, side: number, out: number[], end: 0 | 1) => {
		const { a, b } = PIPES[p];
		const o = side * PAIR;
		const v = end ? b : a;
		const vertical = a[1] !== b[1];
		out[0] = v[0] + (vertical ? o : 0);
		out[1] = v[1] + (vertical ? 0 : o);
		out[2] = v[2];
	};

	/** the boreholes (grout), their U-tubes (down with the fluid, up a little nearer the ground's own), the header pipes */
	const pipes = (ctx: CanvasRenderingContext2D, ln: Lens, t: number, settled: boolean) => {
		A0[0] = -4;
		A0[1] = -6;
		A0[2] = 0;
		const sc = ln.scale(ln.at(A0, q)[2]);
		ctx.save();
		ctx.lineCap = 'butt';
		for (let h = 0; h < HOLES.length; h++) {
			const bx = HOLES[h][0];
			const bz = HOLES[h][1];
			// the borehole: grout, pale, 15 cm, a little light on its sunny side
			ctx.strokeStyle = 'rgb(236,228,214)';
			ctx.lineWidth = Math.max(1.2, 2 * BORE * sc);
			A0[0] = bx;
			A0[1] = TOP;
			A0[2] = bz;
			B0[0] = bx;
			B0[1] = BOTTOM;
			B0[2] = bz;
			piece(ctx, ln, A0, B0, 0, 0, 12, t, true, groutA, 0);
			// the U-tube: the leg going down carries the house's fluid from the flow pipe; the leg coming up
			// has given it to the ground and joins the return pipe (the pair lies one above the other)
			const along = bz === 0;
			ctx.lineWidth = Math.max(0.8, 0.034 * sc);
			const d0 = HOLE_AT[h];
			const drawn = TOP - BOTTOM;
			for (let u = 0; u < 2; u++) {
				const sgn = SIDES[u];
				A0[0] = bx + (along ? sgn * LEG : 0);
				A0[2] = bz + (along ? 0 : sgn * LEG);
				B0[0] = A0[0];
				B0[2] = A0[2];
				A0[1] = TOP + SIDES[u] * PAIR;
				B0[1] = BOTTOM;
				// down: from the top; up: the fluid has been down to the U-tube's foot and is coming back
				const s0 = u ? d0 + LEG_LEN : d0;
				const s1 = u ? d0 + LEG_LEN - drawn : d0 + drawn;
				piece(ctx, ln, A0, B0, s0, s1, 12, t, settled, legA, u ? 0.6 : 1);
			}
		}
		// the header: a flow and a return pipe side by side, from the heat pump to the last borehole,
		// the return's fluid coming back toward the heat pump
		ctx.lineCap = 'round';
		ctx.lineWidth = Math.max(0.9, 0.05 * sc);
		for (let u = 0; u < 2; u++) {
			const side = SIDES[u];
			const back = u === 1;
			for (let p = 0; p < PIPES.length; p++) {
				const { d0, d1 } = PIPES[p];
				const n = Math.max(2, Math.round((d1 - d0) / 0.8));
				offAt(p, side, A0, 0);
				offAt(p, side, B0, 1);
				piece(ctx, ln, A0, B0, d0, d1, n, t, settled, ONE, back ? 0.6 : 1, back);
				// the elbow into the next run, where the pair turns from one above the other to side by side
				if (p + 1 < PIPES.length) {
					offAt(p + 1, side, C0, 0);
					if (C0[0] !== B0[0] || C0[1] !== B0[1] || C0[2] !== B0[2]) piece(ctx, ln, B0, C0, d1, d1, 1, t, settled, ONE, back ? 0.6 : 1, back);
				}
			}
		}
		ctx.restore();
	};

	/** the band at the box's foot where the drawing fades out (made once for the box) */
	const RIM = 0.07;
	let rim: CanvasGradient | undefined;
	/** and the narrow bands at its other three edges, so a field on the photo's faces never ends hard at the box (px) */
	let side = 0;
	let rimL: CanvasGradient | undefined;
	let rimR: CanvasGradient | undefined;
	let rimT: CanvasGradient | undefined;

	const clear = (ctx: CanvasRenderingContext2D) => {
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
	};
	const draw = (t: number, settled: boolean) => {
		clear(back);
		clear(front);
		if (!view || !lens || view.W < 2 || view.H < 2) return;
		groundAt(t, F);
		frost(front, t);
		faceField(front, 0.6, 0.8);
		comfort(front, t);
		pump(front, t);
		pipes(front, lens, t, settled);
		if (rim) {
			front.save();
			front.globalCompositeOperation = 'destination-out';
			front.fillStyle = rim;
			front.fillRect(0, view.H - RIM * view.H, view.W, RIM * view.H + 1);
			if (rimL && rimR && rimT) {
				front.fillStyle = rimL;
				front.fillRect(0, 0, side, view.H);
				front.fillStyle = rimR;
				front.fillRect(view.W - side, 0, side, view.H);
				front.fillStyle = rimT;
				front.fillRect(0, 0, view.W, side);
			}
			front.restore();
		}
	};

	return {
		resize(v) {
			view = v;
			lens = lensOf(CAM, CROP, v);
			dpr = v.W > 0 ? front.canvas.width / v.W : 1;
			pumpGlow = undefined;
			cellsLayout(v, lens);
			frostLayout(v, lens);
			roomsLayout(lens);
			rim = front.createLinearGradient(0, v.H - RIM * v.H, 0, v.H);
			rim.addColorStop(0, 'rgba(0,0,0,0)');
			rim.addColorStop(0.8, 'rgba(0,0,0,1)');
			side = Math.max(6, Math.min(24, 0.03 * Math.min(v.W, v.H)));
			const edge = (x0: number, y0: number, x1: number, y1: number) => {
				const g = front.createLinearGradient(x0, y0, x1, y1);
				g.addColorStop(0, 'rgba(0,0,0,1)');
				g.addColorStop(0.3, 'rgba(0,0,0,1)');
				g.addColorStop(1, 'rgba(0,0,0,0)');
				return g;
			};
			rimL = edge(0, 0, side, 0);
			rimR = edge(v.W, 0, v.W - side, 0);
			rimT = edge(0, 0, 0, side);
			draw(clock, false);
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			CLOCKS.set(front.canvas, clock);
			draw(clock, false);
		},
		still() {
			draw(clock, true);
		}
	};
};
