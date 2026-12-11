// A member's publications in the order a profile lists them: the kinds in their order (journal
// articles, conference papers, other), and in each the years, newest first. A kind with no paper is
// left out.
import type { Work } from '#lib/site/works.js';

export const kinds = ['journal', 'conference', 'other'] as const;
export type Kind = (typeof kinds)[number];
export type Year = { year: number; items: Work[] };

const byYear = (list: Work[]) => {
	const by: Year[] = [];
	for (const w of list) {
		const last = by.at(-1);
		if (last && last.year === w.year) last.items.push(w);
		else by.push({ year: w.year, items: [w] });
	}
	return by;
};

export const byKind = (works: Work[]): { id: Kind; years: Year[] }[] =>
	kinds.map((id) => ({ id, years: byYear(works.filter((w) => w.type === id)) })).filter((k) => k.years.length > 0);

/** a paper's key in a list (the record has no id; a title in one venue is one paper) */
export const keyOf = (w: Work) => w.title + w.venue;
