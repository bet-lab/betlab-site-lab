// Where the hall is looked at from (drawn.ts has its measures): from across the plaza, both doors in sight, or from a few
// steps before one of them. The page's own styles lay its words by the same numbers (Frame.svelte `--u`, `--foot`).
import type { Way } from '#lib/site/copy.js';
import { DOORS, GROUND, TAKEN } from './drawn.js';

export type WayId = Way['id'];
/** which door is whose */
export const DOOR: Record<WayId, 0 | 1> = { students: 0, collaboration: 1 };
/** the middle of each door */
export const MID = DOORS.map(([a, b]) => (a + b) / 2) as [number, number];

/** `cam`: the reader's place (units). `k`: px a unit takes at the glass. `at`: a place on the glass, and `to` where it
 *  stands on the canvas (px). */
export type View = { cam: [number, number, number]; k: number; at: [number, number]; to: [number, number] };
export type Box = { x: number; y: number; w: number; h: number };

/** the height of a door's page's head in a window of this height (px): the page's styles say the same (Contact.svelte) */
const headOf = (h: number, phone: boolean) => (phone ? Math.min(Math.max(470, h * 0.68), 640) : Math.min(Math.max(440, h * 0.64), 760));

/** what the page's styles say of the view of both doors: the picture's left edge and how much of it the window shows
 *  (units), and the ground the words need under it (px) */
export type Lay = { x: number; span: number; low: number };
/** both doors, from across the plaza: as wide as the window allows, or as low as its words need. */
export const whole = (w: number, h: number, { x, span, low }: Lay): View => {
	const k = Math.max(0.6, Math.min(w / span, (h - 194 - low) / 231));
	return { cam: [TAKEN.x, TAKEN.y, TAKEN.z], k, at: [x, GROUND], to: [0, Math.max(194 + 231 * k, Math.min(h * 0.7, h - low, 364 + 231 * k))] };
};

/** one door, from a few steps before it: at the head of its page. The words stand to its left, or, on a phone, on the
 *  ground under it: they start `words` px under the page's top. */
export const near = (id: WayId, w: number, h: number, phone: boolean, words: number): View => {
	const i = DOOR[id], head = headOf(h, phone);
	const cam: [number, number, number] = [id === 'students' ? 292 : 516, 530, -330];
	if (phone) {
		const under = (words || head - 196) - 32;
		return { cam: [MID[i] + (i ? -44 : 60), 530, -330], k: Math.min((under - 68) / 92.6, w / 140), at: [MID[i] + (i ? -20 : 10), GROUND], to: [w / 2, under] };
	}
	// (the whole door stands under the menu)
	const foot = head - Math.min(120, head * 0.19), k = Math.min(w / 340, (foot - 86) / 92.6);
	return { cam, k, at: [MID[i], GROUND], to: [Math.max(w * 0.71, w - 128 * k), foot] };
};

/** on a phone, the end of the hall a door is at, in its own part of the window over its name. In the first the hall
 *  stands whole, its roof under the sky (`tall`: that part's height); the second is as large, and shows what fits. */
export const band = (id: WayId, box: Box, tall: number): View => {
	const foot = box.y + box.h - 26, k = Math.max((tall - 26) / 240, box.w / 478);
	return { cam: [TAKEN.x, TAKEN.y, TAKEN.z], k, at: [DOOR[id] ? 694 : 62, GROUND], to: [box.x + (DOOR[id] ? box.w : 0), foot] };
};

/** what the drawing needs of a view: where its middle axis meets the canvas, and px a unit takes at one unit's distance */
export const lens = (v: View, lean: readonly [number, number] = [0, 0]): { cam: [number, number, number]; lens: [number, number, number] } => {
	const cam: [number, number, number] = [v.cam[0] + lean[0], v.cam[1] + lean[1], v.cam[2]];
	return { cam, lens: [v.to[0] - v.k * (v.at[0] - cam[0]), v.to[1] - v.k * (v.at[1] - cam[1]), -v.k * cam[2]] };
};

const mix = (a: number, b: number, u: number) => a + (b - a) * u;
/** on the way from one view to another: straight for what the reader goes to, and a step back in between when the way
 *  leads from one door along to the other */
export const between = (a: View, b: View, u: number, back = 0): View => {
	const e = u * u * u * (u * (6 * u - 15) + 10), off = Math.sin(Math.PI * e) * back;
	const k = Math.exp(mix(Math.log(a.k), Math.log(b.k), e) - off * 0.55);
	const from = [a.to[0] + a.k * (b.at[0] - a.at[0]), a.to[1] + a.k * (b.at[1] - a.at[1])];
	return {
		cam: [mix(a.cam[0], b.cam[0], e), mix(a.cam[1], b.cam[1], e), mix(a.cam[2], b.cam[2], e) * (1 + off * 0.8)],
		k,
		at: b.at,
		to: [mix(from[0], b.to[0], e), mix(from[1], b.to[1], e)]
	};
};
