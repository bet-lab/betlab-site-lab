<script lang="ts">
	// The frame every page of the site stands in: the head line, the page, the foot. The language is
	// read from the address (…/e2-film-v2/ is English, …/e2-film-v2/ko/ Korean).
	import '@fontsource-variable/instrument-sans/wdth.css';
	import '@fontsource-variable/spline-sans-mono/wght.css';
	import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
	import './e2.css';
	import type { Snippet } from 'svelte';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { t } from '#lib/site/copy.js';
	import { addressOf, read, setSite } from './context.js';
	import { say } from './copy.js';
	import Header from './Header.svelte';
	import Footer from './Footer.svelte';
	import { depart, forget } from './motion.js';

	let { children }: { children: Snippet } = $props();

	const at = $derived(read(page.url.pathname));
	// The query is read in the browser: the pages are written out ahead of time, without one.
	let search = $state('');
	afterNavigate(() => {
		search = location.search;
	});
	// This follows the reader from one language to the other, and hands the document back as it was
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
		to: (path = '') => addressOf(at.lang, path)
	});

	// Between pages of the site the change is one short dissolve; a door's frame travels to the head
	// of its research area (one frame carries the transition's name in each of the two pictures).
	onNavigate((nav) => {
		const still =
			!document.startViewTransition ||
			matchMedia('(prefers-reduced-motion: reduce)').matches ||
			!nav.to?.url.pathname.includes('/e2-film-v2/') ||
			!nav.from?.url.pathname.includes('/e2-film-v2/') ||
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
	<title>{t.siteTitle[at.lang]}</title>
	<meta name="description" content={say.about[at.lang]} />
	<link rel="icon" href="data:," />
</svelte:head>

<div class="e2" lang={at.lang}>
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
