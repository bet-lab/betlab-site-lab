// What one student has left to take, and one way to take it: from their major, the term they come in, and the courses they had
// before. The rules are the plan's (../programme.ts):
//  - of the first round, `back` credits at most count from before; the rest of `base` is taken new, in one's own major;
//  - of the second round nothing counts from before, and nothing is taken twice. What is taken in it once one is in comes to
//    `deep`, whatever one had. How much of that has to be core hangs on how many of the core one had before (`before`): the more
//    one had, the less is left to ask for, and the general ones make up for it;
//  - core may always stand in for general, never the other way round;
//  - something has to be left to take new of the first round and of the core: whoever had all of either in their major cannot come
//    in;
//  - a second-round course of the other major counts as what it is there.
// A course is given once a year, in its own term or, for one who is past it, in that term of a later year. How many terms it
// takes is the plan's too (`spans`). A student may change a course on the way for another (`changesOf`): the rest stays as it
// is, but for what the rules need.
import type { Course, Major, Programme, Round } from '../programme.js';

/** What a course counts towards; and the two one is asked about, as what one had of them changes what is left. */
export type Kind = 'base' | 'general' | 'core';
export type Asked = 'base' | 'core';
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
export type Who = { major: Major; start: number; had: ReadonlySet<string> };
/** What was changed by hand: all the courses of the way after it; and those put on it and taken off it, one by one. */
export type Wish = { pick?: readonly string[]; yes: readonly string[]; no: readonly string[] };
export type Way = {
	/** the terms it takes, in turn */
	terms: number[];
	/** the term each course is taken in, by its id */
	put: Record<string, number>;
	/** the least that is asked for once one is in; of the second round, core and general come to all of it */
	need: Record<Kind, number>;
	/** the credits of the first round that count from before */
	back: number;
	/** the credits one had of the first round and of the core; and the courses of the major one has not had of them */
	was: Record<Asked, number>;
	left: Record<Asked, Item[]>;
	/** the credits taken on this way */
	sum: Record<Kind, number>;
};
/** No way: one had all of the first round, or all of the core; or what is left cannot be taken in these terms. */
export type No = Asked | 'none';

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
/** The first term past the last year of a major. */
export const endOf = (plan: Programme, major: Major) => yearOf(Math.max(...itemsOf(plan, major).map((i) => i.at))) * 2;
/** The second-round courses of the other major, but for those both have. */
const othersOf = (plan: Programme, major: Major): Item[] => {
	const own = new Set(itemsOf(plan, major).map((i) => i.name));
	return itemsOf(plan, major === 'eng' ? 'des' : 'eng').filter((i) => i.kind !== 'base' && !own.has(i.name));
};
const total = (of: readonly Item[]) => of.reduce((n, i) => n + i.credits, 0);
const deepOf = (of: readonly Item[]) => of.filter((i) => i.kind !== 'base');

/** What is asked of one who had these, by the plan's own rows. */
export function needOf(plan: Programme, { major, had }: Pick<Who, 'major' | 'had'>) {
	const { base, back: most, deep } = plan.credits;
	const own = itemsOf(plan, major);
	const of = (k: Asked, before: boolean) => own.filter((i) => i.kind === k && had.has(i.id) === before);
	const was = { base: total(of('base', true)), core: total(of('core', true)) };
	const back = Math.min(most, was.base);
	const core = plan.before[of('core', true).length] ?? 0;
	return { need: { base: base - back, core, general: deep - core }, back, was, left: { base: of('base', false), core: of('core', false) } };
}

/** Of which of the two there is nothing left to take new: then one cannot come in. */
export const shutOf = ({ left }: Pick<Way, 'left'>) => (['base', 'core'] as Asked[]).filter((k) => !left[k].length);

/** The heaviest a term may be, in courses: three, and four where it cannot be helped. */
const FULL = [3, 4];
/** How many of these terms go on past the last year of the major. */
const pastOf = (plan: Programme, major: Major, terms: readonly number[]) => terms.filter((t) => t >= endOf(plan, major)).length;
/** The terms to try, in turn: none past the last year that can be helped, then none too full, then no more of them than usual. */
const spansOf = (plan: Programme, { major, start }: Pick<Who, 'major' | 'start'>) =>
	FULL.flatMap((full) => (yearOf(start) < 3 ? plan.spans.second : plan.spans.later).map((long) => ({ full, terms: Array.from({ length: long }, (_, k) => start + k) })))
		.map((s) => ({ ...s, past: pastOf(plan, major, s.terms) }))
		.sort((a, b) => a.past - b.past);
