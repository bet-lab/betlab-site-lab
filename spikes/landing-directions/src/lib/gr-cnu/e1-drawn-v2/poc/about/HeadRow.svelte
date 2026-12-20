<script lang="ts">
	// A low page head on the dusk ground: the part and the title on the left, the one paragraph on the
	// right, both standing on one line at the foot. It leaves the first screen to what the page draws below.
	import { page } from '$app/state';
	import Lines from '../../walk/Lines.svelte';
	import type { Lines as LineSet } from '../../content.js';
	import { MENU, partOf, pathOf } from '../../site.js';
	import { sentences } from './copy.js';
	import Pencil from './Pencil.svelte';
	import './poc.css';

	let { title, lead }: { title: LineSet; lead?: string } = $props();

	const of = $derived(MENU[partOf(pathOf(page.url.pathname))]);
</script>

<div class="head">
	<div class="frame">
		<div class="name">
			{#if of}<p class="crumb">{of.label}</p>{/if}
			<h1><Lines lines={title} /></h1>
			<Pencil />
		</div>
		{#if lead}<p class="lead">{#each sentences(lead) as s, i (i)}<span class="s">{s}</span>{' '}{/each}</p>{/if}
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
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: clamp(20px, 4vw, 64px);
		align-items: end;
		padding: calc(var(--head-h) + clamp(40px, 4.6vw, 68px)) var(--pad) clamp(36px, 3.8vw, 56px);
	}
	.crumb {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		margin-bottom: 12px;
	}
	h1 {
		font-size: var(--fs-hero);
	}
	.name :global(.pa-pencil) {
		margin-top: 18px;
	}
	.lead {
		color: var(--ink-2);
		max-width: 40em;
		padding-bottom: 2px;
	}
	/* each sentence starts its own line on a wide screen */
	.s {
		display: block;
	}
	@media (max-width: 860px) {
		.frame {
			grid-template-columns: minmax(0, 1fr);
			gap: 22px;
		}
		.s {
			display: inline;
		}
	}
</style>
