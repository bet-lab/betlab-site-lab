// The lab's members as equals: one list in which the group leader is a member like the others, each
// with an address of their own (`people/<slug>/`) for a profile. Everything here comes from facts.ts
// and works.ts; nothing is added. A member's publications are those in the lab's record whose author
// list carries the member's byline (surname and initial, the record's own form) as one whole name.
import { leader, members } from './facts.js';
import { recent, topics, topicsOf, type TopicId } from './topics.js';
import type { Work } from './works.js';

export type PersonGroup = 'faculty' | 'graduate' | 'undergraduate';
export type Person = {
	slug: string;
	name: string;
	/** surname and initial, as names stand in the record's author lists */
	byline: string;
	group: PersonGroup;
	role: string;
	interest?: string;
	email?: string;
	/**
	 * A picture of the member: a path under static/ (e.g. 'sites/betlab/people/habin-jo.webp'). None
	 * yet: until there is one, a page shows the picture's frame with an even fill in its place.
	 */
	photo?: string;
};

const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-');
const bylineOf = (name: string) => {
	const parts = name.split(' ');
	const surname = parts.at(-1) ?? name;
	return `${surname} ${parts[0][0]}`;
};

export const people: Person[] = [
	{
		slug: slugOf(leader.name),
		name: leader.name,
		byline: bylineOf(leader.name),
		group: 'faculty',
		role: leader.title,
		email: leader.email
	},
	...members.flatMap(({ group, people: ps }) =>
		ps.map((m) => ({ slug: slugOf(m.name), name: m.name, byline: bylineOf(m.name), group, role: m.role, interest: m.interest }))
	)
];

export const personBySlug = (slug: string) => people.find((p) => p.slug === slug);

/** the member's publications in the lab's record, newest first */
export const worksBy = (p: Person): Work[] => recent.filter((w) => w.authors.split(', ').includes(p.byline));

/** the research areas of the member's publications, in the order of the areas */
export const areasOf = (p: Person): TopicId[] => {
	const seen = new Set(worksBy(p).flatMap(topicsOf));
	return topics.filter((t) => seen.has(t.id)).map((t) => t.id);
};

/**
 * The other members a member has written with, in the order of the list. A member is known by the
 * slug, not by the object handed in (a copy from a page's data is the same member), and one whose
 * byline is the member's own cannot be told apart in the record, so is never counted as a co-author.
 */
export const coauthorsOf = (p: Person): Person[] => {
	const mine = worksBy(p);
	return people.filter((q) => q.slug !== p.slug && q.byline !== p.byline && mine.some((w) => w.authors.split(', ').includes(q.byline)));
};
