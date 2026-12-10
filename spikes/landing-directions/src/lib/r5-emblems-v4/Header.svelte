<script lang="ts">
	// The site's header as this page wears it: the wordmark and the five-item menu on the left,
	// the language switch and Contact on the right. Research opens a panel whose tiles are the five
	// sculptures; Contact opens a small panel with its two ways in. Below 900px the menu folds into
	// one sheet.
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { addressOf } from '#lib/site/context.js';
	import { emblems, still } from './forms.js';
	import { menu, say, to, ways } from './copy.js';

	type Open = 'research' | 'contact' | 'menu' | null;
	let open = $state<Open>(null);
	/** Research was dismissed with Esc while the pointer or the focus is still on it. */
	let hushed = false;

	let research: HTMLElement | undefined;
	let researchLink: HTMLAnchorElement | undefined = $state();
	let contact: HTMLElement | undefined = $state();
	let contactButton: HTMLButtonElement | undefined = $state();
	let menuButton: HTMLButtonElement | undefined = $state();
	let sheet: HTMLElement | undefined = $state();

	const inside = (el: HTMLElement | undefined, node: EventTarget | null) => !!el && node instanceof Node && el.contains(node);

	function enterResearch(e: PointerEvent) {
		if (e.pointerType === 'mouse' && !hushed) open = 'research';
	}
	function leaveResearch(e: PointerEvent) {
		hushed = false;
		// the keyboard may still be inside
		if (e.pointerType === 'mouse' && open === 'research' && !inside(research, document.activeElement)) open = null;
	}
	function focusResearch() {
		if (!hushed) open = 'research';
	}
	function blurResearch(e: FocusEvent) {
		if (inside(research, e.relatedTarget)) return;
		hushed = false;
		if (open === 'research') open = null;
	}
	/** Research and its panel: one zone for the pointer and for the focus. */
	const zone: Attachment<HTMLElement> = (el) => {
		research = el;
		el.addEventListener('pointerenter', enterResearch);
		el.addEventListener('pointerleave', leaveResearch);
		el.addEventListener('focusin', focusResearch);
		el.addEventListener('focusout', blurResearch);
		return () => {
			el.removeEventListener('pointerenter', enterResearch);
			el.removeEventListener('pointerleave', leaveResearch);
			el.removeEventListener('focusin', focusResearch);
			el.removeEventListener('focusout', blurResearch);
			research = undefined;
		};
	};
	function blurContact(e: FocusEvent) {
		if (open === 'contact' && e.relatedTarget && !inside(contact, e.relatedTarget)) open = null;
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key !== 'Escape' || !open) return;
		const was = open;
		open = null;
		if (was === 'research') {
			hushed = true;
			if (inside(research, document.activeElement)) researchLink?.focus();
		} else if (was === 'contact') contactButton?.focus();
		else menuButton?.focus();
	}
	function onpointerdown(e: PointerEvent) {
		if (open === 'contact' && !inside(contact, e.target)) open = null;
		if (open === 'research' && !inside(research, e.target)) open = null;
	}

	// The sheet covers the page: the page behind it does not scroll, and widening the window past
	// the sheet's breakpoint closes it (and so lets the page scroll again).
	$effect(() => {
		if (open !== 'menu') return;
		const html = document.documentElement;
		const before = html.style.overflow;
		html.style.overflow = 'hidden';
		const wide = matchMedia('(min-width: 901px)');
		const onWide = () => {
			if (wide.matches) open = null;
		};
		wide.addEventListener('change', onWide);
		sheet?.querySelector<HTMLElement>('a')?.focus();
		return () => {
			html.style.overflow = before;
			wide.removeEventListener('change', onWide);
		};
	});
</script>

<svelte:window {onkeydown} />
<svelte:document {onpointerdown} />

