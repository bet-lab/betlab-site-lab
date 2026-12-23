<script lang="ts">
	// A shadcn Textarea that is a view of the draft kept for `draftKey` (board/drafts.svelte.ts):
	// typing is saved 0.6 s after it stops and on leaving the field, a failed save keeps the text
	// and is retried, and a field that was only focused writes nothing. Esc saves and leaves the field
	// for what the note is about, never the panel it is in. Another text saved for the same thing
	// meanwhile (elsewhere) stands under the field, and the person says which stays (NoteClash).
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { cn } from '#lib/utils.js';
	import { draftText, flushDraft, showField, typeDraft } from '../board/drafts.svelte.js';
	import NoteClash from './NoteClash.svelte';

	type Props = {
		value: string;
		draftKey: string;
		label: string;
		placeholder?: string;
		maxlength?: number;
		/** Esc: put the keyboard back on what the note is about. Without it, on the dialog the field is in. */
		onleave?: () => void;
		class?: string;
	};
	let {
		value,
		draftKey,
		label,
		placeholder = '메모',
		maxlength = 4000,
		onleave,
		class: className
	}: Props = $props();

	const draft = $derived(draftText(draftKey) ?? value);
	// The key being edited, taken when the field gets focus: when the field is removed while
	// focused (a sheet closing, the selection cleared) its blur fires after its props are gone,
	// and the flush must still go to the target the text was typed for.
	let editingKey = '';
	let field = $state<HTMLTextAreaElement | null>(null);
	$effect(() => showField(draftKey));

	function onEscape(e: KeyboardEvent & { currentTarget: HTMLTextAreaElement }) {
		if (e.key !== 'Escape') return;
		// Not for the dialog or the board either way: Esc here is about the text.
		e.stopPropagation();
		// Esc that ends a syllable being composed (Safari has ended it by then, and says so by the code).
		if (e.isComposing || e.keyCode === 229) return;
		e.preventDefault();
		const field = e.currentTarget;
		const dialog = field.closest<HTMLElement>('[role="dialog"]');
		void flushDraft(draftKey);
		if (onleave) onleave();
		else if (dialog) dialog.focus();
		if (document.activeElement === field) field.blur();
	}
</script>

<Textarea
	bind:ref={() => field, (el) => (field = el as HTMLTextAreaElement | null)}
	aria-label={label}
	data-note
	{placeholder}
	{maxlength}
	value={draft}
	class={cn('min-h-9 resize-none py-1.5 text-[13px] leading-5 md:text-[13px]', className)}
	onfocus={() => (editingKey = draftKey)}
	onkeydowncapture={onEscape}
	oninput={(e) => {
		editingKey = draftKey;
		typeDraft(draftKey, e.currentTarget.value);
	}}
	onblur={() => {
		if (editingKey) void flushDraft(editingKey);
		editingKey = '';
	}}
/>
<NoteClash {draftKey} {maxlength} onsettled={() => field?.focus()} />
