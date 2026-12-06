<script lang="ts">
	// Fixed navigation in ink, straight on the haze (no bar, no panel). Below 1000px the links fold
	// into a Menu button that opens a full-screen sheet of fog.
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { join, nav } from '#lib/content.js';

	/** `away`: the stage has scrolled off; the bar slides out unless the menu is open or focused. */
	let { away = false }: { away?: boolean } = $props();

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

	// The sheet and the Menu button exist only below the breakpoint (see the media query in the
	// styles). Widening past it with the sheet open would leave the page locked with no way out.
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

<header class="bar" class:open class:away={away && !open}>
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
		<a class="join" href="#doors">{join.en}</a>
	</div>

	<button
		class="menu"
		type="button"
		aria-expanded={open}
		aria-controls="haze-menu"
		onclick={toggle}
		{@attach keepButton}
	>
		<span class="menu-label">{open ? 'Close' : 'Menu'}</span>
		<span class="bars" aria-hidden="true"><i></i><i></i></span>
	</button>
</header>

<div class="sheet" id="haze-menu" class:open inert={!open} {@attach keepSheet}>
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
		<a class="join" href="#doors" onclick={() => close()}>{join.en}</a>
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
	.bar {
		transition:
			transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1),
			opacity 0.35s ease;
	}
	.bar.away:not(:focus-within) {
		transform: translateY(-100%);
		opacity: 0;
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
		font-size: 20px;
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
		position: relative;
		display: block;
		padding: 8px 0;
		font-size: 14px;
		line-height: 1;
		letter-spacing: -0.005em;
	}
	.links a::after {
		content: '';
		position: absolute;
		inset: auto 0 2px;
		height: 1px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.35s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.links a:hover::after,
	.links a:focus-visible::after {
		transform: scaleX(1);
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
		font: 400 11px/1 var(--mono);
		letter-spacing: 0.1em;
		color: var(--ink-2);
	}
	.lang a {
		padding: 6px 1px;
	}
	.lang a[aria-current] {
		color: var(--ink);
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 36px;
		padding: 0 17px;
		border-radius: 999px;
		background: var(--ink);
		color: #f1f3f6;
		font-size: 14px;
		font-weight: 500;
		line-height: 1;
		transition: background-color 0.25s ease;
	}
	.join:hover {
		background: #2b333b;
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
		background: rgb(233 236 241 / 0.975);
		-webkit-backdrop-filter: blur(22px);
		backdrop-filter: blur(22px);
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
		font-size: 12px;
	}
	.sheet .lang a {
		padding: 10px 2px;
	}
	.sheet .join {
		height: 44px;
		padding: 0 22px;
		font-size: 15px;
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
	@media (prefers-reduced-motion: reduce) {
		.bar,
		.sheet,
		.sheet li,
		.bars i,
		.links a::after {
			transition: none;
		}
	}
</style>
