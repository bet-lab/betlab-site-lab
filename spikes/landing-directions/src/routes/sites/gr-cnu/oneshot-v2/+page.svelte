<script lang="ts">
	// N3 revised: the same walk through an old neighbourhood (see notes/gr-cnu/oneshot.md), with the
	// news below it in one column across the full width instead of two columns side by side. Two
	// ways of laying it out, chosen with `?news=`: `band` (one row the scroll carries sideways) and
	// `list` (one list, newest first). See notes/gr-cnu/oneshot-v2.md.
	import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
	import '#lib/gr-cnu/oneshot-v2/oneshot.css';
	import About from '#lib/gr-cnu/oneshot-v2/About.svelte';
	import Footer from '#lib/gr-cnu/oneshot-v2/Footer.svelte';
	import Header from '#lib/gr-cnu/oneshot-v2/Header.svelte';
	import NewsBand from '#lib/gr-cnu/oneshot-v2/NewsBand.svelte';
	import NewsBands from '#lib/gr-cnu/oneshot-v2/NewsBands.svelte';
	import NewsBoard from '#lib/gr-cnu/oneshot-v2/NewsBoard.svelte';
	import NewsList from '#lib/gr-cnu/oneshot-v2/NewsList.svelte';
	import Stage from '#lib/gr-cnu/oneshot-v2/Stage.svelte';
	import Still from '#lib/gr-cnu/oneshot-v2/Still.svelte';
	import { SITE } from '#lib/gr-cnu/oneshot-v2/copy.js';
	import { view, watch } from '#lib/gr-cnu/oneshot-v2/view.svelte.js';

	const LAYOUTS = ['band', 'list', 'board', 'bands'] as const;
	type Layout = (typeof LAYOUTS)[number];
	const isLayout = (v: string | null): v is Layout => LAYOUTS.includes(v as Layout);

	let failed = $state(false);
	/** the news layout: the page is built with the first, the address can ask for the other */
	let news = $state<Layout>('band');

	$effect(() => {
		const asked = new URLSearchParams(location.search).get('news');
		if (isLayout(asked)) news = asked;
	});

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

<div class="os" id="top">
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
		{#if news === 'list'}
			<NewsList />
		{:else if news === 'board'}
			<NewsBoard />
		{:else if news === 'bands'}
			<NewsBands />
		{:else}
			<NewsBand />
		{/if}
	</main>
	<Footer />
</div>
