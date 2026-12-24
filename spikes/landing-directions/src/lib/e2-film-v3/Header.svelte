<script lang="ts">
	// The head line: the wordmark and the five menu names on the left, the language pair and the
	// Contact button on the right. Research, Publications and Software each open a panel on the film's
	// own ground under the line: the five frames of the film, the three kinds of publication with the
	// latest paper of each, the lab's open-source tools. Contact opens a small panel with the two ways
	// to write to the lab, each leading to its own page. Without boxes (?box=, box.svelte.ts) Contact is a
	// word like the five names, and a narrow window's menu is six names in one column (Menu).
	// Over the film the line is clear and its words white. Over paper it is paper, no taller than the
	// line itself; what scrolls up to it thins out before it gets there (motion.ts).
	import { tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { menu, t, ways } from '#lib/site/copy.js';
	import { repos } from '#lib/site/facts.js';
	import { recent, topics } from '#lib/site/topics.js';
	import { shell } from './box.svelte.js';
	import { addressOf, getSite, media, toolId } from './context.js';
	import { byScroll } from './film/story.js';
	import { say } from './copy.js';
	import { still } from './film/index.js';
	import Held from './Held.svelte';
	import { nameParts } from './lines.js';
	import Menu from './Menu.svelte';
	import { carry } from './motion.js';

	const site = getSite();
	const lang = $derived(site.lang);

	/** The menu names that open a panel under the head line. */
	type Drop = 'research' | 'publications' | 'software';
	type Open = Drop | 'contact' | 'menu' | null;
	const isDrop = (o: string | null): o is Drop => o === 'research' || o === 'publications' || o === 'software';
	let open: Open = $state(null);
	/** The panel was opened by a mouse resting on its name, so a press on the name keeps it open. */
	let byHover = false;
	/** What is behind the line: a film frame, the film's slate (the doors, the foot), or paper. The line measures it
	 *  once the page runs; until then (and with scripts off) it starts on what the page opens on, so that its words
	 *  are never white on paper: the landing and an area's page open on a film frame, every other page on paper. */
	const opensOnFilm = (path: string) => path === '' || /^research\/[^/]+\/$/.test(path);
	let ground = $state<'film' | 'slate' | 'paper'>(opensOnFilm(site.path) ? 'film' : 'paper');

	const section = $derived(site.path.split('/')[0] || 'home');
	/** A name stands for the page it opens there, and for the part it heads below it (an area's page, a post). */
	const current = (id: string) => (section !== id ? undefined : site.path.replace(/\/$/, '') === id ? 'page' : 'true');
	const covered = $derived(isDrop(open) || open === 'menu');
	const dark = $derived(ground !== 'paper' || covered);
	const wayLine = { students: say.panelStudy, collaboration: say.panelWork } as const;

	// The latest paper of each kind, in the order of the Publications page.
	const kinds = (['journal', 'conference', 'other'] as const).map((id) => {
		const last = recent.find((w) => w.type === id);
		return { id, year: last?.year, title: last?.title };
	});

	const buttonOf = (o: Drop) => document.getElementById(`e2-to-${o}`);
	let dropPanel: HTMLElement | undefined = $state();
	let contactButton: HTMLButtonElement | undefined = $state();
	let contactWrap: HTMLElement | undefined = $state();
	let menuButton: HTMLButtonElement | undefined = $state();

	// A panel also opens when a mouse rests on its name, and closes a moment after the mouse has left
	// the head line and the panel. With one panel open, the next name takes its place at once. Touch
	// and keyboard use the press. An opening the mouse asks for and a closing it asks for wait apart,
	// so that dropping one never drops the other.
	let opening: ReturnType<typeof setTimeout> | undefined;
	let closing: ReturnType<typeof setTimeout> | undefined;
	const settle = () => {
		clearTimeout(opening);
		clearTimeout(closing);
	};
	/** The open panel was opened by a key on its name, so the keyboard holds it before it has gone in. */
	let byKey = false;
	const close = () => {
		settle();
		open = null;
		byHover = false;
		byKey = false;
	};
	afterNavigate(close);
	/** The keyboard holds the open panel: it is inside it, or on the name a key opened it from. */
	const typing = () => {
		if (!isDrop(open)) return false;
		const now = document.activeElement;
		return !!dropPanel?.contains(now) || (byKey && now === buttonOf(open));
	};

	const enterDrop = (e: PointerEvent, which: Drop) => {
		if (e.pointerType !== 'mouse') return;
		clearTimeout(closing);
		// A panel the keyboard is in is not taken away by a passing mouse, not even by one that was on
		// its way before the keyboard went in.
		if (open === which || typing()) return;
		clearTimeout(opening);
		opening = setTimeout(
			() => {
				if (typing()) return;
				open = which;
				byHover = true;
				byKey = false;
			},
			isDrop(open) ? 40 : 90
		);
	};
	/** A mouse that leaves a name before its panel has opened does not open it. */
	const leaveDrop = (e: PointerEvent) => {
		if (e.pointerType === 'mouse') clearTimeout(opening);
	};
	/** A mouse that moves away closes the panel, unless the keyboard is inside it by then. */
	const closeSoon = (ms: number) => {
		clearTimeout(closing);
		closing = setTimeout(() => {
			if (!typing()) close();
		}, ms);
	};
	// A name without a panel closes the open one, and a mouse passing over a name on its way to
	// another does not open that one.
	const enterOther = (e: PointerEvent) => {
		if (e.pointerType !== 'mouse') return;
		clearTimeout(opening);
		if (isDrop(open)) closeSoon(120);
	};
	const leaveHead = (e: PointerEvent) => {
		if (e.pointerType !== 'mouse') return;
		clearTimeout(opening);
		if (isDrop(open)) closeSoon(220);
	};
	const stay = (e: PointerEvent) => {
		if (e.pointerType === 'mouse' && isDrop(open)) clearTimeout(closing);
	};
	// What made a click is told by the press it ends: Safari calls a tap's click a mouse's, and another
	// button let go, or a press long past, would speak for it too. A press is the primary button (a
	// touch, a pen's tip) going down and up on the same name, pointer by pointer; a press cancelled (a
	// scroll) says nothing, and a click with no press before it says it itself. A click that says it is
	// a touch's or a pen's is believed: only a tap's is ever called a mouse's.
	const downs = new Map<number, Drop>();
	let ended: { which: Drop; type: string; at: number } | null = null;
	const down = (e: PointerEvent, which: Drop) => {
		if (e.button === 0) downs.set(e.pointerId, which);
	};
	const up = (e: PointerEvent, which: Drop) => {
		const from = downs.get(e.pointerId);
		downs.delete(e.pointerId);
		if (e.button === 0 && from === which) ended = { which, type: e.pointerType, at: performance.now() };
	};
	const cancel = (e: PointerEvent) => {
		downs.delete(e.pointerId);
	};
	/**
	 * A press on a name opens or closes its panel. A mouse click on the name whose panel the mouse has
	 * just opened keeps it open; a key, a tap or a pen toggles as usual, even on a screen that also has a
	 * mouse (a tap carries a click count too, so the press it ends is what tells them apart).
	 * The name takes the focus, which Safari does not give a pressed button, so the focus is never left
	 * on a link of the panel that goes.
	 */
	const press = (e: MouseEvent, which: Drop) => {
		settle();
		const last = ended && ended.which === which && performance.now() - ended.at < 1000 ? ended.type : '';
		ended = null;
		const told = 'pointerType' in e ? (e as PointerEvent).pointerType : '';
		const by = told && told !== 'mouse' ? told : last || told;
		const kept = open === which && byHover && e.detail > 0 && by === 'mouse';
		byHover = false;
		if (!kept) open = open === which ? null : which;
		// A key press carries no click count; a mouse, a tap or a pen always does.
		byKey = open === which && e.detail === 0;
		buttonOf(which)?.focus({ preventScroll: true });
	};
	/**
	 * A link of a panel that leads to a place on the page already open closes the panel: no page change
	 * will. The frame takes such a link over before it comes here (see `Shell`), so the click may already
	 * be marked as handled.
	 */
	const follow = (e: MouseEvent) => {
		if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		const a = (e.target as Element).closest('a');
		if (!a) return;
		const to = new URL(a.href);
		if (to.pathname === location.pathname && to.search === location.search) close();
	};
	const toggle = (which: 'contact' | 'menu') => {
		settle();
		byHover = false;
		byKey = false;
		open = open === which ? null : which;
	};
	/** Contact takes the focus when pressed too (Safari does not give it), so Escape brings it back there. */
	const pressContact = () => {
		toggle('contact');
		contactButton?.focus({ preventScroll: true });
	};
	/** The page under the six names cannot hold the focus, so the button takes it (Safari does not give it). */
	const pressMenu = () => {
		toggle('menu');
		if (shell.box) menuButton?.focus({ preventScroll: true });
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
		// A panel sits below the whole line, so the tab order is stitched by hand: from the menu name
		// into its panel, and out of the panel's last link to the next menu name.
		const onTab = (e: KeyboardEvent) => {
			const button = isDrop(open) ? buttonOf(open) : null;
			if (!button || !dropPanel) return;
			const links = [...dropPanel.querySelectorAll<HTMLElement>('a[href]')];
			const now = document.activeElement;
			const go = (to: Element | null | undefined) => {
				if (!(to instanceof HTMLElement)) return;
				e.preventDefault();
				to.focus();
			};
			if (!e.shiftKey && now === button) go(links[0]);
			else if (e.shiftKey && now === links[0]) go(button);
			else if (!e.shiftKey && now === links.at(-1)) go(button.nextElementSibling);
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
			settle();
			if (!open) return;
			// The focus goes back to the name only from inside what closes, never from the page.
			const back = isDrop(open) ? buttonOf(open) : open === 'contact' ? contactButton : menuButton;
			const area = isDrop(open) ? dropPanel : open === 'contact' ? contactWrap : el;
			const now = document.activeElement;
			// (under the six names nothing else can hold it: with the focus nowhere, it is the menu's)
			const lone = !!shell.box && open === 'menu' && now === document.body;
			const held = now === back || lone || !!area?.contains(now);
			close();
			if (held) back?.focus();
		};
		// The control of the head line that held the focus, kept because a change of width can hide it
		// (and drop the focus) before the change is told.
		let held: HTMLElement | null = null;
		const onDown = (e: PointerEvent) => {
			const at = e.target as Element;
			const mine = el.contains(at);
			// (a press on the page, or on the bare part of the head line, lets the focus go, and nothing tells of it)
			if (!mine || !at.closest('a, button')) held = null;
			if (open && !mine) close();
		};
		// Keyboard focus that lands outside what is open closes it, so the focus never rests on
		// something a panel covers.
		const onFocusIn = (e: FocusEvent) => {
			const now = e.target;
			held = now instanceof HTMLElement && el.contains(now) ? now : null;
			if (!open || !(now instanceof Node)) return;
			const inside = isDrop(open)
				? now === buttonOf(open) || dropPanel?.contains(now)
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
			if (href?.includes('/contact/')) return contactButton;
			return buttonOf(href?.includes('/publications/') ? 'publications' : href?.includes('/software/') ? 'software' : 'research');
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
			settle();
		};
	};
	/** The panel keeps itself open once the mouse is in it, and closes for a link to the page already open. */
	const panel: Attachment<HTMLElement> = (el) => {
		el.addEventListener('pointerenter', stay);
		el.addEventListener('click', follow);
		return () => {
			el.removeEventListener('pointerenter', stay);
			el.removeEventListener('click', follow);
		};
	};
	afterNavigate(() => measure());
</script>

{#snippet langs()}
	{#each ['en', 'ko'] as const as l (l)}
		{#if l === lang}
			<b aria-current="true">{l.toUpperCase()}</b>
		{:else}
			<!-- (a page told by its scroll stays where it is in the other language) -->
			<!-- the name starts with what the link shows, so it can be called by it (voice control), then says the language -->
			<a href={addressOf(l, site.path) + site.search} data-sveltekit-reset={byScroll(site.search) ? 'false' : undefined} hreflang={l} lang={l} aria-label={`${l.toUpperCase()} · ${l === 'ko' ? '한국어' : 'English'}`}>{l.toUpperCase()}</a>
		{/if}
	{/each}
{/snippet}

<header class="top" class:dark class:slate={ground === 'slate'} class:solid={covered} {@attach head}>
	<div class="wrap bar">
		<a class="mark" href={site.to()} aria-label={t.home[lang]}><Wordmark size="m" /></a>

		<nav class="main" aria-label="Main">
			{#each menu as m (m.id)}
				{#if isDrop(m.id)}
					{@const id = m.id}
					<button
						id="e2-to-{id}"
						type="button"
						class="item"
						lang="en"
						class:on={section === id || open === id}
						aria-expanded={open === id}
						aria-controls={open === id ? `e2-${id}` : undefined}
						aria-current={current(id)}
						onpointerdown={(e) => down(e, id)}
						onpointerup={(e) => up(e, id)}
						onpointercancel={cancel}
						onclick={(e) => press(e, id)}
						onpointerenter={(e) => enterDrop(e, id)}
						onpointerleave={leaveDrop}>{m.name}</button
					>
				{:else}
					<a
						class="item"
						lang="en"
						class:on={section === m.id}
						href={site.to(m.path)}
						aria-current={current(m.id)}
						onpointerenter={enterOther}>{m.name}</a
					>
				{/if}
			{/each}
		</nav>

		<div class="right">
			<span class="lang" role="group" aria-label={t.language[lang]}>{@render langs()}</span>
			<div class="cwrap" bind:this={contactWrap}>
				<button
					bind:this={contactButton}
					type="button"
					class="contact"
					class:on={section === 'contact' || open === 'contact'}
					lang="en"
					aria-current={shell.box ? current('contact') : undefined}
					aria-expanded={open === 'contact'}
					aria-controls={open === 'contact' ? 'e2-contact' : undefined}
					onclick={pressContact}>Contact</button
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
			<button
				bind:this={menuButton}
				type="button"
				class="menu"
				aria-expanded={open === 'menu'}
				aria-controls={open === 'menu' ? 'e2-menu' : undefined}
				onclick={pressMenu}>{open === 'menu' ? t.close[lang] : t.menuButton[lang]}</button
			>
		</div>
	</div>

	{#if isDrop(open)}
		<div bind:this={dropPanel} class="panel" id="e2-{open}" {@attach panel}>
			<div class="wrap">
				{#if open === 'research'}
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
				{:else if open === 'publications'}
					<div class="cols">
						<div class="intro">
							<p class="say"><Held text={say.pubsPanel[lang]} /></p>
							<p class="also"><a class="all" href={site.to('publications/')}>{t.allPapers[lang]}</a></p>
						</div>
						<ul class="list">
							{#each kinds as k (k.id)}
								<li>
									<a href={site.to(`publications/#${k.id}`)}>
										<strong>{t.pubKinds[k.id][lang]}</strong>
										{#if k.title}
											<span class="when">{say.latest[lang]} · <span class="num">{k.year}</span></span>
											<span class="title" lang="en"><Held text={k.title} /></span>
										{/if}
									</a>
								</li>
							{/each}
						</ul>
					</div>
				{:else}
					<div class="cols">
						<div class="intro">
							<p class="say"><Held text={say.toolsPanel[lang]} /></p>
							<p class="also">
								<a class="all" href={site.to('software/')}>{t.allSoftware[lang]}</a>
								{#if !shell.box}<a class="all" href={site.to('software/#datasets')}>{t.datasets[lang]}</a>{/if}
							</p>
						</div>
						<ul class="list tools" lang="en">
							{#each repos as r (r.name)}
								<li>
									<a href={site.to(`software/#${toolId(r.name)}`)}>
										<strong>{r.name}</strong>
										<span class="about"><Held text={r.about} /></span>
									</a>
								</li>
							{/each}
						</ul>
					</div>
				{/if}
			</div>
		</div>
	{/if}

	{#if open === 'menu' && shell.box}
		<Menu {current} {follow} {langs} />
	{:else if open === 'menu'}
		<div class="sheet" id="e2-menu">
			<div class="wrap">
				<ul class="big" lang="en">
					{#each menu as m (m.id)}
						<li><a href={site.to(m.path)} aria-current={current(m.id)}>{m.name}</a></li>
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
{#if covered}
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
	.panel strong {
		font-weight: 480;
		font-size: 16px;
		line-height: 1.25;
		text-decoration: underline transparent;
		text-underline-offset: 0.22em;
		text-decoration-thickness: 1px;
		transition: text-decoration-color 0.18s var(--ease);
	}
	.panel a:hover strong,
	.panel a:focus-visible strong {
		text-decoration-color: currentColor;
	}
	.about {
		font-size: 13.5px;
		line-height: 1.4;
		color: var(--on-film-2);
	}
	/* Publications and Software keep the strip's five columns: what the panel holds over the first
	   two, its items over the last three, so a column's edge stays put when one panel takes another's
	   place. */
	.cols {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 14px;
		align-items: start;
	}
	.intro {
		grid-column: 1 / 3;
	}
	.say {
		max-width: 16em;
		font-size: 20px;
		line-height: 1.3;
		font-weight: 470;
		font-stretch: 90%;
		letter-spacing: -0.01em;
		text-wrap: balance;
	}
	.panel:lang(ko) .say {
		font-stretch: 100%;
		letter-spacing: -0.02em;
		line-height: 1.4;
	}
	.list {
		grid-column: 3 / 6;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 22px 14px;
	}
	/* Each item stands under a hairline of its own, the way the frames stand in their strip. */
	.list a {
		display: grid;
		gap: 3px;
		padding-top: 12px;
		border-top: 1px solid rgb(255 255 255 / 0.16);
		transition: border-color 0.18s var(--ease);
	}
	.list a:hover,
	.list a:focus-visible {
		border-top-color: rgb(255 255 255 / 0.6);
	}
	/* The focus ring keeps square corners here, so the hairline never bends at its ends. */
	.list a:focus-visible {
		border-radius: 0;
	}
	.when {
		font-size: 13.5px;
		line-height: 1.4;
		color: var(--on-film-2);
	}
	.title {
		margin-top: 6px;
		font-size: 14.5px;
		line-height: 1.42;
		color: rgb(255 255 255 / 0.9);
	}
	.foot {
		margin-top: 22px;
		font-size: 15px;
	}
	/* Where the whole of the section is, right under what the panel holds. */
	.also {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 26px;
		margin-top: 14px;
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
		/* the link's padding (a taller target) must not drop it below the language it stands beside */
		align-items: baseline;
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
	/* Below this a fifth of the line is too narrow for a tool's one-line description: what the panel
	   holds goes over its items, which then share the whole width. */
	@media (max-width: 1400px) {
		.cols {
			grid-template-columns: minmax(0, 1fr);
			gap: 18px;
		}
		.intro,
		.list {
			grid-column: auto;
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

	/* ---- without boxes (?box=) ----
	   Contact and Menu are words in the hand of the five names: the same size, the same line under the one
	   that is open, pointed at or reached. Every word of the line is a finger tall; the line under it keeps
	   its distance. The last word ends on the page's margin. */
	:global(:root[data-e2-box]) .top :is(.item, .contact, .menu) {
		--rise: calc((44px - 1.2em) / 2);
		position: relative;
		padding-block: var(--rise);
		font-size: 15.5px;
		line-height: 1.2;
	}
	:global(:root[data-e2-box]) .top :is(.contact, .menu) {
		margin-right: -12px;
		padding-inline: 12px;
		border: 0;
		border-radius: 0;
		background: none;
		color: inherit;
		white-space: nowrap;
	}
	:global(:root[data-e2-box]) .top :is(.contact, .menu)::after {
		content: '';
		position: absolute;
		left: 12px;
		right: 12px;
		height: 1.5px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.22s var(--ease);
	}
	:global(:root[data-e2-box]) .top :is(.item, .contact, .menu)::after {
		bottom: calc(var(--rise) - 5px);
	}
	:global(:root[data-e2-box]) .top :is(.contact:hover, .contact.on, .contact:focus-visible, .menu:focus-visible)::after {
		transform: scaleX(1);
	}
	@media (hover: hover) {
		:global(:root[data-e2-box]) .top .menu:hover::after {
			transform: scaleX(1);
		}
	}
	:global(:root[data-e2-box]) .right {
		gap: 16px;
	}
	/* the other language is a finger wide and tall too, and looks as it did */
	:global(:root[data-e2-box]) .right > .lang a {
		position: relative;
	}
	:global(:root[data-e2-box]) .right > .lang a::before {
		content: '';
		position: absolute;
		inset: -12px -13px;
	}
	/* the panel hangs where it did: from the page's margin, as far under the line's words */
	:global(:root[data-e2-box]) .cpanel {
		top: calc(100% + 6px);
	}
	@media (max-width: 900px) {
		:global(:root[data-e2-box]) .top .menu {
			display: block;
		}
	}
</style>
