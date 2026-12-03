<script lang="ts">
	// One facet as a row of visible chips: cover chips (thumbnail, title, count) or text chips
	// with counts. Counts are what the option would give with the other facets' choices; options
	// at zero are dimmed but stay. Several options can be on at once (OR within the facet).
	import { onMount } from 'svelte';
	import type { Facet } from './facets.js';

	type Props = {
		facet: Facet;
		chosen: string[];
		counts: Map<string, number> | undefined;
		ontoggle: (facet: string, option: string) => void;
		/** Lay the chips in one sideways-scrolling line (the style strip on a phone). */
		strip?: boolean;
	};
	let { facet, chosen, counts, ontoggle, strip = false }: Props = $props();

	// Covers are media kept out of git: only the browser asks for them.
	let mounted = $state(false);
	onMount(() => (mounted = true));
</script>

<div class="facet" class:strip role="group" aria-labelledby="f-{facet.id}">
	<span class="ftitle" id="f-{facet.id}">{facet.title}</span>
	<div class="chips" class:covers={facet.look === 'cover'}>
		{#each facet.options as o (o.id)}
			{@const n = counts?.get(o.id) ?? 0}
			{@const on = chosen.includes(o.id)}
			<button
				type="button"
				class="chip"
				class:cover={facet.look === 'cover'}
				class:zero={n === 0 && !on}
				aria-pressed={on}
				aria-label="{o.title} {n}개{o.what ? ` — ${o.what}` : ''}"
				title={o.what}
				data-facet={facet.id}
				data-option={o.id}
				onclick={() => ontoggle(facet.id, o.id)}
			>
				{#if facet.look === 'cover'}
					<span class="thumb" aria-hidden="true">
						{#if mounted && o.cover}<img src={o.cover} alt="" loading="lazy" />{/if}
					</span>
				{/if}
				<span class="t" aria-hidden="true">{o.title}</span>
				<span class="n" aria-hidden="true">{n}</span>
				{#if o.what && facet.look === 'cover'}<span class="what" aria-hidden="true">{o.what}</span>{/if}
			</button>
		{/each}
	</div>
</div>

<style>
	.facet {
		display: grid;
		grid-template-columns: 44px minmax(0, 1fr);
		align-items: start;
		gap: 8px;
	}
	.ftitle {
		padding-top: 9px;
		font-size: 12px;
		font-weight: 600;
		color: var(--muted);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		min-width: 0;
	}
	.chip {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 36px;
		padding: 0 10px;
		font: inherit;
		font-size: 13px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
		white-space: nowrap;
	}
	.chip.cover {
		min-height: 45px;
		padding: 4px 10px 4px 4px;
	}
	.thumb {
		display: block;
		flex: none;
		width: 56px;
		height: 35px;
		overflow: hidden;
		background: var(--tint);
		border-radius: 3px;
	}
	.thumb img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.n {
		min-width: 18px;
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		text-align: right;
		color: var(--muted);
	}
	.chip[aria-pressed='true'] {
		color: #fff;
		background: var(--ink);
		border-color: var(--ink);
	}
	.chip[aria-pressed='true'] .n {
		color: rgb(255 255 255 / 0.75);
	}
	.chip.zero {
		opacity: 0.4;
	}
	/* The one-line description, shown on hover and keyboard focus. */
	.what {
		position: absolute;
		left: 0;
		top: calc(100% + 4px);
		z-index: 20;
		width: max-content;
		max-width: 280px;
		padding: 6px 8px;
		font-size: 12px;
		line-height: 1.4;
		white-space: normal;
		text-align: left;
		color: #fff;
		background: var(--ink);
		border-radius: 4px;
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.1s;
	}
	.chip:focus-visible .what {
		opacity: 1;
	}
	@media (hover: hover) {
		.chip:hover .what {
			opacity: 1;
			transition-delay: 0.35s;
		}
		.chip:not([aria-pressed='true']):hover {
			border-color: var(--line-strong);
		}
	}
	.chip:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	@media (pointer: coarse) {
		.chip {
			min-height: 40px;
		}
		.chip.cover {
			min-height: 45px;
		}
	}
	.strip {
		grid-template-columns: minmax(0, 1fr);
	}
	.strip .ftitle {
		display: none;
	}
	.strip .chips {
		flex-wrap: nowrap;
		overflow-x: auto;
		scrollbar-width: none;
		padding-bottom: 2px;
	}
	.strip .what {
		display: none;
	}
</style>
