<script lang="ts">
	// The panel's chart of a double skin (?open=g10): the street, the air between the two skins of glass and the
	// rooms, side by side on one scale of temperature, each value written on its own level and each place named under
	// it, so the chart is its own table. As the year turns the levels slide to where they stand in the other season.
	import type { Chart } from './types.js';

	let {
		chart,
		low = false
	}: {
		chart: Extract<Chart, { kind: 'skins' }>;
		/** On a band under the frame (?panel=c): as high as the other charts there. */
		low?: boolean;
	} = $props();

	/** Up the scale from its foot (0..1), as far as a thing standing on it is moved. */
	const up = (v: number, more = '') => `0 calc(var(--p) * ${(-v).toFixed(4)}${more})`;
	const two = $derived(chart.at.length > 1);
</script>

<div class="cut" class:low class:two style:--cool={chart.warmth[0]} style:--warm={chart.warmth[1]}>
	<div class="plot" aria-hidden="true">
		{#each chart.at as s, j (j)}
			<div class="state" class:winter={j === 1}>
				<!-- the street's own temperature, carried on between the skins -->
				<i class="level out on" style:translate={up(s.gap[0] < s.street ? s.gap[0] : s.street)}></i>
				<!-- and what the gap has over it, all of it: streaming upward while both vents are open -->
				<i class="band" style:height="calc(var(--p) * {Math.max(s.gap[1] - s.street, 0).toFixed(4)})" style:translate={up(s.street)}>
					<b style:opacity={j === 1 ? 0 : (1 - Math.max(chart.shut[0], chart.shut[1])).toFixed(3)}></b>
				</i>
				<i class="level street" style:translate={up(s.street)}></i>
				<i class="level gap" style:translate={up(s.gap[1])}></i>
				<i class="level rooms" style:translate={up(s.room)}></i>
			</div>
		{/each}
		<!-- the outer pane, the inner double pane, and what shuts the gap between them at its foot and its top -->
		<i class="skin outer"></i><i class="skin inner"></i>
		<i class="vent foot" style:scale="{chart.shut[0].toFixed(3)} 1"></i><i class="vent top" style:scale="{chart.shut[1].toFixed(3)} 1"></i>
	</div>
	<dl>
		{#each chart.words as word, k (k)}
			<div>
				<dt>{word}</dt>
				{#each chart.at as s, j (j)}
					{@const v = [s.street, s.gap[1], s.room][k]}
					<dd class:winter={j === 1} class:warm={k === 1} style:translate={j === 1 && k ? up(v, ' + 100% + 4px') : up(v, ' - 4px')}>{#if s.heard}<span aria-hidden="true">{s.says[k]}</span><span class="heard">{s.heard[k]}</span>{:else}{s.says[k]}{/if}</dd>
				{/each}
			</div>
		{/each}
	</dl>
</div>

<style>
	.cut {
		--p: var(--plot, 86px);
		--a: 34%;
		--b: 66%;
		position: relative;
		color: #fff;
	}
	.cut.low {
		--p: 52px;
		width: 340px;
		max-width: 100%;
	}
	.plot {
		position: relative;
		height: var(--p);
	}
	i {
		position: absolute;
		left: 0;
		bottom: 0;
	}
	.level {
		height: 2px;
		margin-bottom: -1px;
		border-radius: 1px;
		background: rgb(255 255 255 / 0.92);
	}
	.street {
		width: calc(var(--a) - 1px);
	}
	.rooms {
		left: calc(var(--b) + 6px);
		right: 0;
	}
	.gap,
	.band,
	.on {
		left: calc(var(--a) + 1px);
		right: calc(100% - var(--b) + 1px);
	}
	.gap {
		background: var(--warm);
	}
	.on {
		height: 1px;
		margin-bottom: -0.5px;
		border-radius: 0;
		background: repeating-linear-gradient(90deg, rgb(255 255 255 / 0.6) 0 4px, transparent 4px 7px);
	}
	/* what the sun has given the gap's air, over the street's */
	.band {
		overflow: hidden;
		background: linear-gradient(to top in oklab, color-mix(in oklab, var(--warm) 30%, transparent), color-mix(in oklab, var(--warm) 72%, transparent));
	}
	/* (fine threads going up through it, every other one half a breath behind) */
	.band b {
		position: absolute;
		inset: 0 0 -16px;
		animation: rise 1.1s linear infinite;
	}
	.band b::before,
	.band b::after {
		content: '';
		position: absolute;
		inset: 0;
		background: repeating-linear-gradient(to top, rgb(255 255 255 / 0) 0 2px, rgb(255 255 255 / 0.8) 11px, rgb(255 255 255 / 0) 14px 16px);
		-webkit-mask-image: repeating-linear-gradient(90deg, transparent 0 6px, #000 6px 7px, transparent 7px 18px);
		mask-image: repeating-linear-gradient(90deg, transparent 0 6px, #000 6px 7px, transparent 7px 18px);
	}
	.band b::after {
		background-position: 0 8px;
		-webkit-mask-position: 9px 0;
		mask-position: 9px 0;
	}
	@keyframes rise {
		to {
			transform: translateY(-16px);
		}
	}
	.skin {
		top: 0;
		width: 1px;
		background: rgb(255 255 255 / 0.5);
	}
	.outer {
		left: var(--a);
	}
	.inner {
		left: var(--b);
		width: 4px;
		border: solid rgb(255 255 255 / 0.5);
		border-width: 0 1px;
		box-sizing: border-box;
		background: none;
	}
	.vent {
		left: var(--a);
		right: calc(100% - var(--b));
		height: 1px;
		background: rgb(255 255 255 / 0.5);
		transform-origin: 0 50%;
	}
	.top {
		bottom: auto;
		top: 0;
	}
	dl {
		position: absolute;
		inset: 0;
		margin: 0;
		display: grid;
		grid-template-columns: var(--a) calc(var(--b) - var(--a)) 1fr;
	}
	.cut::after {
		content: '';
		display: block;
		height: 20px;
	}
	dl div {
		position: relative;
		text-align: center;
	}
	dl div:last-child {
		padding-left: 6px;
	}
	dt {
		position: absolute;
		left: -20px;
		right: -20px;
		bottom: 0;
		font-size: 13px;
		line-height: 16px;
		white-space: nowrap;
		color: rgb(255 255 255 / 0.78);
	}
	div:last-child > dt {
		right: -26px;
	}
	dd {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 20px;
		margin: 0;
		font-weight: 500;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	dl div:last-child dd {
		left: 6px;
	}
	.heard {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	dd.warm {
		color: var(--warm);
	}
	/* two seasons at once: the winter's levels and values in one cool white, the summer's as they are */
	.two {
		--winter: oklch(0.84 0.07 235);
	}
	.two dd {
		font-size: 13px;
	}
	.two .winter .level:not(.on) {
		background: var(--winter);
	}
	.two dd.winter {
		color: var(--winter);
	}
	.two .winter .on {
		background: repeating-linear-gradient(90deg, color-mix(in oklab, var(--winter) 70%, transparent) 0 4px, transparent 4px 7px);
	}
	/* (a reading comes about seven times a second: each step takes as long as the next one is away) */
	.level,
	.band,
	dd {
		transition:
			translate 0.16s linear,
			height 0.16s linear;
	}
	.vent {
		transition: scale 0.16s linear;
	}
	@media (prefers-reduced-motion: reduce) {
		.level,
		.band,
		.vent,
		dd {
			transition: none;
		}
		.band b {
			animation: none;
		}
	}
	/* The ways that lay the panel on the picture with no slate behind it (panel.svelte.ts) */
	@media not ((max-width: 900px) and (orientation: portrait)) {
		:global(:root:is([data-e2-panel='a'], [data-e2-panel='d'], [data-e2-panel='g'], [data-e2-panel='h'], [data-e2-panel='r'])) .plot {
			filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.6));
		}
		:global(:root:is([data-e2-panel='a'], [data-e2-panel='g'], [data-e2-panel='h'], [data-e2-panel='r'])) dt {
			color: rgb(255 255 255 / 0.9);
		}
	}
</style>
