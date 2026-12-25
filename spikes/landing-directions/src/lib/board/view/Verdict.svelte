<script lang="ts">
	// The verdict on a study or an element: where it goes (with tooltips; an element without
	// its own bucket shows its study's as an outlined choice and can go back to following it),
	// like/dislike with its reasons (Rating), and the note. Whoever decided is said over it (over a bucket that is
	// the study's, whoever chose that), and under the rating or the note where that was somebody else, or another day.
	// Beside others on the 비교 tab it is the same but for that, and lies in one row where there is room.
	import Undo from '@lucide/svelte/icons/undo-2';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import By from '#lib/hub/By.svelte';
	import { objectMarker } from '#lib/hub/words.js';
	import { cn } from '#lib/utils.js';
	import type { BoardStore } from '../store.svelte.js';
	import { studyBySlug } from '../studies.js';
	import { bucketKo, buckets, type Bucket } from '../types.js';
	import NoteArea from './NoteArea.svelte';
	import DroppedLine from './DroppedLine.svelte';
	import { setBucketOf } from './discards.svelte.js';
	import { bucketTips } from '../facets.js';
	import Rating from './Rating.svelte';

	type Props = {
		board: BoardStore;
		id: string;
		name: string;
		kind: 'study' | 'element';
		/** For an element: its study, whose bucket it follows when it has none of its own. */
		study?: string;
		hints?: boolean;
		/**
		 * One of several side by side: without who decided (the study's own panel on the 시안 tab says that), and without
		 * that it is discarded (its name says that there).
		 */
		beside?: boolean;
		onbucket?: (b: Bucket) => void;
		/** Esc in the note: put the keyboard back on the study or element. */
		onleave?: () => void;
	};
	let { board, id, name, kind, study, hints = true, beside = false, onbucket, onleave }: Props = $props();

	const item = $derived(board.item(id));
	const own = $derived(item.bucket);
	const studyBucket = $derived(kind === 'element' && study ? board.item(study).bucket : undefined);
	const inherited = $derived(!own && !!studyBucket);
	/** Discarded, itself or with its study (its own bucket counts first): that is brought back, its study before it. */
	const dropped = $derived((own ?? studyBucket) === 'drop' && (studyBucket === 'drop' ? 'study' : 'own'));
	const studyLabel = $derived(study ? (studyBySlug.get(study)?.label.replace(/\s+/g, '') ?? study) : '');
	const follows = $derived(inherited && study ? board.hands(study).bucket : undefined);
	const hands = $derived(board.signed(id, follows));
	/** The first of them, over the whole. */
	const first = $derived(follows ?? hands.bucket ?? hands.like ?? hands.note);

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
</script>

<div
	bind:this={box}
	class={cn(
		'grid gap-2',
		// (in one row where its column is wide enough)
		beside &&
			'@min-[480px]:grid-cols-[minmax(0,1fr)_13.5rem] *:data-note:col-span-full *:data-note-clash:col-span-full *:data-reasons:col-span-full'
	)}
	data-verdict={id}
>
	{#if !beside}
		<div class="flex min-w-0 items-baseline justify-between gap-3">
			<h3 class="shrink-0 text-xs text-muted-foreground">판정</h3>
			<By hand={first} />
		</div>
	{/if}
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
		{#each buckets as b, i (b)}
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
								'h-8 flex-1 gap-1.5 text-[13px] group-data-[spacing=0]/toggle-group:px-1 data-[state=on]:bg-foreground data-[state=on]:text-background',
								inherited && studyBucket === b && 'relative z-10 ring-2 ring-foreground/70 ring-inset'
							)}
						>
							{#if hints}<Kbd class="h-4 min-w-4 bg-transparent px-0.5 text-[11px] text-current opacity-60">{i + 1}</Kbd>{/if}
							{bucketKo[b]}
						</ToggleGroup.Item>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content class="max-w-64">{bucketTips[b]}</Tooltip.Content>
			</Tooltip.Root>
		{/each}
	</ToggleGroup.Root>
	{#if !beside}
		<DroppedLine
			said={!dropped ? '' : dropped === 'study' ? `버린 시안 ${studyLabel}의 요소입니다.` : kind === 'study' ? '버린 시안입니다.' : '버린 요소입니다.'}
			back={dropped === 'study' ? '시안 되살리기' : undefined}
			onback={() => follow(dropped === 'study' ? study : id)}
			next={() => box?.querySelector<HTMLElement>('[data-bucket-choice]')?.focus()}
		/>
	{/if}
	{#if dropped}
		<!-- (said above) -->
	{:else if inherited}
		<p class="text-xs text-muted-foreground" data-follows>시안 {studyLabel}{objectMarker(studyLabel)} 따르는 중입니다. 여기서 고르면 이 요소만 바뀝니다.</p>
	{:else if kind === 'element' && own && study}
		<div class="flex items-center gap-2 text-xs text-muted-foreground">
			<span>이 요소만 따로 골랐습니다.</span>
			<Button variant="ghost" size="xs" class="h-7 text-xs" onclick={() => follow()} data-follow-study
				><Undo />시안 따르기</Button
			>
		</div>
	{/if}
	<Rating {board} {id} {name} {hints} />
	{#if !beside}
		{#if hands.like !== first}<By hand={hands.like} of="평가" class="justify-self-end" />{/if}
		<By hand={hands.reasons} of="이유" class="justify-self-end" />
	{/if}
	<NoteArea value={item.note ?? ''} draftKey="item:{id}" label="{name} 메모" {onleave} />
	{#if !beside && hands.note !== first}<By hand={hands.note} of="메모" class="justify-self-end" />{/if}
</div>
