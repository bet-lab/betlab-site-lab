// What every part of this site shares: the language of the page, how to reach its pages, and where
// its pictures are. The English version is at /sites/betlab/e1-points/, the Korean one under ko/.
import { getContext, setContext } from 'svelte';
import { asset, resolve } from '$app/paths';
import type { Lang, TopicId } from '#lib/site/topics.js';

export const ROOT = '/sites/betlab/e1-points/';
const KEY = Symbol('e1-points');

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
export const media = (name: string) => file(`sites/betlab/e1-points/media/${name}`);

/** The still picture of an area's place: the small upright one, the wide one, the tall one. */
export const still = (id: TopicId, cut: 'door' | 'wide' | 'tall') => media(`${cut}-${id}.webp`);

/** The name a picture takes while it moves from a door to the head of its area's page. */
export const SCENE = 'e1-scene';

/** The picture of the door that was pressed, until the change of page it asked for. */
let pressed: HTMLElement | null = null;

/** Called when a door is pressed: its picture is the one that travels. */
export const carry = (e: MouseEvent) => {
	if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
	pressed = (e.currentTarget as HTMLElement).querySelector<HTMLElement>('[data-e1-pic]');
};
/** The change of page runs without a transition: nothing travels. */
export const forget = () => {
	pressed = null;
};
/**
 * Called as a transition starts: names the pressed door's picture, and the open area's head stands
 * down for it. The returned call takes the names back, before the next page's picture is taken.
 */
export const depart = () => {
	const pic = pressed;
	pressed = null;
	if (!pic?.isConnected) return () => {};
	const heads = [...document.querySelectorAll<HTMLElement>('[data-e1-hero]')];
	for (const el of heads) el.style.viewTransitionName = 'none';
	pic.style.viewTransitionName = SCENE;
	return () => {
		pic.style.viewTransitionName = '';
		for (const el of heads) el.style.viewTransitionName = '';
	};
};
