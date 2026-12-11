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

// ---- 1 · samples ----------------------------------------------------------------------------------

/** The windows send samples until SEND (s); the pile gathers from GATHER on. */
const SEND = 8;
export const GATHER = 9.4;
const GATHER_D = 1.9;

const GOLD: RGBA = [246, 198, 128, 255];
const PALE: RGBA = [150, 168, 194, 225];
const FAINT_LINE: RGBA = [190, 204, 222, 170];

/** Where the piles stand: their base line on the water under the facade (`waterV`, a height of the plate
 *  at the facade), how many columns across them and how much nearer than the facade (a share of its
 *  distance). */
export type PileSpec = { waterV: number; cols: number; near: number };

/** Each time a window changes, a few samples leave it, come forward over the water and stand there,
 *  stacked by value from a line on the water: the distribution stands upright, as it is drawn. One wide
 *  distribution stands across a limit, then, as more is known, gathers into a narrow one that is clear
 *  of the limit; the wide one is left as an outline. */
export function piles(cloud: Cloud, wins: Win[], seed: number, o: PileSpec, look: Look): FlowData {
	const rand = mulberry32(seed);
	const fl = new Flow();
	// a coarser place gets coarser piles: fewer columns of larger dots
	const coarse = Math.pow(look.k, 0.6);
	const cols = Math.round(o.cols / coarse);
	const zf = median(wins.map((w) => cloud.zAt((w.u0 + w.u1) / 2, (w.v0 + w.v1) / 2)));
	const us = wins.map((w) => (w.u0 + w.u1) / 2);
	// the piles stand nearer than the facade, under it as the eye sees it
	const zb = zf * o.near, k = o.near;
	const left = cloud.at(Math.min(...us), 0.5, zf)[0] * k, right = cloud.at(Math.max(...us), 0.5, zf)[0] * k;
	const width = (right - left) * 1.1, cx = (left + right) / 2;
	const base = cloud.at(0.5, o.waterV, zf)[1] + 0.002;
	const pitch = width / cols;
	const size = px(2.4 * coarse, zb - 0.6);
	const at = (c: number, row: number): V3 => [cx + (c + (rand() - 0.5) * 0.16) * pitch, base + (row + 0.55 + (rand() - 0.5) * 0.12) * pitch, zb];

	/** values met in a random order, evenly through the bell (a pile that fills as a distribution does) */
	const bell = (n: number) => {
		const v: number[] = [];
		for (let i = 0; i < n; i++) v.push(probit((i + 0.5) / n));
		for (let i = n - 1; i > 0; i--) {
			const j = Math.floor(rand() * (i + 1));
			[v[i], v[j]] = [v[j], v[i]];
		}
		return v;
	};
	/** the moments windows change, and which window */
	const events = (ws: Win[]) => {
		const out: { t: number; win: Win }[] = [];
		for (const win of ws) for (let t = win.a; t < SEND; t += win.b) out.push({ t, win });
		return out.sort((a, b) => a.t - b.t);
	};
	/** one sample: from a window, forward and down to its place in a pile */
	const fall = (e: { t: number; win: Win }, j: number, slot: V3, ca: RGBA, cb: RGBA, kind: 1 | 4, leave = 0) => {
		const from = cloud.at(e.win.u0 + rand() * (e.win.u1 - e.win.u0), e.win.v0 + rand() * (e.win.v1 - e.win.v0), zf - 0.02);
		const drop = from[1] - slot[1];
		fl.add(
			from,
			[from[0], from[1] - drop * 0.25, from[2] - (from[2] - slot[2]) * 0.35],
			[slot[0], slot[1] + drop * 0.3, slot[2] + (from[2] - slot[2]) * 0.15],
			slot,
			[e.t + j * 0.07 + rand() * 0.06, 1.6 + rand() * 0.8, leave, kind],
			[rand(), size, 0, 1],
			ca,
			cb
		);
	};
	/** a line of faint dots on the water, or up from it */
	const line = (a: V3, b: V3, step: number, col: RGBA, r: number) => {
		const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
		for (let i = 0; i <= n; i++) fl.still(mix(a, b, i / n), size * r, col, 0, rand());
	};

	// one wide distribution across a limit, then a narrow one clear of it
	const sp = cols * 0.16, sq = sp * 0.4;
	const mp = 0, mq = -0.45 * sp, limit = 0.55 * sp;
	const peak = cols * 0.12;
	const n = Math.round(peak * sp * 2.5066);
	const values = bell(n);
	const ev = events(wins);
	const each = n / ev.length;
	const stack = new Map<number, number>();
	const prior: { c: number; slot: V3; v: number; e: { t: number; win: Win }; j: number }[] = [];
	let owed = 0, next = 0;
	for (const e of ev) {
		owed += each;
		const m = Math.floor(owed);
		owed -= m;
		for (let j = 0; j < m && next < n; j++) {
			const v = Math.max(-3.1, Math.min(3.1, values[next++]));
			const c = Math.round(mp + v * sp);
			const row = stack.get(c) ?? 0;
			stack.set(c, row + 1);
			prior.push({ c, slot: at(c, row), v, e, j });
		}
	}
	// the narrow one: the same samples in the same order of value (none crosses another on the way)
	const order = [...prior.keys()].sort((a, b) => prior[a].v - prior[b].v);
	const post = new Map<number, number>();
	order.forEach((i, rank) => {
		const q = prior[i];
		const c = Math.round(mq + probit((rank + 0.5) / prior.length) * sq);
		const row = post.get(c) ?? 0;
		post.set(c, row + 1);
		const to = at(c, row);
		const over = q.c >= limit;
		const go = GATHER + rand() * 0.7;
		fall(q.e, q.j, q.slot, [255, 236, 204, 255], over ? PALE : GOLD, 4, go);
		const lift = (Math.abs(to[0] - q.slot[0]) * 0.35 + pitch * 2) * (0.8 + rand() * 0.4);
		fl.add(q.slot, plus(q.slot, 0, lift, 0), plus(to, 0, lift, 0), to, [go, GATHER_D * (0.75 + rand() * 0.25), 0, 5], [rand(), size, 0, 1], over ? PALE : GOLD, GOLD);
	});
	// the line on the water, the limit standing up from it, and what the wide one was, left as a trace
	const span = 3.4 * sp;
	line([cx + (mp - span) * pitch, base, zb], [cx + (mp + span) * pitch, base, zb], pitch * 1.2, FAINT_LINE, 0.7);
	const tall = (n / (sq * 2.5066)) * 1.15;
	line([cx + limit * pitch, base, zb], [cx + limit * pitch, base + tall * pitch, zb], pitch * 0.8, [222, 230, 242, 235], 1);
	for (let c = -span; c <= span; c += 0.9) {
		const h = (n / (sp * 2.5066)) * Math.exp((-0.5 * (c - mp) * (c - mp)) / (sp * sp));
		if (h < 0.4) continue;
		const p: V3 = [cx + c * pitch, base + h * pitch, zb];
		fl.add(p, p, p, p, [GATHER + 0.4, 1.2, 1, 1], [rand(), size * 0.9, 0, 1], [160, 178, 204, 200], [160, 178, 204, 200]);
	}
	return fl.data();
}

