<script lang="ts">
	// Vector layer over a lens scene, in pane px. `inside` is clipped to the open lenses (the
	// reading's annotation, registered to the photo); `outside` draws over the whole photo
	// (leader lines, links). Rings: a hairline just outside each lens, with four ticks.
	import type { Snippet } from 'svelte';
	import type { View } from './types.js';

	let {
		view,
		inside,
		outside,
		rings = true,
		reticle = 0
	}: {
		view: View;
		inside?: Snippet;
		outside?: Snippet;
		rings?: boolean;
		/** index of the lens that carries a small centre mark, -1 for none */
		reticle?: number;
	} = $props();

	const uid = `l1clip-${Math.random().toString(36).slice(2, 8)}`;
	const shown = $derived(view.lenses.filter((l) => l.r * l.open > 1));
</script>

<svg class="overlay" width={view.w} height={view.h} viewBox="0 0 {view.w} {view.h}" aria-hidden="true">
	<defs>
		<clipPath id={uid}>
			{#each shown as l, i (i)}
				<circle cx={l.x} cy={l.y} r={Math.max(0, l.r * l.open - 0.5)} />
			{/each}
		</clipPath>
	</defs>
	{#if outside}
		<g class="outside">{@render outside()}</g>
	{/if}
	{#if inside}
		<g clip-path="url(#{uid})">{@render inside()}</g>
	{/if}
	{#if rings}
		{#each view.lenses as l, i (i)}
			{@const R = l.r * l.open}
			{#if R > 2}
				<g class="ring" style:opacity={Math.min(1, l.open)}>
					<circle cx={l.x} cy={l.y} r={R + 4} />
					<path
						d="M{l.x} {l.y - R - 4}v-6M{l.x} {l.y + R + 4}v6M{l.x - R - 4} {l.y}h-6M{l.x + R + 4} {l.y}h6"
					/>
					{#if i === reticle && R > 40}
						<path class="mark" d="M{l.x - 6} {l.y}h12M{l.x} {l.y - 6}v12" />
					{/if}
				</g>
			{/if}
		{/each}
	{/if}
</svg>

<style>
	.overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
		overflow: visible;
	}
	.ring circle {
		fill: none;
		stroke: rgba(240, 238, 232, 0.55);
		stroke-width: 1;
	}
	.ring path {
		fill: none;
		stroke: rgba(240, 238, 232, 0.8);
		stroke-width: 1;
	}
	.ring .mark {
		stroke: rgba(240, 238, 232, 0.9);
	}
</style>
