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
			return { ...s, rev, items: { ...s.items, [op.id]: next } };
		}
		case 'request.add':
			return {
				...s,
				rev,
				requests: [
					...s.requests,
					{ id: `r${rev}`, t: now, targets: op.targets, text: op.text, status: 'open' }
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

/**
 * A stored state that is whole enough to be changed and written back: version 1, a usable `rev`,
 * and — where they are present — entries, requests and taste verdicts of the right shape.
 * Anything else (another version, a copy damaged in part) gives undefined and must not be written
 * over: `asState` fills a damaged part with an empty one, and saving that loses what was there.
 * Keys this page does not know are kept as they are. The preview server holds its file to the
 * same rule (serve/board-api.mjs).
 */
export function wholeState(x: unknown): BoardState | undefined {
	if (!isRecord(x) || x.v !== 1 || !Number.isSafeInteger(x.rev) || (x.rev as number) < 0) return undefined;
	const records = (v: unknown) => v === undefined || (isRecord(v) && Object.values(v).every(isRecord));
	if (!records(x.items) || !records(x.taste)) return undefined;
	if (x.requests !== undefined && !(Array.isArray(x.requests) && x.requests.every(isRecord))) return undefined;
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
