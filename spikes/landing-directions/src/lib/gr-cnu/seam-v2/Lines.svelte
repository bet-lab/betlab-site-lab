<script lang="ts">
	// A title broken by hand: the wide screen's lines and the phone's, each line one block.
	import type { Lines } from './copy.js';

	let { lines }: { lines: Lines } = $props();
</script>

<span class="for-d">{#each lines.d as l, i (i)}<span class="ln">{l}</span>{/each}</span><span class="for-p"
	>{#each lines.p as l, i (i)}<span class="ln">{l}</span>{/each}</span
>
