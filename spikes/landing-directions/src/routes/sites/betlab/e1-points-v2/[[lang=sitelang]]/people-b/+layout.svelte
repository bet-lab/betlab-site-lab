<script lang="ts">
	// The People pages of this candidate: the list and every member's profile share one ground.
	import type { Snippet } from 'svelte';
	import Frame from '#lib/e1-points-v2/people-b/Frame.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<Frame>{@render children()}</Frame>
