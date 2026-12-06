<script lang="ts">
	// P1 navigation: a paper bar with a plain lowercase wordmark, the agreed menu, EN/KO and Join.
	// Under 760px the menu folds into a full-height paper sheet that opens and closes (Esc too).
	import { tick } from 'svelte';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { nav, join } from '#lib/content.js';

	let open = $state(false);
	let toggle: HTMLButtonElement | undefined = $state();
	let first: HTMLAnchorElement | undefined = $state();

	const target = (id: string) => (id === 'research' ? '#doors' : '#top');

	async function setOpen(v: boolean) {
		open = v;
		document.documentElement.classList.toggle('p1-menu-open', v);
		await tick();
		if (v) first?.focus();
		else toggle?.focus();
	}

	function onKey(e: KeyboardEvent) {
		if (open && e.key === 'Escape') setOpen(false);
	}

	// The Menu button exists only below the breakpoint (see the media query in the styles). Widening
	// past it with the sheet open would leave the page locked with no button to close it.
	$effect(() => {
		const wide = matchMedia('(min-width: 960px)');
		const onChange = () => {
			if (wide.matches && open) {
				open = false;
				document.documentElement.classList.remove('p1-menu-open');
			}
		};
		wide.addEventListener('change', onChange);
		return () => wide.removeEventListener('change', onChange);
	});
</script>

<svelte:window onkeydown={onKey} />

<header class="nav" class:open>
	<a class="mark" href="#top" aria-label="betlab, top of page"><Wordmark size="s" /></a>

	<nav class="menu" aria-label="Main">
		<ul>
			{#each nav as item (item.id)}
				<li><a href={target(item.id)}>{item.en}</a></li>
			{/each}
		</ul>
	</nav>

	<div class="end">
		<p class="lang" aria-label="Language">
			<a href="#top" aria-current="true">EN</a><span class="div" aria-hidden="true"></span><a href="#top" lang="ko">KO</a>
		</p>
		<a class="join" href="#doors">{join.en}</a>
		<button
			class="toggle"
			type="button"
			aria-expanded={open}
			aria-controls="p1-sheet-menu"
			bind:this={toggle}
			onclick={() => setOpen(!open)}
		>
			<span class="label">{open ? 'Close' : 'Menu'}</span>
			<span class="bars" aria-hidden="true"><i></i><i></i></span>
		</button>
	</div>
</header>

{#if open}
	<div class="sheet" id="p1-sheet-menu" role="dialog" aria-modal="true" aria-label="Menu">
		<ul>
			{#each nav as item, i (item.id)}
				<li style:--i={i}>
					{#if i === 0}
						<a bind:this={first} href={target(item.id)} onclick={() => setOpen(false)}>{item.en}</a>
					{:else}
						<a href={target(item.id)} onclick={() => setOpen(false)}>{item.en}</a>
					{/if}
				</li>
			{/each}
		</ul>
		<div class="sheet-end">
			<p class="lang"><a href="#top" aria-current="true">EN</a><span class="div" aria-hidden="true"></span><a href="#top" lang="ko">KO</a></p>
			<a class="join" href="#doors" onclick={() => setOpen(false)}>{join.en}</a>
		</div>
	</div>
{/if}

<style>
	.nav {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 50;
		height: 72px;
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		padding: 0 40px;
		background: var(--paper);
		box-shadow: 0 1px 0 var(--rule);
		color: var(--ink);
	}
	/* The wordmark keeps the box and the baseline of the line of type it took the place of. */
	.mark {
		justify-self: start;
		display: flex;
		align-items: flex-end;
		box-sizing: border-box;
		height: 34px;
		padding: 6px 2px 10px;
		color: var(--ink);
		text-decoration: none;
	}
	.mark :global(svg) {
		height: var(--wordmark-s);
	}
	.menu ul {
		display: flex;
		gap: 30px;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.menu a,
	.lang a {
		color: var(--ink);
		text-decoration: none;
		font-size: 14px;
		letter-spacing: 0.005em;
		padding: 6px 0;
		background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat;
		transition: background-size 0.35s cubic-bezier(0.2, 0.7, 0.1, 1);
	}
	.menu a:hover,
	.lang a:hover {
		background-size: 100% 1px;
	}
	.end {
		justify-self: end;
		display: flex;
		align-items: center;
		gap: 22px;
	}
	.lang {
		display: flex;
		align-items: center;
		gap: 9px;
		margin: 0;
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.08em;
		color: var(--muted);
	}
	.lang a {
		font-size: 11px;
		color: var(--muted);
	}
	.lang a[aria-current='true'] {
		color: var(--ink);
	}
	.div {
		width: 1px;
		height: 10px;
		background: var(--rule);
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 36px;
		padding: 0 16px;
		background: var(--ink);
		color: var(--paper);
		text-decoration: none;
		font-size: 14px;
		letter-spacing: 0.01em;
		transition: background-color 0.25s;
	}
	.join:hover {
		background: #3a3b40;
	}
	.toggle {
		display: none;
		align-items: center;
		gap: 10px;
		height: 40px;
		padding: 0 2px;
		border: 0;
		background: none;
		color: var(--ink);
		font: 400 11px/1 var(--mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		cursor: pointer;
	}
	.bars {
		display: grid;
		gap: 5px;
		width: 20px;
	}
	.bars i {
		display: block;
		height: 1px;
		background: currentColor;
		transition: transform 0.3s cubic-bezier(0.2, 0.7, 0.1, 1);
	}
	.open .bars i:first-child {
		transform: translateY(3px) rotate(45deg);
	}
	.open .bars i:last-child {
		transform: translateY(-3px) rotate(-45deg);
	}
	a:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 3px;
	}
	.join:focus-visible {
		outline-offset: 2px;
	}

	.sheet {
		position: fixed;
		inset: 60px 0 0 0;
		z-index: 49;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 28px 20px 40px;
		background: var(--paper);
		animation: drop 0.42s cubic-bezier(0.2, 0.7, 0.1, 1) both;
	}
	.sheet ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.sheet li {
		border-top: 1px solid var(--rule);
		animation: rise 0.5s cubic-bezier(0.2, 0.7, 0.1, 1) both;
		animation-delay: calc(var(--i) * 35ms + 60ms);
	}
	.sheet li:last-child {
		border-bottom: 1px solid var(--rule);
	}
	.sheet li a {
		display: block;
		padding: 13px 0;
		font-size: 26px;
		letter-spacing: -0.015em;
		color: var(--ink);
		text-decoration: none;
	}
	.sheet-end {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	@keyframes drop {
		from {
			clip-path: inset(0 0 100% 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
	}

	@media (max-width: 1100px) {
		.menu ul {
			gap: 20px;
		}
		.nav {
			padding: 0 28px;
		}
	}
	@media (max-width: 959px) {
		.nav {
			height: 60px;
			grid-template-columns: 1fr auto;
			padding: 0 20px;
		}
		.menu,
		.end > .lang,
		.end > .join {
			display: none;
		}
		.toggle {
			display: inline-flex;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sheet,
		.sheet li {
			animation: none;
		}
	}
</style>
