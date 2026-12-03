// C3 — one bundle of N thin lines, laid out nine ways ("formations"). Every formation gives each
// line the same number of points (M), so any two formations can be morphed point by point.
// All data are synthetic (load.ts) and every drawing is illustrative.
import { HOURS, makeYear, mulberry32, type Year } from './load.js';

export const N = 240;
export const M = 128;

export type Box = { x: number; y: number; w: number; h: number };
export type DecorState = { opacity: number; p: number; time: number; compact: boolean };
export type Pulses = { lines: number[]; from: number; to: number; period: number; size: number; tint: number };

export type Formation = {
	n: number;
	/** n*M*2 — the formation's resting points */
	pos: Float32Array;
	/** optional second state reached during the section's hold (p = 0 → 1) */
	alt: Float32Array | null;
	altW: ((i: number, p: number) => number) | null;
	alpha: Float32Array;
	width: Float32Array;
	/** 0 = ink, 1 = copper, for points before / after `split` */
	head: Float32Array;
	tail: Float32Array;
	split: Int16Array;
	/** paper fill under the line (hidden-line ridge), 0..1 */
	fill: Float32Array;
	/** y down to which the paper fill reaches */
	floor: Float32Array;
	wobble: number;
	pulses: Pulses | null;
	decor: ((ctx: CanvasRenderingContext2D, s: DecorState) => void) | null;
};

// ---------------------------------------------------------------- helpers

export const ss = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

let yearCache: Year | null = null;
function year(): Year {
	if (!yearCache) yearCache = makeYear();
	return yearCache;
}
function profile(i: number, n: number): Float32Array {
	const y = year();
	return y.load[Math.min(y.load.length - 1, Math.floor((i * y.load.length) / n))];
}
/** Catmull–Rom sample of an hourly array at u ∈ [0, 1]. */
function cat(arr: ArrayLike<number>, u: number): number {
	const last = arr.length - 1;
	const h = clamp01(u) * last;
	const i = Math.min(last - 1, Math.floor(h));
	const t = h - i;
	const p0 = arr[Math.max(0, i - 1)];
	const p1 = arr[i];
	const p2 = arr[i + 1];
	const p3 = arr[Math.min(last, i + 2)];
	return (
		0.5 *
		(2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t)
	);
}
/** Inverse normal CDF (Acklam), good enough for drawing. */
function invNorm(p: number): number {
	const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924];
	const b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857];
	const c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878];
	const d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742];
	const pl = 0.02425;
	if (p < pl) {
		const q = Math.sqrt(-2 * Math.log(p));
		return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
	}
	if (p > 1 - pl) {
		const q = Math.sqrt(-2 * Math.log(1 - p));
		return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
	}
	const q = p - 0.5;
	const r = q * q;
	return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
/** Smooth random walk in roughly N(0,1), sampled at u ∈ [0,1]. */
function walk(rand: () => number, knots = 7): (u: number) => number {
	const k = Array.from({ length: knots + 1 }, () => (rand() + rand() + rand() - 1.5) * 2);
	return (u) => {
		const h = clamp01(u) * knots;
		const i = Math.min(knots - 1, Math.floor(h));
		const t = h - i;
		const s = t * t * (3 - 2 * t);
		return k[i] * (1 - s) + k[i + 1] * s;
	};
}

/** Resample a flat polyline [x0,y0,x1,y1,…] to M points by arc length into out at line i. */
function resample(src: number[], out: Float32Array, i: number) {
	const n = src.length / 2;
	const L = new Float64Array(n);
	for (let k = 1; k < n; k++) {
		L[k] = L[k - 1] + Math.hypot(src[2 * k] - src[2 * k - 2], src[2 * k + 1] - src[2 * k - 1]);
	}
	const T = L[n - 1];
	let seg = 1;
	const o = i * M * 2;
	for (let j = 0; j < M; j++) {
		const target = T === 0 ? 0 : (T * j) / (M - 1);
		while (seg < n - 1 && L[seg] < target) seg++;
		const l0 = L[seg - 1];
		const l1 = L[seg];
		const t = l1 > l0 ? (target - l0) / (l1 - l0) : 0;
		out[o + 2 * j] = src[2 * seg - 2] + (src[2 * seg] - src[2 * seg - 2]) * t;
		out[o + 2 * j + 1] = src[2 * seg - 1] + (src[2 * seg + 1] - src[2 * seg - 1]) * t;
	}
}

/** Round the corners of a polyline with quadratic fillets of radius r. */
function fillet(pts: number[], r: number): number[] {
	const n = pts.length / 2;
	if (n < 3) return pts;
	const out = [pts[0], pts[1]];
	for (let k = 1; k < n - 1; k++) {
		const px = pts[2 * k];
		const py = pts[2 * k + 1];
		const ax = pts[2 * k - 2];
		const ay = pts[2 * k - 1];
		const bx = pts[2 * k + 2];
		const by = pts[2 * k + 3];
		const la = Math.hypot(px - ax, py - ay);
		const lb = Math.hypot(bx - px, by - py);
		const rr = Math.min(r, la * 0.5, lb * 0.5);
		if (rr < 0.5) {
			out.push(px, py);
			continue;
		}
		const sx = px - ((px - ax) / la) * rr;
		const sy = py - ((py - ay) / la) * rr;
		const ex = px + ((bx - px) / lb) * rr;
		const ey = py + ((by - py) / lb) * rr;
		for (let s = 0; s <= 8; s++) {
			const t = s / 8;
			const u = 1 - t;
			out.push(u * u * sx + 2 * u * t * px + t * t * ex, u * u * sy + 2 * u * t * py + t * t * ey);
		}
	}
	out.push(pts[2 * n - 2], pts[2 * n - 1]);
	return out;
}

