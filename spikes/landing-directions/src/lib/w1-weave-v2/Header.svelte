<script lang="ts">
	// Fixed header: lowercase serif wordmark at left, the menu, EN/KO and Join at right. White over
	// the opening photograph, ink on the wall, and a paper bar once the cloth fills the screen.
	// Below 1100px the menu folds into a full-screen sheet.
	import { tick } from 'svelte';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { nav, join } from '#lib/content.js';

	let { tone = 'photo' }: { tone?: 'photo' | 'wall' | 'paper' } = $props();

	let open = $state(false);
	let button: HTMLButtonElement | undefined = $state();
	let sheet: HTMLElement | undefined = $state();

	async function toggle() {
		open = !open;
		if (open) {
			await tick();
			sheet?.querySelector<HTMLElement>('a')?.focus();
		}
	}
	function close(focusButton = true) {
		if (!open) return;
		open = false;
		if (focusButton) button?.focus();
	}
	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') close();
	}
</script>

<svelte:window {onkeydown} />

<header class="bar tone-{open ? 'paper' : tone}">
	<a class="wordmark" href="#top" aria-label="betlab — home"><span class="wide"><Wordmark size="m" /></span><span class="narrow"><Wordmark size="s" /></span></a>
	<nav class="menu" aria-label="Primary">
		<ul>
			{#each nav as item (item.id)}
				<li><a href="#top">{item.en}</a></li>
			{/each}
		</ul>
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en">EN</a>
			<span aria-hidden="true">/</span>
			<a href="#top" lang="ko">KO</a>
		</div>
		<a class="join" href="#top">{join.en}</a>
	</nav>
	<button
		class="menu-button"
		bind:this={button}
		aria-expanded={open}
		aria-controls="w1-sheet"
		onclick={toggle}
	>
		<span class="bars" class:open aria-hidden="true"><i></i><i></i></span>
		{open ? 'Close' : 'Menu'}
	</button>
</header>

<div id="w1-sheet" class="sheet" class:open bind:this={sheet} inert={!open} aria-hidden={!open}>
	<nav aria-label="Primary (mobile)">
		<ul>
			{#each nav as item, i (item.id)}
				<li style:--i={i}>
					<a href="#top" onclick={() => close(false)}>{item.en}</a>
				</li>
			{/each}
		</ul>
	</nav>
	<div class="sheet-foot">
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en">EN</a>
			<span aria-hidden="true">/</span>
			<a href="#top" lang="ko">KO</a>
		</div>
		<a class="join" href="#top" onclick={() => close(false)}>{join.en}</a>
	</div>
</div>

<style>
	.bar {
		--fg: #fff;
		--rule: rgba(255, 255, 255, 0.7);
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 60;
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 72px;
		padding: 0 var(--w-margin, 80px);
		box-sizing: border-box;
		color: var(--fg);
		transition:
			color 0.35s ease,
			background-color 0.35s ease,
			box-shadow 0.35s ease;
	}
	.bar::before {
		content: '';
		position: absolute;
		inset: 0 0 -28px 0;
		z-index: -1;
		background: linear-gradient(180deg, rgba(20, 14, 8, 0.5), rgba(20, 14, 8, 0));
		opacity: 0;
		transition: opacity 0.35s ease;
		pointer-events: none;
	}
	.tone-photo::before {
		opacity: 1;
	}
	.tone-wall,
	.tone-paper {
		--fg: var(--w-ink);
		--rule: var(--w-ink);
	}
	.tone-paper {
		background: rgba(246, 242, 234, 0.96);
		box-shadow: 0 1px 0 rgba(35, 38, 47, 0.08);
	}
	/* The wordmark keeps the box and the baseline of the line of type it took the place of. */
	.wordmark {
		position: relative;
		display: flex;
		align-items: flex-end;
		box-sizing: border-box;
		height: 30px;
		padding-bottom: 10px;
		color: inherit;
		text-decoration: none;
	}
	/* One wordmark per size: the page is drawn for the height each is shown at, and the one that is
	   not shown measures nothing. */
	.wide,
	.narrow {
		display: contents;
	}
	.narrow {
		display: none;
	}
	.wide :global(svg) {
		height: var(--wordmark-m);
	}
	.narrow :global(svg) {
		height: var(--wordmark-s);
	}
	.menu {
		display: flex;
		align-items: center;
		gap: 30px;
		font: 400 14px/1 var(--w-sans);
	}
	.menu ul {
		display: flex;
		gap: 24px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	a {
		color: inherit;
		text-decoration: none;
	}
	.menu ul a,
	.lang a {
		position: relative;
		padding: 6px 0;
	}
	.menu ul a::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 1px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.25s cubic-bezier(0.2, 0.7, 0.1, 1);
	}
	.menu ul a:hover::after {
		transform: scaleX(1);
	}
	.lang {
		display: flex;
		gap: 6px;
		align-items: center;
		font: 400 12px/1 var(--w-sans);
		letter-spacing: 0.04em;
	}
	.lang a:not([aria-current]) {
		opacity: 0.6;
	}
	.lang span {
		opacity: 0.4;
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 36px;
		padding: 0 16px;
		border: 1px solid var(--rule);
		font: 500 13.5px/1 var(--w-sans);
		transition:
			background-color 0.2s ease,
			color 0.2s ease;
	}
	.join:hover {
		background: var(--fg);
		color: var(--w-paper);
	}
	.tone-photo .join:hover {
		color: #1d1a16;
	}
	a:focus-visible,
	button:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 3px;
	}
	.menu-button {
		display: none;
		align-items: center;
		gap: 10px;
		height: 38px;
		padding: 0 14px;
		border: 1px solid var(--rule);
		background: transparent;
		color: inherit;
		font: 500 13.5px/1 var(--w-sans);
		cursor: pointer;
	}
	.bars {
		position: relative;
		width: 16px;
		height: 8px;
	}
	.bars i {
		position: absolute;
		left: 0;
		right: 0;
		height: 1.5px;
		background: currentColor;
		transition: transform 0.3s ease;
	}
	.bars i:first-child {
		top: 0;
	}
	.bars i:last-child {
		bottom: 0;
	}
	.bars.open i:first-child {
		transform: translateY(3.25px) rotate(45deg);
	}
	.bars.open i:last-child {
		transform: translateY(-3.25px) rotate(-45deg);
	}
	.sheet {
		position: fixed;
		inset: 0;
		z-index: 55;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 96px 20px 28px;
		box-sizing: border-box;
		background: var(--w-wall);
		color: var(--w-ink);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.3s ease,
			visibility 0s linear 0.3s;
	}
	.sheet.open {
		opacity: 1;
		visibility: visible;
		transition: opacity 0.3s ease;
	}
	.sheet ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.sheet li {
		border-bottom: 1px solid rgba(35, 38, 47, 0.12);
		transform: translateY(10px);
		opacity: 0;
		transition:
			transform 0.45s cubic-bezier(0.2, 0.7, 0.1, 1),
			opacity 0.45s ease;
		transition-delay: calc(var(--i) * 35ms);
	}
	.sheet.open li {
		transform: none;
		opacity: 1;
	}
	.sheet li a {
		display: block;
		padding: 14px 0 12px;
		font: 400 30px/1.1 var(--w-serif);
		font-optical-sizing: auto;
		letter-spacing: -0.01em;
	}
	.sheet-foot {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.sheet-foot .join {
		border-color: var(--w-ink);
	}

	@media (max-width: 1099px) {
		.menu {
			display: none;
		}
		.menu-button {
			display: inline-flex;
		}
		.bar {
			height: 60px;
			padding: 0 16px;
		}
		.wordmark {
			height: 27px;
			padding-bottom: 8px;
		}
		.wide {
			display: none;
		}
		.narrow {
			display: contents;
		}
	}
</style>
