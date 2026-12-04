import type { ItemState } from './types.js';

/** True when the seed's verdict is the later word: it has a time and the saved entry is older. */
function overrides(seeded: ItemState | undefined, saved: ItemState | undefined): boolean {
	return !!seeded?.t && !!saved && (!saved.t || saved.t < seeded.t);
}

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
	return overrides(seeded, saved) ? { ...saved, ...seeded } : { ...seeded, ...saved };
}

/**
 * The patch to save when the owner changes something on the board.
 *
 * Saving stamps the whole entry with the time of the change. An entry the seed currently overrides
 * (it is older than the seed's verdict) would then be the later one as a whole, and its old fields
 * — a "landing" bucket pressed before the owner said otherwise — would come back just because a
 * like or a note was edited. So the seed's fields are saved along with the change: the entry then
 * says what the board was showing, plus what the owner just set (which wins).
 */
export function carrySeed<P extends object>(seeded: ItemState | undefined, saved: ItemState | undefined, patch: P): P {
	if (!seeded || !overrides(seeded, saved)) return patch;
	const { t: _t, ...fields } = seeded;
	return { ...fields, ...patch };
}
