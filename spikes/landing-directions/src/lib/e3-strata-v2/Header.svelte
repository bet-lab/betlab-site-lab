<script lang="ts">
	// The head line, as wide as the window: the wordmark at the page's left margin, and on the
	// right the five menu names, the language pair and the Contact button. Research, Publications and
	// Software each open a panel under the line: the research areas, each with a still of its scene;
	// the three kinds of publication, each with its latest paper; the lab's open-source tools and its
	// datasets. Contact opens a small panel with the two ways to write to the lab, each leading to its
	// own page. The line stands on the page's own paper, and the words of the page fade before they
	// reach it (e3.css); only over the landing's opening picture has it no ground, and lies on the sky.
	// Without boxes (?box=, box.svelte.ts) the five names stand in the middle of the line, Contact is a word
	// like them at its right end, and a narrow window's menu is six names in one column (Menu).
	import { tick } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { shell } from './box.svelte.js';
	import { fill } from './crop.js';
	import { photo, sceneOf } from './scenes.js';
	import { addressOf, getSite, startFrom, toolId } from './context.js';
	import { e3 } from './copy.js';
	import { tie } from './lines.js';
	import Menu from './Menu.svelte';
	import { menu, t, ways } from '#lib/site/copy.js';
	import { repos } from '#lib/site/facts.js';
	import { recent, topics } from '#lib/site/topics.js';

	const site = getSite();
	const lang = $derived(site.lang);

	/** the menu names that open a panel under the head line */
	type Drop = 'research' | 'publications' | 'software';
	type Open = Drop | 'contact' | 'menu' | null;
	const isDrop = (o: string | null): o is Drop => o === 'research' || o === 'publications' || o === 'software';
	let open: Open = $state(null);
	/** the panel took the place of another one (it then comes without its opening movement) */
	let swap = $state(false);
	/** the panel was opened by a mouse resting on its name, so a mouse press on the name keeps it open */
	let byHover = false;
	/** the panel was opened by a key on its name, so the keyboard holds it even before it goes in */
	let byKey = false;

	const section = $derived(site.path.split('/')[0] || 'home');
	/** a name is the page on its own page, and the place the reader is in on the pages below it */
	const here = (id: string) =>
		section !== id ? undefined : site.path.split('/').filter(Boolean).length > 1 ? 'true' : 'page';

	/**
	 * A short line of a narrow column, split so that its end is kept in one piece: the last two words,
	 * more (up to four) while that piece is shorter than `least` letters, and a middle dot stays with
	 * the word before it. No line then ends with a word (or a dot and a word) alone.
	 */
	const ending = (text: string, least = 12) => {
		const words = text.replace(/ · /g, '\u00a0· ').split(' ');
		let n = Math.min(2, words.length);
		while (n < Math.min(4, words.length) && words.slice(-n).join(' ').length < least) n++;
		const head = words.slice(0, -n).join(' ');
		return { head: head ? `${head} ` : '', end: words.slice(-n).join(' ') };
	};
	/** The head of a panel: a Korean one with its phrases joined; an English one keeps each small joining word
	 *  with the word after it, so no line ends on one. */
	const joined = (text: string) =>
		lang === 'ko' ? tie(text) : text.replace(/(?<=^|[ \u00a0])(a|an|and|as|by|for|from|in|of|on|or|the|to|with) /gi, '$1\u00a0');

	// the latest paper of each kind, in the order of the Publications page
	const kinds = (['journal', 'conference', 'other'] as const).map((id) => {
		const last = recent.find((w) => w.type === id);
		return { id, year: last?.year, title: last ? ending(last.title) : null };
	});

	const buttonOf = (o: Drop) => document.getElementById(`e3-to-${o}`);
	const panelOf = (o: Drop) => document.getElementById(`e3-${o}`);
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

	afterNavigate(close);
	/**
	 * The keyboard holds what is open: it is inside the open panel (or the Contact panel), or on the
	 * name a key opened the panel from. The mouse then neither closes it nor puts another in its place.
	 */
	const holding = () => {
		const now = document.activeElement;
		if (isDrop(open) && byKey && now === buttonOf(open)) return true;
		const inside = isDrop(open) ? panelOf(open) : open === 'contact' ? document.getElementById('e3-contact') : null;
		return !!inside?.contains(now);
	};
	const enterDrop = (e: PointerEvent, which: Drop) => {
		if (e.pointerType !== 'mouse') return;
		clearTimeout(closing);
		if (open === which || holding()) return;
		clearTimeout(opening);
		opening = setTimeout(
			() => {
				// a key may have taken the panel while the mouse was on its way
				if (holding()) return;
				show(which);
				byHover = true;
				byKey = false;
			},
			isDrop(open) ? 40 : 90
		);
	};
	/** A mouse that leaves a name before its panel has opened (or taken the place of the open one) does not open it. */
	const leaveDrop = (e: PointerEvent) => {
		if (e.pointerType === 'mouse') clearTimeout(opening);
	};
	/** A mouse that moves away closes the panel, unless the keyboard is inside it, now or by then. */
	const closeSoon = (ms: number) => {
		clearTimeout(closing);
		if (holding()) return;
		closing = setTimeout(() => {
			if (!holding()) close();
		}, ms);
	};
	/** A name without a panel: what is open closes soon, and an opening the mouse asked for on its way is dropped. */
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
	// alone cannot say, and the pointer that went down last may not be the one that let go. A press is
	// the primary button (a touch, a pen's tip) going down and up on the same name, pointer by pointer;
	// another button, a press cancelled (a scroll) or one long past says nothing, and a click with no
	// press before it says it itself.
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
	 * key opened is the keyboard's while the focus is on its name or in it.
	 * The name takes the focus, which Safari does not give a pressed button, so the focus is never left
	 * on a link of a panel that goes.
	 */
	const press = (e: MouseEvent, which: Drop) => {
		settle();
		const last = ended && ended.which === which && performance.now() - ended.at < 1000 ? ended.type : '';
		ended = null;
		const by = last || ('pointerType' in e ? (e as PointerEvent).pointerType : '');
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
	/** The page under the six names cannot hold the focus, so the button takes it. */
	const pressMenu = () => {
		toggle('menu');
		if (shell.box) menuButton?.focus({ preventScroll: true });
	};

	const head: Attachment<HTMLElement> = (node) => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== 'Escape') return;
			settle();
			if (!open) return;
			const back = isDrop(open) ? buttonOf(open) : open === 'contact' ? contactButton : menuButton;
			// the focus goes back to the name only from inside what closes, never from the page
			const area = isDrop(open) ? panelOf(open) : open === 'contact' ? contactWrap : node;
			const now = document.activeElement;
			// (under the six names nothing else can hold it: with the focus nowhere, it is the menu's)
			const lone = !!shell.box && open === 'menu' && now === document.body;
			const held = now === back || lone || !!area?.contains(now);
			close();
			if (held) back?.focus();
		};
		const onDown = (e: PointerEvent) => {
			const at = e.target as Element;
			const mine = node.contains(at);
			// (a press on the page, or on the bare part of the head line, lets the focus go, and nothing tells of it: a
			// change of width is not to bring it back)
			if (!mine || !at.closest('a, button')) held = null;
			if (open && !mine) close();
		};
		// Keyboard focus that lands outside what is open closes it, so the focus never rests on
		// something a panel covers. This looks at where the focus arrives, anywhere in the document:
		// the panel may have been opened by the mouse while the focus was in the page.
		const onFocusIn = (e: FocusEvent) => {
			const now = e.target;
			if (!open || !(now instanceof Node)) return;
			const inside = isDrop(open)
				? now === buttonOf(open) || panelOf(open)?.contains(now)
				: open === 'contact'
					? contactWrap?.contains(now)
					: node.contains(now);
			if (!inside) close();
		};
		// The wide and the narrow window have different things to open.
		const narrow = matchMedia('(max-width: 900px)');
		// Without boxes, a control that goes with its layout hands the focus to what answers to it in the other.
		const shows = (x: Element | undefined | null) => !!x && x.getClientRects().length > 0;
		let held: HTMLElement | null = null;
		const keep = (e: FocusEvent) => {
			held = e.target instanceof HTMLElement && node.contains(e.target) ? e.target : null;
		};
		const onWidth = async () => {
			const now = document.activeElement;
			const was = now instanceof HTMLElement && now !== document.body ? (node.contains(now) ? now : null) : held;
			close();
			if (!shell.box || !was) return;
			await tick();
			if (was.isConnected && shows(was)) return was.focus();
			if (narrow.matches) return menuButton?.focus();
			const id = (was.getAttribute('href') ?? '').match(/\/(research|publications|software|people|news|contact)\//)?.[1];
			const same = [...node.querySelectorAll<HTMLElement>('.main > .item')].find(
				(x) => id && (x.id === `e3-to-${id}` || x.getAttribute('href')?.includes(`/${id}/`))
			);
			(id === 'contact' ? contactButton : (same ?? node.querySelector<HTMLElement>('.main > .item')))?.focus();
		};
		node.addEventListener('pointerleave', leaveHead);
		narrow.addEventListener('change', onWidth);
		addEventListener('keydown', onKey);
		addEventListener('focusin', onFocusIn);
		addEventListener('focusin', keep);
		addEventListener('pointerdown', onDown);
		return () => {
			node.removeEventListener('pointerleave', leaveHead);
			narrow.removeEventListener('change', onWidth);
			removeEventListener('keydown', onKey);
			removeEventListener('focusin', onFocusIn);
			removeEventListener('focusin', keep);
			removeEventListener('pointerdown', onDown);
			settle();
		};
	};

	/** The panel keeps itself open once the mouse is in it, and closes as soon as one of its links is
	    taken. A link to a place on the page that is open is the Shell's: it brings the keyboard there. */
	const panel: Attachment<HTMLElement> = (node) => {
		const take = (e: MouseEvent) => {
			// a link opened elsewhere (a new tab or window) leaves the panel as it is
			if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			const a = e.target instanceof Element ? e.target.closest('a') : null;
			if (!a) return;
			close();
			const to = new URL(a.href);
			// A link to the page just as it stands calls off any move under way and goes to the page's top,
			// starting the focus over, as the router would; but it keeps the entry's count of resets. The
			// router's own way would count the entry as reset anew — the count of the entry a way forward
			// leads to — and the places would then be lost between the two.
			if (!to.hash && to.href === location.href) {
				e.preventDefault();
				scrollTo(0, 0);
				getSelection()?.removeAllRanges();
				startFrom(document.body);
				void goto(to, { replace: true, reset: false }).catch(() => {});
			}
		};
		node.addEventListener('pointerenter', stay);
		node.addEventListener('click', take);
		return () => {
			node.removeEventListener('pointerenter', stay);
			node.removeEventListener('click', take);
		};
	};
