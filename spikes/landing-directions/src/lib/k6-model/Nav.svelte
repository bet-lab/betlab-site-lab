<script lang="ts">
	// Fixed navigation: lowercase wordmark, the agreed menu and the language switch. It reads in ink
	// over the pale backdrop and in white while the opened lens covers the screen (the stage sets
	// `data-nav-lit` and `--k6-nav-o` on the page root).
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab, nav } from '#lib/content.js';

	let open = $state(false);
	let button: HTMLButtonElement | undefined = $state();
	let sheet: HTMLElement | undefined = $state();

	/** Only Research has a target on this page; the rest stay where they are. */
	const target = (id: string) => (id === 'research' ? '#research' : '#top');

	async function toggle() {
		open = !open;
		if (open) {
			await tick();
			sheet?.querySelector<HTMLElement>('a')?.focus();
		}
	}
	function close(refocus = true) {
		if (!open) return;
		open = false;
		if (refocus) button?.focus();
	}

	/** The sheet only exists on narrow screens: widening the window closes it and frees the scroll. */
	const narrow: Attachment<HTMLElement> = () => {
		const mq = matchMedia('(min-width: 1041px)');
		const on = () => {
			if (mq.matches) close(false);
		};
		mq.addEventListener('change', on);
		return () => mq.removeEventListener('change', on);
	};

	$effect(() => {
		// the page behind the open sheet does not scroll
		document.documentElement.style.overflow = open ? 'hidden' : '';
		return () => {
			document.documentElement.style.overflow = '';
		};
	});
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape') close();
	}}
/>

<header class="nav" class:open {@attach narrow}>
	<a class="mark" href="#top" aria-label="{lab.name}, home"><Wordmark size="s" /></a>
	<nav class="links" aria-label="Primary">
		{#each nav as item (item.id)}
			<a href={target(item.id)}>{item.en}</a>
		{/each}
	</nav>
	<div class="side">
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en">EN</a>
			<a href="#top" lang="ko">KO</a>
		</div>
		<button class="menu" bind:this={button} aria-expanded={open} aria-controls="k6-menu" onclick={toggle}>
			<span class="bars" aria-hidden="true"><i></i><i></i></span>
			<span>{open ? 'Close' : 'Menu'}</span>
		</button>
	</div>
</header>

<div id="k6-menu" class="sheet" class:open bind:this={sheet} inert={!open}>
	<nav aria-label="Primary, mobile">
		{#each nav as item, i (item.id)}
			<a href={target(item.id)} style:--i={i} onclick={() => close(false)}>{item.en}</a>
		{/each}
	</nav>
	<div class="foot">
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en" onclick={() => close(false)}>EN</a>
			<a href="#top" lang="ko" onclick={() => close(false)}>KO</a>
		</div>
	</div>
</div>

<style>
	.nav {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 60;
		height: 64px;
		padding: 0 var(--k6-gut);
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		color: var(--k6-ink);
		opacity: var(--k6-nav-o, 1);
	}
	:global(.k6[data-nav-lit]) .nav:not(.open) {
		color: var(--k6-light);
	}
	.nav.open {
		opacity: 1;
	}
	/* a band of paper behind the bar once pictures scroll under it: after the stage lets go, and
	   all the way through the still composition */
	:global(.k6[data-nav-band]) .nav,
	:global(.k6[data-still]) .nav {
		background: var(--k6-paper);
	}
	a {
		color: inherit;
		text-decoration: none;
	}
	.mark {
		justify-self: start;
		padding: 8px 0;
		/* The logo keeps the box of the line of type it took the place of, centred in the bar. */
		display: flex;
		align-items: center;
		height: 20px;
	}
	.mark :global(svg) {
		height: var(--wordmark-s);
	}
	.links {
		display: flex;
		gap: clamp(16px, 2vw, 30px);
		font-size: 14px;
	}
	.links a {
		position: relative;
		padding: 8px 0;
	}
	.links a::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 3px;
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
		justify-self: end;
		display: flex;
		align-items: center;
		gap: 18px;
	}
	.lang {
		display: flex;
		gap: 14px;
		font-family: var(--k6-engraved);
		font-stretch: 82%;
		font-size: 14px;
		font-weight: 500;
		letter-spacing: 0.02em;
	}
	.lang a {
		padding: 8px 0;
		color: var(--k6-ink-2);
	}
	.lang a[aria-current] {
		color: inherit;
	}
	:global(.k6[data-nav-lit]) .nav:not(.open) .lang a:not([aria-current]) {
		color: var(--k6-light-2);
	}
	.menu {
		display: none;
		align-items: center;
		gap: 9px;
		height: 44px;
		padding: 0 2px 0 8px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 15px;
		cursor: pointer;
	}
	.bars {
		display: grid;
		gap: 5px;
		width: 18px;
	}
	.bars i {
		height: 1.25px;
		background: currentColor;
		transition: transform 0.3s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.nav.open .bars i:first-child {
		transform: translateY(3.1px) rotate(45deg);
	}
	.nav.open .bars i:last-child {
		transform: translateY(-3.1px) rotate(-45deg);
	}
	:is(a, button):focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 3px;
	}

	.sheet {
		position: fixed;
		inset: 0;
		z-index: 55;
		display: none;
		flex-direction: column;
		justify-content: space-between;
		padding: 92px var(--k6-gut) 28px;
		background: var(--k6-paper);
		color: var(--k6-ink);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.3s ease,
			visibility 0s 0.3s;
	}
	.sheet.open {
		opacity: 1;
		visibility: visible;
		transition: opacity 0.3s ease;
	}
	.sheet nav {
		display: grid;
	}
	.sheet nav a {
		padding: 12px 0;
		border-top: 1px solid var(--k6-line);
		font-size: 26px;
		letter-spacing: -0.022em;
		opacity: 0;
		transform: translateY(10px);
		transition:
			opacity 0.4s,
			transform 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
		transition-delay: calc(var(--i) * 35ms + 60ms);
	}
	.sheet.open nav a {
		opacity: 1;
		transform: none;
	}
	.foot {
		display: flex;
		align-items: center;
		padding-top: 14px;
		border-top: 1px solid var(--k6-line);
	}
	.foot .lang {
		gap: 18px;
		font-size: 15px;
	}

	@media (max-width: 1040px) {
		.nav {
			grid-template-columns: 1fr auto;
		}
		.links,
		.side > .lang {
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
		/* a phone held sideways: the sheet's rows fit in two columns */
		.sheet {
			padding-top: 70px;
		}
		.sheet nav {
			grid-template-columns: 1fr 1fr;
			column-gap: 28px;
		}
		.sheet nav a {
			padding: 7px 0;
			font-size: 19px;
		}
	}
</style>
