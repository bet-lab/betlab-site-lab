<script lang="ts">
	// The small panel beside a frame: one chart and two lines, moving with the picture because both
	// are read from the same model.
	import { brief } from './brief.js';
	import type { Reading } from './types.js';
	import ReadoutClimb from './ReadoutClimb.svelte';
	import ReadoutGap from './ReadoutGap.svelte';
	import ReadoutOffice from './ReadoutOffice.svelte';
	import ReadoutWeek from './ReadoutWeek.svelte';

	let {
		reading,
		ink,
		strip = false
	}: {
		reading: Reading;
		ink: string;
		/** The panel lies in one line along the picture's foot (panel.svelte.ts): its title, a low chart and its rows. */
		strip?: boolean;
	} = $props();

	const W = 256;
	const H = 60;
	const y = (v: number) => H - 3 - Math.min(Math.max(v, 0), 1) * (H - 6);
	const path = (v: number[], x0 = 0, x1 = W) =>
		v.map((p, i) => `${i ? 'L' : 'M'}${(x0 + ((x1 - x0) * i) / Math.max(v.length - 1, 1)).toFixed(1)} ${y(p).toFixed(1)}`).join('');
	const area = (hi: number[], lo: number[], x0 = 0, x1 = W) =>
		`${path(hi, x0, x1)}${lo
			.map((p, i) => `L${(x0 + ((x1 - x0) * i) / Math.max(lo.length - 1, 1)).toFixed(1)} ${y(p).toFixed(1)}`)
			.reverse()
			.join('')}Z`;

	const chart = $derived(reading.chart);
	/** The frame writes the rows' values on the picture itself, and the chart has a dot for where it is. */
	const walks = $derived(chart.kind === 'day' || chart.kind === 'plume' || chart.kind === 'cooling');
	/** Two forecasts of a new building, each with a chart of its own kind and what the panel says of it (types.ts: Taught). */
	const taught = $derived(chart.kind === 'week' || chart.kind === 'climb' ? chart : null);

	/** Which mark each of the two lines answers to in the chart; and in one line, with no bars, which of the rows is what a
	 *  chart that stands alone comes to. */
	const keys = $derived(chart.kind === 'errors' && chart.alone ? ['', '', 'ink'] : (({ forecast: ['plain', 'ink'], fall: ['plain', 'ink'], plume: ['plain', 'ink'], odds: ['', 'ink'], skins: [], year: [], roof: [], office: [], errors: [], day: ['plain', 'ink', ''], cooling: ['plain', 'ink'], week: ['plain', 'ink'], climb: ['plain', 'ink'] } as const)[chart.kind] as readonly string[]));
</script>

