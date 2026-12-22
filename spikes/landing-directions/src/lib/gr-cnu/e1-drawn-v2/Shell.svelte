<script lang="ts">
	// Every page of the site stands in this frame: the header, the page, the foot. The landing keeps
	// the walk's dusk ground under it; every other page lies on the tracing paper.
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import 'wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.css';
	import './walk/drawn.css';
	import './e1.css';
	import Footer from './Footer.svelte';
	import Header from './Header.svelte';
	import { pathOf } from './site.js';

	let { children }: { children: Snippet } = $props();

	const landing = $derived(['', 'poc-a/'].includes(pathOf(page.url.pathname)));

	// a Korean site: the server marks only the studies it lists as Korean, so the page says so itself
	$effect(() => {
		const html = document.documentElement;
		const was = html.lang;
		html.lang = 'ko';
		return () => {
			html.lang = was;
		};
	});
</script>

<div class="dr e1" class:sub={!landing} id="top">
	<a class="skip" href="#main">본문으로 건너뛰기</a>
	<Header {landing} />
	<main id="main" tabindex="-1">
		{@render children()}
	</main>
	<Footer />
</div>

<style>
	main:focus {
		outline: none;
	}
</style>
