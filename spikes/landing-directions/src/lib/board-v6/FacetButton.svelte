<script lang="ts">
	// Board v6 (from v5) (v4's, with the v5 option names): a small outline button for one facet (or several,
	// for "+ 필터") that opens a Popover with the facet's Command list. Its choices show inside the
	// button as badges ("n개" past two).
	import CirclePlus from '@lucide/svelte/icons/circle-plus';
	import ListFilter from '@lucide/svelte/icons/list-filter';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import { cn } from '#lib/utils.js';
	import { optionOf, type Choice, type Facet } from './facets.js';
	import FacetList from '../board-v4/FacetList.svelte';

	type Props = {
		label: string;
		facets: Facet[];
		choice: Choice;
		counts: Map<string, Map<string, number>>;
		ontoggle: (facet: string, option: string) => void;
		/** "+ 필터": a plus icon instead of the filter icon. */
		more?: boolean;
		width?: string;
	};
	let { label, facets, choice, counts, ontoggle, more = false, width = 'w-64' }: Props = $props();

	const chosen = $derived(
		facets.flatMap((f) => (choice[f.id] ?? []).map((id) => optionOf(f.id, id)?.title ?? id))
	);
</script>

<Popover.Root>
	<Popover.Trigger
		class={cn(
			buttonVariants({ variant: 'outline', size: 'sm' }),
			'h-8 gap-1.5 border-dashed px-2.5 text-[13px] font-normal',
			chosen.length && 'border-solid'
		)}
		data-facet-button={facets.map((f) => f.id).join(',')}
	>
		{#if more}<CirclePlus class="size-3.5" />{:else}<ListFilter class="size-3.5" />{/if}
		{label}
		{#if chosen.length}
			<Separator orientation="vertical" class="mx-0.5 h-4!" />
			{#if chosen.length > 2}
				<Badge variant="secondary" class="rounded-sm px-1 font-normal">{chosen.length}개</Badge>
			{:else}
				{#each chosen as c (c)}
					<Badge variant="secondary" class="max-w-28 truncate rounded-sm px-1 font-normal">{c}</Badge>
				{/each}
			{/if}
		{/if}
	</Popover.Trigger>
	<Popover.Content class={cn(width, 'p-0')} align="start">
		<FacetList {facets} {choice} {counts} {ontoggle} placeholder="{label} 찾기" />
	</Popover.Content>
</Popover.Root>
