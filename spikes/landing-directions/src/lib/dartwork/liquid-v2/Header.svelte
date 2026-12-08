<script lang="ts">
	import { flushSync } from 'svelte';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import { NAV } from './content.js';

	// flat: the page scrolls as a document under the header, so the header needs a ground of its own.
	let { flat = false }: { flat?: boolean } = $props();

	let open = $state(false);
	let head = $state<HTMLElement>();
	let toggle = $state<HTMLButtonElement>();
	let sheet = $state<HTMLElement>();

	$effect(() => {
		if (!open) return;
		const root = document.documentElement;
		const before = root.style.overflow;
		root.style.overflow = 'hidden';
		// The page under the open menu is covered, so it must not take the focus either.
		const behind = Array.from(
			head?.parentElement?.querySelectorAll<HTMLElement>(':scope > main, :scope > footer') ?? []
		);
		const was = behind.map((el) => el.inert);
		for (const el of behind) el.inert = true;
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== 'Escape') return;
			open = false;
			// Shut without going anywhere: the focus returns to the button that opened the menu.
			toggle?.focus();
		};
		window.addEventListener('keydown', onKey);
		return () => {
			root.style.overflow = before;
			behind.forEach((el, i) => (el.inert = was[i]));
			window.removeEventListener('keydown', onKey);
		};
	});

	// A link of the menu, chosen: the menu shuts and the browser follows the link, taking the
	// keyboard with it. A link to the place the address already names is not followed, though (nothing
	// is added to the history), and the link that had the focus is gone with the menu. The focus is
	// then put on that place here, so the next Tab finds the links there and not the top of the page.
	const pick = (event: MouseEvent & { currentTarget: HTMLAnchorElement }) => {
		const href = event.currentTarget.getAttribute('href') ?? '';
		open = false;
		if (href.length < 2 || href !== location.hash) return;
		const place = document.getElementById(href.slice(1));
		if (!place) return;
		// The page under the menu takes the focus again before it is asked to.
		flushSync();
		if (place.tabIndex < 0 && !place.hasAttribute('tabindex')) {
			place.setAttribute('tabindex', '-1');
			place.style.outline = 'none';
			const tidy = () => {
				place.removeAttribute('tabindex');
				place.style.outline = '';
			};
			place.addEventListener('blur', tidy, { once: true });
		}
		place.focus({ preventScroll: true });
	};

	// On a narrow screen the row of links folds into the menu button, and on a wide one it unfolds
	// again. The keyboard focus goes with it, to what now stands in the place of the control it
	// was on: a link of the row to the button, the button to the first link, a link of the open
	// menu to the same link of the row.
	$effect(() => {
		const bar = head;
		const button = toggle;
		const menu = sheet;
		if (!bar || !button || !menu) return;
		// The stylesheet's own question, so the two cannot disagree at a width between two pixels.
		const narrow = window.matchMedia('(max-width: 859.98px)');
		const row = () => [...bar.querySelectorAll<HTMLElement>('nav a, a.contact')];
		const shown = (el: Element) => el.getClientRects().length > 0;
		const carry = (from: Element | null) => {
			if (!(from instanceof HTMLElement)) return;
			const links = row();
			let to: HTMLElement | undefined;
			if (links.includes(from)) to = button;
			else if (from === button) to = links[0];
			else if (menu.contains(from)) {
				to = links.find((a) => a.getAttribute('href') === from.getAttribute('href')) ?? links[0];
			}
			if (to && shown(to)) to.focus({ preventScroll: true });
		};
		// The menu belongs to its button: with the button gone, it shuts.
		const unfold = () => {
			const at = document.activeElement;
			open = false;
			if (at === button || (at && menu.contains(at))) carry(at);
		};
		const onChange = () => {
			if (!narrow.matches) return unfold();
			const at = document.activeElement;
			if (at instanceof HTMLElement && row().includes(at)) carry(at);
		};
		// Some browsers take the focus off a control the moment it folds away, before the window
		// says anything: the control is gone from the screen and nothing else has the focus.
		const onOut = (e: FocusEvent) => {
			const from = e.target;
			if (e.relatedTarget || !(from instanceof HTMLElement) || shown(from)) return;
			queueMicrotask(() => {
				const at = document.activeElement;
				if (!at || at === document.body) carry(from);
			});
		};
		// However the button came to go, an open menu without it could not be shut.
		const onResize = () => {
			if (open && !shown(button)) unfold();
		};
		narrow.addEventListener('change', onChange);
		window.addEventListener('resize', onResize);
		bar.addEventListener('focusout', onOut);
		menu.addEventListener('focusout', onOut);
		return () => {
			narrow.removeEventListener('change', onChange);
			window.removeEventListener('resize', onResize);
			bar.removeEventListener('focusout', onOut);
			menu.removeEventListener('focusout', onOut);
		};
	});
</script>

<header class:open class:flat bind:this={head}>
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
		bind:this={toggle}
		aria-expanded={open}
		aria-controls="dw-liquid-menu"
		onclick={() => (open = !open)}
	>
		{open ? 'Close' : 'Menu'}
	</button>
</header>

<div class="sheet" id="dw-liquid-menu" class:open inert={!open} bind:this={sheet}>
	<nav aria-label="Menu">
		{#each NAV as item (item.label)}
			<a href={item.href} onclick={pick}>{item.label}</a>
		{/each}
		<a href="#contact" onclick={pick}>Contact</a>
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
		transition: background-color 0.3s ease;
	}
	header.flat {
		background: rgb(11 13 15 / 0.9);
		backdrop-filter: blur(14px);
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
		color: var(--text);
		font-size: 14.5px;
		font-weight: 500;
		text-decoration: underline transparent 1px;
		text-underline-offset: 6px;
		transition: text-decoration-color 0.2s ease;
	}
	.bar a:hover {
		text-decoration-color: currentcolor;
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
		overflow-y: auto;
		overscroll-behavior: contain;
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
