// Board state on the page. With the preview server (/api/board) the server is the source of
// truth: every change is applied locally at once, sent, and replaced by the server's answer (or
// rolled back on failure); the page re-reads every 8 s and when the tab becomes visible, so
// answers the assistant writes with curl show up. Without a server (dev server, static hosting)
// the state lives in this browser's storage only.
import { beforeNavigate } from '$app/navigation';
import { seed as betlabSeed } from './seed.js';
import { draftsRead, draftText, keepDrafts, type Target } from './drafts.svelte.js';
import { handsOf, once, partsOf } from './hands.js';
import { withSeed } from './merge.js';
import { applyOp, emptyState, wholeState, type BoardOp } from './ops.js';
import type { BoardState, Hand, Hands, ItemState } from './types.js';
import { basketSnapshot, clearBasket, request, requestSent } from './ui.svelte.js';

const API = './api/board';
const LOCAL_KEY = 'betlab-board-v1';
/** A board of another project passes its own seed and storage name (betlab's are the defaults). */
type Options = {
	seed?: Record<string, ItemState>;
	localKey?: string;
	/** False for a second store on a page: the page's text fields are the first one's, and so are the drafts kept for them. */
	drafts?: boolean;
};
const POLL_MS = 8000;
/** A read or a save without an answer for this long has failed: the server is held up, or the way to it is. */
export const LIMIT_MS = 10_000;
/** A save not answered by now is said to be under way (most answer within a few tens of milliseconds). */
export const SLOW_MS = 1500;
/** How long a link waits for the answers of the last edits. */
const ANSWER_MS = 1000;

const INPUT = ['pointerdown', 'keydown', 'click'];
const HISTORY = ['popstate', 'hashchange'];
/** The modifier and lock keys of the UI Events key values (`OS` is an older name of `Meta`). */
const MODIFIERS = new Set([
	'Alt', 'AltGraph', 'CapsLock', 'Control', 'Fn', 'FnLock', 'Hyper', 'Meta', 'NumLock', 'OS',
	'ScrollLock', 'Shift', 'Super', 'Symbol', 'SymbolLock'
]);
const OPTS = { capture: true, passive: true } as const;

/**
 * Calls `onStep` at the person's next step on this page: a press, a key or an activation (assistive
 * technology clicks without pressing), Back or Forward. Presses, keys and Back or Forward inside a
 * same-origin frame count too: a frame keeps its input and its history moves to itself and gets a new
 * document on each load, which takes input while it is still loading. A held key's repeats, a modifier alone, a press or key no person
 * gave and a wheel (a trackpad's glide goes on after a press) are not steps. Returns `end`, which
 * stops listening, and `last`, the final reading before the link opens.
 */
