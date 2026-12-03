<script lang="ts">
	// K1 — one city, four lenses. A miniature city stays on screen while scrolling changes how it is seen
	// (network, uncertainty, learning, exergy), then flattens into a plan for projects and software,
	// hands over to a dark chapter of papers, and closes on the same city in miniature.
	import '@fontsource-variable/instrument-sans/wght.css';
	import '@fontsource-variable/newsreader/wght-italic.css';
	import '@fontsource-variable/spline-sans-mono/wght.css';
	import { onMount } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import Header from '#lib/k1-lenses-v2/Header.svelte';
	import CityStage from '#lib/k1-lenses-v2/CityStage.svelte';
	import Papers from '#lib/k1-lenses-v2/Papers.svelte';
	import Closing from '#lib/k1-lenses-v2/Closing.svelte';

	let dark = $state(false);

	onMount(() => {
		let raf = 0;
		const check = () => {
			raf = 0;
			const y = 40;
			const hit = (id: string) => {
				const el = document.getElementById(id);
				if (!el) return false;
				const r = el.getBoundingClientRect();
				return r.top <= y && r.bottom > y;
			};
			dark = hit('publications') || hit('site-footer');
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(check);
		};
		check();
		addEventListener('scroll', onScroll, { passive: true });
		return () => {
			cancelAnimationFrame(raf);
			removeEventListener('scroll', onScroll);
		};
	});
</script>

<svelte:head>
	<title>betlab · K1 — one city, four lenses</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — direction study K1: one miniature city seen through four research lenses."
	/>
</svelte:head>

<div class="k1" id="top">
	<a class="skip" href="#lens-network">Skip to content</a>
	<Header {dark} />
	<main>
		<CityStage />
		<Papers />
		<Closing />
	</main>
	<SpikeBadge label="K1 v2" />
</div>

<style>
	:global(html) {
		scroll-behavior: auto;
	}
	:global(body) {
		margin: 0;
		background: #edf0eb;
	}
	.k1 {
		--paper: #edf0eb;
		--paper-2: #e1e6e0;
		--ink: #101417;
		--ink-2: #343c41;
		--muted: #566168;
		--line: rgba(16, 20, 23, 0.14);
		--line-strong: rgba(16, 20, 23, 0.4);
		--focus: #2f54e0;
		--ex-hi: #3c1a6e;
		--ex-lo: #9ed9cf;
		--learn-c: #0b8f7e;
		--sans: 'Instrument Sans Variable', 'Instrument Sans', system-ui, sans-serif;
		--serif: 'Newsreader Variable', 'Newsreader', Georgia, serif;
		--mono: 'Spline Sans Mono Variable', 'Spline Sans Mono', ui-monospace, monospace;
		--gutter: clamp(16px, 4.4vw, 64px);
		--display: clamp(46px, 6.4vw, 100px);
		--lens-size: clamp(24px, 2.35vw, 34px);
		background: var(--paper);
		color: var(--ink);
		font-family: var(--sans);
		-webkit-font-smoothing: antialiased;
	}
	.k1 :global(a:focus-visible),
	.k1 :global(button:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 3px;
	}
	.k1 :global(*) {
		box-sizing: border-box;
	}
	.skip {
		position: absolute;
		left: 12px;
		top: -60px;
		z-index: 100;
		padding: 10px 14px;
		background: var(--ink);
		color: var(--paper);
	}
	.skip:focus {
		top: 12px;
	}
</style>
