// The way between the list of members and a profile.
//
// Leaving the list for a profile — by a card, a link elsewhere, or a step in the history — the list
// keeps how far it was scrolled and whose profile it went to, and that member's card picture takes the
// name of the picture on the profile, so the one frame carries over from the card to the head of the
// profile (the site's frame runs the transition; with reduced motion or without view transitions the
// page just changes). A picture still waiting or coming in, the card's or, coming back, the profile's, is not carried
// over (the frames' own style takes its name for that change): the page comes as it does by any other way, its picture
// with the page. A card opened in another tab is no leaving: this list stays as it is. Coming
// back — by a link or the browser's history — the list stands where it was, the picture of the member
// come back from takes the name again (the profile's picture goes back into the card), and the focus
// is on that member's link: by a link it is brought in sight under the site's head; by the history the
// list stands where the browser left it, and the link takes the focus only if it is in sight there.
// The browser draws the focus ring only if the keyboard was in use.
import { afterNavigate, onNavigate } from '$app/navigation';
import type { Lang } from '#lib/site/topics.js';

/** where each list was left, and for whom: a site's list (its prefix) in each language */
const kept = new Map<string, { slug: string; y: number }>();

/** The view-transition name of a member's picture, under the list's prefix. */
export const picName = (prefix: string, slug: string) => `${prefix}-${slug}`;

/** The picture of a member's card in a list (`[data-member]` holds `[data-pic]`). */
const picOf = (list: HTMLElement, slug: string) => list.querySelector<HTMLElement>(`[data-member="${CSS.escape(slug)}"] [data-pic]`);

/** Only one card at a time carries the name its member's profile picture has. Whether it is carried is read when the
 *  browser takes the page: a picture still waiting to come in, or coming in, is not (the frames' own style). */
const name = (list: HTMLElement, prefix: string, slug: string | null) => {
	for (const el of list.querySelectorAll<HTMLElement>('[data-pic]')) el.style.viewTransitionName = '';
	const pic = slug ? picOf(list, slug) : null;
	if (pic) pic.style.viewTransitionName = picName(prefix, slug!);
};

/**
 * Called once by a list, `here` being its address ('people/') and `prefix` its pictures' prefix, `read` its site's
 * reading of an address (which language it is in). On
 * leaving it for one of its profiles, keep the place and name that member's picture; on coming back
 * from one, put things back as they were. Coming back by a link (a new step in the history), the list
 * goes back to where it was left; going back in the history, the browser puts the scroll back.
 */
