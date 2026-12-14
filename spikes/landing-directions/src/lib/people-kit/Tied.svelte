<script lang="ts">
	// A short text whose last words stay on one line, so no line of it ends on a word of its own
	// (an area's name, a line about it, a research interest).
	import { tieEnd } from './words.js';

	let { text, min = 12 }: { text: string; min?: number } = $props();
	const parts = $derived(tieEnd(text, min));
</script>

{parts[0]}<span class="tied">{parts[1]}</span>

<style>
	.tied {
		white-space: nowrap;
	}
</style>
