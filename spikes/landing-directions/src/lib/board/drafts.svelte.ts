// Unsaved text of the board's text fields, kept outside the components and keyed by what the
// text belongs to ("item:<id>", "request:<id>", "taste:<id>").
//
// A text field is only a view of its key's draft. That is what keeps three things true:
//   - a field that leaves the screen (a filter change, the viewer moving to the next element)
//     cannot write over a field that shows the same thing later: there is one draft per key,
//     and its save is bound to the key it was typed for, not to whatever the field shows now;
//   - a save that fails keeps the text and is tried again, with or without a field on screen;
//   - a field that was only focused writes nothing.
//
// Leaving the page (or hiding it: another tab or app) sends what is unsent at once. What the server
// has not confirmed by then, or refused, is kept in this browser until it does, and taken up again
// when the page next opens (`keepDrafts`).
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
	/** The texts sent and not confirmed yet: the server may hold any of them. */
	sent: string[];
};
/** What the browser keeps of a draft, by its key. */
type Kept = Pick<Draft, 'typed' | 'saved' | 'sent'>;

const SAVE_MS = 600;
const RETRY_MS = 5000;
/** After this many failed saves in a row the draft stays but only typing or leaving the field retries. */
const MAX_RETRIES = 24;

const drafts = new SvelteMap<string, Draft>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const savers = new Map<string, Saver>();
/** Browser-storage name this page's unconfirmed drafts are kept under; none before `keepDrafts`. */
let keptAs = '';
/** The keys kept there from this page. */
const kept = new Set<string>();

function readKept(): Record<string, Kept> {
	try {
		const v: unknown = JSON.parse(localStorage.getItem(keptAs) ?? '{}');
		if (typeof v !== 'object' || v === null) return {};
		return Object.fromEntries(
			Object.entries(v).filter(([, k]) => typeof k?.typed === 'string' && typeof k?.saved === 'string' && Array.isArray(k?.sent))
		);
	} catch {
		// Storage unavailable, or not ours to read: nothing was kept.
		return {};
	}
}
/** Keeps drafts, or lets go of one (undefined). Another window's stay: each change starts from what is stored. */
function writeKept(changes: Record<string, Kept | undefined>) {
	if (!keptAs || !Object.keys(changes).length) return;
	const all = readKept();
	for (const [key, k] of Object.entries(changes)) {
		if (k) {
			kept.add(key);
			all[key] = { typed: k.typed, saved: k.saved, sent: k.sent };
		} else {
			kept.delete(key);
			delete all[key];
		}
	}
	try {
		if (Object.keys(all).length) localStorage.setItem(keptAs, JSON.stringify(all));
		else localStorage.removeItem(keptAs);
	} catch {
		// Not fatal: the draft lives for this visit only.
	}
}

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
	if (kept.has(key)) writeKept({ [key]: undefined });
}

/**
 * Take up the drafts kept under `name`, now that the saved state has been read, and keep this page's
 * there. `target` gives what a key's text is in that state and how to save it, or nothing when it is
 * gone. A draft whose saved text is still the one it was typed over (or one it had sent) is saved now;
 * where that changed meanwhile it only shows in its field, and is saved once a person edits it.
 */
export function keepDrafts(name: string, target: (key: string) => { value: string; save: Saver } | undefined) {
	keptAs = name;
	for (const [key, k] of Object.entries(readKept())) {
		kept.add(key);
		// Typed again before the state was read: that text is the newer one.
		if (drafts.has(key)) continue;
		const t = target(key);
		if (!t || t.value === k.typed) {
			dropDraft(key);
			continue;
		}
		const ours = t.value === k.saved || k.sent.includes(t.value);
		savers.set(key, t.save);
		drafts.set(key, { ...k, dirty: ours, unconfirmed: ours, failures: 0 });
		if (ours) void flushDraft(key);
	}
}

/** The page is going or hidden: send what is unsent, and keep what is not confirmed. */
function leave() {
	for (const key of [...drafts.keys()]) void flushDraft(key);
	writeKept(Object.fromEntries([...drafts].filter(([, d]) => d.unconfirmed)));
}
if (typeof window !== 'undefined') {
	addEventListener('pagehide', leave);
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'hidden') leave();
	});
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
		failures: 0,
		sent: d?.sent ?? []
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
	drafts.set(key, { ...d, dirty: false, unconfirmed: true, sent: [...d.sent.filter((t) => t !== text), text] });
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
	const failed = { ...now, dirty: true, failures };
	drafts.set(key, failed);
	writeKept({ [key]: failed });
	if (failures < MAX_RETRIES) schedule(key, RETRY_MS);
}
