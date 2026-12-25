<script lang="ts">
	// The small sign of a keyword (see keywords.ts), beside those of the research areas (AreaMark) and drawn as they are.
	import type { Keyword } from './keywords.js';

	let { of }: { of: Keyword } = $props();
</script>

<svg class="mark" viewBox="0 0 24 16" width="24" height="16" aria-hidden="true">
	{#if of.lines}<path d={of.lines} />{/if}
	{#each of.dots as [cx, cy, r, a], i (i)}
		<circle {cx} {cy} {r} opacity={a} />
	{/each}
</svg>

<style>
	.mark {
		flex: none;
		display: inline-block;
		vertical-align: -0.16em;
		overflow: visible;
		color: var(--ink-3);
		transition: color 0.25s;
	}
	circle {
		fill: currentColor;
	}
	path {
		fill: none;
		stroke: currentColor;
		stroke-width: 0.55;
		opacity: 0.5;
	}
</style>
