<script lang="ts">
	// The People study written in dots: the list and every member's page stand in one frame, so a
	// name can travel from one to the other.
	import type { Snippet } from 'svelte';
	import Frame from '#lib/e1-points-v2/people-a/Frame.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<Frame>{@render children()}</Frame>