export const listWay = (
	here: string,
	prefix: string,
	list: () => HTMLElement | undefined,
	read: (pathname: string) => { lang: Lang; path: string }
) => {
	const profile = new RegExp(`^${here.replace(/[/-]/g, '\\$&')}([a-z0-9-]+)/$`);
	/** an address's path as the router reads it (`%68abin-jo` is habin-jo) */
	const pathOf = (url: URL) => {
		try {
			return decodeURI(url.pathname);
		} catch {
			return url.pathname; // an address the router could not read either
		}
	};
	/** the member whose profile an address is, on this site (its reading of the address), and its language */
	const memberAt = (url: URL | null | undefined) => {
		if (!url) return null;
		const at = read(pathOf(url).toLowerCase());
		const slug = at.path.match(profile)?.[1];
		return slug ? { slug, lang: at.lang } : null;
	};
	/** the language of the list an address is (or of whatever page it is) */
	const langAt = (url: URL | null | undefined) => (url ? read(pathOf(url).toLowerCase()).lang : null);
	/** which list an address is: each language's list keeps its own place, whatever form of its address
	 *  it was opened at (`people%2F/`, `%6Bo/people/`, `KO/people/` where the server's files ignore case) */
	const listAt = (url: URL | null | undefined) => `${prefix} ${url ? read(pathOf(url).toLowerCase()).lang : ''}`;
	// Every way to a profile that the page really takes passes the router here, just before the page
	// changes: a card, a link in the head line, a step back or forward — and only the last of several
	// pressed while the first still loads (the router asks beforeNavigate only for the first). A card
	// opened in a new tab does not. The site's frame starts the transition in its own onNavigate, called
	// just before this one in the same task: the old page is taken only at the next frame, with the name.
	onNavigate((nav) => {
		const el = list();
		const to = memberAt(nav.to?.url);
		// only a profile of this site, in the list's language
		if (!el || !to || to.lang !== langAt(nav.from?.url)) return;
		const slug = to.slug;
		kept.set(listAt(nav.from?.url), { slug, y: scrollY });
		name(el, prefix, slug);
	});
	afterNavigate((nav) => {
		const el = list();
		if (!el) return;
		// only back from a profile of this site, in the list's language
		const from = memberAt(nav.from?.url);
		const slug = from && from.lang === langAt(nav.to?.url) ? from.slug : null;
		const byLink = nav.type !== 'popstate';
		const k = slug ? kept.get(listAt(nav.to?.url)) : undefined;
		// the member's card, if the list shows it
		const found = slug ? el.querySelector<HTMLElement>(`[data-member="${CSS.escape(slug)}"]`) : null;
		const card = found && found.getClientRects().length ? found : null;
		name(el, prefix, card ? slug : null);
		if (!card || !slug) return;
		// the card to the middle of the window. In a frame (the board's previews) only the frame's own page moves:
		// `scrollIntoView` would also scroll the page around it to show the card. The card keeps no scroll margin, so
		// the middle is its box's, rounded as `scrollIntoView` rounds it
		const centre = () => {
			if (window.parent === window) return card.scrollIntoView({ block: 'center', behavior: 'instant' });
			const r = card.getBoundingClientRect();
			scrollTo({ top: Math.round(scrollY + r.top + r.height / 2 - innerHeight / 2), behavior: 'instant' });
		};
		// by a link: where the list was left, if it was left from this member; else this member's card in
		// the middle of the window. By the history: the browser's own place.
		if (byLink) {
			if (k?.slug === slug) scrollTo({ top: k.y, behavior: 'instant' });
			else centre();
		}
		// the member's link, which takes the focus, in sight under the site's head: the card in the
		// middle of the window, and if the link is still out of sight (a tall card, a short window), as
		// far again as the link needs.
		const link = card.querySelector<HTMLElement>('a[href]');
		if (!link) return;
		// in sight: below the site's head, and below what the link keeps clear above itself when the keyboard brings it
		// in (its scroll margin — a head line under which the page fades, the card's picture and ring over its name). In
		// a window too low for all of that the name itself comes first: it is in sight anywhere below the head line and
		// what the link's own words need under it (`--clear` on the link, in px: the fade and the ring's room; a link
		// without it, the head line alone).
		const bottom = innerHeight - 8; // a link on the very edge of the window counts as out of sight
		const line = parseFloat(getComputedStyle(el).getPropertyValue('--head')) || 0;
		const head = line + 8;
		const own = getComputedStyle(link);
		const margin = parseFloat(own.scrollMarginTop) || 0;
		const room = bottom - link.getBoundingClientRect().height;
		const top = Math.max(head, margin <= room ? margin : Math.min(line + (parseFloat(own.getPropertyValue('--clear')) || 0), room));
		const out = () => {
			const r = link.getBoundingClientRect();
			return r.top < top ? r.top - top : r.bottom > bottom ? r.bottom - bottom : 0;
		};
		// a page in a frame that does not have the focus (the board's previews) leaves it where it is, as the router
		// does: the place is still made, the focus is not taken from the page around the frame
		const take = () => {
			if (window.parent !== window && !document.hasFocus()) return;
			link.focus({ preventScroll: true });
		};
		// Going back or forward the place is the browser's, as it was left: the link takes the focus only
		// if it is in sight there. Out of sight the focus stays where the router put it (the page's start),
		// so a keyboard reader is not left somewhere the window does not show, and the next Tab does not
		// pull the page away from the place it came back to.
		if (!byLink) {
			if (!out()) take();
			return;
		}
		if (out()) centre();
		const still = out();
		if (still) scrollBy({ top: still, behavior: 'instant' });
		take();
	});
};
