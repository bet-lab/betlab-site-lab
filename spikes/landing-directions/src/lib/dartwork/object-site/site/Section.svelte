<script lang="ts">
	// A part of an inner page: its title (and a line under it) on the left, what it holds on the
	// right, or under the title when `stacked`.
	import type { Snippet } from 'svelte';

	let {
		title,
		lede,
		id,
		stacked = false,
		children
	}: { title: string; lede?: string; id?: string; stacked?: boolean; children: Snippet } = $props();
</script>

<section class="section" class:stacked {id} aria-labelledby={id ? `${id}-title` : undefined}>
	<div class="side">
		<h2 id={id ? `${id}-title` : undefined}>{title}</h2>
		{#if lede}<p>{lede}</p>{/if}
	</div>
	<div class="main">{@render children()}</div>
</section>

<style>
	.section {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		gap: 28px clamp(32px, 5vw, 80px);
		padding: clamp(64px, 8vw, 120px) var(--gutter) 0;
		scroll-margin-top: var(--header);
	}
	.stacked {
		grid-template-columns: minmax(0, 1fr);
	}
	h2 {
		max-width: 13em;
		margin: 0;
		font-size: clamp(26px, 2.8vw, 40px);
		font-weight: 500;
		line-height: 1.14;
		letter-spacing: -0.022em;
		text-wrap: balance;
	}
	p {
		max-width: 26em;
		margin: 14px 0 0;
		color: var(--text-2);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: balance;
	}
	.stacked p {
		max-width: 34em;
	}
	@media (max-width: 859.98px) {
		.section {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
