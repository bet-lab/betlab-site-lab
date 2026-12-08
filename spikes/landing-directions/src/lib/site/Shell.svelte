<script lang="ts">
	// The frame every page of the site study stands in: the head line, the page, the foot. The
	// language is read from the address (…/site/ is English, …/site/ko/ Korean).
	import '@fontsource-variable/figtree/wght.css';
	import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
	import './site.css';
	import type { Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { addressOf, read, setSite } from './context.js';
	import { t } from './copy.js';
	import Header from './Header.svelte';
	import Footer from './Footer.svelte';

	let { children }: { children: Snippet } = $props();

	const at = $derived(read(page.url.pathname));
	// The query is read in the browser: the pages are written out ahead of time, without one.
	let search = $state('');
	afterNavigate(() => {
		search = location.search;
	});
	// The written page already names its language (hooks.server.ts); this follows the reader from
	// one language to the other, and hands the document back as it was on leaving the study.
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
</script>

<svelte:head>
	<meta name="description" content={t.siteAbout[at.lang]} />
	<link rel="icon" href="data:," />
</svelte:head>

<div class="st" lang={at.lang}>
	<a class="skip" href="#content">{t.skip[at.lang]}</a>
	<Header />
	<main id="content">
		{@render children()}
	</main>
	<Footer />
</div>

<style>
	:global(html:has(.st)) {
		background: #101114;
	}
	:global(body) {
		margin: 0;
	}
	.skip {
		position: fixed;
		left: 12px;
		top: 12px;
		z-index: 100;
		padding: 10px 14px;
		border-radius: 8px;
		background: var(--ink);
		color: #fff;
		font-size: 14px;
		transform: translateY(-220%);
	}
	.skip:focus-visible {
		transform: none;
	}
</style>
