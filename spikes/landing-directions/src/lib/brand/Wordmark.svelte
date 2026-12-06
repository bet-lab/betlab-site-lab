<script lang="ts">
	// The betlab wordmark, drawn from the brand repository's outlines (wordmark.ts) in the colour of
	// the text around it. Its height is set in CSS (1em unless the place says otherwise) and the
	// width follows. `size` is the height it is shown at, in px: at 24px and below the brand's small
	// cut moves the letters apart so the gaps between them stay open.
	import { wordmark as w } from './wordmark.js';

	let { size }: { size?: number } = $props();

	/** What every gap between letters gains at this size, in the units of the outlines. */
	const gain = $derived.by(() => {
		if (size === undefined) return 0;
		const rows = w.smallCut;
		if (size <= rows[0][0]) return rows[0][1];
		for (let i = 1; i < rows.length; i++) {
			const [h0, g0] = rows[i - 1];
			const [h1, g1] = rows[i];
			if (size <= h1) return g0 + ((g1 - g0) * (size - h0)) / (h1 - h0);
		}
		return 0;
	});
	const width = $derived(w.width + gain * w.letters.length);
</script>

<!-- Each letter sits in a group that carries its place, so a place may move the letter itself. -->
<svg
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
