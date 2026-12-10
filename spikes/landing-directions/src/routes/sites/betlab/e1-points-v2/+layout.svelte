<script lang="ts">
	// betlab's site at night, in dots: every page under this address stands in the same frame.
	import type { Snippet } from 'svelte';
	import Shell from '#lib/e1-points-v2/Shell.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<Shell>{@render children()}</Shell>
