// Who decided what a board shows of a study or an element, and when, and how that is said: under a verdict
// (hub/By.svelte), in what the board copies out, and in board:read. What shows comes out of two sources
// (withSeed in merge.ts), and so does this: a verdict given in conversation is said to be, and what was chosen
// on the board has whoever pressed it, out of the board's history (`who` of the server's answer).
import { saidBucket, withSeed } from './merge.js';
import type { ItemPatch } from './ops.js';
import type { Hand, Hands, ItemState } from './types.js';
import { dayOf } from './when.js';

/** The parts of an entry a person decides on, in the order they stand on a page. */
const parts = ['bucket', 'like', 'reasons', 'note'] as const;

/** Those a change decides on (serve/who.mjs reads the history by the same rule). */
export const partsOf = (patch: ItemPatch) => parts.filter((part) => part in patch);

/**
 * The hands on what `withSeed(seeded, saved)` shows: of the bucket, the like, its reasons and the note, those that
 * are there. `who`: whoever last chose each saved part, where that is known. A part nobody can be named for has a
 * hand that says so by holding nothing, but for the bucket, whose entry knows itself when it was chosen.
 */
export function handsOf(seeded: ItemState | undefined, saved: ItemState | undefined, who: Hands = {}): Hands {
	const shown = withSeed(seeded, saved);
	const talk: Hand = { said: true, ...(seeded?.t && { t: seeded.t }) };
	/** Whoever saved it, or else the conversation it comes from. */
	const of = (part: 'like' | 'reasons' | 'note') => (saved?.[part] === undefined ? talk : (who[part] ?? {}));
	return {
		...(shown.bucket && { bucket: saidBucket(seeded, saved) ? talk : (who.bucket ?? { t: saved?.bt ?? saved?.t }) }),
		...(shown.like && { like: of('like') }),
		...(shown.like && shown.reasons?.length && { reasons: of('reasons') }),
		...(shown.note?.trim() && { note: of('note') })
	};
}

/** Whoever it was, without the day: '' where that is not known. */
const person = (hand?: Hand): string => [hand?.name, hand?.said && '대화에서'].filter(Boolean).join(' · ');

/** "하나 · 12월 9일"; "대화에서 · 12월 4일" for what was decided in conversation. Of that, what is known; '' for nothing. */
export const byline = (hand?: Hand): string => [person(hand) || (hand?.unknown && '누가 했는지 모름'), dayOf(hand?.t)].filter(Boolean).join(' · ');

/**
 * The hands to be said, down the parts, so that nobody is taken for the hand on what they did not decide. The first
 * part's is always there (it may say nothing), for a page puts it over the whole; `over` is one already there, as that
 * of a study's bucket over an element that follows it. A part without one is by the same hand as all that is said above
 * it: so a hand is left out where every line above says the same, and one nobody can be named for says so where
 * somebody is named above it. (Where nobody is, it has its day alone, or nothing: there is nobody to take it for, and
 * a day with no name is said to be that of one thing alone.) The reasons are held to the rating they stand under
 * alone, and to the person, not the day.
 */
export function once(hands: Hands, over?: Hand): Hands {
	const above: Hand[] = over ? [over] : [];
	const said: Hands = {};
	for (const part of parts) {
		const hand = hands[part];
		if (!hand) continue;
		if (part === 'reasons' ? person(hand) === person(hands.like) : above.length && above.every((x) => byline(x) === byline(hand))) continue;
		said[part] = person(hand) || !above.some(person) ? hand : { ...hand, unknown: true };
		above.push(said[part]);
	}
	return said;
}
