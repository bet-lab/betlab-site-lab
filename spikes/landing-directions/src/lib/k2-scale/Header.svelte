<script lang="ts">
	// Fixed header: wordmark at left, square-cornered tabs at right. Below 1000px the tabs fold
	// into a Menu button that opens a full panel. Colours flip when the light body is underneath.
	import { tick } from 'svelte';
	import { nav, join } from '#lib/content.js';

	let { onLight = false, solid = false }: { onLight?: boolean; solid?: boolean } = $props();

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

<header class="bar" class:on-light={onLight && !open} class:solid={solid && !onLight && !open}>
	<a class="wordmark" href="#top" aria-label="betlab — home">betlab</a>

	<nav class="desktop" aria-label="Primary">
		<ul>
			{#each nav as item (item.id)}
				<li><a href="#{item.id}">{item.en}</a></li>
			{/each}
		</ul>
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en">EN</a>
			<a href="#top" lang="ko">KO</a>
		</div>
		<a class="join" href="#join">{join.en}</a>
	</nav>

	<button
		class="menu-button"
		bind:this={menuButton}
		aria-expanded={open}
		aria-controls="k2-menu"
		onclick={toggle}
	>
		{open ? 'Close' : 'Menu'}
	</button>
</header>

<div id="k2-menu" class="panel" class:open bind:this={panel} inert={!open} aria-hidden={!open}>
	<nav aria-label="Primary (mobile)">
		<ul>
			{#each nav as item, i (item.id)}
				<li>
					<a href="#{item.id}" onclick={() => close(false)}>
						<span class="idx">{String(i + 1).padStart(2, '0')}</span>{item.en}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
	<div class="panel-foot">
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en">EN</a>
			<a href="#top" lang="ko">KO</a>
		</div>
		<a class="join" href="#join" onclick={() => close(false)}>{join.en} ↗</a>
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
		padding: 20px var(--gutter) 0;
		color: var(--bone);
		pointer-events: none;
		transition: color 0.25s;
	}
	.bar > * {
		pointer-events: auto;
	}
	.bar::before {
		content: '';
		position: absolute;
		inset: 0 0 -14px 0;
		z-index: -1;
		background: rgba(240, 232, 216, 0.94);
		border-bottom: 1px solid rgba(20, 32, 39, 0.14);
		opacity: 0;
		transition: opacity 0.25s;
		pointer-events: none;
	}
	.bar.on-light {
		color: var(--bone-ink);
	}
	.bar.on-light::before {
		opacity: 1;
	}
	.bar.solid::before {
		opacity: 1;
		background: rgba(13, 20, 23, 0.94);
		border-bottom-color: rgba(240, 232, 216, 0.12);
	}
	a {
		color: inherit;
		text-decoration: none;
	}
	a:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--heat);
		outline-offset: 3px;
	}
	.wordmark {
		font-family: var(--display);
		font-variation-settings: 'wdth' 125;
		font-weight: 650;
		font-size: 22px;
		letter-spacing: -0.03em;
	}
	.desktop {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	ul {
		display: flex;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.desktop li a,
	.lang a {
		display: inline-flex;
		align-items: center;
		height: 28px;
		padding: 0 9px;
		border: 1px solid transparent;
		font-family: var(--mono);
		font-size: 11.5px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.desktop li a:hover {
		border-color: currentColor;
	}
	.lang {
		display: flex;
		border: 1px solid currentColor;
	}
	.lang a {
		height: 26px;
		padding: 0 7px;
		opacity: 0.66;
	}
	.lang a[aria-current='true'] {
		opacity: 1;
		font-weight: 600;
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 30px;
		padding: 0 14px;
		background: var(--bone);
		color: var(--bone-ink);
		font-family: var(--mono);
		font-size: 11.5px;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}
	.on-light .join {
		background: var(--bone-ink);
		color: var(--bone);
	}
	.menu-button {
		display: none;
		height: 34px;
		padding: 0 14px;
		border: 1px solid currentColor;
		background: transparent;
		color: inherit;
		font-family: var(--mono);
		font-size: 12px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
		border-radius: 0;
	}
	.panel {
		position: fixed;
		inset: 0;
		z-index: 45;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 96px var(--gutter) 40px;
		background: var(--ink);
		color: var(--bone);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.2s,
			visibility 0s 0.2s;
	}
	.panel.open {
		opacity: 1;
		visibility: visible;
		transition: opacity 0.2s;
	}
	.panel ul {
		flex-direction: column;
		gap: 0;
	}
	.panel li a {
		display: flex;
		align-items: baseline;
		gap: 14px;
		padding: 10px 0;
		border-bottom: 1px solid var(--line);
		font-family: var(--display);
		font-variation-settings: 'wdth' 112;
		font-weight: 520;
		font-size: 34px;
		letter-spacing: -0.02em;
	}
	.idx {
		font-family: var(--mono);
		font-size: 11px;
		color: rgba(240, 232, 216, 0.6);
	}
	.panel-foot {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	@media (max-width: 999px) {
		.desktop {
			display: none;
		}
		.menu-button {
			display: inline-flex;
			align-items: center;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.panel,
		.bar {
			transition: none;
		}
	}
</style>
