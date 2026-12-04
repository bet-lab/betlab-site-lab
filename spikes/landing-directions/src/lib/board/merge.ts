import type { ItemState } from './types.js';

/** A verdict the owner gave in conversation, sent along with a change: its fields and its time. */
export type SeedCarry = { t: string; fields: Omit<ItemState, 't' | 'bt'> };

/**
 * When the bucket of a saved entry was chosen on the board: `bt`. Entries saved before `bt` existed
 * have only the time of their last change of any kind, which is the best that is known of them;
 * an entry with no bucket at all (only a like or a note) has no bucket time.
 */
const bucketTime = (saved: ItemState): string =>
	saved.bt ?? (saved.bucket === undefined ? '' : (saved.t ?? ''));

/**
 * A verdict's fields laid over a saved entry: its bucket and the rest, but never over a note the
 * owner wrote on the board — the verdict's note only fills an empty one.
 */
function over(saved: ItemState | undefined, fields: Omit<ItemState, 't' | 'bt'>): ItemState {
	const out: ItemState = { ...saved, ...fields };
	if (saved?.note !== undefined) out.note = saved.note;
	return out;
}

/** True when a verdict given at `t` is later than the bucket choice of a saved entry. */
const later = (t: string | undefined, saved: ItemState | undefined): boolean =>
	!!t && !!saved && t > bucketTime(saved);

/**
 * The verdict shown for one study or element, from two sources: the seed (verdicts the owner gave
 * in conversation) and the saved state (what the owner pressed on the board).
 *
 * The two are weighed on the bucket alone. A seed entry with a time `t` (the moment the owner gave
 * the verdict) wins over a saved entry whose bucket was chosen before `t` — whatever likes or
 * notes were added since, they are kept and the bucket and note are the verdict's. A bucket chosen
 * (or cleared) on the board after `t` wins, and so does any bucket chosen on the board over a seed
 * without a time. Times are `Date.prototype.toISOString()` strings, so they compare as text.
 */
export function withSeed(seeded: ItemState | undefined, saved: ItemState | undefined): ItemState {
	if (seeded && later(seeded.t, saved)) {
		const { t, bt: _bt, ...fields } = seeded;
		return { ...over(saved, fields), t };
	}
	if (seeded && saved?.bt) {
		// the owner chose on the board: the seed's bucket does not show through, even a cleared one
		const { bucket: _bucket, ...rest } = seeded;
		return { ...rest, ...saved };
	}
	return { ...seeded, ...saved };
}

/** What a change sends along for an entry whose seed has a time (see `carried`). */
export function seedCarry(seeded: ItemState | undefined): SeedCarry | undefined {
	if (!seeded?.t) return undefined;
	const { t, bt: _bt, ...fields } = seeded;
	return { t, fields };
}

/**
 * The saved entry a change is applied to: with the verdict's fields when the verdict is later than
 * the entry's bucket choice, or when nothing is saved yet. The entry then says what the board was
 * showing, so a page that does not know the verdict reads it from the entry; its bucket time is
 * the verdict's. Decided where the change is applied, against the entry as it is saved at that
 * moment (the preview server does the same in serve/board-api.mjs): a tab that has not caught up
 * must not write the verdict over a later choice made in another tab.
 */
export function carried(saved: ItemState | undefined, seed: SeedCarry | undefined): ItemState | undefined {
	if (seed && (!saved || later(seed.t, saved))) return { ...over(saved, seed.fields), bt: seed.t };
	// An entry saved before `bt` existed: the time its bucket is known by is its `t` so far. Keep it
	// as `bt` now, before this change moves `t` — a like must not make an old bucket look newly chosen.
	if (saved && saved.bucket !== undefined && saved.bt === undefined && saved.t) return { ...saved, bt: saved.t };
	return saved;
}
