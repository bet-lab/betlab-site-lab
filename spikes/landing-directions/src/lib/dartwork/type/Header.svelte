<script lang="ts">
	// The fixed header. It has no ground of its own: what scrolls beneath it fades out before it
	// reaches the bar (the page does that), so the bar needs no band and no shadow.
	import Wordmark from '#lib/dartwork/Wordmark.svelte';

	type Link = { name: string; href: string };
	let {
		links,
		email,
		place,
		logo = $bindable()
	}: { links: Link[]; email: string; place: string; logo?: HTMLElement } = $props();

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
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') close();
		};
		const wide = matchMedia('(min-width: 861px)');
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
	<a class="logo" href="#top" aria-label="dartwork"
		><span class="mark" bind:this={logo}><Wordmark height={18} /></span></a
	>
	<nav aria-label="Primary">
		{#each links as link (link.name)}
			<a href={link.href}>{link.name}</a>
		{/each}
		<a href="#contact">Contact</a>
	</nav>
	<button
		class="toggle"
		type="button"
		bind:this={toggle}
		aria-expanded={open}
		aria-controls="type-menu"
		onclick={() => (open ? close() : (open = true))}
	>
		{open ? 'Close' : 'Menu'}
	</button>
</header>

<div id="type-menu" class="sheet" class:open bind:this={sheet} inert={!open}>
	<nav aria-label="Menu">
		{#each links as link (link.name)}
			<a href={link.href} onclick={() => close(false)}>{link.name}</a>
		{/each}
		<a href="#contact" onclick={() => close(false)}>Contact</a>
	</nav>
	<p>
		<a href={`mailto:${email}`}>{email}</a>
		<span>{place}</span>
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
		color: var(--ink);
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
	.mark {
		display: inline-flex;
	}
	nav[aria-label='Primary'] {
		display: flex;
		gap: 34px;
	}
	nav[aria-label='Primary'] a {
		font-size: 15px;
		line-height: 44px;
		font-weight: 500;
		letter-spacing: -0.005em;
		color: var(--ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: transparent;
		text-underline-offset: 5px;
		transition: text-decoration-color 0.18s ease;
	}
	nav[aria-label='Primary'] a:hover {
		text-decoration-color: var(--ink);
	}
	.toggle {
		display: none;
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		color: var(--ink);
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
		outline: 2px solid var(--ink);
		outline-offset: 4px;
	}

	.sheet {
		position: fixed;
		z-index: 20;
		inset: 0;
		background: var(--bg);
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
		font-size: 36px;
		line-height: 1.1;
		font-weight: 430;
		letter-spacing: -0.028em;
		color: var(--ink);
		text-decoration: none;
		padding: 13px 0 14px;
		border-bottom: 1px solid var(--rule);
	}
	.sheet p {
		margin: 0;
		display: grid;
		gap: 6px;
		font-size: 15px;
		color: var(--ink-2);
	}
	.sheet p a {
		color: var(--ink);
		text-decoration: underline;
		text-decoration-color: var(--rule-2);
		text-underline-offset: 4px;
		width: fit-content;
	}

	@media (max-width: 860px) {
		nav[aria-label='Primary'] {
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
