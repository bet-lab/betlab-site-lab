<script lang="ts">
	// The head of an inner page: the title and its line on the dark wall, and under them a wide band
	// of a plate (or the five pieces of glass in a row), which rises into the wall above it.
	import type { Snippet } from 'svelte';
	import type { PlateId } from '../world.js';
	import Crop, { BAND, describe, type Focus } from './Crop.svelte';
	import Name from './Name.svelte';
	import Phrase from './Phrase.svelte';
	import Strip from './Strip.svelte';

	let {
		title,
		lede,
		crumb,
		plate,
		focus = BAND,
		strip = false,
		field = false,
		figure,
		children
	}: {
		/** May mark with "|" where the title breaks (Phrase.svelte). */
		title: string;
		lede?: string;
		/** The page above this one, named over the title. */
		crumb?: { label: string; href: string };
		plate?: PlateId;
		focus?: Focus;
		/** The five pieces of glass in a row, each a way to its field. */
		strip?: boolean;
		/** The title is a field's name (it breaks only between its parts). */
		field?: boolean;
		/** A picture of the page's own to stand under the words in place of a plate. */
		figure?: Snippet;
		children?: Snippet;
	} = $props();
</script>

<div class="page-head" class:has-plate={plate || strip || figure}>
	<div class="words">
		{#if crumb}
			<p class="crumb"><a href={crumb.href}>{crumb.label}</a></p>
		{/if}
		<h1 class:field>
			{#if field}<Name text={title} />{:else}<Phrase text={title} />{/if}
		</h1>
		{#if lede}<p class="lede">{lede}</p>{/if}
		{@render children?.()}
	</div>
	{#if plate}
		<div class="band">
			<Crop id={plate} {focus} sizes="100vw" alt={describe(plate)} eager />
		</div>
	{:else if strip}
		<div class="strip"><Strip /></div>
	{:else if figure}
		{@render figure()}
	{/if}
</div>

<style>
	.page-head {
		position: relative;
	}
	.words {
		position: relative;
		z-index: 1;
		padding: calc(var(--header) + clamp(48px, 10vh, 120px)) var(--gutter) 0;
	}
	.crumb {
		margin: 0 0 18px;
		font-size: 15px;
		font-weight: 500;
	}
	.crumb a {
		color: var(--text-2);
		text-decoration: underline;
		text-decoration-color: rgb(255 244 230 / 0.32);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
		transition:
			color 0.2s ease,
			text-decoration-color 0.2s ease;
	}
	.crumb a:hover {
		color: var(--text);
		text-decoration-color: #fff;
	}
	h1 {
		max-width: 14em;
		margin: 0;
		font-size: clamp(34px, 4.6vw, 64px);
		font-weight: 500;
		line-height: 1.06;
		letter-spacing: -0.028em;
		text-wrap: balance;
	}
	h1.field {
		max-width: none;
		/* The longest name ("Model predictive control") stays on one line at 360px. */
		font-size: clamp(28px, 5vw, 72px);
	}
	.lede {
		max-width: 33em;
		margin: clamp(16px, 2.4vh, 24px) 0 0;
		color: var(--text-2);
		font-size: clamp(17px, 1.45vw, 20px);
		line-height: 1.5;
		text-wrap: balance;
	}
	.band {
		--r: 2.4;
		margin-top: calc(-1 * clamp(8px, 5vw, 80px));
		-webkit-mask-image: linear-gradient(to bottom, transparent, #000 32%, #000 84%, transparent);
		mask-image: linear-gradient(to bottom, transparent, #000 32%, #000 84%, transparent);
	}
	.strip {
		margin-top: clamp(0px, 1vw, 16px);
	}
	.page-head:not(.has-plate) {
		padding-bottom: clamp(40px, 6vw, 72px);
		border-bottom: 1px solid var(--line);
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
	@media (max-width: 859.98px) {
		.words {
			padding-top: calc(var(--header) + 40px);
		}
		.band {
			--r: 1.25;
			margin-top: 0;
		}
	}
</style>
