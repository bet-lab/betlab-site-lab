<script lang="ts">
	// The frame every page of the site stands in: the head line, the page, the foot. The language is
	// read from the address (…/e1-points-v2/ is English, …/e1-points-v2/ko/ Korean).
	import '@fontsource-variable/onest/wght.css';
	import '@fontsource-variable/hanken-grotesk/wght.css';
	import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
	import './style.css';
	import type { Snippet } from 'svelte';
	import { goto, onNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { t } from '#lib/site/copy.js';
	import { addressOf, carry, depart, forget, read, setSite } from './context.js';
	import { asked, keep } from './readings.svelte.js';
	import Header from './Header.svelte';
	import Footer from './Footer.svelte';

	let { children }: { children: Snippet } = $props();

	const at = $derived(read(page.url.pathname));
	// The query is read in the browser: the pages are written out ahead of time, without one (an effect
	// does not run while a page is written out). It follows the address however it changes, also on a
	// way back the router takes without a navigation — after the page has come alive, not while it does:
	// a picture's address that already differs then is not mended.
	let search = $state('');
	$effect(() => {
		search = page.url.search;
		asked.search = page.url.search;
	});
	// The document follows the reader from one language to the other, and is handed back as it was
	// on leaving the site.
	$effect(() => {
		document.documentElement.lang = at.lang;
		return () => {
			document.documentElement.lang = 'en';
		};
	});
	setSite({
		get lang() {
			return at.lang;
		},
		get path() {
			return at.path;
		},
		get search() {
			return search;
		},
		to: (path = '', terms = {}) => {
			const query = new URLSearchParams(keep());
			for (const [k, v] of Object.entries(terms)) query.set(k, v);
			const q = query.toString();
			return addressOf(at.lang, path) + (q ? `?${q}` : '');
		}
	});

	// A link to another part of the page already open is a navigation of the router's own, not the
	// browser's jump: a way back to it then waits for the page to follow the address (a list a choice
	// has shortened grows again) before it seeks the place it left, and brings the focus to the part.
	// The browser's jump would share the router's entry, and a way back over it would seek the place
	// at once, in the page as it still is.
	$effect(() => {
		// the presses taken so far: a press acts after a wait only if none came after it — a step back or
		// forward counts as a later press too
		let presses = 0;
		const stepped = () => void presses++;
		// Where each press set out for. When the router cannot get a page's code (a newer version of the
		// site, say) it loads the page as the browser does, also when the way there has been left
		// meanwhile; such a load of a place left behind is not started.
		const bound = new Map<string, number>();
		const placeOf = (url: string | URL) => {
			const u = new URL(url);
			return u.pathname + u.search;
		};
		const stale = (e: NavigateEvent) => {
			if (e.userInitiated || e.destination.sameDocument || !e.cancelable) return;
			if (e.navigationType !== 'push' && e.navigationType !== 'replace') return;
			const by = bound.get(placeOf(e.destination.url));
			if (by !== undefined && by !== presses) e.preventDefault();
		};
		// the navigations this listener has just started: the router reports one as under way
		// (`navigating`) only once it has resolved where it goes, a few steps after the call but before
		// the next task — until then a press in the same moment counts it here
		let leaving = 0;
		const toPart = (e: MouseEvent) => {
			if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
			if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
			if (a.relList.contains('external')) return;
			const to = new URL(a.href);
			if (to.origin !== location.origin) return;
			const elsewhere = to.pathname !== location.pathname || to.search !== location.search;
			// where the page is told to load its other pages as the browser does (the board's live view), a
			// link that leaves the page, or has no part, is the browser's, as the router has it; a link to a
			// part of the page is still taken here
			const reload = a.closest('[data-sveltekit-reload]')?.getAttribute('data-sveltekit-reload');
			if ((reload === '' || reload === 'true') && (elsewhere || !to.hash)) return;
			e.preventDefault();
			carry(a);
			const mine = ++presses;
			// An address the router has no page for (a file, say) is left to the browser, unless a later
			// press or a step back has taken over meanwhile.
			const go = (opts?: Parameters<typeof goto>[1]) => {
				leaving++;
				setTimeout(() => leaving--);
				bound.set(placeOf(to), mine);
				return goto(to, opts).catch(() => {
					if (mine === presses) location.assign(to.href);
				});
			};
			// Another page, or this page without the part the address names now, is the router's way,
			// started here at once: the router would start it only after the next repaint, and a press on this
			// page taken at once in the meantime would then lose to the press before it. So every press has
			// the last word over the ones before it.
			if (elsewhere || (!to.hash && to.href !== location.href)) return void go();
			if (!to.hash) return over(go);
			if (to.hash === location.hash) {
				if (!navigating.type && !leaving) return again(to.hash);
				// a way to another page under way (or just started, in the same moment) would take this page
				// away after this press: it is called off first, by writing the entry again as it is — the
				// router starts its ways in the order they were asked for, and the last one started wins — and
				// the part is reached once that is done
				return void go({ replace: true, reset: false, state: page.state }).then(() => {
					// not if a step back or forward has moved the address meanwhile
					if (mine === presses && location.href === to.href) again(to.hash);
				});
			}
			// the page's own state (a group a roster shows, say) goes on with it, as with the browser's jump
			void go({ state: page.state });
		};
		// The part already reached is reached again, with no new entry: the router would focus only a part
		// that takes the focus, so the keyboard is brought there the way the router does it after a
		// navigation — the part becomes where Tab goes on from, without keeping the focus. No part (the page,
		// a kind of papers, a tool) takes the focus itself, or a click on its text would move Tab back to it.
		const again = (hash: string) => {
			const part = document.getElementById(decodeURIComponent(hash.slice(1)));
			if (!part) return;
			part.scrollIntoView();
			const kept = part.getAttribute('tabindex');
			part.setAttribute('tabindex', '-1');
			part.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
			if (kept === null) part.removeAttribute('tabindex');
			else part.setAttribute('tabindex', kept);
		};
		// A link to the page as it stands (the wordmark at home, a name on its own page, a panel's link to
		// its page) starts the page over: the top, Tab from the start and no selection, as the router does
		// it. But the router writes the entry again as a new start, which gives it the count of the entry
		// after it, and a way forward there would then not seek the place it left. So the page is set at its
		// start here, at once, and the entry is written again as it was; that navigation still calls off one
		// under way and closes what the head line has open. It is taken at once, like a link to a part, so
		// whatever comes after it (a part, a step back, another page) has the last word.
		const over = (go: (opts: { replace: boolean; reset: boolean }) => Promise<unknown>) => {
			scrollTo(0, 0);
			const now = document.activeElement;
			if (now instanceof HTMLElement && now !== document.body) now.blur();
			getSelection()?.removeAllRanges();
			const body = document.body;
			body.setAttribute('tabindex', '-1');
			body.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
			body.removeAttribute('tabindex');
			void go({ replace: true, reset: false });
		};
		// before the router's own handling of the click
		document.addEventListener('click', toPart, true);
		addEventListener('popstate', stepped);
		// browsers without the Navigation API keep the router's fallback as it is
		const nav = 'navigation' in window ? window.navigation : undefined;
		nav?.addEventListener('navigate', stale);
		return () => {
			document.removeEventListener('click', toPart, true);
			removeEventListener('popstate', stepped);
			nav?.removeEventListener('navigate', stale);
		};
	});

	// One page gives way to the next in a short fade; a door's picture travels to the head of its
	// area's page (context.ts names it). Browsers without view transitions change pages at once.
	onNavigate((navigation) => {
		// a step back or forward is no press on a door, whatever page it reaches
		if (navigation.type === 'popstate') forget();
		if (
			!document.startViewTransition ||
			matchMedia('(prefers-reduced-motion: reduce)').matches ||
			navigation.to?.url.pathname === navigation.from?.url.pathname
		)
			return forget();
		return new Promise((resolve) => {
			// the pressed door's picture is named only for the picture of the page that leaves
			const back = depart(navigation.to?.url);
			const transition = document.startViewTransition(async () => {
				back();
				resolve();
				await navigation.complete;
			});
			// a transition that cannot run (two pictures with one name) just does not animate
			transition.ready.catch(() => {});
			transition.finished.catch(back);
		});
	});
</script>

<svelte:head>
	<meta name="description" content={t.siteAbout[at.lang]} />
	<meta name="theme-color" content="#060d16" />
	<link rel="icon" href="data:," />
</svelte:head>

<div class="e1v2" lang={at.lang}>
	<a class="skip" href="#content">{t.skip[at.lang]}</a>
	<Header />
	<main id="content">
		{@render children()}
	</main>
	<Footer />
</div>

<style>
	:global(html:has(.e1v2)) {
		background: #060d16;
		color-scheme: dark;
	}
	:global(body:has(.e1v2)) {
		margin: 0;
	}
	.skip {
		position: fixed;
		left: 12px;
		top: 12px;
		z-index: 100;
		padding: 10px 14px;
		border-radius: 2px;
		background: var(--ink);
		color: var(--bg);
		font-size: 14px;
		font-weight: 560;
		transform: translateY(-220%);
	}
	.skip:focus-visible {
		transform: none;
	}
	main {
		display: block;
		min-height: 70vh;
	}
</style>
