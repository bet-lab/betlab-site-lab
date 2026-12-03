<script lang="ts">
	// The owner's verdict on one element or study: where it goes, like or dislike with reasons,
	// and a note. Every press is saved at once through the store.
	import NoteField from './NoteField.svelte';
	import type { BoardStore } from './store.svelte.js';
	import { bucketKo, dislikeReasons, likeReasons, type Bucket } from './types.js';

	type Props = {
		board: BoardStore;
		id: string;
		name: string;
		/** Show the keyboard keys (1–4, +, −) on the buttons, for boards that have shortcuts. */
		hints?: boolean;
		/** Called after a bucket button was pressed (triage moves on to the next element). */
		onbucket?: (b: Bucket) => void;
	};
	let { board, id, name, hints = false, onbucket }: Props = $props();

	const buckets: Bucket[] = ['landing', 'element', 'drop', 'undecided'];
	const item = $derived(board.item(id));
	const like = $derived(item.like ?? 0);
	const reasons = $derived(item.reasons ?? []);
	const offered = $derived(like === 1 ? likeReasons : like === -1 ? dislikeReasons : []);

	function setLike(v: 1 | -1) {
		const next = like === v ? 0 : v;
		void board.send({ op: 'item', id, patch: { like: next, reasons: [] } });
	}
	// Bound to the id it was made for: the viewer reuses this component for the next element, and
	// a note typed for one element must never be saved to another.
	const saveNote = $derived.by(() => {
		const target = id;
		return (note: string) => board.send({ op: 'item', id: target, patch: { note } });
	});
	function toggleReason(r: string) {
		const next = reasons.includes(r) ? reasons.filter((x) => x !== r) : [...reasons, r];
		void board.send({ op: 'item', id, patch: { reasons: next } });
	}
</script>

<div class="verdict">
	<div class="buckets" role="group" aria-label="{name} 분류">
		{#each buckets as b, i (b)}
			<button
				type="button"
				class="seg b-{b}"
				aria-pressed={item.bucket === b}
				aria-keyshortcuts={hints ? String(i + 1) : undefined}
				onclick={() => {
					void board.send({ op: 'item', id, patch: { bucket: b } });
					onbucket?.(b);
				}}
				>{#if hints}<kbd aria-hidden="true">{i + 1}</kbd>{/if}{bucketKo[b]}</button
			>
		{/each}
	</div>
	<div class="likes" role="group" aria-label="{name} 평가">
		<button
			type="button"
			class="like"
			aria-pressed={like === 1}
			aria-keyshortcuts={hints ? '+' : undefined}
			onclick={() => setLike(1)}
		>
			<span aria-hidden="true">+</span> 좋아요
		</button>
		<button
			type="button"
			class="like"
			aria-pressed={like === -1}
			aria-keyshortcuts={hints ? '-' : undefined}
			onclick={() => setLike(-1)}
		>
			<span aria-hidden="true">−</span> 싫어요
		</button>
	</div>
	{#if offered.length > 0}
		<div class="reasons" role="group" aria-label="{like === 1 ? '좋은' : '싫은'} 이유">
			{#each offered as r (r)}
				<button
					type="button"
					class="reason"
					aria-pressed={reasons.includes(r)}
					onclick={() => toggleReason(r)}>{r}</button
				>
			{/each}
		</div>
	{/if}
	<NoteField
		value={item.note ?? ''}
		draftKey="item:{id}"
		label="{name} 메모"
		onsave={saveNote}
	/>
</div>

<style>
	.verdict {
		display: grid;
		gap: 8px;
	}
	.buckets {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 1px;
		background: var(--line);
		border: 1px solid var(--line);
		border-radius: 6px;
		overflow: hidden;
	}
	.seg {
		min-height: 40px;
		padding: 0 4px;
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		color: var(--ink);
		background: var(--surface);
		border: 0;
		cursor: pointer;
	}
	.seg[aria-pressed='true'] {
		color: var(--accent-ink);
		background: var(--accent);
		font-weight: 600;
	}
	.seg.b-drop[aria-pressed='true'] {
		background: var(--ink);
	}
	.likes {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}
	.like,
	.reason {
		min-height: 40px;
		padding: 0 10px;
		font: inherit;
		font-size: 13px;
		font-weight: 500;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
	}
	.like[aria-pressed='true'] {
		color: var(--accent-ink);
		background: var(--accent);
		border-color: var(--accent);
	}
	.reasons {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.reason[aria-pressed='true'] {
		background: var(--accent-tint);
		border-color: var(--accent);
		color: var(--accent-strong);
	}
	button:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
		position: relative;
		z-index: 1;
	}
	kbd {
		margin-right: 5px;
		font: inherit;
		font-size: 11px;
		font-variant-numeric: tabular-nums;
		opacity: 0.6;
	}
	.seg:focus-visible {
		outline-offset: -3px;
	}
	.seg[aria-pressed='true']:focus-visible {
		outline-color: #fff;
	}
	@media (hover: hover) {
		.seg:hover:not([aria-pressed='true']),
		.like:hover:not([aria-pressed='true']),
		.reason:hover:not([aria-pressed='true']) {
			background: var(--tint);
		}
	}
</style>
