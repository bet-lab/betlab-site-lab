// gr-cnu's references (part of the hub's one list, index.ts): the sites picked from Refero's styles
// (gr-cnu-refero.ts) and the sites captured live (gr-cnu-captured.ts), put together one part of the
// site at a time. Each has a number the owner answers with — H for the first scene, C for the
// programme pages, N for notices and news, F for the activity feed — and the family candidates
// (src/lib/gr-cnu/families.ts) name their references by slug.
import { sets } from '../sets.js';
import type { SiteRef } from '../types.js';
import * as captured from './gr-cnu-captured.js';
import * as refero from './gr-cnu-refero.js';

// A reference keeps its number for good: an answer given by number must still point at the same site
// after the list grows or is put in another order. A new reference takes the next free number of its
// letter here; a number is never given to another site, also not after its site is taken out.
// prettier-ignore
const codes: Record<string, string> = {
	'montfort': 'H1', 'societies': 'H2', 'enode': 'H3', 'alethia': 'H4', 'breakthroughenergy-top': 'H5', 'samoo-top': 'H6', 'oxman-top': 'H7', 'iitarch-top': 'H8', 'samsungcnt-top': 'H9', 'co2-is': 'H10', 'zaro': 'H11', 'baseten': 'H12', 'igloo-top': 'H13', 'follow-art': 'H14', 'snohetta-top': 'H15', 'seoulbiennale-top': 'H16', 'titan': 'H17',
	'ssafy-course': 'C1', 'hyperisland-course': 'C2', '42wolfsburg-course': 'C3', 'boostcamp-course': 'C4', 'mju-course': 'C5', 'aalto-course': 'C6', 'lewagon-course': 'C7', 'jungle-course': 'C8', 'brilliant': 'C9', 'ilovecreatives': 'C10',
	'henninglarsen-news': 'N1', 'eth-news': 'N2', 'kfas-news': 'N3', 'wellcome-news': 'N4', 'eth-article': 'N5', 'henninglarsen-article': 'N6', 'mmca-news': 'N7', 'vmspace-news': 'N8', 'dezeen': 'N9', 'monocle': 'N10', 'v-a-c': 'N11',
	'ecalfeed-feed': 'F1', 'raumlabor-feed': 'F2', 'sopt-feed': 'F3', 'mitml-feed': 'F4', 'assemble-feed': 'F5', 'depromeet-feed': 'F6', 'wwu-feed': 'F7', 'index-space': 'F8'
};

{
	const seen = new Set<string>();
	for (const code of Object.values(codes)) {
		if (seen.has(code)) throw new Error(`gr-cnu references: the number ${code} is given to two sites`);
		seen.add(code);
	}
}

/** A part's items in the order of its set's headings (as the page lists them), each with its number. */
function numbered(letter: string, list: SiteRef[]): SiteRef[] {
	const headings = sets.find((s) => s.id === list[0]?.tags.set)?.sections?.map((s) => s.id) ?? [];
	return list
		.map((item, at) => ({ item, at, heading: Math.max(0, headings.indexOf(item.tags.section ?? '')) }))
		.sort((a, b) => a.heading - b.heading || a.at - b.at)
		.map(({ item }) => {
			const code = codes[item.slug];
			if (!code?.startsWith(letter)) throw new Error(`gr-cnu references: ${item.slug} has no ${letter} number (items/gr-cnu.ts)`);
			return { ...item, code };
		});
}

// The first scene is judged on how it moves, so the sites with a recording (Refero's) come first
// there; the other parts are judged on a whole page read top to bottom, so the captured pages do.
export const items: SiteRef[] = [
	...numbered('H', [...refero.hero, ...captured.hero]),
	...numbered('C', [...captured.course, ...refero.course]),
	...numbered('N', [...captured.news, ...refero.news]),
	...numbered('F', [...captured.feed, ...refero.feed])
];
