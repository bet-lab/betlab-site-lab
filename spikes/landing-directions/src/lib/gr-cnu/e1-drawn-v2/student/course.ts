// What the portal shows a student of the course: the terms the first year's students take it in, the work outside the
// classes, and the board. It is what was done and said, told from the programme's own papers: the names of the students
// and the events are read at build time from a file kept out of git (../private/portal.json). Without it the portal has
// the university's calendar (calendar.ts) and the guides (guides.ts), and leaves the rest out.
import type { Link } from '../site.js';
import type { Span } from './calendar.js';
import { GUIDES } from './guides.js';

/** A piece of a post: a head, and under it paragraphs, what goes by e-mail and to where, then things in no order or steps
 * in one. */
export type Part = { head?: string; text?: string[]; mail?: { what: string; to: string }; list?: string[]; steps?: string[] };
export type Comment = { by: string; text: string };
/** The kinds of posts, in the order the board has them. */
export const KINDS = ['안내', '질문', '후기'] as const;
export type Post = {
	id: string;
	kind: (typeof KINDS)[number];
	date: string;
	title: string;
	/** whose account it is, and of what */
	by?: string[];
	of?: string;
	parts: Part[];
	leads?: Link[];
	comments: Comment[];
};

/** Something to take part in; `story`: the news of it. */
export type Activity = Span & { title: string; story?: string };

type Kept = {
	/** which year's students these are */
	cohort: string;
	/** the terms they take the course in, by the day each begins, and the last day of the last */
	terms: { year: string; term: string; from: string }[];
	until: string;
	/** what can be signed up for, and what is over, the latest first */
	open: (Activity & { id: string })[];
	done: Activity[];
	posts: Post[];
};
const found = import.meta.glob<Kept>('../private/portal.json', { eager: true, import: 'default' });
export const KEPT: Kept | null = Object.values(found)[0] ?? null;

/** Of posts of one day the guides come first. */
export const posts: Post[] = [...GUIDES, ...(KEPT?.posts ?? [])].sort((a, b) => b.date.localeCompare(a.date));
