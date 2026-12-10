<script lang="ts">
	// One neighbourhood's day: a fixed view of one old street from a winter dawn to a summer night, the
	// five problems of old buildings as the hours that show them, and the people who will solve them.
	// See notes/gr-cnu/oneday.md.
	import '#lib/gr-cnu/oneday/oneday.css';
	import About from '#lib/gr-cnu/oneday/About.svelte';
	import Footer from '#lib/gr-cnu/oneday/Footer.svelte';
	import Header from '#lib/gr-cnu/oneday/Header.svelte';
	import News from '#lib/gr-cnu/oneday/News.svelte';
	import Stage from '#lib/gr-cnu/oneday/Stage.svelte';
	import Still from '#lib/gr-cnu/oneday/Still.svelte';
	import { SITE } from '#lib/gr-cnu/oneday/copy.js';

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
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
</svelte:head>

<div class="od" id="top">
	<a class="skip" href="#about">본문으로 건너뛰기</a>
	<Header />
	<main>
		{#if reduced || failed}
			<Still />
		{:else}
			<Stage onfail={() => (failed = true)} />
		{/if}
		<About />
		<News />
	</main>
	<Footer />
</div>
