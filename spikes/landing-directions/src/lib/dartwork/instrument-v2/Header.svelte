<script lang="ts">
	// The header. It has no ground of its own; while the stage is pinned nothing scrolls beneath it,
	// and in the flat layout it scrolls away with the page.
	import Wordmark from '#lib/dartwork/Wordmark.svelte';

	type Link = { name: string; href: string };
	let { links }: { links: Link[] } = $props();

	let open = $state(false);
	let bar = $state<HTMLElement>();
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
		// The page under the open menu is covered, so it must not take focus either.
		const behind = sheet?.parentElement?.querySelector<HTMLElement>('main') ?? null;
		const wasInert = behind?.inert ?? false;
		if (behind) behind.inert = true;
		sheet?.querySelector<HTMLElement>('a')?.focus();
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') close();
		};
		window.addEventListener('keydown', onKey);
		return () => {
			root.style.overflow = before;
			if (behind) behind.inert = wasInert;
			window.removeEventListener('keydown', onKey);
		};
	});

	// On a narrow screen the row of links folds into the menu button, and on a wide one it unfolds
	// again. Keyboard focus goes with it, to whatever now stands in the place of the control it
	// was on.
	$effect(() => {
		const header = bar;
		const button = toggle;
		if (!header || !button) return;
		// The stylesheet's own question, so that the two cannot disagree at a width between two
		// pixels (a zoomed screen has those).
		const narrow = matchMedia('(max-width: 760px)');
		const row = () => Array.from(header.querySelectorAll<HTMLElement>('nav a, a.contact'));
		const shown = (el: Element) => el.getClientRects().length > 0;
		const carry = (from: Element | null) => {
			if (!(from instanceof HTMLElement)) return;
			const links = row();
			let to: HTMLElement | undefined;
			if (links.includes(from)) to = button;
			else if (from === button) to = links[0];
			else if (sheet?.contains(from)) {
				to = links.find((a) => a.getAttribute('href') === from.getAttribute('href')) ?? links[0];
			}
			if (to && shown(to)) to.focus({ preventScroll: true });
		};
		const fold = () => {
			const at = document.activeElement;
			if (at instanceof HTMLElement && row().includes(at)) carry(at);
		};
		const unfold = () => {
			const at = document.activeElement;
			const inMenu = !!at && !!sheet?.contains(at);
			if (open) close(false);
			if (inMenu || at === button) carry(at);
		};
		const onChange = () => (narrow.matches ? fold() : unfold());
		// The menu belongs to its button: with the button off the screen there is no way to shut
		// it, so it shuts, however the button came to go.
		const onResize = () => {
			if (open && !shown(button)) unfold();
		};
		// Some browsers take the focus off a control the moment it folds away, before the window
		// reports its new size: the control is gone from the screen and nothing else has the focus.
		const onOut = (e: FocusEvent) => {
			const from = e.target;
			if (e.relatedTarget || !(from instanceof HTMLElement) || shown(from)) return;
			queueMicrotask(() => {
				const at = document.activeElement;
				if (!at || at === document.body) carry(from);
			});
		};
		narrow.addEventListener('change', onChange);
		window.addEventListener('resize', onResize);
		header.addEventListener('focusout', onOut);
		return () => {
			narrow.removeEventListener('change', onChange);
			window.removeEventListener('resize', onResize);
			header.removeEventListener('focusout', onOut);
		};
	});
</script>

<header class="bar" class:open bind:this={bar}>
	<a class="logo" href="#top"><Wordmark height={18} label="dartwork" /></a>
	<nav aria-label="Primary">
		{#each links as link (link.name)}
			<a href={link.href}>{link.name}</a>
		{/each}
	</nav>
	<a class="contact" href="#contact">Contact</a>
	<button
		class="toggle"
		type="button"
		bind:this={toggle}
		aria-expanded={open}
		aria-controls="instrument-menu"
		onclick={() => (open ? close() : (open = true))}
	>
		{open ? 'Close' : 'Menu'}
	</button>
</header>

<div id="instrument-menu" class="menu" class:open bind:this={sheet} inert={!open}>
	<nav aria-label="Menu">
		{#each links as link (link.name)}
			<a href={link.href} onclick={() => close(false)}>{link.name}</a>
		{/each}
		<a href="#contact" onclick={() => close(false)}>Contact</a>
	</nav>
	<p><a href="mailto:contact@dartwork.io">contact@dartwork.io</a></p>
</div>

<style>
	.bar {
		position: absolute;
		z-index: 30;
		inset: 0 0 auto 0;
		height: var(--bar);
		padding: 0 var(--pad);
		display: flex;
		align-items: center;
		gap: 34px;
		color: var(--ink);
		pointer-events: none;
	}
	:global(.pinned) .bar,
	.bar.open {
		position: fixed;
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
		font-size: 14.5px;
		line-height: 44px;
		color: var(--ink-2);
		text-decoration: none;
		transition: color 0.16s ease;
	}
	nav[aria-label='Primary'] a:hover {
		color: var(--ink);
	}
	.contact {
		font-size: 14.5px;
		line-height: 1;
		font-weight: 500;
		color: var(--ink);
		text-decoration: none;
		padding: 10px 14px;
		border: 1px solid var(--rule-2);
		border-radius: 2px;
		transition:
			background-color 0.16s ease,
			color 0.16s ease,
			border-color 0.16s ease;
	}
	.contact:hover {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--paper);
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
		outline: 2px solid var(--accent);
		outline-offset: 4px;
	}

	.menu {
		position: fixed;
		z-index: 20;
		inset: 0;
		background: var(--paper);
		padding: calc(var(--bar) + 28px) var(--pad) 36px;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.2s ease,
			visibility 0s linear 0.2s;
	}
	.menu.open {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 0.2s ease,
			visibility 0s;
	}
	.menu nav {
		display: grid;
	}
	.menu nav a {
		font-size: 34px;
		line-height: 1.1;
		font-weight: 500;
		letter-spacing: -0.03em;
		color: var(--ink);
		text-decoration: none;
		padding: 13px 0 14px;
		border-bottom: 1px solid var(--rule);
	}
	.menu p {
		margin: 0;
		font-size: 15px;
	}
	.menu p a {
		color: var(--ink);
		text-decoration: underline;
		text-decoration-color: var(--rule-2);
		text-underline-offset: 4px;
	}

	@media (max-width: 760px) {
		nav[aria-label='Primary'],
		.contact {
			display: none;
		}
		.toggle {
			display: block;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.menu,
		.menu.open {
			transition: none;
		}
	}
</style>
