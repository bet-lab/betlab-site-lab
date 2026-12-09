<script lang="ts">
	// The fixed header. It has no ground of its own: words that scroll toward it fade before they
	// reach it (the page does that). Its colour follows the room — light on dark, dark on light.
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
</script>

<header class="bar">
	<a class="logo" href="#top"><Wordmark height={18} label="dartwork" /></a>
	<nav aria-label="Primary">
		<a href="#molecules">Fields</a>
		<a class="wide" href="#open-source">Open source</a>
		<a href="#contact">Contact</a>
	</nav>
</header>

<style>
	.bar {
		position: fixed;
		z-index: 30;
		inset: 0 0 auto 0;
		height: var(--bar);
		padding: 0 var(--pad);
		display: flex;
		align-items: center;
		justify-content: space-between;
		color: var(--head);
		transition: color 0.2s ease;
		pointer-events: none;
	}
	.bar > * {
		pointer-events: auto;
	}
	.logo {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: inherit;
	}
	nav {
		display: flex;
		gap: clamp(20px, 2.4vw, 34px);
	}
	nav a {
		font-size: 14.5px;
		line-height: 44px;
		letter-spacing: -0.005em;
		color: var(--head-2);
		text-decoration: none;
		transition: color 0.2s ease;
	}
	nav a:hover {
		color: var(--head);
		transition-duration: 0.15s;
	}
	a:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 4px;
		border-radius: 2px;
	}
	@media (max-width: 520px) {
		.wide {
			display: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.bar,
		nav a {
			transition: none;
		}
	}
</style>
