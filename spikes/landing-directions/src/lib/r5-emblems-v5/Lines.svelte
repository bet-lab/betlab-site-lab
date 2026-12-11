<script lang="ts">
	// Text that breaks only where lines.ts allows: each kept piece stays on one line.
	import { pieces, type Keep } from './lines.js';

	let { text, keep = [], tail = 0 }: { text: string; keep?: readonly Keep[]; tail?: number } = $props();
	const parts = $derived(pieces(text, keep, tail));
</script>

{#each parts as p, i (i)}{#if p.keep}<span class="nw">{p.text}</span>{:else}{p.text}{/if}{/each}

<style>
	.nw {
		white-space: nowrap;
	}
</style>
