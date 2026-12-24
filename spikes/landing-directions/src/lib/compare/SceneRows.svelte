<script lang="ts">
	// Scenes of a version by name, top to bottom: one pressed takes its recording there, and the sign beside it copies what
	// it is called and where it opens. (On a screen worked with a mouse the signs are shown a line at a time, and that of the
	// scene on screen always.)
	import { whole } from '#lib/board/families.js';
	import { sceneNamed } from '#lib/board-v6/named.js';
	import CopyLink from '#lib/hub/CopyLink.svelte';
	import { cn } from '#lib/utils.js';
	import type { Scene } from './scenes.js';

	type Props = {
		slug: string;
		/** Those listed; without any place known, only `names`. */
		scenes: Scene[];
		names?: string[];
		/** The scene on screen (its id). */
		now?: string;
		/** Without the numbers of their order: beside elements, which have numbers of their own. */
		bare?: boolean;
		ongo: (scene: Scene) => void;
		class?: string;
	};
	let { slug, scenes, names = [], now, bare = false, ongo, class: className }: Props = $props();
	const row = $derived(cn('group/row grid break-inside-avoid', bare ? 'grid-cols-[minmax(0,1fr)_auto]' : 'grid-cols-[1.75em_minmax(0,1fr)_auto]'));
</script>

{#snippet order(i: number, on = false)}
	{#if !bare}<span class={cn('py-[3px] text-xs leading-[18px] tabular-nums', on ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{i + 1}</span>{/if}
{/snippet}

<ol class={cn('gap-x-4 text-[13px] leading-snug', className)} data-scenes>
	{#each scenes as s, i (s.id)}
		{@const on = s.id === now}
		<li class={row}>
			{@render order(i, on)}
			<button
				type="button"
				class={cn('rounded-sm py-[3px] text-left leading-[18px] text-balance outline-none hover:text-foreground hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-foreground', on ? 'font-semibold text-foreground' : 'text-muted-foreground')}
				aria-current={on ? 'true' : undefined}
				onclick={() => ongo(s)}
				data-scene={s.id}>{whole(s.title)}</button
			>
			<!-- (as tall as its line: one taller, on the last line of a column, goes on at the head of the next) -->
			<CopyLink look="icon" {...sceneNamed(slug, s)} class={cn('transition-opacity [&_button]:size-6', !on && 'opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 pointer-coarse:opacity-100')} />
		</li>
	{:else}
		{#each names as title, i (i)}
			<li class={row}>
				{@render order(i)}
				<span class="py-[3px] leading-[18px] text-balance text-muted-foreground">{whole(title)}</span>
			</li>
		{/each}
	{/each}
</ol>
