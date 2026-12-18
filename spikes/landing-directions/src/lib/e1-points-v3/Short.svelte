<script lang="ts">
	// A short text whose lines break where its sense does (see phrases): between phrases, never inside a
	// list joined by ' · ' or a name, and never before its last words, which stay on one line together.
	// `soft`, for a column that can be narrower than a phrase (a door's text): a phrase moves to the next
	// line whole, and breaks inside only if it is wider than the whole line.
	import { phrases } from './phrases.js';

	let { text, min = 12, max = 28, soft = false }: { text: string; min?: number; max?: number; soft?: boolean } = $props();

	const pieces = $derived(phrases(text, min, max));
</script>

{#each pieces as piece, i (i)}{i ? ' ' : ''}{#if piece.keep}<span class="nw" class:soft>{piece.text}</span>{:else}{piece.text}{/if}{/each}

<style>
	.nw {
		white-space: nowrap;
	}
	.soft {
		display: inline-block;
		max-width: 100%;
		white-space: normal;
	}
</style>
