<script lang="ts">
	// S1 v3 — as S1 v2 (the opening starts from the sharp photograph and turns into the dot
	// cloud: lit windows first, then a front outward), but the turn is short: 0.3 screens of
	// scroll. `?turn=auto` plays the turn by itself after load instead; `?turn=<n>` sets the
	// scroll length in screens for tuning.
	// S1 — reality dissolves into the research figure. Every section opens on a real scene drawn
	// as dots (D-family stipple); scrolling, the dots leave and gather into that theme's figure,
	// and clean lines draw over them. The opening city's lights become one flow; the four themes,
	// the cards, the paper table and the closing flow are built from the same material.
	import '@fontsource-variable/onest';
	import '@fontsource-variable/red-hat-mono';
	import { onMount } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import GlassNav from '#lib/s1-reality-v3/GlassNav.svelte';
	import DotScene from '#lib/s1-reality-v3/DotScene.svelte';
	import TopicScene from '#lib/s1-reality-v3/TopicScene.svelte';
	import ResearchIntro from '#lib/s1-reality-v3/ResearchIntro.svelte';
	import Work from '#lib/s1-reality-v3/Work.svelte';
	import Papers from '#lib/s1-reality-v3/Papers.svelte';
	import Closing from '#lib/s1-reality-v3/Closing.svelte';
	import { opening } from '#lib/s1-reality-v3/figures/opening.js';
	import { network } from '#lib/s1-reality-v3/figures/network.js';
	import { probabilistic } from '#lib/s1-reality-v3/figures/probabilistic.js';
	import { ml } from '#lib/s1-reality-v3/figures/ml.js';
	import { exergy } from '#lib/s1-reality-v3/figures/exergy.js';
	import type { FigureBuilder } from '#lib/s1-reality-v3/types.js';
	import { papers, topics, type TopicId } from '#lib/content.js';

	const M = '/s1-reality/media';
	const scenes: Record<
		TopicId,
		{
			builder: FigureBuilder;
			photo: [string, string];
			side: 'left' | 'right';
			line: string;
			figureLine: string;
			scene: string;
			credit: string;
		}
	> = {
		network: {
			builder: network,
			photo: [`${M}/pipes-2000.webp`, `${M}/pipes-1200.webp`],
			side: 'right',
			line: 'Pipes, panels and plant rooms already form a network. We design it and run it as one.',
			figureLine: 'Supply runs warm, return runs cool: sources, storage and buildings sized and controlled together.',
			scene: 'Service pipes on a brick wall',
			credit: 'Temporary stock · J. Buchanan, Pexels'
		},
		probabilistic: {
			builder: probabilistic,
			photo: [`${M}/facade-2000.webp`, `${M}/facade-1200.webp`],
			side: 'left',
			line: 'A building never uses exactly what was forecast. We say how far off a forecast may be.',
			figureLine: 'Lit windows fall into samples: a band that widens, and the spread it ends in.',
			scene: 'An office facade, windows lit',
			credit: 'Temporary stock · M. Reding, Pexels'
		},
		ml: {
			builder: ml,
			photo: [`${M}/panel-2000.webp`, `${M}/panel-1200.webp`],
			side: 'right',
			line: 'Models that read a building’s data can forecast it, and run its plant better.',
			figureLine: 'A pattern learned in one building travels to another, which forecasts with it.',
			scene: 'A plant control desk',
			credit: 'Temporary stock · D. Ponomarev, Pexels'
		},
		exergy: {
			builder: exergy,
			photo: [`${M}/heat-2000.webp`, `${M}/heat-1200.webp`],
			side: 'left',
			line: 'Energy is never used up, but its quality is. Exergy shows where the useful part goes.',
			figureLine: 'Colour follows quality: deep and warm at the source, grey where little work is left.',
			scene: 'Cooling towers and steam',
			credit: 'Temporary stock · K. Miller, Pexels'
		}
	};

	let reduced = $state(false);
	let mounted = $state(false);
	// The opening is pinned for TURN + MORPH viewport heights: the turn (photo -> dots) first,
	// then S1's own opening timeline, which keeps its original 1.5-screen length.
	const TURN_DEFAULT = 0.3;
	const MORPH = 1.5;
	// ?turn=auto: hold the photo, then turn on a clock (seconds)
	const AUTO_HOLD = 1.3;
	const AUTO_DUR = 1.6;
	// in auto mode the entry reveal runs 4x faster (about 0.7 s); the turn starts AUTO_HOLD
	// after the stage opens, so the full photo stands for about half a second before it
	const AUTO_REVEAL = 0;
	let openedAt = 0;
	let turnLen = $state(TURN_DEFAULT);
	let auto = $state(false);
	let progress = $state(0);
	let turn = $state(0);
	let scrollY = $state(0);
	let openEnd = $state(99999);
	let closeTop = $state(99999);
	let opener: HTMLElement;

	const continued = $derived(!reduced && progress > 0.3);
	const compact = $derived(scrollY > 40);
	const light = $derived(scrollY > openEnd - 40 && scrollY < closeTop - 40);

	onMount(() => {
		reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const q = new URLSearchParams(window.location.search).get('turn');
		if (q === 'auto') {
			auto = true;
			turnLen = 0;
		} else if (q !== null && Number.isFinite(Number(q)) && Number(q) > 0) {
			turnLen = Math.min(3, Number(q));
		}
		let raf = 0;
		// auto clock: eased 0..1; scrolling before it ends makes it finish within ~0.3 s
		let autoT = 0;
		let autoRaf = 0;
		let lastNow = performance.now();
		const autoTick = (now: number) => {
			// wall-clock: a dropped frame must not stretch the turn
			const dt = Math.min(0.5, (now - lastNow) / 1000);
			lastNow = now;
			const hurry = window.scrollY > 4;
			// the hold counts from when the photo is on screen (stage opened + its short reveal)
			const held = openedAt > 0 && (now - openedAt) / 1000 > AUTO_HOLD + AUTO_REVEAL;
			if (held || hurry) autoT += dt / (hurry ? 0.3 : AUTO_DUR);
			autoT = Math.min(1, autoT);
			const x = autoT;
			turn = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
			autoRaf = autoT < 1 ? requestAnimationFrame(autoTick) : 0;
		};
		if (auto && !reduced) autoRaf = requestAnimationFrame(autoTick);
		const read = () => {
			raf = 0;
			const vh = window.innerHeight || 1;
			const r = opener.getBoundingClientRect();
			const scrolled = Math.max(0, -r.top) / vh;
			if (!auto) turn = turnLen > 0 ? Math.min(1, scrolled / turnLen) : 1;
			progress = Math.min(1, Math.max(0, (scrolled - turnLen) / MORPH));
			scrollY = window.scrollY;
			openEnd = r.bottom + window.scrollY;
			const closing = document.querySelector('.closing');
			closeTop = closing ? closing.getBoundingClientRect().top + window.scrollY : 99999;
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(read);
		};
		read();
		mounted = true;
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => {
			cancelAnimationFrame(raf);
			cancelAnimationFrame(autoRaf);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		};
	});
