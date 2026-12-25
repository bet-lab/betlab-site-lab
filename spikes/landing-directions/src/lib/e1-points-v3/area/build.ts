// What the scenes of the area pages share: their colours, and the places of loose dots over a box. Everything is
// drawn from its own row of numbers, so it stands the same on every visit.
import { seeded } from './math.js';
import type { RGB } from './stipple.js';

export const AMBER: RGB = [226, 168, 96];
export const GLOW: RGB = [255, 244, 222];
export const COLD: RGB = [74, 136, 208];
export const ICE: RGB = [186, 220, 250];
export const RED: RGB = [236, 92, 66];
export const SOIL: RGB = [118, 132, 150];

/** every place of a jittered grid of cells in a box */
export function cells(x0: number, y0: number, x1: number, y1: number, cell: number, seed: number, each: (x: number, y: number, k: number, q: number) => void) {
	const next = seeded(seed), dy = cell * 0.9;
	for (let j = 0, y = y0; y < y1; j++, y += dy)
		for (let x = x0 + (j % 2 ? cell / 2 : 0); x < x1; x += cell) {
			const px = x + (next() - 0.5) * cell * 0.62, py = y + (next() - 0.5) * cell * 0.62;
			each(px, py, next(), next());
		}
}
