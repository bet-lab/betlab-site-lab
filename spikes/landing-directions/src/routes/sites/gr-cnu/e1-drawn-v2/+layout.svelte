<script lang="ts">
	// gr-cnu E1: the whole site in one set, from the landing (the walk, E1's copy of drawn-v3's) to the pages under
	// it. Every page under this address stands in the same frame. See notes/gr-cnu/e1-drawn.md.
	import type { Snippet } from 'svelte';
	import Shell from '#lib/gr-cnu/e1-drawn-v2/Shell.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<Shell>{@render children()}</Shell>
