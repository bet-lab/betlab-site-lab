<script lang="ts">
	// Fixed navigation in pale light straight on the dark stage (no bar, no panel). Below 1000px the
	// links fold into a Menu button that opens a full-screen sheet of the stage's blue-black.
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { join, nav } from '#lib/content.js';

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
	const closeWhenWide: Attachment<HTMLElement> = () => {
		const wide = matchMedia('(min-width: 1001px)');
		const onChange = () => {
			if (wide.matches) open = false;
		};
		wide.addEventListener('change', onChange);
		return () => wide.removeEventListener('change', onChange);
	};
</script>

<svelte:window onkeydown={onKeydown} />

<header class="bar" class:open {@attach closeWhenWide}>
	<a class="wordmark" href="#top" aria-label="betlab, home" onclick={() => close()}>betlab</a>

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
			<a href="#top" lang="ko" aria-label="한국어">KO</a>
		</div>
		<a class="join" href="#a4-doors">{join.en}</a>
	</div>

	<button
		class="menu"
		type="button"
		aria-expanded={open}
		aria-controls="a4-menu"
		onclick={toggle}
		{@attach keepButton}
	>
		<span class="menu-label">{open ? 'Close' : 'Menu'}</span>
		<span class="bars" aria-hidden="true"><i></i><i></i></span>
	</button>
</header>

<div class="sheet" id="a4-menu" class:open inert={!open} {@attach keepSheet}>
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
			<a href="#top" lang="ko" aria-label="한국어" onclick={() => close()}>KO</a>
		</div>
		<a class="join" href="#a4-doors" onclick={() => close()}>{join.en}</a>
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
		color: var(--text);
		background: linear-gradient(to bottom, rgba(4, 16, 31, 0.8), rgba(4, 16, 31, 0));
		/* the fan of light can rise behind the links: a dark halo keeps them legible on it */
		text-shadow:
			0 0 10px rgba(4, 16, 31, 0.95),
			0 0 3px rgba(4, 16, 31, 0.9);
	}
	a {
		color: inherit;
		text-decoration: none;
	}
	a:focus-visible,
	button:focus-visible {
		outline: 1px solid var(--amber);
		outline-offset: 5px;
	}
	.wordmark {
		font-family: var(--display);
		font-stretch: 118%;
		font-size: 21px;
		font-weight: 400;
		letter-spacing: -0.01em;
		line-height: 1;
		text-transform: none;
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
		color: var(--text-2);
		transition: color 0.3s ease;
	}
	.links a::after {
		content: '';
		position: absolute;
		inset: auto 0 2px;
		height: 1px;
		background: var(--amber);
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.links a:hover,
	.links a:focus-visible {
		color: var(--text);
	}
	.links a:hover::after,
	.links a:focus-visible::after {
		transform: scaleX(1);
	}
	.side {
		display: flex;
		align-items: center;
		gap: 24px;
	}
	.lang {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 12px;
		font-weight: 500;
		letter-spacing: 0.04em;
		color: var(--text-3);
	}
	.lang a {
		padding: 6px 1px;
	}
	.lang a[aria-current] {
		color: var(--text);
		box-shadow: inset 0 -1px 0 var(--ice);
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 34px;
		padding: 0 16px;
		border: 1px solid rgba(232, 239, 245, 0.34);
		font-size: 14px;
		font-weight: 500;
		transition:
			border-color 0.3s ease,
			background-color 0.3s ease;
	}
	.join:hover,
	.join:focus-visible {
		border-color: var(--amber);
		background: rgba(228, 165, 86, 0.08);
	}
	.menu {
		display: none;
		align-items: center;
		gap: 12px;
		margin-left: auto;
		padding: 10px 0;
		border: 0;
		background: none;
		color: inherit;
		font: 500 14px/1 var(--sans);
		cursor: pointer;
	}
	.bars {
		position: relative;
		display: block;
		width: 20px;
		height: 8px;
	}
	.bars i {
		position: absolute;
		left: 0;
		right: 0;
		height: 1px;
		background: currentColor;
		transition: transform 0.35s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.bars i:first-child {
		top: 0;
	}
	.bars i:last-child {
		bottom: 0;
	}
	.open .bars i:first-child {
		transform: translateY(3.5px) rotate(45deg);
	}
	.open .bars i:last-child {
		transform: translateY(-3.5px) rotate(-45deg);
	}

	.sheet {
		position: fixed;
		inset: 0;
		z-index: 55;
		display: none;
		flex-direction: column;
		justify-content: space-between;
		padding: 112px var(--gutter) 40px;
		background: #04101f;
		color: var(--text);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.35s ease,
			visibility 0s linear 0.35s;
	}
	.sheet.open {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 0.35s ease,
			visibility 0s;
	}
	.sheet ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.sheet li {
		border-bottom: 1px solid rgba(166, 205, 225, 0.16);
		opacity: 0;
		transform: translateY(8px);
		transition:
			opacity 0.4s ease calc(var(--i) * 30ms),
			transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--i) * 30ms);
	}
	.sheet.open li {
		opacity: 1;
		transform: none;
	}
	.sheet li a {
		display: block;
		padding: 14px 0;
		font-family: var(--display);
		font-stretch: 112%;
		font-size: 26px;
		font-weight: 300;
		line-height: 1.1;
	}
	.sheet-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	@media (max-width: 1000px) {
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
	@media (max-height: 520px) {
		.bar {
			height: 56px;
		}
		.sheet {
			padding-top: 72px;
		}
		.sheet li a {
			padding: 8px 0;
			font-size: 20px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sheet,
		.sheet li,
		.bars i {
			transition: none;
		}
	}
</style>
