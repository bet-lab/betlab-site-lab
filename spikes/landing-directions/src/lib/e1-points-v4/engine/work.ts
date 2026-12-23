// The dots that work in each place. Each one runs along a lane (a cubic Bézier in the place's
// space) on the place's own clock: once and stay (a sample that falls and rests), again and again
// (heat, water), or not at all (a dot that marks where something is).
import { EYE, mulberry32, type Cloud, type Win } from './cloud.js';
import type { FlowData } from './gl.js';

type V3 = [number, number, number];
type RGBA = [number, number, number, number];

/** A wave of signals starts every WAVE seconds, four waves make a cycle. The window program in
 *  shaders.ts counts with the same number. */
export const WAVE = 2.6;
/** The focal length (CSS px) the sizes below were tuned at: a size of n / REF at distance 1 is n px. */
const REF = 1590;
const px = (n: number, z: number) => (n * z) / REF;

const AMBER: RGBA = [226, 176, 112, 235];
const COOL: RGBA = [140, 182, 214, 235];
const RED: [number, number, number] = [238, 64, 42];
const GREY: [number, number, number] = [136, 143, 152];

const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const plus = (a: V3, x: number, y: number, z: number): V3 => [a[0] + x, a[1] + y, a[2] + z];
const smoothstep = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};
const tone = (c: RGBA, a: number): RGBA => [c[0], c[1], c[2], Math.round(c[3] * a)];

/** How coarse the place around the working dots is: k is the plate's rows ÷ the rows of dots drawn,
 *  work the size of the working dots against the sizes written below (see grain.ts). */
export type Look = { k: number; work: number };

class Flow {
	private f: number[] = [];
	private c: number[] = [];
	count = 0;
	/** every size is multiplied by this */
	constructor(private scale = 1) {}
	/** t: start, duration, period, kind (see the flow program in shaders.ts) — k: random, size, wobble, colour curve */
	add(p0: V3, p1: V3, p2: V3, p3: V3, t: [number, number, number, number], k: [number, number, number, number], ca: RGBA, cb: RGBA) {
		this.f.push(...p0, ...p1, ...p2, ...p3, ...t, k[0], k[1] * this.scale, k[2], k[3]);
		this.c.push(...ca, ...cb);
		this.count++;
	}
	line(a: V3, b: V3, t: [number, number, number, number], k: [number, number, number, number], ca: RGBA, cb: RGBA) {
		this.add(a, mix(a, b, 1 / 3), mix(a, b, 2 / 3), b, t, k, ca, cb);
	}
	still(p: V3, size: number, col: RGBA, wobble: number, r: number) {
		this.add(p, p, p, p, [0, 1, 1, 2], [r, size, wobble, 1], col, col);
	}
	data(): FlowData {
		return { count: this.count, f: Float32Array.from(this.f), c: Uint8Array.from(this.c) };
	}
}

const gauss = (rand: () => number) => {
	const u = Math.max(rand(), 1e-9);
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
};
/** The value below which a share p of a standard normal falls (Acklam's approximation). */
const probit = (p: number): number => {
	const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
	const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
	const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
	const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
	const lo = 0.02425;
	if (p < lo) {
		const q = Math.sqrt(-2 * Math.log(p));
		return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
	}
	if (p > 1 - lo) return -probit(1 - p);
	const q = p - 0.5, r = q * q;
	return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
};
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

// ---- 1 · the outlook over the roof ----------------------------------------------------------------

// The first place: the building's load as a line over its roof. The windows write its past; the moment the
// past reaches now it opens into the futures, the likely ones in the middle bright and close together, the
// unlikely ones further out fainter.

/** Where the chart stands: its time from u0 (the start of the past) through un (now) to u1, its value from
 *  `base` (a height of the plate, on the roof) up to `top`, how much nearer than the facade it is (a share of
 *  its distance), how many futures it holds and how big the running dots are (fewer and smaller where the
 *  chart is small). */
