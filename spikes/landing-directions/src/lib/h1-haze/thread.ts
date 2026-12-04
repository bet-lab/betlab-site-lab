// The thread of light: one crisp vector line drawn on a 2D canvas over the plate. It rests on the
// level line, catches on objects as they come out of the haze, and is thinner the further away it runs.
import { lerp } from './camera.js';

export type ThreadPoint = {
	/** CSS pixels. */
	x: number;
	y: number;
	/** Nearness 0 (far) .. 1 (near): sets the width of the line here. */
	d: number;
	/** 0..1 strength of the small light drawn at this point. */
	node: number;
};

export type Poly = { x: Float32Array; y: Float32Array; w: Float32Array; s: Float32Array; n: number; length: number };

const SAMPLES = 16;

/** Centripetal Catmull-Rom through the points, sampled to a polyline with cumulative length. */
export function buildPoly(pts: ThreadPoint[]): Poly {
	const segs = Math.max(0, pts.length - 1);
	const n = segs * SAMPLES + 1;
	const x = new Float32Array(n);
	const y = new Float32Array(n);
	const w = new Float32Array(n);
	const s = new Float32Array(n);
	let o = 0;
	const at = (i: number) => pts[Math.min(pts.length - 1, Math.max(0, i))];
	for (let i = 0; i < segs; i++) {
		const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
		const d1 = Math.sqrt(Math.hypot(p1.x - p0.x, p1.y - p0.y));
		const d2 = Math.sqrt(Math.hypot(p2.x - p1.x, p2.y - p1.y));
		const d3 = Math.sqrt(Math.hypot(p3.x - p2.x, p3.y - p2.y));
		let b1x = p1.x, b1y = p1.y, b2x = p2.x, b2y = p2.y;
		if (d1 > 1e-3 && d2 > 1e-3) {
			const k = 3 * d1 * (d1 + d2);
			const m = 2 * d1 * d1 + 3 * d1 * d2 + d2 * d2;
			b1x = (d1 * d1 * p2.x - d2 * d2 * p0.x + m * p1.x) / k;
			b1y = (d1 * d1 * p2.y - d2 * d2 * p0.y + m * p1.y) / k;
		} else if (d2 > 1e-3) {
			b1x = p1.x + (p2.x - p1.x) / 3;
			b1y = p1.y + (p2.y - p1.y) / 3;
		}
		if (d3 > 1e-3 && d2 > 1e-3) {
			const k = 3 * d3 * (d3 + d2);
			const m = 2 * d3 * d3 + 3 * d3 * d2 + d2 * d2;
			b2x = (d3 * d3 * p1.x - d2 * d2 * p3.x + m * p2.x) / k;
			b2y = (d3 * d3 * p1.y - d2 * d2 * p3.y + m * p2.y) / k;
		} else if (d2 > 1e-3) {
			b2x = p2.x - (p2.x - p1.x) / 3;
			b2y = p2.y - (p2.y - p1.y) / 3;
		}
		const last = i === segs - 1;
		for (let j = 0; j < SAMPLES + (last ? 1 : 0); j++) {
			const t = j / SAMPLES;
			const a = 1 - t;
			x[o] = a * a * a * p1.x + 3 * a * a * t * b1x + 3 * a * t * t * b2x + t * t * t * p2.x;
			y[o] = a * a * a * p1.y + 3 * a * a * t * b1y + 3 * a * t * t * b2y + t * t * t * p2.y;
			const e = t * t * (3 - 2 * t);
			w[o] = lerp(0.58, 1.5, lerp(p1.d, p2.d, e));
			o++;
		}
	}
	let length = 0;
	for (let i = 1; i < n; i++) {
		length += Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
		s[i] = length;
	}
	return { x, y, w, s, n, length };
}

/** Index and fraction of the sample at arc length `len`. */
function locate(poly: Poly, len: number) {
	const { s, n } = poly;
	if (len <= 0) return { i: 0, f: 0 };
	if (len >= poly.length) return { i: n - 2, f: 1 };
	let lo = 0, hi = n - 1;
	while (hi - lo > 1) {
		const mid = (lo + hi) >> 1;
		if (s[mid] <= len) lo = mid;
		else hi = mid;
	}
	return { i: lo, f: (len - s[lo]) / Math.max(1e-6, s[hi] - s[lo]) };
}

export function pointAt(poly: Poly, len: number) {
	const { i, f } = locate(poly, len);
	return {
		x: lerp(poly.x[i], poly.x[i + 1], f),
		y: lerp(poly.y[i], poly.y[i + 1], f),
		w: lerp(poly.w[i], poly.w[i + 1], f)
	};
}