function blank(n: number, decor: Formation['decor'] = null): Formation {
	return {
		n,
		pos: new Float32Array(n * M * 2),
		alt: null,
		altW: null,
		alpha: new Float32Array(n).fill(0.5),
		width: new Float32Array(n).fill(0.6),
		head: new Float32Array(n),
		tail: new Float32Array(n),
		split: new Int16Array(n).fill(M),
		fill: new Float32Array(n),
		floor: new Float32Array(n).fill(1e5),
		wobble: 0,
		pulses: null,
		decor
	};
}

/** Copy a formation's final hold state (alt applied at p = 1) into a plain formation. */
function bake(f: Formation): Formation {
	const b = { ...f, pos: new Float32Array(f.pos), alt: null, altW: null, pulses: null };
	if (f.alt && f.altW) {
		for (let i = 0; i < f.n; i++) {
			const w = f.altW(i, 1);
			const o = i * M * 2;
			for (let k = 0; k < M * 2; k++) b.pos[o + k] = f.pos[o + k] + (f.alt[o + k] - f.pos[o + k]) * w;
		}
	}
	return b;
}

function compose(parts: Formation[], decor: Formation['decor']): Formation {
	const n = parts.reduce((s, p) => s + p.n, 0);
	const f = blank(n, decor);
	let at = 0;
	for (const p of parts) {
		f.pos.set(p.pos, at * M * 2);
		f.alpha.set(p.alpha, at);
		f.width.set(p.width, at);
		f.head.set(p.head, at);
		f.tail.set(p.tail, at);
		f.split.set(p.split, at);
		f.fill.set(p.fill, at);
		f.floor.set(p.floor, at);
		at += p.n;
	}
	return f;
}

// ---------------------------------------------------------------- canvas text

