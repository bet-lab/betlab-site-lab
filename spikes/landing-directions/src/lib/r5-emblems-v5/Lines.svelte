<script lang="ts">
	// Text that breaks only where lines.ts allows: each kept piece stays on one line where the column holds it.
	import { pieces, type Keep } from './lines.js';

	let { text, keep = [], tail = 0 }: { text: string; keep?: readonly Keep[]; tail?: number } = $props();
	const parts = $derived(pieces(text, keep, tail));
</script>

{#each parts as p, i (i)}{#if p.keep}<span class="kept">{p.text}</span>{:else}{p.text}{/if}{/each}

<style>
	/* A kept piece moves to the next line whole, like a word. Where it is wider than the column
	   itself (a narrow phone, a phone on its side), it breaks inside rather than run out of the
	   column. Being its own box, it draws a link's underline itself: it takes the underline of the
	   element that holds <Lines> (a link's underline is set there, not on an element further up). */
	.kept {
		display: inline-block;
		text-decoration: inherit;
	}
</style>
