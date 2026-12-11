// What every part of this site shares: the language of the page and how to reach its pages.
// The English version is at /sites/betlab/e2-film-v2/, the Korean one under /sites/betlab/e2-film-v2/ko/.
import { getContext, setContext } from 'svelte';
import { resolve } from '$app/paths';
import type { Lang } from '#lib/site/topics.js';

export const ROOT = '/sites/betlab/e2-film-v2/';
const KEY = Symbol('e2-film-v2');

/** `resolve` is typed by the app's own routes; these addresses are built from data. */
const address = resolve as unknown as (path: string) => string;

export type Site = {
	readonly lang: Lang;
	/** The address of a page in the current language ('' is the landing). */
	to: (path?: string) => string;
	/** The page under the root that is open, without the language ('research/', ''). */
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

/** A file of the film (photographs, their data textures, stills). */
export const media = (file: string) => address(`${ROOT}media/${file}`);

export const setSite = (site: Site) => setContext(KEY, site);
export const getSite = () => getContext<Site>(KEY);

/** Where a tool of the lab stands on the Software page (the head line's Software panel links there). */
export const toolId = (name: string) => `tool-${name.toLowerCase()}`;
