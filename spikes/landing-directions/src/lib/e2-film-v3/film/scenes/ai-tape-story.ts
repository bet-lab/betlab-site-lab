// The story of ?ai=d, by the share of it that is told (0 … 1): how far each strip has been paid out, which of them go back, when
// the new building's own paper is taken up and how far the later days on it are written.
import { clamp } from '../types.js';
import type { Sheet } from './ai-tape-paper.js';
import { INSIDE, hung, lay, type Strip } from './ai-tape-way.js';

/** Where each part of it begins: the new building's own two weeks; the others hold out theirs; four of them are thrown; the
 *  later days. */
export const AT = { others: 0.13, alike: 0.37, later: 0.61, end: 0.95 } as const;

const ease = (x: number) => {
	const u = clamp(x);
	return u * u * (3 - 2 * u);
};
const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a));

/** When each of the others is held out of its window, and when it is thrown or taken back in. */
const HELD = [0.2, 0.185, 0.16, 0.17, 0.13, 0.145];
const GOES = [0.425, 0.4, 0.38, 0.41, 0.375, 0.39];
const FLIES = 0.2;

/** Lay every one of `strips` as it is at `u` (and at the time `t`, s) into `points`, and say what is to be drawn, the farthest first. */
export const sheetsAt = (strips: readonly Strip[], u: number, t: number, points: Float32Array): Sheet[] => {
	const out: Sheet[] = [];
	for (const [k, o] of strips.entries()) {
		const L = o.way.len;
		const own = o.joint < 1e3;
		let [head, limp, writ] = [0, 0, 1e3];
		if (own) {
			// its roll goes over the terrace's edge, and down past the end of its record; it is taken up, and runs out toward the viewer
			const [hang, printed] = [hung(o), (o.joint - o.first) * o.day];
			limp = 1 - seg(u, AT.later - 0.01, AT.later + 0.13);
			const f = seg(u, AT.later + 0.06, AT.end - 0.02);
			head = 1 + (hang - 1) * ease(seg(u, 0.004, 0.075)) + (L - hang) * (0.45 * f + 0.55 * ease(f));
			// (none of the line is there before it begins; then it follows the roll, and has caught up with it at the end)
			writ = Math.min(seg(u, AT.later + 0.09, AT.end + 0.02) * ((L - printed) / o.day + 2) - 1, (head - printed) / o.day - 1.5 * (1 - seg(u, AT.end - 0.02, AT.end + 0.02)));
		} else {
			const out_ = INSIDE + o.held;
			head = 0.2 + (out_ - 0.2) * ease(seg(u, HELD[k], HELD[k] + 0.09));
			const f = seg(u, GOES[k], GOES[k] + (o.goes ? FLIES : 0.1));
			head += o.goes ? (L - out_) * (0.3 * f * f + 0.7 * ease(f)) : (0.2 - out_) * ease(f);
			if (u < HELD[k] || (!o.goes && f >= 1)) continue;
		}
		const roll = lay(o, points, k, head, limp, t);
		out.push({ k, rows: o.rows, joint: o.joint, day: o.day, year: o.year, roll, end: o.first + Math.min(head, L) / o.day, gap: o.gap, span: [o.first, o.days], writ, on: own ? [2] : o.goes ? [1, 2] : [1] });
	}
	return out;
};
