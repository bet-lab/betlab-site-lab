// Board state on the page. With the preview server (/api/board) the server is the source of
// truth: every change is applied locally at once, sent, and replaced by the server's answer (or
// rolled back on failure); the page re-reads every 8 s and when the tab becomes visible, so
// answers the assistant writes with curl show up. Without a server (dev server, static hosting)
// the state lives in this browser's storage only.
import { seed as betlabSeed } from './seed.js';
import { withSeed } from './merge.js';
import { applyOp, asState, emptyState, wholeState, type BoardOp } from './ops.js';
import type { BoardState, ItemState } from './types.js';

const API = './api/board';
const LOCAL_KEY = 'betlab-board-v1';
/** A board of another project passes its own seed and storage name (betlab's are the defaults). */
type Options = { seed?: Record<string, ItemState>; localKey?: string };
const POLL_MS = 8000;
const BROKEN = '서버의 보드를 읽지 못했습니다(서버가 잠시 내려가 있거나 상태 파일이 손상됨). 읽힐 때까지 누른 것은 저장되지 않습니다.';
const UNREADABLE = '이 브라우저에 저장된 보드를 읽지 못했습니다(읽기 실패이거나 손상됨). 덮어쓰지 않도록 저장하지 않습니다.';

type Pending = { key: number; op: BoardOp };

/**
 * A pending change with the fields a later saved change to the same thing has set taken out ([] when none is left):
 * the server has that later value, and will keep it when this one arrives.
 */
function without(x: Pending, later: BoardOp): Pending[] {
	const a = x.op;
	if (
		(a.op !== 'item' && a.op !== 'taste' && a.op !== 'request.set') ||
		later.op !== a.op ||
		later.id !== a.id
	)
		return [x];
	const set = new Set(Object.keys(later.patch));
	const left = Object.entries(a.patch).filter(([f]) => !set.has(f));
	if (left.length === Object.keys(a.patch).length) return [x];
	if (!left.length) return [];
	return [{ ...x, op: { ...a, patch: Object.fromEntries(left) } as BoardOp }];
}

export class BoardStore {
	mode = $state<'loading' | 'server' | 'local'>('loading');
	/** Last state confirmed by the server (or read from browser storage). */
	base = $state.raw<BoardState>(emptyState());
	pending = $state.raw<Pending[]>([]);
	/** One line shown to the owner after a failed save or a lost connection. */
	error = $state('');
	/** Confirmed state with changes still in flight applied on top. */
	state = $derived(
		this.pending.reduce((s, p) => applyOp(s, p.op, new Date().toISOString()), this.base)
	);

	#nextKey = 1;
	#api: string;
	#seed: Record<string, ItemState>;
	#localKey: string;
	/**
	 * `api` is the API path relative to the page; a board one route below its project passes
	 * '../api/board' (the server reads the project from the path: /<kind>/<project>/api/board).
	 */
	constructor(api = API, { seed = betlabSeed, localKey = LOCAL_KEY }: Options = {}) {
		this.#api = api;
		this.#seed = seed;
		this.#localKey = localKey;
	}
	#timer: ReturnType<typeof setInterval> | undefined;

