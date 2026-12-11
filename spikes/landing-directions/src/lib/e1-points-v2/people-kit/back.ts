// The way between a list of members and a profile, as the candidates share it.
//
// Leaving the list for a profile, the list keeps how far it was scrolled and whose card was opened,
// and that card's picture takes the name of the picture on the profile, so the one frame carries over
// from the card to the head of the profile (the site's frame runs the transition; with reduced motion
// or without view transitions the page just changes). Coming back — by a link or the browser's
// history — the list stands where it was (with the choice it had, for a list that has one), the
// picture of the member come back from takes the name again (the profile's picture goes back into the
// card), and the focus is on that member's link, which is in sight under the site's head. The browser
// draws the focus ring only if the keyboard was in use.
import { afterNavigate } from '$app/navigation';
import { flushSync } from 'svelte';

const kept = new Map<string, { slug: string; y: number; choice: unknown }>();

/** The view-transition name of a member's picture, under a candidate's prefix ('pd' …). */
export const picName = (prefix: string, slug: string) => `${prefix}-${slug}`;

/** The picture of a member's card in a list (`[data-member]` holds `[data-pic]`). */
const picOf = (list: HTMLElement, slug: string) => list.querySelector<HTMLElement>(`[data-member="${CSS.escape(slug)}"] [data-pic]`);

/** Only one card at a time carries the name its member's profile picture has. */
const name = (list: HTMLElement, prefix: string, slug: string | null) => {
	for (const el of list.querySelectorAll<HTMLElement>('[data-pic]')) el.style.viewTransitionName = '';
	const pic = slug ? picOf(list, slug) : null;
	if (pic) pic.style.viewTransitionName = picName(prefix, slug!);
};

/**
 * Called from a card's link when it is pressed: the list is left for that member's profile. `here`
 * is the candidate's address ('people-d/'), `prefix` its pictures' prefix, `choice` what the list was
 * showing (F's group), given back to the list when it is come back to.
 */
export const leave = (here: string, prefix: string, slug: string, list: HTMLElement | undefined, choice?: unknown) => {
	kept.set(here, { slug, y: scrollY, choice });
	if (list) name(list, prefix, slug);
};

/**
 * Called once by a list: on coming back from one of its profiles, put things back as they were.
 * `restore` takes back the choice the list was left with, before the list is scrolled.
 */
export const comeBack = (here: string, prefix: string, list: () => HTMLElement | undefined, restore?: (choice: unknown) => void) => {
	const profile = new RegExp(`/${here.replace(/[/-]/g, '\\$&')}([a-z0-9-]+)/$`);
	afterNavigate((nav) => {
		const el = list();
		if (!el) return;
		const slug = nav.from?.url.pathname.match(profile)?.[1] ?? null;
		const k = slug ? kept.get(here) : undefined;
		const left = k?.slug === slug ? k : undefined;
		if (left && restore) {
			restore(left.choice);
			flushSync();
		}
		const card = slug ? el.querySelector<HTMLElement>(`[data-member="${CSS.escape(slug)}"]`) : null;
		name(el, prefix, card ? slug : null);
		if (!card || !slug) return;
		// where the list was left, if it was left from this member (by a link, or by the history when a
		// choice changed the list's length); else the browser's own place, or this member's card
		if (left && (nav.type !== 'popstate' || restore)) scrollTo({ top: left.y, behavior: 'instant' });
		else if (nav.type !== 'popstate') card.scrollIntoView({ block: 'center', behavior: 'instant' });
		// the member's link, which takes the focus, in sight under the site's head
		const link = card.querySelector<HTMLElement>('a[href]');
		if (!link) return;
		const head = parseFloat(getComputedStyle(el).getPropertyValue('--head')) || 0;
		const r = link.getBoundingClientRect();
		const edge = 8; // a link on the very edge of the window counts as out of sight
		if (r.top < head + edge || r.bottom > innerHeight - edge) card.scrollIntoView({ block: 'center', behavior: 'instant' });
		link.focus({ preventScroll: true });
	});
};
