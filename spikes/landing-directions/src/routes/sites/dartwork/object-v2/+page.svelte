<script lang="ts">
	import '@fontsource-variable/instrument-sans/wght.css';
	import Header from '#lib/dartwork/object-v2/Header.svelte';
	import Stage from '#lib/dartwork/object-v2/Stage.svelte';
	import Footer from '#lib/dartwork/object-v2/Footer.svelte';

	let stage = $state<ReturnType<typeof Stage>>();

	// In-page links move the camera along the wall when the stage is pinned.
	function follow(event: MouseEvent) {
		if (event.defaultPrevented || event.button !== 0) return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		const link = (event.target as HTMLElement).closest?.('a[href^="#"]');
		const id = link?.getAttribute('href')?.slice(1);
		if (id && stage?.travel(id)) event.preventDefault();
	}
</script>

<svelte:head>
	<title>dartwork — From an open question to a running system</title>
	<meta
		name="description"
		content="Dartwork is a group of engineers and researchers who take on problems across fields of engineering: Bayesian inference, machine learning, molecular chemistry, energy systems and numerical simulation."
	/>
	<meta name="theme-color" content="#1e1b1a" />
</svelte:head>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="dw" id="top" onclick={follow}>
	<Header />
	<main>
		<Stage bind:this={stage} />
	</main>
	<Footer />
</div>

<style>
	:global(html) {
		background: #1e1b1a;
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
		--ink: #1e1b1a;
		--text: #f3f0eb;
		--text-2: #b9b2a9;
		--text-3: #9c958d;
		--line: rgb(255 244 230 / 0.14);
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
	.dw :global(::selection) {
		background: rgb(255 244 230 / 0.24);
	}
	@media (max-width: 859.98px) {
		.dw {
			--header: 60px;
		}
	}
</style>
