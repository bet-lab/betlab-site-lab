<script lang="ts">
	// The frame every page of the site stands in: the head line, the page, the foot. The language is
	// read from the address (…/e2-film-v3/ is English, …/e2-film-v3/ko/ Korean).
	import '@fontsource-variable/instrument-sans/wdth.css';
	import '@fontsource-variable/spline-sans-mono/wght.css';
	import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
	import './e2.css';
	import type { Snippet } from 'svelte';
	import { afterNavigate, goto, onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { t } from '#lib/site/copy.js';
	import { addressOf, read, setSite } from './context.js';
	import { say } from './copy.js';
	import Header from './Header.svelte';
	import Footer from './Footer.svelte';
	import { depart, forget } from './motion.js';
	import { EARLY_TONE, dropTone, readTone } from './tone.svelte.js';
	import { EARLY_PANEL, dropPanel, readPanel } from './panel.svelte.js';
	import { EARLY_BOX, boxed, dropBox, readBox } from './box.svelte.js';

	let { children }: { children: Snippet } = $props();

	const at = $derived(read(page.url.pathname));
	// The query is read in the browser: the pages are written out ahead of time, without one.
	let search = $state('');
	afterNavigate(() => {
		search = location.search;
		readTone();
		readPanel();
		readBox();
	});
	// This follows the reader from one language to the other, and hands the document back as it was
	// on leaving the site.
	$effect(() => {
		document.documentElement.lang = at.lang;
		return () => {
			document.documentElement.lang = 'en';
		};
	});
	$effect(() => dropTone);
	$effect(() => dropPanel);
	$effect(() => dropBox);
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
		to: (path = '') => boxed(addressOf(at.lang, path)),
		toPapers: (area) => boxed(addressOf(at.lang, 'publications/'), { area })
	});

	// A link to another part of the page already open (a kind of papers, a tool, the skip link) is a
	// navigation of the router's own, not the browser's jump. The browser's jump would share the router's
	// entry, and a way back over it would seek the place at once, in the page as it still is; the router's
	// waits for the page to follow the address (a list a choice has shortened grows again), then seeks
	// the place it left and makes the part where Tab goes on from. A link to a place the page does not
	// have (or to no name at all) is left to the browser, which keeps the reader where they are.
	// A broken escape names nothing, and the router reads such a name without care: a link to it from
	// the address it already is goes nowhere, and from such an address a link is left to the browser's
	// jump (the router's way back to it would read the name again).
	$effect(() => {
		/** the name a fragment gives, as the router reads it (it may come escaped); null for no name */
		const nameIn = (hash: string) => {
			try {
				return decodeURIComponent(hash.slice(1));
			} catch {
				return null;
			}
		};
		const partOf = (hash: string) => {
			const name = nameIn(hash);
			return name ? document.getElementById(name) : null;
		};
		const toPart = (e: MouseEvent) => {
			if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
			if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
			const to = new URL(a.href);
			if (to.origin !== location.origin || to.pathname !== location.pathname || to.search !== location.search) return;
			if (nameIn(to.hash) === null) {
				if (to.hash === location.hash) e.preventDefault();
				return;
			}
			const part = partOf(to.hash);
			if (!part || nameIn(location.hash) === null) return;
			e.preventDefault();
			if (part === partOf(location.hash)) return again(part);
			// the page's own state goes on with it, as with the browser's jump
			void goto(to, { state: page.state });
		};
		// The part already reached is reached again, with no new entry. The router would bring the keyboard
		// there only to a part that takes the focus, and no part takes it itself (a click on its text would
		// then send Tab back to its start), so the part is made where Tab goes on from as the router does
		// after a navigation: it takes the focus for a moment, without keeping the means to. A page in a
		// frame that does not have the focus leaves it where it is, as the router does.
		const again = (part: HTMLElement) => {
			part.scrollIntoView({ block: 'start', behavior: 'instant' });
			if (window.parent !== window && !document.hasFocus()) return;
			const kept = part.getAttribute('tabindex');
			part.setAttribute('tabindex', '-1');
			part.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
			if (kept === null) part.removeAttribute('tabindex');
			else part.setAttribute('tabindex', kept);
		};
		// before the router's own handling of the click
		document.addEventListener('click', toPart, true);
		return () => document.removeEventListener('click', toPart, true);
	});

	// Between pages of the site the change is one short dissolve; a door's frame travels to the head
	// of its research area (one frame carries the transition's name in each of the two pictures).
	onNavigate((nav) => {
		const still =
			!document.startViewTransition ||
			matchMedia('(prefers-reduced-motion: reduce)').matches ||
			!nav.to?.url.pathname.includes('/e2-film-v3/') ||
			!nav.from?.url.pathname.includes('/e2-film-v3/') ||
			nav.to.url.pathname === nav.from.url.pathname;
		if (still) return forget();
		return new Promise((ready) => {
			const arrived = depart();
			document.startViewTransition(async () => {
				ready();
				try {
					await nav.complete;
				} finally {
					arrived();
				}
			});
		});
	});
</script>

<svelte:head>
	<!-- no <title> here: every page gives its own, and one here, which follows the language, took the tab over from
	     a page that stays when the head line switches the language -->
	<meta name="description" content={say.about[at.lang]} />
	<link rel="icon" href="data:," />
	<!-- the look of ?tone=, on the document before the page is drawn (tone.svelte.ts) -->
	{@html EARLY_TONE}
	<!-- the panel's way of ?panel=, on the document likewise (panel.svelte.ts) -->
	{@html EARLY_PANEL}
	<!-- the shell's way of ?box=, on the document likewise (box.svelte.ts) -->
	{@html EARLY_BOX}
</svelte:head>

<div class="e2 e2v3" lang={at.lang}>
	<a class="skip" href="#content">{t.skip[at.lang]}</a>
	<Header />
	<main id="content">
		{@render children()}
	</main>
	<Footer />
</div>

<style>
	:global(html:has(.e2)) {
		background: #12171c;
	}
	:global(body:has(.e2)) {
		margin: 0;
	}
	.skip {
		position: fixed;
		left: 12px;
		top: 12px;
		z-index: 100;
		padding: 10px 14px;
		border-radius: 6px;
		background: var(--ink);
		color: #fff;
		font-size: 14.5px;
		transform: translateY(-240%);
	}
	.skip:focus-visible {
		transform: none;
	}
</style>
