<script lang="ts">
	// Fixed header: a small isometric block mark + `betlab`, the agreed menu, EN/KO and Join.
	// Below 1100px the links fold into a Menu button that opens a full-width sheet.
	import { tick } from 'svelte';
	import { nav, join } from '#lib/content.js';

	let { dark = false }: { dark?: boolean } = $props();

	let open = $state(false);
	let menuButton: HTMLButtonElement | undefined = $state();
	let panel: HTMLElement | undefined = $state();

	async function toggle() {
		open = !open;
		if (open) {
			await tick();
			panel?.querySelector<HTMLElement>('a')?.focus();
		}
	}
	function close(returnFocus = true) {
		if (!open) return;
		open = false;
		if (returnFocus) menuButton?.focus();
	}
	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') close();
	}
</script>

<svelte:window onkeydown={onKeydown} />

<header class="bar" class:dark class:open>
	<a class="mark" href="#top" aria-label="betlab, home">
		<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
			<path d="M12 2.5 21 7.5 12 12.5 3 7.5Z" fill="currentColor" opacity="0.18" />
			<path d="M3 7.5v9l9 5v-9Z" fill="currentColor" opacity="0.55" />
			<path d="M21 7.5v9l-9 5v-9Z" fill="currentColor" />
			<path d="M12 2.5 21 7.5v9l-9 5-9-5v-9Z M3 7.5l9 5 9-5 M12 12.5v9" fill="none" stroke="currentColor" stroke-width="1" />
		</svg>
		<span>betlab</span>
	</a>

	<nav class="desktop" aria-label="Primary">
		<ul>
			{#each nav as item (item.id)}
				<li><a href="#{item.id}">{item.en}</a></li>
			{/each}
		</ul>
	</nav>
	<div class="right">
		<div class="lang desktop-only" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en">EN</a>
			<span lang="ko" title="Korean version comes with the full site" aria-disabled="true">KO</span>
		</div>
		<a class="join desktop-only" href="#join">{join.en}<span aria-hidden="true"> →</span></a>
		<button class="menu-button" bind:this={menuButton} aria-expanded={open} aria-controls="k1-menu" onclick={toggle}>
			<span class="ico" aria-hidden="true"><i></i><i></i></span>{open ? 'Close' : 'Menu'}
		</button>
	</div>
</header>

<div id="k1-menu" class="sheet" class:open bind:this={panel} inert={!open} aria-hidden={!open}>
	<nav aria-label="Primary (mobile)">
		<ul>
			{#each nav as item, i (item.id)}
				<li>
					<a href="#{item.id}" onclick={() => close(false)}><span>{String(i + 1).padStart(2, '0')}</span>{item.en}</a>
				</li>
			{/each}
		</ul>
	</nav>
	<div class="sheet-foot">
		<div class="lang" role="group" aria-label="Language (mobile)">
			<a href="#top" aria-current="true" lang="en" onclick={() => close(false)}>EN</a>
			<span lang="ko" aria-disabled="true">KO</span>
		</div>
		<a class="join" href="#join" onclick={() => close(false)}>{join.en}<span aria-hidden="true"> →</span></a>
	</div>
</div>

<style>
	.bar {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 50;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		height: 64px;
		padding: 0 var(--gutter);
		color: var(--ink);
		background: color-mix(in srgb, var(--paper) 80%, transparent);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
		border-bottom: 1px solid var(--line);
		transition:
			background 0.3s,
			color 0.3s,
			border-color 0.3s;
	}
	.bar.dark:not(.open) {
		color: var(--paper);
		background: color-mix(in srgb, var(--ink) 82%, transparent);
		border-bottom-color: rgba(237, 240, 235, 0.12);
	}
	.mark {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		color: inherit;
		text-decoration: none;
		font: 600 21px/1 var(--sans);
		letter-spacing: -0.04em;
	}
	.desktop ul {
		display: flex;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.desktop a {
		display: inline-block;
		padding: 8px 10px;
		color: inherit;
		text-decoration: none;
		font: 400 14px/1 var(--sans);
		letter-spacing: -0.01em;
	}
	.desktop a:hover {
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	.right {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.lang {
		display: flex;
		gap: 8px;
		font: 500 12px/1 var(--mono);
	}
	.lang a {
		color: inherit;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.lang span {
		opacity: 0.62;
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 38px;
		padding: 0 16px;
		background: var(--ink);
		color: var(--paper);
		text-decoration: none;
		font: 500 14px/1 var(--sans);
	}
	.bar.dark:not(.open) .join {
		background: var(--paper);
		color: var(--ink);
	}
	.menu-button {
		display: none;
		align-items: center;
		gap: 8px;
		height: 38px;
		padding: 0 14px;
		border: 1px solid currentColor;
		background: transparent;
		color: inherit;
		font: 500 14px/1 var(--sans);
		cursor: pointer;
	}
	.ico {
		display: grid;
		gap: 4px;
		width: 14px;
	}
	.ico i {
		display: block;
		height: 1.5px;
		background: currentColor;
		transition: transform 0.25s;
	}
	.open .ico i:first-child {
		transform: translateY(2.75px) rotate(45deg);
	}
	.open .ico i:last-child {
		transform: translateY(-2.75px) rotate(-45deg);
	}

	.sheet {
		position: fixed;
		inset: 64px 0 auto 0;
		z-index: 49;
		padding: 8px var(--gutter) 24px;
		background: var(--paper);
		border-bottom: 1px solid var(--ink);
		transform: translateY(-12px);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.25s,
			transform 0.25s,
			visibility 0s 0.25s;
	}
	.sheet.open {
		transform: none;
		opacity: 1;
		visibility: visible;
		transition:
			opacity 0.25s,
			transform 0.25s;
	}
	.sheet ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.sheet li a {
		display: flex;
		align-items: baseline;
		gap: 14px;
		padding: 13px 0;
		border-bottom: 1px solid var(--line);
		color: var(--ink);
		text-decoration: none;
		font: 400 26px/1.1 var(--sans);
		letter-spacing: -0.03em;
	}
	.sheet li span {
		font: 500 11px/1 var(--mono);
		color: var(--muted);
	}
	.sheet-foot {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-top: 20px;
	}

	@media (max-width: 1099px) {
		.desktop,
		.desktop-only {
			display: none;
		}
		.menu-button {
			display: inline-flex;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sheet,
		.sheet.open {
			transition: none;
		}
	}
</style>
