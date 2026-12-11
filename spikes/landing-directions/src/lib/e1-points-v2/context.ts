// What every part of this site shares: the language of the page, how to reach its pages, and where
// its pictures are. The English version is at /sites/betlab/e1-points-v2/, the Korean one under ko/.
import { getContext, setContext } from 'svelte';
import { asset, resolve } from '$app/paths';
import type { Lang, TopicId } from '#lib/site/topics.js';
import { READINGS, readingOf } from './readings.svelte.js';

export const ROOT = '/sites/betlab/e1-points-v2/';
const KEY = Symbol('e1-points-v2');

/** `resolve` is typed by the app's own routes; these addresses are built from data. */
const address = resolve as unknown as (path: string) => string;

export type Site = {
	readonly lang: Lang;
	/**
	 * The address of a page of the site in the current language ('' is the landing). It keeps the
	 * part of the query that picks the ways of the places, and adds the given terms.
	 */
	to: (path?: string, terms?: Record<string, string>) => string;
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

/**
 * The still picture of an area's place: the small upright one, the wide one, the tall one. A place
 * shown another way than its first has its own (…-probabilistic-act.webp); `head`: the one for the head of
 * the area's page, which some ways show from a view of their own (head-tall-probabilistic-act.webp).
 */
export const still = (id: TopicId, cut: 'door' | 'wide' | 'tall', head = false) => {
	const v = readingOf(id);
	const own = head && cut !== 'door' && !!v && !!READINGS[id]?.heads?.includes(v);
	return media(`${own ? 'head-' : ''}${cut}-${id}${v && v !== READINGS[id]?.first ? `-${v}` : ''}.webp`);
};

/** Whether a wide still of a place keeps its right end where a narrower frame crops it (else its middle). */
export const stillRight = (id: TopicId) => {
	const v = readingOf(id);
	return !!v && !!READINGS[id]?.right?.includes(v);
};

/** Where a tool of the lab stands on the Software page (the head line's Software panel links there). */
export const toolId = (name: string) => `tool-${name.toLowerCase()}`;

/** The name a picture takes while it moves from a door to the head of its area's page. */
export const SCENE = 'e1v2-scene';

// The picture of the door that was pressed. It only takes the name once a transition really starts
// (depart); a press that goes nowhere new (the area whose page is open) leaves every name as it was.
let from: HTMLElement | null = null;

/** Called when a door is pressed: its picture is the one that travels. */
export const carry = (e: MouseEvent) => {
	const plain = !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);
	from = plain ? ((e.currentTarget as HTMLElement).querySelector<HTMLElement>('[data-e1v2-pic]') ?? null) : null;
};

/** A navigation that does not animate drops the pressed door. */
export const forget = () => {
	from = null;
};

/**
 * Names the pressed door's picture as the one that leaves with this page, and the head of an area's
 * page (which holds the name by style) stands down meanwhile. The returned call gives the names back,
 * whether the transition ran, was skipped or failed.
 */
export const depart = () => {
	const pic = from?.isConnected ? from : null;
	from = null;
	if (!pic) return () => {};
	const heads = [...document.querySelectorAll<HTMLElement>('[data-e1v2-hero]')];
	for (const el of heads) el.style.viewTransitionName = 'none';
	pic.style.viewTransitionName = SCENE;
	return () => {
		pic.style.viewTransitionName = '';
		for (const el of heads) el.style.viewTransitionName = '';
	};
};
