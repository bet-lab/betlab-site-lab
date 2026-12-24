// The run of dots on the ring round a member's picture (frame/ draws it; #lib/people-kit/frame/frame.css): where it
// rests, and how it turns to look at somebody. The ring's dots stand every 7.5°, and it is turned by whole steps of them.
const STEP = 7.5;

/** where a member's run rests (degrees): their name says it, so that everyone has a place of their own and keeps it,
 *  whoever stands beside them */
export const restOf = (slug: string) => {
	let h = 2166136261;
	for (let i = 0; i < slug.length; i++) h = Math.imul(h ^ slug.charCodeAt(i), 16777619) >>> 0;
	return Math.floor((h / 2 ** 32) * 48) * STEP;
};

type Spot = { x: number; y: number };
export const middleOf = (e: Element): Spot => {
	const r = e.getBoundingClientRect();
	return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
export const apart = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

/** the turn at which the run's head stands on the side of its ring that looks from `a` to `b`, reached from `rest` the
 *  short way round (at no turn the head stands at the top) */
export const towards = (a: Spot, b: Spot, rest: number) => {
	const turn = Math.round(((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90) / STEP) * STEP;
	return turn + 360 * Math.round((rest - turn) / 360);
};