/** The first half of a course in two, by its name. */
const firstOf = (i: Item, all: readonly Item[]) => (/ 2$/.test(i.name) ? all.find((o) => o.major === i.major && o.name === i.name.replace(/2$/, '1')) : undefined);

/** Whether it is given in that term to one who comes in later than its own. */
const given = (i: Item, t: number) => t >= i.at && (t - i.at) % 2 === 0;
/** What it costs to take it in the `k`th term, over what is there already: terms alike in weight; as many as can in their own term, and none later than it must; the first round first. */
const byTerm = (i: Item, t: number, k: number, load: number, n: number) => (load + n) ** 2 - load ** 2 + (t > i.at ? 1 + (t - i.at) / 2 : 0) + (i.kind === 'base' ? k * 0.4 : 0);
/** What it costs to take it at all: the other major's where one's own do not do; and what one said by hand before anything. */
const byTaste = (i: Item, major: Major, wish: Wish) => (i.major === major ? 0 : i.both ? 6 : 12) + (i.free ? 5 : 0) + (wish.no.includes(i.id) ? 40 : 0) - (wish.yes.includes(i.id) ? 40 : 0);
/** More core than is asked for is the student's to choose. */
const MORE = 5;

type State = { cost: number; load: number[]; got: Record<Kind, number>; put: Record<string, number> };

/** The best of all the courses there are, term by term. */
function search(items: Item[], terms: number[], need: Record<Kind, number>, unit: number, full: number, who: Who, wish: Wish): State | undefined {
	const deep = need.core + need.general;
	const halves = items.filter((o) => / 1$/.test(o.name));
	let states = new Map<string, State>([['', { cost: 0, load: terms.map(() => 0), got: { base: 0, general: 0, core: 0 }, put: {} }]]);
	for (const i of items) {
		if (who.had.has(i.id)) continue;
		const n = i.credits / unit;
		const first = firstOf(i, items);
		const taste = byTaste(i, who.major, wish);
		const next = new Map(states);
		for (const s of states.values()) {
			for (const [k, t] of terms.entries()) {
				if (!given(i, t) || s.load[k] + n > full) continue;
				if (first && !who.had.has(first.id) && !(s.put[first.id] < t)) continue;
				const got = { ...s.got, [i.kind]: s.got[i.kind] + i.credits };
				if (got.base > need.base || got.core + got.general > deep) continue;
				const load = s.load.with(k, s.load[k] + n);
				const cost = s.cost + taste + byTerm(i, t, k, s.load[k], n);
				const put = { ...s.put, [i.id]: t };
				// what is still open to it: how full the terms are, what it has got, and which first halves it had when
				const key = `${load}|${got.base},${got.general},${got.core}|${halves.map((o) => put[o.id] ?? '')}`;
				const was = next.get(key);
				if (!was || cost < was.cost) next.set(key, { cost, load, got, put });
			}
		}
		states = next;
	}
	let best: State | undefined;
	let least = Infinity;
	for (const s of states.values()) {
		if (s.got.base !== need.base || s.got.core < need.core || s.got.core + s.got.general !== deep) continue;
		const cost = s.cost + (MORE * (s.got.core - need.core)) / unit;
		if (cost < least) [best, least] = [s, cost];
	}
	return best;
}

/** These courses and no others, each in the best of its terms. */
function place(set: Item[], terms: number[], unit: number, full: number, had: ReadonlySet<string>): { cost: number; put: Record<string, number> } | undefined {
	const of = [...set].sort((a, b) => a.at - b.at);
	const load = terms.map(() => 0);
	const put: Record<string, number> = {};
	let best: { cost: number; put: Record<string, number> } | undefined;
	const go = (at: number, cost: number) => {
		if (best && cost >= best.cost) return;
		if (at === of.length) return void (best = { cost, put: { ...put } });
		const i = of[at];
		const n = i.credits / unit;
		const first = firstOf(i, of);
		if (/ 2$/.test(i.name) && !first && ![...had].includes(`${i.major}/${i.name.replace(/2$/, '1')}`)) return;
		for (const [k, t] of terms.entries()) {
			if (!given(i, t) || load[k] + n > full || (first && !(put[first.id] < t))) continue;
			const c = byTerm(i, t, k, load[k], n);
			load[k] += n;
			put[i.id] = t;
			go(at + 1, cost + c);
			load[k] -= n;
			delete put[i.id];
		}
	};
	go(0, 0);
	return best;
}

const sumOf = (set: readonly Item[]): Record<Kind, number> => {
	const of = (k: Kind) => total(set.filter((i) => i.kind === k));
	return { base: of('base'), general: of('general'), core: of('core') };
};

