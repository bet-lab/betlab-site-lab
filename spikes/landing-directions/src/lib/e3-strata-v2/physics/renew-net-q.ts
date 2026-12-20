// The landing's ground as a neighbourhood, re-shot (`?geo=q`, scenes.ts `trialPhoto`): the same idea as
// `?geo=o` (renew-net-o.ts) in the sibling scenes' photograph: a pale overcast day, bright concrete and white
// render, a cool blue-grey, a 45 mm lens with straight verticals, the camera no higher than the `ai` scene's.
// A small block of a Korean city neighbourhood, its ground cut along the street (z = 0) and along the corner
// (x = 0) like a section model, the cuts going on down and out of the picture. Along the street stand two
// small houses, behind them a low block of flats, at the corner a park, and on the corner's cut an office
// opened like a section, its basement plant room in view. Everything is drawn with the photograph's own
// camera (depth-cam.ts); the photograph was made from a clay render of the same camera at 4:3 and 4:5.
//
// The network, as in o: one pair of pipes, a warm one over a cool one, runs 2.3–2.9 m under the street along
// the cut and round the corner into the office's plant room (a low-temperature network: every building has
// its own heat pump and takes heat from it or gives heat to it). Under the park a field of boreholes (15 cm,
// 5.5 m apart, 100–200 m deep, each with its U-tube) holds the network's balance.
// - The office cools its floors all year and gives their heat to the network, more in summer.
// - The houses and the flats take heat, little in summer (hot water) and much in winter. Their roofs'
//   solar thermal collectors give heat, mostly in summer. The office's photovoltaic roof sends electricity
//   down to its heat pump (a graphite hairline that strengthens briefly, not a colour of heat).
// - The heat carried at each point of the pipes is the sum of what the buildings on one side give and take;
//   the pipes show it as their strength, so the stretch between a building that gives and one that takes
//   is the strongest.
// - The boreholes' ground answers the field's own year as a line source does (Kelvin ker and kei), later
//   than the season and the later the farther.
// The drawing is restrained, to sit in the photograph: hairlines with no glow and no body, pale washes,
// fine grain; the photograph's own cool blue-grey for cold and structure and one muted clay accent for heat.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { clamp, lensOf, type Cam3, type Crop, type Lens, type V3 } from './depth-cam.js';

const CAM: Cam3 = { pos: [74, 36, 66], target: [-24, 1, -28], fov: 36 };
/** the clay render was square; the photographs are its 4:3 and 4:5 frames */
const CROP: Record<FrameId, Crop> = { L: [0, 0.125, 1, 0.875], V: [0.1, 0, 0.9, 1] };
/** the network's pair under the street: the warm pipe over the cool one, m — deep enough to read in the cut's
 *  soil rather than along its grass edge */
const YW = -2.3;
const YC = -2.9;
/** the borehole field under the park (x, z), m: a row in each cut and a grid between them */
const ROW = [-6, -11.5, -17] as const;
const HOLES: readonly (readonly [number, number])[] = [
	...ROW.map((x) => [x, 0] as const),
	...ROW.map((z) => [0, z] as const),
	...ROW.flatMap((x) => ROW.map((z) => [x, z] as const))
];
/** the holes in the cuts, drawn (the first six) */
const SHOWN = 6;
/** the holes' tops, at the cool pipe they hang from */
const TOP = YC;
const BORE = 0.075;
const LEG = 0.05;
/** the office's basement, which the corner's cut opens (no ground there) */
const BASE = { y: -4.6, z0: -56, z1: -28 };
/** the office's heat pump (its top, at the cut) and the electricity's way down from the roof to it (down the
 *  middle bay, clear of the columns, and inside the narrowest frames) */
const PUMP: V3 = [-1.0, -2.7, -34.5];
const WIRE: readonly V3[] = [
	[-0.25, 15.3, -40.5],
	[-0.25, -4.1, -40.5],
	[-0.25, -4.1, -36.4],
	[-1.0, -3.4, -36.2]
];
/** the office's floors in the cut (y0, y1), m, and its plan in the cut */
const FLOORS: readonly (readonly [number, number])[] = [
	[0.05, 3.5],
	[3.9, 7.4],
	[7.75, 11.25],
	[11.6, 15.1]
];
/** the roofs: x0, x1, z0, z1, height, and what they carry (true: solar thermal, false: photovoltaic) */
const ROOFS: readonly (readonly [number, number, number, number, number, boolean])[] = [
	[-38, -26, -22, -11, 7.4, true],
	[-54, -42, -23, -11, 6.8, true],
	[-72, -50, -60, -32, 10.5, false],
	[-48, -32, -60, -32, 10.5, true],
	[-22, 0, -56, -28, 15.5, false]
];
/** the park's lawn (frost in winter), less the playground */
const LAWN = { x0: -20, x1: -0.2, z0: -23, z1: -0.2 };
const PLAY = { x0: -13.9, x1: -5.1, z0: -15.9, z1: -6.1 };