	/** Seed verdicts overlaid with the saved state; the later word of the owner wins (see withSeed). */
	item(id: string): ItemState {
		return withSeed(this.#seed[id], this.state.items[id]);
	}

	/** Server mode, and the server has not yet given a state: what is on screen is not the board. */
	#unread = false;
	/** stop() was called: a first read still under way must not start the polling after it. */
	#stopped = false;
	#started: Promise<void> | undefined;
	start(): Promise<void> {
		this.#started ??= this.#start();
		return this.#started;
	}
	async #start() {
		const got = await this.#fetch();
		if (got !== 'none') {
			// A server that cannot give its state is still the place the board is kept: the page
			// says so and keeps sending there (the server refuses to write over a file it cannot
			// read). Falling back to browser storage would quietly keep the changes somewhere else.
			this.mode = 'server';
			if (got === 'broken') {
				this.error = BROKEN;
				this.#unread = true;
			} else this.base = got;
			if (this.#stopped) return;
			this.#timer = setInterval(this.#onFocus, POLL_MS);
			document.addEventListener('visibilitychange', this.#onVisible);
			window.addEventListener('focus', this.#onFocus);
		} else {
			this.mode = 'local';
			const stored = this.#stored();
			this.base = stored ?? emptyState();
			if (stored === undefined) this.error = UNREADABLE;
			if (this.#stopped) return;
			window.addEventListener('storage', this.#onStorage);
		}
	}

	stop() {
		this.#stopped = true;
		clearInterval(this.#timer);
		document.removeEventListener('visibilitychange', this.#onVisible);
		window.removeEventListener('focus', this.#onFocus);
		window.removeEventListener('storage', this.#onStorage);
	}

	#onFocus = () => void this.refresh();
	#onVisible = () => {
		if (document.visibilityState === 'visible') void this.refresh();
	};
	#onStorage = (e: StorageEvent) => {
		if (e.key !== this.#localKey) return;
		// what cannot be read does not blank the board: the last state read stays up
		const stored = this.#stored();
		if (stored !== undefined) this.base = stored ?? emptyState();
	};

	/**
	 * What the board API answered: the state; 'none' when it is certain there is no board API here
	 * (an answer that is neither JSON nor a server error: the 404 of static hosting or of a dev
	 * server); 'broken' when there may be one and it gave no state — a server error of any kind (a
	 * proxy's 502 page while the server restarts, the API's own 500), no connection, an unknown
	 * shape. Only 'none' sends the page to browser storage: after anything else the board is read
	 * again, or presses made meanwhile would stay in this browser and look saved.
	 */
	async #fetch(): Promise<BoardState | 'none' | 'broken'> {
		let r: Response;
		try {
			r = await fetch(this.#api, { cache: 'no-store', headers: { accept: 'application/json' } });
		} catch {
			return 'broken';
		}
		if (r.status >= 500) return 'broken';
		if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return 'none';
		try {
			return asState(await r.json()) ?? 'broken';
		} catch {
			return 'broken';
		}
	}

	async refresh() {
		if (this.mode !== 'server' || document.visibilityState === 'hidden') return;
		const got = await this.#fetch();
		if (got === 'none' || got === 'broken') {
			// (in server mode an answer that is not the API's is the server being away, too)
			this.error = this.#unread ? BROKEN : '서버의 보드를 새로 읽지 못했습니다. 다시 닿으면 새로 읽습니다.';
			return;
		}
		if (this.error.startsWith('서버의 보드를 새로 읽지') || this.error === BROKEN) this.error = '';
		if (got.rev >= this.base.rev) this.base = got;
		this.#unread = false;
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
	async send(op: BoardOp): Promise<boolean> {
		// A press before the first read finished waits for it, so it goes to the right place.
		if (this.mode === 'loading') await this.start();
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
			const next = applyOp(stored ?? emptyState(), op, new Date().toISOString());
			try {
				localStorage.setItem(this.#localKey, JSON.stringify(next));
			} catch {
				this.error = '이 브라우저에 저장하지 못했습니다(저장 공간을 쓸 수 없음). 누른 것은 되돌렸습니다.';
				return false;
			}
			this.base = next;
			if (this.error.startsWith('이 브라우저에')) this.error = '';
			return true;
		}
		if (this.#unread) {
			// The server has never given this page its state, so the press was made on an empty screen.
			// It is not sent. The board is read once more instead; if that works the owner presses
			// again, on the board as it is.
			await this.refresh();
			if (!this.#unread) this.error = '서버의 보드를 방금 읽었습니다. 누른 것은 보내지 않았으니 화면을 보고 다시 눌러 주세요.';
			return false;
		}
		if (this.error.startsWith('서버의 보드를 방금')) this.error = '';
		const p: Pending = { key: this.#nextKey++, op };
		this.pending = [...this.pending, p];
		const ok = await this.#save(op, `${this.#page}:${p.key}`);
		this.pending = this.pending
			.filter((x) => x.key !== p.key)
			// A change pressed earlier and still on its way loses on screen what this one, saved, has set: the server keeps
			// the later press of a page for each field (see the order header), whichever save reaches it last.
			.flatMap((x) => (ok && x.key < p.key ? without(x, op) : [x]));
		return ok;
	}

	/** This page, for the order of its presses: the server keeps the later press for each field ("<page>:<n>"). */
	#page = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

	/** One save. Resolves to false when it failed (the error says so); never rejects. */
	async #save(op: BoardOp, order: string): Promise<boolean> {
		let ok = false;
		try {
			const r = await fetch(this.#api, {
				method: 'POST',
				headers: { 'content-type': 'application/json', accept: 'application/json', 'x-board-order': order },
				body: JSON.stringify(op)
			});
			const body = await r.json().catch(() => null);
			const got = r.ok ? asState(body) : null;
			if (got) {
				if (got.rev >= this.base.rev) this.base = got;
				ok = true;
				if (this.error) this.error = '';
			} else {
				const why = body && typeof body.error === 'string' ? ` (${body.error})` : '';
				this.error = `저장하지 못했습니다${why}. 누른 것은 되돌렸고, 쓰던 글은 칸에 남아 있습니다.`;
			}
		} catch {
			this.error =
				'서버에 닿지 않아 저장하지 못했습니다. 누른 것은 되돌렸고, 쓰던 글은 칸에 남아 다시 보냅니다.';
		}
		return ok;
	}
}
