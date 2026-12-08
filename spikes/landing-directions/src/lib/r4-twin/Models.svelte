<svelte:options namespace="svg" />

<script lang="ts">
	// What the model adds to a plate, drawn inside the plate's own <svg> (see Twin.svelte): thin
	// graphite lines, one thing in red. The plant's three drawings appear as `--f1`, `--f2`, `--f3`
	// go from 0 to 1 (the page moves them with the scroll); the research areas' stand complete.
	import type { TopicId } from '#lib/site/topics.js';
	import { opening } from './copy.js';
	import { field, forecast, outlook, quality, schedule, sources, spreads, store } from './models.js';
	import { PLANT_AT } from './plates.js';

	let { of }: { of: 'plant' | TopicId } = $props();
</script>

{#if of === 'plant'}
	<g class="part" style:--f="var(--f1, 1)">
		<path class="veil" d={forecast.band} />
		<path class="hair" d={forecast.base} />
		<path class="draw" pathLength="1" d={forecast.mean} />
		<text class="mid" x={forecast.label.x} y={forecast.label.y} dy="-0.6em">{opening.parts.forecast}</text>
	</g>
	<g class="part" style:--f="var(--f2, 1)">
		<path class="hair" d={schedule.base} />
		<path class="draw" pathLength="1" d={schedule.steps} />
		<text class="mid" x={schedule.label.x} y={schedule.label.y} dy="-0.6em">{opening.parts.schedule}</text>
	</g>
	<g class="part" style:--f="var(--f3, 1)">
		{#each store.layers as layer, i (i)}
			<rect class="cold" x={layer.x} y={layer.y} width={layer.w} height={layer.h} />
			<rect class="warm" x={layer.x} y={layer.y} width={layer.w} height={layer.h} style:--deep={layer.warm} />
			{#if i}<path class="hair" d="M{layer.x} {layer.y}h{layer.w}" />{/if}
		{/each}
		<path class="flow draw" pathLength="1" d={PLANT_AT.supply} />
		<text class="mid" x={store.label.x} y={store.label.y} dy="-0.6em">{opening.parts.storage}</text>
	</g>
{:else if of === 'probabilistic'}
	{#each spreads as spread, i (i)}
		<g class:chosen={spread.chosen}>
			{#if spread.chosen}<path class="tint" d="{spread.curve}Z" />{/if}
			<path class="hair" d={spread.base} />
			<path class="line" d={spread.curve} />
			<path class="hair mean" d={spread.mean} />
		</g>
	{/each}
{:else if of === 'ai'}
	<path class="veil" d={outlook.band} />
	<path class="hair" d={outlook.seen} />
	<path class="line" d={outlook.mean} />
	<path class="line" d={outlook.now} />
	<path class="hair" d={outlook.base} />
	<path class="line" d={outlook.rest} />
	<path class="accent" d={outlook.first} />
{:else if of === 'exergy'}
	<rect class="cold" x={quality.x0} y={quality.y} width={quality.x1 - quality.x0} height={quality.h} />
	{#each quality.parts as part (part.x)}
		<rect class="warm" x={part.x} y={quality.y} width={part.w} height={quality.h} style:--deep={part.deep} />
	{/each}
	{#each quality.stations as station, i (station.x)}
		<path class="line" d="M{station.x} {quality.y - 10}v{quality.h + 20}" />
		<text x={i === 2 ? quality.x1 : station.x + 14} y={quality.y} class:end={i === 2}>
			<tspan dy="-2.15em">{station.what}</tspan>
			<tspan class="num" x={i === 2 ? quality.x1 : station.x + 14} dy="1.35em">{station.share} %</tspan>
		</text>
	{/each}
{:else if of === 'renewable'}
	<path class="hair" d={sources.sunBase} />
	<path class="line" d={sources.sun} />
	<path class="hair" d={sources.surface} />
	<path class="line" d={sources.summer} />
	<path class="line" d={sources.winter} />
	<path class="accent" d={sources.steady} />
{:else}
	{#each field as iso, i (i)}
		<path class={iso.reach ? 'accent' : 'line'} d={iso.curve} />
	{/each}
{/if}

<style>
	path,
	rect {
		fill: none;
	}
	.hair {
		stroke-width: calc(1px * var(--u, 2.2));
		opacity: 0.6;
	}
	.line,
	.draw {
		stroke-width: calc(1.5px * var(--u, 2.2));
	}
	.accent,
	.chosen .line,
	.flow {
		stroke: var(--tw-red);
		stroke-width: calc(2px * var(--u, 2.2));
	}
	.mean {
		opacity: 0.9;
	}
	.chosen .mean {
		stroke: var(--tw-red);
	}
	.veil {
		stroke: none;
		fill: var(--tw-ink);
		fill-opacity: 0.09;
	}
	.tint {
		stroke: none;
		fill: var(--tw-red);
		fill-opacity: 0.13;
	}
	/* less of it: the same red, thinner, until only grey is left */
	.cold {
		stroke: none;
		fill: var(--tw-ink);
		fill-opacity: 0.1;
	}
	.warm {
		stroke: none;
		fill: var(--tw-red);
		fill-opacity: calc(var(--deep) * 0.44);
	}
	text {
		stroke: none;
		fill: var(--tw-ink);
		font-size: calc(12.5px * var(--u, 2.2));
		font-weight: 480;
		letter-spacing: 0.005em;
	}
	text.end {
		text-anchor: end;
	}
	text.mid {
		text-anchor: middle;
	}
	.num {
		font-family: var(--tw-mono);
		font-size: calc(13px * var(--u, 2.2));
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	/* the plant's drawings come as the page scrolls: each fades in, and its line is drawn along */
	.part {
		opacity: min(1, calc(var(--f) * 5));
	}
	.part .draw {
		stroke-dasharray: 1 1.02;
		stroke-dashoffset: calc(1 - var(--f));
	}
</style>
