// The hub's map: the kinds of work (/<kind>/), their projects (/<kind>/<project>/) and each
// project's working pages (/<kind>/<project>/<page>/). It is the one list the hub reads: a page
// listed here is put in the hub's frame (HubShell, by the root layout) and shows in its navigation,
// and the first page of a project is where the project opens. Adding a project or a page is one entry
// here and its route. A page that is not built is left out (projects.ts), and so is a project with no
// built page, so an entry can come before its routes. A study page is never listed: it stays bare.
//
// Plain data with no imports: the root layout reads it on every page to tell a listed page from a
// study, so a study loads nothing more than this.

/** A page's icon in the hub's navigation; projects.ts maps each name to its drawing. */
export type HubIcon = 'board' | 'type' | 'sparkles' | 'users' | 'palette';

export type RegistryPage = {
	/** Route under the project (/<kind>/<project>/<slug>/). */
	slug: string;
	label: string;
	/** One line on what the page is for. */
	about: string;
	icon: HubIcon;
};

export type RegistryProject = {
	id: string;
	name: string;
	about: string;
	/** The project's working pages; the first is where the project opens. */
	pages: RegistryPage[];
};

export type RegistryKind = {
	id: string;
	name: string;
	projects: RegistryProject[];
};

const board: RegistryPage = { slug: 'board', label: '보드', about: '시안·요소를 고르고 요청한다', icon: 'board' };

export const registry: RegistryKind[] = [
	{
		id: 'sites',
		name: '웹 페이지',
		projects: [
			{
				id: 'betlab',
				name: 'betlab',
				about: '연구실 홈페이지',
				pages: [
					board,
					{ slug: 'brand', label: '브랜드', about: '워드마크 표준 크기', icon: 'type' },
					{ slug: 'refs', label: '효과 참고', about: '참고한 사이트의 효과', icon: 'sparkles' },
					{ slug: 'refs-audience', label: '참고 사이트', about: '독자 셋과 연구소 구성으로 모은 참고 사이트', icon: 'users' }
				]
			},
			{
				id: 'dartwork',
				name: 'dartwork',
				about: '회사 홈페이지',
				pages: [
					board,
					{ slug: 'logo', label: '워드마크', about: '워드마크 후보 비교', icon: 'type' },
					{ slug: 'refs', label: '방향 후보', about: '참고한 사이트의 스타일', icon: 'palette' }
				]
			}
		]
	}
];

/** Whether /<kind>/<project>/<slug>/ is a listed page (the hub's frame goes around it). */
export const isListed = (kind: string, project: string, slug: string) =>
	registry.some((k) => k.id === kind && k.projects.some((p) => p.id === project && p.pages.some((g) => g.slug === slug)));
