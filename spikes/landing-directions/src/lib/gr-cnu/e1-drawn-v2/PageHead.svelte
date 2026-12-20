<script lang="ts">
	/** A full-width masthead sharing the content measure, with an optional image and metadata. */
	import type { Snippet } from 'svelte';
	import Lines from './walk/Lines.svelte';
	import type { Lines as LineSet } from './content.js';
	import { to } from './site.js';

	let {
		title,
		lead,
		crumb,
		picture,
		children
	}: {
		title: LineSet;
		lead?: string;
		/** the part of the site this page is under, linked */
		crumb?: { label: string; path: string };
		picture?: { src: string; alt: string; pos?: string };
		children?: Snippet;
	} = $props();

	let lost = $state(false);
</script>

<div class="head">
	<div class="frame" class:pictured={picture && !lost}>
		<div class="words">
			{#if crumb}<a class="crumb" href={to(crumb.path)}>{crumb.label}</a>{/if}
			<h1><Lines lines={title} /></h1>
			<svg class="pencil" viewBox="0 0 240 10" preserveAspectRatio="none" aria-hidden="true">
				<path d="M1 6 Q44 4.7 96 5.3 T190 4.8 L239 4 M5 8 L8 1 M210 8 L213 1" pathLength="1" />
			</svg>
			{#if lead}<p class="lead summary">{lead}</p>{/if}
			{@render children?.()}
		</div>
		{#if picture && !lost}
			<figure class="pic">
				<img src={picture.src} alt={picture.alt} style:object-position={picture.pos ?? '50% 50%'} decoding="async" onerror={() => (lost = true)} />
			</figure>
		{/if}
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
		gap: clamp(24px, 4vw, 56px);
		align-items: end;
		padding: calc(var(--head-h) + clamp(26px, 3.8vw, 56px)) var(--pad) clamp(28px, 3.5vw, 50px);
	}
	.frame.pictured {
		grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
		padding-bottom: 0;
		align-items: stretch;
	}
	.words {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		max-width: 60em;
	}
	.pictured .words {
		padding-bottom: clamp(36px, 4vw, 64px);
		justify-content: flex-end;
	}
	.crumb {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
		text-decoration: none;
		padding: 6px 0;
		margin-bottom: 8px;
	}
	.crumb:hover {
		color: var(--glow);
	}
	h1 {
		font-size: clamp(28px, 4.3vw, 54px);
		font-weight: 510;
		letter-spacing: -0.037em;
		line-height: 1.25;
	}
	.pencil {
		display: block;
		width: clamp(108px, 17vw, 240px);
		height: 10px;
		margin: clamp(10px, 1.2vw, 18px) 0;
		overflow: visible;
	}
	.pencil path {
		fill: none;
		stroke: var(--glow);
		stroke-width: 1;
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
		max-width: 39em;
		font-size: clamp(15px, 1.28vw, 18px);
		line-height: 1.65;
	}
	.pic {
		margin: 0;
		position: relative;
		min-height: 320px;
		overflow: hidden;
		background: var(--ground-2);
	}
	.pic img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		filter: saturate(0.85) brightness(0.92);
	}
	/* the sheet of tracing paper the picture lies under, its lower edge lifting off */
	.pic::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, rgb(239 236 229 / 0) 55%, rgb(239 236 229 / 0.1) 100%);
		pointer-events: none;
	}
	@media (max-width: 860px) {
		.frame.pictured {
			grid-template-columns: minmax(0, 1fr);
		}
		.pictured .words {
			padding-bottom: 0;
		}
		.pic {
			min-height: 0;
			aspect-ratio: 4 / 3;
			margin: 0 calc(-1 * var(--pad));
		}
	}
</style>
