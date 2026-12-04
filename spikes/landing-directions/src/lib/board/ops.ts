// Changes the board can make to its state. The same rules run in the preview server
// (serve/board-api.mjs), which validates them and is the source of truth; the page applies them
// locally first (optimistic update) and when no server is reachable (browser storage).
import type { BoardRequest, BoardState, ItemState, TasteVerdict } from './types.js';
import { carried, type SeedCarry } from './merge.js';

export type ItemPatch = Partial<Pick<ItemState, 'like' | 'reasons' | 'note'>> & {
	/** null clears the bucket (board v5: the element follows its study again). */
	bucket?: ItemState['bucket'] | null;
};
export type RequestPatch = Partial<Pick<BoardRequest, 'status' | 'reply' | 'text'>>;
export type TastePatch = Partial<Pick<TasteVerdict, 'verdict' | 'text'>>;

export type BoardOp =
	| { op: 'item'; id: string; patch: ItemPatch; seed?: SeedCarry }
	| { op: 'request.add'; targets: string[]; text: string }
	| { op: 'request.set'; id: string; patch: RequestPatch }
	| { op: 'request.remove'; id: string }
	| { op: 'taste'; id: string; patch: TastePatch }
	| { op: 'taste.add'; text: string };

export const emptyState = (): BoardState => ({ v: 1, rev: 0, items: {}, requests: [], taste: {} });

/** Pure: returns a new state with the op applied. New ids follow the server's rule. */
export function applyOp(s: BoardState, op: BoardOp, now: string): BoardState {
	const rev = s.rev + 1;
	switch (op.op) {
		case 'item': {
			const { bucket, ...rest } = op.patch;
			const next: ItemState = { ...carried(s.items[op.id], op.seed), ...rest, t: now };
			if (bucket === null) delete next.bucket;
			else if (bucket !== undefined) next.bucket = bucket;
			// choosing or clearing the bucket is what `bt` records; a like or a note leaves it alone
			if (bucket !== undefined) next.bt = now;
			return { ...s, rev, items: { ...s.items, [op.id]: next } };
		}
		case 'request.add':
			return {
				...s,
				rev,
				requests: [
					...s.requests,
					// a target named twice is one target (the server refuses such a request outright)
					{ id: `r${rev}`, t: now, targets: [...new Set(op.targets)], text: op.text, status: 'open' }
				]
			};
		case 'request.set':
			return {
				...s,
				rev,
				requests: s.requests.map((r) => (r.id === op.id ? { ...r, ...op.patch } : r))
			};
		case 'request.remove':
			return { ...s, rev, requests: s.requests.filter((r) => r.id !== op.id) };
		case 'taste':
			return { ...s, rev, taste: { ...s.taste, [op.id]: { ...s.taste[op.id], ...op.patch, t: now } } };
		case 'taste.add': {
			const n = Object.keys(s.taste)
				.filter((k) => k.startsWith('own-'))
				.reduce((m, k) => Math.max(m, Number(k.slice(4)) || 0), 0);
			return { ...s, rev, taste: { ...s.taste, [`own-${n + 1}`]: { text: op.text, t: now } } };
		}
	}
}

/** Accepts only something shaped like BoardState (from the server or browser storage). */
const isRecord = (x: unknown): x is Record<string, unknown> =>
	typeof x === 'object' && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const strings = (x: unknown) => Array.isArray(x) && x.every(isStr);
/** A list of strings in which none comes twice (request targets: the pages key their chips by them). */
const distinct = (x: unknown) => strings(x) && new Set(x as string[]).size === (x as string[]).length;
/** A field this page knows is either absent or of its kind. Keys it does not know are left alone. */
const opt = (o: Record<string, unknown>, k: string, ok: (v: unknown) => boolean) => o[k] === undefined || ok(o[k]);
const oneOf = (list: readonly string[]) => (v: unknown) => isStr(v) && list.includes(v);

const wholeItem = (x: unknown) =>
	isRecord(x) &&
	opt(x, 'bucket', oneOf(['landing', 'element', 'drop', 'undecided'])) &&
	opt(x, 'like', (v) => v === -1 || v === 0 || v === 1) &&
	opt(x, 'reasons', strings) &&
	opt(x, 'note', isStr) &&
	opt(x, 't', isStr) &&
	opt(x, 'bt', isStr);
const wholeRequest = (x: unknown) =>
	isRecord(x) &&
	isStr(x.id) &&
	/^r\d{1,9}$/.test(x.id) &&
	isStr(x.t) &&
	distinct(x.targets) &&
	isStr(x.text) &&
	oneOf(['open', 'doing', 'done'])(x.status) &&
	opt(x, 'reply', isStr);
const wholeTaste = (x: unknown) =>
	isRecord(x) && opt(x, 'verdict', oneOf(['yes', 'no', 'edit'])) && opt(x, 'text', isStr) && opt(x, 't', isStr);

/**
 * A stored state that is whole enough to be shown, changed and written back: version 1, a usable
 * `rev`, and entries, requests and taste verdicts whose known fields are of their kind (requests
 * with distinct ids, each naming a target once). Anything else — another version, a copy damaged
 * in part — gives undefined and must not be written over: `asState` fills a damaged part with an
 * empty one, a damaged request breaks the page that lists it, and saving either loses or hardens
 * the damage. Keys this page does not know are kept as they are. The preview server holds its
 * file to the same rule (serve/board-api.mjs, `whole`).
 */
export function wholeState(x: unknown): BoardState | undefined {
	if (!isRecord(x) || x.v !== 1 || !Number.isSafeInteger(x.rev) || (x.rev as number) < 0) return undefined;
	const all = (v: unknown, ok: (e: unknown) => boolean) => v === undefined || (isRecord(v) && Object.values(v).every(ok));
	if (!all(x.items, wholeItem) || !all(x.taste, wholeTaste)) return undefined;
	if (x.requests !== undefined) {
		if (!Array.isArray(x.requests) || !x.requests.every(wholeRequest)) return undefined;
		if (new Set(x.requests.map((r) => r.id)).size !== x.requests.length) return undefined;
	}
	return { items: {}, requests: [], taste: {}, ...x } as unknown as BoardState;
}

export function asState(x: unknown): BoardState | null {
	if (typeof x !== 'object' || x === null) return null;
	const s = x as Partial<BoardState>;
	if (s.v !== 1 || typeof s.rev !== 'number') return null;
	return {
		v: 1,
		rev: s.rev,
		items: s.items ?? {},
		requests: Array.isArray(s.requests) ? s.requests : [],
		taste: s.taste ?? {}
	};
}
