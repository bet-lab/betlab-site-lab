// Who decided what a board shows of a study or an element, and when, and how that is said: under a verdict
// (hub/By.svelte), in what the board copies out, and in board:read. What shows comes out of two sources
// (withSeed in merge.ts), and so does this: a verdict given in conversation is said to be, and what was chosen
// on the board has whoever pressed it, out of the board's history (`who` of the server's answer).
import { saidBucket, withSeed } from './merge.js';
import type { ItemPatch } from './ops.js';
import type { Hand, Hands, ItemState } from './types.js';
import { dayOf } from './when.js';

/** The parts of an entry a person decides on, in the order they stand on a page. */
const parts = ['bucket', 'like', 'note'] as const;

/** Those a change decides on: reasons belong to the like (serve/who.mjs reads the history by the same rule). */
export const partsOf = (patch: ItemPatch) => parts.filter((part) => part in patch || (part === 'like' && 'reasons' in patch));

/**
 * The hands on what `withSeed(seeded, saved)` shows: of the bucket, the like and the note, those that are there.
 * `who`: whoever last chose each saved part, where that is known. A saved part nobody can be named for is left
 * out, but for the bucket, whose entry says itself when it was chosen.
 */
export function handsOf(seeded: ItemState | undefined, saved: ItemState | undefined, who: Hands = {}): Hands {
	const shown = withSeed(seeded, saved);
	const talk: Hand = { said: true, ...(seeded?.t && { t: seeded.t }) };
	const hands: Hands = {
		bucket: !shown.bucket ? undefined : saidBucket(seeded, saved) ? talk : (who.bucket ?? { t: saved?.bt ?? saved?.t }),
		// (reasons ticked on the board under a like given in conversation: the later word on it is the board's)
		like: !shown.like ? undefined : saved?.like === undefined && saved?.reasons === undefined ? talk : who.like,
		note: !shown.note?.trim() ? undefined : saved?.note === undefined ? talk : who.note
	};
	return Object.fromEntries(Object.entries(hands).filter(([, hand]) => hand));
}

/** "하나 · 12월 9일"; "대화에서 · 12월 4일" for what was decided in conversation. Of that, what is known; '' for nothing. */
export const byline = (hand?: Hand): string =>
	hand ? [hand.name, hand.said && '대화에서', dayOf(hand.t)].filter(Boolean).join(' · ') : '';

/** The hands to be said, down the parts: one that would only say again what stands above it is left out. */
export function once(hands: Hands): Hands {
	let above = '';
	return Object.fromEntries(
		parts.flatMap((part) => {
			const hand = hands[part];
			const line = byline(hand);
			if (!hand || (line && line === above)) return [];
			above = line;
			return [[part, hand]];
		})
	);
}