function onNextStep(onStep: () => void): { end: () => void; last: () => Promise<void> } {
	const seen = new WeakSet<Document>();
	const studies = new Set<Window>();
	/** Documents that appeared while waiting, with the moment of each (its own clock) they were watched from. */
	const fresh = new Map<Performance, number>();
	/** Frames whose document has begun to leave (another page, a reload, Back or Forward) for one not watched yet. */
	const going = new Set<Window>();
	let started = false;
	let ended = false;
	let scan: ReturnType<typeof setTimeout> | undefined;
	const end = () => {
		if (ended) return;
		ended = true;
		clearTimeout(scan);
		for (const k of INPUT) removeEventListener(k, input, { capture: true });
		for (const k of HISTORY) removeEventListener(k, moved, { capture: true });
		removeEventListener('blur', left, { capture: true });
		for (const w of studies) {
			try {
				for (const k of INPUT) w.removeEventListener(k, input, { capture: true });
				for (const k of HISTORY) w.removeEventListener(k, moved, { capture: true });
				w.removeEventListener('pagehide', soon, { capture: true });
				w.removeEventListener('beforeunload', leaving, { capture: true });
			} catch {
				// The frame is gone.
			}
		}
		// The store keeps these functions: let go of the frames' windows.
		studies.clear();
		fresh.clear();
		going.clear();
	};
	const step = () => {
		end();
		onStep();
	};
	// Events from a frame are of its own realm: read them by type, not by class.
	function input(e: Event) {
		const key = e as KeyboardEvent;
		if (e.type !== 'click' && !e.isTrusted) return;
		if (e.type === 'keydown' && (key.repeat || MODIFIERS.has(key.key))) return;
		step();
	}
	/** Back or Forward the browser made (a page can send these events itself). */
	function moved(e: Event) {
		if (e.isTrusted) step();
	}
	/** The document may be leaving for one reached by Back or Forward, which says so only once it appears. */
	function leaving(e: Event) {
		if (e.isTrusted) going.add(e.currentTarget as Window);
	}
	// Each frame's document is watched from its first moments, loaded or not (a load that keeps the
	// frame's window gets the listeners again; adding the same listener twice adds it once). The frames
	// are read on a timer, not on each screen (screens can pause while a frame loads, in WebKit), and
	// again right after a watched document leaves. A document that appeared while waiting can still take
	// a press or key in the moments before it is watched: its own record of its first input says so. The
	// record is kept from the document's next screen on, so it is read on each round and, before the
	// link opens, once more after that screen. It leaves out Escape in WebKit and holds a press until it
	// ends. A document the frame reached by Back or Forward says so in its record of how it was opened;
	// one still on its way (its page answering slowly) is waited for before the link opens, when its
	// predecessor has begun to leave. (The studies change their own address only with replaceState,
	// which moves no history.)
	const watch = (f: HTMLIFrameElement) => {
		if (ended) return;
		try {
			const d = f.contentDocument;
			const w = d?.defaultView;
			if (!d || !w || seen.has(d)) return;
			seen.add(d);
			for (const k of INPUT) w.addEventListener(k, input, OPTS);
			for (const k of HISTORY) w.addEventListener(k, moved, OPTS);
			w.addEventListener('pagehide', soon, OPTS);
			w.addEventListener('beforeunload', leaving, OPTS);
			going.delete(w);
			studies.add(w);
			if (started) fresh.set(w.performance, w.performance.now());
		} catch {
			// Another origin: nothing of ours to read there.
		}
	};
	const look = () => {
		document.querySelectorAll('iframe').forEach(watch);
		started = true;
		for (const [record, from] of fresh) {
			if (ended) return;
			try {
				const opened = record.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
				if (opened?.type === 'back_forward' || record.getEntriesByType('first-input').some((e) => e.startTime < from)) step();
			} catch {
				// The document is gone.
			}
		}
	};
	function soon() {
		setTimeout(look);
	}
	// Before the link opens: a frame between documents gets its next one (or five seconds in all; a
	// navigation can end without one), and each new document its next screen, until neither is left
	// (a frame can begin to leave while a screen is awaited).
	const last = async () => {
		const limit = performance.now() + 5000;
		const shown = new Set<Performance>();
		for (;;) {
			look();
			while (!ended && going.size && performance.now() < limit) {
				for (const w of going) if (w.closed) going.delete(w);
				await new Promise((done) => setTimeout(done, Math.max(0, Math.min(20, limit - performance.now()))));
				look();
			}
			if (ended) return;
			const most = Math.max(0, Math.min(1000, limit - performance.now()));
			const screens: Promise<void>[] = [];
			for (const f of document.querySelectorAll('iframe')) {
				try {
					const w = f.contentWindow;
					if (w && fresh.has(w.performance) && !shown.has(w.performance)) {
						shown.add(w.performance);
						screens.push(nextScreen(w, most));
					}
				} catch {
					// Another origin.
				}
			}
			if (!screens.length) return;
			await Promise.all(screens);
			if (performance.now() >= limit) return void look();
		}
	};
	const frames = () => {
		look();
		if (!ended) scan = setTimeout(frames);
	};
	// A press in a frame of another origin, or in a frame's document not watched yet, shows here only
	// as the focus moving into the frame (read once the move is done), when the focus was on this page.
	// A watched document moving the focus itself is no step: a press there was heard.
	function left() {
		const watched = new Set<HTMLIFrameElement>();
		for (const f of document.querySelectorAll('iframe')) {
			try {
				if (f.contentDocument && seen.has(f.contentDocument)) watched.add(f);
			} catch {
				// Another origin.
			}
		}
		setTimeout(() => {
			const a = document.activeElement;
			if (!ended && a instanceof HTMLIFrameElement && !watched.has(a)) step();
		});
	}
	for (const k of INPUT) addEventListener(k, input, OPTS);
	for (const k of HISTORY) addEventListener(k, moved, OPTS);
	addEventListener('blur', left, OPTS);
	frames();
	return { end, last };
}

