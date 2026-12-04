// Window markers and the coloured threads that leave them, drawn on a Canvas 2D layer above the
// photographs and the loom. On wide screens each thread is a cubic curve from its marker to the
// left edge of the fabric at its band's first pick, with a shadow on the wall that falls farthest
// mid-span. On phones (v2) a thread runs behind the print: it comes out of the print's left edge in
// an arc concentric with its neighbours, hangs down a lane beside the loom in its own slot and turns
// into its band — an ordered warp of evenly spaced threads instead of a bundle across the photo.

type P = { x: number; y: number };
type R = { x: number; y: number; w: number; h: number };

export type Marker = {
	at: P;
	/** Clip box: the visible image of the print the marker sits on. */
	clip: R;
	opacity: number;
	/** Seconds since the marker lit (negative: not yet). */
	age: number;
	size: number;
	/** Phones: 0..1 while the marker answers its thread leaving (a second ring), else -1. */
	call: number;
};

export type Thread = {
	from: P;
	to: P;
	/** Travelled fraction 0..1. */
	q: number;
	color: number[];
	alpha: number;
	/** Hangs loose from its marker before it travels (the opening teaser). */
	dangle: boolean;
	seed: number;
	/**
	 * Phones: the print the thread runs behind and its slot in the lane. `reach` (the outermost slot
	 * of the threads sharing this print) keeps their arcs concentric when the print is short; `run`
	 * makes the thread leave from the print's bottom edge instead, at `x`, and walk along the wall at
	 * height `yh` to its slot (the salon prints on top).
	 */
	lane?: { behind: R; slot: number; reach?: number; run?: { x: number; y0: number; yh: number } };
};

const mix = (a: P, b: P, t: number): P => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** First part [0, t] of a cubic Bézier (de Casteljau). */
function splitCubic(p0: P, p1: P, p2: P, p3: P, t: number): [P, P, P, P] {
	const a = mix(p0, p1, t);
	const b = mix(p1, p2, t);
	const c = mix(p2, p3, t);
	const d = mix(a, b, t);
	const e = mix(b, c, t);
	return [p0, a, d, mix(d, e, t)];
}

const css = (c: number[], k = 1, a = 1) =>
	`rgba(${Math.round(Math.min(255, c[0] * 255 * k))},${Math.round(Math.min(255, c[1] * 255 * k))},${Math.round(Math.min(255, c[2] * 255 * k))},${a})`;

function curve(t: Thread, time: number, sway: boolean): [P, P, P, P] {
	const m = t.from;
	const e = t.to;
	const dx = e.x - m.x;
	const dy = e.y - m.y;
	const k = Math.min(170, Math.max(64, Math.abs(dx) * 0.3));
	const sag = 22 + Math.abs(dx) * 0.1;
	const w = sway ? Math.sin(time * 0.8 + t.seed * 1.7) * (1.4 + (1 - t.q) * 2.5) : 0;
	const c2 = { x: e.x - k, y: e.y + sag * 0.3 + w * 0.6 };
	const c1 = { x: m.x + (c2.x - m.x) * 0.36, y: m.y + dy * 0.18 + sag + w };
	let pts: [P, P, P, P] = [m, c1, c2, e];
	if (t.q < 1) pts = splitCubic(m, c1, c2, e, Math.max(0.0001, t.q));
	if (t.dangle) {
		// Before it travels the thread hangs a few centimetres below its marker and sways.
		const s = sway ? Math.sin(time * 1.3 + t.seed) * 3 : 0;
		const len = 72;
		const hang: [P, P, P, P] = [
			m,
			{ x: m.x + 12, y: m.y + len * 0.3 },
			{ x: m.x - 2 + s * 0.5, y: m.y + len * 0.72 },
			{ x: m.x + 6 + s, y: m.y + len }
		];
		const blend = Math.min(1, t.q * 5);
		pts = [m, mix(hang[1], pts[1], blend), mix(hang[2], pts[2], blend), mix(hang[3], pts[3], blend)];
	}
	return pts;
}

/** Cubic to points. */
function sampleCubic(p: [P, P, P, P], n = 48): P[] {
	const out: P[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const u = 1 - t;
		out.push({
			x: u * u * u * p[0].x + 3 * u * u * t * p[1].x + 3 * u * t * t * p[2].x + t * t * t * p[3].x,
			y: u * u * u * p[0].y + 3 * u * u * t * p[1].y + 3 * u * t * t * p[2].y + t * t * t * p[3].y
		});
	}
	return out;
}

/**
 * The phone route. Out of the print's left edge in a quarter arc centred on the print's lower left
 * corner (so neighbouring threads stay concentric, SLOT_GAP apart), straight down the slot, a small
 * elbow, and into the fabric's edge. When the slot lies under the print (the salon hang), the thread
 * drops straight out of its bottom edge.
 */
