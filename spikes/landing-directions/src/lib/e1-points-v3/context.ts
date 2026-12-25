// What every part of this site shares: the language of the page, how to reach its pages, and where
// its pictures are. The English version is at /sites/betlab/e1-points-v3/, the Korean one under ko/.
import { getContext, setContext } from 'svelte';
import { asset, resolve } from '$app/paths';
import type { Lang, TopicId } from '#lib/site/topics.js';

export const ROOT = '/sites/betlab/e1-points-v3/';
const KEY = Symbol('e1-points-v3');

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

/** A file of the site's pictures: the ones E1 v2 shows (this version adds none of its own). */
export const media = (name: string) => file(`sites/betlab/e1-points-v2/media/${name}`);

/** The window that takes the phone's form of the stage and of an area's head (their tall stills, views and words): a
 *  narrow one held upright, and any narrower than 560px. A small window held on its side (a phone turned, 568 × 320
 *  and wider) is low and wide, and takes the wide form, as a larger one does — the tall form there would leave the
 *  pictures' work outside it and cut the words. Below 560px the wide form's five doors at the end are too narrow for
 *  their names. The CSS that follows the same form writes this query out (Hero.svelte). */
export const PHONE = '(max-width: 559px), (max-width: 700px) and (orientation: portrait)';

/** A share of a wide still's width: where its place's chart starts and where its futures end. */
export type Span = readonly [number, number];

/** The places whose wide stills hold a chart, and the share of a still's width it spans on the landing's stand and
 *  at the head of the area's page (as the stills show it, the faint futures included). A wide still of one
 *  is cropped to keep its chart whole where the frame allows, and where it does not, its far end (the futures)
 *  before its start, whatever the frame's shape. Such a place has a view of its own at the head of its page
 *  (places.ts `head`), and stills of its own there. */
const CHARTS: Partial<Record<TopicId, { stage: Span; head: Span; top: number }>> = {
	// (the chart stands in the upper third of the stills: 0.12–0.325 of a wide one's height, 0.12–0.24 of a tall
	// one's; `top` centres it in the least share of a wide still the plain landing shows — 0.233, a frame 82vh high
	// at 2560×400 — and keeps it whole in every larger share)
	probabilistic: { stage: [0.087, 0.913], head: [0.425, 0.959], top: 0.138 }
};

/** The span of the chart in a wide still of a place, if it holds one. */
export const spanOf = (id: TopicId, head = false): Span | undefined => CHARTS[id]?.[head ? 'head' : 'stage'];

/** Where a still of a place (wide or tall) is cut when a frame takes less of its height (an object-position): about
 *  its middle, or near its top where its chart stands there — so that a low frame keeps the chart whole. */
export const stillY = (id: TopicId) => `50% ${(CHARTS[id]?.top ?? 0.5) * 100}%`;

/** A place drawn here otherwise than on E1 v2, whose stills (in the same folder) carry a name of their own: the
 *  environment's moving wind (wide-environment-d.webp), where E1 v2 has its storm. */
const OWN: Partial<Record<TopicId, string>> = { environment: '-d' };

/**
 * The still picture of an area's place: the small upright one, the wide one, the tall one. `head`: the one for the
 * head of the area's page, which a place with a chart shows from a view of its own (head-wide-probabilistic.webp).
 */
export const still = (id: TopicId, cut: 'door' | 'wide' | 'tall', head = false) =>
	media(`${head && cut !== 'door' && CHARTS[id] ? 'head-' : ''}${cut}-${id}${OWN[id] ?? ''}.webp`);

/** The shape of every wide still (1920 × 1056). */
export const WIDE = 1920 / 1056;

/** Where a wide still that holds a chart stands in a frame of this size: how far its left part is cut off (px), and
 *  the least that can be — its far end kept, and the frame still covered. */
const stillAt = (s: Span, box: { w: number; h: number }) => {
	// the still as cover draws it (as wide as the frame or as tall, whichever is more), moved as little from its
	// middle as keeps the chart whole, and where it cannot, so far that its far end stays
	const iw = Math.max(box.w, box.h * WIDE), least = Math.max(0, s[1] * iw - box.w);
	return { x: Math.max(least, Math.min((iw - box.w) / 2, s[0] * iw)), least };
};

/** The object-position of a wide still of a place in a frame of this size ('' for its middle); `nudge`: px the
 *  picture moves right, as the dots' view does where its chart keeps clear of the words (frameOf; never more than
 *  `stillSlack` gives). */
