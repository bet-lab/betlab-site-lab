<script lang="ts">
	import type { Snippet } from 'svelte';
	import Frame from '#lib/e1-points-v4/porch/Frame.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<Frame>{@render children()}</Frame>
