<script lang="ts">
	// In a page's header: a mark is on its way to the server for longer than one takes. Beside the tabs where there is room;
	// else over the page, so nothing moves.
	import type { BoardStore } from '#lib/board/store.svelte.js';
	import { layered } from './SaveLine.svelte';

	let { store }: { store: BoardStore } = $props();
</script>

<span class="shrink-0 text-xs text-muted-foreground max-[960px]:absolute max-[960px]:top-full max-[960px]:right-2 max-[960px]:mt-1.5" role={layered() ? undefined : 'status'}>
	{#if store.slow}<span class="max-[960px]:rounded-md max-[960px]:border max-[960px]:bg-background max-[960px]:px-2 max-[960px]:py-1 max-[960px]:shadow-sm" data-saving>저장 중</span>{/if}
</span>
