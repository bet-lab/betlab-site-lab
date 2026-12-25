// What the programme asks of a student and what it gives, by its own plan: the credits and points to be reached, the courses
// and the work outside them, the calls and the grants. The public repo does not hold any of it: it is read at build time from
// a file kept out of git (./private/programme.json). All of that file goes into the pages' script, so it holds what they show
// and no more. Without it a page says how things go, and leaves out how much and what they are called.

/** The two majors: building engineering, and architecture with urban design. */
export type Major = 'eng' | 'des';
/** The rounds of the courses. The last — the internship and the capstones — counts towards the general ones. */
export type Round = 'base' | 'general' | 'core' | 'last';
/** The three kinds of work outside the classes. */
export type Side = 'talk' | 'build' | 'show';

export type Course = {
	/** The year and the term of it: '2-1'. */
	term: string;
	/** A stroke in it is where a long one may be broken. */
	name: string;
	/** What it teaches, as the phrases it may be broken between (./Phrases.svelte). */
	about: string[];
	/** Where it counts for more than the others. */
	credits?: number;
};
export type Activity = { name: string; points: number; about: string[] };
export type Award = { name: string; amount: string };

export type Programme = {
	credits: { all: number; base: number; deep: number; general: number; core: number };
	points: { all: number; kind: number; other: number };
	/** How many terms it takes one who comes in the third year, and in the second. */
	length: { third: string; second: string };
	/** How often a year a student meets their teacher; the week their courses are looked over. */
	talks: string;
	check: string;
	who: { year: string; credits: number; gpa: string; of: string };
	/** The mark a course has to reach for the grants, and the one the courses may not fall under between them. */
	grade: { letter: string; points: string };
	/** ... and which warning it is that stops them. */
	stop: { gpa: string; warned: string };
	/** The core course of both majors, and the others open to both. */
	shared: string;
	open: string[];
	heavy: { name: string; credits: number; rest: number };
	courses: Record<Major, Record<Round, Course[]>>;
	/** What is left to take for one who had core courses before; and one who had all of them. */
	allBefore: string;
	before: { had: string; core: number; general: number }[];
	activities: Record<Side, Activity[]>;
	/** One way to the points. */
	example: Record<Side, { of: string[]; points: number }>;
	/** What the next calls take, and when there are no more. */
	calls: { next: string[]; end: string[] };
	grants: { most: string; back: number; steps: { amount: string; credits: number }[] };
	awards: Award[];
	licences: string[];
};

const found = import.meta.glob<Programme>('./private/programme.json', { eager: true, import: 'default' });
/** The plan's own figures and names, or null where this checkout does not have them. */
export const PLAN: Programme | null = Object.values(found)[0] ?? null;

export const ROUNDS: readonly Round[] = ['base', 'general', 'core', 'last'];
/** '2-1' as it is read. */
export const termOf = (term: string) => `${term[0]}학년 ${term[2]}학기`;
/** A name without the strokes that say where it may be broken. */
export const plain = (name: string) => name.replaceAll('|', '');
