<script lang="ts">
	// The panel's chart of how good a new building's forecast is, by how long it has been open (scenes/ai-mesh.ts, ?graph=b): on
	// its own it climbs from nothing; with what other buildings have taught it, it is near the top from the start. What lies
	// between the two is the start it is given.
	import { soft } from './soft.js';
	import type { Chart } from './types.js';

	let { chart, low = false }: { chart: Extract<Chart, { kind: 'climb' }>; /** In the line at the picture's foot: no words of its own. */ low?: boolean } = $props();

	const id = $props.id();
	const [W, H] = [256, 76];
	const line = (v: readonly number[], back = false) => soft(v, W, (q) => H - q * (H - 2), back);
	// (the curves are the same with every reading: only how much of them is drawn goes on)
	const alone = $derived(chart.own);
	const helped = $derived(chart.more);
	const own = $derived(line(alone));
	const more = $derived(line(helped));
	const lead = $derived(`${more}${line(alone, true).replace('M', 'L')}Z`);
	const [climbed, ahead] = $derived(chart.told ?? [0, 0]);
	/** How much of a word is there, by how far its line is drawn: none before that has come past its first letters. */
	const there = (to: number, from: number) => Math.min(Math.max((to - from) / 0.14, 0), 1);
</script>

<div class="climb" class:low aria-hidden="true">
	<div class="plot">
		<!-- (stretched to its box, whatever shape that has: its lines keep their width) -->
		<svg viewBox="0 0 {W} {H}" preserveAspectRatio="none">
			<defs>
				<linearGradient id="{id}-lead" gradientUnits="userSpaceOnUse" x1="0" y1="8" x2="74" y2={H}><stop offset="0" stop-color="var(--lit)" stop-opacity="0.42" /><stop offset="0.5" stop-color="var(--lit)" stop-opacity="0.24" /><stop offset="1" stop-color="var(--lit)" stop-opacity="0.1" /></linearGradient>
				<clipPath id="{id}-climbed"><rect x="-4" y="-8" width={climbed * (W + 8)} height={H + 16} /></clipPath>
				<clipPath id="{id}-ahead"><rect x="-4" y="-8" width={ahead * (W + 8)} height={H + 16} /></clipPath>
			</defs>
			<path class="lead" d={lead} fill="url(#{id}-lead)" clip-path="url(#{id}-ahead)" />
			<line class="rule" x1="0" x2={W} y1={H} y2={H} />
			<path class="own" d={own} clip-path="url(#{id}-climbed)" />
			{#if ahead > 0}<path class="more" d={more} clip-path="url(#{id}-ahead)" />{/if}
		</svg>
		{#if !low}
			<!-- (the other's name is in what the panel says over it, in its colour) -->
			{#if !chart.shown}<p class="alone" style:opacity={there(climbed, 0.5)}><span class:off={chart.turned}>{chart.name[0]}</span><span class:off={!chart.turned}>{chart.name[1]}</span></p>{/if}
		{/if}
	</div>
	{#if !low}<p class="ticks">{#each chart.ticks as t (t.at)}<span class:start={t.at === 0} class:close={t.at === 1} style:left="{t.at * 100}%">{t.word}</span>{/each}</p>{/if}
</div>

<style>
	.climb {
		color: #fff;
		font-size: 12px;
		line-height: 1;
	}
	.plot {
		position: relative;
		padding-top: 6px;
	}
	/* (Landing.svelte takes other panels' charts away where a window has little height. This one is what the panel has to say, and
	   stays: in the line at the picture's foot, and on a phone with little height, as low as the room there is) */
	.climb .plot svg {
		display: block;
		width: 100%;
		height: var(--plot, 89px);
		overflow: visible;
	}
	p {
		margin: 0;
	}
	path.own,
	path.more {
		fill: none;
		stroke-linejoin: round;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
		filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.5));
	}
	path.own {
		stroke: #fff;
		stroke-width: 1.5;
	}
	path.more {
		stroke: var(--lit);
		stroke-width: 2;
	}
	.rule {
		stroke: rgb(255 255 255 / 0.4);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}
	.alone {
		position: absolute;
		top: 42%;
		left: 34%;
		display: grid;
		color: rgb(255 255 255 / 0.9);
		white-space: nowrap;
	}
	.alone span {
		grid-area: 1 / 1;
		transition: opacity 0.3s ease;
	}
	.alone span.off {
		opacity: 0;
	}
	.ticks {
		position: relative;
		height: 12px;
		margin-top: 7px;
		color: rgb(255 255 255 / 0.8);
	}
	.ticks span {
		position: absolute;
		top: 0;
		translate: -50% 0;
		white-space: nowrap;
	}
	.ticks .start {
		translate: 0 0;
	}
	.ticks .close {
		translate: -100% 0;
	}
	.low .plot {
		padding: 0;
	}
	.climb.low .plot svg {
		width: clamp(150px, 24vw, 250px);
		height: 32px;
	}
	@media (max-width: 900px) and (orientation: portrait) and (max-height: 720px) {
		.climb:not(.low) .plot svg {
			height: 62px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.alone span {
			transition: none;
		}
	}
</style>
