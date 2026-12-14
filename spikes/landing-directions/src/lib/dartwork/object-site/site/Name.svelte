<script lang="ts">
	// A field's name, which may break only between its parts: "Thermodynamics · Heat transfer" breaks
	// after the "·", never inside "Heat transfer"; "Model predictive control" stays on one line. One
	// outer span keeps the space between the parts inside a flex or grid parent.
	let { text }: { text: string } = $props();

	/** The breakable space between parts. */
	const gap = ' ';
	/** Each part keeps the "·" that follows it, joined by a no-break space so that a part allowed to
	 *  break between its words still never starts a line with the "·". */
	const parts = $derived(
		text.split(' · ').map((part, i, all) => (i < all.length - 1 ? `${part} ·` : part))
	);
</script>

<span
	>{#each parts as part, i (i)}{#if i > 0}{gap}{/if}<span class="nw">{part}</span>{/each}</span
>

<style>
	.nw {
		white-space: nowrap;
	}
	/* Under 360px the longest phrases are wider than the screen; there they break inside. */
	@media (max-width: 359.98px) {
		.nw {
			white-space: normal;
		}
	}
</style>