export type ChartSpec = { u0: number; un: number; u1: number; base: number; top: number; near: number; futures: number; runner: number };

/** the clock of the outlook (s): the windows send the past's samples until 1.3 s before PAST_END; counted from the
 *  moment the last of them lands (about 4.6–5.0 s), the futures open over SPREAD (the near ones first) and dots run
 *  along them from SPREAD_RUN */
const PAST_END = 4.9;
const SPREAD: [number, number] = [0.05, 2.35], SPREAD_RUN = 0.45;
/** the moment the stills are taken and the clock starts over (s) */
export const SPREAD_STILL = 9.4, SPREAD_CYCLE = 17;
/** where the futures end up on average and how widely (as values 0…1) */
const FUTURE = { mid: 0.63, spread: 0.15 };

const WARM: RGBA = [250, 216, 160, 250];
/** one warm colour, as the past's, full in the middle of the futures and fading toward a dim grey at their
 *  edges, so that the bright band reads as how sure the outlook is (its width as the uncertainty) */
const LIKELY: RGBA = [255, 220, 166, 240];
const UNLIKELY: RGBA = [124, 120, 114, 62];
/** how far out a dot of the futures stands where it is drawn (0 the middle of the futures there, 1 the
 *  outermost there) → its colour */
const likely = (q: number): RGBA => {
	const t = Math.pow(Math.min(1, Math.max(0, q)), 0.85);
	return [0, 1, 2, 3].map((i) => Math.round(LIKELY[i] + (UNLIKELY[i] - LIKELY[i]) * t)) as RGBA;
};

/** the past's value at a share r of its way (0 its start, 1 now) */
const pastAt = (r: number) => 0.27 + 0.24 * smoothstep(0.05, 0.95, r) + 0.024 * Math.sin(r * 9.1 + 0.6) + 0.012 * Math.sin(r * 23.0 + 1.1);
/** how many stretches a future is made of */
const K = 12;
const shape = (now: number, tau: number, o: { mid: number; spread: number }, z: number, w: number) =>
	now + (o.mid - now) * (1 - (1 - tau) * (1 - tau)) + o.spread * Math.sqrt(tau) * (0.8 * z + 0.6 * w);
/** M futures from `now`: each its place in the spread (evenly through the bell) and its own wander, as its values at
 *  K + 1 knots over the futures' time */
const knots = (M: number, now: number, o: { mid: number; spread: number }) =>
	Array.from({ length: M }, (_, i) => probit((i + 0.5) / M)).map((z, i) => {
		const r = mulberry32(101 + i);
		let w = 0;
		return Array.from({ length: K + 1 }, (_, j) => {
			if (j > 0) w += gauss(r);
			return shape(now, j / K, o, z, j > 0 ? w / Math.sqrt(j) : 0);
		});
	});
/** the value of a future (Catmull-Rom through its knots) at a share s of the futures' time */
const valueAt = (ys: number[], s: number) => {
	const f = Math.min(K - 1e-6, s * K), j = Math.floor(f), t = f - j;
	const m = (k: number) => (ys[Math.min(K, k + 1)] - ys[Math.max(0, k - 1)]) / (k === 0 || k === K ? 1 : 2);
	const b0 = ys[j], b1 = ys[j] + m(j) / 3, b2 = ys[j + 1] - m(j + 1) / 3, b3 = ys[j + 1], v = 1 - t;
	return v * v * v * b0 + 3 * v * v * t * b1 + 3 * v * t * t * b2 + t * t * t * b3;
};

/** The chart's left edge on the plate — for a band of the plate's heights [v0, v1], the least u at which the past
 *  or one of the futures runs through it (Infinity where none does). An approximation: each is taken as a line
 *  through 97 points of it, with the same functions that place its dots, and clipped to the band, so that a band
 *  which grazes a turn between two of those points finds it all but the chord's sag; u is where a dot's middle
 *  is — the dots' size (clear.ts `REACH`) and the running dots' Bézier pieces are left to the margin the caller
 *  gives the band. */