// ---- 1b · the outlook over the roof ---------------------------------------------------------------

/** The other ways of the first place: the building's load as a line over its roof. The windows write its
 *  past; from now on it is not one line but many that may come (forecast), a decision taken now that keeps
 *  them under the limit (act), or a tree of choices and chances whose risky side is cut away (branch). */
export type Outlook = 'forecast' | 'act' | 'branch';
/** Where the chart stands: its time from u0 (the start of the past) through un (now) to u1, its value from
 *  `base` (a height of the plate, on the roof) up to `top`, how much nearer than the facade it is (a share of
 *  its distance), how many futures a fan holds and how big the running dots are (fewer and smaller where the
 *  chart is small). */
export type ChartSpec = { u0: number; un: number; u1: number; base: number; top: number; near: number; futures: number; runner: number };

/** the clock of the outlook (s): the past is written, now stands, the limit is drawn, the futures open,
 *  dots start to run along them; DECIDE is when the decision is taken */
const PAST_END = 4.9, NOW_AT = 5.2, LIMIT_AT = 5.7, OPEN: [number, number] = [6.1, 9.1], RUN_AT = 8.2;
export const DECIDE = 10.6;
/** the limit, the load now, and where the futures end up on average and how widely (as values 0…1) */
const LIMIT = 0.76;
const FUTURE = { mid: 0.63, spread: 0.15 }, KEPT = { mid: 0.45, spread: 0.075 };