function laneRoute(t: Thread, lean: number, laneTop: number, laneBottom: number): P[] {
	const { behind: o, slot, reach, run } = t.lane!;
	const e = t.to;
	const pts: P[] = [];
	let yc: number;
	if (run) {
		// Out of the bottom edge under the marker, a short drop, along the wall, down the slot.
		yc = run.y0;
		if (run.x - slot < 3) {
			pts.push({ x: slot, y: run.y0 });
		} else {
			const rr = Math.max(0.5, Math.min(4, (run.yh - run.y0) / 2, (run.x - slot) / 2));
			pts.push({ x: run.x, y: run.y0 });
			for (let i = 0; i <= 5; i++) {
				const f = (i / 5) * (Math.PI / 2);
				pts.push({ x: run.x - rr + rr * Math.cos(f), y: run.yh - rr + rr * Math.sin(f) });
			}
			for (let i = 0; i <= 5; i++) {
				const f = (i / 5) * (Math.PI / 2);
				pts.push({ x: slot + rr - rr * Math.sin(f), y: run.yh + rr - rr * Math.cos(f) });
			}
			yc = run.yh + rr;
		}
	} else {
		const ex = o.x;
		yc = o.y + o.h;
		if (slot < ex - 0.5) {
			const r = ex - slot;
			// A print shorter than the widest arc squeezes every arc by the same factor, so they stay
			// nested and in step along its edge.
			const k = Math.min(1, Math.max(4, o.h - 14) / Math.max(r, reach !== undefined ? ex - reach : r));
			const ry = r * k;
			const n = Math.max(8, Math.ceil(r / 3));
			for (let i = 0; i <= n; i++) {
				const f = (i / n) * (Math.PI / 2);
				pts.push({ x: ex - r * Math.sin(f), y: yc - ry * Math.cos(f) });
			}
		} else {
			pts.push({ x: slot, y: yc });
		}
	}
	const er = Math.min(10, (e.x - slot) * 0.5, (e.y - yc) * 0.5);
	if (er < 2) {
		// The cloth is not where the lane leads (it is still sliding in, or growing away): go straight.
		const a = pts[pts.length - 1];
		const tail = sampleCubic([a, { x: a.x, y: a.y + Math.max(20, (e.y - a.y) * 0.5) }, { x: e.x - 30, y: e.y }, e], 24);
		return pts.concat(tail.slice(1));
	}
	// Down the slot. The lane sways a hair, every thread by the same amount at a given height, so the
	// spacing never changes.
	const y1 = e.y - er;
	const steps = Math.max(2, Math.ceil((y1 - yc) / 6));
	for (let i = 1; i <= steps; i++) {
		const y = yc + ((y1 - yc) * i) / steps;
		const env = Math.sin(Math.PI * Math.min(1, Math.max(0, (y - laneTop) / Math.max(1, laneBottom - laneTop))));
		pts.push({ x: slot + lean * env, y });
	}
	for (let i = 1; i <= 8; i++) {
		const f = (i / 8) * (Math.PI / 2);
		pts.push({ x: slot + er - er * Math.cos(f), y: y1 + er * Math.sin(f) });
	}
	pts.push({ x: e.x, y: e.y });
	return pts;
}

/** The first `q` of a polyline, by length. */
function cut(pts: P[], q: number): P[] {
	if (q >= 1) return pts;
	let total = 0;
	for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
	let left = total * Math.max(0, q);
	const out: P[] = [pts[0]];
	for (let i = 1; i < pts.length; i++) {
		const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
		if (d >= left) {
			out.push(mix(pts[i - 1], pts[i], d > 0 ? left / d : 0));
			return out;
		}
		left -= d;
		out.push(pts[i]);
	}
	return out;
}

type Shape = { kind: 'cubic'; p: [P, P, P, P] } | { kind: 'poly'; p: P[] };

function path(ctx: CanvasRenderingContext2D, s: Shape, off: P = { x: 0, y: 0 }, mid: P = off) {
	ctx.beginPath();
	if (s.kind === 'cubic') {
		const p = s.p;
		ctx.moveTo(p[0].x + off.x * 0.2, p[0].y + off.y * 0.2);
		ctx.bezierCurveTo(p[1].x + mid.x, p[1].y + mid.y, p[2].x + mid.x, p[2].y + mid.y, p[3].x + off.x * 0.3, p[3].y + off.y * 0.3);
	} else {
		const p = s.p;
		ctx.moveTo(p[0].x + off.x * 0.3, p[0].y + off.y * 0.3);
		for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x + mid.x, p[i].y + mid.y);
	}
}

/** A short end hanging from a marker (phones: the teaser, pulled back in when its thread leaves). */
function hang(m: P, len: number, time: number, seed: number, sway: boolean): Shape {
	const s = sway ? Math.sin(time * 1.3 + seed) * 2 : 0;
	return {
		kind: 'cubic',
		p: [m, { x: m.x + 7, y: m.y + len * 0.3 }, { x: m.x - 1 + s * 0.5, y: m.y + len * 0.72 }, { x: m.x + 4 + s, y: m.y + len }]
	};
}

