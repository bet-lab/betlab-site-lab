<script lang="ts">
	// The revision of hands: the same film, with words that no longer set design against engineering.
	// Each place says what is wrong and how it becomes a building that uses less energy and gives off
	// less carbon, in two lines. See notes/gr-cnu/hands-v2.md.
	import '#lib/gr-cnu/hands-v2/hands.css';
	import About from '#lib/gr-cnu/hands-v2/About.svelte';
	import Footer from '#lib/gr-cnu/hands-v2/Footer.svelte';
	import Header from '#lib/gr-cnu/hands-v2/Header.svelte';
	import News from '#lib/gr-cnu/hands-v2/News.svelte';
	import Stage from '#lib/gr-cnu/hands-v2/Stage.svelte';
	import Still from '#lib/gr-cnu/hands-v2/Still.svelte';
	import { SITE } from '#lib/gr-cnu/hands-v2/copy.js';
	import { view, watch } from '#lib/gr-cnu/hands-v2/view.svelte.js';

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
	<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin="anonymous" />
	<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/spoqa/spoqa-han-sans@latest/css/SpoqaHanSansNeo.css" />
</svelte:head>

<div class="hd" id="top">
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
