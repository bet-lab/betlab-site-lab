<script lang="ts">
	// Five places, each cut in two at one of its real uprights: the design's answer on the left, the
	// engineering's on the right. The scroll slides the halves together until they are one place. See
	// notes/gr-cnu/seam.md.
	import '#lib/gr-cnu/seam/seam.css';
	import About from '#lib/gr-cnu/seam/About.svelte';
	import Footer from '#lib/gr-cnu/seam/Footer.svelte';
	import Header from '#lib/gr-cnu/seam/Header.svelte';
	import News from '#lib/gr-cnu/seam/News.svelte';
	import Pair from '#lib/gr-cnu/seam/Pair.svelte';
	import { REVEAL, SCENES, SITE } from '#lib/gr-cnu/seam/copy.js';
	import { watch } from '#lib/gr-cnu/seam/view.svelte.js';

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
	<link rel="preload" as="image" href="media/envelope-l.webp" fetchpriority="high" />
	<link rel="preload" as="image" href="media/envelope-r.webp" fetchpriority="high" />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link href="https://fonts.googleapis.com/css2?family=Gothic+A1:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
</svelte:head>

<div class="sm" id="top">
	<a class="skip" href="#about">본문으로 건너뛰기</a>
	<Header />
	<main>
		{#each SCENES as s, i (s.key)}
			<Pair scene={s} kind={i === 0 ? 'open' : 'field'} id="field-{i + 1}" />
		{/each}
		<Pair scene={REVEAL.scene} kind="reveal" id="reveal" />
		<About />
		<News />
	</main>
	<Footer />
</div>
