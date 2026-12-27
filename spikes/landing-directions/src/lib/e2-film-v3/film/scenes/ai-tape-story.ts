// The story of ?ai=d, by the share of it that is told (0 … 1): how far each strip has been paid out, which of them fall, when the
// new building's own paper is taken up and how far the later days on it are written.
import { clamp } from '../types.js';
import type { Sheet } from './ai-tape-paper.js';
import { OWN, lay, type Strip } from './ai-tape-way.js';

/** Where each part of it begins: the new building's own two weeks; the others' records fly in; two of them fall; the later days. */
export const AT = { others: 0.12, alike: 0.42, later: 0.6, end: 0.94 } as const;

const ease = (x: number) => {
	const u = clamp(x);
	return u * u * (3 - 2 * u);
};
const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a));

/** When each of the others leaves its window, how long it flies, and when the two that run otherwise fall. */
const LEAVES = [0.22, 0.235, 0.17, 0.19, 0.11, 0.15];
const FLIES = 0.27;
const FALLS = [0, AT.alike + 0.025, AT.alike - 0.01, 0, 0, 0];

/** Lay every one of `strips` as it is at `u` (and at the time `t`, s) into `points`, and say what is to be drawn, the farthest first. */
export const sheetsAt = (strips: readonly Strip[], u: number, t: number, points: Float32Array): Sheet[] => {
	const out: Sheet[] = [];
	for (const [k, o] of strips.entries()) {
		const L = o.way.len;
		const own = o.joint < 1e3;
		let [head, limp, end, writ] = [0, 0, L, 1e3];
		if (own) {
			limp = 1 - seg(u, AT.later - 0.02, AT.later + 0.13);
			const f = seg(u, AT.later + 0.06, AT.end - 0.02);
			head = f > 0 ? OWN + (L - OWN) * (0.45 * f + 0.55 * ease(f)) : OWN;
			end = f > 0 ? L : OWN;
			// (the line follows the roll, and has caught up with it at the end)
			writ = Math.min(
				seg(u, AT.later + 0.1, AT.end + 0.03) * ((L - OWN) / o.day + 1),
				(head - OWN) / o.day - 1.2 * (1 - seg(u, AT.end - 0.02, AT.end + 0.03))
			);
		} else {
			const f = seg(u, LEAVES[k], LEAVES[k] + (o.hang ? 0.12 : FLIES));
			head = f > 0 ? 1.2 + (L - 1.2) * (0.35 * f + 0.65 * ease(f)) : 0;
			if (o.hang) limp = seg(u, FALLS[k], FALLS[k] + 0.14);
		}
		if (head <= 0) continue;
		lay(o, points, k, head, limp, t, end);
		out.push({
			k,
			rows: o.rows,
			joint: o.joint,
			day: o.day,
			span: [o.first, own && end === OWN ? o.joint : 1e3],
			writ,
			on: own ? [2] : o.hang ? [1] : [1, 2]
		});
	}
	return out;
};
