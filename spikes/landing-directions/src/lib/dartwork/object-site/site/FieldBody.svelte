<script lang="ts">
	// What a field takes on and what a client receives from it, as two short lists side by side.
	import type { Field } from '../content.js';
	import { FIELD_DETAIL } from './copy.js';

	let { field, level = 2 }: { field: Field; level?: 2 | 3 } = $props();

	const detail = $derived(FIELD_DETAIL[field.plate]);
	const lists = $derived([
		{ name: 'What we take on', items: detail.takes },
		{ name: 'What you receive', items: detail.gives }
	]);
</script>

<div class="body">
	{#each lists as list (list.name)}
		<div class="list">
			<svelte:element this={`h${level}`} class="list-name">{list.name}</svelte:element>
			<ul>
				{#each list.items as item (item)}
					<li>{item}</li>
				{/each}
			</ul>
		</div>
	{/each}
</div>

<style>
	.body {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 32px clamp(32px, 5vw, 80px);
	}
	.list-name {
		margin: 0 0 6px;
		color: var(--text);
		font-size: clamp(17px, 1.4vw, 19px);
		font-weight: 500;
		line-height: 1.3;
		letter-spacing: -0.008em;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		padding: 14px 0;
		border-bottom: 1px solid var(--line);
		color: var(--text-2);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: balance;
	}
	li:last-child {
		border-bottom: 0;
	}
	@media (max-width: 719.98px) {
		.body {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
