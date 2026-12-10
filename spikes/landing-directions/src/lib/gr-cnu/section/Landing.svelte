<script lang="ts">
	// The section study: a building whose walls open. One isometric drawing carries the page — it
	// stands, opens, and becomes the map of the course — and the notices, the news and the activity
	// follow in the grammar of a drawing sheet: heavy top rules, tables, and one accent that is kept
	// for whatever holds heat in.
	import '@fontsource/ibm-plex-sans-kr/400.css';
	import '@fontsource/ibm-plex-sans-kr/600.css';
	import '@fontsource/ibm-plex-mono/latin-400.css';
	import Activity from './Activity.svelte';
	import Close from './Close.svelte';
	import Header from './Header.svelte';
	import News from './News.svelte';
	import Notices from './Notices.svelte';
	import Stage from './Stage.svelte';
	import { site } from './copy.js';
	import { LEN, poseAt } from './pose.js';
	import { onMount } from 'svelte';
	import { cubicInOut } from 'svelte/easing';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import { MediaQuery } from 'svelte/reactivity';
	import { innerHeight, scrollY } from 'svelte/reactivity/window';

	const slim = new MediaQuery('max-width: 899px');
	const still = $derived(prefersReducedMotion.current);
	// one screen of the stage, in pixels; the stage tells it once it is laid out
	let screen = $state(0);
	const v = $derived(Math.min(LEN, Math.max(0, (scrollY.current ?? 0) / (screen || innerHeight.current || 1))));
	// the block opens ajar by itself once the page is here
	const intro = new Tween(0, { delay: 300, duration: 2000, easing: cubicInOut });
	onMount(() => {
		intro.set(1);
	});
	const pose = $derived(poseAt(v, still, slim.current, intro.current));

	const jump = (screens: number) => window.scrollTo({ top: screens * screen, behavior: still ? 'auto' : 'smooth' });
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
</svelte:head>

<div class="sx" id="top" class:glide={!still}>
	<Header />
	<main>
		<Stage {pose} {v} {still} bind:screen onjump={jump} />
		<Notices />
		<News />
		<Activity />
		<Close />
	</main>
</div>

<style>
	:global(html:has(.sx.glide)) {
		scroll-behavior: smooth;
	}
	:global(body:has(.sx)) {
		margin: 0;
		background: #eef0f1;
	}

	.sx {
		--sx-paper: #eef0f1;
		--sx-ink: #15181b;
		--sx-soft: #555c63;
		--sx-line: #c9ced2;
		--sx-heat: #f0be2c;
		--sx-heat-ink: #8f6900;
		--sx-bar: 64px;
		--sx-edge: clamp(32px, 3.9vw, 72px);

		min-height: 100vh;
		font-family: 'IBM Plex Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif;
		font-size: 16px;
		font-weight: 400;
		line-height: 1.6;
		color: var(--sx-ink);
		background: var(--sx-paper);
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	.sx :global(:focus-visible) {
		outline: 2px solid var(--sx-ink);
		outline-offset: 3px;
	}
	.sx :global(#activity :focus-visible) {
		outline-color: var(--sx-paper);
	}

	@media (max-width: 899px) {
		.sx {
			--sx-bar: 56px;
			--sx-edge: 20px;
		}
	}
</style>
