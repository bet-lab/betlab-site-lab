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
//   - a text is sent only over the server text it was typed over, or over one of the draft's own (the
//     server holds it to that: `was`). Where somebody else changed it, the draft stays in its field,
//     beside the other text, until a person says which of the two it is to be, or both; or until the
//     other text is taken back;
//   - the pages of a browser share the records, those open in tabs and those Back can bring back. A draft
//     finished on one page, or gone on with there, does not come back from another; one whose record a
//     page only took the place of is kept by its own;
//   - a field that was only focused writes nothing.
// Not kept: a key has one record in a browser, of the text typed last. While the server is away, two pages typing in
// one note each show their own, and the one typed first is lost if its page closes before the server is back.
import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';

/** What the browser keeps of a draft, by its key. */
type Kept = {
	/** Names the edit: its page, and which one of that page's it is. New with each keystroke. */
	id: string;
	/** The edits it went on from, as other pages had left them. */
	over: string[];
	typed: string;
	/** The server's text it goes over. */
	saved: string;
	/** Its texts that have left, with no word since of whether they arrived: the server may hold one of them instead. */
	sent: string[];
};
type Draft = Kept & { failures: number };
/** The records, and which edit of a key each page finished last (by both): one that was away may still have it, or one before. */
type Stored = { kept: Record<string, Kept>; done: Record<string, number> };
/** The text a key has on the server, as last read, and what the board does for it. */
export type Target = {
	value: string;
	/**
	 * Save another text, if `fits` still holds: asked right as it leaves, for it may stand in line first.
	 * True: it is there. False: it is not. Undefined: there was no answer, or no good one.
	 */
	save: (text: string, fits: () => boolean) => Promise<boolean | undefined>;
	/** Read the board again soon (draftsRead follows). */
	look: () => void;
	/** Keep a link from leaving the page until `done`. */
	hold: (done: Promise<void>) => void;
};

const SAVE_MS = 600;
/** After this many failed saves in a row a draft goes again once a minute, no longer with every read of the board. */
const OFTEN = 24;
const SELDOM_MS = 60_000;
/** How many of the finished are remembered. */
const DONE = 400;

const drafts = new SvelteMap<string, Draft>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
/** When a key's draft was sent last. */
const sentAt = new Map<string, number>();
/** The saves under way, by key: whose text it is, and whether what was typed since is to follow at once. */
const leaving = new Map<string, { id: string; follow: boolean; done: Promise<void> }>();
/** Starts the name of every edit typed on this page. */
const page = `${Math.random().toString(36).slice(2)}-`;
let edits = 0;
/** Browser-storage name of what is kept. */
let keptAs = '';
/** Undefined when what the key names is gone. */
let target: (key: string) => Target | undefined = () => undefined;
/** The server's texts have been read: before that nothing is sent. */
let read = $state(false);

const texts = (list: unknown) => Array.isArray(list) && list.every((x) => typeof x === 'string');
function stored(): Stored {
	try {
		const { kept, done } = JSON.parse(localStorage.getItem(keptAs) ?? '{"kept":{},"done":{}}');
		return {
			kept: Object.fromEntries(Object.entries<Kept>(kept).filter(([, k]) => texts([k?.id, k?.typed, k?.saved]) && texts(k.over) && texts(k.sent))),
			done: Object.fromEntries(Object.entries<number>(done).filter(([, n]) => typeof n === 'number'))
		};
	} catch {
		// Storage unavailable, or not ours to read: nothing was kept.
		return { kept: {}, done: {} };
	}
}
function store({ kept, done }: Stored) {
	try {
		localStorage.setItem(keptAs, JSON.stringify({ kept, done: Object.fromEntries(Object.entries(done).slice(-DONE)) }));
	} catch {
		// Not fatal: the draft lives for this visit only.
	}
}
/** An edit's page, with the key (as in `done`), and which one of that page's it is. */
const parts = (key: string, id: string): [by: string, nth: number] => [`${key} ${id.split('-')[0]}`, Number(id.split('-')[1])];
/** Another page has gone on with an edit, or is done with it: with that very one, or with a later one of its page. */
function passed(key: string, { id }: Kept, { kept, done } = stored()) {
	const [by, nth] = parts(key, id);
	const k = kept[key];
	// (another edit of this page's is its own, gone on with here)
	const on = !k || k.id === id ? [] : k.id.startsWith(page) ? k.over : [...k.over, k.id];
	return done[by] >= nth || on.map((x) => parts(key, x)).some(([b, n]) => b === by && n >= nth);
}
/** Writes an edit's record in the place of any there is: only a keystroke does that to another page's. */
function keep(key: string, { id, over, typed, saved, sent }: Kept, now = stored()) {
	now.kept[key] = { id, over, typed, saved, sent };
	store(now);
}
/** Once another page's that had taken its place is gone, it is kept again. */
function keepAgain(key: string, d: Kept, now = stored()) {
	if (!now.kept[key] && !passed(key, d, now)) keep(key, d, now);
}
function update(key: string, d: Draft) {
	drafts.set(key, d);
	const now = stored();
	if (now.kept[key]?.id === d.id) keep(key, d, now);
	else keepAgain(key, d, now);
}
/** The server has a text that the draft may go over: the one it was typed over, one of its own, or the text itself. */
const fits = (d: Draft, t: Target | undefined) => !!t && [d.typed, d.saved, ...d.sent].includes(t.value);
/** A key's draft on this page, with what another tab that shows the very same edit has sent of it. */
function current(key: string): Draft | undefined {
	const d = drafts.get(key);
	const there = stored().kept[key];
	if (!d || there?.id !== d.id || there.sent.every((x) => d.sent.includes(x))) return d;
	const now = { ...d, saved: there.saved, sent: [...new Set([...d.sent, ...there.sent])] };
	drafts.set(key, now);
	return now;
}

