<script lang="ts">
	// Fixed header: the plain `betlab` wordmark on its own at upper left, a slim smoked-glass
	// navigation at upper right (T1 header recipe). Below 1100px the links fold into a Menu
	// button that opens a glass panel.
	import { tick } from 'svelte';
	import { nav, join } from '#lib/content.js';

	let {
		onLight = false,
		band = false
	}: {
		onLight?: boolean;
		/** A shade behind the header that grows while words pass beneath it (`--hg-band`, 0..1). */
		band?: boolean;
	} = $props();

	let open = $state(false);
	let menuButton: HTMLButtonElement | undefined = $state();
	let panel: HTMLElement | undefined = $state();

	const letters = 'betlab'.split('');

	/** The landing keeps only two doors; every other menu item points at the closing index. */
	const target = (id: string) => (id === 'research' ? '#research' : '#index');

	async function toggle() {
		open = !open;
		if (open) {
			await tick();
			panel?.querySelector<HTMLElement>('a, button')?.focus();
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

{#if band}
	<div class="ground" aria-hidden="true"><i class="dark"></i><i class="light"></i></div>
{/if}

<header class="bar" class:on-light={onLight}>
	<a class="wordmark" href="#top" aria-label="betlab — home">
		{#each letters as l, i (i)}
			<span class="glyph" style:--i={i} aria-hidden="true">{l}</span>
		{/each}
	</a>

	<nav class="glass desktop" aria-label="Primary">
		<ul>
			{#each nav as item (item.id)}
				<li><a href={target(item.id)}>{item.en}</a></li>
			{/each}
		</ul>
		<span class="rule" aria-hidden="true"></span>
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en">EN</a>
			<a href="#ko" lang="ko">KO</a>
		</div>
		<a class="join" href="#join">{join.en}</a>
	</nav>

	<button
		class="glass menu-button"
		bind:this={menuButton}
		aria-expanded={open}
		aria-controls="b3v9-menu-panel"
		onclick={toggle}
	>
		<span class="menu-icon" class:open aria-hidden="true"><i></i><i></i></span>
		{open ? 'Close' : 'Menu'}
	</button>
</header>

<div
	id="b3v9-menu-panel"
	class="menu-panel glass"
	class:open
	bind:this={panel}
	inert={!open}
	aria-hidden={!open}
>
	<nav aria-label="Primary (mobile)">
		<ul>
			{#each nav as item, i (item.id)}
				<li>
					<a href={target(item.id)} onclick={() => close(false)}>
						<span class="idx">{String(i + 1).padStart(2, '0')}</span>{item.en}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
	<div class="menu-foot">
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en">EN</a>
			<a href="#ko" lang="ko">KO</a>
		</div>
		<a class="join" href="#join" onclick={() => close(false)}>{join.en}</a>
	</div>
</div>
{#if open}
	<button class="scrim" aria-label="Close menu" tabindex="-1" onclick={() => close()}></button>
{/if}

<style>
	.bar {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 40;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 36px 36px 0;
		pointer-events: none;
	}
	.bar > :global(*) {
		pointer-events: auto;
	}

	/*
	 * Ground behind the header: a shade that is whole across the header's rows and runs out to nothing
	 * over 68 px below them (an eased fall, no edge). Its tone is the section's under each row — dark over footage, white over the
	 * light sections — split where a section's edge crosses it (`--hg-la`..`--hg-lb`: the light span).
	 * No blur: it is not drawn by every engine, and the words must be gone either way.
	 */
	.ground {
		--foot: var(--hg-foot, 80px);
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 37;
		height: calc(var(--foot) + 72px);
		pointer-events: none;
		opacity: var(--hg-band, 0);
	}
	.ground i {
		position: absolute;
		inset: 0;
		--cut: linear-gradient(
			180deg,
			#000 var(--hg-la, 0px),
			transparent var(--hg-la, 0px),
			transparent var(--hg-lb, 0px),
			#000 var(--hg-lb, 0px)
		);
		-webkit-mask-image: var(--cut);
		mask-image: var(--cut);
	}
	.ground .dark {
		background: linear-gradient(
			180deg,
			rgba(8, 11, 11, 0.97) 0px,
			rgba(8, 11, 11, 0.96) calc(var(--foot) + 4px),
			rgba(8, 11, 11, 0.922) calc(var(--foot) + 12px),
			rgba(8, 11, 11, 0.81) calc(var(--foot) + 21px),
			rgba(8, 11, 11, 0.649) calc(var(--foot) + 30px),
			rgba(8, 11, 11, 0.48) calc(var(--foot) + 38px),
			rgba(8, 11, 11, 0.311) calc(var(--foot) + 46px),
			rgba(8, 11, 11, 0.15) calc(var(--foot) + 55px),
			rgba(8, 11, 11, 0.038) calc(var(--foot) + 64px),
			rgba(8, 11, 11, 0) calc(var(--foot) + 72px)
		);
	}
	.ground .light {
		--cut: linear-gradient(
			180deg,
			transparent var(--hg-la, 0px),
			#000 var(--hg-la, 0px),
			#000 var(--hg-lb, 0px),
			transparent var(--hg-lb, 0px)
		);
		background: linear-gradient(
			180deg,
			rgba(255, 255, 255, 0.98) 0px,
			rgba(255, 255, 255, 0.97) calc(var(--foot) + 4px),
			rgba(255, 255, 255, 0.931) calc(var(--foot) + 12px),
			rgba(255, 255, 255, 0.818) calc(var(--foot) + 21px),
			rgba(255, 255, 255, 0.656) calc(var(--foot) + 30px),
			rgba(255, 255, 255, 0.485) calc(var(--foot) + 38px),
			rgba(255, 255, 255, 0.314) calc(var(--foot) + 46px),
			rgba(255, 255, 255, 0.152) calc(var(--foot) + 55px),
			rgba(255, 255, 255, 0.039) calc(var(--foot) + 64px),
			rgba(255, 255, 255, 0) calc(var(--foot) + 72px)
		);
	}

	/* Wordmark: plain lowercase type, assembled letter by letter after the white veil lifts. */
	.wordmark {
		display: inline-flex;
		align-items: flex-end;
		height: 44px;
		color: #fff;
		font: 400 31px/1 var(--b-sans);
		letter-spacing: -0.035em;
		text-decoration: none;
		transition: color 0.4s ease;
	}
	.on-light .wordmark {
		color: var(--b-ink);
	}
	.glyph {
		display: inline-block;
		padding-bottom: 6px;
		clip-path: inset(-10% -10% 0 -10%);
		animation: glyph-in 0.7s cubic-bezier(0.2, 0.7, 0.1, 1) both;
		animation-delay: calc(0.95s + var(--i) * 70ms);
	}
	@keyframes glyph-in {
		from {
			transform: translateY(105%);
			opacity: 0;
		}
		40% {
			opacity: 1;
		}
		to {
			transform: none;
			opacity: 1;
		}
	}

	/* Smoked glass: neutral, translucent, attached to the picture under it. */
	.glass {
		background: var(--b-glass);
		-webkit-backdrop-filter: blur(25px);
		backdrop-filter: blur(25px);
		color: #fff;
		border-radius: 16px;
	}

	.desktop {
		display: flex;
		align-items: center;
		height: 44px;
		padding: 4px 4px 4px 22px;
		gap: 22px;
		font: 400 14px/1.3 var(--b-sans);
		letter-spacing: 0.01em;
	}
	.desktop ul {
		display: flex;
		gap: 26px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	a {
		color: inherit;
		text-decoration: none;
	}
	.desktop ul a,
	.lang a {
		opacity: 0.92;
		transition: opacity 0.25s;
	}
	.desktop ul a:hover,
	.lang a:hover {
		opacity: 0.66;
	}
	.rule {
		width: 1px;
		height: 16px;
		background: rgba(255, 255, 255, 0.28);
	}
	.lang {
		display: flex;
		gap: 10px;
		font: 400 12px/1.3 var(--b-mono);
		text-transform: uppercase;
		letter-spacing: 0.01em;
	}
	.lang a:not([aria-current]) {
		opacity: 0.72;
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 36px;
		padding: 0 16px;
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.14);
		transition:
			background-color 0.25s,
			color 0.25s,
			transform 0.25s;
	}
	.join:hover {
		background: #fff;
		color: var(--b-night);
		transform: scale(0.985);
	}

	.menu-button {
		display: none;
		align-items: center;
		gap: 10px;
		height: 44px;
		padding: 0 16px 0 14px;
		border: 0;
		font: 400 14px/1 var(--b-sans);
		letter-spacing: 0.01em;
		cursor: pointer;
	}
	.menu-icon {
		position: relative;
		width: 14px;
		height: 10px;
	}
	.menu-icon i {
		position: absolute;
		left: 0;
		width: 14px;
		height: 1.5px;
		background: currentColor;
		transition:
			transform 0.3s,
			top 0.3s;
	}
	.menu-icon i:first-child {
		top: 1px;
	}
	.menu-icon i:last-child {
		top: 7.5px;
	}
	.menu-icon.open i:first-child {
		top: 4.25px;
		transform: rotate(45deg);
	}
	.menu-icon.open i:last-child {
		top: 4.25px;
		transform: rotate(-45deg);
	}

	.menu-panel {
		position: fixed;
		z-index: 39;
		top: 68px;
		left: 12px;
		right: 12px;
		padding: 20px 20px 16px;
		background: rgba(20, 20, 22, 0.72);
		-webkit-backdrop-filter: blur(40px);
		backdrop-filter: blur(40px);
		opacity: 0;
		transform: translateY(-8px);
		visibility: hidden;
		transition:
			opacity 0.25s,
			transform 0.25s,
			visibility 0s 0.25s;
	}
	.menu-panel.open {
		opacity: 1;
		transform: none;
		visibility: visible;
		transition:
			opacity 0.25s,
			transform 0.25s;
	}
	.menu-panel ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.menu-panel li a {
		display: flex;
		align-items: baseline;
		gap: 14px;
		padding: 9px 0;
		font: 300 26px/1.2 var(--b-sans);
		border-bottom: 1px solid rgba(255, 255, 255, 0.1);
	}
	.idx {
		font: 400 12px/1 var(--b-mono);
		opacity: 0.6;
	}
	.menu-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-top: 16px;
	}
	.menu-foot .join {
		height: 44px;
		padding: 0 20px;
	}
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 38;
		border: 0;
		background: rgba(8, 10, 10, 0.3);
	}

	a:focus-visible,
	button:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 3px;
		border-radius: 6px;
	}
	.on-light .wordmark:focus-visible {
		outline-color: var(--b-ink);
	}

	@media (max-width: 1099px) {
		.bar {
			padding: 16px 16px 0;
		}
		.desktop {
			display: none;
		}
		.menu-button {
			display: inline-flex;
		}
		.wordmark {
			font-size: 27px;
		}
	}
	@media (min-width: 1100px) {
		.menu-panel,
		.scrim {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.glyph {
			animation: none;
		}
		.menu-panel,
		.menu-icon i {
			transition: none;
		}
	}
</style>
