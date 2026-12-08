<script lang="ts">
	// The fixed header. It has no ground of its own: the field keeps clear of it and text that
	// scrolls up fades before it gets there, so it needs no band or shadow behind it.
	import { flushSync } from 'svelte';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import { EMAIL, NAV, CONTACT } from './content.js';
	import { land } from './land.js';
	import { motion } from './motion.svelte.js';
	import Pause from './Pause.svelte';

	type Props = {
		/**
		 * Where the keyboard lands after a menu link is chosen: by default the place the link names.
		 * It is asked once the page is already at that place, and what it gives must take focus now.
		 * When it is not the named place itself, that place has to take focus and pass it on: the
		 * browser, following the link, gives the focus to the named place or else takes it away.
		 */
		landing?: (id: string) => HTMLElement | null | undefined;
	};
	let { landing = (id: string) => document.getElementById(id) }: Props = $props();

	let open = $state(false);
	let toggle = $state<HTMLButtonElement>();
	let sheet = $state<HTMLElement>();
	let bar = $state<HTMLElement>();

	const close = (refocus = true) => {
		open = false;
		if (refocus) toggle?.focus();
	};

	// While the menu is open it covers the page, so the page and the footer take no focus: Tab goes
	// round the header and the menu and never onto a link the menu hides. The link that skips to the
	// page stands down with them, since the page it leads to is not there to be read.
	$effect(() => {
		if (!open) return;
		const root = document.documentElement;
		const before = root.style.overflow;
		root.style.overflow = 'hidden';
		const covered = [...(bar?.parentElement?.querySelectorAll<HTMLElement>(':scope > main, :scope > footer, :scope > a.skip') ?? [])];
		const was = covered.map((el) => el.inert);
		for (const el of covered) el.inert = true;
		sheet?.querySelector<HTMLElement>('a')?.focus();
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') close();
		};
		window.addEventListener('keydown', onKey);
		return () => {
			root.style.overflow = before;
			covered.forEach((el, i) => (el.inert = was[i]));
			window.removeEventListener('keydown', onKey);
		};
	});

	// A link chosen in the menu by keyboard. The link itself is followed by the browser, as it is for
	// a pointer, so the history is the browser's: Back returns to where the page was. What is added
	// is the focus: the link that had it is gone with the menu, so the focus is put on the place the
	// page goes to, and the next Tab finds the links there instead of starting from the top.
	// It is done in the same keystroke, with the page already jumped there, so a Tab pressed straight
	// after cannot arrive first. This listens on the document, after the router has noted where the
	// page was and before the browser follows the link.
	$effect(() => {
		if (!sheet) return;
		const menu = sheet;
		const onPick = (event: MouseEvent) => {
			if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
			const a = event.target instanceof Element ? event.target.closest('a') : null;
			if (!a) return;
			const inMenu = menu.contains(a);
			if (!inMenu && !bar?.contains(a)) return;
			const jump = inMenu && event.detail === 0;
			// A link to the place the address already names is not followed (the router only scrolls
			// to it), so the browser does not move the focus there either. That case is ours as well,
			// for the links of the row too and whatever chose them.
			if (!jump && !event.defaultPrevented) return;
			const href = a.getAttribute('href');
			const id = href?.startsWith('#') ? href.slice(1) : '';
			const target = id ? document.getElementById(id) : null;
			if (!target) return;
			// The menu is shut by now: the page takes focus again and the scroll is free.
			flushSync();
			if (!jump) return land(target);
			target.scrollIntoView({ behavior: 'instant', block: 'start' });
			land(landing(id) ?? target);
		};
		document.addEventListener('click', onPick);
		return () => document.removeEventListener('click', onPick);
	});

	// The row of links folds into the menu button on a narrow screen and unfolds on a wide one.
	// Keyboard focus goes with it: from a link to the button, from the button to the first link,
	// from a link in the open menu to the same link in the row.
	$effect(() => {
		if (!bar || !sheet) return;
		const here = bar;
		const menu = sheet;
		// The same question the stylesheet asks, so the two cannot disagree at a fractional width.
		const narrow = matchMedia('(max-width: 859.98px)');
		const row = () => [...here.querySelectorAll<HTMLAnchorElement>('nav a, a.contact')];
		const carry = (from: HTMLElement) => {
			let to: HTMLElement | null | undefined = null;
			if (!narrow.matches) {
				if (from === toggle) to = row()[0];
				else if (menu.contains(from)) to = row().find((a) => a.getAttribute('href') === from.getAttribute('href')) ?? row()[0];
			} else if (from !== toggle && from.closest('nav, a.contact') && here.contains(from)) to = toggle;
			to?.focus({ preventScroll: true });
		};
		const onChange = () => {
			const el = document.activeElement;
			const from = el instanceof HTMLElement && (here.contains(el) || menu.contains(el)) ? el : null;
			if (!narrow.matches && open) open = false;
			if (from) carry(from);
		};
		// Whatever the width says: an open menu whose button is no longer on the page is closed.
		const onResize = () => {
			if (open && toggle && toggle.getClientRects().length === 0) open = false;
		};
		// One engine takes the focus off a link the moment it is hidden, before it says the
		// screen changed: the link is found here, gone from the page with nothing focused after it.
		const onOut = (event: FocusEvent) => {
			const from = event.target;
			if (event.relatedTarget || !(from instanceof HTMLElement) || !document.hasFocus()) return;
			if (from.getClientRects().length === 0) carry(from);
		};
		narrow.addEventListener('change', onChange);
		window.addEventListener('resize', onResize);
		here.addEventListener('focusout', onOut);
		menu.addEventListener('focusout', onOut);
		return () => {
			narrow.removeEventListener('change', onChange);
			window.removeEventListener('resize', onResize);
			here.removeEventListener('focusout', onOut);
			menu.removeEventListener('focusout', onOut);
		};
	});
</script>

<header class="bar" bind:this={bar}>
	<a class="logo" href="#top"><Wordmark height={18} label="dartwork" /></a>
	{#if motion.control}<Pause />{/if}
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
		aria-controls="site-menu"
		onclick={() => (open ? close() : (open = true))}
	>
		{open ? 'Close' : 'Menu'}
	</button>
</header>

<div id="site-menu" class="sheet" class:open bind:this={sheet} inert={!open}>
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
	/* The links stand on footage, so they are the page's own white, and carry a little of the
	   ground with them for where the footage behind is bright (the stage holds its top back for
	   them as well, Stage.svelte). */
	nav[aria-label='Primary'] a {
		font-size: 14px;
		line-height: 44px;
		color: rgb(241 243 246 / 0.94);
		text-decoration: none;
		text-shadow:
			0 0 14px rgb(5 8 12 / 0.6),
			0 1px 2px rgb(5 8 12 / 0.5);
		transition: color 0.18s ease;
	}
	nav[aria-label='Primary'] a:hover {
		color: var(--warm);
	}
	.contact {
		font-size: 14px;
		line-height: 1;
		font-weight: 500;
		color: var(--text);
		text-decoration: none;
		padding: 10px 16px;
		/* Filled with the ground, so it reads the same over a bright part of the footage. */
		background: rgb(8 11 16 / 0.72);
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
