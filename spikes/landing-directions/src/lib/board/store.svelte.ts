// Board state on the page. With the preview server (/api/board) the server is the source of
// truth: every change is applied locally at once, sent, and replaced by the server's answer (or
// rolled back on failure); the page re-reads every 8 s and when the tab becomes visible, so
// answers the assistant writes with curl show up. Without a server (dev server, static hosting)
// the state lives in this browser's storage only.
import { seed } from './seed.js';
import { seedCarry, withSeed } from './merge.js';
import { applyOp, asState, emptyState, wholeState, type BoardOp } from './ops.js';
import type { BoardState, ItemState } from './types.js';

const API = './api/board';
const LOCAL_KEY = 'betlab-board-v1';
const POLL_MS = 8000;
const UNREADABLE = '이 브라우저에 저장된 보드를 읽지 못했습니다(읽기 실패이거나 손상됨). 덮어쓰지 않도록 저장하지 않습니다.';

type Pending = { key: number; op: BoardOp };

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
	/** `api` is the API path relative to the page; a board on a deeper route passes e.g. '../api/board'. */
	constructor(api = API) {
		this.#api = api;
	}
	#timer: ReturnType<typeof setInterval> | undefined;

	/** Seed verdicts overlaid with the saved state; the later word of the owner wins (see withSeed). */
	item(id: string): ItemState {
		return withSeed(seed[id], this.state.items[id]);
	}

	#started: Promise<void> | undefined;
	start(): Promise<void> {
		this.#started ??= this.#start();
		return this.#started;
	}
	async #start() {
		const got = await this.#fetch();
		if (got) {
			this.mode = 'server';
			this.base = got;
			this.#timer = setInterval(this.#onFocus, POLL_MS);
			document.addEventListener('visibilitychange', this.#onVisible);
			window.addEventListener('focus', this.#onFocus);
		} else {
			this.mode = 'local';
			const stored = this.#stored();
			this.base = stored ?? emptyState();
			if (stored === undefined) this.error = UNREADABLE;
			window.addEventListener('storage', this.#onStorage);
		}
	}

	stop() {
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
		if (e.key !== LOCAL_KEY) return;
		// what cannot be read does not blank the board: the last state read stays up
		const stored = this.#stored();
		if (stored !== undefined) this.base = stored ?? emptyState();
	};

	async #fetch(): Promise<BoardState | null> {
		try {
			const r = await fetch(this.#api, { cache: 'no-store', headers: { accept: 'application/json' } });
			if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return null;
			return asState(await r.json());
		} catch {
			return null;
		}
	}

	async refresh() {
		if (this.mode !== 'server' || document.visibilityState === 'hidden') return;
		const got = await this.#fetch();
		if (!got) {
			this.error = '서버에 닿지 않습니다. 다시 연결되면 새로 읽습니다.';
			return;
		}
		if (this.error.startsWith('서버에 닿지')) this.error = '';
		if (got.rev >= this.base.rev) this.base = got;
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
			raw = localStorage.getItem(LOCAL_KEY);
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
		// A change to an entry whose seed has a time carries that verdict along; whether it applies
		// is decided where the change is saved, against the entry on file then (see merge.ts).
		if (op.op === 'item') {
			const carry = seedCarry(seed[op.id]);
			if (carry) op = { ...op, seed: carry };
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
			const next = applyOp(stored ?? emptyState(), op, new Date().toISOString());
			try {
				localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
			} catch {
				this.error = '이 브라우저에 저장하지 못했습니다(저장 공간을 쓸 수 없음). 누른 것은 되돌렸습니다.';
				return false;
			}
			this.base = next;
			if (this.error.startsWith('이 브라우저에')) this.error = '';
			return true;
		}
		const p: Pending = { key: this.#nextKey++, op };
		this.pending = [...this.pending, p];
		let ok = false;
		try {
			const r = await fetch(this.#api, {
				method: 'POST',
				headers: { 'content-type': 'application/json', accept: 'application/json' },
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
		this.pending = this.pending.filter((x) => x.key !== p.key);
		return ok;
	}
}
