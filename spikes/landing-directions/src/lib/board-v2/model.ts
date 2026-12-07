// The board's URL state, groups and keyboard helpers (first written for board v2; the board of
// board-v6/ uses them). The saved state is in board/ (store, ops, types, catalog).
import { emptyFilters, matchElement, type Filters } from '../board/filters.js';
import type { BoardStore } from '../board/store.svelte.js';
import { studies, type BoardEl } from '../board/studies.js';
import { bucketKo, type Bucket, type ItemState } from '../board/types.js';

export type V2View = 'library' | 'triage' | 'studies' | 'taste';
export type GroupBy = 'none' | 'study' | 'bucket';

/** The project's folder (/<kind>/<project>/) seen from its board. */
export const ROOT = '../';

export const bucketOrder: (Bucket | 'none')[] = ['landing', 'element', 'drop', 'undecided', 'none'];
export const bucketKeys: Bucket[] = ['landing', 'element', 'drop', 'undecided'];
export const bucketLabel = (b: Bucket | 'none') => (b === 'none' ? '안 고름' : bucketKo[b]);

const listKeys = ['b', 'like', 'role', 'device', 'topic', 'round'] as const;

export type V2Query = { view: V2View; f: Filters; group: GroupBy; sel: string };

export function readV2(sp: URLSearchParams): V2Query {
	const f = emptyFilters();
	for (const k of listKeys) f[k] = (sp.get(k) ?? '').split(',').filter(Boolean);
	f.q = sp.get('q') ?? '';
	const v = sp.get('v');
	const g = sp.get('g');
	return {
		view: v === 'triage' || v === 'studies' || v === 'taste' ? v : 'library',
		f,
		group: g === 'study' || g === 'bucket' ? g : 'none',
		sel: sp.get('sel') ?? ''
	};
}

export function writeV2(q: V2Query): string {
	const sp = new URLSearchParams();
	if (q.view !== 'library') sp.set('v', q.view);
	for (const k of listKeys) if (q.f[k].length) sp.set(k, q.f[k].join(','));
	if (q.f.q.trim()) sp.set('q', q.f.q.trim());
	if (q.group !== 'none') sp.set('g', q.group);
	if (q.sel) sp.set('sel', q.sel);
	const s = sp.toString();
	return s ? `?${s}` : '';
}

export const filterElements = (board: BoardStore, f: Filters, list: BoardEl[]) =>
	list.filter((e) => matchElement(f, e, board.item(e.id)));

export type Group = { key: string; title: string; sub?: string; items: BoardEl[] };

export function groupElements(board: BoardStore, list: BoardEl[], by: GroupBy): Group[] {
	if (by === 'none') return [{ key: 'all', title: '', items: list }];
	if (by === 'study') {
		const m: Record<string, BoardEl[]> = {};
		for (const e of list) (m[e.study] ??= []).push(e);
		return studies
			.filter((s) => m[s.slug])
			.map((s) => ({ key: s.slug, title: s.label, sub: s.nameKo, items: m[s.slug] }));
	}
	const m: Record<string, BoardEl[]> = {};
	for (const e of list) (m[board.item(e.id).bucket ?? 'none'] ??= []).push(e);
	return bucketOrder
		.filter((b) => m[b])
		.map((b) => ({ key: b, title: bucketLabel(b), items: m[b] }));
}

/** Spoken summary of a tile's marks, for assistive tech. */
export function describe(el: BoardEl, it: ItemState, inBasket: boolean): string {
	const parts = [`${el.handle} ${el.title}`];
	parts.push(it.bucket ? `분류 ${bucketKo[it.bucket]}` : '안 고름');
	if (it.like === 1) parts.push('좋아요');
	if (it.like === -1) parts.push('싫어요');
	if (it.note?.trim()) parts.push('메모 있음');
	if (inBasket) parts.push('요청에 담김');
	return parts.join(', ');
}

