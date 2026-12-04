import type { ItemState } from './types.js';

/**
 * The verdict shown for one study or element, from two sources: the seed (verdicts the owner gave
 * in conversation) and the saved state (what the owner pressed on the board).
 *
 * Saved fields win over the seed. The exception is a seed entry that carries a time `t` — the
 * moment the owner said it — set against a saved entry older than that: then the conversation is
 * the later word of the two, and its fields win (the saved entry keeps what the seed does not
 * state, such as a like). A change on the board after that time wins again.
 * Both times are `Date.prototype.toISOString()` strings, so they compare as text.
 */
export function withSeed(seeded: ItemState | undefined, saved: ItemState | undefined): ItemState {
	if (seeded?.t && saved && (!saved.t || saved.t < seeded.t)) return { ...saved, ...seeded };
	return { ...seeded, ...saved };
}