export function chartLeft(o: ChartSpec): (v0: number, v1: number) => number {
	const xn = (o.un - o.u0) / (o.u1 - o.u0), now = pastAt(1);
	const at = (x: number, y: number): [number, number] => [o.u0 + x * (o.u1 - o.u0), o.base - y * (o.base - o.top)];
	const lines = [Array.from({ length: 97 }, (_, i) => at((i / 96) * xn, pastAt(i / 96)))];
	for (const ys of knots(o.futures, now, FUTURE)) lines.push(Array.from({ length: 97 }, (_, i) => at(xn + (i / 96) * (1 - xn), valueAt(ys, i / 96))));
	return (v0, v1) => {
		let u = Infinity;
		for (const line of lines)
			for (let i = 1; i < line.length; i++) {
				const [ua, va] = line[i - 1], [ub, vb] = line[i];
				if (Math.max(va, vb) < v0 || Math.min(va, vb) > v1) continue;
				// the share of the piece from a to b that lies in the band, from ta to tb
				let ta = 0, tb = 1;
				if (vb !== va) {
					const t0 = (v0 - va) / (vb - va), t1 = (v1 - va) / (vb - va);
					ta = Math.max(0, Math.min(t0, t1));
					tb = Math.min(1, Math.max(t0, t1));
				}
				u = Math.min(u, ua + (ub - ua) * ta, ua + (ub - ua) * tb);
			}
		return u;
	};
}

export function outlook(cloud: Cloud, wins: Win[], seed: number, o: ChartSpec, look: Look): FlowData {
	const rand = mulberry32(seed);
	const fl = new Flow();
	const coarse = Math.pow(look.k, 0.6);
	const zf = median(wins.map((w) => cloud.zAt((w.u0 + w.u1) / 2, (w.v0 + w.v1) / 2)));
	const zc = zf * o.near;
	/** a point of the chart: x the time (0 the start of the past, 1 the end of the futures), y the value */
	const P = (x: number, y: number): V3 => cloud.at(o.u0 + x * (o.u1 - o.u0), o.base - y * (o.base - o.top), zc);
	const xn = (o.un - o.u0) / (o.u1 - o.u0);
	const size = px(2.1 * coarse, zc - 0.5);
	const width = Math.hypot(...(P(1, 0).map((c, i) => c - P(0, 0)[i]) as V3));
	/** dots along the time axis, about one and a half dots apart */
	const across = (from: number, to: number) => Math.max(4, Math.round(((to - from) * width) / (size * 1.5)));
	const dot = (p: V3, r: number, col: RGBA, at: number, dur = 0.5) => fl.add(p, p, p, p, [at, dur, 0, 1], [rand(), size * r, 0, 1], col, col);

	// the past: each time a window changes, a sample leaves it for the tip of the line; they land in the line's
	// order, so that it grows from its tip without gaps (a later one may fly a little longer)
	const pastY = (x: number) => pastAt(x / xn);
	const now = pastY(xn);
	const events: { t: number; win: Win }[] = [];
	for (const win of wins) for (let t = win.a; t < PAST_END - 1.3; t += win.b) events.push({ t, win });
	events.sort((a, b) => a.t - b.t);
	const np = across(0, xn);
	let landed = 0;
	for (let i = 0; i <= np; i++) {
		const e = events[Math.min(events.length - 1, Math.floor((i / (np + 1)) * events.length))];
		const to = P((i / np) * xn, pastY((i / np) * xn));
		const from = cloud.at(e.win.u0 + rand() * (e.win.u1 - e.win.u0), e.win.v0 + rand() * (e.win.v1 - e.win.v0), zf - 0.02);
		const rise = to[1] - from[1];
		const start = Math.max(0.3, e.t) + rand() * 0.1;
		landed = Math.max(landed, start + 0.9 + rand() * 0.4);
		fl.add(from, plus(from, 0, rise * 0.55, (to[2] - from[2]) * 0.3), plus(to, 0, -rise * 0.1, 0), to, [start, landed - start, 0, 1], [rand(), size * 1.05, 0, 1], WARM, [246, 206, 146, 235]);
	}
	// no lines: the last of the past held bright, and the futures open from it at once
	dot(P(xn, now), 1.7, [255, 226, 176, 255], landed, 0.3);
	fan(fl, P, xn, now, size, across, rand, o.futures, size * o.runner, landed);
	return { ...fl.data(), depth: zc };
}

