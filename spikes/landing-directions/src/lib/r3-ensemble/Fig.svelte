<script lang="ts">
	// One shape of the bundle as a still drawing (SVG). `box` draws it small, for a door or a menu
	// row; otherwise it is composed as on the stage, for a window of the given size.
	import { strokes } from './figure.js';
	import { boxView, stageView, type Shape } from './shapes.js';
	import { makeStrands } from './strands.js';

	let {
		shape,
		phase = 0,
		w,
		h,
		box = false,
		count = 140,
		points = 64,
		weight = 1,
		label
	}: {
		shape: Shape;
		phase?: number;
		w: number;
		h: number;
		box?: boolean;
		count?: number;
		points?: number;
		weight?: number;
		label?: string;
	} = $props();

	const lines = $derived(
		strokes(shape, phase, box ? boxView(0, 0, w, h) : stageView(w, h, 0.03 * w), makeStrands(count), points, weight)
	);
</script>

<svg viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice" fill="none" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
	{#each lines as l, i (i)}
		<path d={l.d} stroke={l.stroke} stroke-opacity={l.opacity} stroke-width={l.width} />
	{/each}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: 100%;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
