<script lang="ts">
	// The frame every page stands in: the head line, the page, the foot. The language is read from
	// the address (…/e3-strata-v2/ is English, …/e3-strata-v2/ko/ Korean). Moving between pages crosses
	// with a view transition, so a research area's scene on one page becomes the opening of the next.
	import '@fontsource-variable/bricolage-grotesque/opsz.css';
	import '@fontsource-variable/jetbrains-mono/wght.css';
	import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
	import './e3.css';
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { afterNavigate, goto, onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { EARLY_BOX, dropBox, readBox } from './box.svelte.js';
	import { byOf, read, setSite, startFrom, trialsOf, withTrials } from './context.js';
	import { t } from '#lib/site/copy.js';
	import Header from './Header.svelte';
	import Footer from './Footer.svelte';

	let { children }: { children: Snippet } = $props();

	const at = $derived(read(page.url.pathname));
	/** A page of one subject (a research area, a post, a member) gives its own description (Topic, Post,
	 *  Profile); the site's is left out there, so a page has one. */
	const ownAbout = $derived(page.status < 400 && /^(research|news|people)\/[^/]+\/$/.test(at.path));
	// The query is read in the browser: the pages are written out ahead of time, without one. It is
	// there from the first render in the browser, so a page given a trial (`?prob=`, `?ai=`) draws
	// that version from its first frame.
	let search = $state(typeof location === 'undefined' ? '' : location.search);
	afterNavigate(() => {
		search = location.search;
		readBox();
	});
	$effect(() => dropBox);
	const trials = $derived(trialsOf(search));
	const by = $derived(byOf(search));
	$effect(() => {
		document.documentElement.lang = at.lang;
		return () => {
			document.documentElement.lang = 'en';
		};
	});
	onNavigate((nav) => {
		if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		// only between this site's own pages, and not within one (an area chosen on Publications)
		if (!nav.to?.url.pathname.includes('/e3-strata-v2/') || nav.to.url.pathname === nav.from?.url.pathname) return;
		return new Promise((done) => {
			// what the browser leaves out of the picture it takes of this page (a film) puts one of its own in its place
			document.dispatchEvent(new Event('turning'));
			document.startViewTransition(async () => {
				done();
				await nav.complete;
			});
		});
	});
	/**
	 * A link to a part of the page already open (a kind of publication, a tool, the page itself from the
	 * skip link) is a move of the router's own, not the browser's jump: the browser's jump would share
	 * the router's entry, and a way back over it would only put the place back, leaving the keyboard
	 * where it was. As the router's own entry, a way back brings the keyboard to the part as well. The
	 * part already reached is reached again with no new entry, and becomes where Tab goes on from (the
	 * router would only focus a part that takes the focus itself). This listens on the frame, so a panel
	 * of the head line has closed first, and before the router's own handling of the click.
	 */
	const parts: Attachment<HTMLElement> = (node) => {
		const toPart = (e: MouseEvent) => {
			if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
			if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
			const to = new URL(a.href);
			if (!to.hash || to.origin !== location.origin || to.pathname !== location.pathname || to.search !== location.search) return;
			e.preventDefault();
			if (to.hash !== location.hash) {
				void goto(to, { state: page.state }).catch(() => {});
				return;
			}
			const part = document.getElementById(decodeURIComponent(to.hash.slice(1)));
			if (!part) return;
			part.scrollIntoView();
			startFrom(part);
		};
		node.addEventListener('click', toPart);
		return () => node.removeEventListener('click', toPart);
	};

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
		get trials() {
			return trials;
		},
		get by() {
			return by;
		},
		to: (path = '') => withTrials(at.lang, path, search),
		toArea: (slug) => withTrials(at.lang, `research/${slug}/`, search)
	});
</script>

<svelte:head>
	{#if !ownAbout}
		<meta name="description" content={t.siteAbout[at.lang]} />
	{/if}
	<link rel="icon" href="data:," />
	<!-- the shell's way of ?box=, on the document before the page is drawn (box.svelte.ts) -->
	{@html EARLY_BOX}
</svelte:head>

<div class="e3" lang={at.lang} {@attach parts}>
	<a class="skip" href="#content">{t.skip[at.lang]}</a>
	<Header />
	<main id="content">
		{@render children()}
	</main>
	<Footer />
</div>

<style>
	:global(html:has(.e3)) {
		background: #f1f3f4;
	}
	:global(body) {
		margin: 0;
	}
	:global(::view-transition-old(root)),
	:global(::view-transition-new(root)) {
		animation-duration: 0.42s;
		animation-timing-function: cubic-bezier(0.22, 0.7, 0.18, 1);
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
		font-size: 14px;
		transform: translateY(-220%);
	}
	.skip:focus-visible {
		transform: none;
	}
</style>