type Rand = () => number;
type At = (x: number, y: number) => V3;

/** a dot that runs again and again along a path made of pieces (each a cubic Bézier, with its colours at
 *  either end), from `from` on; a short tail follows it */
function run(fl: Flow, pieces: { p: [V3, V3, V3, V3]; ca: RGBA; cb: RGBA; len: number }[], from: number, travel: number, period: number, size: number, rand: Rand) {
	const total = pieces.reduce((s, q) => s + q.len, 0);
	const phase = rand() * period;
	for (const [lag, a, r] of [[0, 1, 2.1], [0.05, 0.6, 1.7], [0.1, 0.36, 1.4], [0.15, 0.18, 1.15]] as const) {
		let t = from + phase + lag;
		pieces.forEach((q, j) => {
			const d = (travel * q.len) / total;
			const ends = (j === 0 ? 0.1 : 0) + (j === pieces.length - 1 ? 0.2 : 0);
			fl.add(q.p[0], q.p[1], q.p[2], q.p[3], [t, d, period, 6 + ends], [rand(), size * r, 0, 1], tone(q.ca, a), tone(q.cb, a));
			t += d;
		});
	}
}

/** M futures from now, a fan that widens with time; it opens as soon as the past has arrived (at `reached`), each
 *  dot coloured by how far out it is drawn among the futures at its time */
function fan(fl: Flow, P: At, xn: number, now: number, size: number, across: (a: number, b: number) => number, rand: Rand, M: number, rs: number, reached: number) {
	const xOf = (s: number) => xn + s * (1 - xn);
	const futures = knots(M, now, FUTURE);
	const n = across(xn, 1);
	const open: [number, number] = [reached + SPREAD[0], reached + SPREAD[1]];
	/** how far out a future is drawn at a share s of the time, 0 (the middle of all the futures there) to 1 (the
	 *  outermost there) — by where it is, not by its place in the bell, as each also wanders; near now, where they
	 *  all start together, it counts for little. The middle (the median) and the reach to the outermost are taken
	 *  at 49 times and read between them, so that the colour runs smoothly along a future */
	const outer = (() => {
		const G = 48, mid: number[] = [], half: number[] = [];
		for (let g = 0; g <= G; g++) {
			const vs = futures.map((y) => valueAt(y, g / G)).sort((a, b) => a - b);
			const n = vs.length, m = n % 2 ? vs[n >> 1] : (vs[n / 2 - 1] + vs[n / 2]) / 2;
			mid.push(m);
			half.push(Math.max(1e-6, m - vs[0], vs[n - 1] - m));
		}
		return (ys: number[], s: number) => {
			const x = Math.min(G, Math.max(0, s * G)), g = Math.min(G - 1, Math.floor(x)), f = x - g;
			const m = mid[g] + (mid[g + 1] - mid[g]) * f, h = half[g] + (half[g + 1] - half[g]) * f;
			return Math.min(1, Math.abs(valueAt(ys, s) - m) / h) * smoothstep(0, 0.12, s);
		};
	})();
	/** the runners take the colour of where they run, a little brighter: bright in the middle, faint out at the edge */
	const lit = (q: number): RGBA => {
		const c = likely(q);
		return [Math.min(255, c[0] + 24), Math.min(255, c[1] + 22), Math.min(255, c[2] + 18), Math.min(255, Math.round(c[3] * 1.04))];
	};
	futures.forEach((ys) => {
		for (let k = 1; k <= n; k++) {
			// a little off the step, so the futures do not stand in columns
			const s = Math.min(1, (k + (rand() - 0.5) * 0.7) / n), y = valueAt(ys, s);
			const at = open[0] + s * (open[1] - open[0]) + rand() * 0.2;
			// the futures themselves a little dimmer than the dots that run along them, so that where they lie close
			// (in the middle, and everywhere in a small view) they do not run together into white
			const q = outer(ys, s), c = likely(q), col: RGBA = [c[0], c[1], c[2], Math.round(c[3] * 0.7)];
			fl.add(P(xOf(s), y), P(xOf(s), y), P(xOf(s), y), P(xOf(s), y), [at, 0.45, 0, 1], [rand(), size * (1 - 0.28 * q), 0, 1], col, col);
		}
		// dots run along the future, piece by piece of its curve
		const m = (k: number) => (ys[Math.min(K, k + 1)] - ys[Math.max(0, k - 1)]) / (k === 0 || k === K ? 1 : 2);
		const lane = Array.from({ length: K }, (_, j) => {
			const ya = ys[j], yb = ys[j + 1];
			const xa = xOf(j / K), xb = xOf((j + 1) / K);
			return {
				p: [P(xa, ya), P(xa + (xb - xa) / 3, ya + m(j) / 3), P(xb - (xb - xa) / 3, yb - m(j + 1) / 3), P(xb, yb)] as [V3, V3, V3, V3],
				ca: lit(outer(ys, j / K)),
				cb: lit(outer(ys, (j + 1) / K)),
				len: 1
			};
		});
		let qm = 0;
		for (let j = 0; j < K; j++) qm += outer(ys, (j + 0.5) / K) / K;
		for (let r = 0; r < 2; r++) run(fl, lane, reached + SPREAD_RUN, 3.4, 4.4, rs * (1 - 0.25 * qm), rand);
	});
}

