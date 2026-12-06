<script lang="ts">
	// Navigation set straight on the footage (no bar): the stage's top shade carries it. Below
	// 1000px the links fold into a Menu button that opens a solid sheet in the plate's shadow colour.
	import { tick } from 'svelte';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import type { Attachment } from 'svelte/attachments';
	import { nav } from '#lib/content.js';

	/**
	 * `pinned`: the stage is pinned under the bar, so the bar stays with it to the end of the page.
	 * In the still column (reduced motion, no script) the bar belongs to the top of the page and
	 * scrolls away with it.
	 */
	let { pinned = false, open = $bindable(false) }: { pinned?: boolean; open?: boolean } = $props();

	let button: HTMLButtonElement | undefined;
	let sheet: HTMLElement | undefined;
	const keepButton: Attachment<HTMLButtonElement> = (el) => {
		button = el;
		return () => (button = undefined);
	};
	const keepSheet: Attachment<HTMLElement> = (el) => {
		sheet = el;
		return () => (sheet = undefined);
	};
	let bar: HTMLElement | undefined;
	const keepBar: Attachment<HTMLElement> = (el) => {
		bar = el;
		return () => (bar = undefined);
	};

	async function toggle() {
		open = !open;
		if (open) {
			await tick();
			sheet?.querySelector<HTMLElement>('a')?.focus();
		}
	}
	// Closing leaves the sheet inert, so focus must not be left on one of its links: it goes back
	// to the button that opened it (unless the button itself is gone — the window was widened).
	function close(returnFocus = true) {
		if (!open) return;
		open = false;
		if (returnFocus) button?.focus();
	}
	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') close();
	}
	// What holds focus among the things that go away when the window is widened: a link of the
	// sheet (by its text) or the Menu button (an empty text: it has no twin in the bar). Forgotten
	// when focus goes anywhere else, when the visitor presses somewhere (a press on empty ground
	// takes focus away without a focusin) and when focus leaves the page.
	let heldInSheet: string | undefined;
	function onFocusIn(e: FocusEvent) {
		const el = e.target;
		heldInSheet =
			el instanceof HTMLElement && sheet?.contains(el) ? el.textContent?.trim() : el === button ? '' : undefined;
	}
	function forget() {
		heldInSheet = undefined;
	}

	// The page must not scroll behind the open sheet.
	$effect(() => {
		if (!open) return;
		const root = document.documentElement;
		const before = root.style.overflow;
		root.style.overflow = 'hidden';
		return () => {
			root.style.overflow = before;
		};
	});

	// The sheet and its button exist only below the breakpoint. Widening past it with the sheet open
	// would leave the page locked with nothing to close it: close it when the breakpoint is crossed.
	$effect(() => {
		const wide = matchMedia('(min-width: 1001px)');
		const onChange = () => {
			if (!wide.matches || !open) return;
			// Focus on a link of the sheet would be lost with it: it moves to the same link in the
			// bar, which is shown at this width, or to the wordmark. A browser may already have taken
			// focus off the hidden link or button when this runs (it is then on <body>), so what held
			// focus is the thing remembered in `heldInSheet`. Focus that the visitor took out of the
			// page is not brought back.
			const at = document.activeElement;
			const held = !document.hasFocus()
				? undefined
				: at instanceof HTMLElement && sheet?.contains(at)
					? at.textContent?.trim()
					: at === button
						? ''
						: !at || at === document.body
							? heldInSheet
							: undefined;
			heldInSheet = undefined;
			close(false);
			if (held === undefined) return;
			const same = [...(bar?.querySelectorAll<HTMLElement>('.links a, .side a') ?? [])].find(
				(a) => a.textContent?.trim() === held
			);
			(same ?? bar?.querySelector<HTMLElement>('.wordmark'))?.focus();
		};
		wide.addEventListener('change', onChange);
		return () => wide.removeEventListener('change', onChange);
	});
</script>

<svelte:window onkeydown={onKeydown} onblur={forget} />
<svelte:document onfocusin={onFocusIn} onpointerdown={forget} />