/** Settles once the frame has shown two more screens, or after a second (a loading frame can hold its screens). */
function nextScreen(w: Window, most: number): Promise<void> {
	return new Promise((done) => {
		const limit = setTimeout(done, most);
		try {
			w.requestAnimationFrame(() => w.requestAnimationFrame(() => {
				clearTimeout(limit);
				done();
			}));
		} catch {
			clearTimeout(limit);
			done();
		}
	});
}

/** The error a server board shows while it has not given its state: what is on screen is not the board. */
const BROKEN = '서버의 보드를 읽지 못했습니다(서버가 잠시 내려가 있거나 상태 파일이 손상됨). 읽힐 때까지 누른 것은 저장되지 않습니다.';
/** The error while the server does not answer, or not with the board, that it gave before. Both go once it is read again. */
const AWAY = '서버에 닿지 않습니다. 다시 닿으면 보드를 새로 읽습니다.';
const UNREADABLE = '이 브라우저에 저장된 보드를 읽지 못했습니다(읽기 실패이거나 손상됨). 덮어쓰지 않도록 저장하지 않습니다.';

type Sending = {
	/**
	 * Hears the whole state this edit's own save gave back, before the board takes it (the board keeps a newer one it
	 * already has): what the save itself made, whatever was read since. Where its answer was lost, the first read that
	 * has it.
	 */
	saved?: (state: BoardState) => void;
	/** Asked as the edit leaves, which may be after others in line: false, and it is dropped. */
	fits?: () => boolean;
	/** A text's: what the server has in its place as it leaves (null: nothing). It is saved over that and nothing else. */
	over?: () => string | null;
	/** The server has another there by now, and has not saved this one (the board holds that one from here on). */
	refused?: () => void;
};
/** `late`: under way for longer than one takes. */
type Pending = Sending & { key: number; op: BoardOp; late?: boolean };

type ItemOp = Extract<BoardOp, { op: 'item' }>;
/** What a press on a study or an element was about: where it goes, or how it is rated (with the reasons). */
type About = 'bucket' | 'like';
/** A press that was not saved, kept to be sent again. `why`: what the server said against it, if it answered. */
export type Failed = { id: string; about: About; op: ItemOp; why: string };
const aboutOf = ({ patch }: ItemOp): About | undefined =>
	'bucket' in patch ? 'bucket' : 'like' in patch || 'reasons' in patch ? 'like' : undefined;

const sameKind = (a: ItemOp, b: BoardOp) => b.op === 'item' && b.id === a.id && aboutOf(b) === aboutOf(a);
/** A request with these words about these things (which the board keeps once each). */
const sameRequest = (r: { text: string; targets: string[] }, text: string, targets: string[]) =>
	r.text === text && r.targets.join('\n') === [...new Set(targets)].join('\n');

