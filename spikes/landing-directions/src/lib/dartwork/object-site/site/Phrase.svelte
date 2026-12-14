<script lang="ts">
	// A title set in phrases. "|" marks the places a line may break, and each phrase between the
	// marks stays on one line, so the title breaks only where its sense does: "The problem|does not
	// have|to be defined yet." never leaves "not" or "to be" at the end of a line. Text without a
	// mark is set as it is.
	let { text }: { text: string } = $props();

	/** The breakable space between phrases. */
	const gap = ' ';
	const phrases = $derived(text.split('|'));
</script>

{#if phrases.length === 1}{text}{:else}<span
		>{#each phrases as phrase, i (i)}{#if i > 0}{gap}{/if}<span class="nw">{phrase}</span>{/each}</span
	>{/if}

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
