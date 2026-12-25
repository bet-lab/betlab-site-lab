<script lang="ts">
	// Words that keep together: a line ends between two of these, and inside one only where it is wider than the column.
	let { of }: { of: readonly string[] } = $props();
</script>

{#each of as p, i (i)}{i ? ' ' : ''}<span>{p}</span>{/each}

<style>
	span {
		display: inline-block;
	}
</style>
