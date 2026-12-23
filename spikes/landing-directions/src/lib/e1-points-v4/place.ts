// A list that a choice in the address makes shorter (the area of the publications, the kind of the news) is written
// out whole: a page is written ahead of time, without a query. On arrival from outside the site the whole list stands
// there until the page is alive, and grows shorter only then. What is here keeps the reader's place over that. A way
// within the site needs no such care: the router seeks its place once the list has followed the address.
import { onMount, tick } from 'svelte';
import { afterNavigate } from '$app/navigation';
import { navigating, page } from '$app/state';
import { hold } from './context.js';

/** How the place the page stands at in the whole list is found again once the list has grown shorter. */
const placeIn = (list: HTMLElement, group: string): (() => void) => {
	const y = scrollY;
	const left = document.documentElement.scrollHeight - innerHeight - y;
	const top = (e: Element) => e.getBoundingClientRect().top;
	/** where a link to it leaves it: under what stays over the list */
	const rest = (e: Element) => parseFloat(getComputedStyle(e).scrollMarginTop);
	// The part the address names, if the page stands where a link to it leaves the page (in a tall window that may
	// be the page's end, short of the part's own place), or the browser has not been there yet.
	const part = document.getElementById(page.url.hash.slice(1));
	const off = part ? top(part) - rest(part) : NaN;
	if (part && (Math.abs(off) < 2 || (off > 0 && left < 2) || y === 0))
		return () => part.scrollIntoView({ block: 'start', behavior: 'instant' });
	// A place above the rows or below them all stays as it is.
	const line = rest(list.querySelector(group)!);
	const rows = [...list.querySelectorAll('li')].map((row) => ({ row, top: top(row) }));
	const from = rows.findIndex((r) => r.top >= line);
	if (from < 1) return () => scrollTo({ top: y, behavior: 'instant' });
	// A reader who has gone on before the page was alive reads on: from where they are, the first row that is still
	// there keeps its place, or comes into sight; past the last one, that one does.
	return () => {
		const at = rows.slice(from).find((r) => r.row.isConnected) ?? rows.findLast((r) => r.row.isConnected);
		const to = at && at.top < innerHeight ? Math.max(at.top, line) : innerHeight / 2;
		if (at) scrollBy({ top: top(at.row) - to, behavior: 'instant' });
	};
};

/**
 * Keeps the place on arrival from outside the site. A page calls it while it is set up, before the effect that makes
 * its list follow the address: `list` is the list, `group` what its rows stand in (its `scroll-margin-top` tells where
 * a row is clear of what stays over the list), `shorter` whether the address asks for less than the whole.
 */
export const keepPlace = (list: () => HTMLElement | undefined, group: string, shorter: () => boolean) => {
	let find: (() => void) | undefined;
	onMount(() => {
		const whole = list();
		if (!navigating.type && whole && shorter()) find = placeIn(whole, group);
	});
	afterNavigate(async ({ to }) => {
		let seek = find;
		if (!seek) return;
		find = undefined;
		// A reader who loads the page again, or comes back from another site, has left a place in the shorter list. The
		// router has brought the page there (it takes that over from the browser: `manual`), but the page may have moved
		// since: WebKit goes back to the part the address names while the page loads, and an engine makes up for rows of
		// the whole list that the web fonts have wrapped anew. So the router is asked for the place.
		if (history.scrollRestoration === 'manual') {
			const back = to?.scroll?.y ?? scrollY;
			seek = () => scrollTo({ top: back, behavior: 'instant' });
		}
		await tick();
		hold(seek);
	});
};
