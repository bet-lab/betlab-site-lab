<script lang="ts">
	// R2 — the same scene, read differently. Five photographs, one for each research topic; a
	// front line crosses each and, behind it, the things in the picture take the colour of the
	// quantity that topic reads. See notes/r2-fields.md.
	import '@fontsource-variable/instrument-sans/wght.css';
	import '@fontsource-variable/ibm-plex-sans/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import { lab } from '#lib/site/facts.js';
	import Header from '#lib/r2-fields/Header.svelte';
	import Stage from '#lib/r2-fields/Stage.svelte';
	import Still from '#lib/r2-fields/Still.svelte';
	import Doors from '#lib/r2-fields/Doors.svelte';
	import Recent from '#lib/r2-fields/Recent.svelte';
	import End from '#lib/r2-fields/End.svelte';
	import Isotherm from '#lib/r2-fields/Isotherm.svelte';

	/** the still composition replaces the live stage: by preference, or when it cannot be drawn */
	let reduced = $state(false);
	let undrawable = $state(false);

	const page: Attachment<HTMLElement> = (root) => {
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		const onMotion = () => (reduced = mq.matches);
		onMotion();
		mq.addEventListener('change', onMotion);

		// Text never runs under the header: each block fades out over the last stretch before it.
		// `--cut` is where the header's lower edge falls inside the block.
		let raf = 0;
		const fade = () => {
			raf = 0;
			const head = parseFloat(getComputedStyle(root).getPropertyValue('--r2-head')) || 64;
			for (const el of root.querySelectorAll<HTMLElement>('[data-under]')) {
				const r = el.getBoundingClientRect();
				if (r.top < head + 46 && r.bottom > 0) el.style.setProperty('--cut', `${head - r.top}px`);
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
	<title>{lab.name} — {lab.fullName}, {lab.university}</title>
	<meta
		name="description"
		content="{lab.name} is the {lab.fullName} at {lab.university}. We read the heat, light and air that buildings run on, across five research topics."
	/>
	<link rel="icon" href="data:," />
</svelte:head>

<div class="r2" id="top" {@attach page}>
	<a class="skip" href="#topics">Skip to the research topics</a>
	<Header />

	<main lang="en">
		{#if reduced || undrawable}
			<Still />
		{:else}
			<Stage onfail={() => (undrawable = true)} />
		{/if}

		<div id="topics">
			<Doors />
		</div>
		<div class="rule"><Isotherm /></div>
		<Recent />
		<div class="rule"><Isotherm flip /></div>
		<End />
	</main>
</div>

<style>
	:global(html) {
		background: #0b0e13;
	}
	:global(body) {
		margin: 0;
	}
	.r2 {
		--r2-ground: #0b0e13;
		--r2-ink: #e6ebf1;
		--r2-soft: rgb(230 235 241 / 0.84);
		--r2-dim: rgb(230 235 241 / 0.66);
		--r2-head: 68px;
		--r2-gut: clamp(20px, 4.6vw, 76px);
		--r2-display: 'Instrument Sans Variable', 'Helvetica Neue', Arial, sans-serif;
		min-height: 100vh;
		background: var(--r2-ground);
		color: var(--r2-ink);
		font-family: 'IBM Plex Sans Variable', 'Helvetica Neue', Arial, sans-serif;
		font-size: 1rem;
		line-height: 1.5;
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	.r2 :global(*),
	.r2 :global(*::before),
	.r2 :global(*::after) {
		box-sizing: border-box;
	}
	/* text fades out before it reaches the header; nothing stands behind the header */
	.r2 :global([data-under]) {
		-webkit-mask-image: linear-gradient(
			to bottom,
			transparent calc(var(--cut, -400px) - 6px),
			#000 calc(var(--cut, -400px) + 46px)
		);
		mask-image: linear-gradient(
			to bottom,
			transparent calc(var(--cut, -400px) - 6px),
			#000 calc(var(--cut, -400px) + 46px)
		);
	}
	.rule {
		padding: 0 var(--r2-gut);
	}
	.skip {
		position: fixed;
		left: 12px;
		top: 12px;
		z-index: 100;
		padding: 10px 14px;
		background: var(--r2-ink);
		color: var(--r2-ground);
		font-size: 0.875rem;
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus-visible {
		transform: none;
	}
	@media (max-width: 900px) {
		.r2 {
			--r2-head: 60px;
		}
	}
	@media (orientation: landscape) and (max-height: 480px) {
		.r2 {
			--r2-head: 52px;
		}
	}
</style>
