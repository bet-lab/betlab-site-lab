<script lang="ts">
	// The 찾기 of the 요소 and the 시안 tab: one field, and one text for both (the board's `q`). On a phone it takes the place
	// of the rest of its row while it is used, and ends with a button that empties it and gives the row back (`onclose`).
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { cn } from '#lib/utils.js';

	type Props = { q: string; el?: HTMLInputElement | null; label: string; onclose?: () => void; onblur?: () => void; class?: string };
	let { q = $bindable(), el = $bindable(null), label, onclose, onblur, class: className }: Props = $props();
</script>

<div class={cn('relative', className)}>
	<Search class="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
	<Input
		bind:ref={el}
		bind:value={q}
		type="search"
		placeholder={label}
		aria-label={label}
		aria-keyshortcuts="/"
		class={cn('h-8 pl-7 text-[13px] md:text-[13px]', onclose ? 'pr-9 [&::-webkit-search-cancel-button]:hidden' : 'w-40 transition-[width] focus:w-64')}
		{onblur}
	/>
	{#if onclose}
		<Button variant="ghost" size="icon" class="absolute top-0 right-0 text-muted-foreground" aria-label="찾기 닫기" onclick={onclose} data-close-find><X /></Button>
	{/if}
</div>
