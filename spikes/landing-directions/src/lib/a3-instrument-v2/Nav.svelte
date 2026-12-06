<script lang="ts">
	// Sticky 65px header: wordmark, centred menu, EN/KO and Join. Below 1080px the menu moves into a
	// sheet opened by a real button (Escape closes it and focus returns to the button).
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab, nav, join } from '#lib/content.js';

	let open = $state(false);
	let menuBtn: HTMLButtonElement | undefined = $state();
	let firstLink: HTMLAnchorElement | undefined = $state();

	function onKey(e: KeyboardEvent) {
		if (open && e.key === 'Escape') {
			open = false;
			menuBtn?.focus();
		}
	}

	// While the sheet is open: focus its first link and stop the page behind it from scrolling.
	$effect(() => {
		if (!open) return;
		firstLink?.focus();
		const root = document.documentElement;
		const prev = root.style.overflow;
		root.style.overflow = 'hidden';
		return () => {
			root.style.overflow = prev;
		};
	});
</script>

<svelte:window onkeydown={onKey} />

<header class="nav" class:open>
	<div class="row">
		<a class="wordmark" href="#top" aria-label="{lab.name} home"><Wordmark size="xs" /></a>
		<nav class="links" aria-label="Primary">
			<ul>
				{#each nav as item (item.id)}
					<li><a href="#{item.id}">{item.en}</a></li>
				{/each}
			</ul>
		</nav>
		<div class="end">
			<div class="lang" role="group" aria-label="Language">
				<a href="#top" aria-current="true">EN</a>
				<a href="#ko" hreflang="ko" lang="ko">KO</a>
			</div>
			<a class="join" href="#join">{join.en}</a>
			<button
				class="menu-btn"
				type="button"
				aria-expanded={open}
				aria-controls="a3v2-menu"
				aria-label={open ? 'Close menu' : 'Open menu'}
				bind:this={menuBtn}
				onclick={() => (open = !open)}
			>
				<span class="bars" aria-hidden="true"></span>
			</button>
		</div>
	</div>
	<div id="a3v2-menu" class="sheet" hidden={!open}>
		<nav aria-label="Primary (menu)">
			<ul>
				{#each nav as item, i (item.id)}
					<li>
						{#if i === 0}
							<a href="#{item.id}" bind:this={firstLink} onclick={() => (open = false)}>{item.en}</a>
						{:else}
							<a href="#{item.id}" onclick={() => (open = false)}>{item.en}</a>
						{/if}
					</li>
				{/each}
			</ul>
		</nav>
		<div class="sheet-end">
			<div class="lang" role="group" aria-label="Language">
				<a href="#top" aria-current="true">EN</a>
				<a href="#ko" hreflang="ko" lang="ko">KO</a>
			</div>
			<a class="join wide" href="#join" onclick={() => (open = false)}>{join.en} the lab</a>
		</div>
	</div>
</header>

<style>
	.nav {
		position: sticky;
		top: 0;
		z-index: 50;
		height: 65px;
		background: rgba(5, 8, 11, 0.9);
		backdrop-filter: blur(20px);
		-webkit-backdrop-filter: blur(20px);
		border-bottom: 1px solid var(--a-rule);
	}
	.row {
		box-sizing: border-box;
		height: 64px;
		max-width: 1546px;
		margin: 0 auto;
		padding: 0 64px;
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
	}
	/* The logo keeps the box of the line of type it took the place of, centred in the row. */
	.wordmark {
		justify-self: start;
		display: flex;
		align-items: center;
		height: 19px;
		color: var(--a-text);
		text-decoration: none;
	}
	.wordmark :global(svg) {
		height: var(--wordmark-xs);
	}
	.links ul {
		display: flex;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.links a {
		display: block;
		padding: 4px 12px;
		font: 400 14px/24px var(--a-sans);
		color: var(--a-secondary);
		text-decoration: none;
		border-radius: 48px;
		transition: color 0.15s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.links a:hover {
		color: var(--a-text);
	}
	.end {
		justify-self: end;
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.lang {
		display: flex;
		align-items: center;
		gap: 2px;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
	}
	.lang a {
		padding: 2px 6px;
		color: var(--a-muted);
		text-decoration: none;
		border-radius: 4px;
	}
	.lang a[aria-current='true'] {
		color: var(--a-text);
		background: rgba(255, 255, 255, 0.07);
	}
	.lang a:hover {
		color: var(--a-text);
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 32px;
		padding: 4px 12px;
		box-sizing: border-box;
		font: 500 14px/24px var(--a-sans);
		color: var(--a-canvas);
		background: var(--a-text);
		border-radius: 48px;
		text-decoration: none;
		box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.05);
		transition:
			background 0.15s cubic-bezier(0.4, 0, 0.2, 1),
			color 0.15s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.join:hover {
		background: #ffffff;
	}
	.menu-btn {
		display: none;
		width: 40px;
		height: 40px;
		margin-right: -8px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--a-text);
		border-radius: 8px;
		cursor: pointer;
	}
	.bars {
		position: relative;
		display: block;
		width: 18px;
		height: 8px;
		margin: 0 auto;
		border-top: 1.5px solid currentColor;
		border-bottom: 1.5px solid currentColor;
		box-sizing: border-box;
		transition: transform 0.2s ease;
	}
	.open .bars {
		height: 0;
		border-bottom: 0;
		transform: rotate(45deg);
	}
	.open .bars::after {
		content: '';
		position: absolute;
		left: 0;
		top: -1.5px;
		width: 18px;
		border-top: 1.5px solid currentColor;
		transform: rotate(-90deg);
	}
	.sheet {
		position: fixed;
		top: 65px;
		left: 0;
		right: 0;
		height: calc(100dvh - 65px);
		box-sizing: border-box;
		padding: 16px 16px 32px;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		background: rgba(5, 8, 11, 0.97);
		backdrop-filter: blur(20px);
		-webkit-backdrop-filter: blur(20px);
		overflow-y: auto;
	}
	.sheet[hidden] {
		display: none;
	}
	.sheet ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.sheet li {
		border-bottom: 1px solid var(--a-rule);
	}
	.sheet li a {
		display: block;
		padding: 14px 0;
		font: 400 24px/32px var(--a-sans);
		color: var(--a-text);
		text-decoration: none;
	}
	.sheet-end {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-top: 24px;
	}
	.join.wide {
		height: 36px;
		padding: 6px 16px;
	}
	@media (max-width: 1079px) {
		.row {
			grid-template-columns: 1fr auto;
			padding: 0 16px;
		}
		.links,
		.end > .lang {
			display: none;
		}
		.end {
			gap: 12px;
		}
		.menu-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
		}
	}
	@media (min-width: 1080px) {
		.sheet {
			display: none;
		}
	}
</style>
