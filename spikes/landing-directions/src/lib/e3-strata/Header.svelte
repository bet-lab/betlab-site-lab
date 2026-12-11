<script lang="ts">
	// The head line, as wide as the window: the wordmark at the page's left margin, and on the
	// right the five menu names, the language pair and the Contact button. Research opens a panel
	// with the research areas; Contact opens a small panel with the two ways to write to the lab,
	// each leading to its own page. The line has no band of its own: the words of the page fade
	// before they reach it (e3.css).
	import { afterNavigate } from '$app/navigation';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { fill } from './crop.js';
	import { photo, sceneOf } from './scenes.js';
	import { addressOf, getSite } from './context.js';
	import { menu, t, ways } from '#lib/site/copy.js';
	import { topics } from '#lib/site/topics.js';

	const site = getSite();
	const lang = $derived(site.lang);

	type Open = 'research' | 'contact' | 'menu' | null;
	let open: Open = $state(null);

	const section = $derived(site.path.split('/')[0] || 'home');

	let researchButton: HTMLButtonElement | undefined = $state();
	let researchPanel: HTMLElement | undefined = $state();
	let contactButton: HTMLButtonElement | undefined = $state();
	let contactWrap: HTMLElement | undefined = $state();
	let menuButton: HTMLButtonElement | undefined = $state();

	// The Research panel also opens when a mouse rests on its name and closes a moment after the
	// mouse has left the head line and the panel. Touch and keyboard use the click.
	let timer: ReturnType<typeof setTimeout> | undefined;
	const wait = (ms: number, then: () => void) => {
		clearTimeout(timer);
		timer = setTimeout(then, ms);
	};
	/** Closing also drops an opening the mouse had asked for a moment ago. */
	const close = () => {
		clearTimeout(timer);
		open = null;
	};

	afterNavigate(close);
	const enterResearch = (e: PointerEvent) => {
		if (e.pointerType === 'mouse') wait(90, () => (open = 'research'));
	};
	/** A mouse that moves away closes the panel, unless the keyboard is inside it by then. */
	const closeSoon = (ms: number) =>
		wait(ms, () => {
			if (!researchPanel?.contains(document.activeElement)) close();
		});
	const enterOther = (e: PointerEvent) => {
		if (e.pointerType === 'mouse' && open === 'research') closeSoon(120);
	};
	const leaveHead = (e: PointerEvent) => {
		if (e.pointerType !== 'mouse') return;
		if (open === 'research') closeSoon(220);
		else clearTimeout(timer);
	};
	const stay = (e: PointerEvent) => {
		if (e.pointerType === 'mouse' && open === 'research') clearTimeout(timer);
	};
	const toggle = (which: Exclude<Open, null>) => {
		clearTimeout(timer);
		open = open === which ? null : which;
	};

	const head: Attachment<HTMLElement> = (node) => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== 'Escape') return;
			clearTimeout(timer);
			if (!open) return;
			const back = open === 'research' ? researchButton : open === 'contact' ? contactButton : menuButton;
			close();
			back?.focus();
		};
		const onDown = (e: PointerEvent) => {
			if (open && !node.contains(e.target as Node)) close();
		};
		// Keyboard focus that lands outside what is open closes it, so the focus never rests on
		// something a panel covers. This looks at where the focus arrives, anywhere in the document:
		// the panel may have been opened by the mouse while the focus was in the page.
		const onFocusIn = (e: FocusEvent) => {
			const now = e.target;
			if (!open || !(now instanceof Node)) return;
			const inside =
				open === 'research'
					? now === researchButton || researchPanel?.contains(now)
					: open === 'contact'
						? contactWrap?.contains(now)
						: node.contains(now);
			if (!inside) close();
		};
		// The wide and the narrow window have different things to open.
		const narrow = matchMedia('(max-width: 900px)');
		const onWidth = () => close();
		node.addEventListener('pointerleave', leaveHead);
		narrow.addEventListener('change', onWidth);
		addEventListener('keydown', onKey);
		addEventListener('focusin', onFocusIn);
		addEventListener('pointerdown', onDown);
		return () => {
			node.removeEventListener('pointerleave', leaveHead);
			narrow.removeEventListener('change', onWidth);
			removeEventListener('keydown', onKey);
			removeEventListener('focusin', onFocusIn);
			removeEventListener('pointerdown', onDown);
			clearTimeout(timer);
		};
	};

	/** The panel keeps itself open once the mouse is in it. */
	const panel: Attachment<HTMLElement> = (node) => {
		node.addEventListener('pointerenter', stay);
		return () => node.removeEventListener('pointerenter', stay);
	};
</script>

