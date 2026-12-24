<script lang="ts" module>
	import type { Hand } from '#lib/board/types.js';

	/** One thing that was discarded, as the 「버린 것」 tab lists it. */
	export type DiscardedRow = {
		/** The entry id in the store (what 되살리기 clears). */
		id: string;
		title: string;
		/** Where it was: its group, its site, its name in conversation. */
		sub: string;
		/** Whoever discarded it, and when. */
		by?: Hand;
	};
</script>

<script lang="ts">
	// The 「버린 것」 tab of a hub page: what was discarded there (bucket 'drop' in the page's
	// store, as on the board), newest first, each with who did it and 되살리기. Discarded things leave the page's
	// lists and an agent's references; their files go when the owner asks for them to be cleaned up.
	import { tick, type Snippet } from 'svelte';
	import Undo2 from '@lucide/svelte/icons/undo-2';
	import { Button } from '#lib/components/ui/button/index.js';
	import { byline } from '#lib/board/hands.js';
	import By from './By.svelte';

	let {
		rows,
		thumb,
		onrestore,
		ready = true
	}: {
		rows: DiscardedRow[];
		/** A small picture of the row (its poster, its colours). */
		thumb?: Snippet<[DiscardedRow]>;
		/** Brings one back; resolves once the store has it (false: not saved, the row stays). */
		onrestore: (id: string) => Promise<unknown> | void;
		/** The store has been read: a press before that would be made on an empty screen. */
		ready?: boolean;
	} = $props();

	const sorted = $derived([...rows].sort((a, b) => (b.by?.t ?? '').localeCompare(a.by?.t ?? '')));

	let list = $state<HTMLUListElement>();
	/** The pressed row goes at once (the store shows a change before it is saved), and its button with it: the keyboard
	 * moves straight away, before the save answers, to the row that takes its place, or, with none left, to the page's
	 * tab. */
	async function restore(id: string, i: number) {
		const saving = onrestore(id);
		await tick();
		const buttons = list ? [...list.querySelectorAll<HTMLElement>('[data-restore]')] : [];
		const next = buttons[Math.min(i, buttons.length - 1)];
		if (next) next.focus();
		else document.querySelector<HTMLElement>('[data-hub] [role="tab"][aria-selected="true"]')?.focus();
		await saving;
	}
</script>

{#if sorted.length}
	<ul class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,420px),1fr))] gap-1.5" bind:this={list}>
		{#each sorted as r, i (r.id)}
			<li class="@container flex min-w-0 items-center gap-3 rounded-lg border p-2">
				{#if thumb}
					<span class="aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-muted">{@render thumb(r)}</span>
				{/if}
				<span class="grid min-w-0 flex-1 gap-0.5">
					<span class="text-sm leading-snug font-medium text-pretty break-keep">{r.title}</span>
					<!-- (a narrow row has no room for them beside the title) -->
					<span class="text-xs text-pretty break-keep text-muted-foreground">{#if byline(r.by)}<span class="@min-[520px]:hidden">{`${byline(r.by)} · `}</span>{/if}{r.sub}</span>
				</span>
				<By hand={r.by} class="max-w-1/3 shrink-0 @max-[520px]:hidden" />
				<Button variant="outline" size="sm" class="shrink-0" data-restore={r.id} disabled={!ready} onclick={() => restore(r.id, i)}><Undo2 />되살리기</Button>
			</li>
		{/each}
	</ul>
{:else if ready}
	<p class="py-6 text-sm text-muted-foreground">버린 것이 없습니다.</p>
{/if}