const RISK: RGBA = [246, 98, 60, 250];
const NEAR_RISK: RGBA = [222, 150, 124, 165];
const PATH: RGBA = [170, 188, 214, 112];
const KEPT_PATH: RGBA = [238, 202, 142, 120];
const TAKEN: RGBA = [244, 204, 140, 230];
const TRACE: RGBA = [150, 162, 184, 110];
const LIMIT_LINE: RGBA = [226, 232, 242, 220];
const WARM: RGBA = [250, 216, 160, 250];

export function outlook(cloud: Cloud, wins: Win[], seed: number, o: ChartSpec, look: Look, way: Outlook): FlowData {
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
	/** a dot that is there from `at`, and from `then` turns into another colour, moves, or goes */
	const change = (a: V3, at: number, ca: RGBA, then: number, b: V3 | null, cb: RGBA, r: number, dur = 1.6) => {
		fl.add(a, a, a, a, [at, 0.5, then, 4], [rand(), size * r, 0, 1], ca, ca);
		if (!b) return;
		const lift = (b[1] - a[1]) * 0.15;
		fl.add(a, plus(a, 0, lift, 0), plus(b, 0, -lift, 0), b, [then, dur, 0, 5], [rand(), size * r, 0, 0.8], ca, cb);
	};

	// the past: each time a window changes, a sample leaves it for the tip of the line; they land in the line's
	// order, so that it grows from its tip without gaps (a later one may fly a little longer)
	const pastY = (x: number) => {
		const r = x / xn;
		return 0.27 + 0.24 * smoothstep(0.05, 0.95, r) + 0.024 * Math.sin(r * 9.1 + 0.6) + 0.012 * Math.sin(r * 23.0 + 1.1);
	};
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
	// now: a faint upright line, the last of the past held bright; the limit across the futures
	const nu = Math.round(across(0, 1) * 0.45);
	for (let i = 0; i <= nu; i++) dot(P(xn, (i / nu) * (LIMIT + 0.1)), 0.75, [200, 210, 226, 120], NOW_AT + (i / nu) * 0.5);
	dot(P(xn, now), 1.9, [255, 226, 176, 255], NOW_AT, 0.3);
	const nl = across(xn, 1);
	for (let i = 0; i <= nl; i++) dot(P(xn + (i / nl) * (1 - xn), LIMIT), 0.95, LIMIT_LINE, LIMIT_AT + (i / nl) * 0.7);

	if (way === 'branch') branch(fl, P, xn, now, size, across, change, rand, size * o.runner);
	else fan(fl, P, xn, now, size, across, change, rand, way, wins, cloud, zf, o.futures, size * o.runner);
	return fl.data();
}

type Rand = () => number;
type At = (x: number, y: number) => V3;
type Change = (a: V3, at: number, ca: RGBA, then: number, b: V3 | null, cb: RGBA, r: number, dur?: number) => void;

/** the colour of a stretch of a future by its value: over the limit it burns */
const riskOf = (y: number, crosses: boolean, calm: RGBA): RGBA => (y > LIMIT ? RISK : crosses ? NEAR_RISK : calm);

/** a dot that runs again and again along a path made of pieces (each a cubic Bézier, with its colours at
 *  either end), from `from` until `until` (0: on and on); a short tail follows it */
function run(fl: Flow, pieces: { p: [V3, V3, V3, V3]; ca: RGBA; cb: RGBA; len: number }[], from: number, until: number, travel: number, period: number, size: number, rand: Rand) {
	const total = pieces.reduce((s, q) => s + q.len, 0);
	const phase = rand() * period;
	for (const [lag, a, r] of [[0, 1, 2.1], [0.05, 0.6, 1.7], [0.1, 0.36, 1.4], [0.15, 0.18, 1.15]] as const) {
		let t = from + phase + lag;
		pieces.forEach((q, j) => {
			const d = (travel * q.len) / total;
			const ends = (j === 0 ? 0.1 : 0) + (j === pieces.length - 1 ? 0.2 : 0);
			fl.add(q.p[0], q.p[1], q.p[2], q.p[3], [t, d, period, 6 + ends], [rand(), size * r, until, 1], tone(q.ca, a), tone(q.cb, a));
			t += d;
		});
	}
}

