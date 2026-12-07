<script lang="ts">
	import '@fontsource-variable/instrument-sans/wght.css';
	import Header from '#lib/dartwork/object/Header.svelte';
	import Stage from '#lib/dartwork/object/Stage.svelte';
	import Sections from '#lib/dartwork/object/Sections.svelte';
	import Closing from '#lib/dartwork/object/Closing.svelte';

	let page = $state<HTMLElement>();

	// Words that scroll up toward the fixed header thin out and are gone before they reach it.
	$effect(() => {
		const root = page;
		if (!root) return;
		const items = Array.from(root.querySelectorAll<HTMLElement>('[data-fade]'));
		let raf = 0;
		const update = () => {
			raf = 0;
			const header = parseFloat(getComputedStyle(root).getPropertyValue('--header')) || 72;
			const limit = window.innerHeight;
			for (const el of items) {
				const top = el.getBoundingClientRect().top;
				if (top > limit || top < -limit) continue;
				const t = Math.max(0, Math.min(1, (top - header - 6) / 54));
				el.style.opacity = t >= 1 ? '' : (t * t * (3 - 2 * t)).toFixed(3);
			}
		};
		const queue = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		window.addEventListener('scroll', queue, { passive: true });
		window.addEventListener('resize', queue);
		queue();
		return () => {
			if (raf) cancelAnimationFrame(raf);
			window.removeEventListener('scroll', queue);
			window.removeEventListener('resize', queue);
		};
	});
</script>

<svelte:head>
	<title>dartwork — From an open question to a running system</title>
	<meta
		name="description"
		content="Dartwork is a contract research and AI software company for engineering and science. Your problem, turned into results that work in the field."
	/>
	<meta name="theme-color" content="#11121b" />
</svelte:head>

<div class="dw" bind:this={page}>
	<Header />
	<main>
		<Stage />
		<Sections />
		<Closing />
	</main>
</div>

<style>
	:global(html) {
		background: #11121b;
		scroll-behavior: smooth;
	}
	:global(body) {
		margin: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		:global(html) {
			scroll-behavior: auto;
		}
	}
	.dw {
		--ink: #11121b;
		--text: #eef0f5;
		--text-2: #a9aebd;
		--text-3: #8c91a3;
		--line: rgb(255 255 255 / 0.12);
		--header: 72px;

		background: var(--ink);
		color: var(--text);
		font-family: 'Instrument Sans Variable', 'Helvetica Neue', Arial, sans-serif;
		font-size: 16px;
		line-height: 1.5;
		font-synthesis: none;
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
		text-rendering: optimizeLegibility;
	}
	.dw :global(*),
	.dw :global(*::before),
	.dw :global(*::after) {
		box-sizing: border-box;
	}
	.dw :global([id]) {
		scroll-margin-top: var(--header);
	}
	.dw :global(::selection) {
		background: rgb(238 240 245 / 0.22);
	}
	@media (max-width: 859.98px) {
		.dw {
			--header: 60px;
		}
	}
</style>
