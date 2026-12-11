<script lang="ts">
	// N3 revised: the same walk through an old neighbourhood (see notes/gr-cnu/oneshot.md), with the
	// news below it in one column instead of two side by side: the notices as a board, then the
	// activity as one band of picture posts. Where the two titles stand is chosen with `?act=`: `rail`
	// (a narrow left column on a wide screen) or `edge` (a row above). See notes/gr-cnu/oneshot-v2.md.
	import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
	import '#lib/gr-cnu/oneshot-v2/oneshot.css';
	import About from '#lib/gr-cnu/oneshot-v2/About.svelte';
	import Footer from '#lib/gr-cnu/oneshot-v2/Footer.svelte';
	import Header from '#lib/gr-cnu/oneshot-v2/Header.svelte';
	import NewsBoard from '#lib/gr-cnu/oneshot-v2/NewsBoard.svelte';
	import Stage from '#lib/gr-cnu/oneshot-v2/Stage.svelte';
	import Still from '#lib/gr-cnu/oneshot-v2/Still.svelte';
	import { SITE } from '#lib/gr-cnu/oneshot-v2/copy.js';
	import { view, watch } from '#lib/gr-cnu/oneshot-v2/view.svelte.js';

	const ACTS = ['rail', 'edge'] as const;
	type Act = (typeof ACTS)[number];
	const isAct = (v: string | null): v is Act => ACTS.includes(v as Act);

	let failed = $state(false);
	/** where the news titles stand: the page is built with the first, the address can ask for the other */
	let act = $state<Act>('rail');

	$effect(() => {
		const asked = new URLSearchParams(location.search).get('act');
		if (isAct(asked)) act = asked;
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
		<NewsBoard {act} />
	</main>
	<Footer />
</div>
