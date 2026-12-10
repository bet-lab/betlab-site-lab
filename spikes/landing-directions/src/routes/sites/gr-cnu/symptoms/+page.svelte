<script lang="ts">
	// Visible symptoms: five symptoms of old buildings, wall to city, drawn on the photographs themselves,
	// and the people who will read their causes. See notes/gr-cnu/symptoms.md.
	import '#lib/gr-cnu/symptoms/symptoms.css';
	import About from '#lib/gr-cnu/symptoms/About.svelte';
	import Footer from '#lib/gr-cnu/symptoms/Footer.svelte';
	import Header from '#lib/gr-cnu/symptoms/Header.svelte';
	import News from '#lib/gr-cnu/symptoms/News.svelte';
	import Stage from '#lib/gr-cnu/symptoms/Stage.svelte';
	import Still from '#lib/gr-cnu/symptoms/Still.svelte';
	import { SITE } from '#lib/gr-cnu/symptoms/copy.js';

	let reduced = $state(false);
	let failed = $state(false);

	// a Korean page: the server marks only the studies it lists as Korean, so the page says so itself
	$effect(() => {
		const html = document.documentElement;
		const was = html.lang;
		html.lang = 'ko';
		return () => {
			html.lang = was;
		};
	});

	$effect(() => {
		const q = matchMedia('(prefers-reduced-motion: reduce)');
		reduced = q.matches;
		const on = () => (reduced = q.matches);
		q.addEventListener('change', on);
		return () => q.removeEventListener('change', on);
	});
</script>

<svelte:head>
	<title>{SITE.title}</title>
	<meta name="description" content={SITE.description} />
	<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/variable/woff2/SUIT-Variable.css" />
</svelte:head>

<div class="sy" id="top">
	<a class="skip" href="#about">본문으로 건너뛰기</a>
	<Header />
	<main>
		<div data-stage-end>
			{#if reduced || failed}
				<Still />
			{:else}
				<Stage onfail={() => (failed = true)} />
			{/if}
		</div>
		<About />
		<News />
	</main>
	<Footer />
</div>
