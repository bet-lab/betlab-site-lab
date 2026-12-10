<script lang="ts">
	// The film site: every page under this address stands in the same frame.
	import type { Snippet } from 'svelte';
	import Shell from '#lib/e2-film-v2/Shell.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<Shell>{@render children()}</Shell>