/** One way through it for a student who comes in at `start` and had `had` before, or why there is none. */
export function wayOf(plan: Programme, who: Who, wish: Wish = { yes: [], no: [] }): Way | No {
	const unit = plan.heavy.rest;
	const asked = needOf(plan, who);
	const [shut] = shutOf(asked);
	if (shut) return shut;
	const items = [...itemsOf(plan, who.major), ...othersOf(plan, who.major)];
	const picked = wish.pick && items.filter((i) => wish.pick!.includes(i.id));
	const spans = spansOf(plan, who);
	for (const { full, terms } of spans) {
		const put = picked && place(picked, terms, unit, full, who.had)?.put;
		if (put) return { ...asked, terms, put, sum: sumOf(picked) };
	}
	// one's own major first; the other one's only where in as many terms, no fuller, one's own do not do, or not without going against what was said by hand
	const own = items.filter((i) => i.major === who.major);
	/** how much of what was said by hand it goes against */
	const against = (s: State) => wish.no.filter((id) => id in s.put).length + wish.yes.filter((id) => !who.had.has(id) && !(id in s.put)).length;
	for (const { full, terms } of spans) {
		const alone = search(own, terms, asked.need, unit, full, who, wish);
		const kept = !!alone && !against(alone);
		const both = kept ? undefined : search(items, terms, asked.need, unit, full, who, wish);
		const s = alone && (!both || against(alone) <= against(both)) ? alone : both;
		if (s) return { ...asked, terms, put: s.put, sum: s.got };
	}
	return 'none';
}

/** A course that may stand in for one on the way, and all the courses of the way with it. */
export type Change = { item: Item; pick: string[] };

/** What each course on the way may be changed for: nothing that would keep one longer past the last year. The others stay; only where the credits do not come out — a course of twice the credits, or in two halves — do more go or come. */
export function changesOf(plan: Programme, who: Who, wish: Wish, way: Way): Record<string, Change[]> {
	const all = [...itemsOf(plan, who.major), ...othersOf(plan, who.major)];
	const unit = plan.heavy.rest;
	const deep = plan.credits.deep;
	const on = all.filter((i) => i.id in way.put);
	const rest = all.filter((i) => !(i.id in way.put) && !who.had.has(i.id));
	const spans = spansOf(plan, who).filter((s) => s.past <= pastOf(plan, who.major, way.terms));
	/** one, or two together, that come to so many credits */
	const some = (of: Item[], credits: number) => [
		...of.filter((i) => i.credits === credits).map((i) => [i]),
		...of.flatMap((a, k) => of.slice(k + 1).filter((b) => a.credits + b.credits === credits).map((b) => [a, b]))
	];
	const pickWith = (out: Item, into: Item): string[] | undefined => {
		const first = firstOf(into, all);
		if (first === out) return;
		const set = [...on.filter((i) => i !== out && firstOf(i, all) !== out), into];
		if (first && !who.had.has(first.id) && !set.includes(first)) set.push(first);
		const short = deep - total(deepOf(set));
		const fixed = [into, first];
		const sets = !short
			? [set]
			: short > 0
				? some(deepOf(rest).filter((i) => i !== out && !set.includes(i) && !firstOf(i, all)), short).map((more) => [...set, ...more])
				: some(deepOf(set).filter((i) => !fixed.includes(i)), -short).map((less) => set.filter((i) => !less.includes(i)));
		const fit = sets.filter((s) => {
			const sum = sumOf(s);
			return sum.base === way.need.base && sum.core >= way.need.core && sum.core + sum.general === deep;
		});
		for (const { full, terms } of spans) {
			let best: { cost: number; set: Item[] } | undefined;
			for (const s of fit) {
				const at = place(s, terms, unit, full, who.had);
				if (!at) continue;
				const cost = at.cost + s.reduce((n, i) => n + byTaste(i, who.major, wish), 0) + (MORE * sumOf(s).core) / unit;
				if (!best || cost < best.cost) best = { cost, set: s };
			}
			if (best) return best.set.map((i) => i.id);
		}
	};
	return Object.fromEntries(
		on.map((out) => [
			out.id,
			rest.flatMap((item) => {
				const pick = (item.kind === 'base') === (out.kind === 'base') ? pickWith(out, item) : undefined;
				return pick ? [{ item, pick }] : [];
			})
		])
	);
}

/** The courses to be shown for a major: its own, and those of the other one that are on the way. */
export const shownOf = (plan: Programme, major: Major, way?: Way): Item[] => [
	...itemsOf(plan, major),
	...othersOf(plan, major).filter((i) => way && i.id in way.put)
];