</script>

{#snippet langs()}
	{#each ['en', 'ko'] as const as l (l)}
		{#if l === lang}
			<b aria-current="true">{l.toUpperCase()}</b>
		{:else}
			<!-- (the same page in other words: the reader stays where they are in it) -->
			<a href={addressOf(l, site.path) + site.search} hreflang={l} lang={l} data-sveltekit-reset="false" aria-label={l === 'ko' ? 'KO, 한국어' : 'EN, English'}
				>{l.toUpperCase()}</a
			>
		{/if}
	{/each}
{/snippet}

<header class="top" class:open={open !== null} {@attach head}>
	<div class="bar">
		<a class="mark" href={site.to()} aria-label={t.home[lang]}><Wordmark size="m" /></a>

		<nav class="main" aria-label="Main">
			{#each menu as m (m.id)}
				{#if isDrop(m.id)}
					{@const id = m.id}
					<button
						id="e3-to-{id}"
						type="button"
						class="item"
						lang="en"
						class:on={section === id || open === id}
						aria-expanded={open === id}
						aria-controls={open === id ? `e3-${id}` : undefined}
						aria-current={here(id)}
						onclick={(e) => press(e, id)}
						onpointerdown={(e) => down(e, id)}
						onpointerup={(e) => up(e, id)}
						onpointercancel={cancel}
						onpointerenter={(e) => enterDrop(e, id)}
						onpointerleave={leaveDrop}>{m.name}</button
					>
					<!-- each panel comes right after its button, so that the keyboard reaches it next -->
					{#if open === id}
						<div class="panel" class:swap id="e3-{id}" {@attach panel}>
							<div class="cols">
								{#if id === 'research'}
									<div class="intro">
										<p class="say">{joined(t.panelHead[lang])}</p>
										<a class="act" href={site.to('research/')}>{t.allAreas[lang]}</a>
									</div>
									<ul class="areas">
										{#each topics as topic (topic.id)}
											{@const scene = sceneOf[topic.id]}
											{@const about = lang === 'ko' ? { head: tie(topic.about.ko), end: '' } : ending(topic.about.en)}
											<li>
												<a href={site.toArea(topic.slug)}>
													<span class="tile" {@attach fill(scene)}><img {...photo(scene)} sizes="220px" alt="" loading="lazy" decoding="async" /></span>
													<span class="txt"><strong lang="en">{topic.name}</strong><em>{about.head}<span class="nw">{about.end}</span></em></span>
												</a>
											</li>
										{/each}
									</ul>
								{:else if id === 'publications'}
									<div class="intro">
										<p class="say">{joined(e3.pubsPanel[lang])}</p>
										<a class="act" href={site.to('publications/')}>{t.allPapers[lang]}</a>
									</div>
									<ul class="rows kinds">
										{#each kinds as k (k.id)}
											<li>
												<a href={site.to(`publications/#${k.id}`)}>
													<strong class="hover-u">{t.pubKinds[k.id][lang]}</strong>
													{#if k.title}
														<span class="when">{e3.newest[lang]} · {k.year}</span>
														<span class="title" lang="en">{k.title.head}<span class="nw">{k.title.end}</span></span>
													{/if}
												</a>
											</li>
										{/each}
									</ul>
								{:else}
									<div class="intro">
										<p class="say">{joined(e3.toolsPanel[lang])}</p>
										<p class="also">
											<a class="act" href={site.to('software/')}>{t.allSoftware[lang]}</a>
											{#if !shell.box}<a class="act" href={site.to('software/#datasets')}>{t.datasets[lang]}</a>{/if}
										</p>
									</div>
									<ul class="rows tools" lang="en">
										{#each repos as r (r.name)}
											{@const about = ending(r.about)}
											<li>
												<a href={site.to(`software/#${toolId(r.name)}`)}>
													<strong class="hover-u">{r.name}</strong>
													<em>{about.head}<span class="nw">{about.end}</span></em>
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
						aria-current={here(m.id)}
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
					lang="en"
					class:on={section === 'contact' || open === 'contact'}
					aria-current={shell.box ? here('contact') : undefined}
					aria-expanded={open === 'contact'}
					aria-controls={open === 'contact' ? 'e3-contact' : undefined}
					onclick={pressContact}>Contact</button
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
			<button bind:this={menuButton} type="button" class="menu" aria-expanded={open === 'menu'}
				aria-controls={open === 'menu' ? 'e3-menu' : undefined}
				onclick={pressMenu}
				>{open === 'menu' ? t.close[lang] : t.menuButton[lang]}</button
			>
		</div>
	</div>

	{#if open === 'menu' && shell.box}
		<Menu {here} taken={panel} {langs} />
	{:else if open === 'menu'}
		<div class="sheet" id="e3-menu">
			<ul class="big" lang="en">
				{#each menu as m (m.id)}
					<li><a href={site.to(m.path)} aria-current={here(m.id)}>{m.name}</a></li>
				{/each}
			</ul>
			<ul class="small" lang="en">
				{#each topics as topic (topic.id)}
					<li><a href={site.toArea(topic.slug)}>{topic.name}</a></li>
				{/each}
			</ul>
			<ul class="small" lang="en">
				{#each ways as w (w.id)}
					<li><a href={site.to(w.path)}>{w.name}</a></li>
				{/each}
			</ul>
			<p class="lang in">{@render langs()}</p>
		</div>
	{/if}
</header>
{#if isDrop(open) || open === 'menu'}
	<div class="scrim" aria-hidden="true"></div>
{/if}

<style>
	.top {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 30;
		color: var(--ink);
		background: var(--paper);
	}
	/* the opening picture reaches the window's top until it has drawn in to its frame, 8px under the line:
	   the paper comes back when nothing but paper is left there, so its coming is never seen */
	:global(.e3:has(.bare)) .top:not(.open) {
		background: none;
	}
	/* the sky is darker than the paper: the quiet ink of the other language would read 3.6 : 1 on it */
	:global(.e3:has(.bare)) .top:not(.open) .lang a:not(:hover) {
		color: var(--ink-2);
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
	.nw {
		white-space: nowrap;
	}
	/* one panel taking the place of another stays where it is */
	.panel.swap {
		animation: none;
	}
	.also {
		display: flex;
		flex-wrap: wrap;
		gap: 0 26px;
	}

	/* the Publications and Software panels: rows between the same fine lines as the research areas,
	   with words where those have a still */
	.rows {
		display: grid;
		border-top: 1px solid var(--line);
	}
	.rows a {
		display: block;
		height: 100%;
		padding: 15px 0 16px;
		border-bottom: 1px solid var(--line);
	}
	.rows strong {
		display: block;
		font-size: 17px;
		line-height: 1.3;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	.kinds .when {
		display: block;
		margin-top: 8px;
	}
	.kinds .title {
		display: block;
		max-width: 44em;
		font-size: 14px;
		line-height: 1.45;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.tools em {
		display: block;
		max-width: 36em;
		margin-top: 2px;
		font-style: normal;
		font-size: 14px;
		line-height: 1.45;
		color: var(--ink-3);
		text-wrap: pretty;
	}
	/* where the column is wide enough, the six tools stand in two columns of three */
	@media (min-width: 1200px) {
		.tools {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: 40px;
			border-top: 0;
		}
		.tools li:nth-child(-n + 2) a {
			border-top: 1px solid var(--line);
		}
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
	@media (prefers-reduced-motion: reduce) {
		.panel,
		.cpanel,
		.scrim {
			animation: none;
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

	/* ---- without boxes (?box=) ----
	   The mark at the left margin, the five names in the middle of the window, the languages and Contact at
	   the right margin. Contact and Menu are words in the hand of the five names, with the same line under
	   the one that is open or pointed at; every word is a finger tall, and the last ends on the margin. */
	:global(:root[data-e3-box]) .bar {
		display: grid;
		grid-template-columns: minmax(max-content, 1fr) auto minmax(max-content, 1fr);
		gap: 24px;
	}
	:global(:root[data-e3-box]) .mark {
		justify-self: start;
	}
	:global(:root[data-e3-box]) .main {
		margin-left: 0;
	}
	:global(:root[data-e3-box]) .right {
		justify-self: end;
		gap: 16px;
		margin-left: 0;
	}
	:global(:root[data-e3-box]) .top :is(.item, .contact, .menu) {
		min-height: 44px;
	}
	:global(:root[data-e3-box]) .top :is(.contact, .menu) {
		position: relative;
		margin-right: -12px;
		padding: 0 12px;
		border-radius: 0;
		background: none;
		color: inherit;
		letter-spacing: -0.005em;
		white-space: nowrap;
		box-shadow: none;
	}
	:global(:root[data-e3-box]) .top :is(.contact, .menu)::after {
		content: '';
		position: absolute;
		left: 12px;
		right: 12px;
		height: 1px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: 0 50%;
		transition: transform 0.28s var(--ease);
	}
	:global(:root[data-e3-box]) .top :is(.item, .contact, .menu)::after {
		bottom: 9px;
	}
	:global(:root[data-e3-box]) .top .contact:is(:hover, .on)::after {
		transform: none;
	}
	@media (hover: hover) {
		:global(:root[data-e3-box]) .top .menu:hover::after {
			transform: none;
		}
	}
	/* the other language is a finger wide and tall too, and looks as it did */
	:global(:root[data-e3-box]) .right > .lang a {
		position: relative;
	}
	:global(:root[data-e3-box]) .right > .lang a::before {
		content: '';
		position: absolute;
		inset: -12px -13px;
	}
	:global(:root[data-e3-box]) .cpanel {
		top: calc(100% + 9px);
	}
	@media (max-width: 900px) {
		:global(:root[data-e3-box]) .bar {
			grid-template-columns: 1fr auto;
		}
	}
</style>