/** the main's path from the street's far end to the office's heat pump, as pieces with their distance (m) */
type Piece = { a: V3; b: V3; d0: number; d1: number };
const FAR = -130;
const PIPES: Piece[] = (() => {
	const out: Piece[] = [];
	let d = 0;
	const add = (a: V3, b: V3) => {
		const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
		out.push({ a, b, d0: d, d1: d + l });
		d += l;
	};
	add([FAR, 0, 0], [0, 0, 0]);
	add([0, 0, 0], [0, 0, BASE.z1]);
	add([0, 0, BASE.z1], [0, 0, PUMP[2] + 1.2]);
	return out;
})();
/** a point's distance along the main: on the street's cut by x, on the corner's by z */
const along = (x: number, z: number) => (z === 0 ? x - FAR : -FAR - z);

/** a year, s */
const PERIOD = 24;
const OMEGA = (2 * Math.PI) / PERIOD;
const summerOf = (t: number) => Math.max(0, Math.sin(OMEGA * t));
const winterOf = (t: number) => Math.max(0, -Math.sin(OMEGA * t));

/**
 * The buildings on the network: where their branch leaves it (x on the street's cut), how much heat they
 * take (in winter and the rest of the year) and how much their solar thermal roof gives. The two beyond
 * the picture's houses stand for the street going on.
 */
type Node = { x: number; take: number; sun: number; house: number; reach: number };
/** reach: where the drawn branch ends (z, m) — at the building's front, or short for the two beyond */
const NODES: readonly Node[] = [
	{ x: -112, take: 0.8, sun: 0.5, house: -1, reach: -3.2 },
	{ x: -92, take: 0.8, sun: 0.5, house: -1, reach: -3.2 },
	{ x: -48, take: 1, sun: 1, house: 1, reach: -10.8 },
	{ x: -40, take: 2.2, sun: 1, house: -1, reach: -31.8 },
	{ x: -32, take: 1, sun: 1, house: 0, reach: -10.8 }
];
const takeOf = (t: number) => 0.15 + winterOf(t);
const sunOf = (t: number) => 0.05 + 0.75 * summerOf(t) ** 0.8;
const officeOf = (t: number) => 0.7 + 0.5 * summerOf(t);
const pvOf = (t: number) => 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(OMEGA * t));
/** the solar thermal's scale, so the field is given over the year as much as it gives back */
const SUN_K = (() => {
	let take = 0;
	let sun = 0;
	let office = 0;
	const m = 720;
	for (let i = 0; i < m; i++) {
		const t = ((i + 0.5) / m) * PERIOD;
		for (const n of NODES) {
			take += n.take * takeOf(t);
			sun += n.sun * sunOf(t);
		}
		office += officeOf(t);
	}
	return (take - office) / sun;
})();
/** what each building gives the network at t (+) or takes from it (−), the office last; the field balances */
const giveAt = (t: number, out: Float64Array) => {
	let sum = 0;
	for (let i = 0; i < NODES.length; i++) {
		const n = NODES[i];
		out[i] = SUN_K * n.sun * sunOf(t) - n.take * takeOf(t);
		sum += out[i];
	}
	out[NODES.length] = officeOf(t);
	sum += out[NODES.length];
	return -sum;
};
const NN = NODES.length + 1;
const NODE_AT = Float64Array.from([...NODES.map((n) => n.x - FAR), PIPES[2].d1]);
const FIELD_AT = Float64Array.from(HOLES.slice(0, SHOWN).map(([x, z]) => along(x, z)));

/** what the field is given (the network's excess: the negative of what it gives) over the year, as a series
 *  (a_n cos + b_n sin), n = 1…5; its mean is 0 by SUN_K */
