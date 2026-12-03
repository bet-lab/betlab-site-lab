<script lang="ts">
	// Network reading: inside the x-ray lens, the pipe runs of the photo are traced as supply
	// (warm) and return (cool) lines with a few signals riding them. Traced on the photo's own
	// pipes (positions read off the image), so they stay registered as the lens moves.
	import Overlay from '../Overlay.svelte';
	import LensTag from '../LensTag.svelte';
	import { at, smooth } from '../geom.js';
	import type { View } from '../types.js';

	let { view }: { view: View } = $props();

	// [v of the horizontal run, u where it turns down, u where it starts] — pipe centrelines
	// measured on the photo (calibration overlay in the notes)
	const runs: [number, number, number][] = [
		[0.3617, 0.989, 0.621],
		[0.39, 0.959, 0.3],
		[0.431, 0.93, 0.3],
		[0.462, 0.902, 0.3],
		[0.498, 0.871, 0.3],
		[0.5386, 0.846, 0.3],
		[0.5734, 0.8196, 0.3],
		[0.611, 0.7957, 0.3],
		[0.6458, 0.768, 0.3],
		[0.6817, 0.743, 0.3],
		[0.7208, 0.718, 0.3],
		[0.7583, 0.6936, 0.3]
	];

	const paths = $derived(
		runs.map(([v, tu, su]) => {
			const c = view.cover;
			const [x0, y] = at(c, su, v);
			const [xt] = at(c, tu, v);
			const [, yEnd] = at(c, tu, 1.02);
			const rr = 0.019 * c.w;
			return `M${x0} ${y}H${xt - rr}Q${xt} ${y} ${xt} ${y + rr}V${yEnd}`;
		})
	);
	const T = $derived(view.T);
</script>

<Overlay {view}>
	{#snippet inside()}
		{#each paths as d, i (i)}
			{@const warm = i < 6}
			{@const k = smooth(-0.3 + i * 0.035, 0.22 + i * 0.035, T)}
			<path class="run" class:warm pathLength="1" stroke-dasharray="1 1" stroke-dashoffset={1 - k} {d} />
			<path
				class="sig"
				class:warm
				{d}
				stroke-dasharray="2 46"
				stroke-dashoffset={(warm ? -1 : 1) * (view.time * 34 + i * 13)}
				style:opacity={k}
			/>
		{/each}
	{/snippet}
	{#snippet outside()}
		{#if view.lenses[0]}
			<LensTag
				lens={view.lenses[0]}
				w={view.w}
				lines={['X-RAY · edges of the photo', 'supply warm · return cool', 'flow illustrative']}
			/>
		{/if}
	{/snippet}
</Overlay>

<style>
	.run {
		fill: none;
		stroke: #46b8ff;
		stroke-width: 1.75;
	}
	.run.warm {
		stroke: #ff9f4a;
	}
	.sig {
		fill: none;
		stroke: #d9f1ff;
		stroke-width: 3.5;
		stroke-linecap: round;
	}
	.sig.warm {
		stroke: #ffe7cc;
	}
</style>
