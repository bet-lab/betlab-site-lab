<script lang="ts">
	// The 찾기 of the 요소 and the 시안 tab: one field, and one text for both (the board's `q`). On a phone it takes the place
	// of the rest of its row while it is used (`open`), and ends with a button that empties it and gives the row back
	// (`onclose`); left empty, it goes by itself.
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { cn } from '#lib/utils.js';
	import { LONGEST_FIND } from '../facets.js';

	type Props = { q: string; el?: HTMLInputElement | null; open?: boolean; label: string; onclose?: () => void; class?: string };
	let { q = $bindable(), el = $bindable(null), open = $bindable(false), label, onclose, class: className }: Props = $props();

	/** The keyboard has gone from the field and its button to something else of the page (not with the window). */
	function onfocusout({ currentTarget: field, relatedTarget }: FocusEvent & { currentTarget: HTMLElement }) {
		if (!field.contains(relatedTarget as Node | null) && !field.contains(document.activeElement)) open = false;
	}
</script>

<div class={cn('relative', className)} onfocusin={() => (open = true)} {onfocusout}>
	<Search class="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
	<Input
		bind:ref={el}
		bind:value={q}
		type="search"
		placeholder={label}
		aria-label={label}
		aria-keyshortcuts="/"
		maxlength={LONGEST_FIND}
		class={cn('h-8 pl-7 text-[13px] md:text-[13px]', onclose ? 'pr-9 [&::-webkit-search-cancel-button]:hidden' : 'w-40 max-w-full transition-[width] focus:w-64')}
	/>
	{#if onclose}
		<!-- (the press leaves the keyboard in the field: gone from it, an empty one would take the button with it) -->
		<Button
			variant="ghost"
			size="icon"
			class="absolute top-0 right-0 text-muted-foreground"
			aria-label="찾기 닫기"
			onmousedown={(e: MouseEvent) => e.preventDefault()}
			onclick={onclose}
			data-close-find><X /></Button
		>
	{/if}
</div>