/** many futures from now, a fan that widens with time; some cross the limit. In `act` a decision taken now
 *  brings every one of them down and closer together, under the limit, and the fan that was is left as a trace */
function fan(fl: Flow, P: At, xn: number, now: number, size: number, across: (a: number, b: number) => number, change: Change, rand: Rand, way: Outlook, wins: Win[], cloud: Cloud, zf: number, M: number, rs: number) {
	const K = 12;
	const shape = (tau: number, o: { mid: number; spread: number }, z: number, w: number) =>
		now + (o.mid - now) * (1 - (1 - tau) * (1 - tau)) + o.spread * Math.sqrt(tau) * (0.8 * z + 0.6 * w);
	// each future: its place in the spread (evenly through the bell) and its own wander
	const zs = Array.from({ length: M }, (_, i) => probit((i + 0.5) / M));
	const knots = (o: { mid: number; spread: number }) =>
		zs.map((z, i) => {
			const r = mulberry32(101 + i);
			let w = 0;
			return Array.from({ length: K + 1 }, (_, j) => {
				if (j > 0) w += gauss(r);
				return shape(j / K, o, z, j > 0 ? w / Math.sqrt(j) : 0);
			});
		});
	/** the value of a future (Catmull-Rom through its knots) at a share s of the futures' time */
	const valueAt = (ys: number[], s: number) => {
		const f = Math.min(K - 1e-6, s * K), j = Math.floor(f), t = f - j;
		const m = (k: number) => (ys[Math.min(K, k + 1)] - ys[Math.max(0, k - 1)]) / (k === 0 || k === K ? 1 : 2);
		const b0 = ys[j], b1 = ys[j] + m(j) / 3, b2 = ys[j + 1] - m(j + 1) / 3, b3 = ys[j + 1], v = 1 - t;
		return v * v * v * b0 + 3 * v * v * t * b1 + 3 * v * t * t * b2 + t * t * t * b3;
	};
	const xOf = (s: number) => xn + s * (1 - xn);
	const before = knots(FUTURE), after = knots(KEPT);
	const n = across(xn, 1);
	const decide = way === 'act';
	before.forEach((ys, i) => {
		const crosses = Array.from({ length: n + 1 }, (_, k) => valueAt(ys, k / n)).some((y) => y > LIMIT);
		for (let k = 1; k <= n; k++) {
			// a little off the step, so the futures do not stand in columns
			const s = Math.min(1, (k + (rand() - 0.5) * 0.7) / n), y = valueAt(ys, s);
			const at = OPEN[0] + s * (OPEN[1] - OPEN[0]) + rand() * 0.3;
			const col = riskOf(y, crosses, PATH);
			if (!decide) {
				fl.add(P(xOf(s), y), P(xOf(s), y), P(xOf(s), y), P(xOf(s), y), [at, 0.5, 0, 1], [rand(), size * (y > LIMIT ? 1.15 : 0.9), 0, 1], col, col);
				continue;
			}
			// the decision reaches the near future first
			const go = DECIDE + 0.35 + s * 0.9 + rand() * 0.15;
			change(P(xOf(s), y), at, col, go, P(xOf(s), valueAt(after[i], s)), KEPT_PATH, y > LIMIT ? 1.15 : 0.85, 1.3 + rand() * 0.3);
		}
		// dots run along the futures; after the decision, along the kept ones
		const pieces = (zz: number[], calm: RGBA, cross: boolean) =>
			Array.from({ length: K }, (_, j) => {
				const ya = zz[j], yb = zz[j + 1];
				const m = (k: number) => (zz[Math.min(K, k + 1)] - zz[Math.max(0, k - 1)]) / (k === 0 || k === K ? 1 : 2);
				const xa = xOf(j / K), xb = xOf((j + 1) / K);
				return {
					p: [P(xa, ya), P(xa + (xb - xa) / 3, ya + m(j) / 3), P(xb - (xb - xa) / 3, yb - m(j + 1) / 3), P(xb, yb)] as [V3, V3, V3, V3],
					ca: riskOf(ya, cross, calm),
					cb: riskOf(yb, cross, calm),
					len: 1
				};
			});
		const bright = (c: RGBA): RGBA => [Math.min(255, c[0] + 40), Math.min(255, c[1] + 36), Math.min(255, c[2] + 30), 255];
		for (let r = 0; r < 2; r++) {
			run(fl, pieces(ys, bright(PATH), crosses), RUN_AT, decide ? DECIDE + 0.3 : 0, 3.4, 4.4, rs, rand);
			// on the kept ones once they have come down near now (the far end is still on its way)
			if (decide) run(fl, pieces(after[i], bright(KEPT_PATH), false), DECIDE + 1.6, 0, 3.4, 4.4, rs, rand);
		}
	});
	if (!decide) return;
	// what the fan was, left as a faint outline: its highest and lowest futures at each time
	for (let k = 1; k <= n; k++) {
		const s = k / n, ys = before.map((y) => valueAt(y, s)).sort((a, b) => a - b);
		for (const y of [ys[0], ys[M - 1]]) fl.add(P(xOf(s), y), P(xOf(s), y), P(xOf(s), y), P(xOf(s), y), [DECIDE + 1.4 + s * 0.6, 0.8, 0, 1], [rand(), size * 0.8, 0, 1], TRACE, TRACE);
	}
	// the decision goes down into the building: a few warm dots from now to its windows
	const lit = wins.filter((w) => w.lit);
	const from = P(xn, now);
	for (let i = 0; i < 64; i++) {
		const w = lit[Math.floor(rand() * lit.length)];
		const to = cloud.at(w.u0 + rand() * (w.u1 - w.u0), w.v0 + rand() * (w.v1 - w.v0), zf - 0.02);
		const t = DECIDE + rand() * 0.45;
		fl.add(from, plus(from, (to[0] - from[0]) * 0.1, (to[1] - from[1]) * 0.05, 0), plus(to, 0, (from[1] - to[1]) * 0.35, 0), to, [t, 0.9 + rand() * 0.3, t + 1.6, 4], [rand(), size * 1.6, 0, 1], [255, 232, 190, 255], GOLD);
	}
	change(from, DECIDE, [255, 226, 176, 255], DECIDE, from, GOLD, 2.6, 0.6);
}

