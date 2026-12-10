// What the two People pages share while the reader goes between them: the band of dots behind a name
// (which name, in which colours) and what a move from one page to the other has to carry over (the
// name that travels, where the list was left).
import { getContext, setContext } from 'svelte';
import { areasOf, people, type Person } from '#lib/site/people.js';
import { topics } from '#lib/site/topics.js';

/** The address of these pages under the site's root. */
export const HERE = 'people-b/';

/**
 * Where the band of dots stands: behind `el` (its middle, `reach` × its height above and below), from
 * the left edge of the window to `end` (the left edge of that element, less a margin) or across the
 * whole width. `tones` are the hues of the person's research areas in the areas' order; none is the
 * neutral light. `from` is where a change of colour starts to spread (in the window's coordinates).
 */
export type Aim = {
	el: HTMLElement;
	end?: HTMLElement;
	tones: number[];
	key: string;
	reach: number;
	from?: { x: number; y: number };
};

export class Band {
	aim = $state.raw<Aim | null>(null);
}

const KEY = Symbol('e1v2-people-b');
export const setBand = (band: Band) => setContext(KEY, band);
export const getBand = () => getContext<Band>(KEY);

/** The hues of a person's research areas, in the order of the areas (none: the neutral light). */
export const tonesOf = (p: Person) => areasOf(p).map((id) => topics.find((t) => t.id === id)!.hue);

/** A person's place in the list, and the next one round. */
export const indexOf = (slug: string) => people.findIndex((p) => p.slug === slug);
export const nextOf = (slug: string) => people[(indexOf(slug) + 1) % people.length];

/** Which of the two pages an address is (or neither). */
export const pageOf = (pathname: string | undefined): { kind: 'list' } | { kind: 'profile'; slug: string } | { kind: 'other' } => {
	const m = pathname?.match(/\/e1-points-v2\/(?:ko\/)?people-b\/(?:([a-z-]+)\/)?$/);
	if (!m) return { kind: 'other' };
	return m[1] ? { kind: 'profile', slug: m[1] } : { kind: 'list' };
};

/**
 * Carried from one page to the next. `travel`: the person whose name and role in the list travel in
 * the move under way (to their profile, or back from it). `listY`: how far the list was scrolled when
 * the reader left it, to put it back there on a way back by link. `byKey`: the last thing the reader
 * did was on the keyboard (the way back then hands the focus to the name they left; by a pointer the
 * row is only shown open, with no focus ring drawn round it).
 */
export const moves = $state({ travel: null as string | null, listY: 0, byKey: false });

/**
 * Only looked up, never shown (so outside the reactive state): where the mouse was last seen in the
 * window (`x`, `y`; NaN until it is), and when a key that moves through the browser's history was last
 * pressed (`historyAt`, on the clock of `performance.now()`).
 */
export const hand = { x: NaN, y: NaN, historyAt: -Infinity };

/** The keys browsers give to back and forward: Alt+←/→, ⌘+←/→ and ⌘+[ / ], and the keyboard's own keys. */
export const movesHistory = (e: KeyboardEvent) =>
	e.key === 'BrowserBack' ||
	e.key === 'BrowserForward' ||
	(e.altKey && !e.metaKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) ||
	(e.metaKey && !e.altKey && ['ArrowLeft', 'ArrowRight', '[', ']'].includes(e.key));

/** The view-transition names of the two things that travel between the pages. */
export const NAME = 'e1v2-pb-name';
export const ROLE = 'e1v2-pb-role';
