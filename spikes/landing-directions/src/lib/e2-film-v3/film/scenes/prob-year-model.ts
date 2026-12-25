// The year behind ?prob=a (prob-year.ts): which rooms of the office block are in use on each of its
// evenings. Every room has a habit, the chance that it is in use on an ordinary evening, and every
// evening has one busyness that moves all the rooms together (a normal number added to the logit of
// each habit), so busy evenings are busy all over the building. From the evenings come what the frame
// shows: the share of evenings each room has been in use so far, how many evenings had how many rooms
// in use, and how many rooms to plan the cooling for so that it is enough on 95 evenings out of 100, by
// what the evenings so far tell (all of them before the first). The evenings are made up
// (notes/e2-film-v3.md); the count is the same on every visit.
import { gauss, rng } from '../types.js';

/** The windows the photograph's mask numbers (meta.prob.windows): 42 on the front, 40 on the side. */
export const ROOMS = 82;
export const EVENINGS = 365;
/** How often out of 100 evenings the rooms counted for must be enough. */
export const SURE = 95;

/** The rooms' habits: how many rooms, their usual chance, and how far apart they lie (in the logit). */
const HABITS = [
	{ rooms: 26, p: 0.92, spread: 0.32 },
	{ rooms: 26, p: 0.35, spread: 0.26 },
	{ rooms: 30, p: 0.04, spread: 0.34 }
] as const;
/** How much the evenings differ in busyness (the logit's), and the calmest and the busiest there are. */
const BUSY = { sd: 0.55, min: -1.3, max: 1.3 };

/** Three windows side by side on the front, one of each habit: the frame writes their shares beside them. */
export const KEYED = [32, 29, 28] as const;

/** What is known of an evening before one has been counted: half of the rooms or so are in use (worth KNOWN.mean evenings),
 *  and the evenings differ by KNOWN.sd rooms (worth KNOWN.spread evenings). */
const KNOWN = { rooms: ROOMS / 2, mean: 0.5, sd: 14, spread: 3 };

const logit = (p: number) => Math.log(p / (1 - p));
const chance = (x: number) => 1 / (1 + Math.exp(-x));

export type Year = {
	/** `sum[n * ROOMS + i]`: on how many of the first n evenings room i was in use. */
	sum: Uint16Array;
	/** How many rooms were in use on each evening. */
	lit: number[];
	/** On how many evenings of the whole year each number of rooms (0 … ROOMS) was in use. */
	evenings: number[];
	/** The rooms that were enough on SURE evenings out of 100, and on how many evenings they were not. */
	enough: number;
	over: number;
	/** `plan[n]`: how many rooms to plan for after n evenings, to be enough on SURE of 100 evenings to come. */
	plan: number[];
};

/** How far from its middle, in spreads, a t distribution of `v` degrees of freedom has SURE of 100 below it. */
const reach = (v: number) => {
	const z = 1.6448536;
	const [z3, z5, z7] = [z ** 3, z ** 5, z ** 7];
	return z + (z3 + z) / (4 * v) + (5 * z5 + 16 * z3 + 3 * z) / (96 * v * v) + (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * v ** 3);
};
/** The plan after each evening. The numbers of rooms in use are taken as one normal, its mean and its spread both unknown
 *  (a normal and inverse chi-square prior, KNOWN): the evening to come then follows a t distribution, wide while little is known. */
const planned = (lit: readonly number[]) => {
	const plan: number[] = [];
	let sum = 0;
	let squares = 0;
	for (let n = 0; n <= lit.length; n++) {
		if (n) {
			sum += lit[n - 1];
			squares += lit[n - 1] ** 2;
		}
		const mean = n ? sum / n : 0;
		const k = KNOWN.mean + n;
		const v = KNOWN.spread + n;
		const own = KNOWN.spread * KNOWN.sd ** 2 + (squares - n * mean * mean) + ((KNOWN.mean * n) / k) * (mean - KNOWN.rooms) ** 2;
		plan.push(Math.min(ROOMS, (KNOWN.mean * KNOWN.rooms + sum) / k + reach(v) * Math.sqrt((own / v) * (1 + 1 / k))));
	}
	return plan;
};

export const makeYear = (seed = 20262433): Year => {
	const r = rng(seed);
	const habit: { x: number; kind: number }[] = [];
	HABITS.forEach((h, kind) => {
		for (let k = 0; k < h.rooms; k++) habit.push({ x: logit(h.p) + h.spread * Math.max(-1.6, Math.min(1.6, gauss(r))), kind });
	});
	for (let i = ROOMS - 1; i > 0; i--) {
		const j = Math.floor(r() * (i + 1));
		[habit[i], habit[j]] = [habit[j], habit[i]];
	}
	// the three keyed windows take, each, the room nearest its habit's usual chance
	KEYED.forEach((w, kind) => {
		let best = -1;
		habit.forEach((h, i) => {
			if (h.kind === kind && (best < 0 || Math.abs(h.x - logit(HABITS[kind].p)) < Math.abs(habit[best].x - logit(HABITS[kind].p)))) best = i;
		});
		[habit[w], habit[best]] = [habit[best], habit[w]];
	});

	const sum = new Uint16Array((EVENINGS + 1) * ROOMS);
	const lit: number[] = [];
	const evenings = new Array<number>(ROOMS + 1).fill(0);
	for (let n = 1; n <= EVENINGS; n++) {
		const busy = Math.max(BUSY.min, Math.min(BUSY.max, BUSY.sd * gauss(r)));
		let count = 0;
		for (let i = 0; i < ROOMS; i++) {
			const used = r() < chance(habit[i].x + busy) ? 1 : 0;
			sum[n * ROOMS + i] = sum[(n - 1) * ROOMS + i] + used;
			count += used;
		}
		lit.push(count);
		evenings[count]++;
	}
	// the smallest number of rooms that covers SURE of every 100 evenings
	let enough = 0;
	for (let held = evenings[0]; held < (SURE / 100) * EVENINGS; held += evenings[enough]) enough++;
	return { sum, lit, evenings, enough, over: lit.filter((c) => c > enough).length, plan: planned(lit) };
};
