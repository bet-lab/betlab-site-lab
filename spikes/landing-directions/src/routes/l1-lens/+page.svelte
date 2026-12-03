<script lang="ts">
	// L1 — reading lens. Real photographs stay intact and sharp; a lens (the mouse on a desktop,
	// the scroll on a phone or when the mouse rests) shows another reading of the same scene
	// inside it, computed from the photo in a shader: heat, an x-ray of edges, forecast bands,
	// a structure drawing, heat quality. One scene and one reading per research theme.
	import '@fontsource-variable/hanken-grotesk';
	import '@fontsource-variable/spline-sans-mono';
	import { onMount } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import Nav from '#lib/l1-lens/Nav.svelte';
	import Opening from '#lib/l1-lens/Opening.svelte';
	import Intro from '#lib/l1-lens/Intro.svelte';
	import Topic from '#lib/l1-lens/Topic.svelte';
	import Work from '#lib/l1-lens/Work.svelte';
	import Papers from '#lib/l1-lens/Papers.svelte';
	import Closing from '#lib/l1-lens/Closing.svelte';
	import NetworkLayer from '#lib/l1-lens/layers/NetworkLayer.svelte';
	import BandsLayer from '#lib/l1-lens/layers/BandsLayer.svelte';
	import TransferLayer from '#lib/l1-lens/layers/TransferLayer.svelte';
	import QualityLayer from '#lib/l1-lens/layers/QualityLayer.svelte';
	import { network, probabilistic, ml, exergy } from '#lib/l1-lens/scenes.js';
	import type { SceneConfig } from '#lib/l1-lens/types.js';
	import { papers, topics, type TopicId } from '#lib/content.js';

	const scenes: Record<TopicId, SceneConfig> = { network, probabilistic, ml, exergy };
	const readings: Record<TopicId, string> = {
		network: 'x-ray of the pipes',
		probabilistic: 'forecast bands on a facade',
		ml: 'transfer between towers',
		exergy: 'the quality of heat'
	};

	const copy: Record<
		TopicId,
		{
			lines: [string, string];
			reading: { name: string; how: string };
			credit: string;
			side: 'left' | 'right';
			scrim?: 'side' | 'ends';
		}
	> = {
		network: {
			lines: [
				'A wall of pipes is already a network. We design how it carries heat, and how it is run.',
				'Sources, storage and buildings are sized and controlled together, as one system.'
			],
			reading: { name: 'X-ray.', how: 'Edges of the photo, with supply and return traced on its own pipes.' },
			credit: 'Temporary stock · J. Buchanan, Pexels',
			side: 'left'
		},
		probabilistic: {
			lines: [
				'No building uses exactly what was forecast. We say how far off a forecast may be.',
				'One line becomes a band: narrow near now, wider further ahead.'
			],
			reading: { name: 'Bands.', how: 'Lit windows as contours; the forecast opens into its spread inside the lens.' },
			credit: 'Temporary stock · M. Reding, Pexels',
			side: 'right'
		},
		ml: {
			lines: [
				'Models that read buildings’ data can forecast them and run their plant better.',
				'What is learned in some buildings travels to a new one, which forecasts with it.'
			],
			reading: { name: 'Structure.', how: 'Edges as a line drawing; links carry a shared model between towers.' },
			credit: 'Temporary stock · Stephen JG, CC BY-SA 2.0',
			side: 'left',
			scrim: 'ends'
		},
		exergy: {
			lines: [
				'Energy is never used up, but its quality is. Exergy shows where the useful part goes.',
				'Along the flow the band narrows: each step loses a share that can no longer do work.'
			],
			reading: { name: 'Quality.', how: 'Warm where heat can still do work, grey where little is left.' },
			credit: 'Temporary stock · K. Miller, Pexels',
			side: 'right'
		}
	};

	let reduced = $state(false);
	let light = $state(false);
	let solid = $state(false);

	onMount(() => {
		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		reduced = mq.matches;
		const pub = document.getElementById('publications');
		let raf = 0;
		const read = () => {
			raf = 0;
			solid = window.scrollY > window.innerHeight * 0.75;
			if (!pub) return;
			const r = pub.getBoundingClientRect();
			light = r.top < 40 && r.bottom > 40;
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(read);
		};
		read();
		window.addEventListener('scroll', on, { passive: true });
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('scroll', on);
		};
	});
</script>

<svelte:head>
	<title>betlab · L1 · Reading lens</title>
	<link rel="icon" href="data:," />
	<meta
		name="description"
		content="Direction study L1 for the betlab landing page: real photographs read through a lens — heat, an x-ray of edges, forecast bands, transfer between towers, heat quality."
	/>
</svelte:head>

<div class="l1" id="top">
	<Nav {light} {solid} />
	<main>
		{#key reduced}
			<Opening {reduced} />
			<Intro {scenes} {readings} {reduced} />
			{#each topics as t, i (t.id)}
				{@const c = copy[t.id]}
				<Topic
					id={t.id}
					index={String(i + 2).padStart(2, '0')}
					title={t.en}
					lines={c.lines}
					reading={c.reading}
					credit={c.credit}
					paper={papers.find((p) => p.topic === t.id)}
					side={c.side}
					scrim={c.scrim}
					config={scenes[t.id]}
					alt={scenes[t.id].photo.alt}
					{reduced}
				>
					{#snippet overlay(v)}
						{#if t.id === 'network'}
							<NetworkLayer view={v} />
						{:else if t.id === 'probabilistic'}
							<BandsLayer view={v} />
						{:else if t.id === 'ml'}
							<TransferLayer view={v} />
						{:else}
							<QualityLayer view={v} />
						{/if}
					{/snippet}
				</Topic>
			{/each}
			<Work {reduced} />
			<Papers {scenes} {readings} {reduced} />
			<Closing {reduced} />
		{/key}
	</main>
</div>

<SpikeBadge label="L1" />

<style>
	.l1 {
		--stage: #0b0c0d;
		--text: #ecebe6;
		--text-2: rgba(236, 235, 230, 0.8);
		--muted: #9a9993;
		--rule: rgba(236, 235, 230, 0.16);
		--paper: #dedcd5;
		--ink: #121314;
		--ink-2: #4b4b48;
		--ink-rule: rgba(18, 19, 20, 0.2);
		--gutter: 48px;
		--sans: 'Hanken Grotesk Variable', system-ui, sans-serif;
		--mono: 'Spline Sans Mono Variable', ui-monospace, monospace;
		background: var(--stage);
		color: var(--text);
		font: 300 16px/1.5 var(--sans);
		-webkit-font-smoothing: antialiased;
	}
	:global(html),
	:global(body) {
		margin: 0;
		background: #0b0c0d;
	}
	:global(::selection) {
		background: rgba(236, 235, 230, 0.25);
	}
	@media (max-width: 720px) {
		.l1 {
			--gutter: 16px;
		}
	}
</style>
