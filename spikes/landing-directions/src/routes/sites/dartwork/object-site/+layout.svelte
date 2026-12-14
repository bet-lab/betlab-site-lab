<script lang="ts">
	// Every page under this address stands in the same frame.
	import type { Snippet } from 'svelte';
	import Shell from '#lib/dartwork/object-site/site/Shell.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<Shell>{@render children()}</Shell>
