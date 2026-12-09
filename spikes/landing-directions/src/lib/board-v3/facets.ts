// Board v3: the facet registry. The filter UI, live counts, grouping and the address are all
// generated from `facets`; adding a facet (or an option) here needs no UI code.
import type { BoardStore } from '../board/store.svelte.js';
import { boardElements, project, thumbOf, type BoardEl, type BoardProject } from '../board/studies.js';
import { bucketKo, deviceKo, roleKo, type ItemState } from '../board/types.js';
import { ROOT } from '../board-v2/model.js';

export type FacetOption = {
	/** Stable id, also the value in the address. */
	id: string;
	title: string;
	/** One-line description (shown on hover/focus and in group headers). */
	what?: string;
	/** Thumbnail URL that stands for the option. */
	cover?: string;
};

export type Facet = {
	/** Stable id, also the key in the address (?style=…). */
	id: string;
	title: string;
	/** primary: always visible; more: under "더 보기"; group: only offered as a grouping. */
	place: 'primary' | 'more' | 'group';
	/** How its options are drawn: chips with a cover thumbnail, or text chips. */
	look: 'cover' | 'text';
	options: FacetOption[];
	/** The option ids an element has. */
	of: (e: BoardEl, it: ItemState) => string[];
	/** Offered under 묶기 (only facets where an element has exactly one option). */
	groupable: boolean;
	/** Depends on the owner's verdicts (bucket, rating), not on the catalog. */
	live?: boolean;
};

/**
 * The facets of one project's board: its style families, research themes and studies come from the
 * project (BoardProject.sorting, .data); the uses, devices and verdicts are the same for every project.
 */
export function facetsFor(p: BoardProject): Facet[] {
	const { studies, elementById, boardElements: els } = p.data;
	const { styles, studyStyle, themes } = p.sorting;
	const coverOf = (id: string) => {
		const e = elementById.get(id);
		return e ? thumbOf(e, ROOT) : undefined;
	};
	const styleOptions: FacetOption[] = styles.map((f) => ({ id: f.id, title: f.title, what: f.what, cover: coverOf(f.cover) }));
	// A study that has not been given a family yet still shows up, under its own option.
	if (els.some((e) => !studyStyle[e.study]))
		styleOptions.push({ id: 'other', title: '스타일 미정', what: '스타일 목록에 아직 묶이지 않은 시안.' });

	return [
		{
			id: 'style',
			title: '스타일',
			place: 'primary',
			look: 'cover',
			options: styleOptions,
			of: (e) => [studyStyle[e.study] ?? 'other'],
			groupable: true
		},
		{
			id: 'theme',
			title: '주제',
			place: 'primary',
			look: 'text',
			options: themes.map((t) => ({ id: t.id, title: t.title, what: t.what })),
			of: (e) => [e.topic],
			groupable: true
		},
		{
			id: 'use',
			title: '쓰임',
			place: 'primary',
			look: 'text',
			options: Object.entries(roleKo).map(([id, title]) => ({ id, title })),
			of: (e) => [e.role],
			groupable: true
		},
		{
			id: 'study',
			title: '시안',
			place: 'group',
			look: 'text',
			options: studies.map((s) => ({ id: s.slug, title: s.label, what: s.nameKo })),
			of: (e) => [e.study],
			groupable: true
		},
		{
			id: 'device',
			title: '장치',
			place: 'more',
			look: 'text',
			options: Object.entries(deviceKo).map(([id, title]) => ({ id, title })),
			of: (e) => e.device,
			groupable: false
		},
		{
			id: 'bucket',
			title: '분류',
			place: 'more',
			look: 'text',
			options: [
				...Object.entries(bucketKo).map(([id, title]) => ({ id, title })),
				{ id: 'none', title: '안 고름' }
			],
			of: (_e, it) => [it.bucket ?? 'none'],
			groupable: true,
			live: true
		},
		{
			id: 'rating',
			title: '평가',
			place: 'more',
			look: 'text',
			options: [
				{ id: 'up', title: '좋아요' },
				{ id: 'down', title: '싫어요' },
				{ id: 'none', title: '안 고름' }
			],
			of: (_e, it) => [it.like === 1 ? 'up' : it.like === -1 ? 'down' : 'none'],
			groupable: false,
			live: true
		}
	];
}

/** The facets of the project in use when this module loads (betlab); board v6 makes its own per project. */
export const facets: Facet[] = facetsFor(project);

export const facetById = new Map(facets.map((f) => [f.id, f]));
const optionMaps = new Map(facets.map((f) => [f.id, new Map(f.options.map((o) => [o.id, o]))]));
export const optionOf = (facet: string, id: string) => optionMaps.get(facet)?.get(id);

/** Chosen option ids per facet id; a facet with nothing chosen does not filter. */
export type Choice = Record<string, string[]>;

const lower = (s: string | undefined) => (s ?? '').toLowerCase();

export type Ctx = { board: BoardStore; choice: Choice; q: string };

function matchesSearch(e: BoardEl, it: ItemState, q: string) {
	if (!q) return true;
	return [e.handle, e.title, e.what, e.study, it.note].some((h) => lower(h).includes(q));
}

