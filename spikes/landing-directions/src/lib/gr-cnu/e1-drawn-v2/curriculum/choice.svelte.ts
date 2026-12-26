// What a visitor has said of themselves: their major, the term they would come in, the courses they had before, and those they
// would rather take. Two pages ask it (the courses by their terms, and who may apply), and what was said on one holds on the
// other. It lives as long as the visit to the site: nothing of it is put into the address, the browser's storage, or anywhere
// else.
import { changesOf, needOf, shutOf, wayOf, type Change, type No, type Way, type Who, type Wish } from './planner.js';
import { PLAN, type Major } from '../programme.js';
import { MAP } from './copy.js';
import { STARTS } from './starts.js';

const coursesOf = (w: Way | No | undefined) => (typeof w === 'object' ? Object.keys(w.put).sort().join('|') : '');

type Answer = 'yes' | 'no';
type Choice = {
	major: Major;
	/** the term one would come in */
	start: number | undefined;
	/** the courses one had before, by their ids */
	had: string[];
	/** the courses put on the way by hand, and those taken off it, of each major by itself; and the whole way after the last of it, for whom it was made */
	hand: Record<Major, { yes: string[]; no: string[]; pick?: { who: string; of: string[] } }>;
	/** asked only of one who would apply: the credits so far, the grades, and the terms still to come */
	credits?: Answer;
	grade?: Answer;
	stay?: Answer;
};

export const choice = $state<Choice>({ major: 'eng', start: undefined, had: [], hand: { eng: { yes: [], no: [] }, des: { yes: [], no: [] } } });
const hand = $derived(choice.hand[choice.major]);

/** One who comes in in the first of the terms had none of them. */
const asks = $derived(choice.start !== undefined && choice.start > STARTS[0].value);
const who = $derived<Who | undefined>(
	choice.start === undefined ? undefined : { major: choice.major, start: choice.start, had: new Set(asks ? choice.had.filter((h) => h.startsWith(choice.major)) : []) }
);
const whoIs = $derived(who && [who.major, who.start, ...[...who.had].sort()].join('|'));
const wish = $derived<Wish>({ yes: hand.yes, no: hand.no, pick: hand.pick?.who === whoIs ? hand.pick?.of : undefined });
const found = $derived<Way | No | undefined>(PLAN && who ? wayOf(PLAN, who, wish) : undefined);
/** The way there would be had nothing been changed by hand. */
const first = $derived(PLAN && who && hand.yes.length ? wayOf(PLAN, who) : found);
const asked = $derived(PLAN && who ? needOf(PLAN, who) : undefined);
const changes = $derived(PLAN && who && typeof found === 'object' ? changesOf(PLAN, who, wish, found) : {});

/** Whether there is anything to ask of the terms before. */
export const asksBefore = () => asks;
export const hadBefore = () => who?.had ?? new Set<string>();
/** The way through it for the one who said so, or why there is none; nothing before the term is chosen. */
export const theWay = () => found;
/** What is asked of them, with a way or without. */
export const theNeed = () => asked;
/** Of which there is nothing left to take: one who had all of the first round, or all of the core, cannot come in. */
export const theShut = () => (asked ? shutOf(asked) : []);
/** What each course on the way may be changed for. */
export const theChanges = () => changes;
/** Whether what was changed by hand shows; it goes on after more is said of the courses one had. */
export const changed = () => typeof found === 'object' && first !== found && coursesOf(first) !== coursesOf(found);
/** Whose courses are on the way: one's own major's alone; the other's too, where one's own do not do; or the other's because one put them there. */
export const whose = (): 'own' | 'short' | 'picked' => {
	const others = typeof found === 'object' ? Object.keys(found.put).filter((id) => !id.startsWith(choice.major)) : [];
	return !others.length ? 'own' : others.some((id) => hand.yes.includes(id)) ? 'picked' : 'short';
};
/** The course that was taken off by hand last. */
export const lastOut = () => hand.no.at(-1);
/** What it comes to, in words. */
export const said = () =>
	found === undefined ? undefined : typeof found === 'string' ? MAP.no[theShut().length > 1 ? 'both' : found] : [...(asks && !who?.had.size ? MAP.none : []), ...MAP.yes(found.terms.length, Object.keys(found.put).length)];

export function toggle(id: string) {
	choice.had = choice.had.includes(id) ? choice.had.filter((h) => h !== id) : [...choice.had, id];
}
/** Take `out` off the way and put the other on it. */
export function change(out: string, to: Change) {
	const but = (of: string[]) => of.filter((i) => i !== out && i !== to.item.id);
	choice.hand[choice.major] = { pick: { who: whoIs!, of: to.pick }, yes: [...but(hand.yes), to.item.id], no: [...but(hand.no), out] };
}
/** As it was before anything was changed by hand. */
export function again() {
	choice.hand[choice.major] = { yes: [], no: [] };
}
