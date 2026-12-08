<script lang="ts">
	// The fixed header. It has no ground of its own: what scrolls beneath it fades out before it
	// reaches the bar (the page does that), so the bar needs no band and no shadow.
	import { flushSync } from 'svelte';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';

	type Link = { name: string; href: string };
	let {
		links,
		email,
		place,
		logo = $bindable()
	}: { links: Link[]; email: string; place: string; logo?: HTMLElement } = $props();

	let open = $state(false);
	let bar = $state<HTMLElement>();
	let toggle = $state<HTMLButtonElement>();
	let sheet = $state<HTMLElement>();

	const close = (refocus = true) => {
		open = false;
		if (refocus) toggle?.focus();
	};

	// A link of the menu, chosen: the menu shuts and the browser follows the link, taking the keyboard
	// with it. A link to the place the address already names is not followed, though (nothing is added
	// to the history), and the link that had the keyboard is gone with the menu. The keyboard is then
	// put on that place here, so the next Tab finds the links there and not the ones above it.
	const pick = (event: MouseEvent & { currentTarget: HTMLAnchorElement }) => {
		const href = event.currentTarget.getAttribute('href') ?? '';
		close(false);
		if (href.length < 2 || href !== location.hash) return;
		const to = document.getElementById(href.slice(1));
		if (!to) return;
		// what the menu covered can take the keyboard again before it is asked to
		flushSync();
		let tidy = () => {};
		if (to.tabIndex < 0 && !to.hasAttribute('tabindex')) {
			to.setAttribute('tabindex', '-1');
			to.style.outline = 'none';
			tidy = () => {
				to.removeAttribute('tabindex');
				to.style.outline = '';
			};
			to.addEventListener('blur', tidy, { once: true });
		}
		to.focus({ preventScroll: true });
		// a place that cannot take the keyboard just now (a scene of the stage that is not showing)
		// is left as it was; the next Tab then goes to the first link after the stage, as it does
		// when the link is followed
		if (document.activeElement !== to) {
			to.removeEventListener('blur', tidy);
			tidy();
		}
	};

	$effect(() => {
		if (!open) return;
		const root = document.documentElement;
		const before = root.style.overflow;
		root.style.overflow = 'hidden';
		// what the open menu covers is out of the keyboard's reach until the menu shuts
		const covered = [
			...(bar?.parentElement?.querySelectorAll<HTMLElement>(':scope > main, :scope > footer') ?? [])
		].map((el) => ({ el, was: el.inert }));
		for (const c of covered) c.el.inert = true;
		sheet?.querySelector<HTMLElement>('a')?.focus();
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') close();
		};
		window.addEventListener('keydown', onKey);
		return () => {
			root.style.overflow = before;
			for (const c of covered) c.el.inert = c.was;
			window.removeEventListener('keydown', onKey);
		};
	});

	// On a narrow screen the row of links folds into the menu button, and on a wide one it unfolds
	// again. The keyboard goes with it, to what now stands in the place of the control it was on: from
	// a link of the row to the button, from the button to the first link, from a link of the open
	// menu to the link of the row that leads to the same place.
	$effect(() => {
		const header = bar;
		const button = toggle;
		if (!header || !button) return;
		// the stylesheet's own question, so that the two cannot disagree at a width between two pixels
		const narrow = matchMedia('(max-width: 860px)');
		const row = () => [...header.querySelectorAll<HTMLElement>('nav a')];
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
		// the menu belongs to its button: with the button off the screen there is no way to shut it
		const onResize = () => {
			if (open && !shown(button)) unfold();
		};
		// Some browsers take the keyboard off a control the moment it folds away, before the window
		// says it has changed: the control is gone from the screen and nothing else has the keyboard.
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

<header class="bar" bind:this={bar}>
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
		aria-controls="site-menu"
		onclick={() => (open ? close() : (open = true))}
	>
		{open ? 'Close' : 'Menu'}
	</button>
</header>

<div id="site-menu" class="sheet" class:open bind:this={sheet} inert={!open}>
	<nav aria-label="Menu">
		{#each links as link (link.name)}
			<a href={link.href} onclick={pick}>{link.name}</a>
		{/each}
		<a href="#contact" onclick={pick}>Contact</a>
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
		/* the bar's own height is kept clear by a border, so that what scrolls here never passes under the bar */
		border-top: var(--bar) solid var(--bg);
		padding: 28px var(--pad) 36px;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 28px;
		/* a screen too low for the whole menu scrolls it; nothing of it is cut off */
		overflow-y: auto;
		overscroll-behavior: contain;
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
	/* a low screen: smaller links, and side by side where there is the width for it */
	@media (max-height: 520px) {
		.sheet {
			padding-top: 10px;
			padding-bottom: 20px;
			gap: 18px;
		}
		.sheet nav a {
			font-size: 24px;
			padding: 9px 0 10px;
		}
	}
	@media (max-height: 520px) and (min-width: 560px) {
		.sheet nav {
			grid-template-columns: 1fr 1fr;
			column-gap: 32px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sheet,
		.sheet.open {
			transition: none;
		}
	}
</style>
