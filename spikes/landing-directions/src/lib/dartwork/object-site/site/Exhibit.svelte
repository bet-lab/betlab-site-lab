<script lang="ts" module>
	import type { GlassSet } from '../media.js';
	import { title, line } from './wrap.js';
	export type ExhibitItem = { slug: string; href: string; meta: string[]; title: string; line: string };
</script>

<script lang="ts">
	// Works, products, books or posts as a gallery: each stands on its own plate of glass, up to
	// three to a row on a wide screen and two on a narrower one, so the beam runs on through the row.
	// The whole card is the way to its page.
	import GlassPicture from './GlassPicture.svelte';

	let { set, items, columns = 3 }: { set: GlassSet; items: ExhibitItem[]; columns?: 2 | 3 } = $props();

	const sizes = $derived(
		columns === 3 ? '(min-width: 1200px) 30vw, (min-width: 700px) 46vw, 100vw' : '(min-width: 700px) 46vw, 100vw'
	);
</script>

<ul class="exhibit" class:three={columns === 3}>
	{#each items as item (item.slug)}
		<li>
			<a href={item.href}>
				<span class="pic"><GlassPicture {set} slug={item.slug} {sizes} /></span>
				<span class="meta">{#each item.meta as m (m)}<span>{m}</span>{/each}</span>
				<span class="title">{title(item.title)}</span>
				<span class="line">{line(item.line)}</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.exhibit {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(48px, 5vw, 72px) clamp(20px, 2.2vw, 32px);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	@media (min-width: 1200px) {
		.three {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	a {
		display: grid;
		color: inherit;
		text-decoration: none;
	}
	.pic {
		display: block;
		aspect-ratio: 3 / 2;
		overflow: hidden;
		border-radius: 4px;
	}
	.pic :global(img) {
		transition: filter 0.35s ease;
	}
	a:hover .pic :global(img) {
		filter: brightness(1.12);
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
		margin-top: 22px;
		color: var(--text-3);
		font-size: 14.5px;
		font-variant-numeric: tabular-nums;
	}
	.title {
		margin-top: 10px;
		max-width: 26em;
		color: var(--text);
		font-size: clamp(19px, 1.45vw, 21px);
		font-weight: 500;
		line-height: 1.25;
		letter-spacing: -0.01em;
		text-wrap: balance;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		transition: text-decoration-color 0.2s ease;
	}
	/* Two to a row leaves room for a larger name. */
	.exhibit:not(.three) .title {
		font-size: clamp(21px, 1.9vw, 27px);
		letter-spacing: -0.015em;
	}
	a:hover .title {
		text-decoration-color: rgb(255 244 230 / 0.6);
	}
	.line {
		margin-top: 10px;
		max-width: 34em;
		color: var(--text-2);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 6px;
		border-radius: 4px;
	}
	@media (max-width: 699.98px) {
		.exhibit {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
