<script lang="ts">
	// A headline broken by hand into lines of sense, once for a wide screen and once for a narrow one.
	import type { Lines } from './copy.js';

	let { lines }: { lines: Lines } = $props();
</script>

<span class="lines-desk">{#each lines.desk as l, i (i)}<span class="ln">{l}</span>{/each}</span><span class="lines-phone"
	>{#each lines.phone as l, i (i)}<span class="ln">{l}</span>{/each}</span
>