/** Text to show for a key while it has unsaved typing; undefined when the saved value should show. */
export const draftText = (key: string): string | undefined => drafts.get(key)?.typed;

/** A draft's text and the one somebody else saved in its place meanwhile. */
export type Clash = { mine: string; theirs: string };
/** The two texts of a key whose draft may not go over what the server has by now: a person has to say. */
export function clashOf(key: string): Clash | undefined {
	const d = drafts.get(key);
	const t = d && read ? target(key) : undefined;
	return d && t && !fits(d, t) ? { mine: d.typed, theirs: t.value } : undefined;
}
/** The keys whose text is not on the server though it was sent, and those waiting for a person to say (clashOf). */
export const unsavedDrafts = () => [...drafts.keys()].filter((key) => drafts.get(key)!.failures > 0 && !clashOf(key));
export const clashingDrafts = () => [...drafts.keys()].filter(clashOf);

/** The fields on screen, by key: a draft that needs its person says so there, and else in the page's own line. */
const fields = new SvelteMap<string, number>();
export const fieldShown = (key: string) => fields.has(key);
/** A field shows `key`, until what it returns is called. */
export function showField(key: string) {
	fields.set(key, (untrack(() => fields.get(key)) ?? 0) + 1);
	return () => {
		const left = (untrack(() => fields.get(key)) ?? 1) - 1;
		if (left > 0) fields.set(key, left);
		else fields.delete(key);
	};
}

/** Let go of a key's draft on this page. */
function forget(key: string) {
	clearTimeout(timers.get(key));
	timers.delete(key);
	sentAt.delete(key);
	drafts.delete(key);
}
/** A key's draft is finished: saved, or its target is gone (e.g. a removed request). */
export function dropDraft(key: string) {
	const d = drafts.get(key);
	forget(key);
	if (!d) return;
	const now = stored();
	if (now.kept[key]?.id === d.id) delete now.kept[key];
	for (const [by, nth] of [...d.over, d.id].map((id) => parts(key, id))) {
		const last = Math.max(nth, now.done[by] ?? 0);
		// (the last finished is the last forgotten)
		delete now.done[by];
		now.done[by] = last;
	}
	store(now);
}
/** Another page has passed it: show what the board has, once its text is not under way here. */
function giveUp(key: string, d: Draft) {
	if (leaving.get(key)?.id === d.id) return;
	forget(key);
	target(key)?.look();
}

/** Show what is kept, as a page does that has not read the board yet. */
function takeUp() {
	read = false;
	for (const [key, k] of Object.entries(stored().kept)) if (!drafts.has(key)) drafts.set(key, { ...k, failures: 0 });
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
	for (const [key, d] of [...drafts]) {
		const due = d.failures < OFTEN || Date.now() - (sentAt.get(key) ?? 0) >= SELDOM_MS;
		// (one being typed now goes by its own timer)
		if (first || (due && (d.sent.length || !timers.has(key)))) flushDraft(key, true);
	}
}

if (typeof window !== 'undefined') {
	// The page is going, or hidden (another tab or app).
	const flushAll = () => {
		for (const key of [...drafts.keys()]) flushDraft(key);
	};
	addEventListener('pagehide', flushAll);
	addEventListener('pageshow', (e) => {
		if (!e.persisted) return;
		// Brought back (Back), it has heard nothing meanwhile: it goes on as a new page does, with the records there are
		// and what of its own nobody has passed. (The store reads the board again.)
		const now = stored();
		for (const [key, d] of [...drafts]) if (now.kept[key]?.id === d.id || passed(key, d, now)) forget(key);
		takeUp();
	});
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'hidden') flushAll();
	});
	addEventListener('storage', (e) => {
		if (e.key !== keptAs) return;
		const now = stored();
		for (const [key, d] of [...drafts])
			if (passed(key, d, now)) giveUp(key, d);
			else keepAgain(key, d);
	});
}

