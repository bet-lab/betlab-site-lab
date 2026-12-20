<script lang="ts">
	// A short head on the dusk ground: the way back up (the part, then the branch), and on a list the
	// title with its one line beside it. The pencil line under the title is the page head's own.
	import type { Snippet } from 'svelte';
	import { to } from '../../site.js';

	let {
		title,
		lead,
		trail = [],
		narrow = false,
		children
	}: {
		title?: string;
		lead?: string;
		trail?: { label: string; path: string }[];
		/** as wide as a narrow column of the paper below it */
		narrow?: boolean;
		children?: Snippet;
	} = $props();
</script>

<div class="band">
	<div class="frame" class:narrow class:bare={!title}>
		{#if trail.length}
			<nav class="trail" aria-label="위치">
				{#each trail as t, i (t.path)}
					{#if i > 0}<span class="sep" aria-hidden="true">/</span>{/if}
					<a href={to(t.path)}>{t.label}</a>
				{/each}
			</nav>
		{/if}
		{#if title}
			<div class="row">
				<div class="name">
					<h1>{title}</h1>
					<svg class="pencil" viewBox="0 0 320 10" preserveAspectRatio="none" aria-hidden="true">
						<path d="M1 6.2 C 60 4.6, 120 5.8, 180 4.9 S 280 5.6, 319 4.4" pathLength="1" />
					</svg>
				</div>
				{#if lead}<p class="lead">{lead}</p>{/if}
			</div>
		{/if}
		{@render children?.()}
	</div>
</div>

<style>
	.band {
		background: var(--ground);
		color: var(--ink);
	}
	.frame {
		box-sizing: border-box;
		max-width: var(--max);
		margin-inline: auto;
		padding: calc(var(--head-h) + clamp(32px, 4vw, 56px)) var(--pad) clamp(28px, 3.4vw, 48px);
	}
	.frame.narrow {
		max-width: calc(var(--col, 1040px) + 2 * var(--pad));
	}
	.frame.bare {
		padding-top: calc(var(--head-h) + clamp(14px, 1.8vw, 24px));
		padding-bottom: clamp(14px, 1.8vw, 24px);
	}
	.trail {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 10px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
	}
	.trail a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--ink-2);
		text-decoration: none;
		transition: color 160ms ease;
	}
	.trail a:hover {
		color: var(--glow);
	}
	.trail + .row {
		margin-top: 8px;
	}
	.row {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: end;
		gap: 12px clamp(32px, 5vw, 80px);
	}
	h1 {
		font-size: var(--fs-hero);
		white-space: nowrap;
	}
	.pencil {
		display: block;
		width: 100%;
		min-width: 96px;
		height: 10px;
		margin-top: 10px;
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
		max-width: 30em;
		padding-bottom: 12px;
	}
	@media (max-width: 720px) {
		.row {
			grid-template-columns: minmax(0, 1fr);
		}
		.name {
			justify-self: start;
		}
		.lead {
			padding-bottom: 0;
		}
	}
</style>
