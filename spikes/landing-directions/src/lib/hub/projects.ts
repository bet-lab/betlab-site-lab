// The hub's map: the kinds of work (/<kind>/), their projects (/<kind>/<project>/) and each
// project's working pages (/<kind>/<project>/<page>/). It is the one list the hub reads: a page
// listed here is put in the hub's frame (HubShell, by the root layout) and shows in its navigation,
// and the first page of a project is where the project opens. Adding a project or a page is one entry
// here and its route. A page that is not built is left out, and so is a project with no built page,
// so an entry can come before its routes. A study page is never listed: it stays bare.
import type { Component } from 'svelte';
import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
import Type from '@lucide/svelte/icons/type';
import Sparkles from '@lucide/svelte/icons/sparkles';
import Users from '@lucide/svelte/icons/users';
import Palette from '@lucide/svelte/icons/palette';
import { isBuilt } from '#lib/board/data.js';

export type HubPage = {
	/** Route under the project (/<kind>/<project>/<slug>/). */
	slug: string;
	label: string;
	/** One line on what the page is for. */
	about: string;
	icon: Component;
};

export type HubProject = {
	kind: string;
	id: string;
	name: string;
	about: string;
	/** The project's working pages; the first is where the project opens. */
	pages: HubPage[];
};

export type HubKind = {
	id: string;
	name: string;
	projects: HubProject[];
};

const board = { slug: 'board', label: '보드', about: '시안·요소를 고르고 요청한다', icon: LayoutDashboard };

const allKinds: HubKind[] = [
	{
		id: 'sites',
		name: '웹 페이지',
		projects: [
			{
				kind: 'sites',
				id: 'betlab',
				name: 'betlab',
				about: '연구실 홈페이지',
				pages: [
					board,
					{ slug: 'brand', label: '브랜드', about: '워드마크 표준 크기', icon: Type },
					{ slug: 'refs', label: '효과 참고', about: '참고한 사이트의 효과', icon: Sparkles },
					{ slug: 'refs-audience', label: '참고 사이트', about: '독자 셋과 연구소 구성으로 모은 참고 사이트', icon: Users }
				]
			},
			{
				kind: 'sites',
				id: 'dartwork',
				name: 'dartwork',
				about: '회사 홈페이지',
				pages: [
					board,
					{ slug: 'logo', label: '워드마크', about: '워드마크 후보 비교', icon: Type },
					{ slug: 'refs', label: '방향 후보', about: '참고한 사이트의 스타일', icon: Palette }
				]
			}
		]
	}
];

const withBuilt = (p: HubProject): HubProject => ({ ...p, pages: p.pages.filter((g) => isBuilt(p.kind, p.id, g.slug)) });

/** Kinds with at least one project that has a built page; projects and pages likewise. */
export const kinds: HubKind[] = allKinds
	.map((k) => ({ ...k, projects: k.projects.map(withBuilt).filter((p) => p.pages.length > 0) }))
	.filter((k) => k.projects.length > 0);

export const projects: HubProject[] = kinds.flatMap((k) => k.projects);

/** Path of a page from the site's root, without slashes at either end ('sites/betlab/board'). */
export const pathOf = (p: HubProject, g: HubPage = p.pages[0]) => `${p.kind}/${p.id}/${g.slug}`;

export type HubHere = { kind: HubKind; project: HubProject; page: HubPage };

/** The listed page at /<kind>/<project>/<slug>/, if there is one. */
export function hubPageAt(kind: string, id: string, slug: string): HubHere | undefined {
	const k = kinds.find((x) => x.id === kind);
	const project = k?.projects.find((p) => p.id === id);
	const page = project?.pages.find((g) => g.slug === slug);
	return k && project && page ? { kind: k, project, page } : undefined;
}
