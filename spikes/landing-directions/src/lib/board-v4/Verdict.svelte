<script lang="ts">
	// The owner's verdict on an element or a study, from shadcn parts: where it goes (ToggleGroup
	// with key hints), like/dislike with reason badges, and the note.
	import ThumbsDown from '@lucide/svelte/icons/thumbs-down';
	import ThumbsUp from '@lucide/svelte/icons/thumbs-up';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import { Toggle } from '#lib/components/ui/toggle/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import type { BoardStore } from '../board/store.svelte.js';
	import { bucketKo, dislikeReasons, likeReasons, type Bucket } from '../board/types.js';
	import NoteArea from './NoteArea.svelte';

	type Props = {
		board: BoardStore;
		id: string;
		name: string;
		hints?: boolean;
		onbucket?: (b: Bucket) => void;
	};
	let { board, id, name, hints = true, onbucket }: Props = $props();

	const buckets: Bucket[] = ['landing', 'element', 'drop', 'undecided'];
	const item = $derived(board.item(id));
	const like = $derived(item.like ?? 0);
	const reasons = $derived(item.reasons ?? []);
	const offered = $derived(like === 1 ? likeReasons : like === -1 ? dislikeReasons : []);

	function setBucket(v: string) {
		// A press on the bucket already chosen keeps it (there is no "no bucket" to go back to).
		if (!v || v === item.bucket) return;
		void board.send({ op: 'item', id, patch: { bucket: v as Bucket } });
		onbucket?.(v as Bucket);
	}
	function setLike(v: 1 | -1, on: boolean) {
		const next = on ? v : 0;
		void board.send({ op: 'item', id, patch: { like: next, reasons: [] } });
	}
	function toggleReason(r: string, on: boolean) {
		const next = on ? [...reasons.filter((x) => x !== r), r] : reasons.filter((x) => x !== r);
		void board.send({ op: 'item', id, patch: { reasons: next } });
	}
	// Bound to the id it was made for, so a note typed for one target is never saved to another.
	const saveNote = $derived.by(() => {
		const target = id;
		return (note: string) => board.send({ op: 'item', id: target, patch: { note } });
	});
</script>

<div class="grid gap-2">
	<ToggleGroup.Root
		type="single"
		variant="outline"
		size="sm"
		spacing={0}
		class="w-full"
		aria-label="{name} 분류"
		bind:value={() => item.bucket ?? '', setBucket}
	>
		{#each buckets as b, i (b)}
			<ToggleGroup.Item
				value={b}
				aria-keyshortcuts={hints ? String(i + 1) : undefined}
				class="h-8 flex-1 gap-1.5 px-1 text-[13px] data-[state=on]:bg-foreground data-[state=on]:text-background"
			>
				{#if hints}<Kbd class="h-4 min-w-4 bg-transparent px-0.5 text-[11px] text-current opacity-60">{i + 1}</Kbd>{/if}
				{bucketKo[b]}
			</ToggleGroup.Item>
		{/each}
	</ToggleGroup.Root>
	<div class="grid grid-cols-2 gap-2" role="group" aria-label="{name} 평가">
		<Toggle
			variant="outline"
			size="sm"
			class="h-8 text-[13px] data-[state=on]:border-brand data-[state=on]:bg-brand data-[state=on]:text-brand-foreground"
			aria-keyshortcuts={hints ? '+' : undefined}
			bind:pressed={() => like === 1, (on) => setLike(1, on)}
		>
			<ThumbsUp />좋아요{#if hints}<Kbd class="ml-1 h-4 min-w-4 bg-transparent text-current opacity-60">+</Kbd>{/if}
		</Toggle>
		<Toggle
			variant="outline"
			size="sm"
			class="h-8 text-[13px] data-[state=on]:border-foreground data-[state=on]:bg-foreground data-[state=on]:text-background"
			aria-keyshortcuts={hints ? '-' : undefined}
			bind:pressed={() => like === -1, (on) => setLike(-1, on)}
		>
			<ThumbsDown />싫어요{#if hints}<Kbd class="ml-1 h-4 min-w-4 bg-transparent text-current opacity-60">−</Kbd>{/if}
		</Toggle>
	</div>
	{#if offered.length}
		<div class="flex flex-wrap gap-1.5" role="group" aria-label="{like === 1 ? '좋은' : '싫은'} 이유">
			{#each offered as r (r)}
				<Toggle
					variant="outline"
					size="sm"
					class="h-7 rounded-full px-2.5 text-xs data-[state=on]:border-brand data-[state=on]:bg-brand-soft data-[state=on]:text-brand"
					bind:pressed={() => reasons.includes(r), (on) => toggleReason(r, on)}>{r}</Toggle
				>
			{/each}
		</div>
	{/if}
	<NoteArea value={item.note ?? ''} draftKey="item:{id}" label="{name} 메모" onsave={saveNote} />
</div>
