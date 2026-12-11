<script lang="ts">
	// A studio window with a sheet of tracing paper on the glass, pencil lines over the neighbourhood
	// outside; through the paper, one unbroken walk to five buildings, where the design and the
	// engineering each read the problem and draw their answer; back to the same window at dusk, the
	// name on the paper. See notes/gr-cnu/drawn.md.
	// Wanted Sans 1.0.3 (the variable cut), from the repository's own copy rather than a CDN
	import 'wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.css';
	import '#lib/gr-cnu/drawn/drawn.css';
	import About from '#lib/gr-cnu/drawn/About.svelte';
	import Footer from '#lib/gr-cnu/drawn/Footer.svelte';
	import Header from '#lib/gr-cnu/drawn/Header.svelte';
	import News from '#lib/gr-cnu/drawn/News.svelte';
	import Stage from '#lib/gr-cnu/drawn/Stage.svelte';
	import Still from '#lib/gr-cnu/drawn/Still.svelte';
	import { SITE } from '#lib/gr-cnu/drawn/copy.js';
	import { view, watch } from '#lib/gr-cnu/drawn/view.svelte.js';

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

	$effect(() => watch());
</script>

<svelte:head>
	<title>{SITE.title}</title>
	<meta name="description" content={SITE.description} />
</svelte:head>

<div class="dr" id="top">
	<a class="skip" href="#about">본문으로 건너뛰기</a>
	<Header />
	<main>
		<div data-stage-end>
			{#if view.reduced || failed}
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
