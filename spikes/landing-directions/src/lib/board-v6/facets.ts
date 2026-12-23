// Board v6 (from v5): the facet registry of v3 with one change — an element without its own bucket takes
// its study's bucket (the "inherited" bucket). Filtering, live counts, grouping, sorting and the
// address are generated from `facets` here, as in v3. The facets are the project's (its style families,
// themes and studies): they are made again when a board of another project starts (useBoard).
import { titleOf } from '../board/families.js';
import type { BoardStore } from '../board/store.svelte.js';
import { boardElements, project, studyBySlug, type BoardEl, type BoardProject } from '../board/studies.js';
import { bucketKo, buckets, unsortedKo, type Bucket, type ItemState } from '../board/types.js';
import { facetsFor, type Choice, type Facet, type FacetOption } from '../board-v3/facets.js';
import { ask, entryOf, finds, type Asked, type Entry } from './find.js';

export type { Choice, Facet, FacetOption };

export const bucketTips: Record<Bucket, string> = {
	landing: '랜딩 페이지 후보로 둡니다.',
	element: '랜딩에는 쓰지 않고 다른 페이지(연구 소개·블로그)에 쓸 부품으로 둡니다.',
	drop: '쓰지 않습니다. 시안·요소 탭에서 빠져 「버린 것」 탭으로 갑니다. 파일은 Claude가 목록을 보여 주고 확인받은 뒤에만 지웁니다.',
	undecided: '봤지만 아직 정하지 못했습니다.'
};

let board: BoardStore | undefined;
/**
 * The page's store (the bucket facet reads the study's bucket through it). The board calls this right
 * after it sets its project (studies.ts useProject), so the facets are made for that project here.
 */
export function useBoard(b: BoardStore) {
	board = b;
	makeFacets(project);
}

export type Effective = { bucket?: Bucket; inherited: boolean };
/** An element's own bucket, else its study's (a revision follows itself, not the original). */
export function effective(b: BoardStore, e: Pick<BoardEl, 'id' | 'study'>): Effective {
	const own = b.item(e.id).bucket;
	if (own) return { bucket: own, inherited: false };
	const st = b.item(e.study).bucket;
	return st ? { bucket: st, inherited: true } : { inherited: false };
}

/** Discarded (버림, its own or its study's): it has left the 시안 and 요소 tabs for the 「버린 것」 tab. */
export const isDropped = (b: BoardStore, e: Pick<BoardEl, 'id' | 'study'>) => effective(b, e).bucket === 'drop';
/** The elements still on the 요소 tab: every one not discarded. */
export const liveElements = (b: BoardStore) => boardElements.filter((e) => !isDropped(b, e));

const bucketFacet: Facet = {
	id: 'bucket',
	title: '분류',
	place: 'more',
	look: 'text',
	options: [
		// 버림 is not a choice here: what is discarded has left the tab for the 「버린 것」 tab.
		...buckets.filter((id) => id !== 'drop').map((id) => ({ id, title: bucketKo[id], what: bucketTips[id] })),
		{ id: 'none', title: unsortedKo, what: '요소도 시안도 아직 분류하지 않았습니다.' }
	],
	of: (e) => [(board && effective(board, e).bucket) || 'none'],
	groupable: true,
	live: true
};

// Live bindings: a module that reads them after the board started (a component drawing, a function
// called) sees the facets of the project on screen.
export let facets: Facet[] = [];
export let facetById = new Map<string, Facet>();
let optionMaps = new Map<string, Map<string, FacetOption>>();
export let groupings: [string, string][] = [];
let madeFor: BoardProject | undefined;
function makeFacets(p: BoardProject) {
	if (p === madeFor) return;
	madeFor = p;
	facets = facetsFor(p, bucketFacet);
	facetById = new Map(facets.map((f) => [f.id, f]));
	optionMaps = new Map(facets.map((f) => [f.id, new Map(f.options.map((o) => [o.id, o]))]));
	groupings = [...facets.filter((f) => f.groupable).map((f): [string, string] => [f.id, `${f.title}별`]), ['none', '없음']];
}
makeFacets(project);
export const optionOf = (facet: string, id: string) => optionMaps.get(facet)?.get(id);

/** What an element is found by, made once: its number, title and words, its study's; and the names on it. (Another
 * project's elements are other objects.) */
const entries = new WeakMap<BoardEl, Entry>();
function entryFor(e: BoardEl): Entry {
	let entry = entries.get(e);
	if (!entry) {
		const st = studyBySlug.get(e.study);
		const named = ['style', 'theme', 'use', 'device'].flatMap((id) => facetById.get(id)?.of(e, {}).map((o) => optionOf(id, o)?.title ?? '') ?? []);
		entry = entryOf({
			text: [e.handle, e.title, e.what, e.study, titleOf(project, e.study), st?.nameKo ?? ''].join('\n'),
			names: [st?.label ?? '', ...named].filter(Boolean)
		});
		entries.set(e, entry);
	}
	return entry;
}
function found(asked: Asked, e: BoardEl, note?: string) {
	const entry = entryFor(e);
	if (!asked.length || finds(asked, entry)) return true;
	if (!note) return false;
	// (what is written on it changes as it is written; a word may stand there and another in its title)
	const own = entryOf({ text: note, names: [] });
	return finds(asked, { text: `${entry.text}\n${own.text}`, names: entry.names, letters: new Set([...entry.letters, ...own.letters]) });
}
export type Ctx = { board: BoardStore; choice: Choice; q: string };

