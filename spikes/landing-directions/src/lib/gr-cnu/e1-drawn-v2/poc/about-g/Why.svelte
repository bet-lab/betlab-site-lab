<script lang="ts">
	// Part 01 of the wall, why the programme was set up. The three reasons on three typed slips; the thermal
	// print and the photograph of an old public building, where the heat goes; and the printed chart of how
	// many homes in the region are past thirty years — drawn here, its bars running out to their share as the
	// sheet comes into view and a lamp-coloured pencil ringing the region with the most. A pointer or a key on
	// a bar sets its figure large at the head of the sheet. The conclusion closes the part on tracing paper.
	import Lines from '../../walk/Lines.svelte';
	import { ABOUT, PRIVATE } from '../../about/facts.js';
	import Pinned from './Pinned.svelte';
	import ZoneHead from './ZoneHead.svelte';
	import { nb } from './copy.js';
	import { arrive, seenOnce } from './view.js';

	const stats = PRIVATE?.stats ?? null;
	const top = stats ? stats.items.reduce((a, b) => (b.value > a.value ? b : a)) : null;
	let pick = $state(-1);
	let drawn = $state(false);
	const shown = $derived(stats ? (pick >= 0 ? stats.items[pick] : top!) : null);
	/** the bars are drawn on a scale from nothing to every home */
	const SCALE = [0, 25, 50, 75, 100];
</script>

