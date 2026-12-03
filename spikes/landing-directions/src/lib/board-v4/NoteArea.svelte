<script lang="ts">
	// A shadcn Textarea that is a view of the draft kept for `draftKey` (board/drafts.svelte.ts):
	// typing is saved 0.6 s after it stops and on leaving the field, a failed save keeps the text
	// and is retried, and a field that was only focused writes nothing.
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { cn } from '#lib/utils.js';
	import { draftText, flushDraft, typeDraft, type Saver } from '../board/drafts.svelte.js';

	type Props = {
		value: string;
		draftKey: string;
		label: string;
		placeholder?: string;
		maxlength?: number;
		onsave: Saver;
		class?: string;
	};
	let {
		value,
		draftKey,
		label,
		placeholder = '메모',
		maxlength = 4000,
		onsave,
		class: className
	}: Props = $props();

	const draft = $derived(draftText(draftKey) ?? value);
	// The key being edited, taken when the field gets focus: when the field is removed while
	// focused (a sheet closing, the selection cleared) its blur fires after its props are gone,
	// and the flush must still go to the target the text was typed for.
	let editingKey = '';
</script>

<Textarea
	aria-label={label}
	data-note
	{placeholder}
	{maxlength}
	value={draft}
	class={cn('min-h-9 resize-none py-1.5 text-[13px] leading-5 md:text-[13px]', className)}
	onfocus={() => (editingKey = draftKey)}
	oninput={(e) => {
		editingKey = draftKey;
		typeDraft(draftKey, e.currentTarget.value, value, onsave);
	}}
	onblur={() => {
		if (editingKey) void flushDraft(editingKey);
		editingKey = '';
	}}
/>
