<script lang="ts">
	// The lab site's skeleton: every page under this address stands in the same frame.
	import type { Snippet } from 'svelte';
	import Shell from '#lib/e3-strata-v2/Shell.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<Shell>{@render children()}</Shell>