/** Fill the stretch of the line between two arc lengths as a ribbon of half-width `hw * w`. */
function ribbon(ctx: CanvasRenderingContext2D, poly: Poly, from: number, to: number, hw: number) {
	if (to - from < 0.5 || poly.n < 2) return;
	const a = locate(poly, from);
	const b = locate(poly, to);
	const px: number[] = [], py: number[] = [], pw: number[] = [];
	const push = (i: number, f: number) => {
		px.push(lerp(poly.x[i], poly.x[i + 1], f));
		py.push(lerp(poly.y[i], poly.y[i + 1], f));
		pw.push(lerp(poly.w[i], poly.w[i + 1], f));
	};
	push(a.i, a.f);
	for (let i = a.i + 1; i <= b.i; i++) push(i, 0);
	push(b.i, b.f);
	const m = px.length;
	const lx = new Array<number>(m), ly = new Array<number>(m), rx = new Array<number>(m), ry = new Array<number>(m);
	for (let i = 0; i < m; i++) {
		const i0 = Math.max(0, i - 1), i1 = Math.min(m - 1, i + 1);
		let tx = px[i1] - px[i0], ty = py[i1] - py[i0];
		const tl = Math.hypot(tx, ty) || 1;
		tx /= tl;
		ty /= tl;
		const h = hw * pw[i];
		lx[i] = px[i] - ty * h;
		ly[i] = py[i] + tx * h;
		rx[i] = px[i] + ty * h;
		ry[i] = py[i] - tx * h;
	}
	ctx.beginPath();
	ctx.moveTo(lx[0], ly[0]);
	for (let i = 1; i < m; i++) ctx.lineTo(lx[i], ly[i]);
	for (let i = m - 1; i >= 0; i--) ctx.lineTo(rx[i], ry[i]);
	ctx.closePath();
	ctx.fill();
}

// Widths in CSS px (full width at w = 1). Amber belongs to light only: glow, body, then a pale core.
const PASSES: { width: number; color: string }[] = [
	{ width: 30, color: 'rgba(255, 164, 78, 0.045)' },
	{ width: 15, color: 'rgba(255, 156, 66, 0.09)' },
	{ width: 7, color: 'rgba(255, 148, 52, 0.2)' },
	{ width: 3, color: 'rgba(255, 176, 96, 0.9)' },
	{ width: 1.25, color: 'rgba(255, 247, 232, 1)' }
];

export type DrawOpts = {
	/** 0..1 of the line's length that is drawn, from the left. */
	reveal: number;
	alpha: number;
	/** Thickness multiplier (phones use a slightly finer line). */
	scale: number;
	/** Arc lengths (px) of the running lights; empty for a still frame. */
	comets: number[];
};

export function drawThread(ctx: CanvasRenderingContext2D, poly: Poly, pts: ThreadPoint[], o: DrawOpts) {
	if (o.alpha <= 0.003 || poly.n < 2) return;
	const end = poly.length * o.reveal;
	ctx.save();
	ctx.globalAlpha = o.alpha;
	for (const pass of PASSES) {
		ctx.fillStyle = pass.color;
		ribbon(ctx, poly, 0, end, (pass.width * o.scale) / 2);
	}
	// Lights where the thread touches something.
	for (const p of pts) {
		if (p.node <= 0.02) continue;
		const k = lerp(0.62, 1.3, p.d) * o.scale;
		const r = 26 * k;
		const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
		g.addColorStop(0, `rgba(255, 190, 120, ${0.5 * p.node})`);
		g.addColorStop(0.35, `rgba(255, 160, 70, ${0.16 * p.node})`);
		g.addColorStop(1, 'rgba(255, 160, 70, 0)');
		ctx.fillStyle = g;
		ctx.beginPath();
		ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = `rgba(255, 214, 160, ${0.85 * p.node})`;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(p.x, p.y, (5.5 + 3 * (1 - p.node)) * k, 0, Math.PI * 2);
		ctx.stroke();
		// A ring that opens and fades as the thread catches: gone once it holds.
		const ping = Math.sin(Math.PI * p.node);
		if (ping > 0.02) {
			ctx.strokeStyle = `rgba(255, 196, 132, ${0.6 * ping})`;
			ctx.beginPath();
			ctx.arc(p.x, p.y, (7 + 24 * p.node) * k, 0, Math.PI * 2);
			ctx.stroke();
		}
		ctx.fillStyle = `rgba(255, 250, 240, ${p.node})`;
		ctx.beginPath();
		ctx.arc(p.x, p.y, 2.1 * k, 0, Math.PI * 2);
		ctx.fill();
	}
	// Running lights: a short bright tail and a head.
	for (const len of o.comets) {
		if (len < 0 || len > end) continue;
		const tail = 150 * o.scale;
		const steps = 7;
		for (let j = 0; j < steps; j++) {
			const a0 = len - tail * (1 - j / steps);
			const a1 = len - tail * (1 - (j + 1) / steps);
			ctx.fillStyle = `rgba(255, 252, 244, ${0.1 + 0.13 * j})`;
			ribbon(ctx, poly, Math.max(0, a0), a1, 1.25 * o.scale);
		}
		const h = pointAt(poly, len);
		const r = 15 * h.w * o.scale;
		const g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, r);
		g.addColorStop(0, 'rgba(255, 252, 244, 0.95)');
		g.addColorStop(0.22, 'rgba(255, 206, 146, 0.6)');
		g.addColorStop(1, 'rgba(255, 170, 90, 0)');
		ctx.fillStyle = g;
		ctx.beginPath();
		ctx.arc(h.x, h.y, r, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}
