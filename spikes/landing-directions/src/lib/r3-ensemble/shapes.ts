// The shapes the bundle takes. Each one is a pure function: a strand, the box to compose in, and
// how far along the shape's own change it is (0…1) give that strand's path. The same functions
// draw the stage (the whole window), the doors at the end of the page (small boxes), and the
// still figures.
//
// Buildings, plant and people are never drawn as lines of their own: strands are draped over
// them (path.ts) and the outline is what the strands leave empty.
import { Path, chain, clamp01, drape, grown, lerp, relief, reliefAt, smooth, through } from './path.js';
import { ASH, INK, INKS, mix, wander, type Strand } from './strands.js';

export type Kind = 'desk' | 'phone' | 'mini';
export type View = {
	kind: Kind;
	x: number;
	y: number;
	w: number;
	h: number;
	/** One design pixel: sizes given in pixels are multiplied by it. */
	u: number;
	/** How far past the left and right edges of the box the strands run. */
	lead: number;
	/** Where the bundle leaves the stage: the x of the rail it runs down afterwards. */
	rail?: number;
};
export type Shape = (s: Strand, v: View, phase: number, p?: Path) => Path;

const X = (v: View, t: number) => v.x + t * v.w;
const Y = (v: View, t: number) => v.y + t * v.h;
const pick = <T>(v: View, desk: T, phone: T, mini: T) => (v.kind === 'desk' ? desk : v.kind === 'phone' ? phone : mini);
/** A strand's place across the bundle: among all strands on the stage, among its own area's in a door. */
const Q = (s: Strand, v: View) => (v.kind === 'mini' ? s.qa : s.q);
const G = (s: Strand, v: View) => (v.kind === 'mini' ? s.ga : s.g);

/** Grows like a square root, but leaves its start smoothly. */
const spread = (t: number, soft = 0.03) => (t <= 0 ? 0 : Math.sqrt((t * t) / (t + soft)));

const memo = new WeakMap<View, Map<string, unknown>>();
const once = <T>(v: View, key: string, make: () => T): T => {
	let m = memo.get(v);
	if (!m) memo.set(v, (m = new Map()));
	if (!m.has(key)) m.set(key, make());
	return m.get(key) as T;
};

// ───────────────────────────────────────────────────────────── the skein

type Way = readonly (readonly [number, number])[];

/** A twisted hank along a curve: strands sit in a round cross-section that turns as it goes, faster
 *  where the hank is thin. */
const skein = (s: Strand, v: View, key: string, way: Way, radius: (t: number) => number, turns: number, tint: number, p: Path) => {
	const c = once(v, key, () => {
		const n = 240;
		const line = through(way, n);
		const R = new Float64Array(n);
		const th = new Float64Array(n);
		for (let j = 0; j < n; j++) R[j] = radius(line.s[j]);
		for (let j = 1; j < n; j++) th[j] = th[j - 1] + (line.s[j] - line.s[j - 1]) / Math.max(R[j], 1);
		const k = (turns * 2 * Math.PI) / th[n - 1];
		for (let j = 0; j < n; j++) th[j] *= k;
		return { ...line, R, th, n };
	});
	const stray = s.r[3] < 0.06;
	const rho = Math.sqrt(s.r[1]) * (stray ? 1.15 + 0.5 * s.r[2] : 1);
	const phi = ((s.area + (s.r[0] - 0.5) * 0.9) / 5) * 2 * Math.PI;
	p.col = s.tinted ? mix(INK, INKS[s.area], tint) : INK;
	p.loose = 1;
	p.detail = 1;
	for (let j = 0; j < c.n; j++) {
		const a = phi + c.th[j];
		const off = c.R[j] * (rho * Math.cos(a) + (stray ? 0.5 : 0.1) * wander(s, c.s[j] * 5));
		const z = rho * Math.sin(a);
		p.depth = clamp01((z + 1) / 2) * 2 - 1;
		p.alpha = lerp(0.13, 0.56, clamp01((z + 1) / 2)) * (s.tinted ? 1.2 : 1) * (stray ? 0.7 : 1);
		p.to(c.xs[j] + c.nx[j] * off, c.ys[j] + c.ny[j] * off);
	}
	return p;
};

