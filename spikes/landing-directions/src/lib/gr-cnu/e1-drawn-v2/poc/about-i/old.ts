// The sheet of tracing paper over the neighbourhood as it is now (the walk's still k1), in that still's own
// units (1360 × 765): the hand follows two old houses — the tiled one with the long balcony and the one under
// the blue tin roof — along their roofs, walls and windows, hatches the wall that wants insulating, and lets
// the warmth out of the windows in dashed lines, the way the landing's sheets mark what a building loses.
import { STILLS } from '../../walk/timeline.js';
import type { Sheet } from '../../walk/sketch.js';

export const K1 = STILLS.indexOf('k1');

const f = (n: number) => Math.round(n * 10) / 10;
const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y} H${x + w} V${y + h} H${x} Z`;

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

export const OLD: Sheet = {
	paper: { x: 58, y: 322, w: 764, h: 378, rot: -0.5 },
	strokes: [
		// the tiled house: its roof and eave, its walls, the balcony slab, the three windows
		{ d: 'M253 381 L289 345 L797 346 L807 383 M253 381 L807 384' },
		{ d: 'M281 386 V505 M766 387 V469' },
		{ d: 'M396 470 H800 M396 507 H800' },
		{ d: `${rect(444, 403, 62, 46)} ${rect(545, 405, 101, 65)} ${rect(692, 407, 52, 44)}` },
		{ d: zig(272, 392, 500, 5, 7) },
		{ d: `${rise(475, 400, 10, -44)} ${rise(596, 401, 10, -44)} ${rise(718, 403, 10, -44)}`, dash: true },
		// the house under the blue roof: its roof and eave, its walls and two windows
		{ d: 'M84 573 L177 502 L330 501 L460 560 M90 577 L458 577' },
		{ d: 'M152 580 V667 M447 580 V650' },
		{ d: `${rect(205, 600, 55, 35)} ${rect(352, 590, 58, 28)}` },
		{ d: `${rise(232, 596, 8, -40)} ${rise(381, 586, 8, -40)}`, dash: true },
		// where the two are read together: one line under both
		{ d: 'M96 688 C 300 684, 560 690, 800 684' }
	]
};
