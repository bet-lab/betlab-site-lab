<script lang="ts">
	// A sentence whose words darken in reading order as `p` goes 0 → 1 (Baseten-style scroll reveal).
	// The full sentence is always real text; only the ink of each word changes.
	let { text, p = 1, tag = 'p' }: { text: string; p?: number; tag?: 'p' | 'h2' | 'h3' } = $props();

	const words = $derived(text.split(' '));
	const lit = (i: number) => {
		const v = p * (words.length + 2) - i;
		return v <= 0 ? 0 : v >= 1 ? 1 : v;
	};
</script>

<svelte:element this={tag} class="lit">
	{#each words as word, i (i)}
		<span style:opacity={0.2 + 0.8 * lit(i)}>{i < words.length - 1 ? word + ' ' : word}</span>
	{/each}
</svelte:element>

<style>
	.lit span {
		transition: opacity 0.18s linear;
	}
</style>