const HARM = [1, 2, 3, 4, 5] as const;
const AB = (() => {
	const g = new Float64Array(NN);
	const m = 720;
	const a = HARM.map(() => 0);
	const b = HARM.map(() => 0);
	for (let i = 0; i < m; i++) {
		const t = ((i + 0.5) / m) * PERIOD;
		const f = -giveAt(t, g);
		HARM.forEach((n, h) => {
			a[h] += (2 / m) * f * Math.cos(n * OMEGA * t);
			b[h] += (2 / m) * f * Math.sin(n * OMEGA * t);
		});
	}
	return { a, b };
})();
/** the field's most, for the strength of its legs */
const FIELD_MOST = (() => {
	const g = new Float64Array(NN);
	let most = 0;
	for (let i = 0; i < 240; i++) most = Math.max(most, Math.abs(giveAt((i / 240) * PERIOD, g)));
	return most;
})();
/** the most heat any point of the main carries over the year */
const FLOW_MOST = (() => {
	const g = new Float64Array(NN);
	let most = 0;
	for (let i = 0; i < 240; i++) {
		const t = (i / 240) * PERIOD;
		const f = giveAt(t, g);
		for (let s = 0; s < PIPES[2].d1; s += 1) {
			let F = 0;
			for (let k = 0; k < NN; k++) if (NODE_AT[k] < s) F += g[k];
			for (let k = 0; k < SHOWN; k++) if (FIELD_AT[k] < s) F += f / SHOWN;
			most = Math.max(most, Math.abs(F));
		}
	}
	return most;
})();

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
/** the ground's diffusivity with a year made `PERIOD` seconds, m²/s */
const ALPHA = 1e-6 * (3.156e7 / PERIOD);
const NR = 120;
const RMAX = 14;
const radiusOf = (i: number) => BORE + RMAX * (i / (NR - 1)) ** 2;
const indexOf = (r: number) => Math.min(NR - 1, Math.sqrt(Math.max(0, r - BORE) / RMAX) * (NR - 1));
const KER = HARM.map((n) => Float64Array.from({ length: NR }, (_, i) => kelvin(radiusOf(i) * Math.sqrt((n * OMEGA) / ALPHA))[0]));
const KEI = HARM.map((n) => Float64Array.from({ length: NR }, (_, i) => kelvin(radiusOf(i) * Math.sqrt((n * OMEGA) / ALPHA))[1]));
/** one hole's answer at radius index i and time t, unscaled: sin → kei cos + ker sin, cos → ker cos − kei sin */
const answer = (i: number, t: number) => {
	let v = 0;
	HARM.forEach((n, h) => {
		const c = Math.cos(n * OMEGA * t);
		const s = Math.sin(n * OMEGA * t);
		v += AB.b[h] * (KEI[h][i] * c + KER[h][i] * s) + AB.a[h] * (KER[h][i] * c - KEI[h][i] * s);
	});
	return v;
};
/** the scale: the most of the field's answer 1.2 m from a hole in the cut, the row's three holes together */
const SCALE = (() => {
	let most = 0;
	const ks = [1.2, 5.5 - 1.2, 11 - 1.2, 5.5 + 1.2].map((r) => Math.round(indexOf(r)));
	for (let s = 0; s < 96; s++) {
		const t = (s / 96) * PERIOD;
		let v = 0;
		for (const k of ks) v += answer(k, t);
		most = Math.max(most, Math.abs(v));
	}
	return most || 1;
})();
const COS = new Float64Array(HARM.length);
const SIN = new Float64Array(HARM.length);
/** the ground's change of temperature round one hole at each radius of the table, at t (scaled) */
const groundAt = (t: number, out: Float32Array) => {
	for (let h = 0; h < HARM.length; h++) {
		COS[h] = Math.cos(HARM[h] * OMEGA * t);
		SIN[h] = Math.sin(HARM[h] * OMEGA * t);
	}
	for (let i = 0; i < NR; i++) {
		let v = 0;
		for (let h = 0; h < HARM.length; h++) v += AB.b[h] * (KEI[h][i] * COS[h] + KER[h][i] * SIN[h]) + AB.a[h] * (KER[h][i] * COS[h] - KEI[h][i] * SIN[h]);
		out[i] = v / SCALE;
	}
};
const lookup = (F: Float32Array, k: number) => {
	const i = k | 0;
	return i >= NR - 1 ? F[NR - 1] : F[i] + (F[i + 1] - F[i]) * (k - i);
};
/** the ground near the top holds the holes' warmth back; full from about 6.6 m down (3.5 m below the holes' tops) */
const taper = (y: number) => {
	const k = clamp((-y + TOP - 0.2) / 3.5);
	return k * k * (3 - 2 * k);
};
/** the deep ground fades out, as the drawing does toward the picture's foot */
const deep = (y: number, from: number, to: number) => {
	const k = clamp((-y - from) / (to - from));
	return 1 - k * k * (3 - 2 * k);
};

