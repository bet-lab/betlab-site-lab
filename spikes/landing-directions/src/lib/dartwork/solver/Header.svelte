<script lang="ts">
	// The fixed header. It has no ground of its own: the field keeps clear of it and text that
	// scrolls up fades before it gets there, so it needs no band or shadow behind it.
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import { EMAIL, NAV, CONTACT } from './content.js';

	let open = $state(false);
	let toggle = $state<HTMLButtonElement>();
	let sheet = $state<HTMLElement>();

	const close = (refocus = true) => {
		open = false;
		if (refocus) toggle?.focus();
	};

	$effect(() => {
		if (!open) return;
		const root = document.documentElement;
		const before = root.style.overflow;
		root.style.overflow = 'hidden';
		sheet?.querySelector<HTMLElement>('a')?.focus();
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') close();
		};
		const wide = matchMedia('(min-width: 860px)');
		const onWide = () => wide.matches && close(false);
		window.addEventListener('keydown', onKey);
		wide.addEventListener('change', onWide);
		return () => {
			root.style.overflow = before;
			window.removeEventListener('keydown', onKey);
			wide.removeEventListener('change', onWide);
		};
	});
</script>

<header class="bar">
	<a class="logo" href="#top"><Wordmark height={18} label="dartwork" /></a>
	<nav aria-label="Primary">
		{#each NAV as link (link.href)}
			<a href={link.href}>{link.label}</a>
		{/each}
	</nav>
	<a class="contact" href="#contact">Contact</a>
	<button
		class="toggle"
		type="button"
		bind:this={toggle}
		aria-expanded={open}
		aria-controls="solver-menu"
		onclick={() => (open ? close() : (open = true))}
	>
		{open ? 'Close' : 'Menu'}
	</button>
</header>

<div id="solver-menu" class="sheet" class:open bind:this={sheet} inert={!open}>
	<nav aria-label="Menu">
		{#each NAV as link (link.href)}
			<a href={link.href} onclick={() => close(false)}>{link.label}</a>
		{/each}
		<a href="#contact" onclick={() => close(false)}>Contact</a>
	</nav>
	<p>
		<a href="mailto:{EMAIL}">{EMAIL}</a>
		<span>{CONTACT.place}</span>
	</p>
</div>

<style>
	.bar {
		position: fixed;
		z-index: 30;
		inset: 0 0 auto 0;
		height: var(--bar);
		padding: 0 var(--pad);
		display: flex;
		align-items: center;
		gap: 36px;
		color: var(--text);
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
		margin-right: auto;
	}
	nav[aria-label='Primary'] {
		display: flex;
		gap: 30px;
	}
	nav[aria-label='Primary'] a {
		font-size: 14px;
		line-height: 44px;
		color: var(--text-2);
		text-decoration: none;
		transition: color 0.18s ease;
	}
	nav[aria-label='Primary'] a:hover {
		color: var(--text);
	}
	.contact {
		font-size: 14px;
		line-height: 1;
		font-weight: 500;
		color: var(--text);
		text-decoration: none;
		padding: 10px 16px;
		border: 1px solid var(--line-2);
		border-radius: 999px;
		transition:
			background-color 0.18s ease,
			color 0.18s ease,
			border-color 0.18s ease;
	}
	.contact:hover {
		background: var(--text);
		border-color: var(--text);
		color: var(--ground);
	}
	.toggle {
		display: none;
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		color: var(--text);
		background: none;
		border: 0;
		padding: 0;
		height: 44px;
		min-width: 52px;
		text-align: right;
		cursor: pointer;
	}
	a:focus-visible,
	.toggle:focus-visible {
		outline: 2px solid var(--warm);
		outline-offset: 4px;
		border-radius: 4px;
	}
	.contact:focus-visible {
		border-radius: 999px;
	}

	.sheet {
		position: fixed;
		z-index: 20;
		inset: 0;
		background: var(--ground);
		padding: calc(var(--bar) + 28px) var(--pad) 36px;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.22s ease,
			visibility 0s linear 0.22s;
	}
	.sheet.open {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 0.22s ease,
			visibility 0s;
	}
	.sheet nav {
		display: grid;
	}
	.sheet nav a {
		font-size: 34px;
		line-height: 1.1;
		font-weight: 500;
		letter-spacing: -0.03em;
		color: var(--text);
		text-decoration: none;
		padding: 13px 0 14px;
		border-bottom: 1px solid var(--line);
	}
	.sheet p {
		margin: 0;
		display: grid;
		gap: 6px;
		font-size: 15px;
		color: var(--text-2);
	}
	.sheet p a {
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: var(--line-2);
		text-underline-offset: 4px;
		width: fit-content;
	}

	@media (max-width: 859.98px) {
		nav[aria-label='Primary'],
		.contact {
			display: none;
		}
		.toggle {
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
