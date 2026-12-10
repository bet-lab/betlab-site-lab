<script lang="ts">
	// One unbroken walk through an old neighbourhood: the lane, the wall, the cold room, the boiler,
	// the empty roof, the street that does not cool — and then the people who will solve it. See
	// notes/gr-cnu/oneshot.md.
	import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
	import '#lib/gr-cnu/oneshot/oneshot.css';
	import About from '#lib/gr-cnu/oneshot/About.svelte';
	import Footer from '#lib/gr-cnu/oneshot/Footer.svelte';
	import Header from '#lib/gr-cnu/oneshot/Header.svelte';
	import News from '#lib/gr-cnu/oneshot/News.svelte';
	import Stage from '#lib/gr-cnu/oneshot/Stage.svelte';
	import Still from '#lib/gr-cnu/oneshot/Still.svelte';
	import { SITE } from '#lib/gr-cnu/oneshot/copy.js';
	import { view, watch } from '#lib/gr-cnu/oneshot/view.svelte.js';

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
		<News />
	</main>
	<Footer />
</div>