export const INK = [11, 11, 11] as const;
export const COPPER = [180, 96, 47] as const;
export const PAPER = [237, 238, 236] as const;
export const PARA = [74, 74, 72] as const;
const rgba = (c: readonly number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const MONO = '"IBM Plex Mono", ui-monospace, monospace';

function label(
	ctx: CanvasRenderingContext2D,
	text: string,
	x: number,
	y: number,
	o: number,
	align: CanvasTextAlign = 'left',
	color: readonly number[] = PARA,
	size = 11
) {
	if (o <= 0.01) return;
	ctx.font = `400 ${size}px ${MONO}`;
	ctx.textAlign = align;
	ctx.textBaseline = 'alphabetic';
	ctx.fillStyle = rgba(color, o);
	ctx.fillText(text, x, y);
}
function hair(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, a: number, w = 0.75) {
	if (a <= 0.01) return;
	ctx.beginPath();
	ctx.moveTo(x0, y0);
	ctx.lineTo(x1, y1);
	ctx.strokeStyle = rgba(INK, a);
	ctx.lineWidth = w;
	ctx.stroke();
}
function square(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, o: number, solid = false) {
	if (o <= 0.01) return;
	ctx.fillStyle = solid ? rgba(INK, o) : rgba(PAPER, o);
	ctx.fillRect(Math.round(x - s / 2) + 0.5, Math.round(y - s / 2) + 0.5, s, s);
	if (!solid) {
		ctx.strokeStyle = rgba(INK, o);
		ctx.lineWidth = 1;
		ctx.strokeRect(Math.round(x - s / 2) + 0.5, Math.round(y - s / 2) + 0.5, s, s);
	}
}
/** Fill between two curves given as flat arrays of x,y (same x sampling). */
function band(ctx: CanvasRenderingContext2D, xs: number[], lo: number[], hi: number[], a: number) {
	if (a <= 0.005 || xs.length < 2) return;
	ctx.beginPath();
	ctx.moveTo(xs[0], hi[0]);
	for (let k = 1; k < xs.length; k++) ctx.lineTo(xs[k], hi[k]);
	for (let k = xs.length - 1; k >= 0; k--) ctx.lineTo(xs[k], lo[k]);
	ctx.closePath();
	ctx.fillStyle = rgba(COPPER, a);
	ctx.fill();
}

// ---------------------------------------------------------------- F0 / F8: ridgeline

type RidgeOpt = { back: number; amp: number; top: number; envelope: boolean; alpha: number };

function ridge(box: Box, n: number, o: RidgeOpt): Formation {
	const f = blank(n);
	for (let i = 0; i < n; i++) {
		const z = n === 1 ? 1 : i / (n - 1);
		const yb = box.y + box.h * (o.top + (1 - o.top) * Math.pow(z, 1.12));
		const wv = box.w * (o.back + (1 - o.back) * z);
		const x0 = box.x + (box.w - wv) / 2;
		const a = box.h * o.amp * (0.62 + 0.38 * z);
		const prof = profile(i, n);
		const base = i * M * 2;
		for (let j = 0; j < M; j++) {
			const u = j / (M - 1);
			const win = ss(0, 0.07, u) * ss(1, 0.93, u);
			let v = Math.max(0, cat(prof, u) - 0.08) * win;
			if (o.envelope) v *= 0.3 + 0.7 * Math.exp(-(((u - 0.5) / 0.3) ** 2));
			f.pos[base + 2 * j] = x0 + u * wv;
			f.pos[base + 2 * j + 1] = yb - a * v;
		}
		f.alpha[i] = o.alpha * (0.75 + 0.25 * z);
		f.width[i] = 0.55 + 0.25 * z;
		f.fill[i] = 1;
		f.floor[i] = box.y + box.h + 1;
	}
	return f;
}

function opening(box: Box, compact: boolean): Formation {
	const f = ridge(box, N, { back: compact ? 0.5 : 0.56, amp: compact ? 0.26 : 0.32, top: 0.24, envelope: false, alpha: 0.92 });
	f.wobble = 0.9;
	f.decor = (ctx, s) => {
		label(ctx, `${N} synthetic load profiles · illustrative`, box.x, box.y + box.h + (compact ? 18 : 24), s.opacity);
	};
	return f;
}

function horizon(box: Box, compact: boolean): Formation {
	const f = ridge(box, N, { back: 0.72, amp: compact ? 0.34 : 0.42, top: 0.3, envelope: true, alpha: 0.7 });
	f.wobble = 0.7;
	return f;
}

// ---------------------------------------------------------------- F1: one bundle (all profiles overlaid)

function overlay(box: Box, compact: boolean): Formation {
	const f = blank(N);
	const med = new Float64Array(M);
	const col: number[] = [];
	for (let j = 0; j < M; j++) {
		col.length = 0;
		for (let i = 0; i < N; i++) col.push(cat(profile(i, N), j / (M - 1)));
		col.sort((a, b) => a - b);
		med[j] = col[Math.floor(N / 2)];
	}
	const Y = (v: number) => box.y + box.h * (0.9 - 0.78 * v);
	for (let i = 0; i < N; i++) {
		const prof = profile(i, N);
		const base = i * M * 2;
		for (let j = 0; j < M; j++) {
			const u = j / (M - 1);
			f.pos[base + 2 * j] = box.x + u * box.w;
			f.pos[base + 2 * j + 1] = Y(cat(prof, u));
		}
		f.alpha[i] = 0.17;
		f.width[i] = 0.6;
	}
	f.wobble = 0.5;
	f.decor = (ctx, s) => {
		const o = s.opacity;
		hair(ctx, box.x, Y(0) + 0.5, box.x + box.w, Y(0) + 0.5, 0.5 * o);
		ctx.beginPath();
		for (let j = 0; j < M; j++) {
			const x = box.x + (j / (M - 1)) * box.w;
			if (j === 0) ctx.moveTo(x, Y(med[j]));
			else ctx.lineTo(x, Y(med[j]));
		}
		ctx.strokeStyle = rgba(INK, 0.9 * o);
		ctx.lineWidth = 1.25;
		ctx.stroke();
		label(ctx, `${N} profiles, one bundle`, box.x, Y(0) + 20, o);
		if (!compact) label(ctx, 'median ——', box.x + box.w, Y(0) + 20, o, 'right');
	};
	return f;
}

// ---------------------------------------------------------------- F2: renewable network

type Pt = [number, number];
const NET_NODES: Record<string, Pt> = {
	A: [0.14, 0.2], B: [0.4, 0.2], C: [0.66, 0.2], D: [0.9, 0.2],
	E: [0.14, 0.46], F: [0.4, 0.46], Mx: [0.53, 0.46], G: [0.66, 0.46], H: [0.9, 0.46],
	I: [0.4, 0.7], J: [0.66, 0.7], Nx: [0.78, 0.7], K: [0.9, 0.7],
	S0: [0.02, 0.2], S1: [0.14, 0.8],
	b1: [0.4, 0.06], b2: [0.66, 0.06], b3: [0.98, 0.2], b4: [0.98, 0.46], b5: [0.98, 0.7],
	b6: [0.9, 0.82], b7: [0.66, 0.82], b8: [0.4, 0.82], b9: [0.53, 0.33], b10: [0.78, 0.58]
};
const NET_EDGES = [
	'S0-A', 'A-B', 'B-C', 'C-D', 'E-F', 'F-Mx', 'Mx-G', 'G-H', 'A-E', 'B-F', 'C-G', 'D-H', 'F-I', 'G-J', 'H-K',
	'I-J', 'J-Nx', 'Nx-K', 'E-S1', 'B-b1', 'C-b2', 'D-b3', 'H-b4', 'K-b5', 'K-b6', 'J-b7', 'I-b8', 'Mx-b9', 'Nx-b10'
];
const NET_SOURCES = ['S0', 'S1'];
const NET_BUILDINGS = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'b10'];