const bump = (t: number, at: number, wide: number) => Math.exp(-(((t - at) / wide) ** 2));

/** The opening: one loose hank of five inks, lying across the sheet. */
export const hank: Shape = (s, v, _phase, p = new Path()) => {
	const way: Way = pick(
		v,
		[
			[-0.06, 0.9],
			[0.17, 0.9],
			[0.43, 0.81],
			[0.62, 0.59],
			[0.78, 0.42],
			[0.91, 0.44],
			[1.06, 0.31]
		],
		[
			[-0.12, 0.9],
			[0.16, 0.88],
			[0.44, 0.76],
			[0.66, 0.6],
			[0.86, 0.56],
			[1.14, 0.44]
		],
		[
			[0, 0.7],
			[0.3, 0.66],
			[0.6, 0.44],
			[1, 0.36]
		]
	).map(([a, b]) => [X(v, a), Y(v, b)] as const);
	const big = pick(v, 0.185, 0.1, 0.2) * v.h;
	const thin = pick(v, 9, 6, 3) * v.u;
	return skein(s, v, 'hank', way, (t) => thin + big * (bump(t, 0.6, 0.2) + 0.2 * bump(t, 0.93, 0.07)), pick(v, 2.1, 1.7, 1.2), 1, p);
};

/** Leaving the stage: the strands gathered into one stem that swings across and runs down the page. */
export const stem: Shape = (s, v, _phase, p = new Path()) => {
	const rail = ((v.rail ?? X(v, 0.03)) - v.x) / v.w;
	const way: Way = pick(
		v,
		[
			[-0.06, 0.62],
			[0.22, 0.58],
			[0.52, 0.5],
			[0.74, 0.6],
			[0.6, 0.8],
			[0.26, 0.86],
			[rail + 0.02, 0.92],
			[rail, 0.975],
			[rail, 1.005]
		],
		[
			[-0.12, 0.44],
			[0.3, 0.42],
			[0.74, 0.52],
			[0.7, 0.72],
			[0.3, 0.82],
			[rail + 0.04, 0.93],
			[rail, 0.975],
			[rail, 1.005]
		],
		[
			[0, 0.5],
			[1, 0.5]
		]
	).map(([a, b]) => [X(v, a), Y(v, b)] as const);
	const big = pick(v, 30, 18, 6) * v.u;
	const thin = pick(v, 2.4, 2, 1.5) * v.u;
	return skein(s, v, 'stem', way, (t) => thin + big * bump(t, 0.4, 0.22) * (1 - smooth(0.7, 0.9, t)), 1.6, 1, p);
};

// ───────────────────────────────────────────────────────────── probabilistic decision making

