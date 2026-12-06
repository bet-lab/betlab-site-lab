<script lang="ts">
	// Floating glass navigation (Until-style instrument bar), copied from D2 and given a second
	// tone: cream text over the dark photo, ink text on cream glass once the page turns cream.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { join, nav } from '#lib/content.js';

	let { compact, light = false }: { compact: boolean; light?: boolean } = $props();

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

<header class="nav" class:compact class:open class:light>
	<div class="bar">
		<a class="mark" href="#top" aria-label="betlab, home"><Wordmark size="s" /></a>
		<nav class="links" aria-label="Primary">
			<ul>
				{#each nav as item (item.id)}
					<li><a href="#{item.id}">{item.en}</a></li>
				{/each}
			</ul>
		</nav>
		<div class="end">
			<div class="lang" role="group" aria-label="Language">
				<a href="#en" aria-current="true">EN</a>
				<span aria-hidden="true">/</span>
				<a href="#ko" lang="ko" hreflang="ko">KO</a>
			</div>
			<button
				bind:this={menuButton}
				class="menu-btn"
				type="button"
				aria-expanded={open}
				aria-controls="s2-menu"
				onclick={toggle}
			>
				<span class="burger" aria-hidden="true"><i></i><i></i></span>
				<span class="menu-label">{open ? 'Close' : 'Menu'}</span>
			</button>
			<a class="join" href="#join">{join.en}</a>
		</div>
	</div>
	<div id="s2-menu" class="panel" hidden={!open}>
		<nav aria-label="Menu">
			<ul>
				{#each nav as item, i (item.id)}
					<li>
						{#if i === 0}
							<a bind:this={firstLink} href="#{item.id}" onclick={() => close()}>{item.en}</a>
						{:else}
							<a href="#{item.id}" onclick={() => close()}>{item.en}</a>
						{/if}
					</li>
				{/each}
			</ul>
		</nav>
		<div class="panel-lang" role="group" aria-label="Language">
			<a href="#en" aria-current="true">EN</a>
			<a href="#ko" lang="ko" hreflang="ko">KO</a>
		</div>
	</div>
</header>

<style>
	.nav {
		--glass: rgba(255, 255, 255, 0.1);
		--cream: #f3efe6;
		--ink: #16181a;
		position: fixed;
		top: 16px;
		left: 0;
		right: 0;
		z-index: 50;
		margin: 0 auto;
		width: min(1296px, calc(100% - 32px));
		transition: width 0.5s cubic-bezier(0.4, 0.25, 0.2, 1);
		/* `backwards`, not `both`: a held opacity animation would make the header a backdrop
		   root and switch off the glass blur on the bar inside it */
		animation: nav-in 0.2s ease-out 0.2s backwards;
	}
	@keyframes nav-in {
		from {
			opacity: 0;
		}
	}
	.bar {
		height: 54px;
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 8px 9px 8px 20px;
		background: var(--glass);
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 24px;
		/* the scene behind is bright snow, so the glass dims what it shows (keeps cream
		   links at >= 4.5:1); the fill stays the token's 10% white */
		backdrop-filter: blur(25px) brightness(0.6) saturate(1.1);
		-webkit-backdrop-filter: blur(25px) brightness(0.6) saturate(1.1);
		box-shadow:
			0 7.5px 30px rgba(0, 0, 0, 0.06),
			inset 0 1px 1px rgba(255, 255, 255, 0.28);
		transition: border-radius 0.5s cubic-bezier(0.4, 0.25, 0.2, 1);
	}
	.mark {
		display: inline-flex;
		align-items: center;
		box-sizing: border-box;
		height: 30px;
		color: var(--cream);
		text-decoration: none;
		margin-right: auto;
		padding: 4px 2px;
		border-radius: 8px;
	}
	.mark :global(svg) {
		height: var(--wordmark-s);
	}
	.links ul {
		display: flex;
		gap: 4px;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.links a,
	.panel a {
		color: var(--cream);
		text-decoration: none;
	}
	.links a {
		display: block;
		font: 500 15px/1 'Onest Variable', system-ui, sans-serif;
		padding: 10px 12px;
		border-radius: 12px;
		transition: background-color 0.382s cubic-bezier(0.4, 0.25, 0.2, 1);
	}
	.links a:hover {
		background: rgba(255, 255, 255, 0.12);
	}
	.end {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-left: auto;
	}
	.lang {
		display: flex;
		align-items: center;
		gap: 4px;
		font: 500 12px/1 'Red Hat Mono Variable', ui-monospace, monospace;
		letter-spacing: 0.04em;
		color: rgba(245, 241, 232, 0.6);
		margin-right: 4px;
	}
	.lang a {
		color: rgba(245, 241, 232, 0.72);
		text-decoration: none;
		padding: 6px 3px;
		border-radius: 6px;
	}
	.lang a[aria-current='true'] {
		color: var(--cream);
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 36px;
		padding: 0 22px;
		border-radius: 18px;
		background:
			radial-gradient(50% 100% at 50% 100%, rgba(255, 255, 255, 0.6) 0%, rgba(255, 255, 255, 0) 100%),
			var(--cream);
		color: var(--ink);
		font: 500 15px/1 'Onest Variable', system-ui, sans-serif;
		text-decoration: none;
		box-shadow:
			inset 0 -1px 2px rgba(255, 255, 255, 0.3),
			0 0 2px rgba(0, 0, 0, 0.1),
			0 3px 17px rgba(0, 0, 0, 0.08);
		transition: transform 0.382s cubic-bezier(0.4, 0.25, 0.2, 1);
	}
	.join:hover {
		transform: translateY(-1px);
	}
	.menu-btn {
		display: none;
		align-items: center;
		gap: 8px;
		height: 36px;
		padding: 0 12px;
		border: 0;
		border-radius: 18px;
		background: rgba(255, 255, 255, 0.12);
		color: var(--cream);
		font: 500 14px/1 'Onest Variable', system-ui, sans-serif;
		cursor: pointer;
	}
	.burger {
		display: grid;
		gap: 4px;
		width: 14px;
	}
	.burger i {
		display: block;
		height: 1.5px;
		background: currentColor;
		border-radius: 1px;
		transition: transform 0.3s ease;
	}
	.open .burger i:first-child {
		transform: translateY(2.75px) rotate(45deg);
	}
	.open .burger i:last-child {
		transform: translateY(-2.75px) rotate(-45deg);
	}
	:is(.mark, .links a, .lang a, .join, .menu-btn, .panel a):focus-visible {
		outline: 2px solid var(--cream);
		outline-offset: 2px;
		box-shadow: 0 0 0 4px rgba(20, 20, 18, 0.55);
	}

	/* compact capsule once the story starts */
	.nav.compact {
		width: min(430px, calc(100% - 32px));
	}
	.compact .bar {
		border-radius: 50px;
		padding-left: 22px;
	}
	.compact .links,
	.compact .lang {
		display: none;
	}
	.compact .menu-btn {
		display: inline-flex;
	}

	.panel {
		margin-top: 8px;
		padding: 20px 22px 18px;
		border-radius: 24px;
		background: rgba(20, 20, 18, 0.62);
		border: 1px solid rgba(255, 255, 255, 0.14);
		backdrop-filter: blur(25px);
		-webkit-backdrop-filter: blur(25px);
		box-shadow: 0 12px 40px rgba(0, 0, 0, 0.18);
	}
	.panel[hidden] {
		display: none;
	}
	.panel ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 2px;
	}
	.panel ul a {
		display: block;
		font: 500 28px/1.05 'Onest Variable', system-ui, sans-serif;
		letter-spacing: -0.03em;
		padding: 6px 4px;
		border-radius: 10px;
	}
	.panel-lang {
		display: flex;
		gap: 14px;
		margin-top: 16px;
		padding-top: 14px;
		border-top: 1px solid rgba(255, 255, 255, 0.16);
		font: 500 12px/1 'Red Hat Mono Variable', ui-monospace, monospace;
		letter-spacing: 0.04em;
	}
	.panel-lang a {
		color: rgba(245, 241, 232, 0.72);
		padding: 6px 2px;
		border-radius: 6px;
	}
	.panel-lang a[aria-current='true'] {
		color: var(--cream);
		text-decoration: underline;
		text-underline-offset: 4px;
	}

	@media (max-width: 1080px) {
		.links,
		.lang {
			display: none;
		}
		.menu-btn {
			display: inline-flex;
		}
		.nav {
			width: min(430px, calc(100% - 32px));
		}
		.bar {
			border-radius: 50px;
		}
	}
	@media (max-width: 480px) {
		.nav {
			top: 12px;
			width: calc(100% - 24px);
		}
		.bar {
			padding-left: 18px;
			gap: 8px;
		}
		.join {
			padding: 0 16px;
		}
		.panel ul a {
			font-size: 30px;
		}
	}
	/* light tone: ink on cream glass over the cream page */
	.nav {
		transition:
			width 0.5s cubic-bezier(0.4, 0.25, 0.2, 1),
			color 0.4s ease;
	}
	.bar,
	.mark,
	.links a,
	.lang,
	.lang a,
	.menu-btn {
		transition:
			background-color 0.4s ease,
			color 0.4s ease,
			border-color 0.4s ease,
			border-radius 0.5s cubic-bezier(0.4, 0.25, 0.2, 1);
	}
	.light .bar {
		background: rgba(250, 248, 242, 0.62);
		border-color: rgba(22, 24, 26, 0.08);
		backdrop-filter: blur(22px) saturate(1.2);
		-webkit-backdrop-filter: blur(22px) saturate(1.2);
		box-shadow:
			0 6px 26px rgba(22, 24, 26, 0.06),
			inset 0 1px 1px rgba(255, 255, 255, 0.7);
	}
	.light .mark,
	.light .links a,
	.light .menu-btn {
		color: var(--ink);
	}
	.light .links a:hover {
		background: rgba(22, 24, 26, 0.06);
	}
	.light .lang,
	.light .lang a {
		color: #57564f;
	}
	.light .lang a[aria-current='true'] {
		color: var(--ink);
	}
	.light .menu-btn {
		background: rgba(22, 24, 26, 0.06);
	}
	.light .join {
		background:
			radial-gradient(50% 100% at 50% 100%, rgba(190, 190, 190, 0.3) 0%, rgba(190, 190, 190, 0) 100%),
			var(--ink);
		color: var(--cream);
	}
	.light .panel {
		background: rgba(250, 248, 242, 0.9);
		border-color: rgba(22, 24, 26, 0.08);
	}
	.light .panel a,
	.light .panel-lang a[aria-current='true'] {
		color: var(--ink);
	}
	.light .panel-lang {
		border-top-color: rgba(22, 24, 26, 0.12);
	}
	.light .panel-lang a {
		color: #57564f;
	}
	.light :is(.mark, .links a, .lang a, .join, .menu-btn, .panel a):focus-visible {
		outline-color: var(--ink);
		box-shadow: 0 0 0 4px rgba(243, 239, 230, 0.8);
	}

	@media (prefers-reduced-motion: reduce) {
		.nav,
		.bar,
		.join,
		.links a,
		.burger i {
			transition: none;
			animation: none;
		}
	}
</style>
