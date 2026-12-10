<script lang="ts">
	import Publications from '#lib/e2-film-v2/pages/Publications.svelte';
	import type { Snapshot } from './$types';

	let list = $state<ReturnType<typeof Publications>>();
	// kept by the router for each address, so a way back or a reload finds the list as it stood
	export const snapshot: Snapshot<{ named: boolean; y: number } | undefined> = {
		capture: () => list?.capture(),
		restore: (kept) => list?.restore(kept)
	};
</script>

<Publications bind:this={list} />
