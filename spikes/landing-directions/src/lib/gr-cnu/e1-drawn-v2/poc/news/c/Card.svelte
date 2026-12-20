<script lang="ts">
	// One card of the catalogue, all of one size: the picture in an upright frame, the title under it and
	// the day where a shelf would put the price. The pointer over the card lifts a sheet of tracing paper
	// into the frame with the post's first line. A notice has no picture; its frame is the dusk ground with
	// its kind written on it.
	import { iso, to } from '../../../site.js';
	import Pic from '../Pic.svelte';
	import { LABEL, type Item } from '../feed.js';

	let { item, href, eager = false }: { item: Item; href: string; eager?: boolean } = $props();
</script>

<a class="card" href={to(href)}>
	<span class="frame">
		{#if item.photo}
			<Pic photo={item.photo} {eager} />
		{:else}
			<span class="plate">
				<span class="word">{item.kind}</span>
				<svg viewBox="0 0 320 10" preserveAspectRatio="none" aria-hidden="true">
					<path d="M1 6.2 C 60 4.6, 120 5.8, 180 4.9 S 280 5.6, 319 4.4" />
				</svg>
			</span>
		{/if}
		<span class="peek">{item.lead}</span>
	</span>
	<span class="name">{item.title}</span>
	<span class="line">
		<time class="num" datetime={iso(item.date)}>{item.date}</time>
		<span class="branch">{LABEL[item.branch]}</span>
	</span>
</a>

<style>
	.card {
		display: flex;
		flex-direction: column;
		color: var(--paper-ink);
		text-decoration: none;
	}
	.frame {
		position: relative;
		display: block;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background: var(--paper-rule);
	}
	.plate {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		padding: clamp(16px, 2vw, 28px);
		background: var(--ground);
		color: var(--ink);
	}
	.word {
		font-size: clamp(26px, calc(12px + 1.6vw), 38px);
		letter-spacing: -0.02em;
		line-height: 1.2;
	}
	.plate svg {
		width: 62%;
		height: 10px;
		margin-top: 12px;
		overflow: visible;
	}
	.plate path {
		fill: none;
		stroke: var(--ink-3);
		stroke-width: 1.2;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
	}
	/* the post's first line, on a sheet that rises into the frame */
	.peek {
		position: absolute;
		inset: auto 0 0;
		padding: 14px clamp(14px, 1.4vw, 20px) 16px;
		background: rgb(246 244 239 / 0.96);
		border-top: 1px solid var(--paper-rule);
		color: var(--paper-ink);
		font-size: var(--fs-small);
		line-height: 1.65;
		text-wrap: pretty;
		transform: translateY(101%);
		transition: transform 280ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.card:is(:hover, :focus-visible) .peek {
		transform: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.peek {
			transition: none;
		}
	}
	@media (hover: none) {
		.peek {
			display: none;
		}
	}
	.name {
		margin-top: 14px;
		min-height: 3em;
		font-size: var(--fs-menu);
		line-height: 1.5;
		text-wrap: balance;
	}
	.card:is(:hover, :focus-visible) .name {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.3em;
	}
	.line {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 2px 12px;
		margin-top: 6px;
	}
	.line time {
		font-size: var(--fs-body);
		font-weight: var(--fw-item);
	}
	.branch {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	@media (max-width: 720px) {
		.name {
			margin-top: 10px;
			font-size: var(--fs-small);
		}
	}
</style>
