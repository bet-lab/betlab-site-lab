<script lang="ts">
	// The small panel beside a frame: one chart and two lines, moving with the picture because both
	// are read from the same model.
	import type { Reading } from './types.js';

	let { reading, ink }: { reading: Reading; ink: string } = $props();
	const uid = $props.id();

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

	// A profile stands up the height: taller than the other charts, the height upward, the value across.
	const HP = 96;
	const px = (v: number) => Math.min(Math.max(v, 0), 1) * W;
	const py = (i: number, n: number) => HP - 7 - ((HP - 14) * i) / Math.max(n - 1, 1);
	/** Which mark each of the two lines answers to in the chart. */
	const keys = $derived(
		({ bars: ['now', 'ink'], forecast: ['plain', 'ink'], fall: ['plain', 'ink'], pair: ['ink', 'fill'], band: ['ink', ''], odds: ['', 'ink'], profile: ['grad', 'dash', 'fill'] } as const)[chart.kind] as readonly string[]
	);
</script>

<aside class="readout" style:--tone={ink} style:--cold={chart.kind === 'profile' ? chart.scale[0] : null} style:--warm={chart.kind === 'profile' ? chart.scale[chart.scale.length - 1] : null} aria-label={reading.title}>
	<p class="what">{reading.title}</p>
	<svg viewBox="0 0 {W} {chart.kind === 'profile' ? HP + 13 : H}" aria-hidden="true">
		{#if chart.kind === 'profile'}
			{@const n = chart.air.length}
			{@const line = chart.air.map((v, i) => `${i ? 'L' : 'M'}${px(v).toFixed(1)} ${py(i, n).toFixed(1)}`).join('')}
			{@const b = px(chart.base)}
			<defs>
				<linearGradient id="{uid}-t" gradientUnits="userSpaceOnUse" x1={px(chart.from)} x2={px(chart.to)} y1="0" y2="0">
					{#each chart.scale as c, i (i)}<stop offset={i / Math.max(chart.scale.length - 1, 1)} stop-color={c} />{/each}
				</linearGradient>
			</defs>
			<path class="span" d="{line}L{b} {py(n - 1, n)}L{b} {py(0, n)}Z" fill="url(#{uid}-t)" />
			<line class="plain dashed" x1={b} x2={b} y1={py(n - 1, n) - 4} y2={py(0, n) + 4} />
			<path class="inkline" d={line} style:stroke="url(#{uid}-t)" />
			<text class="end" x="0" y={py(n - 1, n) + 4}>{chart.ends[1]}</text>
			<text class="end" x="0" y={py(0, n) + 4}>{chart.ends[0]}</text>
			<text class="end" x={b} y={HP + 11} text-anchor="middle">{chart.marks[0]}</text>
			<text class="end" x={px(chart.to)} y={HP + 11} text-anchor="middle">{chart.marks[1]}</text>
		{:else if chart.kind === 'bars'}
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
		{:else if chart.kind === 'odds'}
			{@const rows = Math.ceil(chart.cells.length / chart.cols)}
			{@const cw = W / chart.cols}
			{@const ch = (H - 2) / rows}
			{#each chart.cells as q, i (i)}
				<rect class="ink" x={(i % chart.cols) * cw + 1} y={Math.floor(i / chart.cols) * ch + 1} width={cw - 2} height={ch - 2} fill-opacity={(0.1 + 0.9 * q).toFixed(3)} />
			{/each}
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
	/* A slate laid on the film: square, the film showing dimly through it, one hairline all round. */
	.readout {
		box-sizing: border-box;
		width: 320px;
		padding: 16px 18px 15px;
		border: 1px solid rgb(255 255 255 / 0.16);
		background: rgb(13 18 22 / 0.78);
		-webkit-backdrop-filter: blur(14px) saturate(1.1);
		backdrop-filter: blur(14px) saturate(1.1);
		color: #fff;
		font-size: 14px;
		line-height: 1.36;
	}
	.what {
		margin: 0 0 12px;
		color: rgb(255 255 255 / 0.8);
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
	.span {
		fill-opacity: 0.3;
	}
	.end {
		fill: rgb(255 255 255 / 0.62);
		font-size: 10.5px;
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
		margin: 12px 0 0;
		display: grid;
		gap: 4px;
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
	dt {
		color: rgb(255 255 255 / 0.8);
		display: flex;
		align-items: center;
		gap: 7px;
		white-space: nowrap;
	}
	dd {
		margin: 0 0 0 auto;
		font-family: var(--mono);
		font-size: 14px;
		font-weight: 500;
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
	i.grad {
		background: linear-gradient(90deg in oklab, var(--cold), var(--warm));
	}
	i.dash {
		background: repeating-linear-gradient(90deg, #fff 0 4px, transparent 4px 6px);
	}
	i.fill {
		height: 8px;
		background: color-mix(in oklch, var(--tone) 40%, transparent);
	}
	@media (max-width: 900px) {
		.readout {
			width: 100%;
			padding: 12px 14px 11px;
			background: #0d1216;
			-webkit-backdrop-filter: none;
			backdrop-filter: none;
		}
	}
</style>
