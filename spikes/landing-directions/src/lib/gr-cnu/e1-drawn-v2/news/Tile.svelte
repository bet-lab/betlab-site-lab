<script lang="ts">
	// One square of the feed. A picture fills it, and the pointer over it (or the keyboard on it) brings up
	// what it is: its branch, its day, its title. A post without a picture is written on the tracing paper.
	import { LABEL, ends, type Item } from './feed.js';
	import { iso, to } from '../site.js';
	import Pic from './Pic.svelte';

	let { item, href, eager = false }: { item: Item; href: string; eager?: boolean } = $props();
	const title = $derived(ends(item.title));
	/** the picture fills an upright square: a wide one stands wider than the square it fills */
	const over = $derived(Math.max(1, (item.photo?.ratio ?? 1) / 0.8));
	/** a third of the page on a narrow screen; beside the side column, a third of what the column leaves */
	const sizes = $derived(
		`(max-width: 860px) ${Math.ceil(33.4 * over)}vw, (max-width: 1440px) calc((28.8vw - 66px) * ${over}), ${Math.ceil(346 * over)}px`
	);
</script>

<a class="tile" class:text={!item.photo} href={to(href)}>
	{#if item.photo}
		<span class="pic"><Pic photo={item.photo} {eager} {sizes} /></span>
		<div class="over">
			<span class="meta"><span class="branch">{LABEL[item.branch]}</span><time class="num" datetime={iso(item.date)}>{item.date}</time></span>
			<h3 class="t">{item.title}</h3>
		</div>
	{:else}
		<div class="top">
			<span class="kind">{item.kind ?? LABEL[item.branch]}</span>
			<time class="num" datetime={iso(item.date)}>{item.date}</time>
		</div>
		<h3 class="t">{title[0]}<span class="nw">{title[1]}</span></h3>
		<p class="ld">{item.lead}</p>
	{/if}
</a>

<style>
	.tile {
		position: relative;
		box-sizing: border-box;
		display: block;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background: var(--paper-rule);
		color: var(--paper-ink);
		text-decoration: none;
	}
	.pic {
		position: absolute;
		inset: 0;
	}
	@media (prefers-reduced-motion: no-preference) {
		.pic {
			transition: transform 600ms cubic-bezier(0.2, 0.7, 0.2, 1);
		}
		.tile:hover .pic {
			transform: scale(1.03);
		}
	}
	/* what the picture is, on a flat shade of the dusk */
	.over {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		gap: 8px;
		padding: clamp(14px, 1.8vw, 24px);
		background: rgb(11 20 32 / 0.66);
		color: var(--ink);
		opacity: 0;
		transition: opacity 200ms ease;
	}
	.tile:is(:hover, :focus-visible) .over {
		opacity: 1;
	}
	.meta {
		display: flex;
		gap: 14px;
		font-size: var(--fs-small);
	}
	.branch {
		color: var(--glow);
		font-weight: var(--fw-ui);
	}
	.meta time {
		color: var(--ink-2);
	}
	.over .t {
		font-size: clamp(16px, 1.3vw, 19px);
		font-weight: var(--fw-item);
		letter-spacing: 0;
		line-height: 1.45;
		text-wrap: balance;
	}
	/* without a picture: the tracing paper, its kind and day at the top, its title written large, its first line at the foot */
	.text {
		display: grid;
		grid-template-rows: auto auto minmax(0, 1fr);
		gap: clamp(14px, 1.6vw, 22px);
		padding: clamp(14px, 1.9vw, 26px);
		background: #f6f4ef;
		box-shadow: inset 0 0 0 1px var(--paper-rule);
	}
	.top {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		font-size: var(--fs-small);
	}
	.kind {
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.top time {
		color: var(--paper-ink-3);
	}
	.text .t {
		font-size: clamp(17px, 1.75vw, 25px);
		font-weight: var(--fw-ui);
		letter-spacing: -0.022em;
		line-height: 1.38;
		text-wrap: balance;
	}
	.ld {
		align-self: end;
		font-size: var(--fs-small);
		line-height: 1.65;
		color: var(--paper-ink-2);
		text-wrap: pretty;
	}
	.text:is(:hover, :focus-visible) .t {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.28em;
	}
	.nw {
		white-space: nowrap;
	}
	/* a square this small does not always hold two words on a line */
	@media (max-width: 900px) {
		.nw {
			white-space: normal;
		}
		.ld {
			display: none;
		}
	}
	@media (max-width: 600px) {
		.text {
			gap: 6px;
			padding: 10px 8px;
		}
		.text .t {
			font-size: var(--fs-small);
			letter-spacing: -0.01em;
			line-height: 1.4;
		}
		.top {
			font-size: var(--fs-tiny);
		}
		.top time {
			display: none;
		}
	}
</style>
