<script lang="ts">
	// Text set so a line breaks only where its meaning allows. Given parts, it breaks between them and
	// never inside one; given running text, it runs free and holds its last two words together, so the
	// last line never holds one word alone. A held piece keeps its hyphens whole too.
	import { lastTwo } from './lines.js';

	let { text = '', parts }: { text?: string; parts?: readonly string[] } = $props();

	const run = $derived(parts ? null : lastTwo(text));
</script>

{#if parts}{#each parts as part, i (i)}{i ? ' ' : ''}<span class="held">{part}</span>{/each}{:else if run}{run[0]}<span
		class="held">{run[1]}</span
	>{/if}

<style>
	.held {
		white-space: nowrap;
	}
</style>