/** One stem opens into hundreds of possible futures, branch by branch; then one branch is chosen. */
export const futures: Shape = (s, v, phase, p = new Path()) => {
	const xb = pick(v, 0.34, 0.1, 0.1);
	const y0 = pick(v, 0.665, 0.67, 0.58);
	const drift = pick(v, -0.125, -0.03, -0.05);
	const A = pick(v, 0.34, 0.2, 0.36) * v.h;
	const xe = pick(v, 1.05, 1.1, 1);
	const g = G(s, v);
	const c1 = s.r[0] < 0.3 ? 0 : s.r[0] < 0.72 ? 1 : 2;
	const c2 = Math.min(2, Math.floor(s.r[1] * 3));
	const Q1 = [-1.02, 0.06, 1][c1];
	const Q2 = [-0.5, 0.02, 0.52][c2] * (0.85 + 0.3 * ((c1 * 7 + 3) % 5) * 0.2);
	const t2 = 0.13 + 0.05 * c1;
	const t3 = t2 + 0.1 + 0.05 * c2;
	const chosen = c1 === 1 && c2 === 2;
	const own = chosen ? 1 - 0.72 * phase : 1;
	const x0 = v.x - v.lead;
	const xa = X(v, xb);
	const xz = X(v, xe);
	const thick = pick(v, 2.1, 1.6, 0.9) * v.u;
	p.detail = 1;
	p.loose = 0.5;
	p.depth = 0;
	p.col = INK;
	p.alpha = 0.3;
	p.to(x0, Y(v, y0) + g * thick);
	p.line(xa, Y(v, y0) + g * thick, 40);
	const n = 150;
	for (let j = 1; j <= n; j++) {
		// more points where the branches leave each other
		const t = (j / n) ** 1.5;
		const x = lerp(xa, xz, t);
		const f1 = spread(t) * 0.62 * Q1;
		const f2 = spread((t - t2) / (1 - t2)) * 0.46 * Q2;
		const f3 = spread((t - t3) / (1 - t3), 0.05) * 0.19 * g * own;
		const w = 0.05 * wander(s, t * 3.2) * t * own;
		const y = Y(v, y0 + drift * t) + g * thick * (1 - smooth(0, 0.2, t)) - A * (f1 + f2 + f3 + w);
		const away = smooth(0.0, 0.16, t);
		p.loose = 0.5 + 0.5 * t;
		p.depth = clamp01(t) * (Q1 * 0.5 + Q2 * 0.6 + g * 0.2);
		if (chosen) {
			p.col = mix(INK, INKS[0], phase * smooth(0, 0.1, t));
			p.alpha = lerp(0.3, 0.8, phase * away);
		} else {
			p.col = mix(INK, ASH, phase * away);
			p.alpha = lerp(0.3, pick(v, 0.12, 0.13, 0.18), phase * away) * lerp(1, 0.8, t);
		}
		p.to(x, y);
	}
	return p;
};

// ───────────────────────────────────────────────────────────── AI-driven forecasting and control

/** Step by step into the comfort band: at each step the bundle looks ahead (opens into what may
 *  happen), is corrected (gathers, and turns), and the stretch already travelled draws tight. The
 *  band is the empty channel the other strands leave between them. */
export const horizon: Shape = (s, v, phase, p = new Path()) => {
	const pts: Way = pick(
		v,
		[
			[0.12, 0.93],
			[0.27, 0.835],
			[0.4, 0.755],
			[0.52, 0.685],
			[0.64, 0.725],
			[0.76, 0.692],
			[0.88, 0.706],
			[1.06, 0.7]
		],
		[
			[0, 0.93],
			[0.22, 0.84],
			[0.44, 0.755],
			[0.64, 0.7],
			[0.84, 0.735],
			[1.14, 0.72]
		],
		[
			[0.04, 0.9],
			[0.24, 0.74],
			[0.44, 0.58],
			[0.62, 0.47],
			[0.8, 0.53],
			[1, 0.5]
		]
	);
	const yb = pick(v, 0.7, 0.72, 0.5);
	const hb = pick(v, 0.075, 0.062, 0.15);
	const sig = pick(v, 0.05, 0.045, 0.12);
	const deep = pick(v, 0.05, 0.04, 0.11) * v.h;
	const g = G(s, v);
	const x0 = v.x - v.lead;
	const thick = pick(v, 2.1, 1.6, 0.9) * v.u;
	const steps = pts.length - 1;
	const from = Y(v, pts[0][1]) + g * thick;
	p.detail = 1;
	p.depth = 0;

	if (s.r[4] < 0.24) {
		// a wall of the band: dense against its edge, thinning away from it. The upper wall leaves the
		// stem at once; the lower one runs on along the ground and rises only after the path is inside.
		const up = s.r[5] < 0.5;
		const d = (deep * -Math.log(1 - 0.92 * s.r[6])) / 2.53;
		const target = Y(v, yb + (up ? -hb : hb)) + (up ? -d : d);
		const [ra, rb] = up ? pick(v, [0.12, 0.33], [-0.2, 0.2], [0.04, 0.3]) : pick(v, [0.33, 0.53], [0.2, 0.62], [0.2, 0.52]);
		const end = X(v, 1) + v.lead;
		p.col = INK;
		p.alpha = 0.28;
		p.loose = 0.25;
		p.to(x0, from);
		for (let x = x0 + 12; x < end; x += 12) {
			const k = smooth(X(v, ra), X(v, rb), x);
			p.loose = 0.25 * (1 - k) + 0.3 * k * (d / deep);
			p.alpha = lerp(0.28, 0.07 + 0.2 * Math.exp((-2.6 * d) / deep), k);
			p.to(x, lerp(from, target, k) + (up ? -1 : 1) * 2.2 * v.u * wander(s, x / (190 * v.u)) * k * (d / deep));
		}
		p.to(end, target);
		return p;
	}

	p.col = mix(INK, INKS[1], 0.94);
	p.alpha = 0.34;
	p.loose = 0.4;
	p.to(x0, from);
	p.line(X(v, pts[0][0]), from, 40);
	// the last two steps stay open: what is still ahead
	const tight = Math.max(0, steps - 2);
	for (let k = 0; k < steps; k++) {
		const [ax, ay] = pts[k];
		const [bx, by] = pts[k + 1];
		const done = k < tight ? phase : 0;
		const last = k === steps - 1;
		const room = hb - Math.max(Math.abs(ay - yb), Math.abs(by - yb));
		const size = room > 0.02 ? Math.min(sig, 0.4 * room + 0.01) : sig * 0.8;
		const n = 36;
		for (let j = 1; j <= n; j++) {
			const t = j / n;
			const open = last ? spread(t / 0.9, 0.05) * 0.95 : (spread(t / 0.76, 0.05) * (1 - smooth(0.68, 1, t))) / 0.9;
			const live = open * (1 - done);
			const off = size * (open * g * lerp(1, 0.05, done) + 0.3 * live * wander(s, t * 2.4 + k * 1.7));
			p.loose = 0.3 + 0.6 * live;
			p.depth = live * g * 0.3;
			p.alpha = lerp(0.4, pick(v, 0.085, 0.11, 0.16), Math.pow(live, 0.7));
			p.to(X(v, lerp(ax, bx, t)), Y(v, lerp(ay, by, t)) + g * thick * (1 - open) - off * v.h, j === n && !last);
		}
	}
	return p;
};