/** Within a facet options combine with OR, across facets with AND. `skip` leaves one facet out. */
export function matches(e: BoardEl, it: ItemState, choice: Choice, q: string, skip?: string) {
	for (const f of facets) {
		if (f.id === skip) continue;
		const chosen = choice[f.id];
		if (!chosen?.length) continue;
		const has = f.of(e, it);
		if (!has.some((x) => chosen.includes(x))) return false;
	}
	return matchesSearch(e, it, q);
}

export function filterAll({ board, choice, q }: Ctx): BoardEl[] {
	const ql = q.trim().toLowerCase();
	return boardElements.filter((e) => matches(e, board.item(e.id), choice, ql));
}

/** For every facet and option: how many elements it would give with the other facets' choices. */
export function liveCounts({ board, choice, q }: Ctx): Map<string, Map<string, number>> {
	const ql = q.trim().toLowerCase();
	const out = new Map<string, Map<string, number>>();
	const items = boardElements.map((e) => ({ e, it: board.item(e.id) }));
	for (const f of facets) {
		if (f.place === 'group') continue;
		const m = new Map<string, number>(f.options.map((o) => [o.id, 0]));
		for (const { e, it } of items) {
			if (!matches(e, it, choice, ql, f.id)) continue;
			for (const o of new Set(f.of(e, it))) m.set(o, (m.get(o) ?? 0) + 1);
		}
		out.set(f.id, m);
	}
	return out;
}

export const activeChoices = (choice: Choice) =>
	facets.flatMap((f) => (choice[f.id] ?? []).map((o) => ({ facet: f, option: optionOf(f.id, o) ?? { id: o, title: o } })));

export const choiceCount = (choice: Choice, place?: Facet['place']) =>
	facets
		.filter((f) => !place || f.place === place)
		.reduce((n, f) => n + (choice[f.id]?.length ?? 0), 0);

// --- Sorting and grouping ---

export type SortId = 'board' | 'recent' | 'liked' | 'unsorted';
export const sorts: [SortId, string][] = [
	['board', '기본'],
	['recent', '최근 만든 것 먼저'],
	['liked', '좋아요 먼저'],
	['unsorted', '안 고른 것 먼저']
];

export function sortElements(list: BoardEl[], by: SortId, board: BoardStore): BoardEl[] {
	if (by === 'board') return list;
	const idx = new Map(boardElements.map((e, i) => [e.id, i]));
	const key = (e: BoardEl): number => {
		const it = board.item(e.id);
		if (by === 'recent') return -e.round;
		if (by === 'liked') return it.like === 1 ? 0 : it.like === -1 ? 2 : 1;
		return it.bucket ? 1 : 0;
	};
	return [...list].sort((a, b) => key(a) - key(b) || idx.get(a.id)! - idx.get(b.id)!);
}

/** 묶기 choices: every groupable facet, then "없음". */
export const groupings: [string, string][] = [
	...facets.filter((f) => f.groupable).map((f): [string, string] => [f.id, `${f.title}별`]),
	['none', '없음']
];

export type Group = { key: string; option?: FacetOption; items: BoardEl[] };

export function groupBy(list: BoardEl[], facetId: string, board: BoardStore): Group[] {
	const f = facetById.get(facetId);
	if (!f) return [{ key: 'all', items: list }];
	const m = new Map<string, BoardEl[]>();
	for (const e of list) {
		const k = f.of(e, board.item(e.id))[0] ?? 'none';
		m.set(k, [...(m.get(k) ?? []), e]);
	}
	return f.options
		.filter((o) => m.has(o.id))
		.map((o) => ({ key: o.id, option: o, items: m.get(o.id)! }));
}

// --- Address ---

export type V3View = 'library' | 'triage' | 'studies' | 'taste';
export type V3Query = { view: V3View; choice: Choice; q: string; group: string; sort: SortId; sel: string };
export const DEFAULT_GROUP = 'style';

export function readV3(sp: URLSearchParams): V3Query {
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
		view: v === 'triage' || v === 'studies' || v === 'taste' ? v : 'library',
		choice,
		q: sp.get('q') ?? '',
		group: g && groupings.some(([id]) => id === g) ? g : DEFAULT_GROUP,
		sort: sorts.some(([id]) => id === s) ? (s as SortId) : 'board',
		sel: sp.get('sel') ?? ''
	};
}

export function writeV3(q: V3Query): string {
	const sp = new URLSearchParams();
	if (q.view !== 'library') sp.set('v', q.view);
	for (const f of facets) if (q.choice[f.id]?.length) sp.set(f.id, q.choice[f.id].join(','));
	if (q.q.trim()) sp.set('q', q.q.trim());
	if (q.group !== DEFAULT_GROUP) sp.set('g', q.group);
	if (q.sort !== 'board') sp.set('sort', q.sort);
	if (q.sel) sp.set('sel', q.sel);
	// Keep commas readable in shared links.
	const s = sp.toString().replace(/%2C/g, ',');
	return s ? `?${s}` : '';
}
