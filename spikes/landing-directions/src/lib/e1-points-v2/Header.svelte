<script lang="ts">
	// The head line runs the whole width of the window: the wordmark on the left margin, and on the
	// right the five menu names, the language pair and the Contact button. Research opens a panel with the research areas, each with the
	// still of its place; Contact opens a small panel with the two ways to write to the lab.
	// The line is clear over a picture (the landing's stage, the head of an area's page) and takes
	// the night ground once the page has moved under it or something is open.
	import { afterNavigate } from '$app/navigation';
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { menu, t, ways } from '#lib/site/copy.js';
	import { topics } from '#lib/site/topics.js';
	import { addressOf, carry, getSite, still } from './context.js';
	import { say } from './copy.js';

	const site = getSite();
	const lang = $derived(site.lang);

	type Open = 'research' | 'contact' | 'menu' | null;
	let open: Open = $state(null);
	/** a picture is still behind the line */
	let overPicture = $state(true);

	const section = $derived(site.path.split('/')[0] || 'home');
	const clear = $derived(overPicture && open !== 'research' && open !== 'menu');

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
	const toggleMenu = () => {
		// Safari does not focus a pressed button, so closing hands the focus back itself
		if (open === 'menu') menuButton?.focus();
		toggle('menu');
	};

	const measure = (node: HTMLElement) => {
		const h = node.offsetHeight;
		overPicture = [...document.querySelectorAll('[data-e1v2-under]')].some((el) => {
			const r = el.getBoundingClientRect();
			return r.top <= h && r.bottom > h;
		});
	};

	const head: Attachment<HTMLElement> = (node) => {
		const shows = (x: Element) => x.getClientRects().length > 0;
		// The sheet covers the page, so while it is open Tab goes round the head line and the sheet
		// only. Every step is taken by hand: Safari's own Tab passes over links.
		const round = (e: KeyboardEvent) => {
			if (e.ctrlKey || e.metaKey) return;
			const stops = [...node.querySelectorAll<HTMLElement>('a[href], button')].filter((x) => shows(x) && x.tabIndex >= 0);
			if (!stops.length) return;
			e.preventDefault();
			const i = stops.indexOf(document.activeElement as HTMLElement);
			stops[i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
		};
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Tab' && open === 'menu') return round(e);
			if (e.key !== 'Escape') return;
			clearTimeout(timer);
			if (!open) return;
			const back = open === 'research' ? researchButton : open === 'contact' ? contactButton : menuButton;
			close();
			back?.focus();
		};
		// The control of the head line that held the focus, kept because a change of width can hide it
		// (and drop the focus) before the change is told.
		let held: HTMLElement | null = null;
		const onDown = (e: PointerEvent) => {
			if (node.contains(e.target as Node)) return;
			held = null;
			if (open) close();
		};
		// Keyboard focus that lands outside what is open closes it, so the focus never rests on
		// something a panel covers.
		const onFocusIn = (e: FocusEvent) => {
			const now = e.target;
			held = now instanceof HTMLElement && node.contains(now) ? now : null;
			if (!open || !(now instanceof Node)) return;
			const inside =
				open === 'research'
					? now === researchButton || researchPanel?.contains(now)
					: open === 'contact'
						? contactWrap?.contains(now)
						: node.contains(now);
			if (!inside) close();
		};
		// The wide and the phone window have different things to open. What was open closes; the focus
		// stays on the same control if it still shows, or goes to what answers to it in the other layout.
		const phone = matchMedia('(max-width: 900px)');
		const answer = (was: HTMLElement) => {
			if (phone.matches) return menuButton;
			const href = was.getAttribute('href');
			const same = href && [...node.querySelectorAll('a')].find((a) => a.getAttribute('href') === href && shows(a));
			if (same) return same;
			return href?.includes('/contact/') ? contactButton : researchButton;
		};
		const onWidth = async () => {
			const now = document.activeElement;
			const was = now instanceof HTMLElement && now !== document.body ? (node.contains(now) ? now : null) : held;
			close();
			if (!was) return;
			await tick();
			(was.isConnected && shows(was) ? was : answer(was))?.focus();
		};
		let raf = 0;
		const onScroll = () => {
			if (!raf)
				raf = requestAnimationFrame(() => {
					raf = 0;
					measure(node);
				});
		};
		node.addEventListener('pointerleave', leaveHead);
		phone.addEventListener('change', onWidth);
		addEventListener('keydown', onKey);
		addEventListener('focusin', onFocusIn);
		addEventListener('pointerdown', onDown);
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onScroll);
		measure(node);
		// A page change moves a picture under the line again (or takes it away).
		const stop = afterNavigateLater(() => measure(node));
		return () => {
			stop();
			node.removeEventListener('pointerleave', leaveHead);
			phone.removeEventListener('change', onWidth);
			removeEventListener('keydown', onKey);
			removeEventListener('focusin', onFocusIn);
			removeEventListener('pointerdown', onDown);
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onScroll);
			if (raf) cancelAnimationFrame(raf);
			clearTimeout(timer);
		};
	};

	// The pages tell the line they have changed (afterNavigate belongs to the component, the
	// measuring to the element).
	let onPage: (() => void) | undefined;
	const afterNavigateLater = (fn: () => void) => {
		onPage = fn;
		return () => {
			onPage = undefined;
		};
	};
	afterNavigate(() => onPage?.());

	/** The panel keeps itself open once the mouse is in it. */
	const panel: Attachment<HTMLElement> = (node) => {
		node.addEventListener('pointerenter', stay);
		return () => node.removeEventListener('pointerenter', stay);
	};

	// The open sheet is the whole screen: the page behind it neither scrolls nor takes the focus,
	// and the focus starts inside the sheet. Closing it (also when the window grows wide) hands the
	// page back.
	const sheet: Attachment<HTMLElement> = (node) => {
		const root = document.documentElement;
		const was = root.style.overflow;
		root.style.overflow = 'hidden';
		const header = node.closest('header')!;
		const behind = [...header.parentElement!.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el !== header && !el.inert);
		for (const el of behind) el.inert = true;
		node.querySelector('a')?.focus();
		return () => {
			root.style.overflow = was;
			for (const el of behind) el.inert = false;
		};
	};
