<script lang="ts">
	// The 찾기 of the 요소 and the 시안 tab: one field, and one text for both (the board's `q`).
	import Search from '@lucide/svelte/icons/search';
	import { Input } from '#lib/components/ui/input/index.js';
	import { cn } from '#lib/utils.js';

	type Props = { q: string; el?: HTMLInputElement | null; label: string; class?: string };
	let { q = $bindable(), el = $bindable(null), label, class: className }: Props = $props();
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
		class="h-8 w-40 pl-7 text-[13px] transition-[width] focus:w-64 md:text-[13px]"
	/>
</div>
