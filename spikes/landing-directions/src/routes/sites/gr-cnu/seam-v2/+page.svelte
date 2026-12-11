<script lang="ts">
	// The revision of seam: the same three beats, with words that no longer set design against
	// engineering. Each place is cut in two at one of its real uprights and slid together into one
	// place, with one line under it on how it becomes a building that uses less energy and gives off
	// less carbon. See notes/gr-cnu/seam-v2.md.
	import '#lib/gr-cnu/seam-v2/seam.css';
	import About from '#lib/gr-cnu/seam-v2/About.svelte';
	import Footer from '#lib/gr-cnu/seam-v2/Footer.svelte';
	import Header from '#lib/gr-cnu/seam-v2/Header.svelte';
	import News from '#lib/gr-cnu/seam-v2/News.svelte';
	import Pair from '#lib/gr-cnu/seam-v2/Pair.svelte';
	import { NEXT, NOW, REVEAL, SCENES, SITE } from '#lib/gr-cnu/seam-v2/copy.js';
	import { watch } from '#lib/gr-cnu/seam-v2/view.svelte.js';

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
	<link rel="preload" as="image" href="../seam/media/now-l.webp" fetchpriority="high" />
	<link rel="preload" as="image" href="../seam/media/now-r.webp" fetchpriority="high" />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link href="https://fonts.googleapis.com/css2?family=Gothic+A1:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
</svelte:head>

<div class="sm" id="top">
	<a class="skip" href="#about">본문으로 건너뛰기</a>
	<Header />
	<main>
		<Pair scene={NOW} kind="open" id="now" />
		{#each SCENES as s, i (s.key)}
			<Pair scene={s} kind="field" id="field-{i + 1}" />
		{/each}
		<Pair scene={NEXT} kind="field" id="next" />
		<Pair scene={REVEAL.scene} kind="reveal" id="reveal" />
		<About />
		<News />
	</main>
	<Footer />
</div>
