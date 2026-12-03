<script lang="ts">
	// Concept K5 — From data to decisions. The same few thousand points stay on screen through the
	// whole research story and change shape: the lab's name, scattered measurements, aligned
	// signals, a forecast distribution, a forecast fan with model lattices, a building network,
	// its exergy, and finally one calm operating curve. Then perspective plates (software,
	// projects), papers on light paper, and an amber closing poster.
	import '@fontsource-variable/hanken-grotesk/wght.css';
	import '@fontsource-variable/red-hat-mono/wght.css';
	import { onMount } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import Header from '#lib/k5-data-v2/Header.svelte';
	import Stage from '#lib/k5-data-v2/Stage.svelte';
	import Output from '#lib/k5-data-v2/Output.svelte';
	import Papers from '#lib/k5-data-v2/Papers.svelte';
	import Closing from '#lib/k5-data-v2/Closing.svelte';

	let mode: 'motion' | 'static' = $state('motion');
	let tone: 'dark' | 'light' | 'amber' = $state('dark');

	onMount(() => {
		let raf = 0;
		const check = () => {
			raf = 0;
			const at = (id: string) => {
				const r = document.getElementById(id)?.getBoundingClientRect();
				return !!r && r.top <= 32 && r.bottom > 32;
			};
			tone = at('publications') ? 'light' : 'dark';
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(check);
		};
		check();
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', on);
		return () => {
			cancelAnimationFrame(raf);
			removeEventListener('scroll', on);
			removeEventListener('resize', on);
		};
	});
</script>

<svelte:head>
	<title>betlab · K5 — from data to decisions</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — concept study K5: from data to decisions."
	/>
	<link rel="icon" href="data:," />
	<meta name="theme-color" content="#0d0f10" />
</svelte:head>

<div class="k5" id="top">
	<a class="skip" href="#research">Skip to research</a>
	<Header {tone} />
	<main>
		<Stage bind:mode />
		<Output {mode} />
		<Papers {mode} />
		<Closing {mode} />
	</main>
	<SpikeBadge label="K5 v2" />
</div>

<style>
	:global(html) {
		background: #0d0f10;
		scroll-behavior: auto;
	}
	:global(body) {
		margin: 0;
		background: #0d0f10;
	}
	.k5 {
		--k5-ink: #0d0f10;
		--k5-ink-2: #15181a;
		--k5-chalk: #ece8dc;
		--k5-mute: #a3a197;
		--k5-rule: rgba(236, 232, 220, 0.12);
		--k5-rule-strong: rgba(236, 232, 220, 0.28);
		--k5-heat: #ff5a2a;
		--k5-amber: #ffb000;
		--k5-slate: #5d6b82;
		--k5-paper: #e9e5d8;
		--k5-sans: 'Hanken Grotesk Variable', 'Helvetica Neue', Arial, sans-serif;
		--k5-mono: 'Red Hat Mono Variable', ui-monospace, Menlo, monospace;
		--k5-gutter: 32px;
		background: var(--k5-ink);
		color: var(--k5-chalk);
		font-family: var(--k5-sans);
		overflow-x: clip;
		-webkit-font-smoothing: antialiased;
		font-optical-sizing: auto;
	}
	@media (max-width: 700px) {
		.k5 {
			--k5-gutter: 18px;
		}
	}
	.k5 :global(*) {
		box-sizing: border-box;
	}
	.skip {
		position: fixed;
		left: 12px;
		top: -60px;
		z-index: 100;
		padding: 10px 14px;
		background: var(--k5-amber);
		color: var(--k5-ink);
		font: 600 13px/1 var(--k5-mono);
		text-decoration: none;
	}
	.skip:focus {
		top: 12px;
	}
</style>