function shortest(from: string, to: string): string[] {
	const adj: Record<string, string[]> = {};
	for (const e of NET_EDGES) {
		const [a, b] = e.split('-');
		(adj[a] ??= []).push(b);
		(adj[b] ??= []).push(a);
	}
	const dist: Record<string, number> = { [from]: 0 };
	const prev: Record<string, string> = {};
	const todo = new Set(Object.keys(NET_NODES));
	while (todo.size) {
		let u = '';
		let best = Infinity;
		for (const k of todo) if ((dist[k] ?? Infinity) < best) ((best = dist[k]), (u = k));
		if (!u) break;
		todo.delete(u);
		if (u === to) break;
		for (const v of adj[u] ?? []) {
			const [ax, ay] = NET_NODES[u];
			const [bx, by] = NET_NODES[v];
			const d = best + Math.abs(ax - bx) + Math.abs(ay - by);
			if (d < (dist[v] ?? Infinity) - 1e-9) {
				dist[v] = d;
				prev[v] = u;
			}
		}
	}
	const path = [to];
	while (path[0] !== from) path.unshift(prev[path[0]]);
	return path;
}

function network(box: Box, n: number, compact: boolean, withDecor = true): Formation {
	const f = blank(n);
	const s = Math.min(box.w, box.h / 0.88);
	const ox = box.x + (box.w - s) / 2;
	const oy = box.y + (box.h - s * 0.88) / 2;
	const P = (k: string): Pt => [ox + NET_NODES[k][0] * s, oy + NET_NODES[k][1] * s];
	const pairs: string[][] = [];
	for (const a of NET_SOURCES) for (const b of NET_BUILDINGS) pairs.push(shortest(a, b));
	const per = Math.ceil(n / pairs.length);
	const lane = n < N ? 1.2 : compact ? 2.2 : 3.6;
	const gap = n < N ? 0.35 : compact ? 0.4 : 0.62;
	for (let i = 0; i < n; i++) {
		const pi = i % pairs.length;
		const k = Math.floor(i / pairs.length);
		const src = pi < NET_BUILDINGS.length ? 0 : 1;
		const off = (src === 0 ? -lane : lane) + (k - (per - 1) / 2) * gap;
		const pts: number[] = [];
		for (const node of pairs[pi]) {
			const [x, y] = P(node);
			pts.push(x + off, y + off);
		}
		resample(fillet(pts, n < N ? 4 : 9), f.pos, i);
		f.alpha[i] = n < N ? 0.5 : 0.3;
		f.width[i] = 0.55;
	}
	f.pulses = {
		lines: Array.from({ length: 12 }, (_, k) => (k * 37) % n),
		from: 0,
		to: M - 1,
		period: 5200,
		size: 2,
		tint: 0
	};
	if (!withDecor) {
		f.pulses = null;
		return f;
	}
	f.decor = (ctx, st) => {
		const o = st.opacity;
		// sources: a PV-T field (hatched panel) and a ground loop (borehole grid)
		const [sx, sy] = P('S0');
		ctx.fillStyle = rgba(PAPER, o);
		ctx.fillRect(sx - 7, sy - 9, 14, 18);
		ctx.strokeStyle = rgba(INK, o);
		ctx.lineWidth = 1;
		ctx.strokeRect(sx - 6.5, sy - 8.5, 13, 17);
		for (let k = 0; k < 4; k++) hair(ctx, sx - 6.5, sy - 5 + k * 3.5, sx + 6.5, sy - 5 + k * 3.5, 0.8 * o, 0.6);
		const [gx, gy] = P('S1');
		ctx.fillStyle = rgba(PAPER, o);
		ctx.fillRect(gx - 12, gy - 4, 24, 16);
		for (let r = 0; r < 2; r++)
			for (let c = 0; c < 3; c++) {
				ctx.beginPath();
				ctx.arc(gx - 8 + c * 8, gy + 2 + r * 7, 2, 0, Math.PI * 2);
				ctx.strokeStyle = rgba(INK, o);
				ctx.lineWidth = 0.9;
				ctx.stroke();
			}
		for (const b of NET_BUILDINGS) {
			const [x, y] = P(b);
			square(ctx, x, y, compact ? 6 : 8, o);
		}
		label(ctx, 'PV-T field', sx - 7, sy - 16, o);
		label(ctx, 'ground loop', gx - 12, gy + 28, o);
		const [bx, by] = P('b3');
		if (!compact) label(ctx, 'building', bx + 8, by - 10, o, 'right');
		label(ctx, 'illustrative', box.x + box.w, box.y + box.h + 18, o, 'right');
	};
	return f;
}

// ---------------------------------------------------------------- F3: ensemble forecast fan

function fanCurve(): Float32Array {
	const y = year();
	const d0 = 160;
	const arr = new Float32Array(2 * HOURS + 1);
	for (let h = 0; h <= 2 * HOURS; h++) {
		const d = d0 + Math.floor(h / HOURS);
		arr[h] = y.load[Math.min(y.load.length - 1, d)][h % HOURS];
	}
	return arr;
}

function quantileCols(pos: Float32Array, n: number, from: number) {
	const xs: number[] = [];
	const q: number[][] = [[], [], [], [], []];
	const col: number[] = [];
	for (let j = from; j < M; j++) {
		col.length = 0;
		for (let i = 0; i < n; i++) col.push(pos[i * M * 2 + 2 * j + 1]);
		col.sort((a, b) => a - b);
		xs.push(pos[2 * j]);
		[0.1, 0.25, 0.5, 0.75, 0.9].forEach((p, k) => q[k].push(col[Math.floor(p * (n - 1))]));
	}
	return { xs, q };
}

