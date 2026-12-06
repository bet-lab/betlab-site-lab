<script lang="ts">
	// Fixed navigation: plain lowercase wordmark, the agreed menu, language switch and Join.
	// It reads in ink over the grey stage and in white over the dark closing section.
	import { tick } from 'svelte';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { join, nav } from '#lib/content.js';

	let { dark = false }: { dark?: boolean } = $props();

	let open = $state(false);
	let button: HTMLButtonElement | undefined = $state();
	let sheet: HTMLElement | undefined = $state();

	/** Only Research and Join have a target on this study; the rest stay on the page. */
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
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape') close();
	}}
/>

<header class="nav" class:dark={dark && !open} class:open>
	<a class="mark" href="#top" aria-label="betlab, home"><Wordmark size="xs" /></a>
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
		<a class="join" href="#join">{join.en}</a>
		<button class="menu" bind:this={button} aria-expanded={open} aria-controls="o1-menu" onclick={toggle}>
			<span class="bars" aria-hidden="true"><i></i><i></i></span>
			<span>{open ? 'Close' : 'Menu'}</span>
		</button>
	</div>
</header>

<div id="o1-menu" class="sheet" class:open bind:this={sheet} inert={!open}>
	<nav aria-label="Primary, mobile">
		{#each nav as item, i (item.id)}
			<a href={target(item.id)} style:--i={i} onclick={() => close(false)}>
				<span class="n">{String(i + 1).padStart(2, '0')}</span>{item.en}
			</a>
		{/each}
	</nav>
	<div class="foot">
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en" onclick={() => close(false)}>EN</a>
			<a href="#top" lang="ko" onclick={() => close(false)}>KO</a>
		</div>
		<a class="join" href="#join" onclick={() => close(false)}>{join.en}</a>
	</div>
</div>

<style>
	.nav {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 60;
		height: 64px;
		padding: 0 var(--o1-gut);
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		color: var(--o1-ink);
		transition: color 0.35s ease;
	}
	/* Over the dark closing section a short scrim keeps the menu clear of the text scrolling under it. */
	.nav::before {
		content: '';
		position: absolute;
		inset: 0 0 -28px 0;
		z-index: -1;
		background: linear-gradient(var(--o1-night) 45%, rgba(19, 20, 22, 0));
		opacity: 0;
		transition: opacity 0.35s ease;
		pointer-events: none;
	}
	.nav.dark::before {
		opacity: 1;
	}
	.nav.dark {
		color: #f3f3f1;
	}
	a {
		color: inherit;
		text-decoration: none;
	}
	/* The wordmark keeps the box and the baseline of the line of type it took the place of. */
	.mark {
		justify-self: start;
		display: flex;
		align-items: flex-end;
		box-sizing: border-box;
		height: 35px;
		padding: 8px 0 10px;
	}
	.mark :global(svg) {
		height: var(--wordmark-xs);
	}
	.links {
		display: flex;
		gap: clamp(16px, 2vw, 30px);
		font-size: 13.5px;
		letter-spacing: -0.003em;
	}
	.links a {
		position: relative;
		padding: 8px 0;
		opacity: 0.78;
		transition: opacity 0.2s;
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
	.links a:hover,
	.links a:focus-visible {
		opacity: 1;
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
		gap: 10px;
		font-family: var(--o1-mono);
		font-size: 11px;
		letter-spacing: 0.06em;
	}
	.lang a {
		padding: 8px 0;
		opacity: 0.68;
	}
	.lang a[aria-current] {
		opacity: 1;
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 34px;
		padding: 0 16px;
		border-radius: 999px;
		background: var(--o1-ink);
		color: #f3f3f1;
		font-size: 13.5px;
		transition: background 0.35s, color 0.35s, transform 0.25s;
	}
	.nav.dark .join {
		background: #f3f3f1;
		color: var(--o1-ink);
	}
	.join:hover {
		transform: translateY(-1px);
	}
	.menu {
		display: none;
		align-items: center;
		gap: 9px;
		height: 40px;
		padding: 0 2px 0 8px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 14px;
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
		/* the bottom padding keeps the row clear of the fixed study badge */
		padding: 96px var(--o1-gut) 52px;
		background: var(--o1-stage);
		color: var(--o1-ink);
		opacity: 0;
		visibility: hidden;
		transition: opacity 0.3s ease, visibility 0s 0.3s;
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
		display: flex;
		align-items: baseline;
		gap: 16px;
		padding: 13px 0;
		border-top: 1px solid var(--o1-line);
		font-size: 26px;
		letter-spacing: -0.02em;
		opacity: 0;
		transform: translateY(10px);
		transition: opacity 0.4s, transform 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
		transition-delay: calc(var(--i) * 35ms + 60ms);
	}
	.sheet.open nav a {
		opacity: 1;
		transform: none;
	}
	.sheet .n {
		font-family: var(--o1-mono);
		font-size: 11px;
		letter-spacing: 0.06em;
		color: var(--o1-ink-2);
	}
	.foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.foot .lang {
		font-size: 12px;
		gap: 16px;
	}

	@media (max-width: 1040px) {
		.nav {
			grid-template-columns: 1fr auto;
		}
		.links,
		.side > .lang,
		.side > .join {
			display: none;
		}
		.menu {
			display: inline-flex;
		}
		.sheet {
			display: flex;
		}
	}
</style>
