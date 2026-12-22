// Unsaved text of the board's text fields, kept outside the components and keyed by what the
// text belongs to ("item:<id>", "request:<id>").
//
// A text field is only a view of its key's draft, and a draft is also a record in this browser's
// storage from its first keystroke until the server has confirmed it. That keeps these true:
//   - a field that leaves the screen (a filter change, the viewer moving to the next element)
//     cannot write over a field that shows the same thing later: there is one draft per key,
//     and its save is bound to the key it was typed for, not to whatever the field shows now;
//   - a save that fails, or a page that closes, keeps the text: it is sent again once the board has
//     been read again (without a server, when its field is left or the page hides), and taken up when
//     the page next opens;
//   - one text of a key leaves at a time, and the next only once it is known what became of it: by
//     its answer, or by a read of the board since. So a record names every text of its own that the
//     server may hold, and nothing goes out blind after a save that failed;
//   - a text is sent only over the server text it was typed over, or over the draft's own last text.
//     Where somebody else changed it, the draft stays in its field until a person types in it;
//   - the tabs of a browser share the records. A draft finished in one tab, or gone on with there, does
//     not come back from another; one whose record a tab only took the place of is kept by its own;
//   - a field that was only focused writes nothing.
import { SvelteMap } from 'svelte/reactivity';

/** What the browser keeps of a draft, by its key. */
type Kept = {
	/** Names the edit: its page, and which one of that page's it is. New with each keystroke. */
	id: string;
	/** Another page's edit that this page took up and went on with: that page is done with it. */
	over?: string;
	typed: string;
	/** The server's text it goes over. */
	saved: string;
	/** A text that has left, with no word since of whether it arrived: the server may hold it instead. */
	sent?: string;
};
type Draft = Kept & { failures: number };
/** The text a key has on the server, as last read, and what the board does for it. */
export type Target = {
	value: string;
	/** Save another text. True: it is there. False: it is not. Undefined: there was no answer, or no good one. */
	save: (text: string) => Promise<boolean | undefined>;
	/** Read the board again soon (draftsRead follows). */
	look: () => void;
	/** Keep a link from leaving the page until `done`. */
	hold: (done: Promise<void>) => void;
};

const SAVE_MS = 600;
/** After this many failed saves in a row the draft stays, but only typing sends it again. */
const MAX_FAILURES = 24;

const drafts = new SvelteMap<string, Draft>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
/** The saves under way, by key: whose text it is, whether what was typed since is to follow at once, and whether another tab has gone on with it or is done with it. */
const leaving = new Map<string, { id: string; follow: boolean; passed: boolean; done: Promise<void> }>();
/** Starts the name of every edit typed on this page. */
const page = `${Math.random().toString(36).slice(2)}-`;
let edits = 0;
/** Browser-storage name of the records. */
let keptAs = '';
/** Undefined when what the key names is gone. */
let target: (key: string) => Target | undefined = () => undefined;
/** The server's texts have been read: before that nothing is sent. */
let read = false;
/** The records as this page last left them: brought back by the browser (Back), it has heard of no change since. */
let left: Record<string, Kept> = {};

/** The records: those there are, or those in a text that a storage event gives. */
function readKept(raw?: string | null): Record<string, Kept> {
	try {
		const v: unknown = JSON.parse((raw === undefined ? localStorage.getItem(keptAs) : raw) ?? '{}');
		if (typeof v !== 'object' || v === null) return {};
		return Object.fromEntries(
			Object.entries(v).filter(([, k]) => [k?.id, k?.typed, k?.saved, k?.sent ?? '', k?.over ?? ''].every((x) => typeof x === 'string'))
		);
	} catch {
		// Storage unavailable, or not ours to read: nothing was kept.
		return {};
	}
}
/**
 * Writes an edit's record or removes it. A record of another edit is another tab's: only a keystroke takes its place.
 * Once that one is gone, this one is kept again.
 */
