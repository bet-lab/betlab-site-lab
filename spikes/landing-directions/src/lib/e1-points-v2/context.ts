// What every part of this site shares: the language of the page, how to reach its pages, and where
// its pictures are. The English version is at /sites/betlab/e1-points-v2/, the Korean one under ko/.
import { getContext, setContext } from 'svelte';
import { asset, resolve } from '$app/paths';
import type { Lang, TopicId } from '#lib/site/topics.js';

export const ROOT = '/sites/betlab/e1-points-v2/';
const KEY = Symbol('e1-points-v2');

/** `resolve` is typed by the app's own routes; these addresses are built from data. */
const address = resolve as unknown as (path: string) => string;

export type Site = {
	readonly lang: Lang;
	/** The address of a page of the site in the current language ('' is the landing). */
	to: (path?: string) => string;
	/** The page under the site's root that is open, without the language ('research/', ''). */
	readonly path: string;
	/** The query of the open address ('?area=…', or ''), which the other language's link keeps. */
	readonly search: string;
};

/** The language and the page of an address inside the site. */
export const read = (pathname: string): { lang: Lang; path: string } => {
	const at = pathname.indexOf(ROOT);
	const rest = at < 0 ? '' : pathname.slice(at + ROOT.length);
	const ko = rest === 'ko' || rest.startsWith('ko/');
	return { lang: ko ? 'ko' : 'en', path: ko ? rest.slice(3) : rest };
};

export const addressOf = (lang: Lang, path = '') => address(`${ROOT}${lang === 'ko' ? 'ko/' : ''}${path}`);

export const setSite = (site: Site) => setContext(KEY, site);
export const getSite = () => getContext<Site>(KEY);

/** `asset` is typed by the files of the checkout; the pictures are not in the repository. */
const file = asset as unknown as (path: string) => string;

/** A file of the site's pictures. */
export const media = (name: string) => file(`sites/betlab/e1-points-v2/media/${name}`);

/** The still picture of an area's place: the small upright one, the wide one, the tall one. */
export const still = (id: TopicId, cut: 'door' | 'wide' | 'tall') => media(`${cut}-${id}.webp`);

/** The name a picture takes while it moves from a door to the head of its area's page. */
export const SCENE = 'e1v2-scene';

/** Called when a door is pressed: its picture is the one that travels. */
export const carry = (e: MouseEvent) => {
	if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
	const door = e.currentTarget as HTMLElement;
	const pic = door.querySelector<HTMLElement>('[data-e1v2-pic]');
	if (!pic) return;
	for (const el of document.querySelectorAll<HTMLElement>('[data-e1v2-hero]')) el.style.viewTransitionName = 'none';
	for (const el of document.querySelectorAll<HTMLElement>('[data-e1v2-pic]')) el.style.viewTransitionName = '';
	pic.style.viewTransitionName = SCENE;
};
