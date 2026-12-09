// The hub's map as its frame and switches read it: the registry (registry.ts) with each page's icon
// drawn and the pages that are not built in this build left out. Only the frame imports it, so a
// study page never loads it.
import type { Component } from 'svelte';
import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
import Type from '@lucide/svelte/icons/type';
import Library from '@lucide/svelte/icons/library';
import SwatchBook from '@lucide/svelte/icons/swatch-book';
import { isBuilt } from '#lib/board/data.js';
import { registry, shared, type HubIcon, type RegistryPage } from './registry.js';

const icons: Record<HubIcon, Component> = { board: LayoutDashboard, type: Type, library: Library, swatches: SwatchBook };

export type HubPage = Omit<RegistryPage, 'icon'> & { icon: Component };

export type HubProject = {
	kind: string;
	id: string;
	name: string;
	about: string;
	/** The project's built pages; the first is where the project opens. */
	pages: HubPage[];
	/** The common library's pages built under this project (registry.ts, shared). */
	shared: HubPage[];
};

export type HubKind = {
	id: string;
	name: string;
	projects: HubProject[];
};

/** Kinds with at least one project that has a built page; projects and pages likewise. */
export const kinds: HubKind[] = registry
	.map((k) => ({
		id: k.id,
		name: k.name,
		projects: k.projects
			.map((p) => ({
				kind: k.id,
				id: p.id,
				name: p.name,
				about: p.about,
				pages: p.pages.filter((g) => isBuilt(k.id, p.id, g.slug)).map((g) => ({ ...g, icon: icons[g.icon] })),
				shared: shared.filter((g) => isBuilt(k.id, p.id, g.slug)).map((g) => ({ ...g, icon: icons[g.icon] }))
			}))
			.filter((p) => p.pages.length > 0)
	}))
	.filter((k) => k.projects.length > 0);

export const projects: HubProject[] = kinds.flatMap((k) => k.projects);

/** Path of a page from the site's root, without slashes at either end ('sites/betlab/board'). */
export const pathOf = (p: HubProject, g: HubPage = p.pages[0]) => `${p.kind}/${p.id}/${g.slug}`;

export type HubHere = { kind: HubKind; project: HubProject; page: HubPage };

/** The listed page at /<kind>/<project>/<slug>/, if there is one. */
export function hubPageAt(kind: string, id: string, slug: string): HubHere | undefined {
	const k = kinds.find((x) => x.id === kind);
	const project = k?.projects.find((p) => p.id === id);
	const page = project?.pages.find((g) => g.slug === slug) ?? project?.shared.find((g) => g.slug === slug);
	return k && project && page ? { kind: k, project, page } : undefined;
}