/** the photograph's cool blue-grey for cold, and one muted clay accent for warmth (lighter than the soil) */
const COOL = [92, 122, 150] as const;
const WARM = [206, 150, 112] as const;
const rgb = (c: readonly number[]) => `rgb(${c[0]},${c[1]},${c[2]})`;
const rgba = (c: readonly number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const WARM_S = rgb(WARM);
const COOL_S = rgb(COOL);
const AIR_COOL = 'rgb(176,198,216)';
/** the electricity: a graphite hairline (neither heat nor cold), which reads on the pale concrete */
const WIRE_S = 'rgb(58,68,80)';
const CASE_S = 'rgb(240,243,246)';
const GROUT_S = 'rgb(222,222,218)';

/** the still: early winter, the summer's heat still round the boreholes as the winter begins to take it back */
const STILL = 2 * PERIOD + 0.7 * PERIOD;

type Hit = { kind: 0 | 1 | 2 | 3; p: V3 };
/** what a ray from the camera meets first: 1 the ground's top, 2 the street's cut, 3 the corner's cut, 0 nothing */
const hit = (o: V3, d: readonly number[]): Hit => {
	let best = Infinity;
	let kind: Hit['kind'] = 0;
	let p: V3 = [0, 0, 0];
	let s = -o[1] / d[1];
	if (s > 0) {
		const x = o[0] + s * d[0];
		const z = o[2] + s * d[2];
		if (x <= 0 && z <= 0) {
			best = s;
			kind = 1;
			p = [x, 0, z];
		}
	}
	s = -o[2] / d[2];
	if (s > 0 && s < best) {
		const x = o[0] + s * d[0];
		const y = o[1] + s * d[1];
		if (x <= 0 && y <= 0) {
			best = s;
			kind = 2;
			p = [x, y, 0];
		}
	}
	s = -o[0] / d[0];
	if (s > 0 && s < best) {
		const z = o[2] + s * d[2];
		const y = o[1] + s * d[1];
		if (z <= 0 && y <= 0) {
			kind = 3;
			p = [0, y, z];
		}
	}
	return { kind, p };
};

/** the convex outline of points on screen (monotone chain), as a flat list */
const hullOf = (pts: number[][]): number[] => {
	const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const lower: number[][] = [];
	for (const q of p) {
		while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
		lower.push(q);
	}
	const upper: number[][] = [];
	for (const q of p.reverse()) {
		while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
		upper.push(q);
	}
	return [...lower.slice(0, -1), ...upper.slice(0, -1)].flat();
};

const seeded = (seed: number) => () => {
	seed = (seed * 1664525 + 1013904223) >>> 0;
	return seed / 4294967296;
};

/** the year goes on where it was when the stage makes a new painter on the same canvas (a turn of the screen) */
const CLOCKS = new WeakMap<HTMLCanvasElement, number>();

export const makeRenewNetQ: MakePainter = ({ back, front }) => {
	let view: View | undefined;
	let lens: Lens | undefined;
	let clock = CLOCKS.get(front.canvas) ?? STILL;
	let dpr = 1;
	const F = new Float32Array(NR);
	const give = new Float64Array(NN);
	let field = 0;
	const q = [0, 0, 0];
	const r = [0, 0, 0];
	const mid = [0, 0, 0];
	const A0 = [0, 0, 0];
	const B0 = [0, 0, 0];

	// ---------------------------------------------------------------- the cuts' cells, the lawn's frost
	let cell = 3;
	let cw = 0;
	let ch = 0;
	let lawn = new Int32Array(0);
	let lawnA = new Float32Array(0);
	let cells = new Int32Array(0);
	/** each cell's holes in reach: their radius indices, from `cellAt[c]` to `cellAt[c + 1]` */
	let cellAt = new Int32Array(1);
	let cellK = new Float32Array(0);
	let cellA = new Float32Array(0);
	/** each cell's grain: the field is laid on the cut as a fine, uneven texture rather than a smooth glow */
	let cellG = new Float32Array(0);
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
		const at: number[] = [0];
		const ks: number[] = [];
		const as: number[] = [];
		for (let j = 0; j < ch; j++)
			for (let i = 0; i < cw; i++) {
				const d = ln.ray((i + 0.5) * cell, (j + 0.5) * cell);
				const h = hit(CAM.pos, d);
				if (h.kind === 1) {
					const [x, , z] = h.p;
					if (x < LAWN.x0 || x > LAWN.x1 || z < LAWN.z0 || z > LAWN.z1) continue;
					if (x > PLAY.x0 && x < PLAY.x1 && z > PLAY.z0 && z < PLAY.z1) continue;
					li.push(j * cw + i);
					la.push(0.62 + 0.38 * rand());
					continue;
				}
				if (h.kind < 2) continue;
				const [x, y, z] = h.p;
				if (h.kind === 3 && y > BASE.y - 0.4 && z > BASE.z0 && z < BASE.z1) continue;
				const a = taper(y) * deep(y, 12, 60);
				if (a <= 0.002) continue;
				let n = 0;
				for (const [bx, bz] of HOLES) {
					const dist = Math.hypot(x - bx, z - bz);
					if (dist >= RMAX) continue;
					ks.push(indexOf(dist));
					n++;
				}
				if (!n) continue;
				idx.push(j * cw + i);
				as.push(a);
				at.push(ks.length);
			}
		lawn = Int32Array.from(li);
		lawnA = Float32Array.from(la);
		cells = Int32Array.from(idx);
		cellAt = Int32Array.from(at);
		cellK = Float32Array.from(ks);
		cellA = Float32Array.from(as);
		const grain = seeded(31);
		cellG = Float32Array.from(as, () => 0.55 + 0.45 * grain());
	};

	/** the winter's frost on the park's lawn, made once for the box: a pale veil and fine crystals in perspective */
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
			px4[o] = 238;
			px4[o + 1] = 241;
			px4[o + 2] = 242;
			px4[o + 3] = Math.round(0.6 * lawnA[c] * 255);
		}
		bctx.putImageData(data, 0, 0);
		fx.imageSmoothingEnabled = true;
		fx.imageSmoothingQuality = 'high';
		fx.drawImage(buf, 0, 0, cw * cell, ch * cell);
		const rand = seeded(1219);
		const n = Math.round(clamp((v.W * v.H) / 60, 1500, 16000));
		fx.fillStyle = 'rgb(248,249,249)';
		for (let i = 0; i < n; i++) {
			const x = LAWN.x0 + (LAWN.x1 - LAWN.x0) * rand();
			const z = LAWN.z0 + (LAWN.z1 - LAWN.z0) * rand();
			if (x > PLAY.x0 && x < PLAY.x1 && z > PLAY.z0 && z < PLAY.z1) continue;
			ln.at([x, 0.1, z], q);
			if (q[0] < 0 || q[0] > v.W || q[1] < 0 || q[1] > v.H) continue;
			const s = clamp(0.035 * ln.scale(q[2]), 0.4, 0.9) * (0.6 + 0.5 * rand());
			fx.globalAlpha = 0.26 + 0.44 * rand();
			fx.fillRect(q[0] - s / 2, q[1] - s / 2, s, s);
		}
		fx.globalAlpha = 1;
	};
	const frost = (ctx: CanvasRenderingContext2D, t: number) => {
		const cold = clamp(winterOf(t - 1.2) * 1.4 - 0.15);
		if (!frostCv || cold <= 0.01) return;
		ctx.save();
		ctx.globalAlpha = cold ** 1.5;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.drawImage(frostCv, 0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
	};

	/** the ground's warmth and cold round the boreholes on the cuts, into the buffer, then laid on `ctx` */
	const faceField = (ctx: CanvasRenderingContext2D, most: number, pow: number) => {
		if (!buf || !bctx || !data) return;
		const px4 = data.data;
		px4.fill(0);
		for (let c = 0; c < cells.length; c++) {
			let T = 0;
			for (let k = cellAt[c]; k < cellAt[c + 1]; k++) T += lookup(F, cellK[k]);
			const m = clamp(T, -1, 1);
			const end = m < 0 ? COOL : WARM;
			const o = cells[c] * 4;
			px4[o] = end[0];
			px4[o + 1] = end[1];
			px4[o + 2] = end[2];
			px4[o + 3] = Math.round(most * Math.abs(m) ** pow * cellA[c] * cellG[c] * 255);
		}
		bctx.putImageData(data, 0, 0);
		ctx.save();
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(buf, 0, 0, cw * cell, ch * cell);
		ctx.restore();
	};

	// ---------------------------------------------------------------- the buildings
	/** soft round lights in the box (made at each resize): the houses' entries, the roofs, the heat pump */
	type Glow = {
		x: number;
		y: number;
		rx: number;
		ry: number;
		warm?: CanvasGradient;
		cool?: CanvasGradient;
		white?: CanvasGradient;
		/** a roof's wash stays on the roof: its outline on screen, less what a nearer building hides */
		clip?: number[];
		hide?: number[];
	};
	let entries: Glow[] = [];
	let roofs: Glow[] = [];
	let pumpG: Glow | undefined;
	let floors: number[][] = [];
	let wire: number[] = [];
	const glowOf = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a: number): Glow => {
		const make = (c: readonly number[]) => {
			const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
			// a pale, nearly flat wash that fades only at its edge, not a glow
			g.addColorStop(0, rgba(c, a));
			g.addColorStop(0.6, rgba(c, a * 0.8));
			g.addColorStop(1, rgba(c, 0));
			return g;
		};
		return { x, y, rx: Math.max(1, rx), ry: Math.max(1, ry), warm: make(WARM), cool: make(COOL), white: make([250, 250, 246]) };
	};
	const layoutBuildings = (ctx: CanvasRenderingContext2D, ln: Lens) => {
		entries = NODES.filter((n) => n.house >= 0).map((n) => {
			const roof = ROOFS[n.house];
			ln.at([n.x, 1.4, roof[3] + 0.2], q);
			const s = ln.scale(q[2]);
			return glowOf(ctx, q[0], q[1], 3.2 * s, 2.3 * s, 0.42);
		});
		// the office's outline on screen (it stands in front of the flats' roofs)
		const office = ROOFS[ROOFS.length - 1];
		const corners: number[][] = [];
		for (const x of [office[0], office[1]]) for (const z of [office[2], office[3]]) for (const y of [0, office[4] + 0.9]) {
			ln.at([x, y, z], r);
			corners.push([r[0], r[1]]);
		}
		const hull = hullOf(corners);
		roofs = ROOFS.map(([x0, x1, z0, z1, h], i) => {
			ln.at([(x0 + x1) / 2, h + 0.9, (z0 + z1) / 2], q);
			const cx = q[0];
			const cy = q[1];
			// the roof's reach on screen, from all four corners (two of them alone can sit level with the middle)
			let rx = 1;
			let ry = 1;
			for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) {
				ln.at([x, h + 0.9, z], r);
				rx = Math.max(rx, Math.abs(r[0] - cx));
				ry = Math.max(ry, Math.abs(r[1] - cy));
			}
			const g = glowOf(ctx, cx, cy, rx, ry, 0.42);
			g.clip = [];
			// inside the parapet, at the collectors' height, so it does not spill onto the walls behind
			const k = 0.7;
			for (const [x, z] of [[x0 + k, z0 + k], [x1 - k, z0 + k], [x1 - k, z1 - k], [x0 + k, z1 - k]]) {
				ln.at([x, h + 0.5, z], r);
				g.clip.push(r[0], r[1]);
			}
			// the flats' roofs, behind the office
			if (i > 1 && i < ROOFS.length - 1) g.hide = hull;
			return g;
		});
		ln.at(PUMP, q);
		const s = ln.scale(q[2]);
		pumpG = glowOf(ctx, q[0], q[1] + 0.6 * s, 2.6 * s, 2.0 * s, 0.45);
		floors = FLOORS.map(([y0, y1]) => {
			const pts: number[] = [];
			for (const p of [
				[0, y0, BASE.z1 - 0.4],
				[0, y0, BASE.z0 + 0.4],
				[0, y1, BASE.z0 + 0.4],
				[0, y1, BASE.z1 - 0.4]
			]) {
				ln.at(p, q);
				pts.push(q[0], q[1]);
			}
			return pts;
		});
		wire = [];
		for (const p of WIRE) {
			ln.at(p, q);
			wire.push(q[0], q[1]);
		}
	};
	const glow = (ctx: CanvasRenderingContext2D, g: Glow, which: 'warm' | 'cool' | 'white', a: number) => {
		const grad = g[which];
		if (!grad || a < 0.01) return;
		ctx.save();
		if (g.clip) {
			ctx.beginPath();
			ctx.moveTo(g.clip[0], g.clip[1]);
			for (let i = 2; i < g.clip.length; i += 2) ctx.lineTo(g.clip[i], g.clip[i + 1]);
			ctx.closePath();
			ctx.clip();
		}
		if (g.hide) {
			ctx.beginPath();
			ctx.rect(-1e4, -1e4, 2e4, 2e4);
			ctx.moveTo(g.hide[0], g.hide[1]);
			for (let i = 2; i < g.hide.length; i += 2) ctx.lineTo(g.hide[i], g.hide[i + 1]);
			ctx.closePath();
			ctx.clip('evenodd');
		}
		ctx.globalAlpha = Math.min(1, a);
		ctx.translate(g.x, g.y);
		ctx.scale(g.rx, g.ry);
		ctx.fillStyle = grad;
		ctx.fillRect(-1, -1, 2, 2);
		ctx.restore();
	};
	/** the buildings at work: the houses' entries warm as they take heat, the solar thermal roofs warm in the sun,
	 *  the photovoltaic roofs pale, the office's floors cool and its heat pump warm as it gives their heat away */
	const buildings = (ctx: CanvasRenderingContext2D, t: number, settled: boolean) => {
		const sun = sunOf(t);
		const pv = pvOf(t);
		// the electricity's beat: a short brightening every 1.6 s, the same on the panels and down the line
		const beat = settled ? 0.6 : Math.max(0, 1 - Math.abs((((t * 0.62) % 1) + 1) % 1 - 0.15) / 0.12);
		for (let i = 0, k = 0; i < NODES.length; i++) {
			if (NODES[i].house < 0) continue;
			const took = Math.max(0, -give[i]) / 1.15;
			glow(ctx, entries[k++], 'warm', clamp(1.2 * took));
		}
		for (let i = 0; i < ROOFS.length; i++) {
			if (ROOFS[i][5]) glow(ctx, roofs[i], 'warm', clamp(sun * 1.3));
			else glow(ctx, roofs[i], 'white', (0.5 + 0.25 * beat) * pv);
		}
		// the office's floors, cooled
		const cool = 0.2 + 0.16 * summerOf(t - 0.8);
		ctx.save();
		ctx.fillStyle = AIR_COOL;
		ctx.globalAlpha = cool;
		ctx.beginPath();
		for (const pts of floors) {
			ctx.moveTo(pts[0], pts[1]);
			for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
			ctx.closePath();
		}
		ctx.fill();
		ctx.restore();
		if (pumpG) glow(ctx, pumpG, 'warm', 0.75 * clamp(give[NN - 1] / 1.2));
		// the electricity from the roof to the heat pump: a graphite hairline, strengthening briefly now and then
		ctx.save();
		ctx.lineJoin = 'round';
		ctx.lineCap = 'round';
		// a pale casing under it (no blur), so it reads on the shadowed bays as on the concrete
		ctx.beginPath();
		ctx.moveTo(wire[0], wire[1]);
		for (let i = 2; i < wire.length; i += 2) ctx.lineTo(wire[i], wire[i + 1]);
		const a = (0.62 + 0.33 * beat) * (0.65 + 0.35 * pv);
		ctx.strokeStyle = CASE_S;
		ctx.lineWidth = 3;
		ctx.globalAlpha = 0.7 * a;
		ctx.stroke();
		ctx.strokeStyle = WIRE_S;
		ctx.lineWidth = 1.3;
		ctx.globalAlpha = a;
		ctx.stroke();
		ctx.restore();
	};

	// ---------------------------------------------------------------- the network and the boreholes
	/** the heat carried past distance `d` along the main: what the buildings and the field before it give */
	const flowAt = (d: number) => {
		let s = 0;
		for (let k = 0; k < NN; k++) if (NODE_AT[k] < d) s += give[k];
		for (let k = 0; k < SHOWN; k++) if (FIELD_AT[k] < d) s += field / SHOWN;
		return s / FLOW_MOST;
	};
	/** the drawn main fades in from the street's far end, out of the picture */
	const farFade = (d: number) => clamp((d - 8) / 40);

	const pipes = (ctx: CanvasRenderingContext2D, ln: Lens) => {
		ctx.save();
		ctx.lineCap = 'round';
		A0[0] = -10;
		A0[1] = -6;
		A0[2] = 0;
		const sc = ln.scale(ln.at(A0, q)[2]);
		// the boreholes in the cuts: pale grout, the U-tube's legs carrying the field's fluid down and back
		const fa = Math.abs(field) / FIELD_MOST;
		for (let h = 0; h < SHOWN; h++) {
			const [bx, bz] = HOLES[h];
			for (let pass = 0; pass < 3; pass++) {
				const grout = pass === 0;
				const sgn = pass === 1 ? -1 : 1;
				const on = bz === 0;
				A0[0] = bx + (grout ? 0 : on ? sgn * LEG : 0);
				A0[1] = TOP;
				A0[2] = bz + (grout ? 0 : on ? 0 : sgn * LEG);
				ctx.lineWidth = grout ? Math.min(1.6, Math.max(1, 1.4 * BORE * sc)) : Math.min(0.9, Math.max(0.6, 0.032 * sc));
				// the field giving heat back: its fluid comes up colder than the ground; taking heat: warmer
				ctx.strokeStyle = grout ? GROUT_S : field > 0 ? COOL_S : WARM_S;
				ln.at(A0, q);
				let px = q[0];
				let py = q[1];
				const n = 28;
				for (let i = 1; i <= n; i++) {
					mid[0] = A0[0];
					mid[1] = TOP + (-70 - TOP) * (i / n);
					mid[2] = A0[2];
					ln.at(mid, r);
					const y = TOP + (-70 - TOP) * ((i - 0.5) / n);
					// the legs' colour turns where the field's heat turns: they fade out through it rather than flip
					const a = deep(y, 12, 62) * (grout ? 0.3 : (pass === 2 ? 0.5 : 0.85) * (0.18 + 0.82 * fa) * clamp(fa / 0.12));
					if (a > 0.01) {
						ctx.globalAlpha = a;
						ctx.beginPath();
						ctx.moveTo(px, py);
						ctx.lineTo(r[0], r[1]);
						ctx.stroke();
					}
					px = r[0];
					py = r[1];
				}
			}
		}
		// the branches: under the street from the main to each building's front, fading a little toward it, so
		// the house whose foot warms reads as fed by the main (the two beyond the picture stay short)
		ctx.lineWidth = Math.min(1, Math.max(0.7, 0.045 * sc));
		for (let k = 0; k < NODES.length; k++) {
			const x = NODES[k].x;
			const a = clamp(Math.abs(give[k]) / 1.6) * farFade(x - FAR);
			if (a < 0.005) continue;
			const zEnd = NODES[k].reach;
			const fed = zEnd < -4;
			const n = Math.max(4, Math.round(-zEnd / 0.8));
			for (let u = 0; u < 2; u++) {
				ctx.strokeStyle = u ? COOL_S : WARM_S;
				const y = u ? YC : YW;
				for (let i = 0; i < n; i++) {
					A0[0] = x;
					A0[1] = y;
					A0[2] = (zEnd * i) / n;
					B0[0] = x;
					B0[1] = y;
					B0[2] = (zEnd * (i + 1)) / n;
					ln.at(A0, q);
					ln.at(B0, r);
					ctx.globalAlpha = (0.2 + 0.6 * a) * clamp(a / 0.1) * (fed ? 1 - (0.45 * i) / n : 1 - i / n);
					ctx.beginPath();
					ctx.moveTo(q[0], q[1]);
					ctx.lineTo(r[0], r[1]);
					ctx.stroke();
				}
			}
		}
		// the main: the warm pipe over the cool one, each as strong as the heat carried past each point; hairlines
		const lw = Math.min(1.6, Math.max(1, 0.07 * sc));
		for (let u = 0; u < 2; u++) {
			const y = u ? YC : YW;
			ctx.strokeStyle = u ? COOL_S : WARM_S;
			for (let p = 0; p < PIPES.length; p++) {
				const { a, b, d0, d1 } = PIPES[p];
				const n = Math.max(2, Math.round((d1 - d0) / 1.2));
				mid[0] = a[0];
				mid[1] = y;
				mid[2] = a[2];
				ln.at(mid, q);
				let px = q[0];
				let py = q[1];
				for (let i = 1; i <= n; i++) {
					const k = i / n;
					mid[0] = a[0] + (b[0] - a[0]) * k;
					mid[1] = y;
					mid[2] = a[2] + (b[2] - a[2]) * k;
					// into the plant room, the pair drops to the heat pump's side
					if (p === 2) mid[1] = y + (PUMP[1] - (u ? 0.7 : 0.3) - y) * clamp((k - 0.55) / 0.45);
					ln.at(mid, r);
					const d = d0 + (d1 - d0) * (k - 0.5 / n);
					const f = Math.min(1, Math.abs(flowAt(d)));
					const al = farFade(d) * (u ? 0.18 + 0.6 * f ** 0.7 : 0.22 + 0.74 * f ** 0.7);
					if (al > 0.01) {
						ctx.globalAlpha = al;
						ctx.lineWidth = lw;
						ctx.beginPath();
						ctx.moveTo(px, py);
						ctx.lineTo(r[0], r[1]);
						ctx.stroke();
					}
					px = r[0];
					py = r[1];
				}
			}
		}
		ctx.restore();
	};

	/** the bands at the box's edges where the drawing fades out (made at each resize) */
	const RIM = 0.07;
	let rim: CanvasGradient | undefined;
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
		field = giveAt(t, give);
		groundAt(t, F);
		frost(front, t);
		faceField(front, 0.4, 0.9);
		buildings(front, t, settled);
		pipes(front, lens);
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
			cellsLayout(v, lens);
			frostLayout(v, lens);
			layoutBuildings(front, lens);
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
