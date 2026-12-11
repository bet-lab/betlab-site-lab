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

// Every move the reader makes counts here: a press of a link (Shell), a step back or forward, a choice
// that changes the page (an area of the publications, a group of the people). A press that waits for its
// page acts only if no move came after it.
let moves = 0;
/** Counts a move and returns its number. */
export const moved = () => ++moves;
/** Whether the move numbered `n` is still the last one. */
export const lastMove = (n: number) => n === moves;

/** The name a picture takes while it moves from a door to the head of its area's page. */
export const SCENE = 'e1v2-scene';

// The picture of the door that was pressed, and where its link leads. It only takes the name once a
// transition to that place really starts (depart); a press that goes nowhere new (the area whose page is
// open), or a way somewhere else that comes first (a step back), leaves every name as it was.
let from: { pic: HTMLElement; to: string } | null = null;
const placeOf = (url: URL) => url.pathname + url.search;

/**
 * Called by Shell when it takes a press on a link, before the way starts: a door's picture is the one
 * that travels, a link without one names none. (A handler on the door itself could run only after the
 * way has reached its transition, as the browser may finish Shell's first steps in between.)
 */
export const carry = (a: HTMLAnchorElement) => {
	const pic = a.querySelector<HTMLElement>('[data-e1v2-pic]');
	from = pic ? { pic, to: placeOf(new URL(a.href)) } : null;
};

/** A navigation that does not animate drops the pressed door. */
export const forget = () => {
	from = null;
};

/**
 * Names the pressed door's picture as the one that leaves with this page, if this way goes where the
 * door leads, and the head of an area's
 * page (which holds the name by style) stands down meanwhile. The returned call gives the names back,
 * whether the transition ran, was skipped or failed.
 */
export const depart = (to: URL | undefined) => {
	const pic = from && from.pic.isConnected && to && placeOf(to) === from.to ? from.pic : null;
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
