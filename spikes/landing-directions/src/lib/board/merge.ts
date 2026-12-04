import type { ItemState } from './types.js';

/** A verdict the owner gave in conversation, sent along with a change: its fields and its time. */
export type SeedCarry = { t: string; fields: Omit<ItemState, 't'> };

/** True when a verdict given at `t` is the later word against a saved entry (which exists). */
const later = (t: string | undefined, saved: ItemState | undefined): boolean =>
	!!t && !!saved && (!saved.t || saved.t < t);

/**
 * The verdict shown for one study or element, from two sources: the seed (verdicts the owner gave
 * in conversation) and the saved state (what the owner pressed on the board).
 *
 * Saved fields win over the seed. The exception is a seed entry that carries a time `t` — the
 * moment the verdict was recorded for the board (see seed.ts) — set against a saved entry older
 * than that: then the conversation is
 * the later word of the two, and its fields win (the saved entry keeps what the seed does not
 * state, such as a like). A change on the board after that time wins again.
 * Both times are `Date.prototype.toISOString()` strings, so they compare as text.
 */
export function withSeed(seeded: ItemState | undefined, saved: ItemState | undefined): ItemState {
	return later(seeded?.t, saved) ? { ...saved, ...seeded } : { ...seeded, ...saved };
}

/** What a change sends along for an entry whose seed has a time (see `carried`). */
export function seedCarry(seeded: ItemState | undefined): SeedCarry | undefined {
	if (!seeded?.t) return undefined;
	const { t, ...fields } = seeded;
	return { t, fields };
}

/**
 * The saved entry a change is applied to.
 *
 * Saving stamps the whole entry with the time of the change. An entry the seed overrides (it is
 * older than the seed's verdict) would then be the later one as a whole, and its old fields — a
 * "landing" bucket pressed before the owner said otherwise — would come back just because a like
 * or a note was edited. So the seed's fields are saved along in that case, and only then.
 * This is decided where the change is applied, against the entry as it is saved at that moment
 * (the preview server does the same in serve/board-api.mjs): a tab that has not caught up must
 * not write the seed over a later choice made in another tab.
 */
export function carried(saved: ItemState | undefined, seed: SeedCarry | undefined): ItemState | undefined {
	// (an entry saved for the first time starts from the verdict too, so a page that does not know
	// the verdict reads it from the entry)
	return seed && (!saved || later(seed.t, saved)) ? { ...saved, ...seed.fields } : saved;
}
