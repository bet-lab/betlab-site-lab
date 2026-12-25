// What one student has left to take, and one way to take it: from their major, the term they come in, and the courses they had
// before. The rules are the plan's (../programme.ts):
//  - of the first round, `back` credits at most count from before; the rest of `base` is taken new, in one's own major;
//  - of the second round nothing counts from before, and nothing is taken twice: `before` says how many credits of core and of
//    general are asked of one who had some of the core, and core may stand in for general, never the other way round;
//  - whoever had all of the core of their major cannot come in;
//  - a second-round course of the other major counts as what it is there.
// A course is given once a year, in its own term or, for one who is past it, in that term of a later year. How many terms it
// takes is the plan's too (`spans`).
import type { Course, Major, Programme, Round } from '../programme.js';

/** What a course counts towards. */
export type Kind = 'base' | 'general' | 'core';
export type Item = {
	/** the major that gives it, and its name */
	id: string;
	name: string;
	major: Major;
	kind: Kind;
	/** the term it is given in, counted from the first of the first year */
	at: number;
	credits: number;
	/** given for both majors */
	both: boolean;
	/** one takes it if one wants to */
	free: boolean;
};
export type Way = {
	/** the terms it takes, in turn */
	terms: number[];
	/** the term each course is taken in, by its id */
	put: Record<string, number>;
	/** the credits still to be taken, and those of the first round that count from before */
	need: Record<Kind, number>;
	back: number;
	/** the credits taken on this way */
	sum: Record<Kind, number>;
};
/** No way: one had all of the core; or what is left cannot be taken out of these courses. */
export type No = 'core' | 'base' | 'none';

export const termIndex = (term: string) => (Number(term[0]) - 1) * 2 + Number(term[2]) - 1;
export const yearOf = (at: number) => Math.floor(at / 2) + 1;
export const halfOf = (at: number) => (at % 2) + 1;

/** The internship and the capstones count as general ones. */
const kindOf = (r: Round): Kind => (r === 'last' ? 'general' : r);
const itemOf = (plan: Programme, major: Major, r: Round, c: Course): Item => ({
	id: `${major}/${c.name}`,
	name: c.name,
	major,
	kind: kindOf(r),
	at: termIndex(c.term),
	credits: c.credits ?? plan.heavy.rest,
	both: plan.both.includes(c.name),
	free: c.free ?? false
});
export const itemsOf = (plan: Programme, major: Major): Item[] =>
	(['base', 'general', 'core', 'last'] as Round[])
		.flatMap((r) => plan.courses[major][r].map((c) => itemOf(plan, major, r, c)))
		.sort((a, b) => a.at - b.at);
/** The second-round courses of the other major, but for those both have. */
const othersOf = (plan: Programme, major: Major): Item[] => {
	const own = new Set(itemsOf(plan, major).map((i) => i.name));
	return itemsOf(plan, major === 'eng' ? 'des' : 'eng').filter((i) => i.kind !== 'base' && !own.has(i.name));
};

/** What is asked of one who had these. */
export function needOf(plan: Programme, own: Item[], had: ReadonlySet<string>) {
	const { base, back: most, deep } = plan.credits;
	const was = (k: Kind) => own.filter((i) => i.kind === k && had.has(i.id));
	const back = Math.min(most, was('base').reduce((n, i) => n + i.credits, 0));
	const cores = own.filter((i) => i.kind === 'core').length;
	const row = plan.before[was('core').length];
	return { back, all: was('core').length === cores, need: { base: base - back, core: row?.core ?? 0, general: deep - (row?.core ?? 0) } };
}

/** The heaviest a term may be, in credits: three courses, and four where it cannot be helped. */
const FULL = [3, 4];

type State = { cost: number; load: number[]; got: Record<Kind, number>; put: Record<string, number> };

function search(items: Item[], terms: number[], need: Record<Kind, number>, unit: number, full: number, had: ReadonlySet<string>): State | undefined {
	const deep = need.core + need.general;
	const first = (i: Item) => (/ 2$/.test(i.name) ? items.find((o) => o.major === i.major && o.name === i.name.replace(/2$/, '1')) : undefined);
	let states = new Map<string, State>([['', { cost: 0, load: terms.map(() => 0), got: { base: 0, general: 0, core: 0 }, put: {} }]]);
	for (const i of items) {
		if (had.has(i.id)) continue;
		const n = i.credits / unit;
		const before = first(i);
		const next = new Map(states);
		for (const s of states.values()) {
			for (const [k, t] of terms.entries()) {
				if (t < i.at || (t - i.at) % 2) continue;
				if (before && !had.has(before.id) && !(s.put[before.id] < t)) continue;
				if (s.load[k] + n > full) continue;
				const got = { ...s.got, [i.kind]: s.got[i.kind] + i.credits };
				if (got.base > need.base || got.core + got.general > deep) continue;
				const load = s.load.with(k, s.load[k] + n);
				const cost =
					s.cost +
					// terms alike in weight
					(load[k] ** 2 - s.load[k] ** 2) +
					// as many as can in their own term, and none later than it must; the first round first, the other major's where one's own
					// do not do
					(t > i.at ? 1 + (t - i.at) / 2 : 0) +
					(i.kind === 'base' ? k * 0.4 : 0) +
					(i.major === items[0].major ? 0 : i.both ? 6 : 12) +
					(i.free ? 5 : 0);
				const put = { ...s.put, [i.id]: t };
				// what is still open to it: how full the terms are, what it has got, and which first halves it had when
				const key = `${load}|${got.base},${got.general},${got.core}|${items.filter((o) => / 1$/.test(o.name)).map((o) => put[o.id] ?? '')}`;
				const was = next.get(key);
				if (!was || cost < was.cost) next.set(key, { cost, load, got, put });
			}
		}
		states = next;
	}
	let best: State | undefined;
	for (const s of states.values()) {
		if (s.got.base !== need.base || s.got.core < need.core || s.got.core + s.got.general !== deep) continue;
		if (!best || s.cost < best.cost) best = s;
	}
	return best;
}

/** One way through it for a student of `major` who comes in at `start` and had `had` before, or why there is none. */
export function wayOf(plan: Programme, major: Major, start: number, had: ReadonlySet<string>): Way | No {
	const own = itemsOf(plan, major);
	const { back, all, need } = needOf(plan, own, had);
	if (all) return 'core';
	if (own.filter((i) => i.kind === 'base' && !had.has(i.id)).reduce((n, i) => n + i.credits, 0) < need.base) return 'base';
	const items = [...own, ...othersOf(plan, major)];
	const lengths = yearOf(start) < 3 ? plan.spans.second : plan.spans.later;
	for (const full of FULL)
		for (const long of lengths) {
			const terms = Array.from({ length: long }, (_, k) => start + k);
			const s = search(items, terms, need, plan.heavy.rest, full, had);
			if (s) return { terms, put: s.put, need, back, sum: s.got };
		}
	return 'none';
}

/** The courses to be shown for a major: its own, and those of the other one that are on the way. */
export const shownOf = (plan: Programme, major: Major, way?: Way): Item[] => [
	...itemsOf(plan, major),
	...othersOf(plan, major).filter((i) => way && i.id in way.put)
];
