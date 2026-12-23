<script lang="ts">
	// Text set so a line breaks only where its meaning allows. Given parts, it breaks between them and
	// never inside one; given running text, it runs free and holds its last two words together, so the
	// last line never holds one word alone. A held piece keeps its hyphens whole too. `loose`: running text
	// is left to break as it would, except where it has pieces of its own (lines.ts, Korean).
	import { lastTwo, phrasesOf } from './lines.js';

	let { text = '', parts, loose = false }: { text?: string; parts?: readonly string[]; loose?: boolean } = $props();

	const held = $derived(parts ?? phrasesOf(text));
	const run = $derived(held || loose ? null : lastTwo(text));
</script>

{#if held}{#each held as part, i (i)}{i ? ' ' : ''}<span class="held">{part}</span>{/each}{:else if run}{run[0]}<span
		class="held">{run[1]}</span
	>{:else}{text}{/if}

<style>
	.held {
		white-space: nowrap;
	}
</style>
