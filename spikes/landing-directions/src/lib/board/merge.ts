import type { ItemState } from './types.js';

/**
 * When the bucket of a saved entry was chosen on the board: `bt`. Entries saved before `bt` existed
 * have only the time of their last change of any kind, which is the best that is known of them;
 * an entry with no bucket at all (only a like or a note) has no bucket time.
 */
const bucketTime = (saved: ItemState): string =>
	saved.bt ?? (saved.bucket === undefined ? '' : (saved.t ?? ''));

/**
 * A verdict's fields laid over a saved entry. Only its bucket goes over what is saved; a note, a
 * like or reasons of the verdict fill in where the owner saved none, and never replace what was
 * written or pressed on the board.
 */
function over(saved: ItemState | undefined, fields: Omit<ItemState, 't' | 'bt'>): ItemState {
	const out: ItemState = { ...fields, ...saved };
	if (fields.bucket !== undefined) out.bucket = fields.bucket;
	return out;
}

/** True when a verdict given at `t` is later than the bucket choice of a saved entry. */
const later = (t: string | undefined, saved: ItemState | undefined): boolean =>
	!!t && !!saved && t > bucketTime(saved);

/**
 * The verdict shown for one study or element, from two sources: the seed (verdicts the owner gave
 * in conversation) and the saved state (what the owner pressed on the board).
 *
 * The saved state holds only what was done on the board. A verdict from conversation is never
 * written into it; it is laid over the saved entry here, each time the entry is shown. So a verdict
 * whose time is corrected, or that is withdrawn, simply stops showing — nothing saved has to be
 * undone.
 *
 * The two are weighed on the bucket alone. A seed entry with a time `t` (the moment the owner gave
 * the verdict) wins over a saved entry whose bucket was chosen before `t` — whatever likes or
 * notes were added since, they are kept and the bucket is the verdict's. A bucket chosen (or
 * cleared) on the board after `t` wins, and so does any bucket chosen on the board over a seed
 * without a time. Times are `Date.prototype.toISOString()` strings, so they compare as text; a verdict
 * of which only the day is known ("2026-12-03") is weighed as of that day's first moment, and gives way
 * to what was chosen on the board that day.
 */
export function withSeed(seeded: ItemState | undefined, saved: ItemState | undefined): ItemState {
	if (seeded && later(seeded.t, saved)) {
		const { t, bt: _bt, ...fields } = seeded;
		return { ...over(saved, fields), t };
	}
	if (seeded && saved?.bt !== undefined) {
		// the owner chose on the board: the seed's bucket does not show through, even a cleared one
		const { bucket: _bucket, ...rest } = seeded;
		return { ...rest, ...saved };
	}
	return { ...seeded, ...saved };
}

/** Whether the bucket `withSeed` shows is the one given in conversation, not one chosen on the board. */
export const saidBucket = (seeded: ItemState | undefined, saved: ItemState | undefined): boolean =>
	seeded?.bucket !== undefined && (later(seeded.t, saved) || (saved?.bt === undefined && saved?.bucket === undefined));

/**
 * The saved entry a change is applied to. An entry saved before `bt` existed gets one now, before
 * the change moves `t`: its `t` so far is the best that is known of when its bucket was chosen (an
 * entry without even that: before any verdict). Otherwise a like or a note would make an old
 * bucket look newly chosen. (The preview server does the same in serve/board-api.mjs.)
 */
export function kept(saved: ItemState | undefined): ItemState | undefined {
	return saved && saved.bucket !== undefined && saved.bt === undefined
		? { ...saved, bt: saved.t ?? '' }
		: saved;
}
