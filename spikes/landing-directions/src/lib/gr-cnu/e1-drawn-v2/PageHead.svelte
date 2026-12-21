<script lang="ts">
	// The head of every page under the landing, on the walk's dusk ground: the part of the menu it
	// belongs to, small, then the title broken by hand and one paragraph. A pencil line is drawn under the title
	// as the page opens — the same hand that drew over the neighbourhood on the landing. A page may lay
	// one picture of the walk beside it, under a sheet of tracing paper.
	import type { Snippet } from 'svelte';
	import Lines from './walk/Lines.svelte';
	import type { Lines as LineSet } from './content.js';
	import { page } from '$app/state';
	import { MENU, partOf, pathOf, to } from './site.js';

	let {
		title,
		lead,
		crumb,
		picture,
		children
	}: {
		title: LineSet;
		lead?: string;
		/** the page this one is under, linked (a notice under the notices); else the part of the menu */
		crumb?: { label: string; path: string };
		picture?: { src: string; alt: string; pos?: string };
		children?: Snippet;
	} = $props();

	let lost = $state(false);
	const of = $derived(MENU[partOf(pathOf(page.url.pathname))]);
	/** the part's name over the title, unless the title is that name */
	const part = $derived(of && title.d.join(' ') !== of.label ? of : undefined);
</script>

<div class="head">
	<div class="frame" class:pictured={picture && !lost}>
		<div class="words">
			{#if crumb}<a class="crumb" href={to(crumb.path)}>{crumb.label}</a>{:else if part}<p class="crumb">{part.label}</p>{/if}
			<h1><Lines lines={title} /></h1>
			<svg class="pencil" viewBox="0 0 320 10" preserveAspectRatio="none" aria-hidden="true">
				<path d="M1 6.2 C 60 4.6, 120 5.8, 180 4.9 S 280 5.6, 319 4.4" pathLength="1" />
			</svg>
			{#if lead}<p class="lead">{lead}</p>{/if}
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
	/* as wide as the header's measure on a very wide screen */
	.frame {
		box-sizing: border-box;
		max-width: var(--max);
		margin-inline: auto;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: clamp(32px, 5vw, 80px);
		align-items: end;
		padding: calc(var(--head-h) + clamp(56px, 7vw, 104px)) var(--pad) clamp(56px, 6vw, 88px);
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
		max-width: 44em;
	}
	.pictured .words {
		padding-bottom: clamp(56px, 6vw, 88px);
		justify-content: flex-end;
	}
	.crumb {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
		text-decoration: none;
		padding: 6px 0;
		margin-bottom: 14px;
	}
	p.crumb {
		color: var(--ink-3);
	}
	a.crumb:hover {
		color: var(--glow);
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
		/* start, not stretch: a stretched grid item drops its aspect ratio in WebKit, and with only an
		   absolutely placed picture inside, the cell would close to nothing */
		.pic {
			align-self: start;
			min-height: 0;
			aspect-ratio: 4 / 3;
			margin: 0 calc(-1 * var(--pad));
		}
	}
</style>
