<script lang="ts">
	// Over a page's content for as long as its marks are being read: until then what it would show is not what the page
	// holds (what was discarded stands among the rest), so only the room for it is kept.
	import type { BoardStore } from '#lib/board/store.svelte.js';

	let { store, what = '목록을' }: { store: BoardStore; /** With its particle. */ what?: string } = $props();
</script>

{#if store.awaited}
	<p class="reading sticky top-[calc(var(--top-h)+72px)] -mb-5 text-center text-[13px] leading-5 text-muted-foreground" role="status" data-reading>
		{what} {store.unread ? '다시 읽는 중' : '읽는 중'}
	</p>
{/if}

<style>
	/* Most readings are over before this says anything. */
	.reading {
		animation: reading 0s 0.6s backwards;
	}
	@keyframes reading {
		from {
			opacity: 0;
		}
	}
</style>
