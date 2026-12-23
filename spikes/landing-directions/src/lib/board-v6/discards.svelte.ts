// Board v6 「버림」, as on the hub's reference pages (hub/Discarded.svelte, refs-audience/RefsJudge.svelte): a study or
// an element whose bucket is 'drop' (its own, or for an element its study's) leaves the 시안 and 요소 tabs, their
// filters and counts, and waits on the 「버린 것」 tab to be brought back. A discard pressed on the board (a bucket
// button, the key 3, the inspector's 모두 버림) is said in a line under the header once it is saved, with 되돌리기.
import { tick } from 'svelte';
import type { BoardStore } from '../board/store.svelte.js';
import type { Bucket } from '../board/types.js';

type Names = (ids: string[]) => { name: string; detail: string };
/** One press of 버림 that was saved: what it discarded, and the bucket each had of its own before (what 되돌리기 puts back). */
export type Discard = {
	n: number;
	ids: string[];
	prev: Record<string, Bucket | undefined>;
	name: string;
	detail: string;
	names: Names;
};

export class Discards {
	/**
	 * The discards pressed here and saved, in the order they were pressed. The line names the last one pressed that is
	 * discarded still (one that failed, or one brought back, leaves the one before it said). One the saved board shows
	 * brought back (here, or in another window) leaves the list: discarded again elsewhere, it is not this page's to undo.
	 */
	saved = $state<Discard[]>([]);
	#n = 0;
	/** The last press before the line was cleared (another tab): a save that answers after that is not said. */
	#cleared = 0;
	#board: BoardStore;
	/**
	 * The bucket each discarded thing had before this page first discarded it. A second press of 버림 on what is already
	 * discarded (하나씩 보기 without "분류하면 다음으로", the key held, a press while the first still saves) finds
	 * 'drop' as its bucket: 되돌리기 must still put back the one from before. Forgotten once the saved board shows it
	 * no longer discarded.
	 */
	#before = new Map<string, Bucket | undefined>();
	/**
	 * When the saved board says this page last discarded each thing (its `bt`, which every bucket save moves, a second
	 * 버림 on it too). The saved board showing another time means it was brought back and discarded again elsewhere
	 * between two readings: not this page's to undo.
	 */
	#ours = new Map<string, string | undefined>();
	/** A discard that failed: the board puts back what its leaving the grid moved (the selection). */
	onfail: (ids: string[]) => void = () => {};
	/** Every save of a press of 버림 has answered (after onfail): the board forgets what it moved. */
	onsettled: (ids: string[]) => void = () => {};
	/** Presses of 버림 not settled yet (onsettled not called), by what they discard. */
	#open = new Map<string, number>();
	/** A press of 버림 on `id` has not settled: what its leaving the grid moved may still have to be put back. */
	unsettled(id: string) {
		return (this.#open.get(id) ?? 0) > 0;
	}

	/** `id` was discarded by a press here (its save may still be on its way), not elsewhere. */
	mine(id: string) {
		return this.unsettled(id) || this.#ours.has(id);
	}

	constructor(board: BoardStore) {
		this.#board = board;
		$effect(() => {
			const base = this.#board.base.items;
			// a discard of it this page has not heard back on (another kind of edit of it, a like, says nothing of this)
			const saving = (id: string) =>
				this.#board.pending.some((p) => p.op.op === 'item' && p.op.id === id && p.op.patch.bucket === 'drop');
			// discarded again elsewhere (brought back and discarded between two readings): its own bucket before is not ours
			const elsewhere = (id: string) => this.#ours.has(id) && base[id]?.bt !== this.#ours.get(id);
			const keep = this.saved
				.map((d) => {
					const ids = d.ids.filter((id) => base[id]?.bucket === 'drop' && (saving(id) || !elsewhere(id)));
					return ids.length === d.ids.length ? d : { ...d, ids, ...d.names(ids) };
				})
				.filter((d) => d.ids.length);
			// (after the line's discards are weighed: forgetting our time first would make one discarded elsewhere ours)
			for (const id of this.#before.keys())
				if ((base[id]?.bucket !== 'drop' || elsewhere(id)) && !saving(id)) {
					this.#before.delete(id);
					this.#ours.delete(id);
				}
			if (keep.length !== this.saved.length || keep.some((d, i) => d !== this.saved[i])) this.saved = keep;
		});
	}

	/** The discard the line names: the last pressed with something still discarded on screen. */
	get line(): Discard | null {
		let best: Discard | null = null;
		for (const d of this.saved) {
			if (!d.ids.some((id) => this.#board.item(id).bucket === 'drop')) continue;
			if (!best || d.n > best.n) best = d;
		}
		return best;
	}

	/** The line is for this view only: another tab starts without it. */
	clear() {
		this.saved = [];
		this.#cleared = this.#n;
	}

	/**
	 * Puts `ids` in bucket `b`. For 버림 the line says it once every save has answered (only what was saved and is
	 * discarded on the saved board); a save that failed is rolled back by the store and handed to `onfail`.
	 */
	async set(ids: string[], b: Bucket, name: Names): Promise<boolean> {
		if (b !== 'drop') {
			const oks = await Promise.all(ids.map((id) => this.#board.send({ op: 'item', id, patch: { bucket: b } })));
			return oks.every(Boolean);
		}
		const mine = ++this.#n;
		for (const id of ids) this.#open.set(id, (this.#open.get(id) ?? 0) + 1);
		const before = () => {
			const prev: Record<string, Bucket | undefined> = {};
			for (const id of ids) {
				const own = this.#board.item(id).bucket;
				prev[id] = own === 'drop' && this.#before.has(id) ? this.#before.get(id) : own;
				if (own !== 'drop' || !this.#before.has(id)) this.#before.set(id, prev[id]);
			}
			return prev;
		};
		// What each had before is read from the saved board. A press before its first reading reads it as soon as the
		// reading answers, ahead of this press's own saves (they wait on the same reading and go on after, putting 'drop'
		// on screen); the saves start now all the same, so a full-page link waits for them.
		const reading = this.#board.mode === 'loading' ? this.#board.start().then(before) : undefined;
		const prevNow = reading ? undefined : before();
		const saving = Promise.all(
			ids.map((id) =>
				this.#board.send(
					{ op: 'item', id, patch: { bucket: 'drop' } },
					// when the saved board says this page discarded it: its own save's answer, not a newer reading
					{ saved: (got) => this.#ours.set(id, got.items[id]?.bt) }
				)
			)
		);
		const prev = prevNow ?? (await reading)!;
		const oks = await saving;
		const failed = ids.filter((_, i) => !oks[i]);
		// said once the saved board has it discarded, and not when a later press of it has already been said, nor after the
		// line was cleared (another tab opened since the press)
		const done =
			mine > this.#cleared
				? ids.filter((id, i) => {
						const now = this.#board.base.items[id];
						// (and not discarded again elsewhere since its save: the saved board's time is still this page's)
						// (nor one the saved board had discarded before this page pressed: pressed on the grid drawn before the
						// first reading, it is not this press's to undo)
						return (
							oks[i] &&
							prev[id] !== 'drop' &&
							now?.bucket === 'drop' &&
							this.#ours.get(id) === now.bt &&
							!this.saved.some((d) => d.n > mine && d.ids.includes(id))
						);
					})
				: [];
		if (done.length) {
			// it takes the place of an earlier discard of the same thing
			const rest = this.saved
				.map((d) => {
					const left = d.ids.filter((id) => !done.includes(id));
					return left.length === d.ids.length ? d : { ...d, ids: left, ...d.names(left) };
				})
				.filter((d) => d.ids.length);
			this.saved = [...rest, { n: mine, ids: done, prev, ...name(done), names: name }];
			toUndo();
		}
		for (const id of ids) {
			const n = (this.#open.get(id) ?? 1) - 1;
			if (n > 0) this.#open.set(id, n);
			else this.#open.delete(id);
		}
		if (failed.length) this.onfail(failed);
		this.onsettled(ids);
		return !failed.length;
	}

	/**
	 * 되돌리기: what the line names comes back to the bucket it had before (an element without one follows its study
	 * again). A save that fails discards it again, and the line says it once more.
	 */
	undo(): { ids: string[]; saving: Promise<boolean> } | null {
		const d = this.line;
		if (!d) return null;
		const ids = d.ids.filter((id) => this.#board.item(id).bucket === 'drop');
		const saving = Promise.all(
			ids.map((id) => this.#board.send({ op: 'item', id, patch: { bucket: d.prev[id] && d.prev[id] !== 'drop' ? d.prev[id]! : null } }))
		).then((oks) => {
			if (!oks.every(Boolean)) toUndo();
			return oks.every(Boolean);
		});
		return { ids, saving };
	}
}

/** The keyboard was on a control that has just gone (a bucket button on a card that left, a tile): it goes on to
 * 되돌리기 — unless it has moved to another control meanwhile. */
function toUndo() {
	void tick().then(() => {
		const undo = document.querySelector<HTMLElement>('[data-undo]');
		const at = document.activeElement;
		if (undo && (!at || at === document.body)) undo.focus();
	});
}

let current: Discards | undefined;
let nameOf: (ids: string[]) => { name: string; detail: string } = (ids) => ({ name: ids.join(', '), detail: '' });
/** The board's discards and how it names what was discarded: the verdict panels (Verdict.svelte) press 버림 through them. */
export function useDiscards(d: Discards, names: typeof nameOf) {
	current = d;
	nameOf = names;
}
/** Puts `id` in bucket `b` through the board's discards (else straight to the store). */
export function setBucketOf(board: BoardStore, id: string, b: Bucket | null) {
	if (b && current) return current.set([id], b, nameOf);
	return board.send({ op: 'item', id, patch: { bucket: b } });
}