{#snippet content()}
	{#if chart.kind === 'skins'}
		<!-- (it carries its own names and values; in one line of words there is no room for it: the rows stand alone) -->
		{#if strip}{@render values()}{:else}<ReadoutGap {chart} />{/if}
	{:else if chart.kind === 'week' || chart.kind === 'climb'}
		{#if chart.kind === 'week'}<ReadoutWeek {chart} low={strip} />{:else}<ReadoutClimb {chart} low={strip} />{/if}{@render values()}
	{:else if chart.kind === 'errors' && !strip}
		<!-- (a bar to a row, and its value once the story has come to it: the last is what it comes to) -->
		<dl class="bars" class:alone={chart.alone}>
			{#each reading.rows as [name, value], i (name)}
				<div class:yet={i > chart.now} class:next={chart.next && i === chart.now + 1} class:last={i === reading.rows.length - 1}>
					<dt>{name}</dt>
					<dd><i style:--off={chart.off[i]}></i><span>{value}</span></dd>
				</div>
			{/each}
		</dl>
	{:else if chart.kind !== 'office'}{#if chart.kind !== 'errors'}{@render drawn(chart)}{/if}{@render values()}{/if}
{/snippet}

{#snippet drawn(chart: Exclude<Reading['chart'], { kind: 'skins' | 'office' | 'errors' | 'week' | 'climb' }>)}
	<svg viewBox="0 0 {W} {chart.kind === 'day' && !strip ? H + 15 : H}" aria-hidden="true">
		{#if chart.kind === 'day'}
			{@const g = y(chart.ground)}
			{@const n = chart.air.length - 1}
			{@const k = Math.min(Math.floor(chart.now * n), n - 1)}
			{@const v = chart.air[k] + (chart.air[k + 1] - chart.air[k]) * (chart.now * n - k)}
			<!-- what the air is short of the ground -->
			<path class="fill" d={area(chart.air.map(() => chart.ground), chart.air.map((a) => Math.min(a, chart.ground)))} />
			<line class="inkline" x1="0" x2={W} y1={g} y2={g} />
			<path class="plain" d={path(chart.air)} />
			<!-- now: how far the air stands from the ground -->
			<line class="now gap" x1={chart.now * W} x2={chart.now * W} y1={g} y2={y(v)} />
			<circle class="at" cx={chart.now * W} cy={y(v)} r={strip ? 6.5 : 3.4} />
			<text class="end" x={W * 0.72} y={g - 6} text-anchor="middle">{chart.names[1]}</text>
			<text class="end" x={W * 0.5} y={y(chart.air[Math.round(n * 0.5)]) + 13} text-anchor="end">{chart.names[0]}</text>
			{#each chart.words as w (w.word)}<text class="end" x={w.at * W} y={H + 12} text-anchor="middle">{w.word}</text>{/each}
		{:else if chart.kind === 'forecast'}
			{@const x = chart.now * W}
			<path class="fill" d={area(chart.ahead.map((v, i) => v + chart.spread[i]), chart.ahead.map((v, i) => v - chart.spread[i]), x, W)} />
			<path class="plain" d={path(chart.past, 0, x)} />
			<path class="inkline dashed" d={path(chart.ahead, x, W)} />
			<line class="rule" x1={x} x2={x} y1="1" y2={H - 1} />
		{:else if chart.kind === 'fall'}
			<path class="fill" d={area(chart.fall, chart.fall.map(() => 0))} />
			<path class="plain" d={path(chart.flat.map((v) => v * 0.94))} />
			<path class="inkline" d={path(chart.fall.map((v) => v * 0.94))} />
		{:else if chart.kind === 'plume'}
			{@const n = chart.fall.length - 1}
			{@const k = Math.min(Math.floor(chart.now * n), n - 1)}
			{@const v = chart.fall[k] + (chart.fall[k + 1] - chart.fall[k]) * (chart.now * n - k)}
			<path class="fill" d={area(chart.fall, chart.fall.map(() => 0))} />
			<line class="plain" x1="0" x2={W} y1={y(1)} y2={y(1)} />
			<path class="inkline" d={path(chart.fall)} />
			<circle class="at" cx={chart.now * W} cy={y(v)} r={strip ? 6.5 : 3.4} />
			<text class="end" x={W} y={y(1) + 14} text-anchor="end">{chart.names[0]}</text>
			<text class="end" x={W} y={y(chart.fall[n]) - 6} text-anchor="end">{chart.names[1]}</text>
		{:else if chart.kind === 'cooling'}
			{@const n = chart.model.length - 1}
			{@const k = Math.min(Math.floor(chart.now * n), n - 1)}
			{@const v = chart.model[k] + (chart.model[k + 1] - chart.model[k]) * (chart.now * n - k)}
			<!-- what is taken out with the model, down to none, and what more it takes with the blinds up -->
			<path class="fill rest" d={area(chart.model, chart.model.map(() => 0))} />
			<path class="fill" d={area(chart.open, chart.model)} />
			<path class="plain" d={path(chart.open)} />
			<path class="inkline" d={path(chart.model)} />
			<circle class="at" cx={chart.now * W} cy={y(v)} r={strip ? 6.5 : 3.4} />
			<text class="end" x={W} y={y(chart.open[n]) - 7} text-anchor="end">{chart.names[0]}</text>
			<text class="end" x={W} y={y(chart.model[n]) + 15} text-anchor="end">{chart.names[1]}</text>
		{:else if chart.kind === 'odds'}
			{@const rows = Math.ceil(chart.cells.length / chart.cols)}
			{@const cw = W / chart.cols}
			{@const ch = (H - 2) / rows}
			{#each chart.cells as q, i (i)}
				<rect class="ink" x={(i % chart.cols) * cw + 1} y={Math.floor(i / chart.cols) * ch + 1} width={cw - 2} height={ch - 2} fill-opacity={(0.1 + 0.9 * q).toFixed(3)} />
			{/each}
		{/if}
	</svg>
{/snippet}

{#snippet values()}
	<dl class:heard={chart.kind === 'plume' || chart.kind === 'cooling' || (taught && !strip && !taught.shown) || (chart.kind === 'day' && !chart.shown)} class:named={taught && strip && !taught.shown}>
		{#if chart.kind === 'week' && strip}
			<div class="real" aria-hidden="true"><dt><i class="slab"></i>{chart.names.real}</dt><dd></dd></div>
			{#if !chart.shown}<div aria-hidden="true"><dt><i class={chart.turned ? 'ink' : 'plain'}></i>{chart.names.line[0]}</dt><dd></dd></div>{/if}
		{/if}
		{#each reading.rows as [name, value], i (name)}
			<div class:heard={taught && strip && !taught.shown && (i || taught.kind === 'week')} class:yet={(chart.kind === 'errors' && i > chart.now) || (taught && i === 1 && !taught.turned)} class:next={chart.kind === 'errors' && chart.next && i === chart.now + 1}>
				<dt>{#if keys[i]}<i class={keys[i]}></i>{/if}{name}</dt>
				<dd>{#if reading.heard}<span aria-hidden="true">{value}</span><span class="heard">{reading.heard[i]}</span>{:else}{value}{/if}</dd>
			</div>
		{/each}
	</dl>
{/snippet}

{#if chart.kind === 'office'}
	<ReadoutOffice {reading} />
{:else}
<!-- (the line at the foot is not named a readout: a scene looks up the panel in the picture's corner by that name, and
     keeps its own marks clear of it) -->
<aside
	class:readout={!strip}
	class:strip
	class:unlined={strip && (chart.kind === 'skins' || chart.kind === 'odds' || chart.kind === 'errors')}
	class:even={reading.even}
	class:day={walks || (taught && !strip)}
	class:taught
	class:bare={taught?.shown}
	class:waits={taught && !taught.told}
	style:--tone={ink} aria-label={taught ? taught.given : reading.title}>
	<!-- (of two forecasts both are read out from the start, as their values are: who listens does not follow a story by scrolling) -->
	<p class="what">{#if taught?.shown}{taught.given}{:else if taught}{#each taught.says as [first, rest], i (i)}<span class:off={taught.turned !== !!i}><b class:inked={i}>{first}</b>{rest}</span>{/each}{:else}{brief(reading.title)}{/if}</p>
	{@render content()}
</aside>
{/if}

<style>
	/* The panel laid on the picture: no slate and no edge but a hairline over its title, a soft shade pooled behind it
	   (so the picture reads through it), a shadow under each letter and line. */
	.readout {
		position: relative;
		isolation: isolate;
		box-sizing: border-box;
		width: 268px;
		padding: 10px 0 0;
		border-top: 1px solid rgb(255 255 255 / 0.42);
	}
	.readout::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -44px -52px -40px;
		pointer-events: none;
		background: radial-gradient(closest-side, rgb(11 15 19 / 0.4), rgb(11 15 19 / 0.24) 58%, rgb(11 15 19 / 0));
	}
	.readout,
	.strip {
		color: #fff;
		font-size: 13px;
		line-height: 1.32;
		text-shadow:
			0 1px 2px rgb(0 0 0 / 0.6),
			0 0 6px rgb(8 11 14 / 0.6),
			0 0 18px rgb(8 11 14 / 0.45);
	}
	.what {
		margin: 0 0 8px;
		color: rgb(255 255 255 / 0.9);
		text-wrap: balance;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
		filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.6));
	}
	.ink {
		fill: var(--tone);
	}
	.inkline,
	.plain {
		fill: none;
		stroke-width: 1.5;
		stroke-linejoin: round;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
	}
	.inkline {
		stroke: var(--tone);
		stroke-width: 2;
	}
	.plain {
		stroke: rgb(255 255 255 / 0.86);
	}
	.dashed {
		stroke-dasharray: 5 4;
	}
	.fill {
		fill: color-mix(in oklch, var(--tone) 34%, transparent);
	}
	.rest {
		opacity: 0.3;
	}
	.end {
		fill: rgb(255 255 255 / 0.62);
		font-size: 12px;
	}
	.now {
		stroke: #fff;
		stroke-width: 1.6;
		vector-effect: non-scaling-stroke;
	}
	.now.gap {
		stroke-width: 1.2;
	}
	.at {
		fill: #fff;
		stroke: #0d1216;
		stroke-width: 0.8;
	}
	.rule {
		stroke: rgb(255 255 255 / 0.32);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}
	dl {
		margin: 8px 0 0;
		display: grid;
		gap: 2px;
	}
	/* A row's name stays on one line; when it and its value cannot share the width, the value steps
	   down under it, still at the right edge. */
	dl div {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: 0 12px;
	}
	/* (the name's words set the line it stands on, so it shares its value's; the mark beside them keeps to
	   the middle of the line and sets none) */
	dt {
		color: rgb(255 255 255 / 0.9);
		display: flex;
		align-items: baseline;
		gap: 7px;
		white-space: nowrap;
	}
	dd {
		margin: 0 0 0 auto;
		font-family: var(--mono);
		font-size: 13px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	i {
		display: inline-block;
		width: 11px;
		height: 2px;
		flex: none;
		align-self: center;
	}
	i.ink {
		background: var(--tone);
	}
	i.plain {
		background: #fff;
	}
	/* A bar to a row: how far each is off, one scale from none. What the story has not come to yet is only named. */
	.bars {
		grid-template-columns: max-content minmax(0, 1fr);
		gap: 5px 12px;
	}
	.bars div {
		display: contents;
	}
	.bars dd {
		margin: 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr) max-content;
		align-items: center;
		gap: 9px;
	}
	.bars i {
		width: calc(var(--off) * 100%);
		height: 5px;
		background: rgb(255 255 255 / 0.86);
		transform-origin: 0 50%;
		transition: transform 0.7s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	/* (?ai=e: white is what was measured on the picture there, and these were not. The row it comes to stands out from those
	   it is held against) */
	.bars.alone i {
		background: rgb(255 255 255 / 0.5);
	}
	.bars.alone :is(dt, dd) {
		color: rgb(255 255 255 / 0.8);
	}
	.bars.alone .last:is(.next, :not(.yet)) :is(dt, dd) {
		color: #fff;
	}
	.bars.alone .last:is(.next, :not(.yet)) dt {
		font-weight: 500;
	}
	.bars .last i,
	.bars.alone .last i {
		background: var(--tone);
	}
	.bars :is(dt, span),
	.strip .yet dd {
		transition: opacity 0.3s ease;
	}
	/* (told back again it is gone at once: only its coming is drawn out) */
	.bars .yet i {
		transform: scaleX(0);
		transition: none;
	}
	.bars .yet:not(.next) dt {
		opacity: 0.55;
	}
	.bars .yet span,
	.strip .yet dd,
	.strip .yet:not(.next) i {
		opacity: 0;
		transition: none;
	}
	/* (Reading.even) every row's value in the name's own typeface */
	.even dd {
		font-family: inherit;
	}
	/* the words in and under the chart stand on the picture, with no slate behind them */
	@media not ((max-width: 900px) and (orientation: portrait)) {
		.readout .end {
			fill: rgb(255 255 255 / 0.88);
		}
	}
	/* On a window held upright the panel stands under the frame, on the page's own slate and as wide as the words: it
	   needs no shade there, and its chart starts where the words above it do. */
	@media (max-width: 900px) and (orientation: portrait) {
		.readout {
			width: 100%;
			text-shadow: none;
		}
		.readout::before {
			display: none;
		}
		.readout svg {
			filter: none;
		}
		/* (the chart is drawn larger there: its words keep the size of the panel's own) */
		.end {
			font-size: 10px;
		}
	}
	/* (a day: a window held upright that is wide has room for its chart beside its title, and leaves the height to the frame) */
	@media (min-width: 600px) and (max-width: 900px) and (orientation: portrait) {
		.readout.day {
			display: grid;
			grid-template-columns: minmax(0, 1fr) 340px;
			align-items: center;
			column-gap: 32px;
		}
	}

	/* The line along the picture's foot, in the order of the corner's panel: the hairline over it all, the short title
	   and a low chart at the left, each row's name and value one after another at the right edge.
	   (the title's column is one width on every frame, so the charts stand in one place. In a window too narrow for all of it
	   the title takes more lines: the rows never run over the chart) */
	.strip {
		box-sizing: border-box;
		width: 100%;
		display: grid;
		grid-template-columns: minmax(0, 16em) auto minmax(min-content, 1fr);
		column-gap: clamp(20px, 2.6vw, 40px);
		justify-content: start;
		align-items: center;
		padding-top: 8px;
		border-top: 1px solid rgb(255 255 255 / 0.42);
	}
	.strip .what {
		margin: 0;
		max-width: 17em;
	}
	/* (a line of words high, so that all of it covers less than a twentieth of what the frame shows. As low as that the
	   chart is a sign of the reading's shape: its own words would be too small to read, and the rows carry the values) */
	.strip svg {
		width: auto;
		height: 24px;
		max-width: 100%;
		filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.55));
	}
	.strip svg text {
		display: none;
	}
	.strip dl {
		display: flex;
		flex-wrap: wrap;
		justify-self: end;
		gap: 2px 22px;
		margin: 0;
	}
	.strip dl div {
		display: flex;
		flex-wrap: nowrap;
		gap: 0 9px;
	}
	.strip dt {
		color: rgb(255 255 255 / 0.86);
	}
	/* (a phone on its side has no room for a chart, so there the values stand at the right edge of every frame) */
	@media (max-height: 520px) and (orientation: landscape) {
		.strip {
			grid-template-columns: minmax(0, auto) minmax(min-content, 1fr);
		}
	}
	/* (a line shows how a curve runs. It does not show three temperatures side by side or a table of windows, which are
	   read by their own words or by their cells, so there the values stand alone) */
	.strip.unlined {
		grid-template-columns: minmax(0, auto) minmax(min-content, 1fr);
	}
	.strip.unlined svg {
		display: none;
	}
	/* (a day's line: what the frame shows lies along its foot at the left, so the line is as short as its words and its
	   chart, and stands at the right) */
	.strip.day {
		width: fit-content;
		margin-left: auto;
		grid-template-columns: auto auto;
	}
	.strip.day .what {
		max-width: none;
	}
	.heard {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	/* Two forecasts of a new building. There is nothing to show before the story comes to them. (The one with the others' help is
	   in the blue of the lines that bring it on the picture, lighter than the scene's own.) */
	.taught {
		--lit: color-mix(in oklch, var(--tone) 62%, #fff);
		transition: opacity 0.4s ease;
	}
	.taught i.ink {
		background: var(--lit);
	}
	.readout.bare dl {
		margin-top: 12px;
	}
	.waits {
		opacity: 0;
	}
	/* (what it says before the others have taught it and after, in one place) */
	.taught .what {
		display: grid;
	}
	.readout.taught .what {
		margin-bottom: 6px;
	}
	.what span {
		grid-area: 1 / 1;
		transition: opacity 0.3s ease 0.15s;
	}
	.what .off {
		opacity: 0;
		transition: opacity 0.2s ease;
	}
	.what b {
		font-weight: 600;
		color: #fff;
	}
	.what b.inked {
		color: var(--lit);
	}
	/* (in the line at the foot its first words have a line of their own) */
	.strip .what b {
		display: block;
	}
	i.slab {
		width: 7px;
		height: 9px;
		border-radius: 1.5px 1.5px 0 0;
		background: rgb(255 255 255 / 0.5);
	}
	/* (where there is no room for both, the values rather than the chart; and where the picture has those, the chart rather than
	   the names of what is in it) */
	@media ((max-height: 520px) and (orientation: landscape)), ((max-width: 900px) and (orientation: portrait) and (max-height: 720px)) {
		.bare :global(:is(.week, .climb)) {
			display: none;
		}
	}
	@media (max-height: 520px) and (orientation: landscape) {
		.strip.taught:not(.bare) {
			grid-template-columns: minmax(0, 16em) auto minmax(min-content, 1fr);
		}
		.bare .real {
			display: none;
		}
	}
	@media (min-width: 600px) and (max-width: 900px) and (orientation: portrait) {
		.readout.taught.bare {
			grid-template-rows: auto auto;
		}
		.readout.bare .what {
			align-self: end;
		}
		.readout.bare dl {
			grid-area: 2 / 1;
			align-self: start;
			margin: 0;
		}
		.readout.bare > :global(:is(.week, .climb)) {
			grid-area: 1 / 2 / 3;
		}
	}
	@media (max-width: 739.98px) {
		.strip .named {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
	}
	/* (in one line its rows name the chart's marks, which has no words of its own there. The second forecast is named by what the
	   panel says, in its colour; and the values stand on the picture) */
	.named dd {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
	.bare dl div {
		transition: opacity 0.3s ease;
	}
	.bare .yet {
		opacity: 0;
		transition: none;
	}
</style>
