<script lang="ts">
	// A note that reads as one line and grows while it is being written. It saves 0.6 s after
	// typing stops (and on leaving the field). It keeps a draft of its own only while there is
	// unsaved typing, so a refresh from the server never overwrites what is being typed, and a
	// field that was merely focused never writes its stale text over a newer saved note.
	type Props = {
		value: string;
		label: string;
		placeholder?: string;
		maxlength?: number;
		onsave: (text: string) => void;
	};
	let { value, label, placeholder = '메모', maxlength = 4000, onsave }: Props = $props();

	let focused = $state(false);
	let typed = $state('');
	// True only between a keystroke and the save that follows it.
	let dirty = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	// The field shows the saved value unless there is typing that has not been saved yet.
	const draft = $derived(dirty ? typed : value);

	function flush() {
		clearTimeout(timer);
		timer = undefined;
		if (!dirty) return;
		// The store applies the change at once, so `value` becomes `typed` in the same tick.
		dirty = false;
		if (typed !== value) onsave(typed);
	}
	function oninput(e: Event) {
		typed = (e.currentTarget as HTMLTextAreaElement).value;
		dirty = true;
		clearTimeout(timer);
		timer = setTimeout(flush, 600);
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
		flush();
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