/** a tree of the futures: at now a choice (two ways), then chances twice over; one way leads, by some
 *  chances, over the limit. At DECIDE the other way is taken: the risky side fades to a trace and the taken
 *  side warms */
function branch(fl: Flow, P: At, xn: number, now: number, size: number, across: (a: number, b: number) => number, change: Change, rand: Rand, rs: number) {
	// values at now, after the first chance, after the second: [way][chance…]
	const x1 = xn + (1 - xn) * 0.34, x2 = xn + (1 - xn) * 0.67;
	type Node = { x: number; y: number; kids: Node[]; way: 0 | 1 };
	const leaf = (y: number, way: 0 | 1): Node => ({ x: 1, y, kids: [], way });
	const tree: Node[] = [
		{ x: x1, y: now + 0.11, way: 0, kids: [
			{ x: x2, y: now + 0.22, way: 0, kids: [leaf(now + 0.4, 0), leaf(now + 0.27, 0)] },
			{ x: x2, y: now + 0.06, way: 0, kids: [leaf(now + 0.14, 0), leaf(now - 0.01, 0)] }
		] },
		{ x: x1, y: now - 0.08, way: 1, kids: [
			{ x: x2, y: now - 0.01, way: 1, kids: [leaf(now + 0.07, 1), leaf(now - 0.06, 1)] },
			{ x: x2, y: now - 0.16, way: 1, kids: [leaf(now - 0.11, 1), leaf(now - 0.24, 1)] }
		] }
	];
	const at = (x: number) => OPEN[0] + ((x - xn) / (1 - xn)) * (OPEN[1] - OPEN[0]);
	/** one edge: a soft S from a to b, as dots; returns its Bézier for the running dots */
	const edge = (ax: number, ay: number, b: Node, depth: number) => {
		const d = (b.x - ax) * 0.5;
		const c = [ax, ay, ax + d, ay, b.x - d, b.y, b.x, b.y];
		const pt = (t: number) => {
			const v = 1 - t;
			return [v * v * v * c[0] + 3 * v * v * t * c[2] + 3 * v * t * t * c[4] + t * t * t * c[6], v * v * v * c[1] + 3 * v * v * t * c[3] + 3 * v * t * t * c[5] + t * t * t * c[7]];
		};
		const n = across(ax, b.x);
		const crosses = b.y > LIMIT || (b.kids.length > 0 && b.kids.some((k) => k.y > LIMIT));
		for (let k = 1; k <= n; k++) {
			const [x, y] = pt(k / n);
			const col = riskOf(y, crosses, PATH);
			const r = y > LIMIT ? 1.2 : 1;
			// the way not taken fades to a trace, the way taken warms; the near part first
			const go = DECIDE + 0.2 + depth * 0.3 + (k / n) * 0.3;
			change(P(x, y), at(x) + rand() * 0.2, col, go, P(x, y), b.way === 0 ? tone(col, 0.32) : TAKEN, r, 0.7);
		}
		return { p: [P(c[0], c[1]), P(c[2], c[3]), P(c[4], c[5]), P(c[6], c[7])] as [V3, V3, V3, V3], ca: riskOf(ay, crosses, PATH), cb: riskOf(b.y, crosses, PATH), len: b.x - ax };
	};
	/** a node: a small ring of dots (a chance) */
	const ring = (x: number, y: number, way: 0 | 1, depth: number) => {
		const c = P(x, y);
		const rr = size * 2.6;
		for (let i = 0; i < 7; i++) {
			const a = (i / 7) * Math.PI * 2;
			const p = plus(c, Math.cos(a) * rr, Math.sin(a) * rr, 0);
			change(p, at(x) + 0.15, [214, 222, 236, 230], DECIDE + 0.2 + depth * 0.3, p, way === 0 ? [150, 160, 178, 80] : GOLD, 0.8, 0.6);
		}
	};
	// the choice at now: a small square of dots
	const root = P(xn, now);
	for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) {
		const p = plus(root, dx * size * 2.3, dy * size * 2.3, 0);
		change(p, NOW_AT + 0.3, [226, 232, 242, 240], DECIDE, p, GOLD, 0.85, 0.5);
	}
	const bright = (c: RGBA): RGBA => [Math.min(255, c[0] + 40), Math.min(255, c[1] + 36), Math.min(255, c[2] + 30), 255];
	/** how far up a value of 1 is, in the place's space */
	const lift = P(0, 1)[1] - P(0, 0)[1];
	/** where the chart is small its runners are smaller, and fewer too, or a branch fills up into one rope */
	const dense = (rs / size) ** 2;
	for (const a of tree) {
		const ea = edge(xn, now, a, 0);
		ring(a.x, a.y, a.way, 1);
		for (const b of a.kids) {
			const eb = edge(a.x, a.y, b, 1);
			ring(b.x, b.y, b.way, 2);
			for (const c of b.kids) {
				const ec = edge(b.x, b.y, c, 2);
				const end = P(c.x, c.y), was: RGBA = c.y > LIMIT ? RISK : [214, 222, 236, 230];
				change(end, at(1) + 0.1, was, DECIDE + 0.9, end, a.way === 0 ? tone(was, 0.32) : GOLD, 1.3, 0.6);
				const path = [ea, eb, ec].map((e) => ({ ...e, ca: bright(e.ca), cb: bright(e.cb) }));
				// many dots run each way, at speeds of their own and each on its own slight arc about the branch, so
				// that a branch is a loose bundle that meets at its nodes; after the choice, more along the way taken
				const loose = (e: (typeof path)[number]): (typeof path)[number] => {
					const d = (rand() - 0.5) * 2 * 0.045 * lift;
					return { ...e, p: [e.p[0], plus(e.p[1], 0, d, 0), plus(e.p[2], 0, d, 0), e.p[3]] };
				};
				for (let s = 0; s < Math.round(7 * dense); s++) {
					const t = 2.6 + rand() * 1.0;
					run(fl, path.map(loose), RUN_AT, DECIDE + 0.2, t, t * 1.2, rs, rand);
				}
				if (a.way === 1)
					for (let s = 0; s < Math.round(26 * dense); s++) {
						const t = 2.4 + rand() * 1.2;
						run(fl, path.map((e) => ({ ...loose(e), ca: bright(TAKEN), cb: bright(TAKEN) })), DECIDE + 0.2, 0, t, t * 1.15, rs * 1.1, rand);
					}
			}
		}
	}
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

// ---- 5 · film -------------------------------------------------------------------------------------

/** The fifth place has no working dots: a film of it carries its moving light. */
export const none = (): FlowData => ({ count: 0, f: new Float32Array(0), c: new Uint8Array(0) });