function fan(box: Box, n: number, compact: boolean, withDecor = true): Formation {
	const f = blank(n);
	f.alt = new Float32Array(n * M * 2);
	const curve = fanCurve();
	const xs = 0.36;
	const split = Math.round(xs * (M - 1));
	const rand = mulberry32(31);
	const Y = (v: number) => box.y + box.h * (0.86 - 0.66 * v);
	const zs = Array.from({ length: n }, (_, i) => invNorm((i + 0.5) / n));
	for (let i = 0; i < n; i++) {
		const w = walk(rand, 6);
		const base = i * M * 2;
		for (let j = 0; j < M; j++) {
			const u = j / (M - 1);
			const x = box.x + u * box.w;
			const m = cat(curve, 0.18 + u * 0.68);
			const lead = Math.max(0, (u - xs) / (1 - xs));
			const sig = 0.13 * Math.pow(lead, 0.8) * (0.55 + m);
			const v = m + sig * (0.78 * zs[i] * (zs[i] > 0 ? 1.15 : 1) + 0.42 * w(lead));
			f.pos[base + 2 * j] = x;
			f.pos[base + 2 * j + 1] = Y(m);
			f.alt[base + 2 * j] = x;
			f.alt[base + 2 * j + 1] = Y(v);
		}
		f.alpha[i] = n < N ? 0.3 : 0.2;
		f.width[i] = 0.6;
		f.head[i] = 0;
		f.tail[i] = 1;
		f.split[i] = split;
	}
	const az = zs.map((z) => Math.min(1, Math.abs(z) / 2.2));
	f.altW = (i, p) => ss(0.04 + 0.16 * az[i], 0.42 + 0.2 * az[i], p);
	if (!withDecor) return f;
	const qc = quantileCols(f.alt, n, split);
	const xSplit = box.x + xs * box.w;
	f.decor = (ctx, st) => {
		const o = st.opacity;
		const wm = ss(0.08, 0.55, st.p);
		const med = qc.q[2];
		const lerpQ = (k: number) => qc.q[k].map((v, c) => med[c] + (v - med[c]) * wm);
		band(ctx, qc.xs, lerpQ(0), lerpQ(4), 0.12 * o);
		band(ctx, qc.xs, lerpQ(1), lerpQ(3), 0.2 * o);
		// the issue line: a dotted hairline at the split
		ctx.save();
		ctx.setLineDash([1, 3]);
		hair(ctx, xSplit + 0.5, box.y + 4, xSplit + 0.5, box.y + box.h, 0.55 * o);
		ctx.restore();
		label(ctx, 'observed', xSplit - 8, box.y + 12, o, 'right');
		label(ctx, compact ? `${n} futures` : `forecast · ${n} ensemble members`, xSplit + 8, box.y + 12, o);
		const lx = box.x + box.w;
		const ly = box.y + box.h + 18;
		if (!compact) {
			label(ctx, 'p10–90   p25–75   illustrative', lx, ly, o, 'right');
			const tw = ctx.measureText('p10–90   p25–75   illustrative').width;
			ctx.fillStyle = rgba(COPPER, 0.15 * o);
			ctx.fillRect(lx - tw - 18, ly - 8, 12, 7);
			ctx.fillStyle = rgba(COPPER, 0.32 * o);
			ctx.fillRect(lx - tw + 56, ly - 8, 12, 7);
		} else label(ctx, 'illustrative', lx, ly, o, 'right');
	};
	return f;
}

// ---------------------------------------------------------------- F4: transfer learning network

