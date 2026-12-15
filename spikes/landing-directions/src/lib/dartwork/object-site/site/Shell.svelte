<script lang="ts">
	// The frame every page of the site stands in: the head line, the page, the foot. One page gives
	// way to the next in a short fade where the browser can; with reduced motion it changes at once.
	import '@fontsource-variable/instrument-sans/wght.css';
	import type { Snippet } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import Header from '../Header.svelte';
	import Footer from '../Footer.svelte';
	import { asset } from '$app/paths';
	import { CARD } from '../media.js';

	let { children }: { children: Snippet } = $props();

	onNavigate((navigation) => {
		if (
			!document.startViewTransition ||
			matchMedia('(prefers-reduced-motion: reduce)').matches ||
			navigation.to?.url.pathname === navigation.from?.url.pathname
		)
			return;
		return new Promise((resolve) => {
			const transition = document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
			transition.ready.catch(() => {});
			transition.finished.catch(() => {});
		});
	});
</script>

<svelte:head>
	<meta name="theme-color" content="#1e1b1a" />
	<!-- The icon is dartwork.io's own, as it is there (its d on navy). -->
	<link rel="icon" type="image/png" sizes="32x32" href={asset('sites/dartwork/object-site/icon-32.png')} />
	<link rel="icon" type="image/png" sizes="16x16" href={asset('sites/dartwork/object-site/icon-16.png')} />
	<link rel="apple-touch-icon" href={asset('sites/dartwork/object-site/icon-180.png')} />
	<!-- The card a shared link shows: the same picture on every page; each page gives its own title and
	     description (Meta). The address is the site's own path until the site has its domain. -->
	<meta property="og:site_name" content="Dartwork" />
	<meta property="og:type" content="website" />
	<meta property="og:image" content={CARD} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="A glass rod on a dark floor, a beam of light split into a spectrum inside it, with the Dartwork wordmark and the line From an open question to a running system." />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:image" content={CARD} />
</svelte:head>

<div class="dw">
	<a class="skip" href="#content">Skip to content</a>
	<Header />
	<main id="content">
		{@render children()}
	</main>
	<Footer />
</div>

<style>
	:global(html:has(.dw)) {
		background: #1e1b1a;
		color-scheme: dark;
	}
	:global(body:has(.dw)) {
		margin: 0;
	}
	/* In-page links glide where a page asks for it (the landing, the long page of fields). */
	:global(html:has([data-glide])) {
		scroll-behavior: smooth;
	}
	@media (prefers-reduced-motion: reduce) {
		:global(html:has([data-glide])) {
			scroll-behavior: auto;
		}
	}
	:global(::view-transition-old(root)),
	:global(::view-transition-new(root)) {
		animation-duration: 0.22s;
	}
	.dw {
		--ink: #1e1b1a;
		--text: #f3f0eb;
		--text-2: #b9b2a9;
		--text-3: #9c958d;
		--line: rgb(255 244 230 / 0.14);
		--header: 72px;
		--gutter: max(24px, 4vw);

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
	main {
		display: block;
	}
	.skip {
		position: fixed;
		z-index: 100;
		top: 12px;
		left: 12px;
		padding: 10px 14px;
		border-radius: 6px;
		background: #fbf9f5;
		color: #1a1716;
		font-size: 14px;
		font-weight: 600;
		text-decoration: none;
		transform: translateY(-220%);
	}
	.skip:focus-visible {
		transform: none;
		outline: 2px solid #fff;
		outline-offset: 2px;
	}
	@media (max-width: 859.98px) {
		.dw {
			--header: 60px;
		}
	}
</style>
