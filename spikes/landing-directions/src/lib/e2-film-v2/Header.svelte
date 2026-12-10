<script lang="ts">
	// The head line: the wordmark and the five menu names on the left, the language pair and the
	// Contact button on the right. Research opens a strip of the film's five frames; Contact opens a
	// small panel with the two ways to write to the lab, each leading to its own page.
	// Over the film the line is clear and its words white. Over paper it is paper, no taller than the
	// line itself; what scrolls up to it thins out before it gets there (motion.ts).
	import { tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { menu, t, ways } from '#lib/site/copy.js';
	import { topics } from '#lib/site/topics.js';
	import { addressOf, getSite, media } from './context.js';
	import { say } from './copy.js';
	import { still } from './film/index.js';
	import Held from './Held.svelte';
	import { nameParts } from './lines.js';
	import { carry } from './motion.js';

	const site = getSite();
	const lang = $derived(site.lang);

	type Open = 'research' | 'contact' | 'menu' | null;
	let open: Open = $state(null);
	/** What is behind the line: a film frame, the film's slate (the doors, the foot), or paper. */
	let ground = $state<'film' | 'slate' | 'paper'>('film');

	const section = $derived(site.path.split('/')[0] || 'home');
	const dark = $derived(ground !== 'paper' || open === 'research' || open === 'menu');
	const wayLine = { students: say.panelStudy, collaboration: say.panelWork } as const;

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
	const close = () => {
		clearTimeout(timer);
		open = null;
	};
	afterNavigate(close);

	const enterResearch = (e: PointerEvent) => {
		if (e.pointerType === 'mouse') wait(90, () => (open = 'research'));
	};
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

	let node: HTMLElement | undefined;
	const measure = () => {
		const h = node?.offsetHeight ?? 64;
		const behind = [...document.querySelectorAll<HTMLElement>('[data-film]')].find((el) => {
			const r = el.getBoundingClientRect();
			// The line takes a dark ground as soon as that ground reaches its foot, so its own paper never
			// hangs over the slate; a ground that ends exactly at the foot still lies behind all of it.
			return r.top <= h + 1 && r.bottom > h - 1;
		});
		ground = !behind ? 'paper' : behind.dataset.film === 'slate' ? 'slate' : 'film';
	};

	const head: Attachment<HTMLElement> = (el) => {
		node = el;
		// The Research panel sits below the whole line, so the tab order is stitched by hand: from the
		// Research name into the panel, and out of the panel's last link to the next menu name.
		const onTab = (e: KeyboardEvent) => {
			if (open !== 'research' || !researchPanel || !researchButton) return;
			const links = [...researchPanel.querySelectorAll<HTMLElement>('a[href]')];
			const now = document.activeElement;
			const go = (to: Element | null | undefined) => {
				if (!(to instanceof HTMLElement)) return;
				e.preventDefault();
				to.focus();
			};
			if (!e.shiftKey && now === researchButton) go(links[0]);
			else if (e.shiftKey && now === links[0]) go(researchButton);
			else if (!e.shiftKey && now === links.at(-1)) go(researchButton.nextElementSibling);
		};
		const shows = (x: Element) => x.getClientRects().length > 0;
		// The sheet covers the page, so while it is open Tab goes round the head line and the sheet
		// only. Every step is taken by hand: Safari's own Tab passes over links.
		const round = (e: KeyboardEvent) => {
			if (e.ctrlKey || e.metaKey) return;
			const stops = [...el.querySelectorAll<HTMLElement>('a[href], button')].filter(shows);
			if (!stops.length) return;
			e.preventDefault();
			const i = stops.indexOf(document.activeElement as HTMLElement);
			stops[i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
		};
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Tab') return open === 'menu' ? round(e) : onTab(e);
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
			if (el.contains(e.target as Node)) return;
			held = null;
			if (open) close();
		};
		// Keyboard focus that lands outside what is open closes it, so the focus never rests on
		// something a panel covers.
		const onFocusIn = (e: FocusEvent) => {
			const now = e.target;
			held = now instanceof HTMLElement && el.contains(now) ? now : null;
			if (!open || !(now instanceof Node)) return;
			const inside =
				open === 'research'
					? now === researchButton || researchPanel?.contains(now)
					: open === 'contact'
						? contactWrap?.contains(now)
						: el.contains(now);
			if (!inside) close();
		};
		const narrow = matchMedia('(max-width: 900px)');
		// What answers, in the other layout, to a control that is gone from this one.
		const answer = (was: HTMLElement) => {
			if (narrow.matches) return menuButton;
			const href = was.getAttribute('href');
			const same = href && [...el.querySelectorAll('a')].find((a) => a.getAttribute('href') === href && shows(a));
			if (same) return same;
			return href?.includes('/contact/') ? contactButton : researchButton;
		};
		const onWidth = async () => {
			const now = document.activeElement;
			const was = now instanceof HTMLElement && now !== document.body ? (el.contains(now) ? now : null) : held;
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
					measure();
				});
		};
		el.addEventListener('pointerleave', leaveHead);
		narrow.addEventListener('change', onWidth);
		addEventListener('keydown', onKey);
		addEventListener('focusin', onFocusIn);
		addEventListener('pointerdown', onDown);
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onScroll);
		measure();
		return () => {
			el.removeEventListener('pointerleave', leaveHead);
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
	const panel: Attachment<HTMLElement> = (el) => {
		el.addEventListener('pointerenter', stay);
		return () => el.removeEventListener('pointerenter', stay);
	};
	afterNavigate(() => measure());
</script>

{#snippet langs()}
	{#each ['en', 'ko'] as const as l (l)}
		{#if l === lang}
			<b aria-current="true">{l.toUpperCase()}</b>
		{:else}
			<a href={addressOf(l, site.path) + site.search} hreflang={l} lang={l} aria-label={l === 'ko' ? '한국어' : 'English'}>{l.toUpperCase()}</a>
		{/if}
	{/each}
{/snippet}

<header class="top" class:dark class:slate={ground === 'slate'} class:solid={open === 'research' || open === 'menu'} {@attach head}>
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
				aria-controls="e2-research"
				onclick={() => toggle('research')}
				onpointerenter={enterResearch}>Research</button
			>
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
			<span class="lang" role="group" aria-label={t.language[lang]}>{@render langs()}</span>
			<div class="cwrap" bind:this={contactWrap}>
				<button
					bind:this={contactButton}
					type="button"
					class="contact"
					lang="en"
					aria-expanded={open === 'contact'}
					aria-controls="e2-contact"
					onclick={() => toggle('contact')}>Contact</button
				>
				{#if open === 'contact'}
					<div class="cpanel" id="e2-contact">
						{#each ways as w, i (w.id)}
							{#if i}<hr />{/if}
							<a href={site.to(w.path)}>
								<strong lang="en">{w.name}</strong>
								<span>{wayLine[w.id][lang]}</span>
							</a>
						{/each}
					</div>
				{/if}
			</div>
			<button bind:this={menuButton} type="button" class="menu" aria-expanded={open === 'menu'} aria-controls="e2-menu" onclick={() => toggle('menu')}
				>{open === 'menu' ? t.close[lang] : t.menuButton[lang]}</button
			>
		</div>
	</div>

	{#if open === 'research'}
		<div bind:this={researchPanel} class="panel" id="e2-research" {@attach panel}>
			<div class="wrap">
				<ul class="frames">
					{#each topics as topic (topic.id)}
						<li>
							<a href={site.to(`research/${topic.slug}/`)} onclick={(e) => carry(e, e.currentTarget.querySelector<HTMLElement>('.shot'))}>
								<span class="shot"><img src={media(still(topic.id, 's'))} alt="" loading="lazy" decoding="async" /></span>
								<strong lang="en"><Held parts={nameParts(topic)} /></strong>
								<span class="about"><Held text={topic.about[lang]} /></span>
							</a>
						</li>
					{/each}
				</ul>
				<p class="foot"><a class="all" href={site.to('research/')}>{t.allAreas[lang]}</a></p>
			</div>
		</div>
	{/if}

	{#if open === 'menu'}
		<div class="sheet" id="e2-menu">
			<div class="wrap">
				<ul class="big" lang="en">
					{#each menu as m (m.id)}
						<li><a href={site.to(m.path)} aria-current={section === m.id ? 'page' : undefined}>{m.name}</a></li>
					{/each}
				</ul>
				<ul class="less" lang="en">
					{#each topics as topic (topic.id)}
						<li><a href={site.to(`research/${topic.slug}/`)}><Held parts={nameParts(topic)} /></a></li>
					{/each}
				</ul>
				<ul class="less" lang="en">
					{#each ways as w (w.id)}
						<li><a href={site.to(w.path)}>{w.name}</a></li>
					{/each}
				</ul>
				<p class="lang in">{@render langs()}</p>
			</div>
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
		z-index: 40;
		color: var(--ink);
		transition: color 0.2s var(--ease);
	}
	/* The line's ground ends at its foot: nothing hangs over the page below it. */
	.top::before {
		content: '';
		position: absolute;
		inset: 0;
		background: var(--paper);
		pointer-events: none;
		transition: opacity 0.2s var(--ease);
	}
	.top.dark {
		color: #fff;
	}
	.top.dark::before {
		opacity: 0;
	}
	/* Over the slate, and with a panel open, the line has the slate's own ground. */
	.top.slate::before,
	.top.solid::before {
		opacity: 1;
		background: var(--film);
	}
	/* The full width of the window: the mark at the left margin, the five menus in the middle, the
	   languages and Contact at the right margin. A side never gives up room its own things need, so in
	   a tight window the menus lean off centre rather than run into either. */
	.bar {
		position: relative;
		display: grid;
		grid-template-columns: minmax(max-content, 1fr) auto minmax(max-content, 1fr);
		align-items: center;
		gap: 24px;
		height: var(--head);
	}
	.mark {
		justify-self: start;
		display: flex;
		align-items: center;
		padding: 6px 0;
	}
	.main {
		display: flex;
		align-items: center;
		gap: 4px;
	}
	.item {
		position: relative;
		padding: 8px 12px;
		border: 0;
		background: none;
		font-size: 15.5px;
		line-height: 1.2;
		cursor: pointer;
		white-space: nowrap;
	}
	.item::after {
		content: '';
		position: absolute;
		left: 12px;
		right: 12px;
		bottom: 3px;
		height: 1.5px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.22s var(--ease);
	}
	.item:hover::after,
	.item:focus-visible::after,
	.item.on::after {
		transform: scaleX(1);
	}
	.right {
		justify-self: end;
		display: flex;
		align-items: center;
		gap: 20px;
	}
	.lang {
		display: flex;
		gap: 10px;
		font-size: 13.5px;
		letter-spacing: 0.02em;
	}
	.lang b {
		font-weight: 500;
	}
	.lang a {
		opacity: 0.78;
	}
	.lang a:hover,
	.lang a:focus-visible {
		opacity: 1;
	}
	.cwrap {
		position: relative;
	}
	.contact,
	.menu {
		padding: 8px 16px;
		border: 1px solid currentColor;
		border-radius: 999px;
		background: transparent;
		font-size: 15px;
		line-height: 1.2;
		cursor: pointer;
		transition:
			background 0.18s var(--ease),
			color 0.18s var(--ease);
	}
	.contact:hover,
	.contact[aria-expanded='true'],
	.menu:hover,
	.menu[aria-expanded='true'] {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--paper);
	}
	.dark .contact:hover,
	.dark .contact[aria-expanded='true'],
	.dark .menu:hover,
	.dark .menu[aria-expanded='true'] {
		background: #fff;
		border-color: #fff;
		color: var(--film);
	}
	.menu {
		display: none;
	}
	.cpanel {
		position: absolute;
		right: 0;
		top: calc(100% + 10px);
		width: 300px;
		padding: 8px;
		border-radius: 8px;
		background: var(--film);
		color: #fff;
		display: grid;
	}
	.cpanel a {
		display: grid;
		gap: 2px;
		padding: 12px 14px;
		border-radius: 5px;
	}
	/* The two ways are parted by a straight line of their own, clear of the rounded rows. */
	.cpanel hr {
		height: 1px;
		margin: 3px 14px;
		border: 0;
		background: rgb(255 255 255 / 0.14);
	}
	.cpanel a:hover,
	.cpanel a:focus-visible {
		background: var(--film-2);
	}
	.cpanel strong {
		font-weight: 480;
		font-size: 16px;
	}
	.cpanel span {
		font-size: 14px;
		color: var(--on-film-2);
	}

	/* In a low window the panel scrolls within what is left under the line. */
	.panel {
		position: relative;
		max-height: calc(100dvh - var(--head));
		overflow-y: auto;
		background: var(--film);
		color: #fff;
		padding: 18px 0 30px;
	}
	.frames {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		gap: 14px;
	}
	.frames a {
		display: grid;
		gap: 3px;
	}
	.shot {
		display: block;
		aspect-ratio: 16 / 10;
		overflow: hidden;
		border-radius: 4px;
		margin-bottom: 9px;
		background: var(--film-2);
	}
	.shot img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		transition: transform 0.5s var(--ease);
	}
	.frames a:hover img,
	.frames a:focus-visible img {
		transform: scale(1.045);
	}
	.frames strong {
		font-weight: 480;
		font-size: 16px;
		line-height: 1.25;
		text-decoration: underline transparent;
		text-underline-offset: 0.22em;
		text-decoration-thickness: 1px;
		transition: text-decoration-color 0.18s var(--ease);
	}
	.frames a:hover strong,
	.frames a:focus-visible strong {
		text-decoration-color: currentColor;
	}
	.about {
		font-size: 13.5px;
		line-height: 1.4;
		color: var(--on-film-2);
	}
	.foot {
		margin-top: 22px;
		font-size: 15px;
	}
	.all {
		text-decoration: underline;
		text-underline-offset: 0.22em;
		text-decoration-thickness: 1px;
		text-decoration-color: rgb(255 255 255 / 0.45);
	}
	.all:hover,
	.all:focus-visible {
		text-decoration-color: #fff;
	}
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 35;
		background: rgb(10 13 16 / 0.5);
	}

	.sheet {
		position: relative;
		background: var(--film);
		color: #fff;
		height: calc(100dvh - var(--head));
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 8px 0 40px;
	}
	.big a {
		display: block;
		padding: 9px 0;
		font-size: 28px;
		line-height: 1.15;
		font-weight: 460;
		font-stretch: 90%;
		letter-spacing: -0.012em;
	}
	.less {
		margin-top: 22px;
		padding-top: 18px;
		border-top: 1px solid rgb(255 255 255 / 0.16);
	}
	.less a {
		display: block;
		padding: 7px 0;
		font-size: 17px;
		color: rgb(255 255 255 / 0.86);
	}
	.lang.in {
		margin-top: 26px;
		font-size: 15px;
		gap: 16px;
	}
	.lang.in :global(a) {
		padding: 6px 0;
	}

	@media (max-width: 900px) {
		.main,
		.cwrap,
		.right > .lang {
			display: none;
		}
		.bar {
			display: flex;
			justify-content: space-between;
		}
		.menu {
			display: block;
		}
	}
	@media (max-width: 1100px) and (min-width: 901px) {
		.bar {
			gap: 20px;
		}
		.item {
			padding: 8px 8px;
		}
		.item::after {
			left: 8px;
			right: 8px;
		}
	}
</style>