function transfer(box: Box, n: number, compact: boolean, withDecor = true): Formation {
	const f = blank(n);
	f.alt = new Float32Array(n * M * 2);
	const SRC = 5;
	const xw = box.x + box.w * 0.4;
	const waistLen = box.w * 0.075;
	const yw = box.y + box.h * 0.5;
	const xt = box.x + box.w * (compact ? 0.68 : 0.7);
	const yt = yw;
	const hw = n < N ? 3 : compact ? 5 : 7;
	const S: Pt[] = Array.from({ length: SRC }, (_, k) => [box.x + box.w * 0.035, box.y + box.h * (0.1 + (0.8 * k) / (SRC - 1))]);
	const spread = n < N ? 6 : compact ? 14 : 24;
	const seg1 = 60;
	const seg2 = 34;
	const seg3 = M - seg1 - seg2; // 34 forecast points
	const prof = year().load[200];
	const rand = mulberry32(77);
	const split = seg1 + seg2 - 1;
	const cub = (a: number, b: number, c: number, d: number, t: number) => {
		const u = 1 - t;
		return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
	};
	for (let i = 0; i < n; i++) {
		const r = n === 1 ? 0.5 : i / (n - 1);
		const k = Math.min(SRC - 1, Math.floor((i * SRC) / n));
		const inGroup = (i * SRC) / n - k; // 0..1 within the source
		const [sx, sy0] = S[k];
		const sy = sy0 + (inGroup - 0.5) * spread;
		const wy = yw + (r - 0.5) * 2 * hw;
		const base = i * M * 2;
		let j = 0;
		for (; j < seg1; j++) {
			const t = j / (seg1 - 1);
			const x = cub(sx, sx + box.w * 0.2, xw - box.w * 0.17, xw, t);
			const y = cub(sy, sy, wy, wy, t);
			f.pos[base + 2 * j] = f.alt[base + 2 * j] = x;
			f.pos[base + 2 * j + 1] = f.alt[base + 2 * j + 1] = y;
		}
		const ty = yt + (r - 0.5) * 1.2;
		// through the waist: a short parallel run (the model), then one tight cable to the building
		const PAR = 10;
		for (let q = 1; q <= PAR; q++, j++) {
			f.pos[base + 2 * j] = f.alt[base + 2 * j] = xw + (q / PAR) * waistLen;
			f.pos[base + 2 * j + 1] = f.alt[base + 2 * j + 1] = wy;
		}
		const x2 = xw + waistLen;
		for (let q = 1; q <= seg2 - PAR; q++, j++) {
			const t = q / (seg2 - PAR);
			const x = x2 + (xt - x2) * t;
			const y = wy + (ty - wy) * ss(0, 1, t);
			f.pos[base + 2 * j] = f.alt[base + 2 * j] = x;
			f.pos[base + 2 * j + 1] = f.alt[base + 2 * j + 1] = y;
		}
		// the new building's forecast: collapsed at the building, drawn out during the hold
		const z = invNorm(clamp01(r * 0.98 + 0.01));
		const w = walk(rand, 4);
		const v0 = cat(prof, 0.3);
		for (let q = 1; q <= seg3; q++, j++) {
			const s = q / seg3;
			const v = cat(prof, 0.3 + s * 0.62) - v0;
			const sig = box.h * 0.032 * Math.pow(s, 0.7);
			f.pos[base + 2 * j] = xt;
			f.pos[base + 2 * j + 1] = ty;
			f.alt[base + 2 * j] = xt + s * (box.x + box.w - xt);
			f.alt[base + 2 * j + 1] = ty - v * box.h * 0.3 + sig * (0.85 * z + 0.22 * w(s));
		}
		f.alpha[i] = n < N ? 0.4 : 0.3;
		f.width[i] = 0.55;
		f.tail[i] = 1;
		f.split[i] = split;
	}
	f.altW = (i, p) => ss(0.12 + 0.06 * Math.abs((i / (n - 1)) * 2 - 1), 0.62, p);
	f.pulses = {
		lines: Array.from({ length: 15 }, (_, k) => Math.floor(((k + 0.5) * n) / 15)),
		from: 0,
		to: split,
		period: 3600,
		size: 2.5,
		tint: 1
	};
	if (!withDecor) {
		f.pulses = null;
		return f;
	}
	const qc = quantileCols(f.alt, n, split);
	const names = ['A', 'B', 'C', 'D', 'E'];
	f.decor = (ctx, st) => {
		const o = st.opacity;
		const wm = ss(0.12, 0.62, st.p);
		S.forEach(([x, y], k) => {
			// a source building: a slim bar the size of the ribbon it sends
			ctx.fillStyle = rgba(PAPER, o);
			ctx.fillRect(Math.round(x - 3) + 0.5, Math.round(y - spread / 2 - 4) + 0.5, 5, Math.round(spread + 8));
			ctx.strokeStyle = rgba(INK, o);
			ctx.lineWidth = 1;
			ctx.strokeRect(Math.round(x - 3) + 0.5, Math.round(y - spread / 2 - 4) + 0.5, 5, Math.round(spread + 8));
			const below = k > 2;
			const ly = below ? y + spread / 2 + 20 : y - spread / 2 - 12;
			label(ctx, compact ? names[k] : `building ${names[k]}`, x - 3, ly, o);
		});
		// the model: a narrow channel the whole bundle passes through
		const cy0 = Math.round(yw - hw - 6) + 0.5;
		const cy1 = Math.round(yw + hw + 6) + 0.5;
		hair(ctx, xw, cy0, xw + waistLen, cy0, 0.8 * o);
		hair(ctx, xw, cy1, xw + waistLen, cy1, 0.8 * o);
		label(ctx, 'shared model', xw + waistLen / 2, cy1 + 18, o, 'center');
		const med = qc.q[2];
		const xsW = qc.xs.map((x) => xt + (x - xt) * wm);
		const L = (k: number) => qc.q[k].map((v, c) => yt + (med[c] - yt) * wm + (v - med[c]) * wm);
		band(ctx, xsW, L(0), L(4), 0.12 * o);
		band(ctx, xsW, L(1), L(3), 0.2 * o);
		square(ctx, xt, yt, 10, o, true);
		label(ctx, 'new building', xt, yt + (compact ? 20 : 24), o, 'center', INK);
		const lastC = qc.xs.length - 1;
		label(ctx, compact ? 'forecast' : 'its forecast', box.x + box.w, Math.min(...qc.q[0].slice(Math.floor(lastC * 0.55))) - 12, o * ss(0.5, 0.75, st.p), 'right', COPPER);
		label(ctx, 'illustrative', box.x + box.w, box.y + box.h + 18, o, 'right');
	};
	return f;
}

// ---------------------------------------------------------------- F5: exergy flow