// ───────────────────────────────────────────────────────────── exergy analysis

/** Steam off a stack: the red runs out to grey as it rises and spreads. The plant and its stack
 *  are what the strands on the ground climb over. */
export const steam: Shape = (s, v, phase, p = new Path()) => {
	const ground = Y(v, pick(v, 0.86, 0.9, 0.88));
	const [b1, b2, b3] = pick(v, [0.47, 0.6, 0.665], [0.06, 0.44, 0.6], [0.1, 0.5, 0.66]);
	const hb = pick(v, 0.125, 0.06, 0.16) * v.h;
	const ha = pick(v, 0.066, 0.032, 0.085) * v.h;
	const [s1, s2] = pick(v, [0.497, 0.517], [0.15, 0.21], [0.19, 0.255]);
	const hs = pick(v, 0.45, 0.31, 0.46) * v.h;
	const plant = once(v, 'plant', () =>
		chain(
			[X(v, b1), 0],
			[X(v, b1), hb],
			[X(v, s1), hb],
			[X(v, s1), hs],
			[X(v, s2), hs],
			[X(v, s2), hb],
			[X(v, b2), hb],
			[X(v, b2), ha],
			[X(v, b3), ha],
			[X(v, b3), 0]
		)
	);
	const x0 = v.x - v.lead;
	const x1 = X(v, 1) + v.lead;
	p.detail = 1;
	p.depth = 0;

	if (s.r[4] < 0.4) {
		// the sheet on the ground: it lies over the plant and the stack and so draws them
		const far = pick(v, 20, 13, 11);
		const d = (1 + far * Math.pow(s.r[6], 2.4)) * v.u;
		const near = 1 - (d / v.u - 1) / far;
		p.col = INK;
		p.alpha = 0.09 + 0.2 * near;
		p.loose = 0.12 * (1 - near);
		return drape(p, x0, x1, ground, () => d, grown(plant, d));
	}

	const g = G(s, v);
	const q = Q(s, v);
	const d = (0.6 + 4.5 * s.r[6]) * v.u;
	const mouth = lerp(X(v, s1), X(v, s2), 0.12 + 0.76 * q);
	const red = INKS[2];
	p.col = red;
	p.alpha = 0.5;
	p.loose = 0.08;
	drape(p, x0, mouth, ground, () => d, grown(plant, d));
	// off the mouth: straight up at first, then leaning with the wind and spreading
	const rise = lerp(pick(v, 0.2, 0.2, 0.28), pick(v, 0.11, 0.12, 0.17), phase) * v.h;
	const fat = lerp(pick(v, 0.12, 0.085, 0.14), pick(v, 0.17, 0.11, 0.19), phase) * v.h;
	const fade = lerp(0.8, 0.38, phase);
	const run = x1 - mouth;
	const n = 120;
	for (let j = 1; j <= n; j++) {
		const t = (j / n) ** 1.8;
		const x = mouth + run * t;
		const up = hs + d + rise * Math.pow(t, 0.6) + fat * Math.pow(t, 0.9) * (g * 0.5 + 0.34 * wander(s, t * 5.5 + phase * 0.8));
		const k = smooth(0.02, fade, t);
		p.col = mix(red, ASH, k);
		p.alpha = lerp(0.52, 0.07, Math.pow(clamp01(t / (fade + 0.25)), 0.75));
		p.loose = 0.15 + 0.85 * smooth(0, 0.3, t);
		p.depth = g * 0.6 * t;
		p.detail = t < 0.12 ? 2 : 1;
		p.to(x, ground - up);
	}
	return p;
};