<header class="bar" class:pinned class:open {@attach keepBar}>
	<a class="wordmark" href="#top" aria-label="betlab, home" onclick={() => close()}><Wordmark size="s" /></a>

	<nav class="links" aria-label="Primary">
		<ul>
			{#each nav as item (item.id)}
				<li><a href="#top">{item.en}</a></li>
			{/each}
		</ul>
	</nav>

	<div class="side">
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en" aria-label="English">EN</a>
			<a href="#top" lang="ko" aria-label="한국어">KO</a>
		</div>
	</div>

	<button
		class="menu"
		type="button"
		aria-expanded={open}
		aria-controls="b4-menu"
		onclick={toggle}
		{@attach keepButton}
	>
		<span>{open ? 'Close' : 'Menu'}</span>
		<span class="bars" aria-hidden="true"><i></i><i></i></span>
	</button>
</header>

<div class="sheet" id="b4-menu" class:open inert={!open} {@attach keepSheet}>
	<nav aria-label="Menu">
		<ul>
			{#each nav as item, i (item.id)}
				<li style:--i={i}><a href="#top" onclick={() => close()}>{item.en}</a></li>
			{/each}
		</ul>
	</nav>
	<div class="sheet-foot">
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en" aria-label="English" onclick={() => close()}>EN</a>
			<a href="#top" lang="ko" aria-label="한국어" onclick={() => close()}>KO</a>
		</div>
	</div>
</div>

<style>
	.bar {
		position: absolute;
		inset: 0 0 auto;
		z-index: 60;
		display: flex;
		align-items: center;
		gap: 44px;
		height: 76px;
		padding: 0 var(--gutter);
		color: var(--text);
	}
	.bar.pinned,
	.bar.open {
		position: fixed;
	}
	a {
		color: inherit;
		text-decoration: none;
	}
	a:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 4px;
	}
	/* The wordmark sits on the baseline of the line of type it took the place of, in that line's box. */
	.wordmark {
		font-size: 21px;
		line-height: 1;
	}
	.wordmark :global(svg) {
		display: inline-block;
		height: var(--wordmark-s);
	}
	.links {
		margin-left: auto;
	}
	.links ul {
		display: flex;
		gap: 30px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.links a {
		display: block;
		padding: 8px 0;
		font-size: 14.5px;
		line-height: 1;
		text-decoration: underline transparent 1px;
		text-underline-offset: 6px;
		transition: text-decoration-color 0.2s ease;
	}
	.links a:hover {
		text-decoration-color: currentColor;
	}
	.side {
		display: flex;
		align-items: center;
		gap: 24px;
	}
	.lang {
		display: flex;
		align-items: center;
		gap: 12px;
		font-size: 13px;
		line-height: 1;
		color: var(--text-2);
	}
	.lang a {
		padding: 6px 1px;
	}
	.lang a[aria-current] {
		color: var(--text);
	}
	.menu {
		display: none;
		align-items: center;
		gap: 12px;
		margin-left: auto;
		padding: 10px 0 10px 10px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 14.5px;
		cursor: pointer;
	}
	.bars {
		position: relative;
		width: 22px;
		height: 10px;
	}
	.bars i {
		position: absolute;
		left: 0;
		width: 100%;
		height: 1px;
		background: currentColor;
		transition:
			transform 0.35s cubic-bezier(0.2, 0.7, 0.2, 1),
			top 0.35s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.bars i:first-child {
		top: 1px;
	}
	.bars i:last-child {
		top: 8px;
	}
	.open .bars i:first-child {
		top: 4.5px;
		transform: rotate(22deg);
	}
	.open .bars i:last-child {
		top: 4.5px;
		transform: rotate(-22deg);
	}

	.sheet {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: none;
		flex-direction: column;
		padding: 104px var(--gutter) 34px;
		background: var(--ground);
		color: var(--text);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.3s ease,
			visibility 0s linear 0.3s;
	}
	.sheet.open {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 0.3s ease,
			visibility 0s;
	}
	.sheet ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.sheet li {
		border-bottom: 1px solid var(--rule);
		opacity: 0;
		transform: translateY(10px);
		transition:
			opacity 0.4s ease,
			transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.sheet.open li {
		opacity: 1;
		transform: none;
		transition-delay: calc(60ms + var(--i) * 32ms);
	}
	.sheet li a {
		display: block;
		padding: 15px 0;
		font-size: 27px;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}
	.sheet-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: auto;
		padding-top: 24px;
	}
	.sheet .lang {
		font-size: 14px;
	}
	.sheet .lang a {
		padding: 10px 2px;
	}

	@media (max-width: 1000px) {
		.bar {
			height: 64px;
		}
		.links,
		.side {
			display: none;
		}
		.menu {
			display: inline-flex;
		}
		.sheet {
			display: flex;
		}
	}
	@media (max-width: 1000px) and (max-height: 520px) {
		.bar {
			height: 52px;
		}
		.sheet {
			padding-top: 60px;
			overflow-y: auto;
		}
		.sheet ul {
			display: grid;
			grid-template-columns: 1fr 1fr;
			column-gap: 32px;
		}
		.sheet li a {
			padding: 9px 0;
			font-size: 19px;
		}
		.sheet-foot {
			padding-top: 14px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.bar,
		.sheet,
		.sheet li,
		.bars i {
			transition: none;
		}
	}
</style>
