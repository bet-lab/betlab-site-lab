<script lang="ts">
	// Three things side by side, each a name and its words (what the company does, its culture).
	import { title, line } from './wrap.js';

	let { items, level = 3 }: { items: readonly { title: string; text: string }[]; level?: 2 | 3 } = $props();
</script>

<ol class="trio">
	{#each items as item (item.title)}
		<li>
			<svelte:element this={`h${level}`} class="title">{title(item.title)}</svelte:element>
			<p>{line(item.text)}</p>
		</li>
	{/each}
</ol>

<style>
	ol {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 28px clamp(24px, 3vw, 48px);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		padding-top: 18px;
		border-top: 1px solid var(--line);
	}
	.title {
		margin: 0;
		font-size: clamp(19px, 1.6vw, 22px);
		font-weight: 500;
		line-height: 1.2;
		letter-spacing: -0.012em;
		text-wrap: balance;
	}
	p {
		margin: 10px 0 0;
		color: var(--text-2);
		font-size: 15.5px;
		line-height: 1.55;
		text-wrap: balance;
	}
	@media (max-width: 859.98px) {
		ol {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
