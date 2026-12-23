<script lang="ts">
	// What is said of a study or an element that is shown though it was discarded, with the button that brings it back.
	// The line goes once that is done, here or in another window: where the button had the keyboard, `next` puts it on.
	import Undo from '@lucide/svelte/icons/undo-2';
	import { Button } from '#lib/components/ui/button/index.js';
	import { passOn } from '#lib/hub/passOn.svelte.js';
	import { cn } from '#lib/utils.js';

	type Props = {
		/** Nothing while it is not discarded. */
		said: string;
		back?: string;
		onback: () => void;
		next: () => void;
		class?: string;
	};
	let { said, back = '되살리기', onback, next, class: className }: Props = $props();
	let line = $state<HTMLElement>();
	passOn(() => said, () => line, () => next());
</script>

<div role="status" class="contents">
	{#if said}
		<p bind:this={line} class={cn('flex flex-wrap items-center gap-x-4 text-xs text-muted-foreground', className)} data-dropped-line>
			<span>{said}</span>
			<!-- (its words start where the sentence does, on a line of their own) -->
			<Button variant="ghost" size="xs" class="-ml-2 h-7 text-xs" onclick={onback} data-bring-back><Undo />{back}</Button>
		</p>
	{/if}
</div>