// ───────────────────────────────────────────────────────────── renewable energy systems

type House = readonly [x1: number, x2: number, wall: number, roof: number];

/** Over the roofs the paths of the sun, one inside another; under the ground the loops of the
 *  boreholes. Where the sun runs low the loops run deep. */
export const sources: Shape = (s, v, phase, p = new Path()) => {
	const ground = Y(v, pick(v, 0.64, 0.7, 0.62));
	const houses: readonly House[] = pick(
		v,
		[
			[0.5, 0.585, 0.06, 0.04],
			[0.65, 0.77, 0.105, 0.062],
			[0.835, 0.915, 0.062, 0.04]
		],
		[
			[0.1, 0.42, 0.058, 0.036],
			[0.58, 0.9, 0.072, 0.042]
		],
		[
			[0.14, 0.42, 0.11, 0.075],
			[0.58, 0.86, 0.14, 0.09]
		]
	);
	// the feet of the widest arc, and the lowest and highest apex
	const [f1, f2] = pick(v, [0.405, 1.035], [-0.08, 1.08], [0.02, 0.98]);
	const [lo, hi] = pick(v, [0.27, 0.52], [0.17, 0.32], [0.33, 0.56]);
	const deep = pick(v, [0.2, 0.27, 0.18], [0.13, 0.18], [0.2, 0.28]);
	const row = once(v, 'houses', () => {
		const pts: [number, number][] = [];
		for (const [a, b, wall, roof] of houses) {
			pts.push([X(v, a), 0], [X(v, a), wall * v.h], [X(v, (a + b) / 2), (wall + roof) * v.h], [X(v, b), wall * v.h], [X(v, b), 0]);
		}
		return chain(...pts);
	});
	const x0 = v.x - v.lead;
	const x1 = X(v, 1) + v.lead;
	const q = Q(s, v);
	p.detail = 1;
	p.depth = 0;

	if (s.r[4] < 0.2) {
		// the sheet on the ground: it lies over the roofs and so draws the houses
		const far = pick(v, 14, 10, 9);
		const d = (1 + far * Math.pow(s.r[6], 2.2)) * v.u;
		const near = 1 - (d / v.u - 1) / far;
		p.col = INK;
		p.alpha = 0.1 + 0.2 * near;
		p.loose = 0.1 * (1 - near);
		return drape(p, x0, x1, ground, () => d, grown(row, d));
	}

	if (s.r[4] < 0.62) {
		// one path of the sun: high in summer, low in winter, between the same two horizons
		const d = (0.8 + 4 * s.r[6]) * v.u;
		const inset = 0.04 * (1 - q) * (f2 - f1);
		const [a, b] = [X(v, f1 + inset), X(v, f2 - inset)];
		const amp = lerp(lo, hi, q) * v.h * lerp(1, 0.66, phase);
		p.col = s.r[2] < 0.82 ? mix(INK, INKS[3], 0.96) : mix(INK, INKS[3], 0.35);
		p.depth = (q - 0.5) * 0.9;
		const base = (x: number) => {
			if (x <= a || x >= b) return d;
			const k = (x - a) / (b - a);
			return d + Math.pow(Math.sin(Math.PI * k), 0.82) * amp * (1 + 0.012 * wander(s, k * 3));
		};
		return drape(p, x0, x1, ground, base, grown(row, d), undefined, (x, h, held) => {
			const up = clamp01((h - d) / (0.12 * v.h));
			p.alpha = held ? 0.3 : lerp(0.3, 0.2 + 0.2 * q, up);
			p.loose = held || x <= a || x >= b ? 0.1 : 0.15 + 0.6 * up;
		});
	}

	// a loop down a borehole under one of the houses
	const j = Math.min(houses.length - 1, Math.floor(s.r[5] * houses.length));
	const [a, b] = houses[j];
	const bores = pick(v, 4, 4, 3);
	const k = Math.min(bores - 1, Math.floor(s.r[7] * bores));
	const xc = X(v, lerp(a, b, (k + 0.5) / bores));
	const wide = (2.2 + 4.2 * s.r[6]) * v.u * pick(v, 1, 1, 0.8);
	const below = (1.2 + 3 * s.r[2]) * v.u;
	const depth = deep[j] * v.h * lerp(0.58, 1, phase) * (0.8 + 0.2 * s.r[6]) * (1 - 0.12 * Math.abs(k - (bores - 1) / 2));
	p.col = INK;
	p.alpha = 0.3;
	p.loose = 0.12;
	p.to(x0, ground + below);
	p.line(xc - wide, ground + below, 40);
	p.detail = 1.4;
	p.to(xc - wide, ground + below, true);
	p.line(xc - wide, ground + depth - wide, 30);
	for (let i = 1; i <= 8; i++) {
		const an = Math.PI * (1 - i / 8);
		p.to(xc + wide * Math.cos(an), ground + depth - wide + wide * Math.sin(an));
	}
	p.line(xc + wide, ground + below, 30);
	p.to(xc + wide, ground + below, true);
	p.detail = 1;
	p.line(x1, ground + below, 40);
	return p;
};

