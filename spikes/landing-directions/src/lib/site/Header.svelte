<script lang="ts">
	// The head line: the wordmark and the five menu names on the left, the language pair and the
	// Contact button on the right. Research opens a panel with the research areas; Contact opens a
	// small panel with the two ways to write to the lab, each leading to its own page.
	// Over the dark opening of a research area's page the line is clear and its text white, until
	// the opening has scrolled away or a panel opens.
	import { afterNavigate } from '$app/navigation';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import TopicArt from './TopicArt.svelte';
	import { addressOf, getSite } from './context.js';
	import { menu, t, ways } from './copy.js';
	import { topics } from './topics.js';

	const site = getSite();
	const lang = $derived(site.lang);

	type Open = 'research' | 'contact' | 'menu' | null;
	let open: Open = $state(null);
	/** the dark opening of a research area's page is still behind the line */
	let overHero = $state(true);
	let raised = $state(false);

	const section = $derived(site.path.split('/')[0] || 'home');
	const onArea = $derived(/^research\/[^/]+\/$/.test(site.path));
	const dark = $derived(onArea && overHero && open !== 'research' && open !== 'menu');
	const other = $derived(lang === 'en' ? 'ko' : 'en');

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
		let raf = 0;
		const measure = () => {
			raf = 0;
			const hero = document.querySelector('[data-st-hero]');
			overHero = hero ? hero.getBoundingClientRect().bottom > node.offsetHeight : false;
			raised = scrollY > 4;
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(measure);
		};
		node.addEventListener('pointerleave', leaveHead);
		narrow.addEventListener('change', onWidth);
		addEventListener('keydown', onKey);
		addEventListener('focusin', onFocusIn);
		addEventListener('pointerdown', onDown);
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onScroll);
		measure();
		return () => {
			node.removeEventListener('pointerleave', leaveHead);
			narrow.removeEventListener('change', onWidth);
			removeEventListener('keydown', onKey);
			removeEventListener('focusin', onFocusIn);
			removeEventListener('pointerdown', onDown);
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onScroll);
			if (raf) cancelAnimationFrame(raf);
			clearTimeout(timer);
		};
	};

	/** The panel keeps itself open once the mouse is in it. */
	const panel: Attachment<HTMLElement> = (node) => {
		node.addEventListener('pointerenter', stay);
		return () => node.removeEventListener('pointerenter', stay);
	};

	// A page change moves the opening under the line again (or takes it away).
	afterNavigate(() => {
		const hero = document.querySelector('[data-st-hero]');
		overHero = hero ? hero.getBoundingClientRect().bottom > 72 : false;
	});
</script>

