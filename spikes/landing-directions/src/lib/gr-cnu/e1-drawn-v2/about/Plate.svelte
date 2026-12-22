<script lang="ts">
	// A picture that fills its box and carries its own measure: whatever lies on it is placed in the picture's
	// units (pencil.ts), so a line, a sheet or a letter stays on its window at any size of screen. A phone held
	// upright is shown an upright piece of the same picture, laid where it was cut from, so nothing on it moves.
	// The two are given as two lazy images, one of them not displayed: a screen fetches only the one it shows.
	import type { Snippet } from 'svelte';
	import { W } from './pencil.js';

	let {
		fx = 0.5,
		fy = 0.5,
		cut = 330,
		top = 0,
		children
	}: {
		/** which part stays in the box where the picture is larger than it (0 the left or the top, 1 the right or the foot) */
		fx?: number;
		fy?: number;
		/** where the phone's cut starts in the picture's units */
		cut?: number;
		/** how far down the picture a phone's box starts, in the picture's units */
		top?: number;
		children: Snippet;
	} = $props();

	/** how wide the phone's cut is, in the picture's units: 4 to 5 of the picture's height */
	const PIECE = 612;
	let width = $state(W);
</script>

<div class="box" style:--fx={fx} style:--fy={fy} style:--piece={PIECE / W} style:--at={cut / W} style:--from={top / W}>
	<div class="plate" bind:clientWidth={width} style:--u={W / Math.max(1, width)}>
		{@render children()}
	</div>
</div>

<style>
	.box {
		position: absolute;
		inset: 0;
		overflow: hidden;
		container-type: size;
		background: #16202c;
	}
	.plate {
		position: absolute;
		--w: max(100cqw, 100cqh * 16 / 9);
		width: var(--w);
		aspect-ratio: 16 / 9;
		left: calc((100cqw - var(--w)) * var(--fx));
		top: calc((100cqh - var(--w) * 9 / 16) * var(--fy));
		/* a pencil's width in the picture's units: about a pixel, a little finer where the picture is small */
		--pen: calc(var(--u) * 1px * clamp(0.7, 1 / var(--u), 1.12));
	}
	.plate > :global(img) {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}
	.plate > :global(img.cut) {
		display: none;
	}
	@media (max-width: 720px) and (orientation: portrait) {
		.plate {
			--w: max(100cqw / var(--piece), 100cqh * 16 / 9);
			/* the cut's own middle stays in the box's middle */
			left: calc(50cqw - var(--w) * (var(--at) + var(--piece) / 2));
			top: max(100cqh - var(--w) * 9 / 16, var(--w) * var(--from) * -1);
		}
		.plate > :global(img.whole) {
			display: none;
		}
		.plate > :global(img.cut) {
			display: block;
			inset: 0 auto 0 calc(var(--at) * 100%);
			width: calc(var(--piece) * 100%);
		}
	}
</style>
