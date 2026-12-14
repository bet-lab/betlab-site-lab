<script lang="ts">
	// The page of one thing on a list (a paper, a tool, a book, a post, a piece of news): the way back
	// to its list, its date and where it belongs, its title and line, and the links out. Under the
	// head (and a picture, if it has one), the facts about it stand on the left (`aside`) and the text
	// on the right.
	import type { Snippet } from 'svelte';
	import type { Link } from '../io.js';
	import { line, title as wrapTitle } from './wrap.js';

	let {
		crumb,
		meta = [],
		title,
		lede,
		links = [],
		aside,
		figure,
		children
	}: {
		crumb: { label: string; href: string };
		meta?: string[];
		title: string;
		lede?: string;
		links?: Link[];
		aside?: Snippet;
		/** A picture between the head and the text, the full width of the page. */
		figure?: Snippet;
		children: Snippet;
	} = $props();
</script>

<article>
	<header class="head" class:open={!!figure}>
		<p class="crumb"><a href={crumb.href}>{crumb.label}</a></p>
		{#if meta.length}
			<p class="meta">
				{#each meta as m, i (i)}<span>{m}</span>{/each}
			</p>
		{/if}
		<h1>{wrapTitle(title)}</h1>
		{#if lede}<p class="lede">{line(lede)}</p>{/if}
		{#if links.length}
			<p class="links">
				{#each links as link (link.href)}<a href={link.href} rel="noopener">{link.label}</a>{/each}
			</p>
		{/if}
	</header>

	{@render figure?.()}

	<div class="body" class:alone={!aside}>
		{#if aside}<aside>{@render aside()}</aside>{/if}
		<div class="prose">{@render children()}</div>
	</div>
</article>

<style>
	.head {
		padding: calc(var(--header) + clamp(48px, 9vh, 112px)) var(--gutter) clamp(40px, 5vw, 64px);
		border-bottom: 1px solid var(--line);
	}
	/* With a picture under it, the head runs into the picture without a line between. */
	.head.open {
		border-bottom: 0;
	}
	p {
		margin: 0;
	}
	.crumb {
		margin-bottom: 18px;
		font-size: 15px;
		font-weight: 500;
	}
	.crumb a,
	.links a {
		color: var(--text-2);
		text-decoration: underline;
		text-decoration-color: rgb(255 244 230 / 0.32);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
		transition:
			color 0.2s ease,
			text-decoration-color 0.2s ease;
	}
	.crumb a:hover,
	.links a:hover {
		color: var(--text);
		text-decoration-color: #fff;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 18px;
		margin-bottom: 16px;
		color: var(--text-3);
		font-size: 14.5px;
		font-variant-numeric: tabular-nums;
	}
	h1 {
		max-width: 24em;
		margin: 0;
		font-size: clamp(30px, 3.4vw, 50px);
		font-weight: 500;
		line-height: 1.1;
		letter-spacing: -0.024em;
		text-wrap: balance;
	}
	.lede {
		max-width: 38em;
		margin-top: clamp(16px, 2vw, 24px);
		color: var(--text-2);
		font-size: clamp(17px, 1.4vw, 20px);
		line-height: 1.5;
		text-wrap: pretty;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 26px;
		margin-top: clamp(22px, 2.6vw, 32px);
		font-size: 16px;
		font-weight: 500;
	}
	.links a {
		color: var(--text);
		text-decoration-color: rgb(255 244 230 / 0.42);
	}
	.body {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		gap: 32px clamp(32px, 5vw, 80px);
		padding: clamp(48px, 6vw, 88px) var(--gutter) clamp(64px, 8vw, 120px);
	}
	.body.alone {
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
	}
	.body.alone .prose {
		grid-column: 2;
	}
	aside {
		color: var(--text-2);
		font-size: 15px;
		line-height: 1.5;
	}
	aside :global(h2) {
		margin: 0 0 6px;
		color: var(--text-3);
		font-size: 14px;
		font-weight: 500;
	}
	aside :global(p) {
		margin: 0 0 22px;
		max-width: 24em;
		text-wrap: pretty;
	}
	.prose {
		max-width: 40em;
	}
	.prose :global(h2) {
		margin: 48px 0 14px;
		font-size: clamp(22px, 2vw, 28px);
		font-weight: 500;
		line-height: 1.2;
		letter-spacing: -0.016em;
		text-wrap: balance;
	}
	.prose :global(h2:first-child) {
		margin-top: 0;
	}
	.prose :global(h3) {
		margin: 32px 0 10px;
		font-size: 19px;
		font-weight: 500;
		line-height: 1.3;
		text-wrap: balance;
	}
	.prose :global(p),
	.prose :global(li) {
		color: var(--text-2);
		font-size: 17px;
		line-height: 1.6;
		text-wrap: pretty;
	}
	.prose :global(p) {
		margin: 0 0 16px;
	}
	/* A paragraph of a few rows and an item of a list even out their rows, so the last is never a
	   stub; a long paragraph only mends its end (above). */
	.prose :global(p.short),
	.prose :global(li) {
		text-wrap: balance;
	}
	.prose :global(ul),
	.prose :global(ol) {
		margin: 0 0 18px;
		padding-left: 1.2em;
	}
	.prose :global(li) {
		margin: 0 0 8px;
	}
	.prose :global(li::marker) {
		color: var(--text-3);
	}
	.prose :global(code) {
		font-family: 'JetBrains Mono', ui-monospace, Menlo, monospace;
		font-size: 0.88em;
	}
	.prose :global(pre) {
		margin: 0 0 20px;
		padding: 16px 18px;
		overflow-x: auto;
		border: 1px solid var(--line);
		border-radius: 4px;
		color: var(--text);
		font-size: 15px;
		line-height: 1.6;
	}
	aside :global(a),
	.prose :global(a) {
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: rgb(255 244 230 / 0.42);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
	}
	aside :global(a:hover),
	.prose :global(a:hover) {
		text-decoration-color: #fff;
	}
	a:focus-visible,
	.prose :global(a:focus-visible) {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
	@media (max-width: 859.98px) {
		.head {
			padding-top: calc(var(--header) + 40px);
		}
		.body,
		.body.alone {
			grid-template-columns: minmax(0, 1fr);
		}
		.body.alone .prose {
			grid-column: 1;
		}
		aside {
			order: 2;
			padding-top: 24px;
			border-top: 1px solid var(--line);
		}
	}
</style>
