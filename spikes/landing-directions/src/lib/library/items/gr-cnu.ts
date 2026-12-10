// gr-cnu's references (part of the hub's one list, index.ts): the sites picked from Refero's styles
// (gr-cnu-refero.ts) and the sites captured live (gr-cnu-captured.ts), put together one part of the
// site at a time and numbered in the order the 참고 page lists them — H for the first scene, C for the
// programme pages, N for notices and news, F for the activity feed. The owner answers with these
// numbers, and the family candidates (src/lib/gr-cnu/families.ts) name their references by slug.
import { sets } from '../sets.js';
import type { SiteRef } from '../types.js';
import * as captured from './gr-cnu-captured.js';
import * as refero from './gr-cnu-refero.js';

/** A part's items in the order of its set's headings (as the page lists them), numbered from 1. */
function numbered(letter: string, list: SiteRef[]): SiteRef[] {
	const headings = sets.find((s) => s.id === list[0]?.tags.set)?.sections?.map((s) => s.id) ?? [];
	return list
		.map((item, at) => ({ item, at, heading: Math.max(0, headings.indexOf(item.tags.section ?? '')) }))
		.sort((a, b) => a.heading - b.heading || a.at - b.at)
		.map(({ item }, i) => ({ ...item, code: `${letter}${i + 1}` }));
}

// The first scene is judged on how it moves, so the sites with a recording (Refero's) come first
// there; the other parts are judged on a whole page read top to bottom, so the captured pages do.
export const items: SiteRef[] = [
	...numbered('H', [...refero.hero, ...captured.hero]),
	...numbered('C', [...captured.course, ...refero.course]),
	...numbered('N', [...captured.news, ...refero.news]),
	...numbered('F', [...captured.feed, ...refero.feed])
];