<header class="hd" class:sheeted={open === 'menu'}>
	<div class="bar">
		<a class="home" href={to()} aria-label="betlab, home"><Wordmark size="m" /></a>

		<nav class="main" aria-label="Main">
			<div class="res" {@attach zone}>
				<a bind:this={researchLink} class="item" class:on={open === 'research'} href={to(menu[0].path)}>{menu[0].name}</a>
				{#if open === 'research'}
					<div class="panel">
						<ul class="tiles">
							{#each emblems as e (e.key)}
								<li>
									<a href={to(`research/${e.topic.slug}/`)}>
										<img src={still(e, 256)} alt="" width="256" height="256" />
										<span class="t"><strong>{e.topic.name}</strong><span>{e.topic.about.en}</span></span>
									</a>
								</li>
							{/each}
						</ul>
					</div>
				{/if}
			</div>
			{#each menu.slice(1) as m (m.path)}
				<a class="item" href={to(m.path)}>{m.name}</a>
			{/each}
		</nav>

		<div class="right">
			<span class="lang" role="group" aria-label="Language">
				<b aria-current="true">EN</b>
				<a href={addressOf('ko')} hreflang="ko" lang="ko" aria-label="한국어">KO</a>
			</span>
			<div class="cwrap" bind:this={contact} onfocusout={blurContact}>
				<button
					bind:this={contactButton}
					type="button"
					class="contact"
					aria-expanded={open === 'contact'}
					aria-controls="em-contact"
					onclick={() => (open = open === 'contact' ? null : 'contact')}>Contact</button
				>
				{#if open === 'contact'}
					<div class="cpanel" id="em-contact">
						{#each ways as w (w.path)}
							<a href={to(w.path)}><strong>{w.name}</strong><span>{w.note}</span></a>
						{/each}
					</div>
				{/if}
			</div>
		</div>

		<button
			bind:this={menuButton}
			type="button"
			class="menu"
			aria-expanded={open === 'menu'}
			aria-controls="em-menu"
			onclick={() => (open = open === 'menu' ? null : 'menu')}>{open === 'menu' ? 'Close' : 'Menu'}</button
		>
	</div>

	{#if open === 'menu'}
		<div class="sheet" id="em-menu" bind:this={sheet}>
			<ul class="big">
				{#each menu as m (m.path)}
					<li><a href={to(m.path)}>{m.name}</a></li>
				{/each}
			</ul>
			<ul class="areas">
				{#each emblems as e (e.key)}
					<li>
						<a href={to(`research/${e.topic.slug}/`)}><img src={still(e, 256)} alt="" width="256" height="256" /><span>{e.topic.name}</span></a>
					</li>
				{/each}
			</ul>
			<ul class="ways">
				<li class="lead">{say.contact}</li>
				{#each ways as w (w.path)}
					<li><a href={to(w.path)}>{w.name}</a></li>
				{/each}
			</ul>
			<p class="lang">
				<b aria-current="true">EN</b>
				<a href={addressOf('ko')} hreflang="ko" lang="ko" aria-label="한국어">KO</a>
			</p>
		</div>
	{/if}
</header>

<style>
	.hd {
		position: fixed;
		inset: 0 0 auto;
		z-index: 30;
		color: var(--em-ink);
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 40px;
		height: var(--em-head);
		padding: 0 var(--em-gut);
	}
	.home {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: inherit;
	}
	.main {
		display: flex;
		align-items: center;
		gap: 28px;
	}
	.res {
		display: flex;
		align-items: center;
		height: var(--em-head);
	}
	.item {
		font-size: 14.5px;
		font-weight: 450;
		letter-spacing: 0.005em;
		color: inherit;
		text-decoration: none;
		padding: 10px 0;
		background: linear-gradient(currentColor, currentColor) no-repeat 0 calc(100% - 6px) / 0 1px;
		transition: background-size 0.25s ease;
	}
	.item:hover,
	.item.on {
		background-size: 100% 1px;
	}
	.right {
		display: flex;
		align-items: center;
		gap: 22px;
		margin-left: auto;
	}
	.lang {
		display: inline-flex;
		gap: 10px;
		font-size: 13px;
		letter-spacing: 0.04em;
	}
	.lang b {
		font-weight: 500;
	}
	.lang a {
		color: var(--em-ink-2);
		text-decoration: none;
	}
	.lang a:hover {
		color: var(--em-ink);
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	.cwrap {
		position: relative;
	}
	.contact,
	.menu {
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		color: var(--em-bg);
		background: var(--em-ink);
		border: 1px solid var(--em-ink);
		border-radius: 999px;
		height: 36px;
		padding: 0 18px;
		cursor: pointer;
		transition:
			background-color 0.2s ease,
			color 0.2s ease;
	}
	.contact:hover,
	.contact[aria-expanded='true'],
	.menu:hover {
		background: transparent;
		color: var(--em-ink);
	}
	.menu {
		display: none;
		margin-left: auto;
	}

	.cpanel {
		position: absolute;
		top: calc(100% + 10px);
		right: 0;
		width: 280px;
		background: var(--em-paper);
		border: 1px solid var(--em-line);
		padding: 8px;
		display: grid;
	}
	.cpanel a {
		display: grid;
		gap: 2px;
		padding: 12px 14px;
		color: inherit;
		text-decoration: none;
	}
	.cpanel a:hover,
	.cpanel a:focus-visible {
		background: var(--em-bg);
	}
	.cpanel strong {
		font-size: 15px;
		font-weight: 500;
	}
	.cpanel span {
		font-size: 13px;
		color: var(--em-ink-2);
	}

	.panel {
		position: absolute;
		top: var(--em-head);
		left: 0;
		right: 0;
		background: var(--em-bg);
		border-bottom: 1px solid var(--em-line);
		padding: 8px var(--em-gut) 28px;
	}
	.tiles {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 8px 20px;
	}
	.tiles li {
		flex: 1 1 200px;
		min-width: 0;
	}
	.tiles a {
		display: grid;
		gap: 6px;
		color: inherit;
		text-decoration: none;
	}
	.tiles img {
		display: block;
		width: 128px;
		height: 128px;
		margin-left: -14px;
		-webkit-mask-image: radial-gradient(closest-side, #000 72%, transparent);
		mask-image: radial-gradient(closest-side, #000 72%, transparent);
		transition: transform 0.35s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.tiles a:hover img,
	.tiles a:focus-visible img {
		transform: translateY(-4px);
	}
	.tiles .t {
		display: grid;
		gap: 3px;
	}
	.tiles strong {
		font-size: 15px;
		font-weight: 500;
		font-stretch: var(--em-wide);
		line-height: 1.25;
	}
	.tiles a:hover strong,
	.tiles a:focus-visible strong {
		text-decoration: underline;
		text-underline-offset: 4px;
		text-decoration-thickness: 1px;
	}
	.tiles .t span {
		font-size: 13px;
		line-height: 1.4;
		color: var(--em-ink-2);
	}

	.sheet {
		position: fixed;
		inset: 0;
		z-index: -1;
		overflow-y: auto;
		background: var(--em-bg);
		padding: calc(var(--em-head) + 12px) var(--em-gut) 32px;
		display: grid;
		align-content: start;
		gap: 26px;
	}
	.sheet ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.sheet a {
		color: inherit;
		text-decoration: none;
	}
	.big {
		display: grid;
		gap: 2px;
	}
	.big a {
		display: block;
		padding: 7px 0;
		font-size: 28px;
		font-weight: 450;
		font-stretch: var(--em-wide);
		letter-spacing: -0.01em;
	}
	.areas {
		display: grid;
		gap: 2px;
		border-top: 1px solid var(--em-line);
		padding-top: 14px !important;
	}
	.areas a {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 48px;
		font-size: 15.5px;
	}
	.areas img {
		width: 44px;
		height: 44px;
		flex: none;
		-webkit-mask-image: radial-gradient(closest-side, #000 72%, transparent);
		mask-image: radial-gradient(closest-side, #000 72%, transparent);
	}
	.ways {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 22px;
		align-items: baseline;
		border-top: 1px solid var(--em-line);
		padding-top: 16px !important;
		font-size: 15.5px;
	}
	.ways .lead {
		flex-basis: 100%;
		color: var(--em-ink-2);
		font-size: 13px;
	}
	.ways a {
		display: inline-block;
		padding: 8px 0;
		text-decoration: underline;
		text-underline-offset: 4px;
		text-decoration-thickness: 1px;
	}
	.sheet .lang {
		margin: 0;
		font-size: 14px;
	}
	.sheet .lang a {
		display: inline-block;
		padding: 6px 8px 6px 0;
	}

	a:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--em-ink);
		outline-offset: 3px;
	}

	@media (max-width: 900px) {
		.main,
		.right {
			display: none;
		}
		.menu {
			display: inline-block;
		}
	}
	@media (max-height: 480px) {
		.sheet {
			grid-template-columns: 1fr 1fr;
			column-gap: 32px;
		}
		.big a {
			font-size: 20px;
			padding: 4px 0;
		}
		.areas {
			border-top: 0;
			padding-top: 0 !important;
			grid-row: span 3;
		}
		.areas a {
			min-height: 40px;
		}
	}
</style>
