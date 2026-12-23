// The facet registry (from board v3). The filter UI, live counts, grouping and the address are all
// generated from it (board-v6/facets.ts); adding a facet (or an option) here needs no UI code.
import { saidOf } from '../board/families.js';
import { thumbOf, type BoardEl, type BoardProject } from '../board/studies.js';
import { deviceKo, roleKo, type ItemState } from '../board/types.js';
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
 * `bucket` is the caller's: whose bucket an element shows is the board's to say.
 */
export function facetsFor(p: BoardProject, bucket: Facet): Facet[] {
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
			// (asked for as it is drawn: the names come with the board, after this)
			options: studies.map((s) => ({ id: s.slug, title: s.label, get what() { return saidOf(p, s.slug); } })),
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
		bucket,
		{
			id: 'rating',
			title: '평가',
			place: 'more',
			look: 'text',
			options: [
				{ id: 'up', title: '좋아요' },
				{ id: 'down', title: '싫어요' },
				{ id: 'none', title: '평가 없음' }
			],
			of: (_e, it) => [it.like === 1 ? 'up' : it.like === -1 ? 'down' : 'none'],
			groupable: false,
			live: true
		}
	];
}

/** Chosen option ids per facet id; a facet with nothing chosen does not filter. */
export type Choice = Record<string, string[]>;