// ---- 2 · signals ----------------------------------------------------------------------------------

/** One hop of a signal: which two windows, in which wave, when (s after the wave starts), how long. */
export type Link = { from: number; to: number; wave: number; start: number; dur: number; arc: boolean };
export type Net = { links: Link[]; wires: [number, number][] };

const IN = 0.85, STEP = 0.34, OUT = 0.85;

/** The facade across the plaza is the net: each column of windows is a layer, each window a node
 *  wired to its neighbours in the next column. In every wave a few signals leave windows of the
 *  building on the left, thread their way through the net, and reach the building on the right,
 *  whose windows answer. Writes, for each window, when a wave reaches it (a) and which waves it
 *  takes part in (b). `wins` holds the net's windows first (row by row), then the others. */
export function wire(wins: Win[], cols: number, rows: number, seed: number): Net {
	const rand = mulberry32(seed);
	const node = (c: number, r: number) => r * cols + c;
	const sides = wins.map((w, i) => ({ i, u: (w.u0 + w.u1) / 2 })).filter((x) => x.i >= cols * rows);
	const left = sides.filter((x) => x.u < 0.33).sort((a, b) => b.u - a.u).slice(0, 9), right = sides.filter((x) => x.u > 0.67);
	wins.forEach((w, i) => {
		w.b = 0;
		w.a = i < cols * rows ? IN + (i % cols) * STEP : (w.u0 + w.u1) / 2 < 0.5 ? 0 : IN + (cols - 1) * STEP + OUT;
	});
	const wires: [number, number][] = [];
	for (let c = 0; c + 1 < cols; c++) for (let r = 0; r < rows; r++) for (let d = -1; d <= 1; d++) if (r + d >= 0 && r + d < rows) wires.push([node(c, r), node(c + 1, r + d)]);
	const links: Link[] = [];
	for (let k = 0; k < 4; k++) {
		for (let t = 0; t < 4; t++) {
			const src = left[Math.floor(rand() * left.length)].i;
			let r = Math.floor(rand() * rows);
			wins[src].b |= 1 << k;
			links.push({ from: src, to: node(0, r), wave: k, start: 0, dur: IN, arc: true });
			for (let c = 0; c + 1 < cols; c++) {
				wins[node(c, r)].b |= 1 << k;
				const step = Math.floor(rand() * 3) - 1;
				const next = Math.max(0, Math.min(rows - 1, r + step));
				links.push({ from: node(c, r), to: node(c + 1, next), wave: k, start: IN + c * STEP, dur: STEP, arc: false });
				r = next;
			}
			wins[node(cols - 1, r)].b |= 1 << k;
			const dst = right[Math.floor(rand() * right.length)].i;
			wins[dst].b |= 1 << k;
			links.push({ from: node(cols - 1, r), to: dst, wave: k, start: IN + (cols - 1) * STEP, dur: OUT, arc: true });
		}
		// the building on the right answers with a pattern of its own each time
		for (const x of right) if (rand() < 0.45) wins[x.i].b |= 1 << k;
	}
	return { links, wires };
}

