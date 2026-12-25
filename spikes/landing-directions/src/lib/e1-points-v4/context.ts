// What every part of this site shares: the language of the page, how to reach its pages, and where
// its pictures are. The English version is at /sites/betlab/e1-points-v4/, the Korean one under ko/.
import { getContext, setContext } from 'svelte';
import { asset, resolve } from '$app/paths';
import type { Lang, TopicId } from '#lib/site/topics.js';

export const ROOT = '/sites/betlab/e1-points-v4/';
const KEY = Symbol('e1-points-v4');

/** `resolve` is typed by the app's own routes; these addresses are built from data. */
const address = resolve as unknown as (path: string) => string;

export type Site = {
	readonly lang: Lang;
	/** The address of a page of the site in the current language ('' is the landing), with the given terms as its query. */
	to: (path?: string, terms?: Record<string, string>) => string;
	/** The page under the site's root that is open, without the language ('research/', ''). */
	readonly path: string;
	/** The query of the open address ('?area=…', or ''), which the other language's link keeps — less a key that
	 *  picks nothing any more (`prob`). */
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

/** A file of the site's pictures: one that E1 v2 shows, or (`v4/` before its name) one that came with this version. */
export const media = (name: string) => file(`sites/betlab/${name.startsWith('v4/') ? 'e1-points-v4/media/' + name.slice(3) : 'e1-points-v2/media/' + name}`);

/** The window that takes the phone's form of the stage and of an area's head (their tall stills, views and words): a
 *  narrow one held upright, and any narrower than 560px. A small window held on its side (a phone turned, 568 × 320
 *  and wider) is low and wide, and takes the wide form, as a larger one does — the tall form there would leave the
 *  pictures' work outside it and cut the words. Below 560px the wide form's five doors at the end are too narrow for
 *  their names. The CSS that follows the same form writes this query out (Hero.svelte). */
export const PHONE = '(max-width: 559px), (max-width: 700px) and (orientation: portrait)';

/** The areas whose page has stills of its own at its head on a wide window: it has a view of its own there (places.ts
 *  `head`), or its work stands elsewhere in that lower picture (the fall). They have one for `FOLD` too. */
const HEADS: readonly TopicId[] = ['probabilistic', 'exergy', 'renewable', 'environment'];

/** About as wide as it is high: a foldable opened, a tablet held upright. The places set themselves out anew there
 *  (their houses closer together, a fall further to the right), so an area's head has a still of its own for it. */
export const SQUARE = '(max-aspect-ratio: 5/4)';
/** Of those, the ones a little wider than high (a foldable opened): the head is a good deal wider than high there, its
 *  picture smaller than on one held upright, and the place set out for it. */
export const FOLD = '(min-aspect-ratio: 1/1) and (max-aspect-ratio: 5/4)';

/**
 * The still picture of an area's place, taken from the place itself at its moment (places.ts): the small upright one,
 * the wide one, the tall one; for the head of the area's page (`head`) also a square one, and one for `FOLD`.
 */
export const still = (id: TopicId, cut: 'door' | 'wide' | 'tall' | 'square' | 'fold', head = false) => {
	const own = HEADS.includes(id);
	if (cut === 'fold' && !own) cut = 'square';
	return media(`v4/${cut === 'square' || cut === 'fold' || (head && cut === 'wide' && own) ? 'head-' : ''}${cut}-${id}.webp`);
};

/** Where a tool of the lab stands on the Software page (the head line's Software panel links there). */
export const toolId = (name: string) => `tool-${name.toLowerCase()}`;

// A place the page was taken to can slip while the web fonts are on their way: once they are in, the rows above it wrap
// anew. The engine makes up for such rows by itself, but WebKit goes too far. So the page is held at the place without
// that, and taken there once more when the fonts are in — unless the reader has gone on meanwhile: the page has
// scrolled, by whatever means, or a move is counted (below).
let held: AbortController | undefined;
/** Takes the page to a place (`seek`) and holds it there while the web fonts are on their way. */
export const hold = (seek: () => void) => {
	held?.abort();
	const mine = (held = new AbortController());
	const { style } = document.documentElement;
	style.overflowAnchor = 'none';
	mine.signal.addEventListener('abort', () => (style.overflowAnchor = ''));
	seek();
	const y = scrollY;
	const look = () => {
		// a page the fonts have made shorter may have been brought up to its end, which is no reader's scroll
		const end = document.documentElement.scrollHeight - innerHeight;
		if (Math.abs(scrollY - Math.min(y, end)) >= 1) mine.abort();
	};
	addEventListener('scroll', look, { passive: true, signal: mine.signal });
	void document.fonts.ready.then(() => {
		if (mine.signal.aborted) return;
		mine.abort();
		seek();
	});
};

// Every move the reader makes counts here: a press of a link (Shell), a step back or forward, a choice
// that changes the page (an area of the publications, a group of the people). A press that waits for its
// page acts only if no move came after it.
let moves = 0;
/** Counts a move and returns its number. A place that is held (above) is let go. */
export const moved = () => {
	held?.abort();
	// While a page opened at a part of it still loads, WebKit goes back to that part whenever the page is laid out anew,
	// over the place the move leads to. Any scroll that is asked for ends that: here, to where the page stands.
	scrollTo(scrollX, scrollY);
	return ++moves;
};
/** Whether the move numbered `n` is still the last one. */
export const lastMove = (n: number) => n === moves;

/** The name a picture takes while it moves from a door to the head of its area's page. */
export const SCENE = 'e1v4-scene';

// What a door's picture does when its link is pressed, where it has something to do (`onCarry`).
const acts = new WeakMap<HTMLElement, () => void>();
/** Has `act` run when the link of this picture is pressed, before the page leaves: a door that is drawn live takes what
 *  it shows into its picture, so that the picture that travels is the one the reader pressed. */
export const onCarry = (pic: HTMLElement, act: () => void) => void acts.set(pic, act);

// The picture of the door that was pressed, and where its link leads. It only takes the name once a
// transition to that place really starts (depart); a press that goes nowhere new (the area whose page is
// open), or a way somewhere else that comes first (a step back), leaves every name as it was.
let from: { pic: HTMLElement; to: string } | null = null;
const placeOf = (url: URL) => url.pathname + url.search;

/**
 * Called by Shell when it takes a press on a link, before the way starts: a door's picture is the one
 * that travels, or that of the stage the link stands on (open/Opened.svelte); a link without either names none. (A
 * handler on the door itself could run only after the way has reached its transition, as the browser may finish Shell's
 * first steps in between.)
 */
export const carry = (a: HTMLAnchorElement) => {
	const pic = a.querySelector<HTMLElement>('[data-e1v4-pic]') ?? a.closest('[data-e1v4-stage]')?.querySelector<HTMLElement>('[data-e1v4-pic]');
	from = pic ? { pic, to: placeOf(new URL(a.href)) } : null;
	if (pic) acts.get(pic)?.();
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
	const heads = [...document.querySelectorAll<HTMLElement>('[data-e1v4-hero]')];
	for (const el of heads) el.style.viewTransitionName = 'none';
	pic.style.viewTransitionName = SCENE;
	return () => {
		pic.style.viewTransitionName = '';
		for (const el of heads) el.style.viewTransitionName = '';
	};
};

// The way from one page to the next, while it runs (Shell).
let way: Promise<void> | null = null;
/** Shell tells that one page gives way to the next, until `done`. */
export const giveWay = (done: Promise<unknown>) => {
	const mine: Promise<void> = done.then(
		() => {},
		() => {}
	);
	way = mine;
	void mine.then(() => {
		if (way === mine) way = null;
	});
};
/** Once the page stands: at once, where none is giving way. The head of an area's page starts its picture only then:
 *  the start takes the browser long enough for the picture that travels there to stop on its way. */
export const arrived = () => way ?? Promise.resolve();
