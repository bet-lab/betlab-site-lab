<script lang="ts">
	// A heading broken by hand: one block per line, a set for the wide screen and a set for the phone.
	// Only one set is displayed; the other is display: none, so it is not read twice.
	import type { Lines } from './copy.js';

	let { lines }: { lines: Lines } = $props();
</script>

<span class="for-d">{#each lines.d as l (l)}<span class="ln">{l}</span>{/each}</span><span class="for-p"
	>{#each lines.p as l (l)}<span class="ln">{l}</span>{/each}</span
>