/** The wires of the net as faint rows of dots, and the trains of dots that run along them. */
export function signals(cloud: Cloud, wins: Win[], net: Net, seed: number, look: Look): FlowData {
	const rand = mulberry32(seed);
	const fl = new Flow(look.work);
	const centre = (w: Win) => cloud.at((w.u0 + w.u1) / 2, (w.v0 + w.v1) / 2);
	const cycle = 4 * WAVE;
	const FAINT: RGBA = [176, 206, 236, 150];
	for (const [i, j] of net.wires) {
		const a = plus(centre(wins[i]), 0, 0, -0.04), b = plus(centre(wins[j]), 0, 0, -0.04);
		for (let n = 1; n < 24; n++) {
			const p = mix(a, b, n / 24);
			fl.still(p, px(1.5, p[2]), FAINT, 0, rand());
		}
	}
	for (const l of net.links) {
		const a = plus(centre(wins[l.from]), 0, 0, -0.04), b = plus(centre(wins[l.to]), 0, 0, -0.04);
		const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
		const lift = l.arc ? 0.16 * d + 0.1 : 0, out = l.arc ? -0.1 * d : 0;
		const p1 = plus(mix(a, b, 0.3), 0, lift, out), p2 = plus(mix(a, b, 0.7), 0, lift, out);
		const z = (a[2] + b[2]) / 2;
		if (l.arc) {
			for (let n = 1; n < 34; n++) {
				const e = n / 34, v = 1 - e;
				const p = [0, 1, 2].map((i) => v * v * v * a[i] + 3 * v * v * e * p1[i] + 3 * v * e * e * p2[i] + e * e * e * b[i]) as V3;
				fl.still(p, px(1.7, p[2]), FAINT, 0, rand());
			}
		}
		// a signal is a small bright knot of dots with a short tail
		const n = l.arc ? 34 : 22;
		for (let j = 0; j < n; j++) {
			const lag = j < 8 ? 0 : (j - 8) / (n - 8);
			const fade = Math.round(255 * (1 - lag) * (1 - lag));
			fl.add(
				a,
				p1,
				p2,
				b,
				[l.wave * WAVE + l.start + lag * (l.arc ? 0.16 : 0.07), l.dur, cycle, 0],
				[rand(), px(j < 8 ? 3.0 : 2.3, z), j < 8 ? 0.005 * (z / 6) : 0, 1],
				[226, 240, 255, fade],
				[255, 236, 200, fade]
			);
		}
	}
	return fl.data();
}

// ---- 3 · heat -------------------------------------------------------------------------------------

/** Heat leaves the rooftop plant in three grades. Every dot that leaves keeps rising: the count
 *  stays, the red thins to grey. The hotter the source, the longer its red lasts. */
