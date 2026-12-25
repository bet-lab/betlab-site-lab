// The pencil's few moves. Everything is in the units of the pictures it draws on — 1360 × 765, half the
// pixels of every still, as on the landing's sheets — so a line stays on its window at any size of screen.
export type Pt = readonly [number, number];
export type Quad = readonly [Pt, Pt, Pt, Pt];
/** `dash`: a line for what is taken away, or for a line that is only thought (an axis, a riser). */
export type Stroke = { d: string; dash?: boolean };

/** The frame every picture and every line on it shares. */
export const W = 1360;
export const H = 765;

const r = (n: number) => Math.round(n * 10) / 10;
const at = (p: Pt) => `${r(p[0])} ${r(p[1])}`;

/** The point `t` of the way from `a` to `b`. */
export const along = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** The point of the line through `a` and `b` that stands at `x`. */
export const atX = (a: Pt, b: Pt, x: number): Pt => along(a, b, (x - a[0]) / (b[0] - a[0]));

/** A line from `a` to `b`. `over` runs it past both ends, as a line drawn against a set square does. */
export function line(a: Pt, b: Pt, over = 0): string {
	const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
	const dx = ((b[0] - a[0]) / l) * over;
	const dy = ((b[1] - a[1]) / l) * over;
	return `M${at([a[0] - dx, a[1] - dy])} L${at([b[0] + dx, b[1] + dy])}`;
}
/** The four sides of an opening, top left first and clockwise, crossing a little at the corners. */
export const sides = (q: Quad, over = 3): string => q.map((p, i) => line(p, q[(i + 1) % 4], over)).join(' ');
/** Points joined without lifting the hand. */
export const run = (pts: readonly Pt[], close = false): string => `M${pts.map(at).join(' L')}${close ? ' Z' : ''}`;
/** A ring round (cx, cy). */
export const ring = (cx: number, cy: number, rx: number, ry: number): string =>
	`M${r(cx - rx)} ${r(cy)} A${rx} ${ry} 0 1 1 ${r(cx + rx)} ${r(cy)} A${rx} ${ry} 0 1 1 ${r(cx - rx)} ${r(cy)}`;
/** Insulation as a section hatches it: a zig-zag from `a` to `b`, `amp` to either side. */
export function zig(a: Pt, b: Pt, amp: number, step: number): string {
	const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
	const ux = (b[0] - a[0]) / l;
	const uy = (b[1] - a[1]) / l;
	const n = Math.max(2, Math.round(l / step));
	const pts: Pt[] = [a];
	for (let i = 1; i < n; i++) {
		const t = (i / n) * l;
		const s = (i % 2 ? 1 : -1) * amp;
		pts.push([a[0] + ux * t - uy * s, a[1] + uy * t + ux * s]);
	}
	return run([...pts, b]);
}

/**
 * How long the longest single stroke of a drawing is, near enough: a pencil that puts down several strokes at
 * once has finished when the longest is down. Curves are measured along their control points.
 */
export function longest(d: string): number {
	let max = 0;
	for (const sub of d.split('M').slice(1)) {
		const n = sub.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
		if (/A/.test(sub)) {
			// a ring: two half turns, its radii after the first A
			max = Math.max(max, Math.PI * 2 * Math.max(n[2] ?? 0, n[3] ?? 0));
			continue;
		}
		let l = 0;
		for (let i = 2; i + 1 < n.length; i += 2) l += Math.hypot(n[i] - n[i - 2], n[i + 1] - n[i - 1]);
		if (/Z/.test(sub)) l += Math.hypot(n[0] - n[n.length - 2], n[1] - n[n.length - 1]);
		max = Math.max(max, l);
	}
	return Math.ceil(max) + 2;
}

/** A quad as a clip path of a box that has the picture's shape. */
export const clip = (q: Quad): string => `polygon(${q.map(([x, y]) => `${((x / W) * 100).toFixed(3)}% ${((y / H) * 100).toFixed(3)}%`).join(', ')})`;
