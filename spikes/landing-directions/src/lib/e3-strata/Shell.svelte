<script lang="ts">
	// The frame every page stands in: the head line, the page, the foot. The language is read from
	// the address (…/e3-strata/ is English, …/e3-strata/ko/ Korean). Moving between pages crosses
	// with a view transition, so a research area's scene on one page becomes the opening of the next.
	import '@fontsource-variable/bricolage-grotesque/opsz.css';
	import '@fontsource-variable/jetbrains-mono/wght.css';
	import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
	import './e3.css';
	import type { Snippet } from 'svelte';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { addressOf, read, setSite } from './context.js';
	import { t } from '#lib/site/copy.js';
	import Header from './Header.svelte';
	import Footer from './Footer.svelte';

	let { children }: { children: Snippet } = $props();

	const at = $derived(read(page.url.pathname));
	// The query is read in the browser: the pages are written out ahead of time, without one.
	let search = $state('');
	afterNavigate(() => {
		search = location.search;
	});
	// A way back or forward the router passes over (between two entries of one page) runs no hook:
	// the query is read again once the router has had its turn, if the address is still the page shown
	// (a move to another page that has not finished yet leaves it to the hook above).
	$effect(() => {
		let soon: ReturnType<typeof setTimeout> | undefined;
		const follow = () => {
			clearTimeout(soon);
			soon = setTimeout(() => {
				const now = read(location.pathname);
				if (now.lang === at.lang && now.path === at.path) search = location.search;
			});
		};
		addEventListener('popstate', follow);
		return () => {
			clearTimeout(soon);
			removeEventListener('popstate', follow);
		};
	});
	$effect(() => {
		document.documentElement.lang = at.lang;
		return () => {
			document.documentElement.lang = 'en';
		};
	});
	onNavigate((nav) => {
		if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		// only between this site's own pages
		if (!nav.to?.url.pathname.includes('/e3-strata/')) return;
		return new Promise((done) => {
			document.startViewTransition(async () => {
				done();
				await nav.complete;
			});
		});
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
		to: (path = '') => addressOf(at.lang, path)
	});
</script>

<svelte:head>
	<meta name="description" content={t.siteAbout[at.lang]} />
	<link rel="icon" href="data:," />
</svelte:head>

<div class="e3" lang={at.lang}>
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
