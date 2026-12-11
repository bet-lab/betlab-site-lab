// What the People candidates share about the list itself: the members in groups (however many groups
// and members there are), the way from one member to the one before and after, and where a member's
// picture is. Nothing here knows how many people the lab has: a group with one member and a list of
// forty go through the same code.
import { asset } from '$app/paths';
import { t } from '#lib/site/copy.js';
import { leader } from '#lib/site/facts.js';
import type { Person } from '#lib/site/people.js';
import type { Lang, Text } from '#lib/site/topics.js';
import { keepWhole } from './words.js';

/** The name of a group of members, in both languages. */
const groupNames: Record<string, Text> = {
	faculty: { en: 'Faculty', ko: '교수' },
	...t.groups
};

/** A group's name; a group the wording does not know yet goes by its own key. */
export const groupName = (group: string, lang: Lang) => groupNames[group]?.[lang] ?? group;

export type Group = { group: string; people: Person[] };

/** The members in their groups, the groups in the order their first member stands in the list. */
export const groupsOf = (list: Person[]): Group[] => {
	const by = new Map<string, Person[]>();
	for (const p of list) {
		const g = by.get(p.group);
		if (g) g.push(p);
		else by.set(p.group, [p]);
	}
	return [...by].map(([group, people]) => ({ group, people }));
};

/**
 * The members before and after one in the list (none at the ends, the list does not go round).
 * With one other member there is one way, never the same person twice.
 */
export const neighbours = (list: Person[], slug: string) => {
	const i = list.findIndex((p) => p.slug === slug);
	const ways: { side: 'before' | 'after'; who: Person }[] = [];
	if (i > 0) ways.push({ side: 'before', who: list[i - 1] });
	if (i >= 0 && i < list.length - 1) ways.push({ side: 'after', who: list[i + 1] });
	return ways;
};

/** `asset` is typed by the files of the checkout; a member's picture may not be in it yet. */
const file = asset as unknown as (path: string) => string;

/** The address of a member's picture, or none (the frame then shows its fill). */
export const photoOf = (p: Person) => (p.photo ? file(p.photo) : undefined);

const school = leader.affiliation.split(', ').at(-1) ?? '';
/** a paragraph of the lab's statement in pieces, with the university's name kept on one line */
export const statementParts = (text: string) => keepWhole(text, school ? [school] : []);
