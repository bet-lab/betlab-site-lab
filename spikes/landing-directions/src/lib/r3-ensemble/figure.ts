// A shape of the bundle as SVG strokes: what stands in before the canvas has drawn, where there
// is no drawing surface, and for the small drawings in the menu.
import type { Shape, View } from './shapes.js';
import type { Strand } from './strands.js';

export type Stroke = { d: string; stroke: string; opacity: number; width: number };

const CHUNK = 10;

export const strokes = (shape: Shape, phase: number, view: View, strands: readonly Strand[], n = 64, weight = 1): Stroke[] => {
	const pos = new Float32Array(n * 4);
	const col = new Uint8Array(n * 4);
	const out: Stroke[] = [];
	const fix = (v: number) => (Math.round(v * 10) / 10).toString();
	for (const s of strands) {
		shape(s, view, phase).sample(n, pos, col, 0);
		// where the ink changes along the strand it is cut into pieces, each in its own ink
		let even = true;
		for (let j = 1; j < n && even; j++)
			for (let c = 0; c < 4; c++) if (Math.abs(col[j * 4 + c] - col[c]) > 14) even = false;
		const size = even ? n : CHUNK;
		for (let from = 0; from < n - 1; from += size) {
			const to = Math.min(n - 1, from + size);
			let d = '';
			const sum = [0, 0, 0, 0];
			for (let j = from; j <= to; j++) {
				d += `${j === from ? 'M' : 'L'}${fix(pos[j * 4])} ${fix(pos[j * 4 + 1])}`;
				for (let c = 0; c < 4; c++) sum[c] += col[j * 4 + c];
			}
			const k = to - from + 1;
			const opacity = Math.round((sum[3] / k / 255) * 100) / 100;
			if (opacity < 0.02) continue;
			out.push({
				d,
				stroke: `rgb(${Math.round(sum[0] / k)} ${Math.round(sum[1] / k)} ${Math.round(sum[2] / k)})`,
				opacity,
				width: Math.round(s.width * weight * 100) / 100
			});
		}
	}
	return out;
};
