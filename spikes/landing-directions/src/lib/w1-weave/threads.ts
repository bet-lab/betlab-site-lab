// Window markers and the coloured threads that leave them, drawn on a Canvas 2D layer above the
// photographs and the loom. Each thread is a cubic curve from its marker to the left edge of the
// fabric at its band's first pick, with a shadow on the wall that falls farthest mid-span.

type P = { x: number; y: number };

export type Marker = {
	at: P;
	/** Clip box: the visible image of the print the marker sits on. */
	clip: { x: number; y: number; w: number; h: number };
	opacity: number;
	/** Seconds since the marker lit (negative: not yet). */
	age: number;
	size: number;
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

function curve(t: Thread, portrait: boolean, time: number, sway: boolean): [P, P, P, P] {
	const m = t.from;
	const e = t.to;
	const dx = e.x - m.x;
	const dy = e.y - m.y;
	const k = portrait ? 40 : Math.min(170, Math.max(64, Math.abs(dx) * 0.3));
	const sag = portrait ? 10 : 22 + Math.abs(dx) * 0.1;
	const w = sway ? Math.sin(time * 0.8 + t.seed * 1.7) * (1.4 + (1 - t.q) * 2.5) : 0;
	const c2 = { x: e.x - k, y: e.y + (portrait ? -4 : sag * 0.3) + w * 0.6 };
	const c1 = { x: m.x + (c2.x - m.x) * 0.36, y: m.y + dy * (portrait ? 0.5 : 0.18) + sag + w };
	let pts: [P, P, P, P] = [m, c1, c2, e];
	if (t.q < 1) pts = splitCubic(m, c1, c2, e, Math.max(0.0001, t.q));
	if (t.dangle) {
		// Before it travels the thread hangs a few centimetres below its marker and sways.
		const s = sway ? Math.sin(time * 1.3 + t.seed) * 3 : 0;
		const len = portrait ? 40 : 72;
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

function path(ctx: CanvasRenderingContext2D, p: [P, P, P, P], off: P = { x: 0, y: 0 }, mid: P = off) {
	ctx.beginPath();
	ctx.moveTo(p[0].x + off.x * 0.2, p[0].y + off.y * 0.2);
	ctx.bezierCurveTo(p[1].x + mid.x, p[1].y + mid.y, p[2].x + mid.x, p[2].y + mid.y, p[3].x + off.x * 0.3, p[3].y + off.y * 0.3);
}

export function drawThreads(
	ctx: CanvasRenderingContext2D,
	threads: Thread[],
	markers: Marker[],
	opts: { portrait: boolean; time: number; sway: boolean; width: number }
) {
	const { portrait, time, sway, width: lw } = opts;
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	const curves = threads.map((t) => (t.q > 0 || t.dangle) && t.alpha > 0.002 ? curve(t, portrait, time, sway) : null);

	// Shadows on the wall: offset grows towards the middle of the span.
	for (let i = 0; i < threads.length; i++) {
		const c = curves[i];
		if (!c) continue;
		const a = threads[i].alpha;
		ctx.strokeStyle = `rgba(70,45,22,${0.09 * a})`;
		ctx.lineWidth = lw + 2.6;
		path(ctx, c, { x: 2, y: 4 }, { x: 6, y: 14 });
		ctx.stroke();
		ctx.strokeStyle = `rgba(60,38,18,${0.13 * a})`;
		ctx.lineWidth = lw * 0.8;
		path(ctx, c, { x: 2, y: 4 }, { x: 5, y: 11 });
		ctx.stroke();
	}
	// Threads: dark edge, body, twist marks, a thin highlight on the lit side.
	for (let i = 0; i < threads.length; i++) {
		const c = curves[i];
		if (!c) continue;
		const t = threads[i];
		const a = t.alpha;
		ctx.setLineDash([]);
		ctx.strokeStyle = css(t.color, 0.62, a);
		ctx.lineWidth = lw + 0.9;
		path(ctx, c);
		ctx.stroke();
		ctx.strokeStyle = css(t.color, 1, a);
		ctx.lineWidth = lw - 0.2;
		path(ctx, c);
		ctx.stroke();
		ctx.setLineDash([1.1, 2.1]);
		ctx.lineDashOffset = t.seed * 3;
		ctx.strokeStyle = css(t.color, 0.7, 0.55 * a);
		ctx.lineWidth = lw - 0.5;
		path(ctx, c);
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.strokeStyle = css(t.color, 1.45, 0.55 * a);
		ctx.lineWidth = Math.max(0.6, lw * 0.28);
		path(ctx, c, { x: 0, y: 0 }, { x: -0.5, y: -0.7 });
		ctx.stroke();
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
		if (age < 1.1) {
			const r = Math.min(1, age / 1.1);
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
