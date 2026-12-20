<script lang="ts">
	// The head of a page in the 모집 part, on the walk's dusk ground, laid out three more ways than the
	// shared one: low, with the title and its paragraph side by side (`low`); with a drawing to the right of
	// the words (`side`); or with something as wide as the page under them (`under`). Crumb, title broken by
	// hand, the pencil line drawn as the page opens and the paragraph are the shared head's, as are its sizes.
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Lines from '../../walk/Lines.svelte';
	import type { Lines as LineSet } from '../../content.js';
	import { MENU, partOf, pathOf } from '../../site.js';

	let {
		title,
		lead,
		low = false,
		side,
		under
	}: {
		title: LineSet;
		lead?: string;
		low?: boolean;
		side?: Snippet;
		under?: Snippet;
	} = $props();

	const of = $derived(MENU[partOf(pathOf(page.url.pathname))]);
	const part = $derived(of && title.d.join(' ') !== of.label ? of : undefined);
</script>

<div class="head">
	<div class="frame" class:low class:sided={!!side}>
		<div class="words">
			{#if part}<p class="crumb">{part.label}</p>{/if}
			<h1><Lines lines={title} /></h1>
			<svg class="pencil" viewBox="0 0 320 10" preserveAspectRatio="none" aria-hidden="true">
				<path d="M1 6.2 C 60 4.6, 120 5.8, 180 4.9 S 280 5.6, 319 4.4" pathLength="1" />
			</svg>
		</div>
		{#if lead}<p class="lead">{lead}</p>{/if}
		{#if side}<div class="side">{@render side()}</div>{/if}
		{#if under}<div class="under-row">{@render under()}</div>{/if}
	</div>
</div>

<style>
	.head {
		background: var(--ground);
		color: var(--ink);
	}
	.frame {
		box-sizing: border-box;
		max-width: var(--max);
		margin-inline: auto;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		column-gap: clamp(32px, 5vw, 80px);
		padding: calc(var(--head-h) + clamp(56px, 7vw, 104px)) var(--pad) clamp(56px, 6vw, 88px);
	}
	.words {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
	}
	.crumb {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		padding: 6px 0;
		margin-bottom: 14px;
	}
	h1 {
		font-size: var(--fs-hero);
	}
	.pencil {
		display: block;
		width: min(320px, 70%);
		height: 10px;
		margin: 22px 0 26px;
		overflow: visible;
	}
	.pencil path {
		fill: none;
		stroke: var(--glow);
		stroke-width: 1.3;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: draw 900ms cubic-bezier(0.4, 0.1, 0.2, 1) 160ms forwards;
	}
	@keyframes draw {
		to {
			stroke-dashoffset: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pencil path {
			animation: none;
			stroke-dashoffset: 0;
		}
	}
	.lead {
		color: var(--ink-2);
		max-width: 36em;
	}
	.under-row {
		margin-top: clamp(40px, 5vw, 72px);
	}

	/* low: the title and its paragraph on one row, the pencil under the title */
	.frame.low {
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		align-items: end;
		padding-top: calc(var(--head-h) + clamp(40px, 4.6vw, 68px));
		padding-bottom: clamp(36px, 4vw, 56px);
	}
	.low .pencil {
		margin-bottom: 0;
	}
	.low .lead {
		padding-bottom: 2px;
	}
	.low .under-row {
		grid-column: 1 / -1;
	}

	/* sided: the words on the left, a drawing on the right, both standing on the same floor */
	.frame.sided {
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		grid-template-rows: auto auto;
		align-items: end;
	}
	.sided .words {
		grid-column: 1;
		grid-row: 1;
	}
	.sided .lead {
		grid-column: 1;
		grid-row: 2;
		align-self: start;
	}
	.side {
		grid-column: 2;
		grid-row: 1 / span 2;
		align-self: end;
	}
	@media (max-width: 860px) {
		.frame.low,
		.frame.sided {
			grid-template-columns: minmax(0, 1fr);
		}
		.low .pencil {
			margin-bottom: 22px;
		}
		.sided .words,
		.sided .lead,
		.side {
			grid-column: 1;
			grid-row: auto;
		}
		.side {
			margin-top: clamp(36px, 8vw, 56px);
		}
	}
</style>