// ───────────────────────────────────────────────────────────── indoor and urban environment

/** Wind over a street: the strands pass over the buildings and dip into the gaps between them, and
 *  some go in at one window of a room and out at the other. Along the ceiling at first, then
 *  sinking to where people are. The buildings are what the strands go round. */
export const air: Shape = (s, v, phase, p = new Path()) => {
	const ground = Y(v, pick(v, 0.86, 0.9, 0.88));
	const [a1, a2] = pick(v, [0.5, 0.665], [0.07, 0.52], [0.1, 0.5]);
	const hA = pick(v, 0.3, 0.2, 0.42) * v.h;
	const sill = pick(v, 0.125, 0.08, 0.17) * v.h;
	const head = pick(v, 0.24, 0.155, 0.33) * v.h;
	const blocks: readonly (readonly [number, number, number])[] = pick(
		v,
		[
			[0.725, 0.815, 0.46],
			[0.875, 0.965, 0.22]
		],
		[[0.66, 0.94, 0.33]],
		[[0.62, 0.84, 0.62]]
	);
	const top = pick(v, 0.44, 0.3, 0.42) * v.h;
	const reach = 0.8 * v.h;
	/** how far ahead of a wall a strand begins to rise, for its height above the ground */
	const SOFT = 1.5;
	const x0 = v.x - v.lead;
	const x1 = X(v, 1) + v.lead;
	const xa1 = X(v, a1);
	const xa2 = X(v, a2);
	const f = once(v, 'street', () => {
		const rest: [number, number][] = [];
		for (const [a, b, hgt] of blocks) rest.push([X(v, a), 0], [X(v, a), hgt * v.h], [X(v, b), hgt * v.h], [X(v, b), 0]);
		const all = chain([xa1, 0], [xa1, hA], [xa2, hA], [xa2, 0], ...rest);
		const soft = [0, 3, 8, 18, 40, 85, 180, 380].map((k) => k * v.u);
		const step = Math.max(0.5, v.w / 720);
		return { all, over: relief(all, x0, x1, step, soft), beyond: relief(chain(...rest), x0, x1, step, soft) };
	});
	const q = Q(s, v);
	const gs = G(s, v);
	const [gather, open] = pick(v, [0.34, 0.48], [-0.3, 0.05], [-0.2, 0.08]);
	const thick = pick(v, 2.4, 1.8, 1) * v.u;
	// the wind comes in as a low band (under the words, on a wide window) and opens to its full height
	const squeeze = pick(v, 0.62, 1, 1);
	const rising = (x: number, hgt: number, h0: number) =>
		lerp(h0 * squeeze + Math.abs(gs) * thick, hgt, smooth(X(v, gather), X(v, open), x));
	p.detail = 1;

	if (s.r[4] < 0.1) {
		// the strands on the ground: they climb each wall and lie on each roof
		const d = (0.8 + 9 * Math.pow(s.r[6], 2.4)) * v.u;
		p.col = INK;
		p.alpha = 0.3 - 0.022 * (d / v.u);
		p.loose = 0;
		p.depth = 0;
		return drape(p, x0, x1, ground, () => d, grown(f.all, d));
	}

	if (s.r[4] < 0.26) {
		// through the room
		const u = s.r[5];
		const h0 = lerp(sill, head, 0.07 + 0.86 * u);
		const lowest = lerp(0.035 * hA, sill * 0.92, u);
		const sag = lerp(0.18, 1, phase);
		const mixed = 7 * v.u + 0.85 * top * Math.pow(s.r[2], 1.25);
		const gap = X(v, blocks[0][0]) - xa2;
		p.col = mix(INK, INKS[4], 0.96);
		p.depth = (u - 0.5) * 0.5;
		for (let x = x0; x < x1; x += 5) {
			let h: number;
			if (x < xa1) h = rising(x, h0, h0);
			else if (x <= xa2) h = lerp(h0, lowest, Math.pow(Math.sin((Math.PI * (x - xa1)) / (xa2 - xa1)), 1.35) * sag);
			else {
				// out of the window it is the street's air again: it spreads through the rest
				const m = smooth(xa2, xa2 + 0.9 * gap, x);
				const own = lerp(h0, mixed, m);
				h = own + reliefAt(f.beyond, x, SOFT * own) * Math.exp(-own / reach) * m;
			}
			const inside = x >= xa1 && x <= xa2;
			p.alpha = inside ? 0.4 : lerp(0.26, 0.13, smooth(xa2, xa2 + 1.5 * gap, x));
			p.loose = inside ? 0.3 : 0.2;
			p.to(x, ground - h);
		}
		p.to(x1, p.lastY);
		return p;
	}

	// over the roofs: close to them the strand keeps their corners, higher up it only swells
	const h0 = 7 * v.u + (top - 7 * v.u) * Math.pow(q, 1.25);
	const k = h0 / top;
	const still = Math.exp(-h0 / reach);
	p.col = s.tinted ? mix(INK, INKS[4], 0.8) : INK;
	p.alpha = lerp(0.27, 0.1, Math.pow(k, 0.7));
	p.loose = 0.12 + 0.5 * k;
	p.depth = (q - 0.4) * 0.6;
	for (let x = x0; x < x1; x += 5) p.to(x, ground - rising(x, h0 + reliefAt(f.over, x, SOFT * h0) * still, h0));
	p.to(x1, p.lastY);
	return p;
};


/** The five research areas' shapes, in the order of `topics`. */
export const areaShapes: readonly Shape[] = [futures, horizon, steam, sources, air];

export const stageView = (w: number, h: number, rail: number): View => {
	const phone = w / h < 0.9;
	return {
		kind: phone ? 'phone' : 'desk',
		x: 0,
		y: 0,
		w,
		h,
		u: phone ? Math.min(1.25, Math.max(0.85, w / 390)) : Math.min(1.5, Math.max(0.7, h / 900)),
		lead: 48,
		rail
	};
};

export const boxView = (x: number, y: number, w: number, h: number): View => ({ kind: 'mini', x, y, w, h, u: h / 520, lead: 0 });
