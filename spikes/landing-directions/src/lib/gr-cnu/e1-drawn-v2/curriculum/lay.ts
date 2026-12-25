// Where each course stands on the map of the courses (./CourseMap.svelte), in px. On a wide screen the terms go from left to
// right along a line, the ground: the first round lies under it, as the footing, and the second stands on it, storey over
// storey, as high as its credits. On a narrow one the terms go downwards, and the courses of each lie under one another.
import { itemsOf, shownOf, type Item, type Kind, type Way } from './planner.js';
import type { Major, Programme } from '../programme.js';

/** open: nothing is chosen yet; past: given before one comes in; had: one of those, and taken; on: to be taken; off: not on the way. */
export type State = 'open' | 'past' | 'had' | 'on' | 'off';
/** `up`: how many lie between it and the ground. */
export type Spot = { col: number; up: number; y: number; h: number; py: number; ph: number };
export type Block = { item: Item; state: State; spot: Spot };
export type Laid = {
	cols: number[];
	/** the credits taken in each of them */
	loads: number[];
	/** the first and the last column of the way, or none */
	from: number;
	to: number;
	blocks: Block[];
	/** a course taken in another term than its own, and where it goes; before one comes in its own place keeps it too */
	moved: { item: Item; spot: Spot; home?: Spot }[];
	/** wide: how far the ground is down, and how high the whole is; narrow: where each term begins, and how long it all is */
	ground: number;
	height: number;
	rows: number[];
	long: number;
};

/** A course of the usual credits, one off the way, the space between two, the ground; the same going downwards, between two terms, and
 * for the name of a term, without its credits and with them. */
const WIDE = { unit: 62, off: 27, gap: 3, ground: 50 };
const NARROW = { unit: 46, off: 30, gap: 3, term: 22, least: [46, 64] };
const ORDER: Record<Kind, number> = { base: 0, general: 1, core: 2 };

type Entry = { item: Item; state: State; copy: boolean };

export function lay(plan: Programme, major: Major, start: number | undefined, had: ReadonlySet<string>, way: Way | undefined): Laid {
	const own = itemsOf(plan, major);
	const stateOf = (i: Item): State =>
		start === undefined ? 'open' : i.at < start ? (had.has(i.id) ? 'had' : 'past') : way?.put[i.id] === i.at ? 'on' : 'off';
	const last = Math.max(...own.map((i) => i.at), way?.terms.at(-1) ?? 0);
	const cols = Array.from({ length: last - own[0].at + 1 }, (_, k) => own[0].at + k);

	const entries = new Map<number, Entry[]>(cols.map((c) => [c, []]));
	for (const item of own) entries.get(item.at)!.push({ item, state: stateOf(item), copy: false });
	for (const item of shownOf(plan, major, way)) {
		const t = way?.put[item.id];
		if (t !== undefined && (t !== item.at || item.major !== major)) entries.get(t)!.push({ item, state: 'on', copy: true });
	}
	const rank = (e: Entry) => (e.state === 'off' ? 10 : 0) + ORDER[e.item.kind];
	for (const list of entries.values()) list.sort((a, b) => rank(a) - rank(b));

	const units = (i: Item) => i.credits / plan.heavy.rest;
	const tall = (m: { unit: number; off: number; gap: number }, e: Entry) => (e.state === 'off' ? m.off : units(e.item) * m.unit + (units(e.item) - 1) * m.gap);
	const stack = (list: Entry[]) => list.reduce((n, e) => n + tall(WIDE, e) + WIDE.gap, 0);
	const under = (e: Entry) => e.item.kind === 'base';
	const gone = (e: Entry) => e.state === 'off' && way?.put[e.item.id] !== undefined;
	// it does not jump as one chooses: never lower than with all of the courses on it
	const open = cols.map((c) => own.filter((i) => i.at === c).map((item) => ({ item, state: 'open' as State, copy: false })));
	const most = (side: (e: Entry) => boolean) => Math.max(...cols.map((c) => stack(entries.get(c)!.filter((e) => side(e) && !gone(e)))), ...open.map((l) => stack(l.filter(side))));
	const ground = most((e) => !under(e));
	const foot = most(under);

	const blocks: Block[] = [];
	const homes = new Map<string, Spot>();
	const copies: { item: Item; spot: Spot }[] = [];
	const rows: number[] = [];
	const loads: number[] = [];
	let down = 0;
	for (const [k, c] of cols.entries()) {
		rows.push(down);
		let [up, low, at, highs, lows] = [0, 0, down, 0, 0];
		loads.push(entries.get(c)!.reduce((n, e) => n + (e.state === 'on' ? e.item.credits : 0), 0));
		for (const e of entries.get(c)!) {
			const [h, ph] = [tall(WIDE, e), tall(NARROW, e)];
			const spot: Spot = { col: k, up: under(e) ? lows : highs, h, ph, py: at, y: under(e) ? ground + WIDE.ground + low + WIDE.gap : ground - up - h - WIDE.gap };
			// it is taken in a later term: this is only where it comes from
			if (gone(e)) {
				homes.set(e.item.id, spot);
				continue;
			}
			if (under(e)) [low, lows] = [low + h + WIDE.gap, lows + 1];
			else [up, highs] = [up + h + WIDE.gap, highs + 1];
			at += ph + NARROW.gap;
			if (e.copy) copies.push({ item: e.item, spot });
			else {
				homes.set(e.item.id, spot);
				blocks.push({ item: e.item, state: e.state, spot });
			}
		}
		down = Math.max(at, down + NARROW.least[loads[k] ? 1 : 0]) + NARROW.term;
	}
	return {
		cols,
		loads,
		from: way ? cols.indexOf(way.terms[0]) : -1,
		to: way ? cols.indexOf(way.terms.at(-1)!) : -1,
		blocks,
		moved: copies.map((c) => ({ ...c, home: homes.get(c.item.id) })),
		ground,
		height: ground + WIDE.ground + foot,
		rows,
		long: down - NARROW.term
	};
}
