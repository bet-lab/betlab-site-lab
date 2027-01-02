// What every part of this site shares: the language of the page and how to reach its pages.
// The English version is at /sites/betlab/e2-film-v3/, the Korean one under /sites/betlab/e2-film-v3/ko/.
import { getContext, setContext } from 'svelte';
import { resolve } from '$app/paths';
import type { Lang } from '#lib/site/topics.js';

export const ROOT = '/sites/betlab/e2-film-v3/';
const KEY = Symbol('e2-film-v3');

/** `resolve` is typed by the app's own routes; these addresses are built from data. */
const address = resolve as unknown as (path: string) => string;

export type Site = {
	readonly lang: Lang;
	/** The address of a page in the current language ('' is the landing), with the versions and looks the open one asks
	 *  for. The page may have a query or a part of its own ('publications/?area=…', 'software/#datasets'). */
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

/** Whether the open page is the landing, in either language. */
export const onLanding = () => typeof location !== 'undefined' && [ROOT, `${ROOT}ko/`].some((at) => location.pathname.endsWith(at));

const addressOf = (lang: Lang, path = '') => address(`${ROOT}${lang === 'ko' ? 'ko/' : ''}${path}`);

/** What old addresses carry and nothing reads any more. */
const GONE = ['panel', 'open', 'env', 'renew'];
/** The page that is open in another language, its query kept letter for letter — but for those. */
export const sameIn = (lang: Lang, path: string, search: string) => {
	const q = new URLSearchParams(search);
	if (!GONE.some((k) => q.has(k))) return addressOf(lang, path) + search;
	for (const k of GONE) q.delete(k);
	const s = q.toString();
	return addressOf(lang, path) + (s ? `?${s}` : '');
};

/** Where the film's files live. This version borrows them from the one it was copied from
 *  (e2-film-v2); the few it made itself stand in its own folder. */
export const MEDIA_ROOT = '/sites/betlab/e2-film-v2/media/';
/** This version's own files (static/sites/betlab/e2-film-v3/media/, recorded in its MEDIA.md). */
export const OWN_ROOT = '/sites/betlab/e2-film-v3/media/';
/** A name that starts with this is one of this version's own files: a scene whose `stem` starts with
 *  it takes its photograph, film, data textures and stills from OWN_ROOT. */
export const OWN = 'own/';

/** The address's trial versions of the film's scenes (`?prob=`, `?ai=`, `?exergy=`). */
export const TRIALS = ['prob', 'ai', 'exergy'] as const;
/** …and how they are told: whether their stories go with the scroll (film/story.ts), and which chart one of them has (film/scenes/ai-mesh.ts). */
const HOW = ['by', 'graph'] as const;
/** What the site's own links carry on: those, how the film is graded and how the shell is dressed. */
const CARRIED: readonly string[] = [...TRIALS, ...HOW, 'tone', 'box'];
/** The address of a page, with those of them that a query asks for. */
export const withTrials = (lang: Lang, path: string, search: string) => {
	const [, page, own = '', part = ''] = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(path)!;
	const q = new URLSearchParams(own);
	// in the order the address has them, so that a link to the page that is open is its address letter for letter (the
	// same name twice in an address: the pages read the first, and so do the links)
	for (const [k, v] of new URLSearchParams(search)) if (CARRIED.includes(k) && !q.has(k)) q.set(k, v);
	const s = q.toString();
	return addressOf(lang, page) + (s ? `?${s}` : '') + part;
};
/** The trial versions a query asks for and how they are told, as one string (equal strings: the same versions, told alike). */
export const trialsOf = (search: string) => {
	const q = new URLSearchParams(search);
	return [...TRIALS, ...HOW].map((k) => `${k}=${q.get(k) ?? ''}`).join('&');
};

/** A file of the film (photographs, their data textures, stills). */
export const media = (file: string) =>
	address(file.startsWith(OWN) ? `${OWN_ROOT}${file.slice(OWN.length)}` : `${MEDIA_ROOT}${file}`);

export const setSite = (site: Site) => setContext(KEY, site);
export const getSite = () => getContext<Site>(KEY);

/** Where a tool of the lab stands on the Software page (the head line's Software panel links there). */
export const toolId = (name: string) => `tool-${name.toLowerCase()}`;
