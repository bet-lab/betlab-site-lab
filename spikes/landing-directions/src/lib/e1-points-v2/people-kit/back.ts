// The way between a list of members and a profile, as the candidates share it.
//
// Leaving the list for a profile, the list keeps how far it was scrolled and whose card was opened,
// and that card's picture takes the name of the picture on the profile, so the one frame carries over
// from the card to the head of the profile (the site's frame runs the transition; with reduced motion
// or without view transitions the page just changes). Coming back — by a link or the browser's
// history — the list stands where it was (with the choice it had, for a list that has one), the
// picture of the member come back from takes the name again (the profile's picture goes back into the
// card), and the focus is on that member's link: by a link it is brought in sight under the site's
// head; by the history the list stands where the browser left it, and the link takes the focus only if
// it is in sight there. The browser draws the focus ring only if the keyboard was in use.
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
 * showing (F's group), given back to the list when it is come back to by a link.
 */
export const leave = (here: string, prefix: string, slug: string, list: HTMLElement | undefined, choice?: unknown) => {
	kept.set(here, { slug, y: scrollY, choice });
	if (list) name(list, prefix, slug);
};

/**
 * Called once by a list: on coming back from one of its profiles, put things back as they were.
 * Coming back by a link (a new step in the history), `restore` gets the choice the list was last left
 * with and the member come back from, before the list is scrolled. Going back in the history, the list
 * keeps its choice in that step itself (F) and the browser puts the scroll back.
 */
export const comeBack = (
	here: string,
	prefix: string,
	list: () => HTMLElement | undefined,
	restore?: (choice: unknown, slug: string) => void
) => {
	const profile = new RegExp(`/${here.replace(/[/-]/g, '\\$&')}([a-z0-9-]+)/$`);
	afterNavigate((nav) => {
		const el = list();
		if (!el) return;
		const slug = nav.from?.url.pathname.match(profile)?.[1] ?? null;
		const byLink = nav.type !== 'popstate';
		const k = slug ? kept.get(here) : undefined;
		if (slug && k && byLink && restore) {
			restore(k.choice, slug);
			flushSync();
		}
		// the member's card, if the list shows it (F, going back or forward to a step whose group leaves
		// that member out, does not: then the list is left as the history has it)
		const found = slug ? el.querySelector<HTMLElement>(`[data-member="${CSS.escape(slug)}"]`) : null;
		const card = found && found.getClientRects().length ? found : null;
		name(el, prefix, card ? slug : null);
		if (!card || !slug) return;
		// by a link: where the list was left, if it was left from this member; else this member's card in
		// the middle of the window. By the history: the browser's own place.
		if (byLink) {
			if (k?.slug === slug) scrollTo({ top: k.y, behavior: 'instant' });
			else card.scrollIntoView({ block: 'center', behavior: 'instant' });
		}
		// the member's link, which takes the focus, in sight under the site's head: the card in the
		// middle of the window, and if the link is still out of sight (a tall card, a short window), as
		// far again as the link needs.
		const link = card.querySelector<HTMLElement>('a[href]');
		if (!link) return;
		const top = (parseFloat(getComputedStyle(el).getPropertyValue('--head')) || 0) + 8;
		const bottom = innerHeight - 8; // a link on the very edge of the window counts as out of sight
		const out = () => {
			const r = link.getBoundingClientRect();
			return r.top < top ? r.top - top : r.bottom > bottom ? r.bottom - bottom : 0;
		};
		// Going back or forward the place is the browser's, as it was left: the link takes the focus only
		// if it is in sight there. Out of sight the focus stays where the router put it (the page's start),
		// so a keyboard reader is not left somewhere the window does not show, and the next Tab does not
		// pull the page away from the place it came back to.
		if (!byLink) {
			if (!out()) link.focus({ preventScroll: true });
			return;
		}
		if (out()) card.scrollIntoView({ block: 'center', behavior: 'instant' });
		const still = out();
		if (still) scrollBy({ top: still, behavior: 'instant' });
		link.focus({ preventScroll: true });
	});
};
