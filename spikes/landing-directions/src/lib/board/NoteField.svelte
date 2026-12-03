<script lang="ts">
	// A note that reads as one line and grows while it is being written. It saves 0.6 s after
	// typing stops (and on leaving the field). While focused it keeps its own draft, so a refresh
	// from the server never overwrites what is being typed.
	type Props = {
		value: string;
		label: string;
		placeholder?: string;
		maxlength?: number;
		onsave: (text: string) => void;
	};
	let { value, label, placeholder = '메모', maxlength = 4000, onsave }: Props = $props();

	let focused = $state(false);
	let typed = $state<string | null>(null);
	let timer: ReturnType<typeof setTimeout> | undefined;
	// The field shows the saved value unless the owner is typing.
	const draft = $derived(focused && typed !== null ? typed : value);

	function flush() {
		clearTimeout(timer);
		timer = undefined;
		if (typed !== null && typed !== value) onsave(typed);
	}
	function oninput(e: Event) {
		typed = (e.currentTarget as HTMLTextAreaElement).value;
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
	onfocus={() => {
		typed = value;
		focused = true;
	}}
	onblur={() => {
		flush();
		focused = false;
		typed = null;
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
