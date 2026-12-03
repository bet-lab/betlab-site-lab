<script lang="ts">
	// Crisp annotation layer for one scene. Reveal is driven by the CSS variable --p (local progress)
	// set on an ancestor: marks with `at` fade in after it, marks with `draw` stroke on between two values.
	import type { Mark } from './types.js';

	let { marks }: { marks: Mark[] } = $props();
</script>

{#each marks as m, i (i)}
	{#if m.k === 'path'}
		<path
			class="m {m.cls ?? ''}"
			class:reveal={m.at !== undefined}
			class:draw={!!m.draw}
			d={m.d}
			pathLength={m.draw ? 1 : undefined}
			style:--at={m.at}
			style:--d0={m.draw?.[0]}
			style:--d1={m.draw?.[1]}
		/>
	{:else if m.k === 'rect'}
		<rect
			class="m {m.cls ?? ''}"
			class:reveal={m.at !== undefined}
			x={m.x}
			y={m.y}
			width={m.w}
			height={m.h}
			style:--at={m.at}
		/>
	{:else}
		<text
			class="m {m.cls ?? ''}"
			class:reveal={m.at !== undefined}
			x={m.x}
			y={m.y}
			text-anchor={m.anchor ?? 'start'}
			style:--at={m.at}>{m.t}</text
		>
	{/if}
{/each}

<style>
	.m {
		fill: none;
		stroke: none;
		vector-effect: non-scaling-stroke;
	}
	.reveal {
		opacity: clamp(0, calc((var(--p, 1) - var(--at, 0)) * 7), 1);
	}
	.draw {
		stroke-dasharray: 1 1;
		stroke-dashoffset: calc(1 - clamp(0, calc((var(--p, 1) - var(--d0)) / (var(--d1) - var(--d0))), 1));
	}
	text.m {
		fill: var(--muted);
		font: 400 11px/1 var(--mono);
		letter-spacing: 0.02em;
	}
	text.hi {
		fill: var(--silver);
		font-size: 12px;
		font-family: var(--sans);
		letter-spacing: 0;
	}
	text.idx {
		fill: var(--ember);
	}
	text.ember-t {
		fill: var(--ember);
	}
	text.cool-t {
		fill: var(--cool);
	}
	text.dim {
		fill: var(--faint);
	}
	.node {
		fill: var(--ink);
		stroke: var(--silver);
		stroke-width: 1;
	}
	.key {
		stroke-width: 1.5;
	}
	.ember {
		stroke: var(--ember);
	}
	.cool {
		stroke: var(--cool);
	}
	.axis {
		stroke: var(--rule-strong);
		stroke-width: 1;
	}
	.dash {
		stroke: var(--muted);
		stroke-width: 1;
		stroke-dasharray: 2 4;
	}
	.solid {
		stroke: var(--silver);
		stroke-width: 1.25;
	}
	.env {
		stroke: var(--silver);
		stroke-width: 1;
		opacity: 0.7;
	}
	.median {
		stroke: var(--ember);
		stroke-width: 1.5;
	}
	.bld {
		fill: rgba(7, 9, 11, 0.55);
		stroke: var(--silver);
		stroke-width: 1;
	}
	.bld.target {
		stroke: var(--ember);
	}
	.floor {
		stroke: var(--rule-strong);
		stroke-width: 1;
	}
	.mesh {
		stroke: var(--rule-strong);
		stroke-width: 1;
		stroke-dasharray: 1 3;
	}
	.gate {
		fill: var(--ink);
		stroke: var(--silver);
		stroke-width: 1;
	}
	.edge {
		stroke: var(--silver);
		stroke-width: 1;
		opacity: 0.85;
	}
	.tick {
		stroke: var(--muted);
		stroke-width: 1;
	}
</style>
