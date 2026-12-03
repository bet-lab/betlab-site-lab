<script lang="ts">
	// A text field that reads as one line and grows while it is being written. It is a view of
	// the draft kept for `draftKey` in drafts.svelte.ts: typing is saved 0.6 s after it stops and
	// on leaving the field, a failed save keeps the text and is tried again, and a field that was
	// only focused writes nothing. The draft belongs to the key, not to this field, so the field
	// may leave the screen or switch to another key without losing or misplacing text.
	import { draftText, flushDraft, typeDraft, type Saver } from './drafts.svelte.js';

	type Props = {
		value: string;
		/** What the text belongs to, e.g. "item:f1-flow:3". Fields with the same key share a draft. */
		draftKey: string;
		label: string;
		placeholder?: string;
		maxlength?: number;
		/** Must be bound to the target of `draftKey`; it can run after this field shows another key. */
		onsave: Saver;
	};
	let { value, draftKey, label, placeholder = '메모', maxlength = 4000, onsave }: Props = $props();

	let focused = $state(false);
	// The saved value shows unless this key holds text that is not safely saved yet.
	const draft = $derived(draftText(draftKey) ?? value);

	function oninput(e: Event) {
		typeDraft(draftKey, (e.currentTarget as HTMLTextAreaElement).value, value, onsave);
	}
</script>

<textarea
	class="note"
	class:open={focused || draft.includes('\n')}
	aria-label={label}
	{placeholder}
	{maxlength}
	rows={focused ? 4 : 1}
	value={draft}
	{oninput}
	onfocus={() => (focused = true)}
	onblur={() => {
		void flushDraft(draftKey);
		focused = false;
	}}
></textarea>

<style>
	.note {
		display: block;
		width: 100%;
		box-sizing: border-box;
		min-height: 40px;
		padding: 9px 10px;
		font: inherit;
		font-size: 14px;
		line-height: 20px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		resize: none;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.note.open {
		white-space: pre-wrap;
		overflow: auto;
	}
	.note::placeholder {
		color: var(--muted);
	}
	.note:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}
</style>
