// A day around a clock, noon on top: where an hour stands on it, and what a battery carries from one hour to
// another, as ways across its face.
import { DAY, type Plan } from './clock.js';
import { clamp, mix } from './math.js';

export type Round = { x: number; y: number; r: number };
/** a place on the clock: the hour, and how far from the middle */
export const on = ({ x, y }: Round, h: number, r: number): [number, number] => {
	const a = ((h - 12) / 24) * 2 * Math.PI - Math.PI / 2;
	return [x + r * Math.cos(a), y + r * Math.sin(a)];
};

/** what a way carries: where it begins and ends (h), and whether the roof made it */
export type Way = { from: number; span: number; own: boolean };
/** The ways of a day's electricity through the battery, `n` of them. Every one carries the same, and what went in last
 *  comes out first: within an hour, too, what is used the soonest goes in the latest. */
export function ways(p: Plan, n: number): Way[] {
	const list = p.kept.filter((k) => k.power > 0.06).sort((a, b) => a.from - b.from || b.to - a.to), all = list.reduce((a, f) => a + f.power, 0);
	// the stretch of its hour each of them has at either end
	const share = (key: 'from' | 'to', other: 'from' | 'to') => {
		const got = new Map<object, [number, number]>(), hour = (h: number) => ((h % DAY) + DAY) % DAY;
		for (let h = 0; h < DAY; h++) {
			const here = list.filter((f) => hour(f[key]) === h).sort((a, b) => b[other] - a[other]), sum = here.reduce((a, f) => a + f.power, 0);
			let q = 0;
			for (const f of here) got.set(f, [0.06 + (0.88 * q) / sum, 0.06 + (0.88 * (q += f.power)) / sum]);
		}
		return got;
	};
	const goes = share('from', 'to'), comes = share('to', 'from');
	return Array.from({ length: n }, (_, k) => {
		let x = ((k + 0.5) * all) / n, i = 0;
		while (i < list.length - 1 && x > list[i].power) x -= list[i++].power;
		const f = list[i], u = clamp(x / f.power), [a, b] = goes.get(f)!, [c, d] = comes.get(f)!, from = f.from + mix(a, b, u);
		return { from, span: f.to + mix(d, c, u) - from, own: f.own };
	});
}
/** A straight way across a round face, drawn in as the lines of a hyperbolic plane are: a short one keeps to the ring,
 *  one across half the day goes by the middle, and none crosses another. `u`: 0…1 along it; as parts of the radius. */
export function across({ from, span }: Way, u: number): [number, number] {
	const a = ((from - 18) * Math.PI) / 12, b = a + (span * Math.PI) / 12, x = mix(Math.cos(a), Math.cos(b), u), y = mix(Math.sin(a), Math.sin(b), u);
	const z = 1 / (1 + Math.sqrt(Math.max(0, 1 - x * x - y * y)));
	return [x * z, y * z];
}
