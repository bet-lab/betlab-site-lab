// Where each course stands on the map of the courses (./CourseMap.svelte), in px. On a wide screen the terms go from left to
// right along a line, the ground: the first round lies under it, as the footing, and the second stands on it, storey over
// storey, as high as its credits. On a narrow one the terms go downwards, and the courses of each lie under one another. It is
// all of a major, or one student's way: only the terms they are here for, and what they take in them.
import { itemsOf, shownOf, type Item, type Kind, type Way } from './planner.js';
import type { Major, Programme } from '../programme.js';

/** `up`: how many lie between it and the ground. */
export type Spot = { col: number; up: number; y: number; h: number; py: number; ph: number };
export type Block = { item: Item; spot: Spot };
export type Laid = {
	cols: number[];
	/** the credits taken in each of them, on a way */
	loads: number[];
	blocks: Block[];
	/** wide: how far the ground is down, and how high the whole is; narrow: where each term begins, and how long it all is */
	ground: number;
	height: number;
	rows: number[];
	long: number;
};

/** A course of the usual credits, the space between two, the ground; the same going downwards, between two terms, and for the
 * name of a term, without its credits and with them. */
const WIDE = { unit: 62, gap: 3, ground: 50 };
const NARROW = { unit: 46, gap: 3, term: 22, least: [46, 64] };
/** A way is not lower than this, for it not to go up and down as one chooses. */
const STOREYS = 2;
const ORDER: Record<Kind, number> = { base: 0, general: 1, core: 2 };

export function lay(plan: Programme, major: Major, way?: Way): Laid {
	const own = itemsOf(plan, major);
	const last = Math.max(...own.map((i) => i.at));
	const cols = way ? way.terms : Array.from({ length: last - own[0].at + 1 }, (_, k) => own[0].at + k);
	const terms = cols.map((c) =>
		shownOf(plan, major, way)
			.filter((i) => (way ? way.put[i.id] : i.at) === c)
			.sort((a, b) => ORDER[a.kind] - ORDER[b.kind])
	);

	const units = (i: Item) => i.credits / plan.heavy.rest;
	const tall = (m: { unit: number; gap: number }, i: Item) => units(i) * m.unit + (units(i) - 1) * m.gap;
	const under = (i: Item) => i.kind === 'base';
	const most = (side: (i: Item) => boolean) => Math.max(...terms.map((t) => t.filter(side).reduce((n, i) => n + tall(WIDE, i) + WIDE.gap, 0)));
	const ground = Math.max(
		most((i) => !under(i)),
		way ? STOREYS * (WIDE.unit + WIDE.gap) : 0
	);

	const blocks: Block[] = [];
	const rows: number[] = [];
	const loads = terms.map((t) => (way ? t.reduce((n, i) => n + i.credits, 0) : 0));
	let down = 0;
	for (const [col, term] of terms.entries()) {
		rows.push(down);
		let [up, low, at, highs, lows] = [0, 0, down, 0, 0];
		for (const item of term) {
			const [h, ph] = [tall(WIDE, item), tall(NARROW, item)];
			const y = under(item) ? ground + WIDE.ground + low + WIDE.gap : ground - up - h - WIDE.gap;
			blocks.push({ item, spot: { col, up: under(item) ? lows : highs, h, ph, py: at, y } });
			if (under(item)) [low, lows] = [low + h + WIDE.gap, lows + 1];
			else [up, highs] = [up + h + WIDE.gap, highs + 1];
			at += ph + NARROW.gap;
		}
		down = Math.max(at, down + NARROW.least[loads[col] ? 1 : 0]) + NARROW.term;
	}
	return { cols, loads, blocks, ground, height: ground + WIDE.ground + most(under), rows, long: down - NARROW.term };
}
