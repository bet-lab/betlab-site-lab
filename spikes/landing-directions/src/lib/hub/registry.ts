// The hub's map: the kinds of work (/<kind>/), their projects (/<kind>/<project>/) and each
// project's working pages (/<kind>/<project>/<page>/). It is the one list the hub reads: a page
// listed here is put in the hub's frame (HubShell, by the root layout) and shows in its navigation,
// and the first page of a project is where the project opens. Adding a project or a page is one entry
// here and its route. A page that is not built is left out (projects.ts), and so is a project with no
// built page, so an entry can come before its routes. A study page is never listed: it stays bare.
//
// Plain data with no imports: the root layout reads it on every page to tell a listed page from a
// study, so a study loads nothing more than this.

/** The hub's own name: at the top of its sidebar and after every working page's title in the
 * browser's tab. */
export const hubName = '웹페이지 제작 허브';

/** A working page's title in the browser's tab: the page, then the hub. */
export const hubTitle = (page: string) => `${page} · ${hubName}`;

/** A page's icon in the hub's navigation; projects.ts maps each name to its drawing. */
export type HubIcon = 'board' | 'type' | 'library' | 'swatches';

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

// The pages every project has, in this order, under these names and at these addresses: the frame
// that is the same from one project to the next. A project says only what each holds for it. A
// collection a project has more of (betlab's effect recordings beside its reference sites) is a tab
// of the page, never a page of its own. A page that fits none of these comes after them.
const standard = {
	board: { slug: 'board', label: '보드', icon: 'board' },
	brand: { slug: 'brand', label: '브랜드', icon: 'type' },
	refs: { slug: 'refs', label: '참고', icon: 'library' }
} as const satisfies Record<string, Omit<RegistryPage, 'about'>>;

/** One of the standard pages, with what it holds in this project. */
const page = (which: keyof typeof standard, about: string): RegistryPage => ({ ...standard[which], about });

export const registry: RegistryKind[] = [
	{
		id: 'sites',
		name: '웹 페이지',
		projects: [
			{
				id: 'betlab',
				name: 'betlab',
				about: '연구실 홈페이지',
				pages: [page('board', '시안·요소를 고르고 요청합니다'), page('brand', '워드마크 표준 크기'), page('refs', '참고 사이트와 효과 녹화')]
			},
			{
				id: 'dartwork',
				name: 'dartwork',
				about: '회사 홈페이지',
				pages: [page('board', '시안을 고르고 요청합니다'), page('brand', '워드마크 후보 비교'), page('refs', '방향 후보로 모은 참고 사이트')]
			},
			{
				id: 'gr-cnu',
				name: 'GR 인재양성',
				about: '사업단 공개 사이트',
				pages: [page('board', '시안을 고르고 요청합니다'), page('brand', '이름 표기와 기준선의 색·서체'), page('refs', '구역별 참고 사이트와 계열 후보')]
			}
		]
	}
];

/**
 * Pages of the common library: the same page and the same material in every project, shown under
 * 공통 in the sidebar whichever project is open. Each stands under every project
 * (/<kind>/<project>/<slug>/, a route for each), so it opens with the project you are in, and what
 * it sends to a project (a request) goes to that one unless another is chosen. A project without the
 * route leaves it out (projects.ts).
 */
export const shared: RegistryPage[] = [{ slug: 'taste', label: '스타일 참고', about: '참고 사이트에서 뽑은 색·서체·요소', icon: 'swatches' }];

/** Whether /<kind>/<project>/<slug>/ is a listed page (the hub's frame goes around it). */
export const isListed = (kind: string, project: string, slug: string) =>
	registry.some(
		(k) =>
			k.id === kind &&
			k.projects.some((p) => p.id === project && (p.pages.some((g) => g.slug === slug) || shared.some((g) => g.slug === slug)))
	);
