// What every part of the site shares: the language of the page and how to reach its pages.
// The English version is at /sites/betlab/e3-strata-v2/, the Korean one under /sites/betlab/e3-strata-v2/ko/.
import { getContext, setContext } from 'svelte';
import { resolve } from '$app/paths';
import type { Lang } from '#lib/site/topics.js';

export const ROOT = '/sites/betlab/e3-strata-v2/';
const KEY = Symbol('site');

/** `resolve` is typed by the app's own routes; these addresses are built from data. */
const address = resolve as unknown as (path: string) => string;

export type Site = {
	readonly lang: Lang;
	/** The address of a page of the study in the current language ('' is the landing). */
	to: (path?: string) => string;
	/** The page under the study's root that is open, without the language ('research/', ''). */
	readonly path: string;
	/** The query of the open address ('?area=…', or ''). */
	readonly search: string;
	/** The query the other language's link keeps: the open one without the landing's trials, which
	 *  stay on the landing they were given to (an area chosen on Publications goes along). */
	readonly langSearch: string;
};

/** the landing's trial versions of a scene (`?geo=`, `?ai=`), read on the landing only */
export const TRIALS = ['geo', 'ai'] as const;

/** a query without the landing's trials */
export const withoutTrials = (search: string) => {
	const q = new URLSearchParams(search);
	for (const k of TRIALS) q.delete(k);
	const s = q.toString();
	return s ? `?${s}` : '';
};

/** The language and the page of an address inside the study. */
export const read = (pathname: string): { lang: Lang; path: string } => {
	const at = pathname.indexOf(ROOT);
	const rest = at < 0 ? '' : pathname.slice(at + ROOT.length);
	const ko = rest === 'ko' || rest.startsWith('ko/');
	return { lang: ko ? 'ko' : 'en', path: ko ? rest.slice(3) : rest };
};

export const addressOf = (lang: Lang, path = '') => address(`${ROOT}${lang === 'ko' ? 'ko/' : ''}${path}`);

/**
 * Makes a place where the next Tab goes on from, as the router does after a navigation: the place
 * takes the focus for a moment and gives it up again, so no part of a page ever takes the focus
 * itself (a click on its words would then send Tab back to the part's start).
 */
export const startFrom = (place: HTMLElement) => {
	const kept = place.getAttribute('tabindex');
	place.setAttribute('tabindex', '-1');
	place.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
	if (kept === null) place.removeAttribute('tabindex');
	else place.setAttribute('tabindex', kept);
};

/** Where a tool of the lab stands on the Software page (the head line's Software panel links there). */
export const toolId = (name: string) => `tool-${name.toLowerCase()}`;

export const setSite = (site: Site) => setContext(KEY, site);
export const getSite = () => getContext<Site>(KEY);
