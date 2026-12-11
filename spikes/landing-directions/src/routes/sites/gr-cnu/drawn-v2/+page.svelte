<script lang="ts">
	// The revision of drawn: the same walk, with words that no longer set design against engineering.
	// Each building says what is wrong and, in one line, how it becomes a building that uses less
	// energy and gives off less carbon. See notes/gr-cnu/drawn-v2.md.
	// Wanted Sans 1.0.3 (the variable cut), from the repository's own copy rather than a CDN
	import 'wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.css';
	import '#lib/gr-cnu/drawn-v2/drawn.css';
	import About from '#lib/gr-cnu/drawn-v2/About.svelte';
	import Footer from '#lib/gr-cnu/drawn-v2/Footer.svelte';
	import Header from '#lib/gr-cnu/drawn-v2/Header.svelte';
	import News from '#lib/gr-cnu/drawn-v2/News.svelte';
	import Stage from '#lib/gr-cnu/drawn-v2/Stage.svelte';
	import Still from '#lib/gr-cnu/drawn-v2/Still.svelte';
	import { SITE } from '#lib/gr-cnu/drawn-v2/copy.js';
	import { view, watch } from '#lib/gr-cnu/drawn-v2/view.svelte.js';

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