export function heat(cloud: Cloud, seed: number, look: Look): FlowData {
	const rand = mulberry32(seed);
	const fl = new Flow(look.work);
	const plume = (src: () => V3, n: number, grade: number, curve: number, reach: [number, number], spread: number, bend?: V3) => {
		const from: RGBA = [
			Math.round(GREY[0] + (RED[0] - GREY[0]) * grade),
			Math.round(GREY[1] + (RED[1] - GREY[1]) * grade),
			Math.round(GREY[2] + (RED[2] - GREY[2]) * grade),
			255
		];
		for (let i = 0; i < n; i++) {
			const p0 = src();
			const k = 0.75 + rand() * 0.5;
			const end = plus(p0, reach[0] * k + gauss(rand) * spread, reach[1] * k + gauss(rand) * spread * 0.55, gauss(rand) * spread);
			const p1 = bend ? plus(p0, bend[0], bend[1], bend[2]) : plus(p0, 0.01, reach[1] * 0.42, 0);
			const p2 = mix(plus(p0, reach[0] * 0.3, reach[1] * 0.85, 0), end, 0.4);
			const dur = 5.2 + rand() * 2.6;
			fl.add(p0, p1, p2, end, [rand() * dur, dur, dur, 3], [rand(), px(2.4, p0[2]), 0.011, curve], from, [GREY[0], GREY[1], GREY[2], 52]);
		}
	};
	// the boiler flue: the hottest, a thin column the wind bends
	const cap = cloud.at(0.5, 0.262, 1.9);
	plume(() => plus(cap, gauss(rand) * 0.012, rand() * 0.01, gauss(rand) * 0.012), 3000, 1, 1.5, [0.62, 0.3], 0.07);
	// the heat pumps' fans
	const fans: [number, number, number][] = [
		[0.168, 0.5, 1.35],
		[0.216, 0.498, 1.42],
		[0.258, 0.514, 1.6],
		[0.288, 0.517, 1.74],
		[0.313, 0.526, 1.9],
		[0.333, 0.53, 2.0]
	];
	for (const [u, v, z] of fans) {
		const c = cloud.at(u, v, z);
		plume(() => plus(c, gauss(rand) * 0.016, 0, gauss(rand) * 0.016), 900, 0.7, 0.9, [0.3, 0.26], 0.035);
	}
	// the air handler's exhaust: lukewarm, grey almost at once
	plume(() => cloud.at(0.66 + rand() * 0.036, 0.645 + rand() * 0.11, 1.72), 3200, 0.46, 0.5, [0.26, 0.4], 0.045, [-0.1, 0.03, 0]);
	return fl.data();
}

// ---- 4 · ground -----------------------------------------------------------------------------------

/** Under the lawn, seen as a section: a warm main and a cold main link the buildings, many short,
 *  fine boreholes keep warmth in one part of the ground and coolness in another, a tank holds both
 *  in layers. `sx` tightens the layout for a phone view. */