<header class="top" class:open={open !== null} {@attach head}>
	<div class="bar">
		<a class="mark" href={site.to()} aria-label={t.home[lang]}><Wordmark size="m" /></a>

		<nav class="main" aria-label="Main">
			<button
				bind:this={researchButton}
				type="button"
				class="item"
				lang="en"
				class:on={section === 'research' || open === 'research'}
				aria-expanded={open === 'research'}
				aria-controls="e3-research"
				onclick={() => toggle('research')}
				onpointerenter={enterResearch}>Research</button
			>
			{#if open === 'research'}
				<div bind:this={researchPanel} class="panel" id="e3-research" {@attach panel}>
					<div class="cols">
						<div class="intro">
							<p class="say">{t.panelHead[lang]}</p>
							<a class="act" href={site.to('research/')}>{t.allAreas[lang]}</a>
						</div>
						<ul class="areas">
							{#each topics as topic (topic.id)}
								{@const scene = sceneOf[topic.id]}
								<li>
									<a href={site.to(`research/${topic.slug}/`)}>
										<span class="tile" {@attach fill(scene)}><img src={photo(scene).src} alt="" loading="lazy" decoding="async" /></span>
										<span class="txt"><strong lang="en">{topic.name}</strong><em>{topic.about[lang]}</em></span>
									</a>
								</li>
							{/each}
						</ul>
					</div>
				</div>
			{/if}
			{#each menu.slice(1) as m (m.id)}
				<a
					class="item"
					lang="en"
					class:on={section === m.id}
					href={site.to(m.path)}
					aria-current={section === m.id ? 'page' : undefined}
					onpointerenter={enterOther}>{m.name}</a
				>
			{/each}
		</nav>

		<div class="right">
			<span class="lang" role="group" aria-label={t.language[lang]}>
				{#each ['en', 'ko'] as const as l (l)}
					{#if l === lang}
						<b aria-current="true">{l.toUpperCase()}</b>
					{:else}
						<a href={addressOf(l, site.path) + site.search} hreflang={l} lang={l} aria-label={l === 'ko' ? '한국어' : 'English'}
							>{l.toUpperCase()}</a
						>
					{/if}
				{/each}
			</span>
			<div class="cwrap" bind:this={contactWrap}>
				<button
					bind:this={contactButton}
					type="button"
					class="contact"
					lang="en"
					class:on={section === 'contact' || open === 'contact'}
					aria-expanded={open === 'contact'}
					aria-controls="e3-contact"
					onclick={() => toggle('contact')}>Contact</button
				>
				{#if open === 'contact'}
					<div class="cpanel" id="e3-contact">
						{#each ways as w (w.id)}
							<a href={site.to(w.path)}>
								<strong lang="en">{w.name}</strong>
								<span>{w.title[lang]}</span>
							</a>
						{/each}
					</div>
				{/if}
			</div>
			<button bind:this={menuButton} type="button" class="menu" aria-expanded={open === 'menu'} aria-controls="e3-menu" onclick={() => toggle('menu')}
				>{open === 'menu' ? t.close[lang] : t.menuButton[lang]}</button
			>
		</div>
	</div>

	{#if open === 'menu'}
		<div class="sheet" id="e3-menu">
			<ul class="big" lang="en">
				{#each menu as m (m.id)}
					<li><a href={site.to(m.path)} aria-current={section === m.id ? 'page' : undefined}>{m.name}</a></li>
				{/each}
			</ul>
			<ul class="small" lang="en">
				{#each topics as topic (topic.id)}
					<li><a href={site.to(`research/${topic.slug}/`)}>{topic.name}</a></li>
				{/each}
			</ul>
			<ul class="small" lang="en">
				{#each ways as w (w.id)}
					<li><a href={site.to(w.path)}>{w.name}</a></li>
				{/each}
			</ul>
			<p class="lang in">
				{#each ['en', 'ko'] as const as l (l)}
					{#if l === lang}
						<b aria-current="true">{l.toUpperCase()}</b>
					{:else}
						<a href={addressOf(l, site.path) + site.search} hreflang={l} lang={l} aria-label={l === 'ko' ? '한국어' : 'English'}
							>{l.toUpperCase()}</a
						>
					{/if}
				{/each}
			</p>
		</div>
	{/if}
</header>
{#if open === 'research' || open === 'menu'}
	<div class="scrim" aria-hidden="true"></div>
{/if}

<style>
	.top {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 30;
		color: var(--ink);
	}
	/* where the words cannot fade on their own, the line keeps a band */
	@supports not (animation-timeline: view()) {
		.top {
			background: var(--paper);
		}
	}
	.top.open {
		background: var(--paper);
	}
	.bar {
		display: flex;
		align-items: center;
		height: var(--head);
		padding-inline: var(--gut);
	}
	.mark {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.main {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-left: auto;
	}
	.item {
		position: relative;
		display: inline-flex;
		align-items: center;
		min-height: 40px;
		padding: 0 12px;
		border: 0;
		background: none;
		font-size: 15px;
		font-weight: 500;
		letter-spacing: -0.005em;
		cursor: pointer;
	}
	.item::after {
		content: '';
		position: absolute;
		left: 12px;
		right: 12px;
		bottom: 7px;
		height: 1px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: 0 50%;
		transition: transform 0.28s var(--ease);
	}
	.item:hover::after,
	.item.on::after {
		transform: none;
	}

	.right {
		display: flex;
		align-items: center;
		gap: 22px;
		margin-left: 44px;
	}
	.lang {
		display: inline-flex;
		gap: 12px;
		font-size: 13.5px;
		letter-spacing: 0.03em;
	}
	.lang b {
		font-weight: 600;
	}
	.lang a {
		color: var(--ink-3);
		font-weight: 500;
		transition: color 0.18s var(--ease);
	}
	.lang a:hover {
		color: var(--ink);
	}
	.cwrap {
		position: relative;
	}
	.contact,
	.menu {
		min-height: 38px;
		padding: 0 18px;
		border: 0;
		border-radius: 999px;
		background: none;
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
		box-shadow: inset 0 0 0 1px var(--line-2);
		transition:
			background 0.2s var(--ease),
			color 0.2s var(--ease),
			box-shadow 0.2s var(--ease);
	}
	.contact:hover,
	.menu:hover {
		box-shadow: inset 0 0 0 1px var(--ink);
	}
	.contact.on {
		background: var(--ink);
		color: var(--paper);
		box-shadow: none;
	}
	.menu {
		display: none;
	}

	.cpanel {
		position: absolute;
		right: 0;
		top: calc(100% + 12px);
		width: 320px;
		padding: 6px;
		border-radius: 10px;
		background: #fff;
		color: var(--ink);
		box-shadow:
			0 0 0 1px var(--line),
			0 20px 40px -18px rgb(23 24 27 / 0.28);
		animation: drop 0.18s var(--ease);
	}
	.cpanel a {
		display: block;
		padding: 12px 14px;
		border-radius: 6px;
		transition: background 0.16s var(--ease);
	}
	.cpanel a:hover,
	.cpanel a:focus-visible {
		background: var(--paper);
	}
	.cpanel strong {
		display: block;
		font-size: 15px;
		font-weight: 600;
	}
	.cpanel span {
		display: block;
		margin-top: 2px;
		font-size: 13.5px;
		line-height: 1.45;
		color: var(--ink-3);
	}

	/* the research panel: a sheet under the line, as wide as the window (it comes right after its
	   button so that the keyboard reaches it next) */
	.panel {
		position: absolute;
		left: 0;
		right: 0;
		top: 100%;
		max-height: calc(100svh - var(--head));
		overflow-y: auto;
		overscroll-behavior: contain;
		background: var(--paper);
		box-shadow:
			inset 0 1px 0 var(--line),
			0 30px 50px -30px rgb(23 24 27 / 0.3);
		animation: drop 0.22s var(--ease);
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr);
		gap: 64px;
		padding: 40px var(--gut) 48px;
	}
	.intro {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 22px;
	}
	.say {
		max-width: 14em;
		font-size: var(--t-2);
		line-height: 1.18;
		font-weight: 300;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.areas {
		display: grid;
		border-top: 1px solid var(--line);
	}
	.areas a {
		display: flex;
		align-items: center;
		gap: 20px;
		padding: 12px 0;
		border-bottom: 1px solid var(--line);
	}
	.tile {
		position: relative;
		flex: none;
		width: 88px;
		height: 56px;
		overflow: hidden;
		border-radius: 3px;
		background: var(--sky);
	}
	.tile img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 0.5s var(--ease);
	}
	.areas a:hover .tile img,
	.areas a:focus-visible .tile img {
		transform: scale(1.06);
	}
	.txt strong {
		display: block;
		font-size: 17px;
		line-height: 1.3;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	.txt em {
		display: block;
		margin-top: 2px;
		font-style: normal;
		font-size: 14px;
		line-height: 1.45;
		color: var(--ink-3);
	}
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 20;
		background: rgb(23 24 27 / 0.18);
		animation: fade 0.22s var(--ease);
	}

	/* the narrow window: everything behind one button */
	.sheet {
		position: absolute;
		left: 0;
		right: 0;
		top: 100%;
		max-height: calc(100svh - var(--head));
		overflow-y: auto;
		padding: 8px var(--gut) 32px;
		background: var(--paper);
		box-shadow: inset 0 1px 0 var(--line);
	}
	.sheet .big a {
		display: block;
		padding: 9px 0;
		font-size: 26px;
		font-weight: 300;
		letter-spacing: -0.02em;
	}
	.sheet .small {
		margin-top: 18px;
		padding-top: 14px;
		border-top: 1px solid var(--line);
	}
	.sheet .small a {
		display: block;
		padding: 7px 0;
		font-size: 16px;
		color: var(--ink-2);
	}
	.lang.in {
		margin-top: 22px;
		font-size: 15px;
	}

	@keyframes drop {
		from {
			opacity: 0;
			transform: translateY(-6px);
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	@media (max-width: 1100px) {
		.item {
			padding: 0 9px;
		}
		.item::after {
			left: 9px;
			right: 9px;
		}
		.right {
			margin-left: 28px;
		}
	}
	@media (max-width: 900px) {
		.main,
		.right > .lang,
		.cwrap {
			display: none;
		}
		.right {
			margin-left: auto;
		}
		.menu {
			display: inline-block;
		}
	}
</style>