function writeKept(key: string, { id, over, typed, saved, sent }: Kept, how: 'type' | 'update' | 'remove') {
	const all = readKept();
	const there = all[key]?.id;
	if (how !== 'type' && there !== id && (how === 'remove' || there !== undefined)) return;
	if (how === 'remove') delete all[key];
	else all[key] = { id, over, typed, saved, sent };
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
/** A record's edit went on from this draft: a later one of the page that typed it, or one of a page that had taken it up. */
function follows(k: Kept | undefined, d: Draft) {
	if (!k) return false;
	const [[by, nth], [page, last]] = [k.id.split('-'), d.id.split('-')];
	return k.over === d.id || (by === page && Number(nth) > Number(last));
}

/** Text to show for a key while it has unsaved typing; undefined when the saved value should show. */
export const draftText = (key: string): string | undefined => drafts.get(key)?.typed;

/** Forget a key's draft (saved, or its target is gone, e.g. a removed request). */
export function dropDraft(key: string) {
	clearTimeout(timers.get(key));
	timers.delete(key);
	const d = drafts.get(key);
	drafts.delete(key);
	if (d) writeKept(key, d, 'remove');
}
/** Another tab has gone on with it, or is done with it: show what the board has, once its text is not under way here. */
function giveUp(key: string, d: Draft) {
	const now = leaving.get(key);
	if (now?.id === d.id) return void (now.passed = true);
	dropDraft(key);
	target(key)?.look();
}

/** Show what is kept, as a page does that has not read the board yet. */
function takeUp() {
	read = false;
	for (const [key, k] of Object.entries(readKept())) if (!drafts.has(key)) drafts.set(key, { ...k, failures: 0 });
}
/** Keep this page's drafts under `name`, and show the ones kept there. Before the server is read. */
export function keepDrafts(name: string, find: typeof target) {
	keptAs = name;
	target = find;
	takeUp();
}

/** The server's texts have been read, the first time or again: send what waited for it. */
export function draftsRead() {
	const first = !read;
	read = true;
	for (const [key, d] of [...drafts]) if (first || (d.sent !== undefined && d.failures < MAX_FAILURES)) flushDraft(key, true);
}

if (typeof window !== 'undefined') {
	// The page is going, or hidden (another tab or app).
	const flushAll = () => {
		for (const key of [...drafts.keys()]) flushDraft(key);
	};
	addEventListener('pagehide', () => {
		flushAll();
		left = readKept();
	});
	addEventListener('pageshow', (e) => {
		if (!e.persisted) return;
		// Brought back, it goes on as a new page does (the store reads the board again). A page opened since took up what
		// was left: where that is not there any more, it was finished or gone on with.
		const now = readKept();
		for (const [key, d] of [...drafts]) if (left[key]?.id === d.id && now[key]?.id !== d.id) dropDraft(key);
		takeUp();
	});
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'hidden') flushAll();
	});
	addEventListener('storage', (e) => {
		if (e.key !== keptAs) return;
		// (each change in turn: there may be a later one by now)
		const [was, is] = [readKept(e.oldValue), readKept(e.newValue)];
		for (const [key, d] of [...drafts])
			if (follows(is[key], d) || (!is[key] && was[key]?.id === d.id)) giveUp(key, d);
			else if (!is[key]) writeKept(key, d, 'update');
	});
}

/** Record a keystroke. */
export function typeDraft(key: string, text: string) {
	const d = drafts.get(key);
	// (before the first read the page knows no server text: a kept draft's own stands)
	const saved = (read ? undefined : d?.saved) ?? target(key)?.value ?? '';
	const over = d?.id.startsWith(page) ? d.over : d?.id;
	const next = { id: `${page}${++edits}`, over, typed: text, saved, sent: d?.sent, failures: 0 };
	drafts.set(key, next);
	writeKept(key, next, 'type');
	clearTimeout(timers.get(key));
	timers.set(
		key,
		setTimeout(() => flushDraft(key), SAVE_MS)
	);
}

/**
 * Save a key's draft now, if the server's text is one it may replace.
 * `fresh`: the board has just been read, so what it holds also tells what became of a text without an answer.
 */
export function flushDraft(key: string, fresh = false) {
	clearTimeout(timers.get(key));
	timers.delete(key);
	const d = drafts.get(key);
	if (!d) return;
	writeKept(key, d, 'update');
	if (!read) return;
	const before = leaving.get(key);
	if (before) {
		if (before.id === d.id) return;
		before.follow = true;
		target(key)?.hold(before.done);
		return;
	}
	if (follows(readKept()[key], d)) return giveUp(key, d);
	const t = target(key);
	if (t && d.sent !== undefined && !fresh) return t.look();
	// Gone, or already there, or what it was typed over. (After another text of its own that had no answer it is sent
	// once more: that one may be late.)
	if (!t || (t.value === d.typed && (d.sent ?? d.typed) === d.typed) || (d.sent === undefined && d.typed === d.saved)) return dropDraft(key);
	if (![d.typed, d.saved, d.sent].includes(t.value)) return;
	update(key, { ...d, saved: t.value, sent: d.typed });
	const now = { id: d.id, follow: false, passed: false, done: Promise.resolve() };
	leaving.set(key, now);
	now.done = send(key, d, t);
}
async function send(key: string, d: Draft, t: Target) {
	const ok = await t.save(d.typed).catch(() => undefined);
	const { follow, passed } = leaving.get(key)!;
	leaving.delete(key);
	const now = drafts.get(key);
	if (now?.id === d.id && ok) dropDraft(key);
	else if (now?.id === d.id && passed) giveUp(key, d);
	// (one taken up since may have another text under way)
	else if (now?.sent === d.typed) update(key, ok ? { ...now, saved: d.typed, sent: undefined } : { ...now, sent: ok === false ? undefined : d.typed, failures: now.failures + 1 });
	if (follow) flushDraft(key);
}
