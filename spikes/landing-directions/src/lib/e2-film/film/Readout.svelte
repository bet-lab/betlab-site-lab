<script lang="ts">
	// The small panel beside a frame: one chart and two lines, moving with the picture because both
	// are read from the same model.
	import type { Reading } from './types.js';

	let { reading, ink }: { reading: Reading; ink: string } = $props();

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
	/** Which mark each of the two lines answers to in the chart. */
	const keys = $derived(
		({ bars: ['now', 'ink'], forecast: ['plain', 'ink'], fall: ['plain', 'ink'], pair: ['ink', 'fill'], band: ['ink', ''] } as const)[chart.kind]
	);
</script>

<aside class="readout" style:--tone={ink} aria-label={reading.title}>
	<p class="what">{reading.title}</p>
	<svg viewBox="0 0 {W} {H}" aria-hidden="true">
		{#if chart.kind === 'bars'}
			{@const n = chart.bars.length}
			{#each chart.bars as b, i (i)}
				{#if b > 0.004}<rect class="ink" x={(i * W) / n + 0.4} y={y(b * 0.94)} width={W / n - 0.8} height={H - 3 - y(b * 0.94)} />{/if}
			{/each}
			<line class="now" x1={chart.mark * W} x2={chart.mark * W} y1="1" y2={H - 3} />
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
		{:else if chart.kind === 'pair'}
			<path class="fill" d={area(chart.a, chart.b)} />
			<path class="plain" d={path(chart.b)} />
			<path class="inkline" d={path(chart.a)} />
		{:else}
			{@const last = chart.trail[chart.trail.length - 1]}
			<rect class="zone" x="0" width={W} y={y(chart.hi)} height={y(chart.lo) - y(chart.hi)} />
			<path class="inkline" d={path(chart.trail, 0, W - 5)} />
			<circle class="ink" cx={W - 5} cy={y(last)} r="3.2" />
		{/if}
	</svg>
	<dl>
		{#each reading.rows as [name, value], i (name)}
			<div>
				<dt>{#if keys[i]}<i class={keys[i]}></i>{/if}{name}</dt>
				<dd>{value}</dd>
			</div>
		{/each}
	</dl>
</aside>

<style>
	.readout {
		box-sizing: border-box;
		width: 288px;
		padding: 14px 16px 13px;
		border-radius: 6px;
		background: #0f1418;
		color: #fff;
		font-size: 13px;
		line-height: 1.35;
	}
	.what {
		margin: 0 0 10px;
		color: rgb(255 255 255 / 0.72);
		text-wrap: balance;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.ink {
		fill: var(--tone);
	}
	.inkline,
	.plain {
		fill: none;
		stroke-width: 1.6;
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
	.zone {
		fill: rgb(255 255 255 / 0.13);
	}
	.now {
		stroke: #fff;
		stroke-width: 1.6;
		vector-effect: non-scaling-stroke;
	}
	.rule {
		stroke: rgb(255 255 255 / 0.32);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}
	dl {
		margin: 10px 0 0;
		display: grid;
		gap: 3px;
	}
	dl div {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
	}
	dt {
		color: rgb(255 255 255 / 0.74);
		display: flex;
		align-items: center;
		gap: 7px;
	}
	dd {
		margin: 0;
		font-family: var(--mono);
		font-size: 12.5px;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	i {
		display: inline-block;
		width: 11px;
		height: 2px;
		flex: none;
	}
	i.ink {
		background: var(--tone);
	}
	i.plain,
	i.now {
		background: #fff;
	}
	i.now {
		width: 2px;
		height: 10px;
		margin: 0 4.5px;
	}
	i.fill {
		height: 8px;
		background: color-mix(in oklch, var(--tone) 40%, transparent);
	}
	@media (max-width: 900px) {
		.readout {
			width: 100%;
			padding: 12px 14px 11px;
		}
	}
</style>
