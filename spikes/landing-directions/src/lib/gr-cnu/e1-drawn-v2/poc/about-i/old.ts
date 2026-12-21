// The sheet of tracing paper over the neighbourhood as it is now (the walk's still k1), in that still's own
// units (1360 × 765): over two old houses — the tiled one with the long balcony and the one under the blue tin
// roof — the hand rings the old windows, hatches the balcony slab and the wall that want insulating, and lets
// the warmth out of the windows in dashed lines, the way the landing's sheets mark what a building loses.
import { STILLS } from '../../walk/timeline.js';
import type { Sheet } from '../../walk/sketch.js';

export const K1 = STILLS.indexOf('k1');

const f = (n: number) => Math.round(n * 10) / 10;

/** A zig-zag down a wall, the way insulation is hatched. */
function zig(x: number, y1: number, y2: number, amp: number, step: number) {
	const n = Math.max(2, Math.round((y2 - y1) / step));
	let d = `M${x} ${y1}`;
	for (let i = 1; i <= n; i++) {
		const side = i === n ? 0 : i % 2 ? 1 : -1;
		d += ` L${f(x + amp * side)} ${f(y1 + ((y2 - y1) * i) / n)}`;
	}
	return d;
}

/** A short wavy stroke rising from a point, the way warmth is drawn leaving a window. */
function rise(x: number, y: number, dx: number, dy: number) {
	return `M${x} ${y} Q${f(x + dx * 0.25 + 4)} ${f(y + dy * 0.25)} ${f(x + dx * 0.5)} ${f(y + dy * 0.5)} T${f(x + dx)} ${f(y + dy)}`;
}

/** A ring round a place that leaks, the way the landing's sheets ring the units on a wall. */
const ring = (cx: number, cy: number, r: number) =>
	`M${cx + r} ${cy} A${r} ${r} 0 1 0 ${cx - r} ${cy} A${r} ${r} 0 1 0 ${cx + r} ${cy}`;

/** A zig-zag along a slab, between its two faces: the insulation wrapped round its edge. */
function hatch(x1: number, x2: number, y: number, amp: number, step: number) {
	const n = Math.max(2, Math.round((x2 - x1) / step));
	let d = `M${x1} ${y}`;
	for (let i = 1; i <= n; i++) {
		const side = i === n ? 0 : i % 2 ? 1 : -1;
		d += ` L${f(x1 + ((x2 - x1) * i) / n)} ${f(y + amp * side)}`;
	}
	return d;
}

export const OLD: Sheet = {
	paper: { x: 58, y: 322, w: 764, h: 378, rot: -0.5 },
	strokes: [
		// the tiled house: the long balcony slab the heat runs out along, and the insulation to wrap round its edge
		{ d: `M396 470 H800 M396 507 H800 ${hatch(400, 796, 488, 14, 15)}` },
		// its wall, where the insulation goes up
		{ d: zig(272, 392, 500, 5, 7) },
		// its three old windows ringed, and the warmth leaving them
		{ d: `${ring(475, 426, 44)} ${ring(596, 437, 60)} ${ring(718, 429, 38)}`, dash: true },
		{ d: `${rise(475, 400, 10, -44)} ${rise(596, 401, 10, -44)} ${rise(718, 403, 10, -44)}`, dash: true },
		// the house under the blue roof: its two windows ringed, and the warmth leaving them
		{ d: `${ring(232, 617, 36)} ${ring(381, 604, 38)}`, dash: true },
		{ d: `${rise(232, 596, 8, -40)} ${rise(381, 586, 8, -40)}`, dash: true }
	]
};
