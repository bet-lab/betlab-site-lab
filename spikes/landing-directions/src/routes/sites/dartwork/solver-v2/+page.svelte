<script lang="ts">
	import { flushSync, tick, untrack } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import '@fontsource-variable/archivo/wght.css';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import Header from '#lib/dartwork/solver-v2/Header.svelte';
	import Field, { type Track } from '#lib/dartwork/solver-v2/Field.svelte';
	import { CONTACT, EMAIL, FIELDS, HERO, NAV, PATH, WORKS } from '#lib/dartwork/solver-v2/content.js';
	import { MEDIA } from '#lib/dartwork/solver-v2/media.js';
	import { fadeUnderHeader } from '#lib/dartwork/solver-v2/fade.js';
	import type { Kind } from '#lib/dartwork/solver-v2/engine.js';
	import { STACKED } from '#lib/dartwork/solver-v2/types.js';
	import { land } from '#lib/dartwork/solver-v2/land.js';

	// One scene to open, one per field, one that stays on while the page talks, one to close.
	const kinds: Kind[] = ['sources', ...FIELDS.map((f) => f.kind), 'rest', 'open'];
	/** Screens of scroll: the opening, each field, and the stretch after the last field. */
	const OPEN = 0.5;
	const SEG = 0.85;
	const TAIL = 0.25;
	/** Screens a scene takes to arrive. */
	const SPAN = 0.4;

	// The page stands without the canvas (reduced motion, no WebGL, no script): the same content in
	// order, each field beside a still of itself. The canvas takes over once it has drawn.
	let ready = $state(false);
	let reduced = $state(false);
	let drawn = $state(false);
	let failed = $state(false);
	/** Whether the pinned screen holds its text with room left for the picture (measured). */
	let fits = $state(true);
	/** A narrow screen too short for the text: the opening picture would sit under the words. */
	let tight = $state(false);
	const live = $derived(ready && !reduced && !failed && fits);
	let active = $state(0);
	let root = $state<HTMLElement>();
	let stageEl = $state<HTMLElement>();
	let pinEl = $state<HTMLElement>();
	let heroEl = $state<HTMLElement>();
	let topicsEl = $state<HTMLElement>();
	let indexEl = $state<HTMLElement>();
	let pathEl = $state<HTMLElement>();
	let worksEl = $state<HTMLElement>();
	let contactEl = $state<HTMLElement>();
	let closeEl = $state<HTMLElement>();
	let footEl = $state<HTMLElement>();
	let footH = $state(0);
	let said = -1;
	/** Which of the two blocks pinned on the first screens is the one showing. */
	let heroGone = $state(false);
	let namedIn = $state(false);
	let fixed = $state<{ scene: number; p: number; frames: number }>();
	let bare = $state(false);

	$effect(() => {
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		const decide = () => (reduced = reduce.matches);
		decide();
		reduce.addEventListener('change', decide);
		return () => reduce.removeEventListener('change', decide);
	});

	/** The gap between the header and the top line of the pinned text, CSS px (measured). */
	let lead = 300;
	const barHeight = () => (root ? parseFloat(getComputedStyle(root).getPropertyValue('--bar')) : 0) || 72;

	/**
	 * Lay the pinned screen out and measure it: do the opening lines, the longest field and the
	 * row of names all stand clear of the header, the bottom edge and each other, with room left
	 * for the picture? A low or zoomed window fails this, and gets the page as a document.
	 */
	function measure(): { fits: boolean; tight: boolean } {
		if (!root || !pinEl || !heroEl || !topicsEl || !indexEl) return { fits: true, tight: false };
		const y = scrollY;
		const was = root.classList.contains('still');
		root.classList.add('measuring');
		root.classList.remove('still');
		const pin = pinEl.getBoundingClientRect();
		const box = (el: HTMLElement) => {
			const r = el.getBoundingClientRect();
			return { top: r.top - pin.top, bottom: r.bottom - pin.top, right: r.right - pin.left };
		};
		const hero = box(heroEl);
		const say = box(topicsEl);
		const index = box(indexEl);
		const bar = barHeight();
		const H = pin.height;
		const W = pin.width;
		// Text over picture (narrow) or text beside picture (wide): whichever the styles chose.
		const stacked = getComputedStyle(topicsEl).transform === 'none';
		let ok =
			hero.top >= bar + 4 &&
			hero.bottom <= H - 12 &&
			say.top >= bar + 4 &&
			say.bottom <= H - 12 &&
			index.top >= bar - 4 &&
			index.bottom <= H - 4 &&
			indexEl.scrollWidth <= indexEl.clientWidth + 1 &&
			heroEl.scrollWidth <= heroEl.clientWidth + 1 &&
			topicsEl.scrollWidth <= topicsEl.clientWidth + 1 &&
			(index.bottom <= say.top + 1 || index.top >= say.bottom + 8);
		if (stacked) ok &&= H - Math.max(hero.bottom, say.bottom) >= Math.max(0.42 * H, 240);
		else ok &&= W - Math.max(hero.right, say.right) >= 0.3 * W;
		lead = Math.max(0, Math.min(say.top, index.top) - bar);
		root.classList.toggle('still', was);
		void root.offsetHeight;
		root.classList.remove('measuring');
		if (scrollY !== y) scrollTo({ top: y, behavior: 'instant' });
		return { fits: ok, tight: !ok && stacked };
	}

	/** What the visitor is reading, so that it is still in front of them when the layout changes. */
	type Place =
		| { kind: 'top' }
		// `at`: how far through the block the reading line is (0 its top, 1 its end). The blocks
		// change height with the layout, so a share keeps the reader inside the same one.
		| { kind: 'field'; i: number; at?: number }
		| { kind: 'part'; el: HTMLElement; at: number };
	/** The line down the screen that says which block is being read. */
	const LINE = 0.6;
	const through = (el: Element) => {
		const r = el.getBoundingClientRect();
		return Math.min(0.98, (LINE * innerHeight - r.top) / Math.max(1, r.height));
	};
	const putAt = (el: Element, at: number) => {
		const r = el.getBoundingClientRect();
		return r.top + scrollY - (LINE * innerHeight - at * r.height);
	};
	function place(): Place {
		const line = LINE * innerHeight;
		for (const el of [contactEl, worksEl, pathEl]) {
			if (el && el.getBoundingClientRect().top < line) return { kind: 'part', el, at: through(el) };
		}
		let i = -1;
		if (live) {
			const at = bounds();
			for (let k = 0; k < FIELDS.length; k++) if (scrollY >= at[k]) i = k;
		} else {
			const items = topicsEl?.querySelectorAll('li') ?? [];
			items.forEach((li, k) => {
				if (li.getBoundingClientRect().top < line) i = k;
			});
			if (i >= 0) return { kind: 'field', i, at: through(items[i]) };
		}
		return i < 0 ? { kind: 'top' } : { kind: 'field', i };
	}
	// What is being read, and whether the focused link could be seen: both kept from the last
	// scroll or change of focus. By the time a resize is heard, the browser has already laid the
	// page out again and moved it, so neither is asked then.
	let reading: Place = { kind: 'top' };
	let kept: HTMLElement | null = null;
	let keptSeen = false;
	let settling = false;
	let quiet = 0;
	const frozen = () => settling || performance.now() < quiet || innerWidth !== seen.w || innerHeight !== seen.h;
	const focused = () => {
		const el = document.activeElement;
		return el instanceof HTMLElement && el !== document.body && root?.contains(el) ? el : null;
	};
	const note = () => {
		if (frozen()) return;
		kept = focused();
		if (!kept) return void (keptSeen = false);
		const r = kept.getBoundingClientRect();
		keptSeen = r.width > 0 && r.bottom > barHeight() && r.top < innerHeight;
	};
	const remember = () => {
		if (frozen()) return;
		reading = place();
		note();
	};
	function restore(at: Place) {
		let top = 0;
		if (at.kind === 'part') top = putAt(at.el, at.at);
		else if (at.kind === 'field') {
			const li = topicsEl?.querySelectorAll('li')[at.i];
			if (live) top = bounds()[at.i] + 0.5 * SEG * innerHeight;
			else if (li) top = at.at === undefined ? li.getBoundingClientRect().top + scrollY - barHeight() - 24 : putAt(li, at.at);
		}
		scrollTo({ top, behavior: 'instant' });
	}

	/** The window when the layout last answered it, and when the scroll was last put right. */
	let seen = { w: 0, h: 0 };
	let settled = { w: 0, h: 0 };
	/** Bring a focused link that scrolls with the page onto the screen. */
	function show(el: HTMLElement) {
		if (live && pinEl?.contains(el)) return;
		const r = el.getBoundingClientRect();
		if (r.top < barHeight() + 8 || r.bottom > innerHeight - 8) el.scrollIntoView({ block: 'center', behavior: 'instant' });
	}

	function refit() {
		const next = measure();
		const size = { w: innerWidth, h: innerHeight };
		const was = !reduced && !failed && fits;
		const pinned = !reduced && !failed && next.fits;
		const resized = size.w !== settled.w || Math.abs(size.h - settled.h) > 120;
		// The page is put back where the visitor was when the layout changes, or when the window
		// changes size under them (the text is laid out again; the pinned scroll is in screens).
		const move = ready && (was !== pinned || resized);
		// A focused link that could be seen keeps the focus and stays seen. One that had been
		// scrolled off the screen decides nothing: what is being read stays.
		const focus = move && keptSeen && kept?.isConnected && kept.closest('main, footer') ? kept : null;
		let at = reading;
		if (move) {
			// The block holding the focus must be the one on screen.
			if (focus && heroEl?.contains(focus)) at = { kind: 'top' };
			else if (focus && indexEl?.contains(focus) && pinned && at.kind !== 'field') at = { kind: 'field', i: 0 };
			if (pinned) {
				// What the pinned screen shows there, set before it is asked, so that nothing
				// holding focus is closed in between.
				heroGone = at.kind !== 'top';
				namedIn = at.kind === 'field';
				if (at.kind === 'field') active = at.i;
				said = -1;
			}
			settling = true;
		}
		fits = next.fits;
		tight = next.tight;
		seen = size;
		if (!ready) settled = size;
		if (!move) return;
		settled = size;
		tick().then(() => {
			restore(at);
			if (focus) {
				if (document.activeElement !== focus) focus.focus({ preventScroll: true });
				show(focus);
			}
			settling = false;
		});
	}

	$effect(() => {
		if (!root || !topicsEl) return;
		const again = () =>
			untrack(() => {
				// The footer's height, read here and not bound: the closing screen is sized by it.
				const foot = footEl?.offsetHeight ?? 0;
				if (foot !== footH) footH = foot;
				refit();
			});
		again();
		ready = true;
		untrack(arrive);
		// The window, the zoom, the text size or a font arriving: each can change the answer.
		// Answered on the next frame: changing the layout inside the observer's own turn would
		// leave it with sizes it could not report.
		let frame = 0;
		const sizes = new ResizeObserver(() => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(again);
		});
		sizes.observe(root);
		sizes.observe(topicsEl);
		// A resize holds what was remembered until the page has been laid out and put right.
		const onResize = () => {
			quiet = performance.now() + 300;
			again();
		};
		const here = root;
		addEventListener('resize', onResize);
		addEventListener('scroll', remember, { passive: true });
		here.addEventListener('focusin', note);
		here.addEventListener('focusout', note);
		document.fonts?.ready.then(again);
		return () => {
			sizes.disconnect();
			cancelAnimationFrame(frame);
			removeEventListener('resize', onResize);
			removeEventListener('scroll', remember);
			here.removeEventListener('focusin', note);
			here.removeEventListener('focusout', note);
		};
	});

	// The document is laid out once before this script runs, and the browser puts the page where it
	// was asked to (a place named in the address, or where a reload found it) in that layout. The
	// pinned screen is longer, so the page is put there again once the layout is the one that stays.
	let entry: { id: string } | { y: number } | undefined;
	afterNavigate((nav) => {
		if (nav.type !== 'enter') return;
		const [timing] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
		// The address is whatever was typed or pasted: its last part may name no place here, or
		// not be well-formed at all.
		let id = location.hash.slice(1);
		try {
			id = decodeURIComponent(id);
		} catch {
			id = '';
		}
		if (timing?.type !== 'navigate' && nav.to?.scroll) entry = { y: nav.to.scroll.y };
		else if (id && document.getElementById(id)) entry = { id };
		arrive();
	});
	function arrive() {
		const how = entry;
		if (!ready || !how) return;
		entry = undefined;
		tick().then(() => {
			if ('y' in how) {
				if (live && Math.abs(scrollY - how.y) > 1) scrollTo({ top: how.y, behavior: 'instant' });
				return;
			}
			const place = document.getElementById(how.id);
			if (!place) return;
			if (live) {
				const put = () => place.scrollIntoView({ behavior: 'instant', block: 'start' });
				put();
				// A glide the browser had begun toward the old place can still nudge the page: once
				// more, a frame on.
				requestAnimationFrame(put);
			}
			// A place reached through something else (the fields, through their names) passes the
			// focus on, unless the visitor has already put it somewhere.
			const at = document.activeElement;
			const to = landing(how.id);
			if (to && to !== place && (!at || at === document.body || at === place)) land(to);
		});
	}

	/** Where a field's name and line end on the pinned screen: the picture starts under them. */
	const clear = () => (pinEl && topicsEl ? topicsEl.getBoundingClientRect().bottom - pinEl.getBoundingClientRect().top : 0);

	$effect(() => {
		if (!import.meta.env.DEV) return;
		// Development only: hold one scene still to make the stills (?shot=scene,progress,frames).
		const query = new URLSearchParams(location.search);
		const shot = query.get('shot');
		if (shot) {
			const [scene, p, frames] = shot.split(',').map(Number);
			fixed = { scene, p: p ?? 1, frames: frames ?? 200 };
		}
		bare = query.has('bare');
	});

	$effect(() => {
		if (root) return fadeUnderHeader(root);
	});

	const clamp = (x: number) => Math.min(1, Math.max(0, x));
	const ease = (x: number) => {
		const t = clamp(x);
		return t * t * (3 - 2 * t);
	};

	let stacked: MediaQueryList | undefined;
	/** Where each scene hands over to the next, in px of scroll. */
	function bounds(): number[] {
		const vh = innerHeight;
		const top = stageEl?.offsetTop ?? 0;
		const list: number[] = [];
		for (let k = 0; k < FIELDS.length; k++) list.push(top + (OPEN + k * SEG) * vh);
		// On a tall screen the field falls back behind the text, so it has to be there before the
		// first line arrives.
		const tall = (stacked ??= matchMedia(STACKED)).matches;
		list.push((pathEl?.offsetTop ?? 0) - (tall ? 1 : 0.62) * vh);
		list.push((contactEl?.offsetTop ?? 0) - 0.5 * vh);
		return list;
	}

	let held: Track | undefined;
	function track(portrait: boolean): Track {
		const vh = innerHeight;
		const y = scrollY;
		// While the window is changing, the scroll says nothing about what is being read: the
		// scene stays as it was until the layout has answered and the scroll is put right.
		if (held && (innerWidth !== seen.w || vh !== seen.h)) return held;
		const head = portrait ? 60 : 72;
		const foot = footEl ? Math.max(0, vh - footEl.getBoundingClientRect().top) : 0;
		const under = closeEl ? closeEl.getBoundingClientRect().bottom : 0;
		if (!stageEl || !pathEl || !contactEl) return { a: 0, w: 0, pa: 0, pb: 0, head, foot, under };
		const at = bounds();
		const span = SPAN * vh;
		const n = FIELDS.length;
		let a = 0;
		while (a < at.length && y >= at[a] + span / 2) a++;
		const w = a < at.length ? clamp((y - (at[a] - span / 2)) / span) : 0;
		const seg = SEG * vh;
		const progress = (scene: number) =>
			scene >= 1 && scene <= n ? clamp((y - at[scene - 1] - 0.06 * seg) / (0.74 * seg)) : scene > n ? 1 : 0;
		const now = Math.min(n - 1, Math.max(0, (w < 0.5 ? a : a + 1) - 1));
		if (now !== active) active = now;
		// The opening lines give way to the field's name as the first field arrives.
		const first = a > 0 ? 1 : w;
		// The names leave before the stage that pins them scrolls up under the header.
		// They must be gone by the time their top line has travelled the gap to the header.
		const fade = 0.3 * vh;
		const done = stageEl.offsetTop + stageEl.offsetHeight - vh + Math.min(fade, 0.8 * lead);
		const gone = clamp((y - (done - fade)) / fade);
		const tell = Math.round(first * 200) + 1000 * Math.round(gone * 200);
		if (tell !== said) {
			said = tell;
			root?.style.setProperty('--hero', (1 - ease(first / 0.5)).toFixed(3));
			root?.style.setProperty('--named', (ease((first - 0.42) / 0.5) * (1 - ease(gone))).toFixed(3));
			heroGone = first >= 0.5;
			namedIn = first > 0.42 && gone < 1;
		}
		held = { a, w, pa: progress(a), pb: progress(a + 1), head, foot, under };
		return held;
	}

	// Where the keyboard lands when a place is chosen from the menu. The fields are reached through
	// their row of names; on the pinned screen that row only takes focus once the scroll has
	// brought the names in, so the scene is read off the scroll here and now, not on the next frame.
	function landing(id: string) {
		if (id !== 'fields') return document.getElementById(id);
		if (live) {
			track((stacked ??= matchMedia(STACKED)).matches);
			flushSync();
		}
		return indexEl;
	}

	// The place the Fields links name is a bare mark on the scroll. A browser that has followed such
	// a link hands it the focus; the focus belongs on the row of names, when the row can take it.
	function toNames(event: FocusEvent) {
		const mark = event.currentTarget as HTMLElement;
		// Whatever gave the mark the focus meant the page to stand here. A browser that brings a
		// focused element to the middle of the window is put right.
		mark.scrollIntoView({ block: 'start' });
		// On the pinned screen the row is shut until the scroll has brought the names in: the mark
		// keeps the focus until then.
		const pass = () => {
			if (document.activeElement !== mark) return removeEventListener('scroll', pass);
			const row = landing('fields');
			if (row && !row.closest('[inert]')) land(row);
		};
		addEventListener('scroll', pass, { passive: true });
		pass();
	}

	// A field's name jumps to the middle of its stretch of the scroll.
	function jump(event: MouseEvent, index: number) {
		if (!live || !stageEl) return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		scrollTo({ top: bounds()[index] + 0.5 * SEG * innerHeight });
	}
