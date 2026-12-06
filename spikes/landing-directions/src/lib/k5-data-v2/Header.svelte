<script lang="ts">
	// Fixed utility strip: wordmark left, mono menu right, an outlined Join capsule. It flips to
	// ink on the light paper and amber sections. Below 900px the menu folds into a full-screen panel.
	import { tick } from 'svelte';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { nav, join } from '#lib/content.js';

	let { tone = 'dark' }: { tone?: 'dark' | 'light' | 'amber' } = $props();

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

<header class="bar" class:light={tone !== 'dark' && !open} class:amber={tone === 'amber' && !open}>
	<a class="wordmark" href="#top" aria-label="betlab, home"><Wordmark size="s" /></a>
	<p class="desc">Building energy, by data</p>
	<nav class="links" aria-label="Primary">
		<ul>
			{#each nav as item (item.id)}
				<li><a href="#{item.id}">{item.en}</a></li>
			{/each}
		</ul>
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en">EN</a><span aria-hidden="true">/</span><a href="#ko" lang="ko">KO</a>
		</div>
		<a class="join" href="#join">{join.en}</a>
	</nav>
	<button class="menu" bind:this={menuButton} aria-expanded={open} aria-controls="k5-menu" onclick={toggle}>
		<span class="bars" class:x={open} aria-hidden="true"><i></i><i></i></span>
		{open ? 'Close' : 'Menu'}
	</button>
</header>

<div id="k5-menu" class="panel" class:open bind:this={panel} inert={!open} aria-hidden={!open}>
	<nav aria-label="Primary (mobile)">
		<ol>
			{#each nav as item, i (item.id)}
				<li>
					<a href="#{item.id}" onclick={() => close(false)}><span>{String(i + 1).padStart(2, '0')}</span>{item.en}</a>
				</li>
			{/each}
		</ol>
	</nav>
	<div class="panel-foot">
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en">EN</a><span aria-hidden="true">/</span><a href="#ko" lang="ko">KO</a>
		</div>
		<a class="join" href="#join" onclick={() => close(false)}>{join.en}</a>
	</div>
</div>

<style>
	.bar {
		position: fixed;
		inset: 0 0 auto;
		z-index: 50;
		display: flex;
		align-items: center;
		gap: 28px;
		height: 64px;
		padding: 0 var(--k5-gutter);
		color: var(--k5-chalk);
		background: linear-gradient(rgba(13, 15, 16, 0.85), rgba(13, 15, 16, 0.55) 60%, rgba(13, 15, 16, 0));
		transition:
			color 0.3s,
			background 0.3s;
	}
	.bar.light {
		color: var(--k5-ink);
		background: linear-gradient(rgba(233, 229, 216, 0.94), rgba(233, 229, 216, 0.7) 60%, rgba(233, 229, 216, 0));
	}
	.bar.amber {
		background: linear-gradient(rgba(255, 176, 0, 0.94), rgba(255, 176, 0, 0.7) 60%, rgba(255, 176, 0, 0));
	}
	/* The logo keeps the box of the line of type it took the place of, centred in the bar. */
	.wordmark {
		display: flex;
		align-items: center;
		height: 21px;
		color: inherit;
		text-decoration: none;
	}
	.wordmark :global(svg) {
		height: var(--wordmark-s);
	}
	.desc {
		margin: 0;
		padding-left: 18px;
		border-left: 1px solid currentColor;
		font: 400 10.5px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		opacity: 0.62;
	}
	.links {
		margin-left: auto;
		display: flex;
		align-items: center;
		gap: 26px;
	}
	ul {
		display: flex;
		gap: 20px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	a {
		color: inherit;
	}
	.links ul a {
		font: 400 14px/1 var(--k5-sans);
		text-decoration: none;
		opacity: 0.82;
	}
	.links ul a:hover {
		opacity: 1;
	}
	.lang {
		font: 400 11px/1 var(--k5-mono);
		letter-spacing: 0.08em;
		text-decoration: none;
	}
	.links ul a:hover,
	.lang a:hover {
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	.lang {
		display: flex;
		gap: 6px;
		opacity: 0.85;
	}
	.lang a {
		text-decoration: none;
	}
	.lang a[aria-current='true'] {
		font-weight: 700;
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 34px;
		padding: 0 16px;
		border: 1px solid currentColor;
		border-radius: 999px;
		font: 500 13.5px/1 var(--k5-sans);
		text-decoration: none;
		transition:
			background 0.2s,
			color 0.2s;
	}
	.join:hover {
		background: var(--k5-amber);
		border-color: var(--k5-amber);
		color: var(--k5-ink);
	}
	.amber .join:hover {
		background: var(--k5-ink);
		border-color: var(--k5-ink);
		color: var(--k5-amber);
	}
	a:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--k5-amber);
		outline-offset: 3px;
	}
	.light a:focus-visible,
	.light button:focus-visible {
		outline-color: var(--k5-ink);
	}
	.menu {
		display: none;
		margin-left: auto;
		align-items: center;
		gap: 10px;
		height: 38px;
		padding: 0 16px;
		border: 1px solid currentColor;
		border-radius: 999px;
		background: transparent;
		color: inherit;
		font: 600 12px/1 var(--k5-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
	}
	.bars {
		display: grid;
		gap: 4px;
		width: 14px;
	}
	.bars i {
		display: block;
		height: 1.5px;
		background: currentColor;
		transition: transform 0.25s;
	}
	.bars.x i:first-child {
		transform: translateY(2.75px) rotate(45deg);
	}
	.bars.x i:last-child {
		transform: translateY(-2.75px) rotate(-45deg);
	}

	.panel {
		position: fixed;
		inset: 0;
		z-index: 45;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 96px var(--k5-gutter) 40px;
		background: var(--k5-ink);
		color: var(--k5-chalk);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.25s,
			visibility 0.25s;
	}
	.panel.open {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 0.25s,
			visibility 0s;
	}
	.panel ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.panel li a {
		display: flex;
		align-items: baseline;
		gap: 14px;
		padding: 8px 0;
		border-bottom: 1px solid var(--k5-rule);
		font: 400 34px/1.1 var(--k5-sans);
		letter-spacing: -0.015em;
		text-decoration: none;
	}
	.panel li a span {
		font: 500 11px/1 var(--k5-mono);
		color: var(--k5-mute);
	}
	.panel-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.panel .lang {
		font-size: 13px;
	}

	@media (max-width: 1180px) {
		.desc {
			display: none;
		}
	}
	@media (max-width: 900px) {
		.links {
			display: none;
		}
		.menu {
			display: inline-flex;
		}
		.bar {
			height: 60px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.panel,
		.bars i {
			transition: none;
		}
	}
</style>
