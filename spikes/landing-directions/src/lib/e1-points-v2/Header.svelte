<script lang="ts">
	// The head line runs the whole width of the window: the wordmark on the left margin, and on the
	// right the five menu names, the language pair and the Contact button. Research, Publications and
	// Software each open a panel under the line: the research areas, each with the still of its place;
	// the three kinds of publication, each with its latest paper; the lab's open-source tools. Contact
	// opens a small panel with the two ways to write to the lab.
	// The line is clear over a picture (the landing's stage, the head of an area's page) and takes
	// the night ground once the page has moved under it or something is open.
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { menu, t, ways } from '#lib/site/copy.js';
	import { repos } from '#lib/site/facts.js';
	import { recent, topics } from '#lib/site/topics.js';
	import { addressOf, getSite, still, toolId } from './context.js';
	import { say } from './copy.js';

	const site = getSite();
	const lang = $derived(site.lang);

	/** the menu names that open a panel under the head line */
	type Drop = 'research' | 'publications' | 'software';
	type Open = Drop | 'contact' | 'menu' | null;
	const isDrop = (o: string | null): o is Drop => o === 'research' || o === 'publications' || o === 'software';
	let open: Open = $state(null);
	/** a picture is still behind the line */
	let overPicture = $state(true);
	/** the panel took the place of another one (it then comes without its opening movement) */
	let swap = $state(false);
	/** the panel was opened by a mouse resting on its name, so a press on the name keeps it open */
	let byHover = false;
	/** the panel was opened by a key on its name, so the keyboard holds it even before it goes in */
	let byKey = false;

	const section = $derived(site.path.split('/')[0] || 'home');
	/** A name stands for the page it opens there, and for the part it heads below it (an area's page, a member's). */
	const current = (id: string) => (section !== id ? undefined : site.path.replace(/\/$/, '') === id ? 'page' : 'true');
	const clear = $derived(overPicture && !isDrop(open) && open !== 'menu');

	/**
	 * A short line of a narrow column, split so that its end is kept in one piece: the last two words,
	 * more (up to four) while that piece is shorter than `least` letters, and a middle dot stays with
	 * the word before it. No line then ends with a word (or a dot and a word) alone.
	 */
	const ending = (text: string, least = 0) => {
		const words = text.replace(/ · /g, '\u00a0· ').split(' ');
		let n = Math.min(2, words.length);
		while (n < Math.min(4, words.length) && words.slice(-n).join(' ').length < least) n++;
		const head = words.slice(0, -n).join(' ');
		return { head: head ? `${head} ` : '', end: words.slice(-n).join(' ') };
	};

	// the latest paper of each kind, in the order of the Publications page
	const kinds = (['journal', 'conference', 'other'] as const).map((id) => {
		const last = recent.find((w) => w.type === id);
		return { id, year: last?.year, title: last ? ending(last.title, 12) : null };
	});

	const buttonOf = (o: Drop) => document.getElementById(`e1v2-to-${o}`);
	const panelOf = (o: Drop) => document.getElementById(`e1v2-${o}`);
	let contactButton: HTMLButtonElement | undefined = $state();
	let contactWrap: HTMLElement | undefined = $state();
	let menuButton: HTMLButtonElement | undefined = $state();

	// A panel also opens when a mouse rests on its name, takes the place of another one at once when
	// the mouse moves along the names, and closes a moment after the mouse has left the head line and
	// the panel. Touch and keyboard use the press. An opening the mouse asks for and a closing it asks
	// for wait apart, so that dropping one never drops the other.
	let opening: ReturnType<typeof setTimeout> | undefined;
	let closing: ReturnType<typeof setTimeout> | undefined;
	const settle = () => {
		clearTimeout(opening);
		clearTimeout(closing);
	};
	/** Closing also drops an opening the mouse had asked for a moment ago. */
	const close = () => {
		settle();
		open = null;
		byHover = false;
		byKey = false;
	};
	const show = (which: Drop) => {
		swap = isDrop(open) && open !== which;
		open = which;
	};
	/** The keyboard holds the open panel: it is inside it, or on the name a key opened it from. */
	const typing = () => {
		if (!isDrop(open)) return false;
		const now = document.activeElement;
		return !!panelOf(open)?.contains(now) || (byKey && now === buttonOf(open));
	};

	afterNavigate(close);
	const enterDrop = (e: PointerEvent, which: Drop) => {
		if (e.pointerType !== 'mouse') return;
		clearTimeout(closing);
		// a panel the keyboard holds is not taken away by a passing mouse
		if (open === which || typing()) return;
		clearTimeout(opening);
		opening = setTimeout(
			() => {
				// a key may have taken the panel while the mouse was on its way
				if (typing()) return;
				show(which);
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
	// What made a click is told by the press it ends: Safari calls a tap's click a mouse's, so the click
	// alone cannot say. A press is the primary button (a touch, a pen's tip) going down and up on the
	// same name, pointer by pointer; another button, a press cancelled (a scroll) or one long past says
	// nothing, and a click with no press before it says it itself.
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
	 * mouse (a tap carries a click count too, so the press it ends is what tells them apart). A panel a
	 * key opened is the keyboard's until the focus leaves its name and the panel.
	 * The name takes the focus, which Safari does not give a pressed button, so the focus is never left
	 * on a link of the panel that goes.
	 */
	const press = (e: MouseEvent, which: Drop) => {
		settle();
		const last = ended && ended.which === which && performance.now() - ended.at < 1000 ? ended.type : '';
		ended = null;
		const by = last || ('pointerType' in e && (e as PointerEvent).pointerType);
		const kept = open === which && byHover && e.detail > 0 && by === 'mouse';
		byHover = false;
		if (!kept) {
			if (open === which) open = null;
			else show(which);
		}
		// a key's click carries no click count; a mouse's, a tap's or a pen's always does
		byKey = open === which && e.detail === 0;
		buttonOf(which)?.focus({ preventScroll: true });
	};
	/**
	 * A link of a panel that leads to a place on the page already open closes the panel (no page change
	 * will), also when the page has taken the click itself: the Shell moves to a part of the page that
	 * way, and at the hash already in the address it moves without any navigation.
	 */
	const follow = (e: MouseEvent) => {
		if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		const a = (e.target as Element).closest('a');
		if (!a) return;
		const to = new URL(a.href);
		// the page open is the one shown, not the address: the router may already have written the next
		// page's address while this click still runs, and the tile pressed must stay for its transition
		if (to.pathname === page.url.pathname && to.search === page.url.search) close();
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
			settle();
			if (!open) return;
			// the focus goes back to the name only from inside what closes, never from the page
			const back = isDrop(open) ? buttonOf(open) : open === 'contact' ? contactButton : menuButton;
			const area = isDrop(open) ? panelOf(open) : open === 'contact' ? contactWrap : node;
			const now = document.activeElement;
			const held = now === back || !!area?.contains(now);
			close();
			if (held) back?.focus();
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
			const inside = isDrop(open)
				? now === buttonOf(open) || panelOf(open)?.contains(now)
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
			if (href?.includes('/contact/')) return contactButton;
			return buttonOf(href?.includes('/publications/') ? 'publications' : href?.includes('/software/') ? 'software' : 'research');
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
			settle();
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

	/** The panel keeps itself open once the mouse is in it, and closes for a link to the page already open. */
	const panel: Attachment<HTMLElement> = (node) => {
		node.addEventListener('pointerenter', stay);
		node.addEventListener('click', follow);
		return () => {
			node.removeEventListener('pointerenter', stay);
			node.removeEventListener('click', follow);
		};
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

<header class="top" class:clear class:panelled={isDrop(open) || open === 'menu'} {@attach head}>
	<div class="wrap bar">
		<!-- under the open sheet the keyboard stays with the sheet and its Close button -->
		<a class="mark" href={site.to()} aria-label={t.home[lang]} tabindex={open === 'menu' ? -1 : undefined}><Wordmark size="m" /></a>

		<nav class="main" aria-label="Main">
			{#each menu as m (m.id)}
				{#if isDrop(m.id)}
					{@const id = m.id}
					<button
						id="e1v2-to-{id}"
						type="button"
						class="item"
						lang="en"
						class:on={section === id || open === id}
						aria-expanded={open === id}
						aria-controls={open === id ? `e1v2-${id}` : undefined}
						aria-current={current(id)}
						onpointerdown={(e) => down(e, id)}
						onpointerup={(e) => up(e, id)}
						onpointercancel={cancel}
						onclick={(e) => press(e, id)}
						onpointerenter={(e) => enterDrop(e, id)}
						onpointerleave={leaveDrop}>{m.name}</button
					>
					{#if open === id}
						<div class="panel" class:swap id="e1v2-{id}" {@attach panel}>
							<div class="wrap cols">
								{#if id === 'research'}
									<div class="intro">
										<p class="say">{t.panelHead[lang]}</p>
										<a class="link" href={site.to('research/')}>{t.allAreas[lang]}</a>
									</div>
									<ul class="areas">
										{#each topics as topic (topic.id)}
											{@const name = ending(topic.name)}
											{@const about = ending(topic.about[lang], 12)}
											<li>
												<a href={site.to(`research/${topic.slug}/`)}>
													<span class="tile" data-e1v2-pic>
														<img src={still(topic.id, 'door')} alt="" width="600" height="750" loading="lazy" decoding="async" />
													</span>
													<strong lang="en">{name.head}<span class="nw">{name.end}</span></strong>
													<em>{about.head}<span class="nw">{about.end}</span></em>
												</a>
											</li>
										{/each}
									</ul>
								{:else if id === 'publications'}
									<div class="intro">
										<p class="say">{say.pubsPanel[lang]}</p>
										<a class="link" href={site.to('publications/')}>{t.allPapers[lang]}</a>
									</div>
									<ul class="kinds">
										{#each kinds as k (k.id)}
											<li>
												<a href="{site.to('publications/')}#{k.id}">
													<strong>{t.pubKinds[k.id][lang]}</strong>
													{#if k.title}
														<span class="when">{say.latest[lang]} · {k.year}</span>
														<span class="title" lang="en">{k.title.head}<span class="nw">{k.title.end}</span></span>
													{/if}
												</a>
											</li>
										{/each}
									</ul>
								{:else}
									<div class="intro">
										<p class="say">{say.toolsPanel[lang]}</p>
										<p class="also">
											<a class="link" href={site.to('software/')}>{t.allSoftware[lang]}</a>
											<a class="link" href="{site.to('software/')}#datasets">{t.datasets[lang]}</a>
										</p>
									</div>
									<ul class="tools" lang="en">
										{#each repos as r (r.name)}
											<li>
												<a href="{site.to('software/')}#{toolId(r.name)}">
													<strong>{r.name}</strong>
													<em>{r.about}</em>
												</a>
											</li>
										{/each}
									</ul>
								{/if}
							</div>
						</div>
					{/if}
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
					aria-controls={open === 'contact' ? 'e1v2-contact' : undefined}
					onclick={pressContact}>Contact</button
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
			<button bind:this={menuButton} type="button" class="menu" aria-expanded={open === 'menu'} aria-controls={open === 'menu' ? 'e1v2-menu' : undefined} onclick={toggleMenu}
				>{open === 'menu' ? t.close[lang] : t.menuButton[lang]}</button
			>
		</div>
	</div>

	{#if open === 'menu'}
		<div class="sheet" id="e1v2-menu" {@attach sheet}>
			<nav class="wrap" aria-label={say.menuTitle[lang]}>
				<ul class="big" lang="en">
					{#each menu as m (m.id)}
						<li><a href={site.to(m.path)} aria-current={current(m.id)}>{m.name}</a></li>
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
{#if isDrop(open)}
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
		text-wrap: balance;
	}
	.nw {
		white-space: nowrap;
	}
	/* one panel taking the place of another stays where it is */
	.panel.swap {
		animation: none;
	}
	.also {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
	}
	.also .link {
		font-size: 15px;
		color: var(--ink-2);
	}

	/* ---- the Publications and Software panels: names over a dotted rule, in even columns ---- */
	.kinds,
	.tools {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0 clamp(20px, 2.4vw, 36px);
		align-content: start;
	}
	.kinds a,
	.tools a {
		display: block;
		height: 100%;
		padding: 16px 0 22px;
		border-top: 1px dotted var(--rule);
	}
	.kinds strong,
	.tools strong {
		display: block;
		font-family: var(--display);
		font-size: 19px;
		line-height: 1.22;
		font-weight: 440;
		letter-spacing: -0.01em;
		transition: color 0.2s;
	}
	.kinds a:hover strong,
	.tools a:hover strong {
		color: var(--amber);
	}
	.when {
		display: block;
		margin-top: 16px;
		font-size: 13px;
		letter-spacing: 0.02em;
		color: var(--ink-3);
	}
	.title {
		display: block;
		max-width: 36ch;
		margin-top: 6px;
		font-size: 14.5px;
		line-height: 1.45;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.tools em {
		display: block;
		max-width: 40ch;
		margin-top: 6px;
		font-style: normal;
		font-size: 14px;
		line-height: 1.4;
		color: var(--ink-3);
		text-wrap: pretty;
	}
	@media (max-width: 1180px) {
		.tools {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	/* the five research columns are narrowest here: the kept-together ends still fit */
	@media (max-width: 1100px) {
		.areas em {
			font-size: 13.5px;
		}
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
	.big a[aria-current] {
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
