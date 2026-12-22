// Unsaved text of the board's text fields, kept outside the components and keyed by what the
// text belongs to ("item:<id>", "request:<id>").
//
// A text field is only a view of its key's draft, and a draft is also a record in this browser's
// storage from its first keystroke until the server has confirmed it. That keeps these true:
//   - a field that leaves the screen (a filter change, the viewer moving to the next element)
//     cannot write over a field that shows the same thing later: there is one draft per key,
//     and its save is bound to the key it was typed for, not to whatever the field shows now;
//   - a save that fails, or a page that closes, keeps the text: it is tried again with or without a
//     field on screen, and taken up when the page next opens;
//   - a text is sent only over the server text it was typed over, or over the draft's own last text.
//     Where somebody else changed it, the draft stays in its field until a person types in it;
//   - a field that was only focused writes nothing.
import { SvelteMap } from 'svelte/reactivity';

/** What the browser keeps of a draft, by its key. */
type Kept = {
	/** Names the edit: new with each keystroke, and unlike any other page's. */
	id: string;
	typed: string;
	/** The server's text it was typed over. */
	saved: string;
	/** The last text sent and not confirmed: the server may hold it. */
	sent?: string;
};
type Draft = Kept & {
	/** A save of this very edit is under way. */
	sending: boolean;
	failures: number;
};
/** The text a key has on the server, as last read, and how to save another (false: it failed). */
export type Target = { value: string; save: (text: string) => Promise<boolean> };

const SAVE_MS = 600;
const RETRY_MS = 5000;
/** After this many failed saves in a row the draft stays but only typing or leaving the field retries. */
const MAX_RETRIES = 24;

const drafts = new SvelteMap<string, Draft>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const page = Math.random().toString(36).slice(2);
let edits = 0;
/** Browser-storage name of the records. */
let keptAs = '';
/** Undefined when what the key names is gone. */
let target: (key: string) => Target | undefined = () => undefined;
/** The server's texts have been read: before that nothing is sent. */
let read = false;

function readKept(): Record<string, Kept> {
	try {
		const v: unknown = JSON.parse(localStorage.getItem(keptAs) ?? '{}');
		if (typeof v !== 'object' || v === null) return {};
		return Object.fromEntries(
			Object.entries(v).filter(([, k]) => [k?.id, k?.typed, k?.saved, k?.sent ?? ''].every((x) => typeof x === 'string'))
		);
	} catch {
		// Storage unavailable, or not ours to read: nothing was kept.
		return {};
	}
}
/** Writes an edit's record or removes it. Only a keystroke replaces another edit's: that may be another tab's. */
function writeKept(key: string, { id, typed, saved, sent }: Kept, how: 'type' | 'update' | 'remove') {
	const all = readKept();
	if (how !== 'type' && all[key]?.id !== id) return;
	if (how === 'remove') delete all[key];
	else all[key] = { id, typed, saved, sent };
	try {
		if (Object.keys(all).length) localStorage.setItem(keptAs, JSON.stringify(all));
		else localStorage.removeItem(keptAs);
	} catch {
		// Not fatal: the draft lives for this visit only.
	}
}
function update(key: string, d: Draft) {
	drafts.set(key, d);
	writeKept(key, d, 'update');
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

/** Forget a key's draft (saved, or its target is gone, e.g. a removed request). */
export function dropDraft(key: string) {
	clearTimeout(timers.get(key));
	timers.delete(key);
	const d = drafts.get(key);
	drafts.delete(key);
	if (d) writeKept(key, d, 'remove');
}

/** Keep this page's drafts under `name`, and show the ones kept there. Before the server is read. */
export function keepDrafts(name: string, find: typeof target) {
	keptAs = name;
	target = find;
	for (const [key, k] of Object.entries(readKept())) drafts.set(key, { ...k, sending: false, failures: 0 });
}

/** The server's texts have been read for the first time: send what may be sent. */
export function takeUpDrafts() {
	read = true;
	flushAll();
}

function flushAll() {
	for (const key of [...drafts.keys()]) void flushDraft(key);
}
// The page is going, or hidden (another tab or app).
if (typeof window !== 'undefined') {
	addEventListener('pagehide', flushAll);
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'hidden') flushAll();
	});
}

/** Record a keystroke. */
export function typeDraft(key: string, text: string) {
	const d = drafts.get(key);
	// (before the first read the page knows no server text: a kept draft's own stands)
	const saved = (read ? undefined : d?.saved) ?? target(key)?.value ?? '';
	const next = { id: `${page}-${++edits}`, typed: text, saved, sent: d?.sent, sending: false, failures: 0 };
	drafts.set(key, next);
	writeKept(key, next, 'type');
	schedule(key, SAVE_MS);
}

/** Save a key's draft now, if it is not on its way and the server's text is one it may replace. */
export async function flushDraft(key: string) {
	clearTimeout(timers.get(key));
	timers.delete(key);
	const d = drafts.get(key);
	if (!d || d.sending || !read) return;
	const t = target(key);
	// Gone, or already there (unless another text was sent since: that one may still arrive).
	if (!t || (t.value === d.typed && (d.sent ?? d.typed) === d.typed)) return dropDraft(key);
	if (t.value !== d.saved && t.value !== d.sent) return;
	update(key, { ...d, sent: d.typed, sending: true });
	const ok = await t.save(d.typed).catch(() => false);
	const now = drafts.get(key);
	if (now?.id !== d.id) {
		// Typed again meanwhile: the newer text has its own save, now over this one.
		if (now && ok) update(key, { ...now, saved: d.typed, sent: now.sent === d.typed ? undefined : now.sent });
		return;
	}
	if (ok) return dropDraft(key);
	update(key, { ...now, sending: false, failures: now.failures + 1 });
	if (now.failures + 1 < MAX_RETRIES) schedule(key, RETRY_MS);
}
