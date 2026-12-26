<script lang="ts" generics="Row extends Span & { title: string }">
	// Days in a column, and what each is beside it: the calendar's and the activities' alike.
	import type { Snippet } from 'svelte';
	import type { Span } from './calendar.js';
	import When from './When.svelte';

	let { rows, row }: { rows: Row[]; row: Snippet<[Row]> } = $props();
</script>

<ul>
	{#each rows as r, i (i)}
		<li>
			<When of={r} />
			<div>{@render row(r)}</div>
		</li>
	{/each}
</ul>

<style>
	ul { padding: 0; list-style: none; }
	li {
		display: grid;
		grid-template-columns: var(--when, 11.5em) minmax(0, 1fr);
		column-gap: 16px;
		align-items: baseline;
		padding: 13px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	@media (max-width: 1100px) {
		li { grid-template-columns: minmax(0, 1fr); row-gap: 2px; }
	}
</style>
