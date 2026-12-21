<script lang="ts">
	// The share of old homes, region by region, drawn as pencil bars against the half: each bar is drawn out
	// to its length when its step is reached, and its figure counts up with it.
	import type { Private } from '../../about/facts.js';
	import { E } from './copy.js';
	import { stroke } from './pencil.js';

	let { stats, on = false }: { stats: Private['stats']; on?: boolean } = $props();

	/** the bars run 0 to 80 percent across their width, so the differences between regions read */
	const MAX = 80;
	const W = 100;
	const at = (v: number) => (v / MAX) * W;
	const half = at(50);
	const halfLine = stroke(half, 0, half, 100, 7, 0.3);
</script>

<figure class="bars" class:on>
	<figcaption class="what">{stats.label}<span class="note">{stats.note}</span></figcaption>
	<div class="plot">
	<ol>
		{#each stats.items as it, i (it.region)}
			<li style:--i={i}>
				<span class="region">{it.region}</span>
				<span class="track">
					<span class="bar" style:--to="{at(it.value)}%"></span>
				</span>
				<span class="value num">{it.value.toFixed(1)}<span class="pc">%</span></span>
			</li>
		{/each}
	</ol>
	<div class="half" aria-hidden="true">
		<svg viewBox="0 0 {W} 100" preserveAspectRatio="none"><path d={halfLine} /></svg>
		<span style:left="{half}%">{E.half}</span>
	</div>
	</div>
	<p class="src">{E.sourceWord} {stats.source}</p>
</figure>

<style>
	.bars {
		position: relative;
		margin: 0;
		--lab: 6.2em;
		--val: clamp(92px, 9vw, 132px);
	}
	.plot {
		position: relative;
		padding-top: 22px;
	}
	.what {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-2);
		line-height: 1.5;
		margin-bottom: 18px;
		word-break: keep-all;
	}
	.note {
		margin-left: 0.6em;
		color: var(--paper-ink-3);
		font-weight: 400;
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 14px;
	}
	li {
		display: grid;
		grid-template-columns: var(--lab) minmax(0, 1fr) var(--val);
		align-items: center;
		column-gap: 14px;
	}
	.region {
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
		white-space: nowrap;
	}
	.track {
		position: relative;
		height: 22px;
	}
	.bar {
		position: absolute;
		inset: 3px auto 3px 0;
		width: var(--to);
		transform-origin: left center;
		transform: scaleX(0);
		/* a pencil-hatched bar: diagonal strokes inside a drawn edge */
		background: repeating-linear-gradient(-55deg, var(--pencil) 0 1.2px, transparent 1.2px 6px);
		border: 1.4px solid var(--pencil);
		transition: transform 1100ms cubic-bezier(0.3, 0.1, 0.2, 1) calc(var(--i) * 160ms);
	}
	li:first-child .bar {
		background: repeating-linear-gradient(-55deg, var(--lamp-deep) 0 1.4px, transparent 1.4px 5px);
		border-color: var(--lamp-deep);
	}
	.on .bar {
		transform: scaleX(1);
	}
	.value {
		font-size: clamp(28px, 2.6vw, 40px);
		font-weight: 300;
		line-height: 1;
		color: var(--paper-ink);
		text-align: right;
		white-space: nowrap;
		opacity: 0;
		transition: opacity 500ms ease calc(400ms + var(--i) * 160ms);
	}
	.on .value {
		opacity: 1;
	}
	.pc {
		font-size: 0.5em;
		margin-left: 2px;
		color: var(--paper-ink-2);
	}
	.half {
		position: absolute;
		left: calc(var(--lab) + 14px);
		right: calc(var(--val) + 14px);
		top: 18px;
		bottom: -6px;
		pointer-events: none;
	}
	.half svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.half path {
		fill: none;
		stroke: var(--paper-ink-3);
		stroke-width: 1.2;
		stroke-dasharray: 3 4;
		vector-effect: non-scaling-stroke;
	}
	.half span {
		position: absolute;
		top: -20px;
		transform: translateX(-50%);
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
		white-space: nowrap;
	}
	.src {
		margin: 22px 0 0;
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
	}
	@media (prefers-reduced-motion: reduce) {
		.bar,
		.value {
			transition: none;
		}
	}
</style>
