<script lang="ts">
	// A note that reads as one line and grows while it is being written. It saves 0.6 s after
	// typing stops (and on leaving the field). It keeps a draft of its own from the first keystroke
	// until a save of that text has succeeded, so
	//   - a refresh from the server never overwrites what is being typed,
	//   - a save that fails leaves the text in the field (and is tried again), and
	//   - a field that was merely focused never writes its stale text over a newer saved note.
	import { onDestroy } from 'svelte';

	type Props = {
		value: string;
		label: string;
		placeholder?: string;
		maxlength?: number;
		/** Resolves to false when the save failed; anything else counts as saved. */
		onsave: (text: string) => Promise<boolean> | boolean | void;
	};
	let { value, label, placeholder = '메모', maxlength = 4000, onsave }: Props = $props();

	const RETRY_MS = 5000;

	let focused = $state(false);
	let typed = $state('');
	// Typed since the last save was sent (or since the last save failed).
	let dirty = $state(false);
	// A save of the current text is in flight or has failed: keep showing the draft.
	let unconfirmed = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	// The field shows the saved value unless it holds text that is not safely saved yet.
	const draft = $derived(dirty || unconfirmed ? typed : value);

	async function flush() {
		clearTimeout(timer);
		timer = undefined;
		if (!dirty) return;
		const text = typed;
		dirty = false;
		if (text === value && !unconfirmed) return;
		unconfirmed = true;
		let ok = false;
		try {
			ok = (await onsave(text)) !== false;
		} catch {
			ok = false;
		}
		// Typed again while this save was in flight: the newer text has its own save coming.
		if (typed !== text || dirty) return;
		if (ok) {
			unconfirmed = false;
		} else {
			// Keep the draft on screen and try again; leaving the field or typing also retries.
			dirty = true;
			timer = setTimeout(flush, RETRY_MS);
		}
	}
	function oninput(e: Event) {
		typed = (e.currentTarget as HTMLTextAreaElement).value;
		dirty = true;
		clearTimeout(timer);
		timer = setTimeout(flush, 600);
	}
	// A card can leave the page (a filter change) with typing not sent yet: send it on the way out.
	onDestroy(() => {
		clearTimeout(timer);
		if (dirty && typed !== value) void onsave(typed);
	});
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
		void flush();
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