</script>

<svelte:head>
	<title>betlab · S1 v3 · Reality dissolves into the research figure</title>
	<link rel="icon" href="data:," />
	<meta
		name="description"
		content="Direction study S1 for the betlab landing page: real scenes drawn as dots that dissolve into each research theme's figure."
	/>
</svelte:head>

<div class="page" id="top">
	<GlassNav {compact} {light} />

	<main>
		<section
			class="opening"
			class:reduced
			aria-labelledby="s1-line"
			bind:this={opener}
			style:height={reduced ? undefined : `${100 + Math.round(turnLen * 100) + MORPH * 100}svh`}
		>
			<div class="stage" class:continued>
				{#if mounted}
					<DotScene
						builder={opening}
						photo={[`${M}/city-2400.webp`, `${M}/city-2400.webp`]}
						still="{M}/city-2400.webp"
						alt="A harbour city at dusk, lit windows"
						{progress}
						enter={1}
						{reduced}
						theme="dark"
						reveal="blob"
						dim={0.55}
						seed={20261203}
						morphAt={[0.1, 0.66]}
						reducedAt={0}
						{turn}
						openSpeed={auto ? 4 : 1}
						onopen={() => (openedAt = performance.now())}
					/>
				{/if}
				<div class="scrim" aria-hidden="true"></div>
				<h1 id="s1-line" class="line">
					<span class="part one">Every lit window is a data point,</span>
					<span class="part two"><span aria-hidden="true">…</span>and every point can make a city work better.</span>
				</h1>
				<p class="hint"><span class="paren">(</span> Scroll to follow the light <span class="paren">)</span></p>
				<p class="stock">Temporary stock · K. Trolle, CC BY 4.0, modified</p>
			</div>
		</section>

		<ResearchIntro {reduced} />

		{#each topics as t, i (t.id)}
			{@const s = scenes[t.id]}
			<TopicScene
				id={t.id}
				index={String(i + 2).padStart(2, '0')}
				title={t.en}
				line={s.line}
				figureLine={s.figureLine}
				scene={s.scene}
				credit={s.credit}
				photo={s.photo}
				builder={s.builder}
				side={s.side}
				paper={papers.find((p) => p.topic === t.id)}
				{reduced}
				seed={101 + i * 17}
			/>
		{/each}

		<Work {reduced} />
		<Papers {reduced} />
	</main>
	<Closing {reduced} />
</div>

<SpikeBadge label="S1 v3" />

<style>
	.page {
		--cream: #f5f1e8;
		--ink: #141412;
		--rule: #c9c4b9;
		--muted: #66625a;
		--ochre: #a8662b;
		--ochre-text: #8a5121;
		--ease: cubic-bezier(0.4, 0.25, 0.2, 1);
		--display: 'Onest Variable', system-ui, sans-serif;
		--mono: 'Red Hat Mono Variable', ui-monospace, monospace;
		background: var(--cream);
		color: var(--ink);
		font: 400 16px/24px var(--display);
	}
	:global(html),
	:global(body) {
		margin: 0;
		background: #0b0e14;
	}
	:global(::selection) {
		background: rgba(168, 102, 43, 0.25);
	}

	/* ---------- opening ---------- */
	.opening {
		position: relative;
		/* 100 + (TURN 30 + MORPH 150); the page sets it inline from ?turn= */
		height: 280svh;
		background: #0b0e14;
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		isolation: isolate;
	}
	.scrim {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			linear-gradient(to top, rgba(6, 8, 12, 0.6) 0%, rgba(6, 8, 12, 0.22) 22%, rgba(6, 8, 12, 0) 40%),
			linear-gradient(to bottom, rgba(6, 8, 12, 0.3) 0%, rgba(6, 8, 12, 0) 16%);
	}
	.line {
		position: absolute;
		left: 50%;
		bottom: 88px;
		transform: translateX(-50%);
		width: min(1100px, calc(100% - 32px));
		margin: 0;
		display: grid;
		text-align: center;
		color: var(--cream);
		font: 500 52px/1 var(--display);
		letter-spacing: -0.028em;
		text-wrap: balance;
		text-shadow: 0 2px 28px rgba(6, 8, 12, 0.35);
	}
	.part {
		grid-area: 1 / 1;
		align-self: end;
		transition:
			opacity 0.7s var(--ease),
			transform 0.9s var(--ease),
			filter 0.7s var(--ease);
	}
	.one {
		animation: rise 1s var(--ease) 1.1s backwards;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(14px);
		}
	}
	.two {
		opacity: 0;
		transform: translateY(28px);
		filter: blur(6px);
	}
	.continued .one {
		opacity: 0;
		transform: translateY(-36px);
		filter: blur(6px);
	}
	.continued .two {
		opacity: 1;
		transform: none;
		filter: none;
	}
	.hint {
		position: absolute;
		left: 50%;
		bottom: 44px;
		transform: translateX(-50%);
		margin: 0;
		white-space: nowrap;
		font: 400 13px/1 var(--mono);
		letter-spacing: 0.02em;
		color: rgba(245, 241, 232, 0.88);
		animation: fade 0.8s ease 1.7s backwards;
		transition: opacity 0.6s var(--ease);
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	.paren {
		color: #e0a25e;
	}
	.continued .hint {
		opacity: 0;
	}
	.stock {
		position: absolute;
		right: 12px;
		bottom: 10px;
		margin: 0;
		font: 400 10.5px/1.2 var(--mono);
		color: rgba(245, 241, 232, 0.74);
	}

	@media (max-width: 640px) {
		.scrim {
			background:
				linear-gradient(to top, rgba(6, 8, 12, 0.72) 0%, rgba(6, 8, 12, 0.4) 24%, rgba(6, 8, 12, 0) 44%),
				linear-gradient(to bottom, rgba(6, 8, 12, 0.3) 0%, rgba(6, 8, 12, 0) 14%);
		}
		.line {
			bottom: 80px;
			font-size: clamp(32px, 9.4vw, 42px);
			line-height: 1.02;
		}
		.hint {
			bottom: 44px;
			font-size: 12px;
		}
		.stock {
			font-size: 9.5px;
			max-width: 56%;
			text-align: right;
		}
	}

	/* reduced motion: the opening is one still screen with the first sentence */
	.opening.reduced {
		height: 100svh;
	}
	@media (prefers-reduced-motion: reduce) {
		.one,
		.hint {
			animation: none;
		}
		.part,
		.hint {
			transition: none;
		}
		.two {
			display: none;
		}
	}
</style>
