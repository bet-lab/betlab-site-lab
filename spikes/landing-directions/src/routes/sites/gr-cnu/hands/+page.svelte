<script lang="ts">
	// Five places of an old city, each shown as it is, as design answers it and as engineering answers
	// it, cut where the two answers share a shape — and then the programme that joins them. See
	// notes/gr-cnu/hands.md.
	import '#lib/gr-cnu/hands/hands.css';
	import About from '#lib/gr-cnu/hands/About.svelte';
	import Footer from '#lib/gr-cnu/hands/Footer.svelte';
	import Header from '#lib/gr-cnu/hands/Header.svelte';
	import News from '#lib/gr-cnu/hands/News.svelte';
	import Stage from '#lib/gr-cnu/hands/Stage.svelte';
	import Still from '#lib/gr-cnu/hands/Still.svelte';
	import { SITE } from '#lib/gr-cnu/hands/copy.js';
	import { view, watch } from '#lib/gr-cnu/hands/view.svelte.js';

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