export class BoardStore {
	mode = $state<'loading' | 'server' | 'local'>('loading');
	/** Last state confirmed by the server (or read from browser storage). */
	base = $state.raw<BoardState>(emptyState());
	pending = $state.raw<Pending[]>([]);
	#failed = $state.raw<Failed[]>([]);
	/** What is wrong with reading or keeping the board, in one line, for as long as it is. */
	error = $state('');
	/** The presses not saved, one of each kind for a thing: the later one says what was wanted, and while it is under way nothing
	 * is said of them. Each goes once it is pressed or sent anew, or the board is read and has it after all. (A note is not
	 * among them: its text stays in its field, and goes out again.) */
	failed = $derived(this.#failed.filter((f) => !this.pending.some((p) => sameKind(f.op, p.op))));
	/** A save has been under way for longer than one takes. */
	slow = $state(false);
	/** Confirmed state with changes still in flight applied on top. */
	state = $derived(
		this.pending.reduce((s, p) => applyOp(s, p.op, new Date().toISOString()), this.base)
	);

	#nextKey = 1;
	/** How many times the board has been asked for. */
	#reads = 0;
	#navigation = 0;
	/** Item patches commute across IDs. Collection edits wait for all earlier writes because
	 * their optimistic IDs and their acknowledgments depend on the whole board revision. */
	#writes = new Map<string | null, Promise<boolean>>();
	/** Only these acknowledgments still gate a POST that the browser has not received. */
	#waiting = new Set<Promise<unknown>>();
	#api: string;
	#seed: Record<string, ItemState>;
	#localKey: string;
	#drafts: boolean;
	/**
	 * `api` is the API path relative to the page; a board one route below its project passes
	 * '../api/board' (the server reads the project from the path: /<kind>/<project>/api/board).
	 */
	constructor(api = API, { seed = betlabSeed, localKey = LOCAL_KEY, drafts = true }: Options = {}) {
		this.#api = api;
		this.#seed = seed;
		this.#localKey = localKey;
		this.#drafts = drafts;
		beforeNavigate((event) => {
			const turn = ++this.#navigation;
			this.#deferral.end();
			if (!(this.#waiting.size || this.#writes.size) || !event.willUnload || event.type !== 'link' || !event.to) return;
			const url = event.to.url;
			event.cancel();
			// A full-page link leaves once all dependent edits have been dispatched and answered. The person's
			// next step on this page supersedes it (another element or site, a tab, an anchor, a press in
			// the study, Back or Forward); the page changing its own address with replaceState (playback
			// moving the selection) does not. The link's own press came before this.
			this.#deferral = onNextStep(() => this.cancelDeferredNavigation());
			void (async () => {
				// One more turn after the last edit is sent: a step read a moment after it happened (the
				// focus moving into a frame) comes before the link.
				do {
					while (this.#waiting.size && turn === this.#navigation) await Promise.all(this.#waiting);
					await new Promise<void>((done) => setTimeout(done));
				} while (this.#waiting.size && turn === this.#navigation);
				// The answers, if they come soon: Safari's engine can lose a request its page leaves behind.
				await Promise.race([Promise.all(this.#writes.values()), new Promise((done) => setTimeout(done, ANSWER_MS))]);
				if (turn === this.#navigation) await this.#deferral.last();
				if (turn !== this.#navigation) return;
				this.#deferral.end();
				location.assign(url);
			})();
		});
	}
	/** Listens for the step that would supersede a link still waiting for edits. */
	#deferral = { end() {}, last: async () => {} };
	/** Shallow history changes can supersede a deferred link without running beforeNavigate. */
	cancelDeferredNavigation() {
		this.#navigation++;
		this.#deferral.end();
	}
	#timer: ReturnType<typeof setInterval> | undefined;

	/** Seed verdicts overlaid with the saved state; the later word of the owner wins (see withSeed). */
	item(id: string): ItemState {
		return withSeed(this.#seed[id], this.state.items[id]);
	}
	/** Who decided what `item(id)` shows, and when. An edit still on its way is this visitor's, as the server will say once
	 * it has it. */
	hands(id: string): Hands {
		const saved = this.state.items[id];
		const who = { ...this.base.who?.[id] };
		for (const { op } of this.pending) {
			if (op.op !== 'item' || op.id !== id) continue;
			for (const part of partsOf(op.patch)) who[part] = { name: this.base.me, t: saved?.t };
		}
		return handsOf(this.#seed[id], saved, who);
	}
	/** Those of them to be said beside the entry (once in hands.ts). While its note is being typed over, nobody: the words
	 * in the field are not those of whoever wrote the one before. */
	signed(id: string, over?: Hand): Hands {
		const hands = this.hands(id);
		if (draftText(`item:${id}`) !== undefined) delete hands.note;
		return once(hands, over);
	}

	/** The board could not be read yet (the server has not given it, or what this browser keeps is not whole): what is on
	 * screen is not the board. */
	unread = $state(false);
	/** The board has been read: what is on screen is what it holds. */
	known = $derived(this.mode !== 'loading' && !this.unread);
	/** It has not, and is asked for until it has (what a browser keeps is read once: unread, it stays so). */
	awaited = $derived(this.mode === 'loading' || (this.mode === 'server' && this.unread));
	/** stop() was called: a first read still under way must not start the polling after it. */
	#stopped = false;
	#started: Promise<void> | undefined;
	start(): Promise<void> {
		this.#started ??= this.#start();
		return this.#started;
	}
	async #start() {
		if (this.#drafts) keepDrafts(`${this.#localKey}-drafts`, this.#target);
		window.addEventListener('pageshow', this.#onReturn);
		let got, key;
		do {
			key = this.#nextKey;
			got = await this.#fetch();
		} while (key !== this.#nextKey); // (left and brought back meanwhile)
		if (got !== 'none') {
			// A server that cannot give its state is still the place the board is kept: the page
			// says so and keeps sending there (the server refuses to write over a file it cannot
			// read). Falling back to browser storage would quietly keep the changes somewhere else.
			this.mode = 'server';
			if (got === 'broken') {
				this.error = BROKEN;
				this.unread = true;
			} else {
				this.#take(got);
				this.#afterRead(true);
			}
			if (this.#stopped) return;
			this.#timer = setInterval(this.#onFocus, POLL_MS);
			document.addEventListener('visibilitychange', this.#onVisible);
			window.addEventListener('focus', this.#onFocus);
		} else {
			this.mode = 'local';
			if (this.#reread()) this.#afterRead(true);
			else {
				this.error = UNREADABLE;
				this.unread = true;
			}
			if (this.#stopped) return;
			window.addEventListener('storage', this.#onStorage);
		}
	}

	stop() {
		this.#stopped = true;
		this.cancelDeferredNavigation();
		clearInterval(this.#timer);
		document.removeEventListener('visibilitychange', this.#onVisible);
		window.removeEventListener('focus', this.#onFocus);
		window.removeEventListener('storage', this.#onStorage);
		window.removeEventListener('pageshow', this.#onReturn);
	}

	#onFocus = () => void this.refresh();
	#onVisible = () => {
		if (document.visibilityState === 'visible') void this.refresh();
	};
	/** Brought back by the browser (Back): it heard of nothing meanwhile, and its unsaved text waits for the board to be read. */
	#onReturn = (e: PageTransitionEvent) => {
		if (!e.persisted) return;
		// (a read begun before that is not one of since)
		this.#nextKey++;
		if (this.mode === 'server') void this.refresh();
		else if (this.mode === 'local' && this.#reread()) this.#afterRead(false);
	};
	#onStorage = (e: StorageEvent) => {
		const first = this.unread;
		if (e.key === this.#localKey && this.#reread()) this.#afterRead(first);
	};
	/** Take the state in browser storage. What cannot be read does not blank the board: the last state read stays up. */
	#reread(): boolean {
		const stored = this.#stored();
		if (stored === undefined) return false;
		this.base = stored ?? emptyState();
		this.unread = false;
		if (this.error.startsWith(UNREADABLE)) this.error = '';
		return true;
	}

	/**
	 * What the board API answered: the state; 'none' when it is certain there is no board API here
	 * (a 404 or the non-JSON page of a static host); 'broken' when there may be one and it gave
	 * no state (a temporary HTTP refusal, no connection, or an unreadable board).
	 * Only 'none' sends the page to browser storage: after anything else the board is read
	 * again, or presses made meanwhile would stay in this browser and look saved.
	 */
	async #fetch(): Promise<BoardState | 'none' | 'broken'> {
		let r: Response;
		try {
			r = await fetch(this.#api, { cache: 'no-store', headers: { accept: 'application/json' }, signal: AbortSignal.timeout(LIMIT_MS) });
		} catch {
			return 'broken';
		}
		if (r.status === 404) return r.redirected ? 'broken' : 'none';
		if (!r.ok) return 'broken';
		if (!(r.headers.get('content-type') ?? '').includes('json')) return r.redirected ? 'broken' : 'none';
		try {
			return wholeState(await r.json()) ?? 'broken';
		} catch {
			return 'broken';
		}
	}

	/** Read confirmed state between edits. A snapshot taken during an edit may already contain it. */
	async refresh() {
		if (this.mode !== 'server' || document.visibilityState === 'hidden' || this.pending.length) return;
		const nextKey = this.#nextKey;
		const read = ++this.#reads;
		const got = await this.#fetch();
		if (nextKey !== this.#nextKey) return;
		if (got === 'none' || got === 'broken') {
			// (in server mode an answer that is not the API's is the server being away, too; one asked for before another says
			// nothing of now)
			if (read === this.#reads) this.error = this.unread ? BROKEN : AWAY;
			return;
		}
		if (this.error === AWAY || this.error === BROKEN) this.error = '';
		this.#take(got);
		const first = this.unread;
		this.unread = false;
		this.#afterRead(first);
	}

	/** The board as the server has just given it, unless a newer one came before it. A press it holds after all (its answer
	 * was lost, or it was made elsewhere too) is not one to send again. */
	#take(got: BoardState) {
		if (got.rev >= this.base.rev) this.base = got;
		this.#lost(this.#failed);
	}
	#lost(presses: Failed[]) {
		const left = presses.filter((f) => !this.#holds(f.op));
		if (left.length !== this.#failed.length || left.some((f, i) => f !== this.#failed[i])) this.#failed = left;
	}
	/** The board holds what `op` asked for (as it shows it, with the seed's verdicts); a request, one that it did not have `before`. */
	#holds(op: BoardOp, before = this.base): boolean {
		const { items, requests } = this.base;
		switch (op.op) {
			case 'item': {
				const there = withSeed(this.#seed[op.id], items[op.id]);
				const { bucket, like, reasons, note } = op.patch;
				return (
					(bucket === undefined || (there.bucket ?? null) === bucket) &&
					(like === undefined || (there.like ?? 0) === like) &&
					(reasons === undefined || (there.reasons ?? []).join('\n') === reasons.join('\n')) &&
					(note === undefined || there.note === note)
				);
			}
			case 'request.add':
				return requests.some((r) => sameRequest(r, op.text, op.targets) && !before.requests.some((b) => b.id === r.id));
			case 'request.set': {
				const { status, text } = op.patch;
				const there = requests.find((r) => r.id === op.id);
				return !!there && (status ?? there.status) === there.status && (text ?? there.text) === there.text;
			}
			case 'request.remove':
				return !requests.some((r) => r.id === op.id);
			default:
				return false;
		}
	}
	/** What became of a press. One that was not saved is kept, unless the board has it all the same; what was pressed of the
	 * same since is laid over it (a rating and its reasons, pressed one after the other, are one). */
	#answered({ key, op }: Pending, ok: boolean, why = '') {
		const about = op.op === 'item' ? aboutOf(op) : undefined;
		if (op.op !== 'item' || !about) return;
		const before = this.#failed.find((f) => sameKind(f.op, op));
		if (ok && !before) return;
		const since = this.pending.flatMap((x) => (x.key > key && x.op.op === 'item' && sameKind(op, x.op) ? [x.op.patch] : []));
		const patch: ItemOp['patch'] = Object.assign({}, before?.op.patch, op.patch, ...since);
		this.#lost([...this.#failed.filter((f) => f !== before), { id: op.id, about, op: { op: 'item', id: op.id, patch }, why }]);
	}
	/** The page's own way of doing some of it anew, as when it was pressed: takes those, and gives the rest. */
	again: ((lost: Failed[]) => Failed[]) | undefined;
	/** Send what was not saved again, in the order it was pressed. */
	retry() {
		const lost = this.failed;
		for (const { op } of this.again?.(lost) ?? lost) void this.send(op);
	}
	/** Let go of what was not saved: the board stays as it is. */
	letGo() {
		this.#failed = [];
	}

	/** What a draft's key ("item:<id>", "request:<id>") names, as the server has it: without the edits under way. */
	#target = (key: string): Target | undefined => {
		const id = key.slice(key.indexOf(':') + 1);
		const raw = () => (key.startsWith('item:') ? this.base.items[id]?.note : this.base.requests.find((r) => r.id === id)?.text) ?? null;
		const as = (value: string, op: (text: string) => BoardOp): Target => ({
			value,
			save: async (text, fits) => {
				let [left, refused] = [false, false];
				const ok = await this.send(op(text), { fits: () => (left = fits()), over: raw, refused: () => (refused = true) });
				return ok || (left && !refused && this.mode === 'server' ? undefined : false);
			},
			look: () => void this.refresh(),
			hold: this.#hold
		});
		if (key.startsWith('item:')) {
			const { note } = withSeed(this.#seed[id], this.base.items[id]);
			return as(note ?? '', (note) => ({ op: 'item', id, patch: { note } }));
		}
		const r = key.startsWith('request:') ? this.base.requests.find((r) => r.id === id) : undefined;
		return r && as(r.text, (text) => ({ op: 'request.set', id, patch: { text } }));
	};
	/** A link that leaves the page waits until `done`, as it does for the edits in line. */
	#hold = (done: Promise<void>) => {
		this.#waiting.add(done);
		void done.then(() => this.#waiting.delete(done));
	};
	/** The board has been read: there is a state to hold unsaved text against. */
	#afterRead(first: boolean) {
		if (this.#stopped || !this.#drafts) return;
		draftsRead();
		if (!first) return;
		// A request already on the board: its send had arrived, and only the answer was lost.
		const [text, basket] = [request.text.trim(), basketSnapshot()];
		if (!text || !this.base.requests.some((r) => sameRequest(r, text, basket.map((b) => b.id)))) return;
		requestSent(request.text);
		clearBasket(basket);
	}

	/**
	 * What is in browser storage: a state, `null` when nothing has been stored yet, `undefined` when
	 * it cannot be read or is not a whole board state this page knows (a failed read, another
	 * format, a copy damaged in part). That last case is never written over — it may be the owner's
	 * whole board.
	 */
	#stored(): BoardState | null | undefined {
		let raw: string | null;
		try {
			raw = localStorage.getItem(this.#localKey);
		} catch {
			return undefined;
		}
		if (raw === null) return null;
		try {
			return wholeState(JSON.parse(raw));
		} catch {
			return undefined;
		}
	}

	/** Apply a change at once and save it. Resolves to false when the save failed (rolled back). */
	async send(op: BoardOp, how: Sending = {}): Promise<boolean> {
		// A press before the first read finished waits for it, so it goes to the right place. A link
		// waits with it: the edit is sent only after that read.
		if (this.mode === 'loading') {
			const first = this.start();
			this.#waiting.add(first);
			try {
				await first;
			} finally {
				this.#waiting.delete(first);
			}
		}
		if (this.mode === 'local') {
			// The change is applied to what is in storage at this moment, not to this tab's copy:
			// another tab may have saved since this one last heard of it (a storage event can be late
			// or missed). A change that cannot be written is not kept, as with the server — a tab going
			// on from its own unwritten copy would later write that copy over what other tabs saved.
			const stored = this.#stored();
			if (stored === undefined) {
				// unreadable is not empty: writing now would replace whatever is stored
				this.error = `${UNREADABLE} 누른 것은 되돌렸습니다.`;
				return false;
			}
			this.base = stored ?? emptyState();
			if (how.fits?.() === false) return false;
			const next = applyOp(this.base, op, new Date().toISOString());
			try {
				localStorage.setItem(this.#localKey, JSON.stringify(next));
			} catch {
				this.error = '이 브라우저에 저장하지 못했습니다(저장 공간을 쓸 수 없음). 누른 것은 되돌렸습니다.';
				return false;
			}
			how.saved?.(next);
			this.base = next;
			if (this.error.startsWith('이 브라우저에')) this.error = '';
			return true;
		}
		if (this.unread) {
			// The server has never given this page its state, so the press was made on an empty screen.
			// It is not sent. The board is read once more instead; if that works the owner presses
			// again, on the board as it is.
			await this.refresh();
			if (!this.unread) this.error = '서버의 보드를 방금 읽었습니다. 누른 것은 보내지 않았으니 화면을 보고 다시 눌러 주세요.';
			return false;
		}
		if (this.error.startsWith('서버의 보드를 방금')) this.error = '';
		// Pressed anew (or sent again): what was not saved of it before no longer counts.
		if (op.op === 'item' && aboutOf(op)) this.#failed = this.#failed.filter((f) => !sameKind(f.op, op));
		const p: Pending = { ...how, key: this.#nextKey++, op };
		this.pending = [...this.pending, p];
		setTimeout(() => {
			p.late = true;
			if (this.pending.includes(p)) this.slow = true;
		}, SLOW_MS);
		const target = op.op === 'item' ? op.id : null;
		const previous = target === null && this.#writes.size
			? Promise.all(this.#writes.values())
			: this.#writes.get(target) ?? this.#writes.get(null);
		let write: Promise<boolean>;
		if (previous) {
			this.#waiting.add(previous);
			write = previous.then(() => {
				this.#waiting.delete(previous);
				return this.#save(p);
			});
		} else write = this.#save(p);
		if (target === null) this.#writes.clear();
		this.#writes.set(target, write);
		try {
			return await write;
		} finally {
			if (this.#writes.get(target) === write) this.#writes.delete(target);
		}
	}

	/** Confirm this pending edit against the server or remove its optimistic effect on failure. */
	async #save(p: Pending): Promise<boolean> {
		const over = () => {
			this.pending = this.pending.filter((x) => x.key !== p.key);
			this.slow = this.pending.some((x) => x.late);
		};
		if (p.fits?.() === false) {
			over();
			return false;
		}
		const before = this.base;
		let [ok, answered] = [false, true];
		try {
			const r = await fetch(this.#api, {
				method: 'POST',
				keepalive: true,
				headers: { 'content-type': 'application/json', accept: 'application/json' },
				body: JSON.stringify(p.over ? { ...p.op, was: p.over() } : p.op),
				signal: AbortSignal.timeout(LIMIT_MS)
			});
			const body = await r.json().catch(() => null);
			// (a text refused because another came in meanwhile: the answer brings that one)
			const got = wholeState(r.ok ? body : r.status === 409 ? body?.state : undefined);
			if (got) {
				ok = r.ok;
				if (ok) p.saved?.(got);
				else p.refused?.();
				this.#take(got);
				this.#answered(p, ok);
				if (this.error) this.error = '';
			} else if (r.ok) throw new Error('no board in the answer');
			else this.#answered(p, false, typeof body?.error === 'string' ? body.error : `HTTP ${r.status}`);
		} catch {
			answered = false;
			this.#answered(p, false);
			this.error = AWAY;
		}
		over();
		if (answered) return ok;
		// It may have been saved all the same: the board says.
		await this.refresh();
		if (!this.#holds(p.op, before)) return false;
		p.saved?.(this.base);
		return true;
	}
}
