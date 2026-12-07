// The hub's map: the kinds of work (/<kind>/) and their projects (/<kind>/<project>/), each with its
// pages. The first screen (/), a kind's page and a project's page read it. A page that is not built
// is left out, and so is a project with no page yet, so an entry can be added before its routes are.
import { isBuilt } from '#lib/board/data.js';
import { betlab } from '#lib/board/projects/betlab.js';
import { dartwork } from '#lib/board/projects/dartwork.js';
import type { BoardProject } from '#lib/board/data.js';

export type HubPage = {
	/** Route under the project (/<kind>/<project>/<slug>/). */
	slug: string;
	label: string;
	/** One line on what the page is for. */
	about: string;
};

export type HubStudy = { slug: string; label: string; name: string; round: number };

export type HubProject = {
	kind: string;
	id: string;
	name: string;
	about: string;
	pages: HubPage[];
	/** The project's studies, newest round first (board order within a round). */
	studies: HubStudy[];
	/** A still of a study, as a path from the project's root; none when the project has no stills. */
	still?: (slug: string) => string;
};

export type HubKind = {
	id: string;
	name: string;
	about: string;
	projects: HubProject[];
};

/** A board project's studies for the hub, newest round first. */
const studiesOf = (p: BoardProject): HubStudy[] =>
	p.data.studies
		.map((s, i) => ({ s, i }))
		.sort((a, b) => b.s.round - a.s.round || a.i - b.i)
		.map(({ s }) => ({ slug: s.slug, label: s.label, name: s.nameKo.split(' — ')[0], round: s.round }));

const allKinds: HubKind[] = [
	{
		id: 'sites',
		name: '웹 페이지',
		about: 'Svelte로 짓는 홈페이지 시안',
		projects: [
			{
				kind: 'sites',
				id: 'betlab',
				name: 'betlab',
				about: '연구실 홈페이지',
				// The board is the project's one screen (its tabs took in the earlier list, comparison
				// and spec pages); the others are working pages of their own.
				pages: [
					{ slug: 'board', label: '보드 열기', about: '시안·요소를 고르고 요청한다' },
					{ slug: 'brand', label: '브랜드', about: '워드마크 표준 크기' },
					{ slug: 'refs', label: '효과 참고', about: '참고한 사이트의 효과' },
					{ slug: 'refs-audience', label: '참고 사이트', about: '독자 셋과 연구소 구성으로 모은 참고 사이트를 보고 고른다' }
				],
				studies: studiesOf(betlab),
				still: (slug) => `k/media/${slug}.jpg`
			},
			{
				kind: 'sites',
				id: 'dartwork',
				name: 'dartwork',
				about: '회사 홈페이지',
				pages: [
					{ slug: 'board', label: '보드 열기', about: '시안을 고르고 요청한다' },
					{ slug: 'logo', label: '워드마크', about: '워드마크 후보 비교' },
					{ slug: 'refs', label: '방향 후보', about: '참고한 사이트의 스타일' }
				],
				studies: studiesOf(dartwork)
			}
		]
	}
];

const withBuilt = (p: HubProject): HubProject => ({
	...p,
	pages: p.pages.filter((g) => isBuilt(p.kind, p.id, g.slug)),
	studies: p.studies.filter((s) => isBuilt(p.kind, p.id, s.slug))
});

/** Kinds with at least one project that has a built page; projects and pages likewise. */
export const kinds: HubKind[] = allKinds
	.map((k) => ({ ...k, projects: k.projects.map(withBuilt).filter((p) => p.pages.length > 0) }))
	.filter((k) => k.projects.length > 0);

export const kindById = (id: string) => kinds.find((k) => k.id === id);
export const projectOf = (kind: string, id: string) => kindById(kind)?.projects.find((p) => p.id === id);