</script>

<svelte:head>
	<title>dartwork — Engineering problems, whatever field they come from</title>
	<meta
		name="description"
		content="Dartwork does contract research in engineering and science, from an open question to a running system: molecules, heat, inference, learning and control."
	/>
	<meta name="theme-color" content="#0a0c11" />
</svelte:head>

<div
	class="dw"
	class:still={!live}
	class:tight
	class:bare
	id="top"
	bind:this={root}
	style:--n={FIELDS.length}
	style:--open={OPEN}
	style:--seg={SEG}
	style:--tail={TAIL}
	style:--foot="{footH}px"
>
	<picture class="poster" class:covered={live && drawn}>
		<source media={STACKED} srcset="{MEDIA}/open-portrait.webp" />
		<img src="{MEDIA}/open.webp" alt={HERO.alt} width="2160" height="1350" fetchpriority="high" />
	</picture>
	{#if live}
		<div class="canvas" class:drawn>
			<Field {kinds} {track} {clear} {fixed} onfail={() => (failed = true)} onlive={() => (drawn = true)} />
		</div>
	{/if}

	<Header {landing} />

	<main>
		<section class="stage" bind:this={stageEl}>
			<div class="pin" bind:this={pinEl}>
				<div class="hero" bind:this={heroEl} inert={live && heroGone}>
					<h1>{HERO.title}</h1>
					<p class="lead">{HERO.lead}</p>
					<p class="actions">
						<a class="primary" href="mailto:{EMAIL}">{HERO.primary}</a>
						<a class="plain" href="#fields">{HERO.secondary}</a>
					</p>
				</div>

				<div class="named" inert={live && !namedIn}>
					<ul class="topics" bind:this={topicsEl}>
						{#each FIELDS as field, i (field.id)}
							<li id="field-{field.id}" class:on={i === active} aria-hidden={live && i !== active ? 'true' : undefined}>
								<div class="say">
									<h2>{field.name}</h2>
									<p>{field.line}</p>
								</div>
								<img
									src="{MEDIA}/{field.kind}.webp"
									alt={field.alt}
									width="1200"
									height="1000"
									loading="lazy"
									decoding="async"
								/>
							</li>
						{/each}
					</ul>
					<nav class="index" aria-label="Fields" bind:this={indexEl}>
						{#each FIELDS as field, i (field.id)}
							<a
								href="#field-{field.id}"
								class:on={i === active}
								aria-current={live && i === active ? 'true' : undefined}
								onclick={(event) => jump(event, i)}>{field.name}</a
							>
						{/each}
					</nav>
				</div>
			</div>
			<span class="at" id="fields" tabindex="-1" onfocus={toNames}></span>
		</section>

		<section class="path" id="about" bind:this={pathEl}>
			<div class="col">
				<h2 data-fade>{PATH.title}</h2>
				<p class="method" data-fade>{PATH.method}</p>
				<ol class="steps">
					{#each PATH.steps as step (step.title)}
						<li data-fade>
							<h3>{step.title}</h3>
							<p>{step.line}</p>
						</li>
					{/each}
				</ol>
			</div>
		</section>

		<section class="works" id="works" bind:this={worksEl}>
			<div class="col">
				<h2 data-fade>{WORKS.title}</h2>
				<ul class="tools">
					{#each WORKS.tools as tool (tool.name)}
						<li data-fade>
							<a href={tool.href}>{tool.name}</a>
							<span>{tool.line}</span>
							<span class="license">{tool.license}</span>
						</li>
					{/each}
				</ul>
			</div>
		</section>

		<section class="contact" id="contact" bind:this={contactEl}>
			<div class="col" bind:this={closeEl}>
				<h2 data-fade>{CONTACT.lead}<br />{CONTACT.rest}</h2>
				<p class="mail" data-fade><a href="mailto:{EMAIL}">{EMAIL}</a></p>
				<p class="note" data-fade>{CONTACT.note}</p>
			</div>
		</section>
	</main>

	<footer bind:this={footEl}>
		<a class="home" href="#top"><Wordmark height={16} label="dartwork" /></a>
		<nav aria-label="Footer">
			{#each NAV as link (link.href)}
				<a href={link.href}>{link.label}</a>
			{/each}
			<a href="#contact">Contact</a>
		</nav>
		<p>© 2026 {CONTACT.company} · {CONTACT.place}</p>
	</footer>
</div>

<style>
	:global(html) {
		background: #0a0c11;
		scroll-behavior: smooth;
	}
	:global(body) {
		margin: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		:global(html) {
			scroll-behavior: auto;
		}
	}

	.dw {
		--ground: #0a0c11;
		--text: #f1f3f6;
		--text-2: #bcc2cd;
		--text-3: #8a93a3;
		--line: rgb(220 230 255 / 0.12);
		--line-2: rgb(220 230 255 / 0.3);
		--warm: #ffd9a3;
		--bar: 72px;
		--pad: clamp(20px, 4.4vw, 64px);

		position: relative;
		min-height: 100vh;
		overflow-x: clip;
		background: var(--ground);
		color: var(--text);
		font-family: 'Archivo Variable', 'Helvetica Neue', Arial, sans-serif;
		font-size: 16px;
		line-height: 1.5;
		font-synthesis: none;
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
		text-rendering: optimizeLegibility;
	}
	.dw :global(*),
	.dw :global(*::before),
	.dw :global(*::after) {
		box-sizing: border-box;
	}
	.dw :global(::selection) {
		background: rgb(255 217 163 / 0.28);
	}
	a:focus-visible {
		outline: 2px solid var(--warm);
		outline-offset: 4px;
		border-radius: 4px;
	}

	/* The opening picture is in the page from the first byte; the canvas draws over it. */
	.poster {
		position: absolute;
		inset: 0 0 auto 0;
		height: 100svh;
		display: block;
	}
	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	/* Stays until the canvas has faded in over it. */
	.poster.covered {
		visibility: hidden;
		transition: visibility 0s 0.5s;
	}
	.canvas {
		opacity: 0;
		transition: opacity 0.35s ease;
	}
	.canvas.drawn {
		opacity: 1;
	}

	main {
		position: relative;
		z-index: 1;
	}
	h1,
	h2,
	h3,
	p,
	ul,
	ol {
		margin: 0;
	}
	ul,
	ol {
		padding: 0;
		list-style: none;
	}

	/* One pinned screen: the opening lines, then each field's name in the same place, while the
	   field behind them changes. */
	.stage {
		position: relative;
		height: calc((var(--open) + var(--n) * var(--seg) + var(--tail)) * 100vh + 100vh);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
	}
	/* Where "Fields" lands: the first field, fully arrived. */
	.at {
		position: absolute;
		top: calc((var(--open) + 0.45 * var(--seg)) * 100vh);
	}
	.hero,
	.topics {
		position: absolute;
		left: var(--pad);
		top: 50%;
		transform: translateY(-50%);
	}
	.hero {
		width: min(100% - 2 * var(--pad), 34rem);
		opacity: var(--hero, 1);
		visibility: visible;
	}
	h1 {
		font-size: clamp(2.3rem, 4.05vw, 3.75rem);
		line-height: 1.02;
		letter-spacing: -0.034em;
		font-weight: 500;
		text-wrap: balance;
	}
	.lead {
		margin-top: 24px;
		max-width: 24em;
		font-size: 1.125rem;
		line-height: 1.5;
		color: var(--text-2);
		text-wrap: pretty;
	}
	.actions {
		margin-top: 34px;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px 26px;
	}
	.primary {
		display: inline-block;
		padding: 13px 22px 14px;
		border-radius: 999px;
		background: var(--text);
		color: var(--ground);
		font-size: 0.9375rem;
		line-height: 1.2;
		font-weight: 500;
		text-decoration: none;
		transition: background-color 0.18s ease;
	}
	.primary:hover {
		background: var(--warm);
	}
	.primary:focus-visible {
		border-radius: 999px;
	}
	.plain {
		color: var(--text);
		font-size: 0.9375rem;
		font-weight: 500;
		text-decoration: underline;
		text-decoration-color: var(--line-2);
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
		transition: text-decoration-color 0.18s ease;
	}
	.plain:hover {
		text-decoration-color: var(--text);
	}

	.named {
		opacity: var(--named, 0);
	}
	.topics {
		width: min(100% - 2 * var(--pad), 25rem);
		display: grid;
	}
	.topics li {
		grid-area: 1 / 1;
		opacity: 0;
		visibility: hidden;
		transform: translateY(10px);
		transition:
			opacity 0.32s ease,
			transform 0.42s cubic-bezier(0.2, 0.7, 0.2, 1),
			visibility 0s 0.32s;
	}
	.topics li.on {
		opacity: 1;
		visibility: visible;
		transform: none;
		transition:
			opacity 0.4s ease 0.12s,
			transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) 0.12s,
			visibility 0s;
	}
	.topics h2 {
		font-size: clamp(3rem, 5.6vw, 5.25rem);
		line-height: 0.98;
		letter-spacing: -0.042em;
		font-weight: 480;
	}
	.topics p {
		margin-top: 22px;
		max-width: 20.5em;
		font-size: 1.125rem;
		line-height: 1.5;
		color: var(--text-2);
		text-wrap: pretty;
	}
	.topics img {
		display: none;
	}
	.index {
		position: absolute;
		left: var(--pad);
		bottom: 34px;
		display: flex;
		gap: 26px;
	}
	.index a {
		position: relative;
		padding: 10px 0;
		color: var(--text-3);
		font-size: 0.875rem;
		line-height: 1.4;
		text-decoration: none;
		transition: color 0.3s ease;
	}
	.index a::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 6px;
		height: 1px;
		background: var(--text);
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.index a:hover {
		color: var(--text);
	}
	.index a.on {
		color: var(--text);
	}
	.index a.on::after {
		transform: scaleX(1);
	}

	.col {
		width: min(100%, 44rem);
	}
	.path {
		padding: 24vh var(--pad) 0;
	}
	.path h2,
	.contact h2 {
		font-size: clamp(1.9rem, 3.2vw, 3rem);
		line-height: 1.07;
		letter-spacing: -0.03em;
		font-weight: 500;
		text-wrap: balance;
	}
	.method {
		margin-top: 20px;
		max-width: 30em;
		font-size: 1.125rem;
		color: var(--text-2);
	}
	.steps {
		margin-top: 9vh;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 28px;
	}
	.steps li {
		border-top: 1px solid var(--line-2);
		padding-top: 16px;
	}
	.steps h3 {
		font-size: 1.0625rem;
		line-height: 1.35;
		font-weight: 500;
	}
	.steps p {
		margin-top: 8px;
		font-size: 0.9375rem;
		line-height: 1.5;
		color: var(--text-2);
	}

	.works {
		padding: 18vh var(--pad) 0;
	}
	.works h2 {
		max-width: 21em;
		font-size: clamp(1.2rem, 1.7vw, 1.5rem);
		line-height: 1.25;
		letter-spacing: -0.02em;
		font-weight: 500;
		text-wrap: balance;
	}
	.tools {
		margin-top: 28px;
	}
	.tools li {
		display: grid;
		grid-template-columns: 10rem minmax(0, 1fr) auto;
		align-items: baseline;
		gap: 24px;
		padding: 15px 0 16px;
		border-top: 1px solid var(--line);
		color: var(--text-2);
	}
	.tools li:last-child {
		border-bottom: 1px solid var(--line);
	}
	.tools a {
		color: var(--text);
		font-weight: 500;
		text-decoration: underline;
		text-decoration-color: var(--line-2);
		text-decoration-thickness: 1px;
		text-underline-offset: 5px;
		width: fit-content;
		transition: text-decoration-color 0.18s ease;
	}
	.tools a:hover {
		text-decoration-color: var(--text);
	}
	.license {
		font-size: 0.875rem;
		color: var(--text-2);
	}

	.contact {
		/* With the footer, exactly the last screen. */
		min-height: calc(100svh - var(--foot, 0px));
		display: flex;
		align-items: center;
		padding: 18vh var(--pad) 14vh;
	}
	.contact .col {
		width: min(100%, 36rem);
	}
	.mail {
		margin-top: 36px;
		font-size: clamp(1.35rem, 2.1vw, 1.875rem);
		line-height: 1.2;
		letter-spacing: -0.02em;
		font-weight: 500;
	}
	.mail a {
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: var(--line-2);
		text-decoration-thickness: 1px;
		text-underline-offset: 8px;
		transition: text-decoration-color 0.18s ease;
	}
	.mail a:hover {
		text-decoration-color: var(--warm);
	}
	.note {
		margin-top: 14px;
		font-size: 0.9375rem;
		color: var(--text-3);
	}

	footer {
		position: relative;
		z-index: 1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px 40px;
		padding: 26px var(--pad) 30px;
		border-top: 1px solid var(--line);
		background: var(--ground);
		font-size: 0.875rem;
		color: var(--text-3);
	}
	footer p {
		margin: 0;
	}
	.home {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: var(--text);
	}
	footer nav {
		display: flex;
		gap: 26px;
		margin-right: auto;
	}
	footer nav a {
		color: var(--text-2);
		text-decoration: none;
		line-height: 44px;
		transition: color 0.18s ease;
	}
	footer nav a:hover {
		color: var(--text);
	}

	/* Without the canvas: the opening screen, then the fields in order, each beside its still. */
	.still .stage {
		height: auto;
	}
	.still .pin {
		position: static;
		height: auto;
	}
	.still .hero {
		position: static;
		transform: none;
		opacity: 1;
		min-height: 100svh;
		width: auto;
		padding: calc(var(--bar) + 16px) var(--pad) 56px;
		display: flex;
		flex-direction: column;
		justify-content: center;
	}
	.still .hero h1 {
		max-width: 9.2em;
	}
	.still .at {
		top: calc(100svh - var(--bar));
	}
	.still .named {
		opacity: 1;
		padding: 4vh var(--pad) 0;
	}
	.still .topics {
		position: static;
		transform: none;
		width: auto;
		gap: 9vh;
	}
	.still .topics li {
		grid-area: auto;
		opacity: 1;
		visibility: visible;
		transform: none;
		display: grid;
		grid-template-columns: minmax(0, 25rem) minmax(0, 1fr);
		align-items: center;
		gap: 6vw;
		scroll-margin-top: calc(var(--bar) + 24px);
	}
	.still .topics img {
		display: block;
		width: 100%;
		height: auto;
		/* The picture's own ground melts into the page's. */
		mix-blend-mode: lighten;
	}
	/* The names stay as a row of links above the fields: a way to jump, with nothing marked. */
	.still .named {
		display: flex;
		flex-direction: column;
	}
	.still .index {
		position: static;
		order: -1;
		flex-wrap: wrap;
		gap: 0 26px;
		width: auto;
		margin-bottom: 5vh;
	}
	.still .index a.on:not(:hover) {
		color: var(--text-3);
	}
	.still .index a.on::after {
		transform: scaleX(0);
	}
	/* Pictures scroll under the header here, so the ground closes over them first. */
	.still::before {
		content: '';
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 10;
		height: calc(var(--bar) + 40px);
		background: linear-gradient(var(--ground) 52%, transparent);
		pointer-events: none;
	}
	.still .contact {
		min-height: 0;
		padding-top: 24vh;
		padding-bottom: 20vh;
	}

	/* A narrow screen too short for the opening lines: they stand on the plain ground. */
	.tight .poster {
		display: none;
	}
	/* While the pinned screen is laid out to be measured, nothing animates towards it. */
	.dw:global(.measuring) :global(*) {
		transition: none !important;
	}

	.bare :global(.bar),
	.bare main,
	.bare .hero,
	.bare footer {
		visibility: hidden;
	}

	/* Text above the picture. The script asks this same question (STACKED), word for word. */
	@media (max-width: 859.98px), (max-aspect-ratio: 9/10) {
		.dw {
			--bar: 60px;
		}
		.hero,
		.topics {
			top: calc(var(--bar) + 3vh);
			transform: none;
		}
		h1 {
			font-size: clamp(2rem, 8.6vw, 2.5rem);
		}
		.lead {
			margin-top: 16px;
			font-size: 1rem;
		}
		.actions {
			margin-top: 22px;
		}
		.topics {
			top: calc(var(--bar) + 3vh + 44px);
		}
		.topics h2 {
			font-size: clamp(2.6rem, 12.5vw, 3.25rem);
		}
		.topics p {
			margin-top: 14px;
			font-size: 1rem;
		}
		.index {
			top: calc(var(--bar) + 3vh - 8px);
			bottom: auto;
			gap: 0;
			width: min(100% - 2 * var(--pad), 30rem);
			justify-content: space-between;
		}
		.index a {
			font-size: 0.8125rem;
		}
		.path {
			padding-top: 16vh;
		}
		.steps {
			grid-template-columns: minmax(0, 1fr);
			gap: 22px;
			margin-top: 6vh;
		}
		.works {
			padding-top: 14vh;
		}
		.tools li {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 4px 16px;
		}
		.tools li span:not(.license) {
			grid-column: 1 / -1;
			grid-row: 2;
		}
		.contact {
			align-items: flex-start;
			padding-top: calc(var(--bar) + 8vh);
		}
		.still .hero {
			justify-content: flex-start;
			padding-top: calc(var(--bar) + max(3vh, 24px));
		}
		/* The first line starts close under the header: the ground closes over less. */
		.still::before {
			height: calc(var(--bar) + 22px);
		}
		.still .topics {
			top: auto;
		}
		.still .topics li {
			grid-template-columns: minmax(0, 1fr);
			gap: 22px;
		}
		footer nav {
			order: 3;
			width: 100%;
			margin: 0;
		}
	}
</style>
