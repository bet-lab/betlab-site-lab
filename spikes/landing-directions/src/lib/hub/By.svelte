<script lang="ts">
	// Who decided something, and when, in a line beside it: "하나 · 12월 9일", "대화에서 · 12월 4일" (byline in
	// board/hands.ts), with the minute in its title where that is known. Nothing where neither is known. A name too
	// long for its place is cut, never the day (its place has to be one that does not grow with it: min-w-0).
	import { byline } from '#lib/board/hands.js';
	import type { Hand } from '#lib/board/types.js';
	import { minuteOf } from '#lib/board/when.js';
	import { cn } from '#lib/utils.js';

	type Props = {
		hand?: Hand;
		/** What they decided, said before them where the line does not stand over the whole: "평가 하나 · 12월 9일". */
		of?: string;
		class?: string;
	};
	let { hand, of, class: className }: Props = $props();

	const rest = $derived(byline({ ...hand, name: undefined }));
</script>

{#if byline(hand)}
	<!-- (its pieces touch: read out or searched for, it is one line) -->
	<span class={cn('inline-flex max-w-full min-w-0 text-xs whitespace-pre text-muted-foreground tabular-nums', className)} title={minuteOf(hand?.t) || undefined} data-by
		>{#if of}<span class="shrink-0">{`${of} `}</span>{/if}{#if hand?.name}<span class="truncate">{hand.name}</span>{/if}{#if rest}<span class="shrink-0"
				>{hand?.name ? ` · ${rest}` : rest}</span
			>{/if}</span
	>
{/if}