export function drawThreads(
	ctx: CanvasRenderingContext2D,
	threads: Thread[],
	markers: Marker[],
	opts: { time: number; sway: boolean; width: number; lane?: { top: number; bottom: number; under?: R } }
) {
	const { time, sway, width: lw } = opts;
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	const lean = sway ? Math.sin(time * 0.9) * 0.9 : 0;
	const shapes: (Shape | null)[] = [];
	const tails: (Shape | null)[] = [];
	for (const t of threads) {
		const live = t.alpha > 0.002;
		if (t.lane) {
			shapes.push(live && t.q > 0 ? { kind: 'poly', p: cut(laneRoute(t, lean, opts.lane!.top, opts.lane!.bottom), t.q) } : null);
			const len = 40 * (1 - Math.min(1, t.q * 3));
			tails.push(live && t.dangle && len > 1 ? hang(t.from, len, time, t.seed, sway) : null);
		} else {
			shapes.push(live && (t.q > 0 || t.dangle) ? { kind: 'cubic', p: curve(t, time, sway) } : null);
			tails.push(null);
		}
	}
	const all = shapes.map((s, i) => ({ s, t: threads[i] })).concat(tails.map((s, i) => ({ s, t: threads[i] })));
	// A thread walking along the wall from a salon print passes behind the facade while that print
	// is still moving into its place below them.
	const under = opts.lane?.under;
	const behind = (t: Thread, draw: () => void) => {
		if (!under || !t.lane?.run) return draw();
		ctx.save();
		ctx.beginPath();
		ctx.rect(-1e4, -1e4, 2e4, 2e4);
		ctx.rect(under.x, under.y, under.w, under.h);
		ctx.clip('evenodd');
		draw();
		ctx.restore();
	};

	// Shadows on the wall: offset grows towards the middle of the span (the lane hangs close to it).
	for (const { s, t } of all) {
		if (!s) continue;
		const a = t.alpha;
		const near = s.kind === 'poly';
		behind(t, () => {
			ctx.strokeStyle = `rgba(70,45,22,${0.09 * a})`;
			ctx.lineWidth = lw + 2.6;
			path(ctx, s, { x: 2, y: 4 }, near ? { x: 1.6, y: 3.2 } : { x: 6, y: 14 });
			ctx.stroke();
			ctx.strokeStyle = `rgba(60,38,18,${0.13 * a})`;
			ctx.lineWidth = lw * 0.8;
			path(ctx, s, { x: 2, y: 4 }, near ? { x: 1.3, y: 2.6 } : { x: 5, y: 11 });
			ctx.stroke();
		});
	}
	// Threads: dark edge, body, twist marks, a thin highlight on the lit side.
	for (const { s, t } of all) {
		if (!s) continue;
		const a = t.alpha;
		behind(t, () => {
			ctx.setLineDash([]);
			ctx.strokeStyle = css(t.color, 0.62, a);
			ctx.lineWidth = lw + 0.9;
			path(ctx, s);
			ctx.stroke();
			ctx.strokeStyle = css(t.color, 1, a);
			ctx.lineWidth = lw - 0.2;
			path(ctx, s);
			ctx.stroke();
			ctx.setLineDash([1.1, 2.1]);
			ctx.lineDashOffset = t.seed * 3;
			ctx.strokeStyle = css(t.color, 0.7, 0.55 * a);
			ctx.lineWidth = lw - 0.5;
			path(ctx, s);
			ctx.stroke();
			ctx.setLineDash([]);
			ctx.strokeStyle = css(t.color, 1.45, 0.55 * a);
			ctx.lineWidth = Math.max(0.6, lw * 0.28);
			path(ctx, s, { x: 0, y: 0 }, { x: -0.5, y: -0.7 });
			ctx.stroke();
		});
	}

	// Markers: small white squares that light one by one.
	for (const m of markers) {
		if (m.opacity <= 0.002) continue;
		const age = m.age;
		if (age <= 0) continue;
		const k = Math.min(1, age / 0.45);
		const pop = 1 - Math.pow(1 - k, 3);
		ctx.save();
		ctx.beginPath();
		ctx.rect(m.clip.x, m.clip.y, m.clip.w, m.clip.h);
		ctx.clip();
		const rings = [age < 1.1 ? Math.min(1, age / 1.1) : -1, m.call];
		for (const r of rings) {
			if (r < 0 || r >= 1) continue;
			const s = m.size * (1 + r * 2.4);
			ctx.strokeStyle = `rgba(255,255,255,${(1 - r) * 0.75 * m.opacity})`;
			ctx.lineWidth = 1;
			ctx.strokeRect(m.at.x - s / 2, m.at.y - s / 2, s, s);
		}
		const s = m.size * (0.5 + 0.5 * pop);
		ctx.fillStyle = `rgba(30,22,14,${0.22 * pop * m.opacity})`;
		ctx.fillRect(m.at.x - s / 2 + 0.8, m.at.y - s / 2 + 1.4, s, s);
		ctx.fillStyle = `rgba(255,255,255,${pop * m.opacity})`;
		ctx.fillRect(m.at.x - s / 2, m.at.y - s / 2, s, s);
		ctx.restore();
	}
}
