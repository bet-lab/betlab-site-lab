<script lang="ts">
	// Board v6 (from v5) verdict on a study or an element: where it goes (with tooltips; an element without
	// its own bucket shows its study's as an outlined choice and can go back to following it),
	// like/dislike with reason badges, and the note.
	import ThumbsDown from '@lucide/svelte/icons/thumbs-down';
	import ThumbsUp from '@lucide/svelte/icons/thumbs-up';
	import Undo from '@lucide/svelte/icons/undo-2';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import { Toggle } from '#lib/components/ui/toggle/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { passOn } from '#lib/hub/passOn.svelte.js';
	import { cn } from '#lib/utils.js';
	import type { BoardStore } from '../board/store.svelte.js';
	import { studyBySlug } from '../board/studies.js';
	import { dislikeReasons, likeReasons, type Bucket } from '../board/types.js';
	import NoteArea from '../board-v4/NoteArea.svelte';
	import { setBucketOf } from './discards.svelte.js';
	import { bucketNames, bucketOrder, bucketTips } from './facets.js';

	type Props = {
		board: BoardStore;
		id: string;
		name: string;
		kind: 'study' | 'element';
		/** For an element: its study, whose bucket it follows when it has none of its own. */
		study?: string;
		hints?: boolean;
		onbucket?: (b: Bucket) => void;
		/** Esc in the note: put the keyboard back on the study or element. */
		onleave?: () => void;
	};
	let { board, id, name, kind, study, hints = true, onbucket, onleave }: Props = $props();

	const item = $derived(board.item(id));
	const own = $derived(item.bucket);
	const studyBucket = $derived(kind === 'element' && study ? board.item(study).bucket : undefined);
	const inherited = $derived(!own && !!studyBucket);
	/** Discarded, itself or with its study (its own bucket counts first): that is brought back, its study before it. */
	const dropped = $derived((own ?? studyBucket) === 'drop' && (studyBucket === 'drop' ? 'study' : 'own'));
	const studyLabel = $derived(study ? (studyBySlug.get(study)?.label.replace(/\s+/g, '') ?? study) : '');
	const like = $derived(item.like ?? 0);
	const reasons = $derived(item.reasons ?? []);
	const offered = $derived(like === 1 ? likeReasons : like === -1 ? dislikeReasons : []);
	const names = $derived(bucketNames[kind]);

	function setBucket(v: string) {
		// Pressing the bucket already chosen keeps it; inherited, it makes it the element's own.
		if (!v || v === own) return;
		// (said for what it was pressed on: the panel may show another once it is set)
		const say = onbucket;
		// 버림 goes through the board's discards: the line under the header says it, with 되돌리기.
		void setBucketOf(board, id, v as Bucket);
		say?.(v as Bucket);
	}
	function follow(what = id) {
		void board.send({ op: 'item', id: what, patch: { bucket: null } });
	}
	let box = $state<HTMLElement>();
	let droppedLine = $state<HTMLElement>();
	passOn(() => dropped, () => droppedLine, () => box?.querySelector<HTMLElement>('[data-bucket-choice]')?.focus());
	function setLike(v: 1 | -1, on: boolean) {
		void board.send({ op: 'item', id, patch: { like: on ? v : 0, reasons: [] } });
	}
	function toggleReason(r: string, on: boolean) {
		const next = on ? [...reasons.filter((x) => x !== r), r] : reasons.filter((x) => x !== r);
		void board.send({ op: 'item', id, patch: { reasons: next } });
	}
</script>

<div class="grid gap-2" bind:this={box}>
	<ToggleGroup.Root
		type="single"
		variant="outline"
		size="sm"
		spacing={0}
		class="w-full"
		aria-label="{name} 분류"
		bind:value={() => own ?? '', setBucket}
		onkeydowncapture={(e: KeyboardEvent) => {
			// a held Enter acts once: the panel keeps this button while 버림 moves the selection on, so its repeats would
			// discard one element after another
			if (e.repeat && (e.key === 'Enter' || e.key === ' ')) {
				e.preventDefault();
				e.stopPropagation();
			}
		}}
	>
		{#each bucketOrder as b, i (b)}
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<ToggleGroup.Item
							{...props}
							value={b}
							aria-keyshortcuts={hints ? String(i + 1) : undefined}
							data-bucket-choice={b}
							data-inherited-choice={inherited && studyBucket === b ? '' : undefined}
							class={cn(
								'h-8 flex-1 gap-1.5 px-1 text-[13px] data-[state=on]:bg-foreground data-[state=on]:text-background',
								inherited && studyBucket === b && 'relative z-10 ring-2 ring-foreground/70 ring-inset'
							)}
						>
							{#if hints}<Kbd class="h-4 min-w-4 bg-transparent px-0.5 text-[11px] text-current opacity-60">{i + 1}</Kbd>{/if}
							{names[b]}
						</ToggleGroup.Item>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content class="max-w-64">{bucketTips[b]}</Tooltip.Content>
			</Tooltip.Root>
		{/each}
	</ToggleGroup.Root>
	<div role="status" class="contents">
		{#if dropped}
			<p bind:this={droppedLine} class="flex items-center gap-2 text-xs text-muted-foreground" data-dropped-line>
				<span>{dropped === 'study' ? `버린 시안 ${studyLabel}의 요소입니다.` : kind === 'study' ? '버린 시안입니다.' : '버린 요소입니다.'}</span>
				<Button variant="ghost" size="xs" class="h-7 text-xs" onclick={() => follow(dropped === 'study' ? study : id)} data-bring-back
					><Undo />{dropped === 'study' ? '시안 되살리기' : '되살리기'}</Button
				>
			</p>
		{/if}
	</div>
	{#if dropped}
		<!-- (said above) -->
	{:else if inherited}
		<p class="text-xs text-muted-foreground" data-follows>시안 {studyLabel}를 따르는 중. 여기서 고르면 이 요소만 바뀐다.</p>
	{:else if kind === 'element' && own && study}
		<div class="flex items-center gap-2 text-xs text-muted-foreground">
			<span>이 요소만 따로 골랐다.</span>
			<Button variant="ghost" size="xs" class="h-7 text-xs" onclick={() => follow()} data-follow-study
				><Undo />시안 따르기</Button
			>
		</div>
	{/if}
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
	<NoteArea value={item.note ?? ''} draftKey="item:{id}" label="{name} 메모" {onleave} />
</div>
