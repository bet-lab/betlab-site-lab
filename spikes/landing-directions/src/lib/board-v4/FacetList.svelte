<script lang="ts">
	// One or more facets as a searchable Command list (the shadcn "faceted filter" pattern):
	// a checkbox per option, its cover for the style facet, and the live count on the right.
	// Options at zero are dimmed but stay.
	import { onMount } from 'svelte';
	import Check from '@lucide/svelte/icons/check';
	import * as Command from '#lib/components/ui/command/index.js';
	import { cn } from '#lib/utils.js';
	import type { Choice, Facet } from '../board-v3/facets.js';

	type Props = {
		facets: Facet[];
		choice: Choice;
		counts: Map<string, Map<string, number>>;
		ontoggle: (facet: string, option: string) => void;
		placeholder?: string;
		class?: string;
	};
	let { facets, choice, counts, ontoggle, placeholder = '찾기', class: className }: Props = $props();

	let mounted = $state(false);
	onMount(() => (mounted = true));
</script>

<Command.Root class={cn('rounded-lg! p-0', className)}>
	<Command.Input {placeholder} />
	<Command.List class="max-h-[min(360px,60dvh)]">
		<Command.Empty>맞는 것이 없습니다.</Command.Empty>
		{#each facets as f (f.id)}
			<Command.Group heading={facets.length > 1 ? f.title : undefined}>
				{#each f.options as o (o.id)}
					{@const on = (choice[f.id] ?? []).includes(o.id)}
					{@const n = counts.get(f.id)?.get(o.id) ?? 0}
					<Command.Item
						value="{f.id}:{o.id} {o.title}"
						keywords={[o.title, o.what ?? '']}
						onSelect={() => ontoggle(f.id, o.id)}
						data-facet={f.id}
						data-option={o.id}
						data-on={on || undefined}
						class={cn('min-h-9 gap-2 text-[13px]', n === 0 && !on && 'opacity-45')}
						title={o.what}
					>
						<span
							aria-hidden="true"
							class={cn(
								'grid size-4 shrink-0 place-items-center rounded-[4px] border',
								on ? 'border-brand bg-brand text-brand-foreground' : 'border-checkbox bg-background'
							)}>{#if on}<Check class="size-3!" />{/if}</span
						>
						{#if f.look === 'cover'}
							<span aria-hidden="true" class="h-[25px] w-10 shrink-0 overflow-hidden rounded-[3px] bg-muted">
								{#if mounted && o.cover}<img src={o.cover} alt="" loading="lazy" class="size-full object-cover" />{/if}
							</span>
						{/if}
						<span class="min-w-0 flex-1 truncate">{o.title}</span>
						<span class="sr-only">{on ? '선택됨' : ''}</span>
						<span class="text-xs text-muted-foreground tabular-nums" data-count>{n}</span>
					</Command.Item>
				{/each}
			</Command.Group>
		{/each}
	</Command.List>
</Command.Root>
