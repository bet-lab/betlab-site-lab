// What a visitor has said of themselves: their major, the term they would come in, and the courses they had before. Two pages
// ask it (the courses by their terms, and who may apply), and what was said on one holds on the other. It lives as long as the
// visit to the site: nothing of it is put into the address, the browser's storage, or anywhere else.
import { itemsOf, wayOf, type No, type Way } from './planner.js';
import { PLAN, type Major } from '../programme.js';
import { MAP } from './copy.js';

type Answer = 'yes' | 'no';
type Choice = {
	major: Major;
	/** the term one would come in */
	start: number | undefined;
	/** the courses one had before, by their ids */
	had: string[];
	/** asked only of one who would apply: the credits so far, the grades, and the terms still to come */
	credits?: Answer;
	grade?: Answer;
	stay?: Answer;
};

export const choice = $state<Choice>({ major: 'eng', start: undefined, had: [] });

/** What was had before the term one comes in: a later choice of term does not lose it, and does not count it either. */
const before = $derived(
	new Set(PLAN && choice.start !== undefined ? itemsOf(PLAN, choice.major).filter((i) => i.at < choice.start! && choice.had.includes(i.id)).map((i) => i.id) : [])
);
const found = $derived<Way | No | undefined>(PLAN && choice.start !== undefined ? wayOf(PLAN, choice.major, choice.start, before) : undefined);

export const hadBefore = () => before;
/** The way through it for the one who said so, or why there is none; nothing before the term is chosen. */
export const theWay = () => found;
/** What it comes to, in words. */
export const said = () => (found === undefined ? undefined : typeof found === 'string' ? MAP.no[found] : MAP.yes(found.terms.length, Object.keys(found.put).length));

export function toggle(id: string) {
	choice.had = choice.had.includes(id) ? choice.had.filter((h) => h !== id) : [...choice.had, id];
}