</script>

<header class="top" class:clear class:panelled={open === 'research' || open === 'menu'} {@attach head}>
	<div class="wrap bar">
		<!-- under the open sheet the keyboard stays with the sheet and its Close button -->
		<a class="mark" href={site.to()} aria-label={t.home[lang]} tabindex={open === 'menu' ? -1 : undefined}><Wordmark size="m" /></a>

		<nav class="main" aria-label="Main">
			<button
				bind:this={researchButton}
				type="button"
				class="item"
				lang="en"
				class:on={section === 'research' || open === 'research'}
				aria-expanded={open === 'research'}
				aria-controls="e1v2-research"
				onclick={() => toggle('research')}
				onpointerenter={enterResearch}>Research</button
			>
			{#if open === 'research'}
				<div bind:this={researchPanel} class="panel" id="e1v2-research" {@attach panel}>
					<div class="wrap cols">
						<div class="intro">
							<p class="say">{t.panelHead[lang]}</p>
							<a class="link" href={site.to('research/')}>{t.allAreas[lang]}</a>
						</div>
						<ul class="areas">
							{#each topics as topic (topic.id)}
								<li>
									<a href={site.to(`research/${topic.slug}/`)} onclick={carry}>
										<span class="tile" data-e1v2-pic>
											<img src={still(topic.id, 'door')} alt="" width="600" height="750" loading="lazy" decoding="async" />
										</span>
										<strong lang="en">{topic.name}</strong>
										<em>{topic.about[lang]}</em>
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
					aria-controls="e1v2-contact"
					onclick={() => toggle('contact')}>Contact</button
				>
				{#if open === 'contact'}
					<div class="cpanel" id="e1v2-contact">
						{#each ways as w (w.id)}
							<a href={site.to(w.path)}>
								<strong lang="en">{w.name}</strong>
								<span>{w.title[lang]}</span>
							</a>
						{/each}
					</div>
				{/if}
			</div>
			<button bind:this={menuButton} type="button" class="menu" aria-expanded={open === 'menu'} aria-controls="e1v2-menu" onclick={toggleMenu}
				>{open === 'menu' ? t.close[lang] : t.menuButton[lang]}</button
			>
		</div>
	</div>

	{#if open === 'menu'}
		<div class="sheet" id="e1v2-menu" {@attach sheet}>
			<nav class="wrap" aria-label={say.menuTitle[lang]}>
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
			</nav>
		</div>
	{/if}
</header>
{#if open === 'research'}
	<div class="scrim" aria-hidden="true"></div>
{/if}

<style>
	.top {
		position: fixed;
		inset: 0 0 auto;
		z-index: 60;
		height: var(--head);
		/* the page's own ground, whole: nothing that passes under the head line shows through it */
		background: rgb(6 13 22);
		border-bottom: 1px dotted var(--rule);
		transition:
			background 0.3s,
			border-color 0.3s;
	}
	.top.clear {
		background: rgb(6 13 22 / 0);
		border-bottom-color: transparent;
	}
	.top.panelled {
		background: var(--bg-2);
	}
	.bar {
		display: flex;
		align-items: center;
		height: 100%;
		gap: clamp(18px, 2.6vw, 40px);
	}
	.mark {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: var(--ink);
	}
	.main {
		display: flex;
		align-items: center;
		gap: clamp(14px, 2.1vw, 30px);
		height: 100%;
		margin-left: auto;
	}
	.item {
		position: relative;
		display: inline-flex;
		align-items: center;
		height: 44px;
		font-size: 15.5px;
		font-weight: 480;
		color: var(--ink-2);
		white-space: nowrap;
		transition: color 0.2s;
	}
	.item:hover,
	.item.on {
		color: var(--ink);
	}
	/* where the reader is: a fine dotted line under the name */
	.item::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 7px;
		border-bottom: 1px dotted var(--amber);
		opacity: 0;
		transition: opacity 0.2s;
	}
	.item.on::after {
		opacity: 1;
	}
	.right {
		display: flex;
		align-items: center;
		gap: 18px;
	}
	.lang {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		font-size: 13.5px;
		letter-spacing: 0.04em;
	}
	.lang b,
	.lang a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 36px;
		height: 44px;
		font-weight: 520;
	}
	.lang b {
		color: var(--ink);
	}
	.lang a {
		color: var(--ink-3);
		transition: color 0.2s;
	}
	.lang a:hover {
		color: var(--ink);
	}
	.cwrap {
		position: relative;
	}
	.contact {
		height: 40px;
		padding: 0 16px;
		border: 1px solid var(--rule);
		border-radius: 2px;
		font-size: 15px;
		font-weight: 520;
		transition:
			border-color 0.2s,
			color 0.2s,
			background 0.2s;
	}
	.contact:hover,
	.contact.on {
		border-color: var(--amber);
		color: var(--amber);
	}
	.cpanel {
		position: absolute;
		right: 0;
		top: calc(100% + 12px);
		width: min(340px, calc(100vw - 2 * var(--pad)));
		background: var(--bg-2);
		border: 1px solid var(--rule-2);
		border-radius: 2px;
		box-shadow: 0 24px 60px rgb(0 0 0 / 0.5);
	}
	.cpanel a {
		display: block;
		padding: 16px 18px;
		transition: background 0.2s;
	}
	.cpanel a + a {
		border-top: 1px dotted var(--rule);
	}
	.cpanel a:hover {
		background: var(--bg-3);
	}
	.cpanel strong {
		display: block;
		font-size: 16px;
		font-weight: 560;
	}
	.cpanel a:hover strong {
		color: var(--amber);
	}
	.cpanel span {
		display: block;
		margin-top: 3px;
		font-size: 14.5px;
		color: var(--ink-2);
	}
	.menu {
		display: none;
		height: 44px;
		padding: 0 4px;
		font-size: 15.5px;
		font-weight: 520;
	}

	/* ---- the Research panel ---- */
	.panel {
		position: absolute;
		left: 0;
		right: 0;
		top: 100%;
		/* a low window: the panel ends at the window's edge and the rest is reached inside it */
		max-height: calc(100vh - var(--head));
		max-height: calc(100dvh - var(--head));
		overflow-y: auto;
		overscroll-behavior: contain;
		background: var(--bg-2);
		border-bottom: 1px dotted var(--rule);
		box-shadow: 0 40px 80px rgb(0 0 0 / 0.45);
		animation: e1v2-open 0.26s var(--ease);
	}
	@keyframes e1v2-open {
		from {
			opacity: 0;
			transform: translateY(-6px);
		}
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(200px, 0.8fr) minmax(0, 4fr);
		gap: clamp(24px, 4vw, 64px);
		padding-block: 34px 40px;
	}
	.say {
		max-width: 15ch;
		font-family: var(--display);
		font-size: 22px;
		line-height: 1.22;
		font-weight: 380;
		letter-spacing: -0.012em;
		margin-bottom: 18px;
		text-wrap: balance;
	}
	.intro .link {
		font-size: 15px;
		color: var(--ink-2);
	}
	.areas {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
		gap: 20px;
	}
	.areas a {
		display: block;
	}
	.tile {
		display: block;
		aspect-ratio: 5 / 4;
		overflow: hidden;
		background: var(--bg);
		margin-bottom: 12px;
	}
	.tile img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0.82;
		transition:
			opacity 0.3s,
			transform 0.6s var(--ease);
	}
	.areas a:hover img,
	.areas a:focus-visible img {
		opacity: 1;
		transform: scale(1.035);
	}
	.areas strong {
		display: block;
		font-family: var(--display);
		font-size: 16.5px;
		line-height: 1.22;
		font-weight: 460;
		letter-spacing: -0.008em;
		text-wrap: balance;
	}
	.areas a:hover strong {
		color: var(--amber);
	}
	.areas em {
		display: block;
		margin-top: 5px;
		font-style: normal;
		font-size: 14px;
		line-height: 1.4;
		color: var(--ink-3);
		text-wrap: pretty;
	}
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 50;
		background: rgb(3 7 12 / 0.6);
	}

	/* ---- the phone window ---- */
	.sheet {
		position: fixed;
		inset: var(--head) 0 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		background: var(--bg-2);
		padding-block: 22px 48px;
	}
	.big a {
		display: flex;
		align-items: center;
		min-height: 58px;
		font-family: var(--display);
		font-size: 30px;
		font-weight: 360;
		letter-spacing: -0.02em;
	}
	.big a[aria-current='page'] {
		color: var(--amber);
	}
	.small {
		margin-top: 20px;
		padding-top: 12px;
		border-top: 1px dotted var(--rule);
	}
	.small a {
		display: flex;
		align-items: center;
		min-height: 44px;
		font-size: 16.5px;
		color: var(--ink-2);
	}
	.lang.in {
		margin-top: 20px;
		padding-top: 12px;
		border-top: 1px dotted var(--rule);
	}
	@media (max-width: 900px) {
		.main,
		.right > .lang,
		.cwrap {
			display: none;
		}
		.menu {
			display: inline-flex;
			align-items: center;
		}
		.right {
			margin-left: auto;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.panel {
			animation: none;
		}
	}
</style>