/** True when a key press belongs to a text field, a menu or a dialog rather than to the board. */
export function ownedElsewhere(e: KeyboardEvent): boolean {
	const t = e.target as HTMLElement | null;
	if (!t || !t.closest) return false;
	if (t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return true;
	if (t.closest('[data-popover-content]')) return true;
	return !!document.querySelector('dialog[open]');
}

/**
 * The board command a key stands for. Letters and symbols are read from the physical key
 * (`code`), so they also work while a Korean input mode is on.
 */
export type Cmd =
	| { k: 'bucket'; b: Bucket }
	| { k: 'like' }
	| { k: 'dislike' }
	| { k: 'clear' }
	| { k: 'note' }
	| { k: 'basket' }
	| { k: 'search' }
	| { k: 'help' }
	| { k: 'esc' }
	| { k: 'open' }
	| { k: 'move'; dir: 'left' | 'right' | 'up' | 'down'; extend: boolean }
	| { k: 'prev' }
	| { k: 'next' };

export function commandOf(e: KeyboardEvent): Cmd | null {
	if (e.metaKey || e.ctrlKey || e.altKey) return null;
	const c = e.code;
	const digit = /^(Digit|Numpad)([1-4])$/.exec(c);
	if (digit) return { k: 'bucket', b: bucketKeys[Number(digit[2]) - 1] };
	if (c === 'Equal' || c === 'NumpadAdd' || e.key === '+') return { k: 'like' };
	if (c === 'Minus' || c === 'NumpadSubtract' || e.key === '-') return { k: 'dislike' };
	if (c === 'Digit0' || c === 'Numpad0') return { k: 'clear' };
	if (c === 'KeyN') return { k: 'note' };
	if (c === 'KeyR') return { k: 'basket' };
	if (c === 'Slash' && e.shiftKey) return { k: 'help' };
	if (c === 'Slash') return { k: 'search' };
	if (e.key === '?') return { k: 'help' };
	if (e.key === 'Escape') return { k: 'esc' };
	if (e.key === 'Enter' || e.key === ' ') return { k: 'open' };
	if (c === 'KeyJ') return { k: 'next' };
	if (c === 'KeyK') return { k: 'prev' };
	const arrows: Record<string, 'left' | 'right' | 'up' | 'down'> = {
		ArrowLeft: 'left',
		ArrowRight: 'right',
		ArrowUp: 'up',
		ArrowDown: 'down'
	};
	if (arrows[e.key]) return { k: 'move', dir: arrows[e.key], extend: e.shiftKey };
	return null;
}

/** The tile reached from `from` in a direction, by on-screen geometry (works across groups). */
export function neighbour(
	tiles: HTMLElement[],
	from: HTMLElement,
	dir: 'left' | 'right' | 'up' | 'down'
): HTMLElement | undefined {
	const i = tiles.indexOf(from);
	if (dir === 'left') return tiles[i - 1];
	if (dir === 'right') return tiles[i + 1];
	const r = from.getBoundingClientRect();
	const cx = r.left + r.width / 2;
	const rows = tiles.map((t) => ({ t, r: t.getBoundingClientRect() }));
	const cand =
		dir === 'down'
			? rows.filter((x) => x.r.top > r.top + 2)
			: rows.filter((x) => x.r.top < r.top - 2);
	if (cand.length === 0) return undefined;
	const rowTop =
		dir === 'down' ? Math.min(...cand.map((x) => x.r.top)) : Math.max(...cand.map((x) => x.r.top));
	const row = cand.filter((x) => Math.abs(x.r.top - rowTop) < 2);
	row.sort(
		(a, b) => Math.abs(a.r.left + a.r.width / 2 - cx) - Math.abs(b.r.left + b.r.width / 2 - cx)
	);
	return row[0]?.t;
}

export const shortcutList: [string, string][] = [
	['← → ↑ ↓', '옮기기 (Shift와 함께: 여러 개 고르기)'],
	['Enter / Space', '시안에서 크게 보기'],
	['1 2 3 4', '랜딩 · 요소 창고 · 버림 · 미정'],
	['+  −', '좋아요 · 싫어요'],
	['0', '평가 지우기'],
	['N', '메모 쓰기'],
	['R', '요청에 담기 / 빼기'],
	['/', '검색'],
	['Esc', '선택 풀기 (심사에서는 라이브러리로)'],
	['J K', '심사: 다음 · 이전'],
	['?', '이 목록']
];
