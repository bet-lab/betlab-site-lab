<script lang="ts">
	// A few paragraphs in a part of an inner page; the first reads a step louder than the rest.
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="prose">{@render children()}</div>

<style>
	.prose {
		max-width: 38em;
	}
	.prose :global(p) {
		margin: 0 0 18px;
		color: var(--text-2);
		font-size: clamp(17px, 1.35vw, 19px);
		line-height: 1.55;
		text-wrap: pretty;
	}
	/* A paragraph of a few rows evens them out, so the last is never a stub. */
	.prose :global(p.short) {
		text-wrap: balance;
	}
	.prose :global(p:first-child) {
		color: var(--text);
	}
	.prose :global(.lead) {
		color: var(--text);
		font-size: clamp(22px, 2vw, 28px);
		font-weight: 500;
		line-height: 1.3;
		letter-spacing: -0.014em;
		text-wrap: balance;
	}
	.prose :global(a) {
		color: var(--text);
		font-weight: 500;
		text-decoration: underline;
		text-decoration-color: rgb(255 244 230 / 0.42);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition: text-decoration-color 0.2s ease;
	}
	.prose :global(a:hover) {
		text-decoration-color: #fff;
	}
	.prose :global(a:focus-visible) {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
</style>
