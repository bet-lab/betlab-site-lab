// Unsaved text of the board's text fields, kept outside the components and keyed by what the
// text belongs to ("item:<id>", "request:<id>", "taste:<id>").
//
// A text field is only a view of its key's draft. That is what keeps three things true:
//   - a field that leaves the screen (a filter change, the viewer moving to the next element)
//     cannot write over a field that shows the same thing later: there is one draft per key,
//     and its save is bound to the key it was typed for, not to whatever the field shows now;
//   - a save that fails keeps the text and is tried again, with or without a field on screen;
//   - a field that was only focused writes nothing.
import { SvelteMap } from 'svelte/reactivity';

/**
 * Resolves to false when the save failed (the draft is kept and tried again) and to 'gone' when
 * the target no longer exists (the draft is dropped); anything else counts as saved.
 */
export type Saver = (text: string) => Promise<boolean | 'gone'> | boolean | 'gone' | void;

type Draft = {
	typed: string;
	/** Saved text as the field knew it at the last keystroke. */
	saved: string;
	/** Typed since the last save was sent, or the last save failed. */
	dirty: boolean;
	/** A save of this text is in flight or has failed. */
	unconfirmed: boolean;
	failures: number;
};

const SAVE_MS = 600;
const RETRY_MS = 5000;
/** After this many failed saves in a row the draft stays but only typing or leaving the field retries. */
const MAX_RETRIES = 24;

const drafts = new SvelteMap<string, Draft>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const savers = new Map<string, Saver>();

/** Text to show for a key while it has unsaved typing; undefined when the saved value should show. */
export const draftText = (key: string): string | undefined => drafts.get(key)?.typed;

function schedule(key: string, ms: number) {
	clearTimeout(timers.get(key));
	timers.set(
		key,
		setTimeout(() => void flushDraft(key), ms)
	);
}

/** Forget a key's draft (its target is gone, e.g. a removed request). */
export function dropDraft(key: string) {
	clearTimeout(timers.get(key));
	timers.delete(key);
	drafts.delete(key);
	savers.delete(key);
}

/**
 * Record a keystroke. `save` must be bound to the target of `key` (not read from component props
 * when it runs), because it may run after the field that produced it shows something else.
 */
export function typeDraft(key: string, text: string, saved: string, save: Saver) {
	const d = drafts.get(key);
	savers.set(key, save);
	drafts.set(key, {
		typed: text,
		saved,
		dirty: true,
		unconfirmed: d?.unconfirmed ?? false,
		failures: 0
	});
	schedule(key, SAVE_MS);
}

/** Save a key's draft now if it has unsent typing. */
export async function flushDraft(key: string) {
	clearTimeout(timers.get(key));
	timers.delete(key);
	const d = drafts.get(key);
	if (!d || !d.dirty) return;
	const text = d.typed;
	if (text === d.saved && !d.unconfirmed) {
		// Typed back to what is already saved.
		dropDraft(key);
		return;
	}
	drafts.set(key, { ...d, dirty: false, unconfirmed: true });
	let ok = false;
	try {
		const result = await savers.get(key)?.(text);
		if (result === 'gone') {
			dropDraft(key);
			return;
		}
		ok = result !== false;
	} catch {
		ok = false;
	}
	const now = drafts.get(key);
	// Typed again (or dropped) while this save was in flight: the newer text has its own save.
	if (!now || now.typed !== text || now.dirty) return;
	if (ok) {
		dropDraft(key);
		return;
	}
	const failures = now.failures + 1;
	drafts.set(key, { ...now, dirty: true, failures });
	if (failures < MAX_RETRIES) schedule(key, RETRY_MS);
}
