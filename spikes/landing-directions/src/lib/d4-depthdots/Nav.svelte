<script lang="ts">
	// Fixed navigation straight on the night (no bar, no glass): wordmark, the menu, EN/KO. Below
	// 1000px the links fold into a Menu button that opens a full-screen sheet in the stage's own dark.
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { nav } from '#lib/content.js';

	let open = $state(false);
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

	async function toggle() {
		open = !open;
		if (open) {
			await tick();
			sheet?.querySelector<HTMLElement>('a')?.focus();
		}
	}
	function close(returnFocus = false) {
		if (!open) return;
		open = false;
		if (returnFocus) button?.focus();
	}
	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') close(true);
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
	// would leave the page locked with nothing to close it: close it on the way.
	$effect(() => {
		const wide = matchMedia('(min-width: 1001px)');
		const onChange = () => {
			if (wide.matches) close();
		};
		wide.addEventListener('change', onChange);
		return () => wide.removeEventListener('change', onChange);
	});
</script>

<svelte:window onkeydown={onKeydown} />

<header class="bar" class:open>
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
			<a href="#top" aria-current="true" lang="en">EN</a>
			<span aria-hidden="true">/</span>
			<a href="#top" lang="ko" aria-label="한국어">KO</a>
		</div>
	</div>

	<button
		class="menu"
		type="button"
		aria-expanded={open}
		aria-controls="dots-menu"
		onclick={toggle}
		{@attach keepButton}
	>
		<span>{open ? 'Close' : 'Menu'}</span>
		<span class="bars" aria-hidden="true"><i></i><i></i></span>
	</button>
</header>

<div class="sheet" id="dots-menu" class:open inert={!open} {@attach keepSheet}>
	<nav aria-label="Menu">
		<ul>
			{#each nav as item, i (item.id)}
				<li style:--i={i}><a href="#top" onclick={() => close()}>{item.en}</a></li>
			{/each}
		</ul>
	</nav>
	<div class="sheet-foot">
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en" onclick={() => close()}>EN</a>
			<span aria-hidden="true">/</span>
			<a href="#top" lang="ko" aria-label="한국어" onclick={() => close()}>KO</a>
		</div>
	</div>
</div>

<style>
	.bar {
		position: fixed;
		inset: 0 0 auto;
		z-index: 60;
		display: flex;
		align-items: center;
		gap: 40px;
		height: 76px;
		padding: 0 var(--gutter);
		color: var(--ink);
	}
	/* Content scrolling under the bar (the still page) dims out beneath it; no glass, no panel. */
	.bar::before {
		content: '';
		position: absolute;
		inset: 0 0 -28px;
		z-index: -1;
		background: linear-gradient(rgb(2 9 27 / 0.82), rgb(2 9 27 / 0.55) 55%, rgb(2 9 27 / 0));
		pointer-events: none;
	}
	a {
		color: inherit;
		text-decoration: none;
	}
	a:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 4px;
	}
	/* The wordmark sits on the baseline of the line of type it took the place of, in that line's box. */
	.wordmark {
		font-family: var(--display);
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
		gap: 28px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.links a {
		position: relative;
		display: block;
		padding: 8px 0;
		font-size: 14px;
		line-height: 1;
		color: var(--ink-2);
		transition: color 0.25s ease;
	}
	.links a:hover,
	.links a:focus-visible {
		color: var(--ink);
	}
	.side {
		display: flex;
		align-items: center;
		gap: 22px;
	}
	.lang {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 12px;
		line-height: 1;
		color: var(--ink-2);
	}
	.lang a {
		padding: 6px 1px;
	}
	.lang a[aria-current] {
		color: var(--ink);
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
		font-size: 14px;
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
		height: 1.25px;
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
		background: rgb(2 9 27 / 0.97);
		color: var(--ink);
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
		font-family: var(--display);
		font-stretch: 112%;
		font-size: 26px;
		font-weight: 300;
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
		font-size: 13px;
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
	@media (max-height: 520px) and (orientation: landscape) {
		.bar {
			height: 52px;
		}
		.sheet {
			padding-top: 64px;
		}
		.sheet li a {
			padding: 8px 0;
			font-size: 20px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sheet,
		.sheet li,
		.bars i,
		.links a {
			transition: none;
		}
	}
</style>