const EX_STATIONS = [0.2, 0.4, 0.6, 0.79];
const EX_LOSS = [0.3, 0.2, 0.15, 0.1];
const EX_NAMES = ['plant', 'storage', 'network', 'room'];

function exergy(box: Box, n: number, compact: boolean, withDecor = true): Formation {
	const f = blank(n);
	f.alt = new Float32Array(n * M * 2);
	const g = Math.min(compact ? 0.62 : 1.2, (box.h * 0.46) / n);
	const y0 = box.y + box.h * (n < N ? 0.12 : 0.2);
	const yf = box.y + box.h * 0.98;
	const rMin = n < N ? 6 : compact ? 10 : 18;
	// group of each strand: bottom strands leave first
	const group = new Int8Array(n).fill(-1);
	let keep = n;
	const groupTop: number[] = [];
	const groupBottom: number[] = [];
	EX_LOSS.forEach((l, k) => {
		const cnt = Math.round(l * n);
		groupBottom.push(keep - 1);
		groupTop.push(keep - cnt);
		for (let r = keep - cnt; r < keep; r++) group[r] = k;
		keep -= cnt;
	});
	for (let r = 0; r < n; r++) {
		const y = y0 + r * g;
		const straight = [box.x, y, box.x + box.w, y];
		resample(straight, f.pos, r);
		const k = group[r];
		if (k < 0) {
			resample(straight, f.alt, r);
		} else {
			const cx = box.x + box.w * EX_STATIONS[k];
			const cy = y0 + groupBottom[k] * g + rMin;
			const R = cy - y;
			const pts = [box.x, y, cx, y];
			for (let s = 1; s <= 16; s++) {
				const a = (s / 16) * (Math.PI / 2);
				pts.push(cx + R * Math.sin(a), cy - R * Math.cos(a));
			}
			pts.push(cx + R, yf);
			resample(pts, f.alt, r);
		}
		f.alpha[r] = n < N ? 0.55 : 0.42;
		f.width[r] = 0.55;
	}
	const win = (k: number) => [0.06 + 0.2 * k, 0.24 + 0.2 * k] as const;
	f.altW = (i, p) => {
		const k = group[i];
		if (k < 0) return 0;
		const [a, b] = win(k);
		// inner strands of a group turn a touch later, so the bend opens like a fan
		const lag = ((groupBottom[k] - i) / Math.max(1, groupBottom[k] - groupTop[k])) * 0.05;
		return ss(a + lag, b + lag, p);
	};
	if (!withDecor) return f;
	f.decor = (ctx, st) => {
		const o = st.opacity;
		label(ctx, compact ? 'in · 100' : 'exergy in · 100', box.x, y0 - 14, o);
		let left = 100;
		EX_STATIONS.forEach((u, k) => {
			const x = box.x + box.w * u + 0.5;
			hair(ctx, x, y0 - 22, x, y0 - 8, 0.6 * o);
			label(ctx, EX_NAMES[k], x, y0 - 28, o, 'center');
			const [a, b] = win(k);
			const shown = o * ss(a + 0.08, b, st.p);
			const R = (groupBottom[k] - groupTop[k]) * g + rMin;
			left -= EX_LOSS[k] * 100;
			label(ctx, `−${Math.round(EX_LOSS[k] * 100)}`, x + R + 6, yf - 4, shown, 'left', PARA, compact ? 10 : 11);
		});
		const yr = y0 + keep * g + 16;
		label(ctx, `out · ${Math.round(left)}`, box.x + box.w, yr, o * ss(0.7, 0.9, st.p), 'right', INK);
		if (!compact) label(ctx, 'exergy destroyed', box.x, yf - 4, o * ss(0.1, 0.3, st.p));
		label(ctx, 'illustrative', box.x + box.w, box.y + box.h + 18, o, 'right');
	};
	return f;
}

// ---------------------------------------------------------------- F6: software plates

function cyclePlate(box: Box, n: number): Formation {
	const f = blank(n);
	// a refrigerant cycle on a pressure–enthalpy chart, nested
	const shape: Pt[] = [
		[0.24, 0.78],
		[0.66, 0.78],
		[0.84, 0.26],
		[0.3, 0.26],
		[0.24, 0.78]
	];
	const cx = box.x + box.w * 0.52;
	const cy = box.y + box.h * 0.52;
	for (let i = 0; i < n; i++) {
		const s = 0.35 + (0.65 * i) / (n - 1);
		const pts: number[] = [];
		for (const [u, v] of shape) pts.push(cx + (box.x + u * box.w - cx) * s, cy + (box.y + v * box.h - cy) * s);
		resample(fillet(pts, 6 * s), f.pos, i);
		f.alpha[i] = 0.45;
		f.width[i] = 0.55;
	}
	return f;
}
function textPlate(box: Box, n: number): Formation {
	const f = blank(n);
	const rand = mulberry32(5);
	for (let i = 0; i < n; i++) {
		const y = box.y + box.h * 0.12 + (i * box.h * 0.78) / (n - 1);
		const para = i % 12 === 11;
		const len = para ? 0.25 + rand() * 0.2 : 0.62 + rand() * 0.18;
		resample([box.x + box.w * 0.18, y, box.x + box.w * (0.18 + len), y], f.pos, i);
		f.alpha[i] = 0.5;
		f.width[i] = 0.55;
	}
	return f;
}

