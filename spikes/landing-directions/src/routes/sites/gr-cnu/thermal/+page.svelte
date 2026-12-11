<script lang="ts">
	// The city seen in heat: five problems of old buildings, wall to city, and the people who will solve
	// them. See notes/gr-cnu/thermal.md.
	import 'wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.css';
	import '#lib/gr-cnu/thermal/thermal.css';
	import About from '#lib/gr-cnu/thermal/About.svelte';
	import Footer from '#lib/gr-cnu/thermal/Footer.svelte';
	import Header from '#lib/gr-cnu/thermal/Header.svelte';
	import News from '#lib/gr-cnu/thermal/News.svelte';
	import Stage from '#lib/gr-cnu/thermal/Stage.svelte';
	import Still from '#lib/gr-cnu/thermal/Still.svelte';
	import { SITE } from '#lib/gr-cnu/thermal/copy.js';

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
</svelte:head>

<div class="th" id="top">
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
		<hr class="scan" />
		<News />
	</main>
	<Footer />
</div>