export const stillCrop = (id: TopicId, head: boolean, box: { w: number; h: number }, nudge = 0) => {
	const s = spanOf(id, head);
	if (!s) return '';
	const a = stillAt(s, box);
	return `${(-Math.max(a.least, a.x - nudge)).toFixed(1)}px 50%`;
};

/** Where the whole wide still of a place's stage lies in a frame of this size (px from the frame's corner), as
 *  `stillCrop` places it with no nudge — for a view that goes further than the crop can follow (Stage `far`),
 *  which draws the still uncut there and moves it, so that what the crop would leave out comes in with it. */
export const stillRect = (id: TopicId, box: { w: number; h: number }) => {
	const iw = Math.max(box.w, box.h * WIDE), ih = iw / WIDE, s = spanOf(id), a = s && stillAt(s, box);
	const x = a ? -Math.max(a.least, a.x) : (box.w - iw) / 2;
	return { x, y: (box.h - ih) / 2, w: iw, h: ih };
};

/** How far right the wide still of a place's stage can move in a frame of this size (0 for one without a chart):
 *  the dots' view moves no further, so that the two stay together. */
export const stillSlack = (id: TopicId, box: { w: number; h: number }) => {
	const s = spanOf(id);
	if (!s) return 0;
	const a = stillAt(s, box);
	return a.x - a.least;
};

/** Where a tool of the lab stands on the Software page (the head line's Software panel links there). */
export const toolId = (name: string) => `tool-${name.toLowerCase()}`;

// A place the page was taken to can slip while the web fonts are on their way: once they are in, the rows above it wrap
// anew. The engine makes up for such rows by itself, but WebKit goes too far. So the page is held at the place without
// that, and taken there once more when the fonts are in — unless the reader has gone on meanwhile: the page has
// scrolled, by whatever means, or a move is counted (below).
/** The place: what takes the page there, whether it still stands there, and what ends the hold. */
let held: { go: () => void; there: () => boolean; end: AbortController } | undefined;
/** Takes the page to a place (`seek`) and holds it there while the web fonts are on their way. */
export const hold = (seek: () => void) => {
	held?.end.abort();
	const end = new AbortController();
	const { style } = document.documentElement;
	style.overflowAnchor = 'none';
	end.signal.addEventListener('abort', () => {
		style.overflowAnchor = '';
		held = undefined;
	});
	let y = 0;
	const go = () => {
		seek();
		y = scrollY;
	};
	// a page the fonts have made shorter may have been brought up to its end, which is no reader's scroll
	const there = () => Math.abs(scrollY - Math.min(y, document.documentElement.scrollHeight - innerHeight)) < 1;
	held = { go, there, end };
	go();
	addEventListener('scroll', () => there() || end.abort(), { passive: true, signal: end.signal });
	void document.fonts.ready.then(() => {
		if (end.signal.aborted) return;
		end.abort();
		seek();
	});
};
/** What takes the page once more to the place it is held at, if it is and still stands there: for what changes the
 *  page by itself, whose own scroll would count as the reader's. */
export const heldPlace = () => (held?.there() ? held.go : undefined);

// Every move the reader makes counts here: a press of a link (Shell), a step back or forward, a choice
// that changes the page (an area of the publications, a group of the people). A press that waits for its
// page acts only if no move came after it.
let moves = 0;
/** Counts a move and returns its number. A place that is held (above) is let go. */
export const moved = () => {
	held?.end.abort();
	// While a page opened at a part of it still loads, WebKit goes back to that part whenever the page is laid out anew,
	// over the place the move leads to. Any scroll that is asked for ends that: here, to where the page stands.
	scrollTo(scrollX, scrollY);
	return ++moves;
};
/** Whether the move numbered `n` is still the last one. */
export const lastMove = (n: number) => n === moves;

/** The name a picture takes while it moves from a door to the head of its area's page. */
export const SCENE = 'e1v3-scene';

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
	const pic = a.querySelector<HTMLElement>('[data-e1v3-pic]');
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
	const heads = [...document.querySelectorAll<HTMLElement>('[data-e1v3-hero]')];
	for (const el of heads) el.style.viewTransitionName = 'none';
	pic.style.viewTransitionName = SCENE;
	return () => {
		pic.style.viewTransitionName = '';
		for (const el of heads) el.style.viewTransitionName = '';
	};
};