export function ground(cloud: Cloud, seed: number, sx: number, look: Look): FlowData {
	const rand = mulberry32(seed);
	const fl = new Flow(look.work);
	const WARM: RGBA = [255, 170, 74, 255], COLD: RGBA = [92, 170, 255, 255];
	const z = 3.3, G = -EYE - 0.012;
	const yW = G - 0.075, yC = G - 0.125;
	const size = px(2.6, z - 0.25);
	const X = 1.52 * sx;
	// the soil itself, thinning with depth
	for (let j = 0; j < 9000; j++) {
		const d = Math.pow(rand(), 1.4);
		fl.still([(rand() * 2 - 1) * 1.8, yC - 0.035 - d * 0.84, z + gauss(rand) * 0.05], px(1.6, z), [120, 136, 158, Math.round(120 - 92 * d)], 0.0015, rand());
	}
	// the two mains, two rows of dots each
	for (let i = 0; i < 560; i++) {
		const ph = (i + rand() * 0.3) / 560, dy = (i % 2 ? 1 : -1) * 0.0045;
		fl.line([-X, yW + dy, z], [X, yW + dy, z], [ph * 18, 18, 18, 0], [rand(), size, 0, 1], WARM, WARM);
		fl.line([X, yC + dy, z], [-X, yC + dy, z], [ph * 18, 18, 18, 0], [rand(), size, 0, 1], COLD, COLD);
	}
	// risers under each building: warm water goes up, cool water comes back down
	for (const xb of [-1.46, -0.6, 0.62, 1.46]) {
		const x = xb * sx;
		for (let i = 0; i < 18; i++) {
			const ph = (i / 18) * 3.2;
			fl.line([x - 0.016, yW, z], [x - 0.016, G + 0.07, z], [ph, 3.2, 3.2, 0], [rand(), size, 0, 1], WARM, tone(WARM, 0));
			fl.line([x + 0.016, G + 0.07, z], [x + 0.016, yC, z], [ph, 3.2, 3.2, 0], [rand(), size, 0, 1], tone(COLD, 0), COLD);
		}
	}
	// two fields of short boreholes: one keeps warmth, one keeps coolness
	const field = (x0: number, x1: number, warm: boolean) => {
		const n = 14;
		const a = warm ? WARM : COLD, b = warm ? COLD : WARM;
		for (let i = 0; i < n; i++) {
			const x = (x0 + ((x1 - x0) * i) / (n - 1)) * sx;
			const top = yC - 0.02, len = 0.17 + rand() * 0.06;
			const e = 0.006;
			for (let j = 0; j < 34; j++) {
				const ph = (j / 34) * 8;
				fl.add([x - e, top, z], [x - e, top - len / 0.75, z], [x + e, top - len / 0.75, z], [x + e, top, z], [ph, 8, 8, 0], [rand(), size * 0.68, 0, 0.7], a, tone(b, 0.9));
			}
		}
		// what the ground around them has taken up
		for (let j = 0; j < (sx < 1 ? 1000 : 2600); j++) {
			const cx = ((x0 + x1) / 2) * sx, wx = (Math.abs(x1 - x0) / 2 + 0.05) * sx;
			const gx = gauss(rand), gy = gauss(rand);
			if (Math.abs(gx) > 2.4 || Math.abs(gy) > 2.2) continue;
			fl.still([cx + gx * wx * 0.52, yC - 0.13 + gy * 0.08, z + gauss(rand) * 0.06], px(2.1, z), tone(a, 0.16 + 0.3 * rand() * Math.exp(-(gx * gx + gy * gy) / 3)), 0.004, rand());
		}
	};
	field(-1.0, -0.36, true);
	field(0.36, 1.0, false);
	// the tank: warm at the top, cool at the bottom
	const w = 0.2 * Math.min(1, sx * 1.4), top = G - 0.19, bottom = G - 0.42;
	const colsN = 26, rowsN = 16;
	for (let r = 0; r < rowsN; r++) {
		const t = r / (rowsN - 1), k = smoothstep(0.3, 0.7, t);
		const col: RGBA = [Math.round(WARM[0] + (COLD[0] - WARM[0]) * k), Math.round(WARM[1] + (COLD[1] - WARM[1]) * k), Math.round(WARM[2] + (COLD[2] - WARM[2]) * k), 235];
		for (let c = 0; c < colsN; c++) {
			const x = -w + (2 * w * (c + 0.5)) / colsN;
			fl.still([x + (rand() - 0.5) * 0.003, top + (bottom - top) * t + (rand() - 0.5) * 0.003, z], px(2.3, z), col, 0.0014, rand());
		}
	}
	for (let i = 0; i < 14; i++) {
		const ph = (i / 14) * 3;
		fl.line([-w * 0.5, yW, z], [-w * 0.5, top, z], [ph, 3, 3, 0], [rand(), size, 0, 1], WARM, WARM);
		fl.line([w * 0.5, bottom, z], [w * 0.5, yC, z], [ph, 3, 3, 0], [rand(), size, 0, 1], COLD, COLD);
	}
	return fl.data();
}

// ---- 5 · air --------------------------------------------------------------------------------------

/** The fifth place has no working dots of its own: its air moves in dots of their own (air.ts). */
export const none = (): FlowData => ({ count: 0, f: new Float32Array(0), c: new Uint8Array(0) });