<header class="top" class:dark class:raised={raised && !dark} {@attach head}>
	<div class="wrap bar">
		<a class="mark" href={site.to()} aria-label={t.home[lang]}><Wordmark size="m" /></a>

		<nav class="main" aria-label="Main">
			<button
				bind:this={researchButton}
				type="button"
				class="item"
				lang="en"
				class:on={section === 'research' || open === 'research'}
				aria-expanded={open === 'research'}
				aria-controls="st-research"
				onclick={() => toggle('research')}
				onpointerenter={enterResearch}>Research</button
			>
			{#if open === 'research'}
				<div bind:this={researchPanel} class="panel" id="st-research" {@attach panel}>
					<div class="wrap cols">
						<div class="intro">
							<p class="say">{t.panelHead[lang]}</p>
							<a class="btn quiet" href={site.to('research/')}>{t.allAreas[lang]}</a>
						</div>
						<ul class="areas">
							{#each topics as topic (topic.id)}
								<li>
									<a href={site.to(`research/${topic.slug}/`)} style:--h={topic.hue}>
										<span class="tile"><TopicArt id={topic.id} /></span>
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
					aria-controls="st-contact"
					onclick={() => toggle('contact')}>Contact</button
				>
				{#if open === 'contact'}
					<div class="cpanel" id="st-contact">
						{#each ways as w (w.id)}
							<a href={site.to(w.path)}>
								<strong lang="en">{w.name}</strong>
								<span>{w.title[lang]}</span>
							</a>
						{/each}
					</div>
				{/if}
			</div>
			<button bind:this={menuButton} type="button" class="menu" aria-expanded={open === 'menu'} aria-controls="st-menu" onclick={() => toggle('menu')}
				>{open === 'menu' ? t.close[lang] : t.menuButton[lang]}</button
			>
		</div>
	</div>

	{#if open === 'menu'}
		<div class="sheet" id="st-menu">
			<div class="wrap">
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
		</div>
	{/if}
</header>
{#if open === 'research' || open === 'menu'}
	<div class="scrim" aria-hidden="true"></div>
{/if}

<style>
	.top {
		position: sticky;
		top: 0;
		z-index: 30;
		background: var(--bg);
		color: var(--ink);
		transition:
			background 0.22s var(--ease),
			color 0.22s var(--ease),
			box-shadow 0.22s var(--ease);
	}
	.top.raised {
		box-shadow: 0 1px 0 var(--line);
	}
	.top.dark {
		background: transparent;
		color: #fff;
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 36px;
		height: var(--head);
	}
	.mark {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.main {
		display: flex;
		gap: 2px;
	}
	.item {
		display: inline-flex;
		align-items: center;
		min-height: 38px;
		padding: 0 14px;
		border: 0;
		border-radius: 999px;
		background: none;
		font-size: 15.5px;
		font-weight: 520;
		letter-spacing: -0.004em;
		cursor: pointer;
		transition: background 0.18s var(--ease);
	}
	.item:hover,
	.item.on {
		background: rgb(23 24 27 / 0.06);
	}
	.dark .item:hover,
	.dark .item.on {
		background: rgb(255 255 255 / 0.14);
	}

	.right {
		display: flex;
		align-items: center;
		gap: 22px;
		margin-left: auto;
	}
	.lang {
		display: inline-flex;
		gap: 12px;
		font-size: 14px;
		letter-spacing: 0.02em;
	}
	.lang b {
		font-weight: 680;
	}
	.lang a {
		color: var(--ink-3);
		font-weight: 520;
		transition: color 0.18s var(--ease);
	}
	.lang a:hover {
		color: var(--ink);
	}
	.dark .lang a {
		color: rgb(255 255 255 / 0.66);
	}
	.dark .lang a:hover {
		color: #fff;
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
		font-size: 15.5px;
		font-weight: 520;
		cursor: pointer;
		box-shadow: inset 0 0 0 1px rgb(23 24 27 / 0.2);
		transition:
			background 0.18s var(--ease),
			color 0.18s var(--ease),
			box-shadow 0.18s var(--ease);
	}
	.contact:hover {
		box-shadow: inset 0 0 0 1px var(--ink);
	}
	.contact.on {
		background: var(--ink);
		color: #fff;
		box-shadow: none;
	}
	.dark .contact {
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.4);
	}
	.dark .contact:hover {
		box-shadow: inset 0 0 0 1px #fff;
	}
	.dark .contact.on {
		background: #fff;
		color: var(--ink);
	}
	.menu {
		display: none;
	}

	.cpanel {
		position: absolute;
		right: 0;
		top: calc(100% + 10px);
		width: 320px;
		padding: 8px;
		border-radius: 16px;
		background: #fff;
		color: var(--ink);
		box-shadow:
			0 0 0 1px rgb(23 24 27 / 0.08),
			0 18px 40px -12px rgb(23 24 27 / 0.22);
		animation: drop 0.16s var(--ease);
	}
	.cpanel a {
		display: block;
		padding: 12px 14px;
		border-radius: 10px;
		transition: background 0.16s var(--ease);
	}
	.cpanel a:hover,
	.cpanel a:focus-visible {
		background: var(--soft);
	}
	.cpanel strong {
		display: block;
		font-size: 15.5px;
		font-weight: 600;
	}
	.cpanel span {
		display: block;
		margin-top: 2px;
		font-size: 13.5px;
		line-height: 1.4;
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
		background: var(--bg);
		box-shadow:
			inset 0 1px 0 var(--line),
			0 28px 48px -28px rgb(23 24 27 / 0.3);
		animation: drop 0.2s var(--ease);
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.25fr);
		gap: 72px;
		padding: 44px 0 52px;
	}
	.intro {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 28px;
	}
	.say {
		max-width: 13em;
		font-size: 32px;
		line-height: 1.16;
		font-weight: 540;
		letter-spacing: -0.024em;
		text-wrap: balance;
	}
	.areas {
		display: grid;
	}
	.areas a {
		display: flex;
		align-items: center;
		gap: 18px;
		min-height: 72px;
		padding: 8px 12px;
		margin-inline: -12px;
		border-radius: 14px;
		transition: background 0.16s var(--ease);
	}
	.areas a:hover,
	.areas a:focus-visible {
		background: var(--soft);
	}
	.tile {
		flex: none;
		display: grid;
		place-items: center;
		width: 52px;
		height: 52px;
		padding: 9px;
		border-radius: 13px;
		background: hsl(var(--h) 64% 96%);
		color: hsl(var(--h) 58% 36%);
		box-shadow: inset 0 0 0 1px hsl(var(--h) 48% 89%);
		transition:
			background 0.2s var(--ease),
			color 0.2s var(--ease);
	}
	.tile :global(.q),
	.tile :global(.d) {
		display: none;
	}
	.areas a:hover .tile,
	.areas a:focus-visible .tile {
		background: hsl(var(--h) 46% 16%);
		color: hsl(var(--h) 86% 84%);
	}
	.txt strong {
		display: block;
		font-size: 18px;
		line-height: 1.25;
		font-weight: 560;
		letter-spacing: -0.012em;
	}
	.txt em {
		display: block;
		margin-top: 3px;
		font-style: normal;
		font-size: 14.5px;
		line-height: 1.4;
		color: var(--ink-3);
	}
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 20;
		background: rgb(23 24 27 / 0.32);
		animation: fade 0.2s var(--ease);
	}

	/* the narrow window: everything behind one button */
	.sheet {
		position: absolute;
		left: 0;
		right: 0;
		top: 100%;
		max-height: calc(100svh - var(--head));
		overflow-y: auto;
		padding: 12px 0 32px;
		background: var(--bg);
		box-shadow: inset 0 1px 0 var(--line);
	}
	.sheet .big a {
		display: block;
		padding: 10px 0;
		font-size: 26px;
		font-weight: 560;
		letter-spacing: -0.02em;
	}
	.sheet .small {
		margin-top: 18px;
		padding-top: 14px;
		border-top: 1px solid var(--line);
	}
	.sheet .small a {
		display: block;
		padding: 8px 0;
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

	@media (max-width: 1040px) {
		.bar {
			gap: 20px;
		}
		.item {
			padding: 0 11px;
		}
		.cols {
			gap: 40px;
		}
	}
	@media (max-width: 900px) {
		.main,
		.right > .lang,
		.cwrap {
			display: none;
		}
		.menu {
			display: inline-block;
		}
		.dark .menu {
			box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.4);
		}
	}
</style>
