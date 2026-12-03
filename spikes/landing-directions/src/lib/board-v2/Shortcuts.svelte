<script lang="ts">
	// The list of keyboard shortcuts, as a modal dialog (Esc or the button closes it).
	import { shortcutList } from './model.js';

	type Props = { onclose: () => void };
	let { onclose }: Props = $props();

	const modal = (d: HTMLDialogElement) => {
		d.showModal();
	};
</script>

<dialog {@attach modal} class="keys" aria-labelledby="keys-h" {onclose}>
	<h2 id="keys-h">단축키</h2>
	<p class="lead">글을 쓰는 칸 안에서는 동작하지 않는다.</p>
	<dl>
		{#each shortcutList as [k, what] (k)}
			<dt><kbd>{k}</kbd></dt>
			<dd>{what}</dd>
		{/each}
	</dl>
	<form method="dialog"><button type="submit">닫기</button></form>
</dialog>

<style>
	.keys {
		box-sizing: border-box;
		width: min(440px, calc(100vw - 32px));
		padding: 18px 20px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	.keys::backdrop {
		background: rgb(0 0 0 / 0.35);
	}
	h2 {
		margin: 0;
		font-size: 16px;
		font-weight: 600;
	}
	.lead {
		margin: 4px 0 12px;
		font-size: 12px;
		color: var(--muted);
	}
	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 6px 14px;
		margin: 0 0 14px;
		font-size: 13px;
	}
	dt {
		white-space: nowrap;
	}
	dd {
		margin: 0;
	}
	kbd {
		padding: 1px 6px;
		font: inherit;
		font-size: 12px;
		background: var(--tint);
		border: 1px solid var(--line);
		border-radius: 3px;
	}
	button {
		min-height: 40px;
		padding: 0 16px;
		font: inherit;
		font-size: 14px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
	}
	button:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
</style>
