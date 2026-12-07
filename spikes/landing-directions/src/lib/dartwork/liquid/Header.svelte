<script lang="ts">
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import { NAV } from './content.js';

	let open = $state(false);

	$effect(() => {
		if (!open) return;
		const root = document.documentElement;
		const before = root.style.overflow;
		root.style.overflow = 'hidden';
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') open = false;
		};
		const wide = window.matchMedia('(min-width: 860px)');
		const onWide = () => {
			if (wide.matches) open = false;
		};
		window.addEventListener('keydown', onKey);
		wide.addEventListener('change', onWide);
		return () => {
			root.style.overflow = before;
			window.removeEventListener('keydown', onKey);
			wide.removeEventListener('change', onWide);
		};
	});
</script>

<header class:open>
	<a class="home" href="#top" aria-label="dartwork, back to the top" onclick={() => (open = false)}>
		<Wordmark height={18} />
	</a>

	<nav class="bar" aria-label="Main">
		{#each NAV as item (item.label)}
			<a href={item.href}>{item.label}</a>
		{/each}
	</nav>
	<a class="contact" href="#contact">Contact</a>

	<button
		class="toggle"
		type="button"
		aria-expanded={open}
		aria-controls="dw-liquid-menu"
		onclick={() => (open = !open)}
	>
		{open ? 'Close' : 'Menu'}
	</button>
</header>

<div class="sheet" id="dw-liquid-menu" class:open inert={!open}>
	<nav aria-label="Menu">
		{#each NAV as item (item.label)}
			<a href={item.href} onclick={() => (open = false)}>{item.label}</a>
		{/each}
		<a href="#contact" onclick={() => (open = false)}>Contact</a>
	</nav>
</div>

<style>
	header {
		position: fixed;
		z-index: 30;
		inset: 0 0 auto 0;
		height: var(--header);
		display: flex;
		align-items: center;
		gap: 36px;
		padding: 0 var(--gutter);
		color: var(--text);
	}
	.home {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: inherit;
	}
	.bar {
		display: flex;
		gap: 32px;
		margin-left: auto;
	}
	.bar a {
		padding: 10px 0;
		color: var(--text-2);
		font-size: 14.5px;
		font-weight: 500;
		text-decoration: none;
		transition: color 0.2s ease;
	}
	.bar a:hover {
		color: var(--text);
	}
	.contact {
		display: inline-flex;
		align-items: center;
		height: 36px;
		padding: 0 15px;
		border: 1px solid rgb(238 241 243 / 0.34);
		border-radius: 2px;
		color: var(--text);
		font-size: 14.5px;
		font-weight: 500;
		text-decoration: none;
		transition:
			border-color 0.2s ease,
			background-color 0.2s ease;
	}
	.contact:hover {
		border-color: rgb(238 241 243 / 0.8);
		background: rgb(238 241 243 / 0.08);
	}
	.toggle {
		display: none;
		margin-left: auto;
		height: 44px;
		padding: 0 2px;
		border: 0;
		background: none;
		color: var(--text);
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
	}
	a:focus-visible,
	.toggle:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}

	.sheet {
		position: fixed;
		z-index: 25;
		inset: 0;
		display: none;
		padding: calc(var(--header) + 28px) var(--gutter) 40px;
		background: var(--ink);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.25s ease,
			visibility 0s linear 0.25s;
	}
	.sheet.open {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 0.25s ease,
			visibility 0s;
	}
	.sheet nav {
		display: grid;
	}
	.sheet a {
		padding: 14px 0;
		border-bottom: 1px solid var(--line);
		color: var(--text);
		font-size: 30px;
		font-weight: 470;
		font-stretch: 108%;
		letter-spacing: -0.02em;
		text-decoration: none;
	}

	@media (max-width: 859.98px) {
		.bar,
		.contact {
			display: none;
		}
		.toggle {
			display: block;
		}
		.sheet {
			display: block;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sheet,
		.sheet.open {
			transition: none;
		}
	}
</style>
