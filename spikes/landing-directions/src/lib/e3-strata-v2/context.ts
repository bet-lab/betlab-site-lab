// What every part of the site shares: the language of the page and how to reach its pages.
// The English version is at /sites/betlab/e3-strata-v2/, the Korean one under /sites/betlab/e3-strata-v2/ko/.
import { getContext, setContext } from 'svelte';
import { resolve } from '$app/paths';
import { TRIAL_LETTERS, type SceneId, type Trial } from './scenes.js';
import type { Lang } from '#lib/site/topics.js';

export const ROOT = '/sites/betlab/e3-strata-v2/';
const KEY = Symbol('site');

/** `resolve` is typed by the app's own routes; these addresses are built from data. */
const address = resolve as unknown as (path: string) => string;

export type Site = {
	readonly lang: Lang;
	/** The address of a page of the study in the current language ('' is the landing), with the trial versions the open
	 *  one asks for. The page may have a query or a part of its own ('publications/?area=…', 'software/#datasets'). */
	to: (path?: string) => string;
	/** The address of a research area's own page. */
	toArea: (slug: string) => string;
	/** The page under the study's root that is open, without the language ('research/', ''). */
	readonly path: string;
	/** The query of the open address ('?area=…', or ''), which the other language's link keeps. */
	readonly search: string;
	/** The trial version of each scene the open address asks for. */
	readonly trials: Partial<Record<SceneId, Trial>>;
	/** What the scenes' stories go by: each by a clock of its own, or (`?by=scroll`) with the reader's scroll, or with it and
	 *  in less of it (`?by=quick`). */
	readonly by: By;
};
export type By = '' | 'scroll' | 'quick';

/** the names a scene's trial version goes by in the address (`?prob=` probability, `?ai=` AI, `?ex=` exergy, `?env=` the
 *  indoor and urban environment; scenes.ts `Trial`), read on the landing and on the areas' pages */
export const TRIALS: Partial<Record<SceneId, string>> = { prob: 'prob', ai: 'ai', exergy: 'ex', env: 'env' };
/** what the site's own links carry on: those, how the shell is dressed (`?box=`, box.svelte.ts), and what the stories go by */
const KEYS = [...Object.values(TRIALS), 'box', 'by'];

const query = (q: URLSearchParams) => {
	const s = q.toString();
	return s ? `?${s}` : '';
};
/** the trials a query asks for, scene by scene */
export const trialsOf = (search: string) => {
	const q = new URLSearchParams(search);
	const out: Partial<Record<SceneId, Trial>> = {};
	for (const [id, key] of Object.entries(TRIALS)) {
		const v = q.get(key);
		if ((TRIAL_LETTERS as readonly string[]).includes(v ?? '')) out[id as SceneId] = v as Trial;
	}
	return out;
};
/** what a query has the scenes' stories go by */
export const byOf = (search: string): By => {
	const by = new URLSearchParams(search).get('by');
	return by === 'scroll' || by === 'quick' ? by : '';
};
/** The language and the page of an address inside the study. */
export const read = (pathname: string): { lang: Lang; path: string } => {
	const at = pathname.indexOf(ROOT);
	const rest = at < 0 ? '' : pathname.slice(at + ROOT.length);
	const ko = rest === 'ko' || rest.startsWith('ko/');
	return { lang: ko ? 'ko' : 'en', path: ko ? rest.slice(3) : rest };
};

export const addressOf = (lang: Lang, path = '') => address(`${ROOT}${lang === 'ko' ? 'ko/' : ''}${path}`);

/** The same, and the trials a query asks for are kept. */
export const withTrials = (lang: Lang, path: string, search: string) => {
	const [, page, own = '', part = ''] = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(path)!;
	const q = new URLSearchParams(own);
	// in the order the address has them, so that a link to the page that is open is its address letter for letter (the
	// same name twice in an address: the pages read the first, and so do the links)
	for (const [k, v] of new URLSearchParams(search)) if (KEYS.includes(k) && !q.has(k)) q.set(k, v);
	return addressOf(lang, page) + query(q) + part;
};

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
