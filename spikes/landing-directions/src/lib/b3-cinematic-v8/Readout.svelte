<script lang="ts">
	// A small smoked-glass readout panel that draws its traces left to right as `d` goes 0..1.
	// Series are normalised (x 0..1 left to right, y 0..1 bottom to top). Values are illustrative.
	import { clamp01, pts, type Series } from './motion.js';

	let {
		id,
		title,
		series,
		legend = [],
		rows = [],
		d,
		marker
	}: {
		id: string;
		title: string;
		series: Series[];
		legend?: { label: string; kind: Series['kind'] }[];
		rows?: [string, string][];
		d: number;
		/** x (0..1) of a vertical "now" marker. */
		marker?: number;
	} = $props();

	const W = 240;
	const H = 70;
	const map = (p: readonly (readonly [number, number])[]) =>
		p.map(([x, y]) => [x * W, (1 - y) * H] as const);
</script>

<div class="readout" style:opacity={clamp01(d * 4)} style:transform="translateY({(1 - clamp01(d * 2)) * 10}px)">
	<p class="ph"><i aria-hidden="true"></i>{title}</p>
	<svg viewBox="0 -4 {W} {H + 8}" width={W} height={H + 8} aria-hidden="true">
		<defs>
			<clipPath id="b3-ro-{id}">
				<rect x="-2" y="-6" width={(W + 4) * clamp01(d)} height={H + 12} />
			</clipPath>
		</defs>
		<line class="base" x1="0" x2={W} y1={H} y2={H} />
		{#each [0.25, 0.5, 0.75] as gx (gx)}
			<line class="grid" x1={gx * W} x2={gx * W} y1={H - 3} y2={H} />
		{/each}
		<g clip-path="url(#b3-ro-{id})">
			{#if marker !== undefined}
				<line class="now" x1={marker * W} x2={marker * W} y1="0" y2={H} />
			{/if}
			{#each series as s, i (i)}
				{#if s.lower}
					<polygon class="area {s.kind}" points={pts([...map(s.points), ...map(s.lower).reverse()])} />
				{:else}
					<polyline class="trace {s.kind}" points={pts(map(s.points))} />
				{/if}
			{/each}
		</g>
	</svg>
	{#if legend.length}
		<p class="legend">
			{#each legend as l (l.label)}
				<span><i class="sw {l.kind}" aria-hidden="true"></i>{l.label}</span>
			{/each}
		</p>
	{/if}
	{#if rows.length}
		<dl style:opacity={clamp01((d - 0.6) / 0.4)}>
			{#each rows as [k, v] (k)}
				<div><dt>{k}</dt><dd>{v}</dd></div>
			{/each}
		</dl>
	{/if}
</div>

<style>
	.readout {
		box-sizing: border-box;
		width: 280px;
		padding: 16px 20px 16px;
		border-radius: 16px;
		background: var(--b-glass);
		-webkit-backdrop-filter: blur(25px);
		backdrop-filter: blur(25px);
		color: #fff;
		font: 400 10.5px/1.3 var(--b-mono);
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	p {
		margin: 0;
	}
	.ph {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 12px;
	}
	.ph i {
		width: 6px;
		height: 6px;
		background: #fff;
	}
	svg {
		display: block;
		overflow: visible;
	}
	.base {
		stroke: rgba(255, 255, 255, 0.4);
		stroke-width: 1;
	}
	.grid {
		stroke: rgba(255, 255, 255, 0.4);
		stroke-width: 1;
	}
	.now {
		stroke: rgba(255, 255, 255, 0.45);
		stroke-width: 1;
	}
	.trace {
		fill: none;
		stroke: #fff;
		stroke-width: 1.25;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
	.trace.dash {
		stroke-dasharray: 3 3;
	}
	.trace.accent {
		stroke: var(--b-accent);
		stroke-width: 1.5;
	}
	.trace.faint {
		stroke: rgba(255, 255, 255, 0.45);
		stroke-width: 1;
	}
	.area {
		fill: rgba(255, 255, 255, 0.14);
	}
	.area.accent {
		fill: color-mix(in srgb, var(--b-accent) 30%, transparent);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 16px;
		margin-top: 12px;
		color: rgba(255, 255, 255, 0.8);
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.sw {
		display: inline-block;
		width: 14px;
		border-top: 1.25px solid #fff;
	}
	.sw.dash {
		border-top-style: dashed;
	}
	.sw.accent {
		border-top: 1.5px solid var(--b-accent);
	}
	.sw.faint {
		border-top-color: rgba(255, 255, 255, 0.45);
	}
	dl {
		display: grid;
		gap: 4px;
		margin: 12px 0 0;
		padding-top: 10px;
		border-top: 1px solid rgba(255, 255, 255, 0.16);
	}
	dl div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
	}
	dt {
		color: rgba(255, 255, 255, 0.72);
	}
	dd {
		margin: 0;
		font-size: 12px;
	}
</style>
