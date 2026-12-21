// The hand that draws the page's pictures: straight lines that are never quite straight. Every stroke bows a
// little, overshoots its corners by a hair and lands a touch off its mark, the same way each time it is drawn
// (the wobble is seeded), so the drawing reads as pencil on tracing paper rather than as a diagram.

const f = (n: number) => Math.round(n * 10) / 10;

/** A small repeatable random source: the same seed draws the same wobble. */
function rng(seed: number) {
	let s = Math.imul(seed | 0, 2654435761) >>> 0 || 1;
	return () => {
		s ^= s << 13;
		s >>>= 0;
		s ^= s >> 17;
		s ^= s << 5;
		s >>>= 0;
		return s / 4294967296;
	};
}

export type Pt = [number, number];

/** One stroke from a to b: a slight bow, a small overshoot at each end. */
export function stroke(x1: number, y1: number, x2: number, y2: number, seed = 1, wob = 1): string {
	const r = rng(seed);
	const len = Math.hypot(x2 - x1, y2 - y1) || 1;
	const ux = (x2 - x1) / len;
	const uy = (y2 - y1) / len;
	const o1 = r() * 2.2 * wob;
	const o2 = r() * 2.2 * wob;
	const ax = x1 - ux * o1 + (r() - 0.5) * wob;
	const ay = y1 - uy * o1 + (r() - 0.5) * wob;
	const bx = x2 + ux * o2 + (r() - 0.5) * wob;
	const by = y2 + uy * o2 + (r() - 0.5) * wob;
	const bow = (r() - 0.5) * Math.min(5, len * 0.012) * wob;
	const cx = (ax + bx) / 2 - uy * bow;
	const cy = (ay + by) / 2 + ux * bow;
	return `M${f(ax)} ${f(ay)}Q${f(cx)} ${f(cy)} ${f(bx)} ${f(by)}`;
}

/** A run of strokes through the points, one stroke per side. */
export function strokes(pts: Pt[], seed = 1, closed = false, wob = 1): string {
	const n = pts.length;
	const m = closed ? n : n - 1;
	let d = '';
	for (let i = 0; i < m; i++) {
		const a = pts[i];
		const b = pts[(i + 1) % n];
		d += stroke(a[0], a[1], b[0], b[1], seed * 31 + i, wob);
	}
	return d;
}

/** A rectangle drawn as four strokes. */
export const box = (x: number, y: number, w: number, h: number, seed = 1, wob = 1) =>
	strokes(
		[
			[x, y],
			[x + w, y],
			[x + w, y + h],
			[x, y + h]
		],
		seed,
		true,
		wob
	);

/** A rectangle as one exact closed path (for fills and the places a pointer can press). */
export const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;

/** Diagonal hatching inside a rectangle, the way a cut through concrete or earth is shaded. */
export function hatch(x: number, y: number, w: number, h: number, gap: number, seed = 1, dir: 1 | -1 = 1): string {
	let d = '';
	let i = 0;
	// each line runs from (x + c, y) at 45 degrees, down to the right (dir 1) or down to the left (dir -1),
	// and is cut where it leaves the box
	const [from, to] = dir === 1 ? [-h, w] : [0, w + h];
	for (let c = from + gap / 2; c < to; c += gap) {
		const t0 = Math.max(0, dir === 1 ? -c : c - w);
		const t1 = Math.min(h, dir === 1 ? w - c : c);
		if (t1 - t0 > 2) {
			const a: Pt = [x + c + dir * t0, y + t0];
			const b: Pt = [x + c + dir * t1, y + t1];
			d += stroke(a[0], a[1], b[0], b[1], seed * 97 + i, 0.5);
		}
		i++;
	}
	return d;
}

/** A zig-zag between two points, the way insulation is drawn in a section. */
export function zig(x1: number, y1: number, x2: number, y2: number, amp: number, step: number): string {
	const len = Math.hypot(x2 - x1, y2 - y1);
	const ux = (x2 - x1) / len;
	const uy = (y2 - y1) / len;
	const n = Math.max(2, Math.round(len / step));
	let d = `M${f(x1)} ${f(y1)}`;
	for (let i = 1; i <= n; i++) {
		const t = (i / n) * len;
		const side = i === n ? 0 : i % 2 ? 1 : -1;
		d += `L${f(x1 + ux * t - uy * amp * side)} ${f(y1 + uy * t + ux * amp * side)}`;
	}
	return d;
}

/** A soft wave, for air and sound. */
export function wave(x1: number, y: number, x2: number, amp: number, step: number): string {
	let d = `M${f(x1)} ${f(y)}`;
	const n = Math.max(2, Math.round((x2 - x1) / step));
	for (let i = 0; i < n; i++) {
		const xa = x1 + ((i + 0.5) / n) * (x2 - x1);
		const xb = x1 + ((i + 1) / n) * (x2 - x1);
		d += `Q${f(xa)} ${f(y + (i % 2 ? amp : -amp))} ${f(xb)} ${f(y)}`;
	}
	return d;
}

/** An arrow along a line, with an open head at b: for heat, air and the steps of a process. */
export function arrow(x1: number, y1: number, x2: number, y2: number, head = 9, seed = 1): string {
	const a = Math.atan2(y2 - y1, x2 - x1);
	const h1: Pt = [x2 - head * Math.cos(a - 0.5), y2 - head * Math.sin(a - 0.5)];
	const h2: Pt = [x2 - head * Math.cos(a + 0.5), y2 - head * Math.sin(a + 0.5)];
	return (
		stroke(x1, y1, x2, y2, seed, 0.6) +
		`M${f(h1[0])} ${f(h1[1])}L${f(x2)} ${f(y2)}L${f(h2[0])} ${f(h2[1])}`
	);
}

/** A circle drawn in one go, not quite closing. */
export function ring(cx: number, cy: number, r: number, seed = 1): string {
	const g = rng(seed);
	const start = g() * Math.PI * 2;
	const n = 14;
	let d = '';
	for (let i = 0; i <= n; i++) {
		const t = start + (i / n) * Math.PI * 2.06;
		const rr = r * (1 + (g() - 0.5) * 0.04);
		const x = cx + Math.cos(t) * rr;
		const y = cy + Math.sin(t) * rr;
		d += `${i ? 'L' : 'M'}${f(x)} ${f(y)}`;
	}
	return d;
}
