<script lang="ts">
	// The betlab wordmark, drawn from the brand repository's outlines (wordmark.ts) in the colour of
	// the text around it. Its height is set in CSS (1em unless the place says otherwise) and the
	// width follows. At 24px and below the brand's small cut moves the letters apart so the gaps
	// between them stay open: the wordmark reads the height it is shown at and follows it, whatever
	// set that height. `size` (px) is only what to draw before it can look — on the prerendered page.
	import { wordmark as w } from './wordmark.js';

	let { size }: { size?: number } = $props();

	let svg: SVGSVGElement | undefined = $state();
	/** The height it is laid out at, once it is on screen. */
	let shown: number | undefined = $state();

	$effect(() => {
		if (!svg) return;
		const watch = new ResizeObserver(([entry]) => {
			if (entry.contentRect.height > 0) shown = entry.contentRect.height;
		});
		watch.observe(svg);
		return () => watch.disconnect();
	});

	/** What every gap between letters gains at this height, in the units of the outlines. */
	const gain = $derived.by(() => {
		const h = shown ?? size;
		if (h === undefined) return 0;
		const rows = w.smallCut;
		if (h <= rows[0][0]) return rows[0][1];
		for (let i = 1; i < rows.length; i++) {
			const [h0, g0] = rows[i - 1];
			const [h1, g1] = rows[i];
			if (h <= h1) return g0 + ((g1 - g0) * (h - h0)) / (h1 - h0);
		}
		return 0;
	});
	const width = $derived(w.width + gain * w.letters.length);
</script>

<!-- Each letter sits in a group that carries its place, so a place may move the letter itself. -->
<svg
	bind:this={svg}
	viewBox="0 0 {width} {w.height}"
	style:aspect-ratio="{width} / {w.height}"
	aria-hidden="true"
	focusable="false"
>
	{#each w.letters as d, i (i)}
		<g transform="translate({gain * (i + 0.5)})"><path {d} style:--i={i} /></g>
	{/each}
</svg>

<style>
	svg {
		display: block;
		flex: none;
		height: 1em;
		width: auto;
		fill: currentColor;
	}
</style>
