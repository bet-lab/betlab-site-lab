<script lang="ts">
	// Like and dislike, and the one-tap reasons once one is chosen: one part for everything the owner rates
	// — a study or an element on the board (Verdict), a site, an idea or an effect on the 참고 pages — so
	// it looks and works the same wherever it stands. The keys (+ − 0) belong to the page around it.
	import type { Snippet } from 'svelte';
	import ThumbsDown from '@lucide/svelte/icons/thumbs-down';
	import ThumbsUp from '@lucide/svelte/icons/thumbs-up';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import { Toggle } from '#lib/components/ui/toggle/index.js';
	import type { BoardStore } from '../store.svelte.js';
	import { dislikeReasons, likeReasons } from '../types.js';
	import { onePress } from './held.js';

	type Props = {
		board: BoardStore;
		id: string;
		name: string;
		/** Shows the keys on the buttons, where the page answers to them. */
		hints?: boolean;
		/** Other buttons of the same row, after the two. */
		more?: Snippet;
	};
	let { board, id, name, hints = true, more }: Props = $props();

	const item = $derived(board.item(id));
	const like = $derived(item.like ?? 0);
	const reasons = $derived(item.reasons ?? []);
	const offered = $derived(like === 1 ? likeReasons : like === -1 ? dislikeReasons : []);
	/** (the marks have not been read yet: a press would be made on an empty screen) */
	const disabled = $derived(!board.known);

	/** The reasons of a like are not those of a dislike: a change of mark starts them over. */
	function setLike(v: 1 | -1, on: boolean) {
		void board.send({ op: 'item', id, patch: { like: on ? v : 0, reasons: [] } });
	}
	function toggleReason(r: string, on: boolean) {
		const next = on ? [...reasons.filter((x) => x !== r), r] : reasons.filter((x) => x !== r);
		void board.send({ op: 'item', id, patch: { reasons: next } });
	}
</script>

{#snippet pair()}
	<div class="grid min-w-0 flex-1 grid-cols-2 gap-2" role="group" aria-label="{name} 평가">
		<Toggle
			variant="outline"
			size="sm"
			{disabled}
			class="h-8 text-[13px] data-[state=on]:border-brand data-[state=on]:bg-brand data-[state=on]:text-brand-foreground"
			aria-keyshortcuts={hints ? '+' : undefined}
			onkeydown={onePress}
			bind:pressed={() => like === 1, (on) => setLike(1, on)}
		>
			<ThumbsUp />좋아요{#if hints}<Kbd class="ml-1 h-4 min-w-4 bg-transparent text-current opacity-60">+</Kbd>{/if}
		</Toggle>
		<Toggle
			variant="outline"
			size="sm"
			{disabled}
			class="h-8 text-[13px] data-[state=on]:border-foreground data-[state=on]:bg-foreground data-[state=on]:text-background"
			aria-keyshortcuts={hints ? '-' : undefined}
			onkeydown={onePress}
			bind:pressed={() => like === -1, (on) => setLike(-1, on)}
		>
			<ThumbsDown />싫어요{#if hints}<Kbd class="ml-1 h-4 min-w-4 bg-transparent text-current opacity-60">−</Kbd>{/if}
		</Toggle>
	</div>
{/snippet}
{#if more}
	<div class="flex items-center gap-2">{@render pair()}{@render more()}</div>
{:else}
	{@render pair()}
{/if}
{#if offered.length}
	<div class="flex flex-wrap gap-1.5" role="group" aria-label="{like === 1 ? '좋은' : '싫은'} 이유" data-reasons>
		{#each offered as r (r)}
			<Toggle
				variant="outline"
				size="sm"
				{disabled}
				class="h-7 rounded-full px-2.5 text-xs data-[state=on]:border-brand data-[state=on]:bg-brand-soft data-[state=on]:text-brand"
				onkeydown={onePress}
				bind:pressed={() => reasons.includes(r), (on) => toggleReason(r, on)}>{r}</Toggle
			>
		{/each}
	</div>
{/if}
