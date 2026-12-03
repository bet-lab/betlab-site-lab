// K5 colour roles for the dots. The GLSL in dots-gl.ts mirrors `dotStyle` line for line; the 2D
// fallback (reduced motion, no WebGL) calls it directly. Heat/amber/slate carry meaning inside
// the graphics only: tails and anomalies (heat), forecasts and operation (amber), low-quality
// energy and far context (slate).

export const C = {
	ink: '#0d0f10',
	chalk: [0.925, 0.91, 0.863],
	heat: [1.0, 0.353, 0.165],
	amber: [1.0, 0.69, 0.0],
	slate: [0.365, 0.42, 0.51]
} as const;

type V3 = readonly [number, number, number] | number[];
const lerp3 = (a: V3, b: V3, t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Exergy ramp: 0 = high quality (heat) → 1 = low quality (slate). */
export function exergy(q: number) {
	if (q < 0.33) return lerp3(C.heat, C.amber, q / 0.33);
	if (q < 0.66) return lerp3(C.amber, C.chalk, (q - 0.33) / 0.33);
	return lerp3(C.chalk, C.slate, (q - 0.66) / 0.34);
}

export type Style = [number, number, number, number, number];
const v = (c: V3, a: number, s: number): Style => [c[0], c[1], c[2], a, s];

/** [r, g, b, alpha, sizeMultiplier] for a point at a given stage step. */
export function dotStyle(step: number, w: number, seed: number): Style {
	const type = Math.floor(w);
	const p = w - type;
	switch (step) {
		case 0:
			return v(C.chalk, 0.75 + 0.25 * p, 1.3);
		case 1:
			if (type === 1) return v(C.heat, 1, 2.2);
			return seed > 0.94 ? v(C.heat, 0.95, 1.6) : v(C.chalk, 0.72, 1);
		case 2:
			return type === 1 ? v(C.amber, 0.95, 1.05) : v(C.chalk, 0.55, 0.9);
		case 3:
			if (type === 2) return v(C.heat, 1, 1.25);
			if (type === 3) return v(C.slate, 0.75, 0.95);
			if (p < 0.5) return v(C.chalk, 0.95, 1);
			if (p < 0.9) return v(C.amber, 0.9, 1);
			return v(C.heat, 0.95, 1);
		case 4:
			if (type === 0) return v(C.chalk, 0.95, 1);
			if (type === 1) return v(C.amber, 1 - p * 0.72, 1);
			if (type === 2) return p > 0.86 ? v(C.heat, 1, 1.5) : v(C.chalk, 0.5, 0.9);
			if (type === 3) return p > 0.86 ? v(C.amber, 0.9, 1.4) : v(C.slate, 0.6, 0.9);
			return v(C.amber, 1, 1.3);
		case 5:
			if (type === 0) return v(C.chalk, 0.5, 0.9);
			if (type === 1) return v(C.chalk, 0.95, 1);
			if (type === 2) return v(C.slate, 0.85, 0.95);
			if (type === 3) return v(C.chalk, 0.95, 1.1);
			return v(C.chalk, 0.38, 0.8);
		case 6: {
			if (type === 0) return v(exergy(p), 0.95, 1.05);
			if (type === 1) return v(lerp3(C.chalk, C.slate, 0.55), 0.85, 1);
			if (type === 2) return v(C.slate, 0.8, 0.95);
			if (type === 3) return v(C.heat, 1, 1.2);
			return v(C.slate, 0.55, 0.8);
		}
		default:
			return type === 0 ? v(C.amber, 0.95, 1.1) : v(C.slate, 0.7, 0.9);
	}
}
