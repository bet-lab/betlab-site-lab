<script lang="ts">
	// Minimal header: wordmark left, Menu and an outlined Join right. No bar; it inverts to ink
	// over the light papers chapter. The menu is a full-width sheet with the agreed menu.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { join, nav } from '#lib/content.js';

	let { light = false, solid = false }: { light?: boolean; solid?: boolean } = $props();

	let open = $state(false);
	let menuButton: HTMLButtonElement | undefined = $state();
	let firstLink: HTMLAnchorElement | undefined = $state();

	function toggle() {
		open = !open;
		if (open) queueMicrotask(() => firstLink?.focus());
	}
	function close(returnFocus = false) {
		open = false;
		if (returnFocus) menuButton?.focus();
	}
	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) close(true);
	}
</script>

<svelte:window {onkeydown} />

<header class="nav" class:light={light && !open} class:solid={solid && !open} class:open>
	<div class="bar">
		<a class="mark" href="#top" aria-label="betlab, home"><Wordmark size="s" /></a>
		<div class="end">
			<button
				bind:this={menuButton}
				class="menu-btn"
				type="button"
				aria-expanded={open}
				aria-controls="l1-menu"
				onclick={toggle}>{open ? 'Close' : 'Menu'}</button
			>
			<a class="join" href="#join">{join.en}</a>
		</div>
	</div>
	<div id="l1-menu" class="sheet" hidden={!open}>
		<nav aria-label="Menu">
			<ol>
				{#each nav as item, i (item.id)}
					<li>
						<span class="n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
						{#if i === 0}
							<a bind:this={firstLink} href="#{item.id}" onclick={() => close()}>{item.en}</a>
						{:else}
							<a href="#{item.id}" onclick={() => close()}>{item.en}</a>
						{/if}
					</li>
				{/each}
			</ol>
		</nav>
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true">EN</a>
			<a href="#top" lang="ko" hreflang="ko">KO</a>
		</div>
	</div>
</header>

<style>
	.nav {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 60;
		color: var(--text);
		transition: color 0.35s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.nav.light {
		color: var(--ink);
	}
	.bar {
		position: relative;
		z-index: 2;
		transition:
			background-color 0.35s cubic-bezier(0.4, 0, 0.2, 1),
			padding 0.35s cubic-bezier(0.4, 0, 0.2, 1);
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 26px var(--gutter);
	}
	/* once the opening has passed, the header sits on a quiet flat bar so it never reads over text */
	.solid .bar {
		background: rgba(11, 12, 13, 0.84);
		-webkit-backdrop-filter: blur(14px);
		backdrop-filter: blur(14px);
		padding-top: 16px;
		padding-bottom: 16px;
	}
	.solid.light .bar {
		background: rgba(222, 220, 213, 0.88);
	}
	.mark {
		display: inline-flex;
		align-items: center;
		height: 21px;
		color: inherit;
		text-decoration: none;
	}
	.mark :global(svg) {
		height: var(--wordmark-s);
	}
	.end {
		display: flex;
		align-items: center;
		gap: 22px;
	}
	.menu-btn {
		appearance: none;
		background: none;
		border: 0;
		padding: 6px 0;
		color: inherit;
		font: 300 17px/1 var(--sans);
		cursor: pointer;
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 36px;
		padding: 0 20px;
		border: 1px solid currentColor;
		border-radius: 999px;
		color: inherit;
		text-decoration: none;
		font: 300 16px/1 var(--sans);
		transition:
			background-color 0.3s cubic-bezier(0.4, 0, 0.2, 1),
			color 0.3s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.join:hover {
		background: var(--text);
		color: var(--stage);
		border-color: var(--text);
	}
	.light .join:hover {
		background: var(--ink);
		color: var(--paper);
		border-color: var(--ink);
	}
	a:focus-visible,
	button:focus-visible {
		outline: 1px solid currentColor;
		outline-offset: 4px;
	}
	.sheet {
		position: fixed;
		inset: 0;
		z-index: 1;
		background: rgba(11, 12, 13, 0.97);
		padding: 120px var(--gutter) 48px;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
	}
	.sheet[hidden] {
		display: none;
	}
	.sheet ol {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--rule);
	}
	.sheet li {
		display: flex;
		align-items: baseline;
		gap: 24px;
		border-bottom: 1px solid var(--rule);
	}
	.sheet .n {
		font: 400 12px/1 var(--mono);
		color: var(--muted);
		width: 24px;
	}
	.sheet li a {
		flex: 1;
		padding: 14px 0;
		color: var(--text);
		text-decoration: none;
		font: 300 34px/1.15 var(--sans);
		letter-spacing: -0.03em;
	}
	.sheet li a:hover {
		color: var(--muted);
	}
	.lang {
		display: flex;
		gap: 16px;
		font: 400 13px/1 var(--mono);
	}
	.lang a {
		color: var(--muted);
		text-decoration: none;
	}
	.lang a[aria-current='true'] {
		color: var(--text);
	}
	@media (max-width: 720px) {
		.bar {
			padding: 18px var(--gutter);
		}
		.solid .bar {
			padding-top: 12px;
			padding-bottom: 12px;
		}
		.end {
			gap: 16px;
		}
		.join {
			height: 32px;
			padding: 0 16px;
			font-size: 15px;
		}
		.sheet {
			padding-top: 88px;
		}
		.sheet li a {
			font-size: 26px;
			padding: 12px 0;
		}
	}
</style>
