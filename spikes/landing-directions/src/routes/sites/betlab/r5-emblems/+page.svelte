<script lang="ts">
	// R5: the lab's landing page told with one sculpture. A fin-and-tube coil stands on a plinth;
	// as the page scrolls it becomes, in turn, a form made of building-services parts for each of
	// the five research areas, and those five forms are then the pictures of the site: the row of
	// doors, the menu's tiles, the list at the end. See notes/r5-emblems.md.
	import '@fontsource-variable/archivo/wdth.css';
	import type { Attachment } from 'svelte/attachments';
	import Header from '#lib/r5-emblems/Header.svelte';
	import Stage from '#lib/r5-emblems/Stage.svelte';
	import Plain from '#lib/r5-emblems/Plain.svelte';
	import Lower from '#lib/r5-emblems/Lower.svelte';
	import Ending from '#lib/r5-emblems/Ending.svelte';
	import Footer from '#lib/r5-emblems/Footer.svelte';
	import { site } from '#lib/r5-emblems/copy.js';

	/** The still sequence replaces the pinned stage: by preference, or when the canvas cannot draw. */
	let reduced = $state(false);
	let undrawable = $state(false);

	const page: Attachment<HTMLElement> = (root) => {
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		const onMotion = () => (reduced = mq.matches);
		onMotion();
		mq.addEventListener('change', onMotion);

		// Nothing runs under the header: each block fades out over the last stretch before it.
		// `--cut` is where the header's lower edge falls inside the block.
		let raf = 0;
		const fade = () => {
			raf = 0;
			const head = parseFloat(getComputedStyle(root).getPropertyValue('--em-head')) || 64;
			for (const el of root.querySelectorAll<HTMLElement>('[data-under]')) {
				const r = el.getBoundingClientRect();
				if (r.top < head + 40 && r.bottom > 0) el.style.setProperty('--cut', `${head - r.top}px`);
				else el.style.removeProperty('--cut');
			}
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(fade);
		};
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onScroll);
		fade();

		return () => {
			mq.removeEventListener('change', onMotion);
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onScroll);
			if (raf) cancelAnimationFrame(raf);
		};
	};
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
	<link rel="icon" href="data:," />
</svelte:head>

<div class="em" {@attach page}>
	<a class="skip" href="#areas">Skip to the research areas</a>
	<Header />

	<main lang="en">
		{#if reduced || undrawable}
			<Plain />
		{:else}
			<Stage onfail={() => (undrawable = true)} />
		{/if}
		<Lower />
		<Ending />
	</main>

	<Footer />
</div>

<style>
	:global(html) {
		background: #cdc6c6;
	}
	:global(body) {
		margin: 0;
	}
	.em {
		/* the backdrop the sculptures were photographed on */
		--em-bg: #cdc6c6;
		/* a lighter sheet, for the small panel */
		--em-paper: #e2dddc;
		/* graphite, warm like the backdrop's shadow */
		--em-ink: #1b1919;
		--em-ink-2: #474141;
		--em-line: rgb(27 25 25 / 0.24);
		/* the light inside the sculptures */
		--em-glow: #d9690f;
		--em-gut: clamp(20px, 5vw, 72px);
		--em-head: 64px;
		/* the wide cut, for names and headings */
		--em-wide: 112%;
		background: var(--em-bg);
		color: var(--em-ink);
		font-family: 'Archivo Variable', 'Helvetica Neue', Arial, sans-serif;
		font-size: 16px;
		font-weight: 400;
		line-height: 1.5;
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	.em :global([data-under]) {
		-webkit-mask-image: linear-gradient(to bottom, transparent calc(var(--cut, -400px) - 4px), #000 calc(var(--cut, -400px) + 40px));
		mask-image: linear-gradient(to bottom, transparent calc(var(--cut, -400px) - 4px), #000 calc(var(--cut, -400px) + 40px));
	}
	.em :global(section) {
		scroll-margin-top: var(--em-head);
	}
	.skip {
		position: fixed;
		left: 12px;
		top: 12px;
		z-index: 100;
		padding: 10px 14px;
		background: var(--em-ink);
		color: var(--em-bg);
		font-size: 14px;
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus-visible {
		transform: none;
	}

	@media (max-width: 900px) {
		.em {
			--em-head: 56px;
		}
	}
</style>
