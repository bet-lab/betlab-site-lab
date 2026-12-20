// Candidate A of 그린리모델링이란?: the first study's drawing of one building (section), read along the
// page's five steps. The building, its layers and how they come apart are that study's (its model and
// its poses, read from where it keeps them); what is this page's own is which of its poses each of the
// five steps stands in, which parts each step keeps in view, and the move from one pose to the next.
import { FOCUS, GROUPS, STEP, STEP0, TAGS, poseAt, type Pose, type Tag } from '../../../section/pose.js';

export type { Pose, Tag };

/** For each of the page's five steps, the step of the drawing it stands in: read the old block, the
 * window taken apart, the wall's layers, the roof lifted off its plant, the block back together. */
const ORDER = [0, 2, 1, 3, 5];

/** The parts each step keeps in view; the rest of the drawing is set back to the paper. */
export const KEEP: (string[] | null)[] = [FOCUS[0], FOCUS[2], FOCUS[1], ['sys', 'r-hp', 'r-pv', 'r-ins', 'r-wp'], null];

/** The names on the drawing in each step. */
const NAMED = [[0], [2], [1], [3, 4], []];
export const tagsOf = (i: number): Tag[] => TAGS.filter((t) => NAMED[i].includes(t.step));

/** The pose a step comes to rest in, on a wide sheet or a narrow one. */
export const restOf = (i: number, narrow: boolean): Pose => poseAt(STEP0 + ORDER[i] * STEP + STEP * 0.6, true, narrow);

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Between two poses: every group moves and fades along the way, the camera zooms in scale. */
export function between(a: Pose, b: Pose, t: number): Pose {
	const off: Pose['off'] = {};
	const op: Pose['op'] = {};
	for (const id of GROUPS) {
		const p = a.off[id];
		const q = b.off[id];
		off[id] = [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)];
		op[id] = mix(a.op[id], b.op[id], t);
	}
	const s = Math.exp(mix(Math.log(a.cam[2]), Math.log(b.cam[2]), t));
	const k = a.cam[2] === b.cam[2] ? t : (1 / a.cam[2] - 1 / s) / (1 / a.cam[2] - 1 / b.cam[2]);
	return {
		cam: [mix(a.cam[0], b.cam[0], k), mix(a.cam[1], b.cam[1], k), s],
		off,
		op,
		step: t < 0.5 ? a.step : b.step,
		focus: t < 0.5 ? a.focus : b.focus,
		rest: t >= 1
	};
}
