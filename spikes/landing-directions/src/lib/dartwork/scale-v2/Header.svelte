<script lang="ts">
	// The site header: the wordmark and two ways on. No band behind it; the picture is held
	// darker along the top edge instead.
	import Wordmark from '#lib/dartwork/Wordmark.svelte';

	let { email }: { email: string } = $props();
</script>

<header>
	<a class="home" href="#top" aria-label="dartwork, back to the top"><Wordmark height={18} /></a>
	<nav aria-label="Site">
		<a href="#open-source">Open source</a>
		<a href="mailto:{email}">Contact</a>
	</nav>
</header>

<style>
	header {
		position: fixed;
		z-index: 20;
		inset: 0 0 auto 0;
		height: var(--sc-head);
		padding: 0 var(--sc-pad);
		display: flex;
		align-items: center;
		justify-content: space-between;
		color: var(--sc-ink);
	}
	.home {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
	}
	nav {
		display: flex;
		gap: 28px;
	}
	nav a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: 15px;
		font-weight: 500;
		color: inherit;
		text-decoration: none;
		background: linear-gradient(currentColor, currentColor) 0 calc(100% - 11px) / 0 1px no-repeat;
		transition: background-size 0.25s ease;
	}
	nav a:hover {
		background-size: 100% 1px;
	}
	a:focus-visible {
		outline: 2px solid var(--sc-amber);
		outline-offset: 4px;
	}
	@media (max-width: 720px) {
		nav {
			gap: 20px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		nav a {
			transition: none;
		}
	}
</style>
