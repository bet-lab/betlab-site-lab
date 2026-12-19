// What the axonometric versions (`?geo=i|j`, `?ai=i|j`) share. Their photographs are renders seen
// along one axonometric camera, and what is drawn over them is drawn in the photograph's own pixels
// (its wide frame, 2336 × 1752), on the same axes: a plane of the ground or a roof is a parallelogram
// in those pixels, a vertical edge is a vertical line. The tall frame (1817 × 2272) is the wide
// photograph scaled and moved (scenes.ts `trialPhoto`), so one transform takes a drawing to either.
import type { FrameId, View } from '../scenes.js';

export type XY = readonly [number, number];
export type Ctx = CanvasRenderingContext2D;

export const LW = 2336;
export const LH = 1752;
const VW = 1817;
const VH = 2272;

/** How a version's tall photograph was cut from its wide one: wide px [x0, x0 + 1817 / k] across, scaled by k, its top at dy */
export type Tall = { x0: number; k: number; dy: number };

/** The wide photograph's px → the box's CSS px: x' = ox + sc · x, y' = oy + sc · y. */
export type Map = { sc: number; ox: number; oy: number };

export const mapOf = (view: View, frame: FrameId, tall: Tall): Map => {
	if (frame === 'L') return { sc: view.dw / LW, ox: view.ox, oy: view.oy };
	const s = view.dw / VW;
	return { sc: s * tall.k, ox: view.ox - tall.x0 * tall.k * s, oy: view.oy + tall.dy * (view.dh / VH) };
};

/** draw in the wide photograph's px (call between save and restore) */
export const inPhoto = (ctx: Ctx, m: Map, dpr: number) => ctx.setTransform(dpr * m.sc, 0, 0, dpr * m.sc, dpr * m.ox, dpr * m.oy);

/** clear a canvas whatever its transform */
export const wipe = (ctx: Ctx) => {
	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
	ctx.restore();
};

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** in and out slowly */
export const ease = (x: number) => {
	const k = clamp(x);
	return k * k * (3 - 2 * k);
};
/** in and out more slowly than `ease` */
export const soft = (x: number) => {
	const k = clamp(x);
	return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
};
/** up over [a, b], held, down over [c, d] */
export const span = (t: number, a: number, b: number, c: number, d: number) => Math.min(ease((t - a) / (b - a)), 1 - ease((t - c) / (d - c)));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const mixXY = (p: XY, q: XY, k: number): [number, number] => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];

/** the path of a polygon (no begin) */
export const poly = (ctx: Ctx, ps: readonly XY[]) => {
	ctx.moveTo(ps[0][0], ps[0][1]);
	for (let i = 1; i < ps.length; i++) ctx.lineTo(ps[i][0], ps[i][1]);
	ctx.closePath();
};

/** a colour whole, to be drawn at a strength set by globalAlpha (no string made per frame) */
export const rgb = (c: readonly number[]) => `rgb(${c[0]},${c[1]},${c[2]})`;
export const rgba = (c: readonly number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/**
 * The ground the renders cut away fades out below (the fg's own fade, scripts in the notes): the
 * drawings fade with it, over the same share of the wide photograph's height.
 */
export const FADE = [0.74, 0.97] as const;
export const fadeAt = (y: number) => 1 - ease((y / LH - FADE[0]) / (FADE[1] - FADE[0]));

/** a mask that keeps what is drawn above the fade and lets it go as the ground does (destination-in) */
export const fadeMask = (ctx: Ctx) => {
	const g = ctx.createLinearGradient(0, FADE[0] * LH, 0, FADE[1] * LH);
	for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(0,0,0,${(1 - ease(i / 8)).toFixed(4)})`);
	return g;
};
export const applyMask = (ctx: Ctx, g: CanvasGradient) => {
	ctx.globalCompositeOperation = 'destination-in';
	ctx.fillStyle = g;
	ctx.fillRect(-4 * LW, -4 * LH, 9 * LW, 9 * LH);
	ctx.globalCompositeOperation = 'source-over';
};