<section class="zone" id="why" aria-labelledby="why-head" {@attach arrive}>
	<ZoneHead id="why" name={ABOUT.why.head} />

	<div class="grid">
		<ol class="slips">
			{#each ABOUT.why.lines as l, i (l.key)}
				<li class="slip sheet arrive" style:--r="{[-1.2, 0.8, -0.5][i]}deg" style:transition-delay="{i * 90}ms">
					<span class="pin top"></span>
					<span class="key">{l.key}</span>
					<p>{nb(l.line)}</p>
				</li>
			{/each}
		</ol>

		<div class="photos">
			<div class="p-thermal arrive"><Pinned thing="thermal" fix="tape" /></div>
			<div class="p-site arrive"><Pinned thing="site" fix="pin" /></div>
		</div>

		{#if stats && shown}
			<figure class="chart sheet arrive" {@attach seenOnce(() => (drawn = true), 0.4)} class:drawn>
				<figcaption>
					<span class="what">{stats.label}</span>
					<span class="when">{stats.note}</span>
				</figcaption>
				<p class="big" aria-live="polite">
					<span class="region">{shown.region}</span>
					<span class="value num">{shown.value}<small>%</small></span>
				</p>
				<div class="bars" role="group" aria-label={stats.label} style:--rows={stats.items.length}>
					<div class="scale" aria-hidden="true">
						{#each SCALE as s (s)}<span style:left="{s}%">{s}</span>{/each}
						<i class="half" style:left="50%"></i>
					</div>
					{#each stats.items as it, i (it.region)}
						<button
							type="button"
							class="bar"
							class:top={it === top}
							class:on={shown === it}
							style:--v={it.value / 100}
							style:--i={i}
							onpointerenter={() => (pick = i)}
							onfocus={() => (pick = i)}
							onclick={() => (pick = i)}
							aria-pressed={shown === it}
						>
							<span class="name">{it.region}</span>
							<span class="track"><span class="fill"></span></span>
							<span class="v num">{it.value}%</span>
						</button>
					{/each}
					<svg class="ring" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" style:--row={top ? stats.items.indexOf(top) : 0}>
						<path
							d="M 6 22 C 5 9, 34 3, 62 4 C 88 5, 97 13, 95 23 C 93 34, 66 38, 40 37 C 17 36, 4 31, 8 18"
							pathLength="1"
						/>
					</svg>
				</div>
				<p class="source">{stats.source}</p>
				<span class="tape top"></span>
			</figure>
		{/if}
	</div>

	<div class="then sheet trace arrive">
		<span class="pin lamp top"></span>
		<p><Lines lines={ABOUT.why.then} /></p>
	</div>
</section>

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
		align-items: start;
	}
	.slips {
		grid-column: 1 / -1;
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(20px, 2.6vw, 40px);
	}
	.slip {
		padding: 30px 24px 22px;
		rotate: var(--r);
	}
	.key {
		display: block;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--lamp-deep);
		margin-bottom: 8px;
	}
	.slip p {
		color: var(--paper-ink);
	}

	.photos {
		grid-column: 1 / 7;
		position: relative;
		padding-bottom: 12%;
		margin-top: clamp(16px, 2vw, 32px);
	}
	.p-thermal {
		width: 96%;
		rotate: -1.4deg;
	}
	.p-site {
		position: absolute;
		right: -4%;
		bottom: -4%;
		width: 52%;
		rotate: 3deg;
	}

	/* the printed chart */
	.chart {
		grid-column: 7 / -1;
		margin: clamp(16px, 2vw, 32px) 0 0;
		padding: clamp(28px, 3vw, 40px) clamp(24px, 2.8vw, 40px) 22px;
		rotate: 0.7deg;
	}
	figcaption {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 12px;
		align-items: baseline;
	}
	.what {
		font-weight: var(--fw-item);
		color: var(--paper-ink);
	}
	.when {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.big {
		display: flex;
		align-items: baseline;
		gap: 16px;
		margin: 18px 0 22px;
	}
	.region {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-2);
		min-width: 5.5em;
	}
	.value {
		font-size: clamp(56px, 6.4vw, 92px);
		font-weight: 300;
		line-height: 1;
		letter-spacing: -0.03em;
		color: var(--paper-ink);
	}
	.value small {
		font-size: 0.4em;
		margin-left: 4px;
		letter-spacing: 0;
	}
	.bars {
		position: relative;
		padding-top: 22px;
	}
	.scale {
		position: absolute;
		inset: 0 0 0 calc(7em + 12px);
		margin-right: 4.2em;
		pointer-events: none;
	}
	.scale span {
		position: absolute;
		top: 0;
		translate: -50% 0;
		font-size: 11px;
		color: var(--paper-ink-3);
		font-variant-numeric: tabular-nums;
	}
	.scale span::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 18px;
		height: calc(var(--rows, 3) * 52px);
		border-left: 1px solid var(--paper-rule);
	}
	.half {
		position: absolute;
		top: 18px;
		bottom: 0;
		border-left: 1px dashed var(--paper-ink-3);
	}
	.bar {
		all: unset;
		box-sizing: border-box;
		display: grid;
		grid-template-columns: 7em minmax(0, 1fr) 4.2em;
		gap: 12px;
		align-items: center;
		width: 100%;
		height: 52px;
		cursor: pointer;
		position: relative;
	}
	.bar:focus-visible {
		outline: 2px solid var(--lamp-deep);
		outline-offset: 2px;
	}
	.name {
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
		white-space: nowrap;
	}
	.track {
		position: relative;
		height: 18px;
	}
	.fill {
		position: absolute;
		inset: 0 auto 0 0;
		width: calc(var(--v) * 100%);
		background: #5c636c;
		transform-origin: left;
		scale: 0 1;
		transition:
			scale 1100ms cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i) * 140ms + 100ms),
			background-color 200ms ease;
	}
	.drawn .fill {
		scale: 1 1;
	}
	.bar.top .fill {
		background: var(--paper-ink);
	}
	.bar.on .fill {
		background: var(--lamp-deep);
	}
	.bar.on .name {
		color: var(--paper-ink);
		font-weight: var(--fw-ui);
	}
	.v {
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
		text-align: right;
	}
	/* the pencil ring round the region with the most, drawn once the bars are out */
	/* round the figure at the end of that region's bar */
	.ring {
		position: absolute;
		right: -0.9em;
		top: calc(22px + var(--row) * 52px - 4px);
		width: 6em;
		height: 60px;
		overflow: visible;
		pointer-events: none;
	}
	.ring path {
		fill: none;
		stroke: var(--glow);
		stroke-width: 1.6;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 900ms cubic-bezier(0.5, 0.1, 0.3, 1) 1300ms;
	}
	.drawn .ring path {
		stroke-dashoffset: 0;
	}
	.source {
		margin-top: 20px;
		padding-top: 12px;
		border-top: 1px solid var(--paper-rule);
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
	}

	.then {
		width: min(760px, 100%);
		box-sizing: border-box;
		margin: clamp(72px, 8vw, 120px) auto 0;
		padding: 40px clamp(24px, 4vw, 56px) 34px;
		rotate: -0.5deg;
	}
	.then p {
		font-size: var(--fs-head);
		line-height: 1.45;
		letter-spacing: var(--ls-head);
		color: var(--paper-ink);
		text-align: center;
	}

	@media (max-width: 1100px) {
		.photos {
			grid-column: 1 / -1;
			width: min(640px, 92%);
		}
		.chart {
			grid-column: 1 / -1;
			margin-top: 24px;
		}
	}
	@media (max-width: 860px) {
		.slips {
			grid-template-columns: minmax(0, 1fr);
			gap: 18px;
		}
		.slip:nth-child(2) {
			margin-left: 8%;
		}
	}
	@media (max-width: 720px) {
		.then p {
			font-size: 20px;
			text-align: left;
		}
		.big {
			flex-direction: column;
			gap: 6px;
		}
		.bar {
			grid-template-columns: 5.6em minmax(0, 1fr) 3.6em;
			gap: 8px;
		}
		.scale {
			inset: 0 0 0 calc(5.6em + 8px);
			margin-right: 3.6em;
		}
		.ring {
			right: -1em;
			width: 5.4em;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.fill,
		.ring path {
			transition: none;
		}
	}
</style>
