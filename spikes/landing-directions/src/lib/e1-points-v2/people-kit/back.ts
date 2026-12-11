// The way between a list of members and a profile, as the candidates share it.
//
// Leaving the list for a profile, the list keeps how far it was scrolled and whose card was opened,
// and that card's picture takes the name of the picture on the profile, so the one frame carries over
// from the card to the head of the profile (the site's frame runs the transition; with reduced motion
// or without view transitions the page just changes). Coming back — by a link or the browser's
// history — the list stands where it was, the picture of the member come back from takes the name
// again (the profile's picture goes back into the card), and the focus is on that member's link. The
// browser draws the focus ring only if the keyboard was in use.
import { afterNavigate } from '$app/navigation';

const kept = new Map<string, { slug: string; y: number }>();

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
 * is the candidate's address ('people-d/'), `prefix` its pictures' prefix.
 */
export const leave = (here: string, prefix: string, slug: string, list: HTMLElement | undefined) => {
	kept.set(here, { slug, y: scrollY });
	if (list) name(list, prefix, slug);
};

/** Called once by a list: on coming back from one of its profiles, put things back as they were. */
export const comeBack = (here: string, prefix: string, list: () => HTMLElement | undefined) => {
	const profile = new RegExp(`/${here.replace(/[/-]/g, '\\$&')}([a-z0-9-]+)/$`);
	afterNavigate((nav) => {
		const el = list();
		if (!el) return;
		const slug = nav.from?.url.pathname.match(profile)?.[1] ?? null;
		const card = slug ? el.querySelector<HTMLElement>(`[data-member="${CSS.escape(slug)}"]`) : null;
		name(el, prefix, card ? slug : null);
		if (!card || !slug) return;
		const k = kept.get(here);
		if (nav.type !== 'popstate') {
			// by a link: where the list was left, if it was left from this member; else this member's card
			// in the middle of the window
			if (k?.slug === slug) scrollTo({ top: k.y, behavior: 'instant' });
			else card.scrollIntoView({ block: 'center', behavior: 'instant' });
		} else {
			// the browser puts the scroll back; a card it leaves out of sight is brought in
			const r = card.getBoundingClientRect();
			if (r.bottom < 0 || r.top > innerHeight) card.scrollIntoView({ block: 'center', behavior: 'instant' });
		}
		card.querySelector<HTMLElement>('a[href]')?.focus({ preventScroll: true });
	});
};