function matches(e: BoardEl, it: ItemState, choice: Choice, skip?: string) {
	for (const f of facets) {
		if (f.id === skip) continue;
		const chosen = choice[f.id];
		if (!chosen?.length) continue;
		if (!f.of(e, it).some((x) => chosen.includes(x))) return false;
	}
	return true;
}

/** The elements the 요소 tab shows (never a discarded one). */
export function filterAll({ board: b, choice, q }: Ctx): BoardEl[] {
	const asked = ask(q);
	return liveElements(b).filter((e) => matches(e, b.item(e.id), choice) && found(asked, e, b.item(e.id).note));
}

export function liveCounts({ board: b, choice, q }: Ctx): Map<string, Map<string, number>> {
	const asked = ask(q);
	const out = new Map<string, Map<string, number>>();
	const items = liveElements(b)
		.map((e) => ({ e, it: b.item(e.id) }))
		.filter(({ e, it }) => found(asked, e, it.note));
	for (const f of facets) {
		if (f.place === 'group') continue;
		const m = new Map<string, number>(f.options.map((o) => [o.id, 0]));
		for (const { e, it } of items) {
			if (!matches(e, it, choice, f.id)) continue;
			for (const o of new Set(f.of(e, it))) m.set(o, (m.get(o) ?? 0) + 1);
		}
		out.set(f.id, m);
	}
	return out;
}

export const choiceCount = (choice: Choice) =>
	facets.filter((f) => f.place !== 'group').reduce((n, f) => n + (choice[f.id]?.length ?? 0), 0);

export type SortId = 'board' | 'recent' | 'liked' | 'unsorted';
export const sorts: [SortId, string][] = [
	['board', '기본'],
	['recent', '최근 만든 것 먼저'],
	['liked', '좋아요 먼저'],
	['unsorted', `${unsortedKo} 먼저`]
];

export function sortElements(list: BoardEl[], by: SortId, b: BoardStore): BoardEl[] {
	if (by === 'board') return list;
	const idx = new Map(boardElements.map((e, i) => [e.id, i]));
	const key = (e: BoardEl): number => {
		const it = b.item(e.id);
		if (by === 'recent') return -e.round;
		if (by === 'liked') return it.like === 1 ? 0 : it.like === -1 ? 2 : 1;
		return effective(b, e).bucket ? 1 : 0;
	};
	return [...list].sort((x, y) => key(x) - key(y) || idx.get(x.id)! - idx.get(y.id)!);
}

export type Group = { key: string; option?: FacetOption; items: BoardEl[] };

export function groupBy(list: BoardEl[], facetId: string, b: BoardStore): Group[] {
	const f = facetById.get(facetId);
	if (!f) return [{ key: 'all', items: list }];
	const m = new Map<string, BoardEl[]>();
	for (const e of list) {
		const k = f.of(e, b.item(e.id))[0] ?? 'none';
		m.set(k, [...(m.get(k) ?? []), e]);
	}
	return f.options.filter((o) => m.has(o.id)).map((o) => ({ key: o.id, option: o, items: m.get(o.id)! }));
}

/** Inside a group, the runs of one study each (for starting every study on its own row). */
export function studyRuns(items: BoardEl[]): { study: string; items: BoardEl[] }[] {
	const out: { study: string; items: BoardEl[] }[] = [];
	for (const e of items) {
		const last = out.at(-1);
		if (last && last.study === e.study) last.items.push(e);
		else out.push({ study: e.study, items: [e] });
	}
	return out;
}

// --- Address ---
export type V5View = 'studies' | 'library' | 'triage' | 'compare' | 'specs' | 'terms' | 'dropped';
/** The address of an element on the board it is on. */
export const elementHref = (id: string) => `?v=library&sel=${encodeURIComponent(id).replaceAll('%3A', ':')}`;

/** What is looked for is in the address, and an address has its length: this many letters, typed or read from one. */
export const LONGEST_FIND = 100;
export type V5Query = { view: V5View; choice: Choice; q: string; group: string; sort: SortId; sel: string };
export const DEFAULT_GROUP = 'style';

export function readV5(sp: URLSearchParams, fallback: V5View = 'studies'): V5Query {
	const choice: Choice = {};
	for (const f of facets) {
		if (f.place === 'group') continue;
		const ids = (sp.get(f.id) ?? '').split(',').filter((x) => optionOf(f.id, x));
		if (ids.length) choice[f.id] = ids;
	}
	const v = sp.get('v');
	const g = sp.get('g');
	const s = sp.get('sort');
	return {
		view: v === 'library' || v === 'triage' || v === 'studies' || v === 'compare' || v === 'specs' || v === 'terms' || v === 'dropped' ? v : fallback,
		choice,
		q: (sp.get('q') ?? '').slice(0, LONGEST_FIND),
		group: g && groupings.some(([id]) => id === g) ? g : DEFAULT_GROUP,
		sort: sorts.some(([id]) => id === s) ? (s as SortId) : 'board',
		sel: sp.get('sel') ?? ''
	};
}

export function writeV5(q: V5Query): string {
	const sp = new URLSearchParams();
	// 시안 too: an address without a tab opens the one last used, so it could not name 시안 to anyone else.
	sp.set('v', q.view);
	for (const f of facets) if (q.choice[f.id]?.length) sp.set(f.id, q.choice[f.id].join(','));
	if (q.q.trim()) sp.set('q', q.q.trim());
	if (q.group !== DEFAULT_GROUP) sp.set('g', q.group);
	if (q.sort !== 'board') sp.set('sort', q.sort);
	if (q.sel) sp.set('sel', q.sel);
	return `?${sp.toString().replace(/%2C/g, ',')}`;
}
