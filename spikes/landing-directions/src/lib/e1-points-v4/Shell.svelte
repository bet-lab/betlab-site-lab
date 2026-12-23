<script lang="ts">
	// The frame every page of the site stands in: the head line, the page, the foot. The language is
	// read from the address (…/e1-points-v4/ is English, …/e1-points-v4/ko/ Korean).
	import '@fontsource-variable/onest/wght.css';
	import '@fontsource-variable/hanken-grotesk/wght.css';
	import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
	import './style.css';
	import { untrack, type Snippet } from 'svelte';
	import { goto, onNavigate, preloadData } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { t } from '#lib/site/copy.js';
	import { addressOf, carry, depart, forget, giveWay, hold, lastMove, moved, read, setSite } from './context.js';
	import Header from './Header.svelte';
	import Footer from './Footer.svelte';
	import { BOOT_TAG, theme } from './theme.svelte.js';

	let { children }: { children: Snippet } = $props();

	const at = $derived(read(page.url.pathname));
	// The query the language links carry over (the head line's and the foot's). It is read in the browser:
	// the pages are written out ahead of time, without one (an effect does not run while a page is written
	// out), so the links have it once the page has come alive, and follow the address however it changes
	// after that, also on a way back the router takes without a navigation. The key that once picked a way of
	// the probability place (`prob`) picks nothing now, and is not carried on; the rest of the query is kept
	// as it was written.
	let search = $state('');
	$effect(() => {
		const key = (part: string) => {
			const k = part.split('=')[0].replace(/\+/g, ' ');
			try {
				return decodeURIComponent(k);
			} catch {
				return k;
			}
		};
		const parts = page.url.search.slice(1).split('&');
		if (!parts.some((part) => key(part) === 'prob')) search = page.url.search;
		else {
			const kept = parts.filter((part) => key(part) !== 'prob');
			search = kept.length ? `?${kept.join('&')}` : '';
		}
	});
	// The ground the head's script settled (BOOT, before anything was drawn) is settled again once the page is
	// alive (a page reached by the router has not run it), once per entering of the site, and follows the
	// system's from then on while the reader has not chosen one.
	$effect(() => untrack(() => theme.start()));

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
			const q = new URLSearchParams(terms).toString();
			return addressOf(at.lang, path) + (q ? `?${q}` : '');
		}
	});

	// A link to another part of the page already open is a navigation of the router's own, not the
	// browser's jump: a way back to it then waits for the page to follow the address (a list a choice
	// has shortened grows again) before it seeks the place it left, and brings the focus to the part.
	// The browser's jump would share the router's entry, and a way back over it would seek the place
	// at once, in the page as it still is.
	$effect(() => {
		// a step back or forward is a move too (context.ts counts them). The step itself is the router's: if
		// its page's code cannot be had and the site has a newer version, the router loads that page as the
		// browser does, even after a later press has opened another — no hook comes before that load.
		const stepped = () => void moved();
		// the navigations this listener has just started: the router reports one as under way
		// (`navigating`) only once it has resolved where it goes, a few steps after the call but before
		// the next task — until then a press in the same moment counts it here
		let leaving = 0;
		// a page this listener has begun to load as the browser does, not yet come (cleared if the browser
		// brings this page back from its cache). Such a load is the browser's: a choice made on this page
		// meanwhile (an area, a group) does not call it off, as on any site. If it never comes (stopped, an
		// empty answer), later presses still load their pages as the browser does — right, if slower, and
		// the safe way once this page's code could not be had.
		let loading = false;
		const shown = (e: PageTransitionEvent) => {
			if (e.persisted) loading = false;
		};
		const toPart = (e: MouseEvent) => {
			if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
			if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
			if (a.relList.contains('external')) return;
			const to = new URL(a.href);
			if (to.origin !== location.origin) return;
			// another page, or this one with another query: the address before the part differs (as the router
			// tells it, a bare `?` too)
			const elsewhere = to.href.split('#')[0] !== location.href.split('#')[0];
			// where the page is told to load its other pages as the browser does (the board's live view), a
			// link that leaves the page, or has no part, is the browser's, as the router has it; a link to a
			// part of the page is still taken here
			const reload = a.closest('[data-sveltekit-reload]')?.getAttribute('data-sveltekit-reload');
			if ((reload === '' || reload === 'true') && (elsewhere || !to.hash)) return;
			e.preventDefault();
			// While a page loads as the browser does, a link goes the browser's way too — to another page, or to
			// this one without a part (the wordmark at home): only a newer load calls that one off, where a way
			// of the router's would show its page and then lose it to the older load. A link to a part of this
			// page stays the router's (the router keeps its count of the steps): a jump to a part calls off no
			// load either way, and the older load, if it comes, takes the page away after it, as on any site.
			if (loading && (elsewhere || !to.hash)) {
				moved();
				return location.assign(to.href);
			}
			carry(a);
			const mine = moved();
			const last = () => lastMove(mine);
			// a place the router cannot take there is loaded as the browser does, if this press is still the last
			const load = () => {
				if (!last()) return;
				loading = true;
				location.assign(to.href);
			};
			const go = (opts?: Parameters<typeof goto>[1]) => {
				leaving++;
				setTimeout(() => leaving--);
				return goto(to, opts).catch(load);
			};
			// the part it leads to, once reached, is held at its place while the web fonts are on their way
			const stay = () => {
				const part = document.getElementById(decodeURIComponent(to.hash.slice(1)));
				if (part && last() && location.href === to.href) hold(() => part.scrollIntoView());
			};
			// Another page: its code and data are fetched first (at once, not after the next repaint as the
			// router would), and the way starts only if no later press, step back or forward has come
			// meanwhile — so every press has the last word over the ones before it, and a press left behind
			// never moves the page. If they cannot be had (a newer version of the site, a file the router has
			// no page for), the page is loaded as the browser does, again only for the last press: left to
			// the router, that load would come even after a step back.
			if (elsewhere) {
				void preloadData(to.href).then((got) => {
					if (!last()) return;
					if (got.type === 'error') load();
					else void go().then(stay);
				}, load);
				return;
			}
			// this page without the part the address names now: the router's way, started at once
			if (!to.hash && to.href !== location.href) return void go();
			if (!to.hash) return over(go);
			if (to.hash === location.hash) {
				if (!navigating.type && !leaving) return again(to.hash);
				// a way to another page under way (or just started, in the same moment) would take this page
				// away after this press: it is called off first, by writing the entry again as it is — the
				// router starts its ways in the order they were asked for, and the last one started wins — and
				// the part is reached once that is done
				return void go({ replace: true, reset: false, state: page.state }).then(() => {
					// not if a step back or forward has moved the address meanwhile
					if (last() && location.href === to.href) again(to.hash);
				});
			}
			// the page's own state (a group a roster shows, say) goes on with it, as with the browser's jump
			void go({ state: page.state }).then(stay);
		};
		// The part already reached is reached again, with no new entry: the router would focus only a part
		// that takes the focus, so the keyboard is brought there the way the router does it after a
		// navigation — the part becomes where Tab goes on from, without keeping the focus. No part (the page,
		// a kind of papers, a tool) takes the focus itself, or a click on its text would move Tab back to it.
		const again = (hash: string) => {
			const part = document.getElementById(decodeURIComponent(hash.slice(1)));
			if (!part) return;
			hold(() => part.scrollIntoView());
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
		addEventListener('pageshow', shown);
		return () => {
			document.removeEventListener('click', toPart, true);
			removeEventListener('popstate', stepped);
			removeEventListener('pageshow', shown);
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
			giveWay(transition.finished);
			// a transition that cannot run (two pictures with one name) just does not animate
			transition.ready.catch(() => {});
			transition.finished.catch(back);
		});
	});
</script>

<svelte:head>
	<meta name="description" content={t.siteAbout[at.lang]} />
	<meta name="theme-color" content={theme.mode === 'light' ? '#ecf0f5' : '#060d16'} />
	<link rel="icon" href="data:," />
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- the ground, settled before the page is drawn (a fixed string) -->
	{@html BOOT_TAG}
</svelte:head>

<div class="e1v4" lang={at.lang}>
	<a class="skip" href="#content">{t.skip[at.lang]}</a>
	<Header />
	<main id="content">
		{@render children()}
	</main>
	<Footer />
</div>

<style>
	:global(html:has(.e1v4)) {
		background: #060d16;
		color-scheme: dark;
	}
	:global(html[data-e1v4-theme='light']:has(.e1v4)) {
		background: #ecf0f5;
		color-scheme: light;
	}
	:global(body:has(.e1v4)) {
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
