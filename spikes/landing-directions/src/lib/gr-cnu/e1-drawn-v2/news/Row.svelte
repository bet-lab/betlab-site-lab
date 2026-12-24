<script lang="ts">
	// One post in the blog's list: the day and its branch in the margin, the title and the first line,
	// and its picture small at the end of the row. A notice stands as words.
	import { iso, to } from '../site.js';
	import Phrases from '../Phrases.svelte';
	import Pic from './Pic.svelte';
	import { LABEL, ends, type Item } from './feed.js';

	let { item, href }: { item: Item; href: string } = $props();
	const lead = $derived(ends(item.lead));
	/** as wide as its box, or wider where the box is taller than the picture (the phone's square) */
	const sizes = $derived(`(max-width: 640px) ${Math.ceil(92 * Math.max(1, item.photo?.ratio ?? 1))}px, 248px`);
</script>

<a class="row" class:bare={!item.photo} href={to(href)}>
	<span class="when">
		<time class="num" datetime={iso(item.date)}>{item.date}</time>
		<span class="branch">{item.kind ? `${item.kind} 공지` : LABEL[item.branch]}</span>
	</span>
	<span class="words">
		<span class="t">{#if item.phrases}<Phrases of={item.phrases} />{:else}{item.title}{/if}</span>
		<span class="ld">{lead[0]}<span class="nw">{lead[1]}</span></span>
	</span>
	{#if item.photo}
		<span class="thumb"><Pic photo={item.photo} {sizes} /></span>
	{/if}
</a>

<style>
	.row {
		display: grid;
		grid-template-columns: 8.5rem minmax(0, 1fr) clamp(160px, 17vw, 248px);
		grid-template-areas: 'when words thumb';
		gap: 0 clamp(24px, 3vw, 44px);
		align-items: start;
		padding: clamp(24px, 2.4vw, 34px) 0;
		border-bottom: 1px solid var(--paper-rule);
		color: var(--paper-ink);
		text-decoration: none;
	}
	.bare {
		grid-template-columns: 8.5rem minmax(0, 1fr);
		grid-template-areas: 'when words';
	}
	.when {
		grid-area: when;
		display: grid;
		gap: 2px;
		padding-top: 4px;
		font-size: var(--fs-small);
	}
	.when time {
		color: var(--paper-ink-3);
	}
	.branch {
		color: var(--paper-ink-2);
	}
	.words {
		grid-area: words;
		display: grid;
		gap: 8px;
		max-width: 38em;
	}
	.t {
		font-size: clamp(19px, 1.65vw, 24px);
		font-weight: var(--fw-item);
		letter-spacing: -0.018em;
		line-height: 1.42;
		text-wrap: balance;
	}
	.ld {
		color: var(--paper-ink-2);
		line-height: 1.75;
		text-wrap: balance;
	}
	.nw {
		white-space: nowrap;
	}
	.thumb {
		grid-area: thumb;
		display: block;
		aspect-ratio: 3 / 2;
		overflow: hidden;
		background: var(--paper-rule);
	}
	.row:is(:hover, :focus-visible) .t {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.3em;
	}
	@media (max-width: 640px) {
		.row {
			grid-template-columns: minmax(0, 1fr) 92px;
			grid-template-areas: 'words thumb' 'when thumb';
			gap: 12px 16px;
			padding: 22px 0;
		}
		.bare {
			grid-template-columns: minmax(0, 1fr);
			grid-template-areas: 'words' 'when';
		}
		.when {
			display: flex;
			gap: 12px;
			padding-top: 0;
		}
		.t {
			font-size: 18px;
		}
		.ld {
			font-size: var(--fs-small);
		}
		.thumb {
			aspect-ratio: 1;
		}
	}
</style>