function software(box: Box, compact: boolean): Formation {
	const gut = compact ? 12 : 24;
	const cw = (box.w - gut) / 2;
	const chh = (box.h - gut) / 2;
	const cell = (c: number, r: number): Box => ({ x: box.x + c * (cw + gut), y: box.y + r * (chh + gut), w: cw, h: chh });
	const inset = (b: Box, k: number): Box => ({ x: b.x + k, y: b.y + k + 10, w: b.w - 2 * k, h: b.h - 2 * k - 16 });
	const n = N / 4;
	const cells = [cell(0, 0), cell(1, 0), cell(0, 1), cell(1, 1)];
	const parts = [
		cyclePlate(inset(cells[0], 12), n),
		ridge(inset(cells[1], 14), n, { back: 0.6, amp: 0.36, top: 0.25, envelope: false, alpha: 0.85 }),
		bake(exergy(inset(cells[2], 16), n, true, false)),
		textPlate(inset(cells[3], 12), n)
	];
	const names = ['TMHP', 'DeepTimeSeries', 'enex-analysis-engine', 'reference-validator'];
	return compose(parts, (ctx, st) => {
		const o = st.opacity;
		cells.forEach((b, k) => {
			ctx.strokeStyle = rgba(INK, 0.2 * o);
			ctx.lineWidth = 0.5;
			ctx.strokeRect(Math.round(b.x) + 0.5, Math.round(b.y) + 0.5, Math.round(b.w), Math.round(b.h));
			label(ctx, String(k + 1).padStart(2, '0'), b.x + 10, b.y + 18, o, 'left', INK);
			if (!compact) label(ctx, names[k], b.x + b.w - 10, b.y + 18, o, 'right');
		});
		const tp = inset(cells[3], 12);
		for (const row of [5, 17, 29, 41]) {
			const y = tp.y + tp.h * 0.12 + (row * tp.h * 0.78) / (n - 1);
			const x = tp.x + tp.w * 0.08;
			ctx.beginPath();
			ctx.moveTo(x - 4, y - 1);
			ctx.lineTo(x - 1, y + 2);
			ctx.lineTo(x + 4, y - 4);
			ctx.strokeStyle = rgba(INK, 0.85 * o);
			ctx.lineWidth = 1;
			ctx.stroke();
		}
	});
}

// ---------------------------------------------------------------- F7: the four topics as emblems

function emblems(box: Box, compact: boolean): Formation {
	const gut = compact ? 12 : 28;
	const cw = (box.w - gut) / 2;
	const chh = (box.h - gut) / 2;
	const cell = (c: number, r: number): Box => ({ x: box.x + c * (cw + gut), y: box.y + r * (chh + gut), w: cw, h: chh });
	const inset = (b: Box): Box => ({ x: b.x + 6, y: b.y + 26, w: b.w - 12, h: b.h - 36 });
	const n = N / 4;
	const cells = [cell(0, 0), cell(1, 0), cell(0, 1), cell(1, 1)];
	const parts = [
		network(inset(cells[0]), n, true, false),
		bake(fan(inset(cells[1]), n, true, false)),
		bake(transfer(inset(cells[2]), n, true, false)),
		bake(exergy(inset(cells[3]), n, true, false))
	];
	const names = ['networks', 'uncertainty', 'learning', 'exergy'];
	return compose(parts, (ctx, st) => {
		cells.forEach((b, k) => {
			hair(ctx, b.x, Math.round(b.y) + 0.5, b.x + b.w, Math.round(b.y) + 0.5, 0.25 * st.opacity, 0.5);
			label(ctx, `${String(k + 1).padStart(2, '0')}  ${names[k]}`, b.x, b.y + 16, st.opacity, 'left', INK);
		});
	});
}

// ---------------------------------------------------------------- dispatch

export const FORMATIONS = 9;

export function build(k: number, box: Box, compact: boolean): Formation {
	switch (k) {
		case 0:
			return opening(box, compact);
		case 1:
			return overlay(box, compact);
		case 2:
			return network(box, N, compact);
		case 3:
			return fan(box, N, compact);
		case 4:
			return transfer(box, N, compact);
		case 5:
			return exergy(box, N, compact);
		case 6:
			return software(box, compact);
		case 7:
			return emblems(box, compact);
		default:
			return horizon(box, compact);
	}
}

/** Where each formation sits in the fixed full-viewport field. */
export function boxFor(k: number, W: number, H: number): Box {
	if (W < 700) {
		if (k === 0) return { x: 16, y: 132, w: W - 32, h: H * 0.6 - 132 };
		return { x: 20, y: 84, w: W - 40, h: H * 0.44 - 84 };
	}
	const ch = W >= 1024 ? 129 : 32;
	if (k === 0) return { x: ch, y: 120, w: W - 2 * ch, h: H - 120 - 178 };
	if (k === 8) return { x: 0, y: H * 0.56, w: W, h: H * 0.4 };
	const top = 132;
	const bottom = 86;
	if (k === 7) return { x: ch, y: top, w: W * 0.4 - ch, h: H - top - bottom };
	const x = Math.round(W * 0.45);
	return { x, y: top, w: W - ch - x, h: H - top - bottom };
}