/** The next edit of a key's text, typed over `saved` (the server's text). */
function edit(key: string, d: Draft | undefined, typed: string, saved: string) {
	const next = {
		id: `${page}${++edits}`,
		over: !d ? [] : d.id.startsWith(page) ? d.over : [...d.over, d.id],
		typed,
		saved,
		sent: d?.sent ?? [],
		failures: 0
	};
	drafts.set(key, next);
	keep(key, next);
}
/** Record a keystroke. */
export function typeDraft(key: string, text: string) {
	const d = current(key);
	// (before the first read the page knows no server text: a kept draft's own stands. So it does while somebody else's
	// text stands in its place: typing on says nothing of that one.)
	const own = !read || clashOf(key) ? d?.saved : undefined;
	edit(key, d, text, own ?? target(key)?.value ?? '');
	clearTimeout(timers.get(key));
	timers.set(
		key,
		setTimeout(() => flushDraft(key), SAVE_MS)
	);
}

/** Both texts of a clash in one, the other's first; the longer alone where it has the shorter in it. */
export const bothOf = ({ mine, theirs }: Clash) => (mine.includes(theirs) ? mine : theirs.includes(mine) ? theirs : `${theirs}\n${mine}`);
/** What a person says of a clash: the draft goes on over the other's text, with that one in it (`both`) or without it (`mine`), or gives way. */
export function settleDraft(key: string, how: 'both' | 'mine' | 'theirs') {
	const clash = clashOf(key);
	if (!clash) return;
	if (how === 'theirs') return dropDraft(key);
	edit(key, current(key), how === 'both' ? bothOf(clash) : clash.mine, clash.theirs);
	flushDraft(key);
}

/**
 * Save a key's draft now, if the server's text is one it may replace.
 * `fresh`: the board has just been read, so what it holds also tells what became of a text without an answer.
 */
export function flushDraft(key: string, fresh = false) {
	clearTimeout(timers.get(key));
	timers.delete(key);
	const d = current(key);
	if (!d) return;
	keepAgain(key, d);
	if (!read) return;
	const before = leaving.get(key);
	if (before) {
		if (before.id === d.id) return;
		before.follow = true;
		target(key)?.hold(before.done);
		return;
	}
	if (passed(key, d)) return giveUp(key, d);
	const t = target(key);
	if (t && d.sent.length && !fresh) return t.look();
	// Gone, or already there, or what it was typed over. (After another text of its own that had no answer it is sent
	// once more: that one may be late.)
	if (!t || (t.value === d.typed && d.sent.every((x) => x === d.typed)) || (!d.sent.length && d.typed === d.saved)) return dropDraft(key);
	if (!fits(d, t)) return;
	const now = { id: d.id, follow: false, done: Promise.resolve() };
	leaving.set(key, now);
	now.done = send(key, d, t);
}
async function send(key: string, d: Draft, t: Target) {
	/** The server's text it went over, once it has left. */
	let over: string | undefined;
	const leaves = () => {
		const [now, to] = [current(key), target(key)];
		// (while it stood in line the page may have been left and brought back, or another tab gone on with it)
		if (!read || !now || !to || passed(key, d) || !fits(d, to)) return false;
		over = to.value;
		sentAt.set(key, Date.now());
		update(key, { ...now, saved: over, sent: [...new Set([...now.sent, d.typed])] });
		return true;
	};
	const ok = await t.save(d.typed, leaves).catch(() => undefined);
	const { follow } = leaving.get(key)!;
	leaving.delete(key);
	const now = drafts.get(key);
	if (now?.id === d.id && ok) dropDraft(key);
	else if (now?.id === d.id && passed(key, d)) giveUp(key, d);
	else if (over !== undefined && now?.sent.includes(d.typed)) {
		// (the others it names may still arrive: another page's, and those that had no answer)
		const sent = now.sent.filter((x) => x !== d.typed);
		if (!ok) update(key, { ...now, sent: ok === false ? sent : now.sent, failures: now.failures + 1 });
		// (one taken up from another page may have been typed over a later text: then the server may have either)
		else if (now.saved === over) update(key, { ...now, saved: d.typed, sent });
	}
	if (!read) t.look();
	else if (follow) flushDraft(key);
}
