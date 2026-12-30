// A new building in the low town: floors with their slabs, windows to the south and to the side it is seen from, some of
// them lit, balconies to the south, and on its roof the head of its stairs.
import type { Faces, Lines } from './model.js';
import type { RGB } from './stipple.js';

const EDGE: RGB = [214, 226, 244];
export type Box = readonly [x0: number, y0: number, x1: number, y1: number, high: number];

/** `bright`: how strong its lines are; `fine`: how much is drawn on it, 0…1; `west`: it is seen from the south-west, not
 *  from the south-east */
export function block(walls: Faces, panes: Faces, lines: Lines, [x0, y0, x1, y1, h]: Box, bright: number, fine: number, next: () => number, west = false) {
	const A = bright, floors = Math.round(h / 3), side = west ? x0 : x1, back = west ? x1 : x0, out = west ? -0.03 : 0.03;
	walls.face([[x0, y0, 0], [x1, y0, 0], [x1, y0, h], [x0, y0, h]], 0.19);
	walls.face([[side, y0, 0], [side, y1, 0], [side, y1, h], [side, y0, h]], 0.11);
	walls.face([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]], 0.29);
	// what looks away from us hides what is behind it all the same
	walls.face([[back, y0, 0], [back, y1, 0], [back, y1, h], [back, y0, h]], 0.05);
	for (const [p, q, a] of [[[back, y0, 0], [back, y0, h], 1.5], [[side, y0, 0], [side, y0, h], 1.6], [[side, y1, 0], [side, y1, h], 1.5], [[x0, y0, h], [x1, y0, h], 1.6], [[side, y0, h], [side, y1, h], 1.6], [[back, y0, h], [back, y1, h], 1.4], [[x0, y1, h], [x1, y1, h], 1.4], [[x0, y0, 0], [x1, y0, 0], 0.6], [[side, y0, 0], [side, y1, 0], 0.5]] as const) lines.line(p, q, EDGE, A * a, 1.2);
	/** the windows of a wall: along x to the south, or along y to the side */
	const wall = (long: number, at: (u: number, z: number) => number[], wide: number, share: number) => {
		const n = Math.max(1, Math.round(long / 3.2)), bay = long / n;
		for (let f = 0; f < floors; f++) {
			const z = f * 3;
			if (f) lines.line(at(0, z), at(long, z), EDGE, A * 0.42, 0.9);
			for (let i = 0; i < n; i++) {
				const u = i * bay + (bay - wide) / 2, p = [at(u, z + 0.7), at(u + wide, z + 0.7), at(u + wide, z + 2.3), at(u, z + 2.3)], on = next() < share ? 0.3 + 0.42 * next() : 0;
				if (on) panes.face(p, on);
				if (fine > 0.3) lines.way(p, EDGE, A * 0.28 * fine, 0.8, true);
			}
		}
	};
	wall(x1 - x0, (u, z) => [x0 + u, y0 - 0.03, z], 2.1, 0.36);
	wall(y1 - y0, (u, z) => [side + out, y0 + u, z], 1.8, 0.3);
	if (fine > 0.6) for (let f = 1; f < floors; f++) for (const [up, a] of [[0, 0.26], [1.05, 0.32]]) lines.line([x0, y0 - 1, f * 3 + up], [x1, y0 - 1, f * 3 + up], EDGE, A * a, 0.8);
	// its parapet, and the head of its stairs
	lines.way([[x0 + 0.6, y0 + 0.6, h], [x1 - 0.6, y0 + 0.6, h], [x1 - 0.6, y1 - 0.6, h], [x0 + 0.6, y1 - 0.6, h]], EDGE, A * 0.4, 0.8, true);
	const [a, b, c, d, t] = [x0 + (x1 - x0) * 0.32, y0 + (y1 - y0) * 0.42, x0 + (x1 - x0) * 0.68, y0 + (y1 - y0) * 0.6, h + 2.6], e = west ? a : c;
	walls.face([[a, b, h], [c, b, h], [c, b, t], [a, b, t]], 0.17);
	walls.face([[e, b, h], [e, d, h], [e, d, t], [e, b, t]], 0.1);
	walls.face([[a, b, t], [c, b, t], [c, d, t], [a, d, t]], 0.3);
	lines.way([[a, b, t], [c, b, t], [c, d, t], [a, d, t]], EDGE, A * 1.1, 1, true);
	for (const [x, y] of [[a, b], [c, b], [e, d]]) lines.line([x, y, h], [x, y, t], EDGE, A, 1);
}
