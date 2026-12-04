<script lang="ts">
	// K6 — the model and the reading lens. One white architectural model stays on screen; a round
	// lens passes over it and, inside the lens only, the same model is read as heat, as zones
	// and as signals. The readings are registered to the model pixel for pixel, so every outline
	// runs across the rim unbroken. See notes/k6-model.md.
	import '@fontsource-variable/ibm-plex-sans/wght.css';
	import '@fontsource-variable/archivo/wdth.css';
	import type { Attachment } from 'svelte/attachments';
	import { lab } from '#lib/content.js';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import Nav from '#lib/k6-model/Nav.svelte';
	import Stage from '#lib/k6-model/Stage.svelte';
	import Still from '#lib/k6-model/Still.svelte';

	/** Reduced motion swaps the pinned stage for the still composition, also when the preference
	 *  changes while the page is open. */
	let reduced = $state(false);
	const motion: Attachment<HTMLElement> = () => {
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		const on = () => (reduced = mq.matches);
		on();
		mq.addEventListener('change', on);
		return () => mq.removeEventListener('change', on);
	};
</script>

<svelte:head>
	<title>betlab · K6 — the model and the reading lens</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University. Concept study K6: one white model, read through a lens as heat, zones and signals."
	/>
	<link rel="icon" href="data:," />
	<link rel="preload" as="image" href="media/phone-base.webp" media="(max-aspect-ratio: 17/25)" fetchpriority="high" />
</svelte:head>

<div class="k6" id="top" data-still={reduced ? '' : undefined} {@attach motion}>
	<a class="skip" href="#research">Skip to the research link</a>
	<Nav />
	<main lang="en">
		{#if reduced}
			<Still />
		{:else}
			<Stage />
		{/if}
	</main>
	<footer>
		<p class="who"><span class="lab">{lab.name}</span> · {lab.fullName}</p>
		<p>{lab.school}, {lab.university}, {lab.city}</p>
		<p class="note">Design study K6. The model and its readings are generated images, not a real site or lab data.</p>
	</footer>
	<SpikeBadge label="K6" />
</div>

<style>
	:global(html) {
		background: rgb(206 199 198);
	}
	:global(body) {
		margin: 0;
	}
	.k6 {
		/* paper: the backdrop of the generated render, the colour its padded edges settle into */
		--k6-paper: rgb(206 199 198);
		/* ink: the warm charcoal of the zones reading's ground */
		--k6-ink: #201d1a;
		--k6-ink-2: #46413d;
		--k6-line: rgb(32 29 26 / 0.3);
		--k6-light: #f6f3ee;
		--k6-light-2: #c9cbe0;
		/* amber: the window light of the heat reading */
		--k6-amber: #ff9d2e;
		--k6-gut: clamp(20px, 4.4vw, 64px);
		--k6-sans: 'IBM Plex Sans Variable', 'Helvetica Neue', Arial, sans-serif;
		--k6-engraved: 'Archivo Variable', 'Arial Narrow', Arial, sans-serif;
		font-family: var(--k6-sans);
		font-size: 16px;
		color: var(--k6-ink);
		background: var(--k6-paper);
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	.lab {
		text-transform: none;
	}
	footer {
		display: grid;
		gap: 4px;
		padding: clamp(28px, 5vw, 56px) var(--k6-gut) 56px;
		border-top: 1px solid var(--k6-line);
		font-size: 14px;
		line-height: 1.5;
		color: var(--k6-ink-2);
	}
	footer p {
		margin: 0;
	}
	.who {
		font-size: 16px;
		color: var(--k6-ink);
	}
	.note {
		margin-top: 10px;
		font-family: var(--k6-engraved);
		font-stretch: 82%;
		font-size: 13px;
		letter-spacing: 0.012em;
	}
	.skip {
		position: fixed;
		left: 12px;
		top: 12px;
		z-index: 100;
		padding: 10px 14px;
		background: var(--k6-ink);
		color: var(--k6-light);
		font-size: 14px;
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus-visible {
		transform: none;
		outline: 2px solid var(--k6-light);
		outline-offset: 2px;
	}
</style>
