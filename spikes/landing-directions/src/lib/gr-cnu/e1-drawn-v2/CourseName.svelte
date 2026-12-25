<script lang="ts">
	// The name of a course: broken where it is a long one and may be, and never before its number (./programme.ts).
	let { of }: { of: string } = $props();
	const parts = $derived(of.replace(/ (?=\d+$)/, '\u00a0').split('|'));
</script>

{#each parts as part, i (i)}{#if i}<wbr />{/if}{part}{/each}
