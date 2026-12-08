<script lang="ts">
	// The pinned stage: the opening sentence, one question and one word for each field, and the
	// way the work goes. Without the engine (no script, or reduced motion) the same markup is an
	// ordinary document that reads from top to bottom.
	import { ABOUT, BRAND, BRAND_BREAKS, HERO, THEMES } from './content.js';
	import Type from './Type.svelte';
	import { ACTS } from './acts.js';
	import { tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { createStage } from './engine.js';
	import { createPlace, entry, keep, named, recall } from './place.js';
	import { score } from './score.js';

	let {
		logo,
		live = $bindable(false),
		section = $bindable(),
		onsettle
	}: {
		logo: () => HTMLElement | null | undefined;
		live?: boolean;
		section?: HTMLElement;
		/** Called once, when the page has first decided whether it is a stage or a document. */
		onsettle?: () => void;
	} = $props();

	const { total } = score(THEMES.length);
	let stage = $state<HTMLElement>();
	let current = $state(-1);
	// decided: the page is a document (no pinned stage), so what the stage would bring is simply there
	let doc = $state(false);

	// Coming from another page of the site, the router scrolls the page itself once it has brought
	// it in (to the offset the entry had, or to the link's target). What puts the reader in place
	// is done once more after that.
	// what moves the letters, while the stage is pinned
	let engine: ReturnType<typeof createStage> | null = null;

	let navigated = false;
	let redo: (() => void) | null = null;
	let again: (() => void) | null = null;
	afterNavigate(() => {
		navigated = true;
		redo?.();
		redo = null;
		again?.();
	});

	// The stage is pinned only on a screen that can hold it. Whether it can is measured, not
	// guessed from the size of the screen: laid out as a stage, the opening must leave room for the
	// name beneath it, every question must end above the row of fields, and every word must have a
	// room worth filling. Where they do not, the page stays a document.
	// The last scene must stand whole in its room, with nothing of it left for the scroll to bring
	// in. Its sentence is set smaller until it does. Where the sentence would have to be less than a
	// sentence of this page is, the stage does not hold.
	const whole = (el: HTMLElement) => {
		const sheet = el.querySelector<HTMLElement>('[data-sheet="about"]');
		const line = sheet?.querySelector<HTMLElement>('h2');
		if (!sheet || !line) return false;
		el.style.removeProperty('--about-fit');
		const kept = sheet.style.bottom;
		const spare = () => {
			sheet.style.bottom = '';
			const room = sheet.offsetHeight;
			sheet.style.bottom = 'auto';
			return room - sheet.offsetHeight;
		};
		let size = parseFloat(getComputedStyle(line).fontSize);
		const least = Math.max(26, size * 0.45);
		let free = spare();
		for (let k = 0; k < 5 && free < 0; k++) {
			const lines = Math.max(1, Math.round(line.offsetHeight / (size * 0.98)));
			size = Math.floor(size + free / (lines * 0.98));
			if (size < least) break;
			el.style.setProperty('--about-fit', `${size}px`);
			free = spare();
		}
		sheet.style.bottom = kept;
		return free >= 0;
	};

	const holds = (el: HTMLElement, floor: HTMLElement) => {
		const was = el.classList.contains('live');
		// Laid out as a stage the page may be shorter than it is as a document. While it is measured
		// it keeps its length, and afterwards its offset: the measuring must not move the reader.
		const y = scrollY;
		if (!was) el.style.minHeight = `${el.offsetHeight}px`;
		el.classList.add('live');
		const limit = floor.getBoundingClientRect().top - 12;
		const box = (sel: string) => [...el.querySelectorAll<HTMLElement>(sel)].map((e) => e.getBoundingClientRect());
		const [top] = box('[data-sheet="hero"] .top');
		const [name] = box('[data-room="brand"]');
		const sheets = box('[data-sheet="q"]');
		const ok =
			!!top &&
			!!name &&
			name.height >= 64 &&
			top.bottom <= name.top + 1 &&
			name.bottom <= limit + 1 &&
			box('[data-sheet="q"] .set').every((r, i) => r.bottom <= limit && r.top >= (sheets[i]?.top ?? 0) - 1) &&
			box('[data-sheet="w"]').every((r) => r.height >= 150 && r.width >= 220) &&
			whole(el);
		if (!ok) el.style.removeProperty('--about-fit');
		if (!was) {
			el.classList.remove('live');
			el.style.minHeight = '';
			if (Math.abs(scrollY - y) > 0.5) window.scrollTo({ top: y, behavior: 'instant' });
		}
		return ok;
	};

	$effect(() => {
		const el = section;
		const st = stage;
		const floor = st?.querySelector<HTMLElement>('.head');
		if (!el || !st || !floor) return;
		const calm = matchMedia('(prefers-reduced-motion: reduce)');
		// The reader's place is kept while the page is read, and found again whenever the screen
		// changes size or the page changes between stage and document.
		const keeper = createPlace(el, st, THEMES.length);
		let place = keeper.read();
		let shape = keeper.shape();
		// the page as it loads is where the browser put it: there is no place to bring it back to yet
		let settled = false;
		let on = false;
		let busy = false;
		let timer = 0;
		let gone = false;
		// Where our own restoring left the page. A scroll event at that offset is ours; any other is
		// the reader's, however soon after a change of screen it comes.
		let mine = NaN;
		// the entry of the browser's history the place belongs to
		let tag: string | null = null;
		// Whether `place` is the place of that entry. It is not for a moment after a step through
		// the history to an entry whose place was not kept: then it is still the place of the entry
		// left, and must not be kept under the name of the one reached.
		let known = true;
		// a step through the history that the router is still answering (a timer), and whether the
		// entry reached was put at a place of its own that the reader has not moved from
		let crossing = 0;
		let held = false;
		// A step through the history to another page of the site is not over when the event comes:
		// the address and the entry are the other page's at once, and this page stays on the screen
		// until the router has brought the other one in. For that while nothing is read from the
		// screen and nothing is written to the entry: neither is this page's.
		const home = location.pathname;
		const away = () => location.pathname !== home;
		const note = () => {
			// the offset is the router's while it answers a step through the history
			if (crossing || away()) return;
			const now = entry();
			if (now !== tag) {
				// a link within the page has made an entry of its own: the one before keeps the
				// place it was left at
				if (known) keep(place, tag);
				tag = now;
			}
			if (Math.abs(scrollY - mine) <= 1) return;
			mine = NaN;
			// the screen has changed and the page has not answered yet: this offset is not a place
			if (keeper.shape() !== shape) return;
			place = keeper.read();
			known = true;
			held = false;
			tag = named();
		};
		const put = () => {
			if (!known) return;
			keeper.restore(place);
			mine = scrollY;
		};
		// The link the keyboard is on, while it can be seen on the screen (the header's are on every
		// screen, and look after themselves). Like the reader's place it is kept while the page is
		// read, and not asked for once the screen has changed: by then the browser has laid the page
		// out again. A link the reader has scrolled away from is not where the reader is.
		let seen: HTMLElement | null = null;
		const plain = (a: HTMLElement) => {
			const r = a.getBoundingClientRect();
			if (!(r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth)) return false;
			let o = 1;
			for (let e: HTMLElement | null = a; e && e !== document.body; e = e.parentElement) {
				const cs = getComputedStyle(e);
				if (cs.visibility === 'hidden') return false;
				o *= parseFloat(cs.opacity);
			}
			return o >= 0.6;
		};
		const noteFocus = () => {
			if (busy || keeper.shape() !== shape) return;
			const a = document.activeElement;
			seen =
				a instanceof HTMLElement && a !== document.body && !a.closest('header, #site-menu') && plain(a)
					? a
					: null;
		};
		const frames = (n: number) =>
			new Promise<void>((done) => {
				const step = () => (n-- > 0 ? requestAnimationFrame(step) : done());
				step();
			});
		// A link that had the keyboard and was on the screen keeps both through a change of screen or
		// of layout. On the stage a link is only there while its scene is shown, so the page goes to
		// that scene: the opening is the one that has links. In a document the link is brought clear
		// of the header and of the foot of the screen.
		const bring = async (a: HTMLElement | null) => {
			if (!a || !a.isConnected) return;
			if (on && st.contains(a)) {
				await frames(2);
				if (gone || !a.isConnected) return;
				if (!plain(a)) {
					window.scrollTo({ top: Math.round(el.getBoundingClientRect().top + scrollY), behavior: 'instant' });
					await frames(2);
				}
			} else {
				const bar = parseFloat(getComputedStyle(el).getPropertyValue('--bar')) || 64;
				const r = a.getBoundingClientRect();
				if (r.top < bar + 12) window.scrollBy({ top: r.top - bar - 24, behavior: 'instant' });
				else if (r.bottom > innerHeight - 12) window.scrollBy({ top: r.bottom - innerHeight + 24, behavior: 'instant' });
			}
			if (gone || !a.isConnected) return;
			if (document.activeElement !== a) a.focus({ preventScroll: true });
			mine = scrollY;
			place = keeper.read();
			known = true;
		};
		const set = async () => {
			if (gone) return;
			const was = on;
			// the keyboard may have been taken off the link while the screen was changing (its scene
			// hidden for a moment): it is the link's still, unless it has gone to something else
			const now = document.activeElement;
			const key = seen && (now === seen || !now || now === document.body) ? seen : null;
			on = !calm.matches && holds(el, floor);
			if (!on) el.style.removeProperty('--about-fit');
			// the measuring may have set the last scene at another size: the stage reads its letters again
			if (on && was) engine?.remeasure();
			live = on;
			doc = !on;
			await tick();
			if (gone) return;
			if (settled) {
				if (busy || was !== on) {
					put();
					await bring(key);
					if (gone) return;
				}
			} else {
				settled = true;
				const back = entry();
				// back on an entry that has been read before: where it was left, if that was kept.
				// A new entry: a link into the page lands now that the page has its layout
				const kept = back ? recall(back) : null;
				const land = back ? (kept ? () => keeper.restore(kept) : null) : (onsettle ?? null);
				land?.();
				if (land && !navigated) {
					redo = () => {
						if (gone) return;
						land();
						place = keeper.read();
					};
				}
				tag = named();
				place = keeper.read();
			}
			busy = false;
			noteFocus();
		};
		const later = () => {
			if (away()) return;
			// a toolbar sliding away is not a change of screen
			const now = keeper.shape();
			if (now === shape) return;
			shape = now;
			busy = true;
			put();
			clearTimeout(timer);
			timer = window.setTimeout(set, 140);
		};
		set();
		calm.addEventListener('change', set);
		window.addEventListener('resize', later);
		window.addEventListener('scroll', note, { passive: true });
		window.addEventListener('scroll', noteFocus, { passive: true });
		document.addEventListener('focusin', noteFocus);
		document.addEventListener('focusout', noteFocus);
		const leave = () => {
			note();
			if (known) keep(place, away() ? tag : (entry() ?? tag));
		};
		// Back or forward within the page. The router puts the entry reached at the offset it had,
		// which is another place if the screen has changed since: it gets its own place instead.
		// Which entry the page is on, and what its place is, change here and now, so that a second
		// step right after the first keeps and finds the right ones. Only the scrolling waits.
		const cross = () => {
			if (away()) {
				// on the way to another page: the place stays with the entry that is being left
				clearTimeout(crossing);
				crossing = 0;
				if (known) keep(place, tag);
				return;
			}
			const reached = entry();
			if (reached === tag) return;
			if (known) keep(place, tag);
			tag = reached;
			const kept = reached ? recall(reached) : null;
			if (kept) place = kept;
			known = held = !!kept;
			// the router answers the same event after this one, and reads where the page is as it
			// does: the page is moved once it has
			clearTimeout(crossing);
			crossing = window.setTimeout(() => {
				crossing = 0;
				if (gone || away() || entry() !== tag) return;
				if (known) put();
				else {
					place = keeper.read();
					known = true;
				}
				tag = named();
			}, 0);
		};
		// a step to another visit of this page: the router scrolls once more when it has brought it in
		again = () => {
			if (crossing || away() || entry() !== tag) return;
			if (held) put();
			else if (keeper.shape() === shape) {
				// the router has put the page where the entry was: that is its place now
				place = keeper.read();
				known = true;
			}
		};
		window.addEventListener('pagehide', leave);
		window.addEventListener('popstate', cross);
		// the real font is not as wide as the fallback: measure again once it is in
		document.fonts?.ready.then(set);
		return () => {
			gone = true;
			redo = null;
			again = null;
			clearTimeout(timer);
			clearTimeout(crossing);
			calm.removeEventListener('change', set);
			window.removeEventListener('resize', later);
			window.removeEventListener('scroll', note);
			window.removeEventListener('scroll', noteFocus);
			document.removeEventListener('focusin', noteFocus);
			document.removeEventListener('focusout', noteFocus);
			window.removeEventListener('pagehide', leave);
			window.removeEventListener('popstate', cross);
			// left without leaving the document (another page of the site): kept for the way back
			if (settled && known) keep(place, tag);
			keeper.destroy();
		};
	});

	$effect(() => {
		if (!live || !section || !stage) return;
		const made = createStage({
			section,
			stage,
			logo,
			brand: BRAND,
			acts: THEMES.map((t) => t.act),
			runs: ABOUT.runs,
			oncurrent: (i) => (current = i)
		});
		engine = made;
		return () => {
			engine = null;
			made.destroy();
		};
	});

	/** The letters of a large word, with the places where a tall, narrow screen breaks it. */
	const broken = (word: string, breaks: number[]) => {
		const ends = new Set<number>();
		let at = 0;
		for (const len of breaks.slice(0, -1)) ends.add((at += len));
		return [...word].map((ch, k) => ({ ch, k, brk: ends.has(k) }));
	};
	const longest = (word: string, breaks: number[]) => (breaks.length ? Math.max(...breaks) : word.length);
</script>

<section
	class="breadth"
	class:live
	class:doc
	bind:this={section}
	style:--screens={total}
	style:--n={THEMES.length}
>
	<div
		class="stage"
		class:all={current < 0 || current >= THEMES.length}
		data-fade="leaving"
		bind:this={stage}
	>
		<i class="cap-origin" aria-hidden="true"></i>

		<div class="sheet hero" data-sheet="hero">
			<div class="top">
				<h1><Type s={HERO.headline} /></h1>
				<div class="under" data-decor>
					<p>{HERO.lead}</p>
					<div class="actions">
						<a class="button" href={HERO.primary.href}>{HERO.primary.name}</a>
						<a class="link" href={HERO.secondary.href}>{HERO.secondary.name}</a>
					</div>
				</div>
			</div>
			<div class="room" data-room="brand" aria-hidden="true">
				<div
					class="word brand"
					data-word
					style:--len={BRAND.length}
					style:--len-tall={longest(BRAND, BRAND_BREAKS)}
				>
					{#each broken(BRAND, BRAND_BREAKS) as l (l.k)}{#if l.brk}<br />{/if}<span
							class="g"
							data-ch={l.ch}><span class="i"><span class="c">{l.ch}</span></span></span
						>{/each}
				</div>
			</div>
		</div>

		{#each THEMES as theme, i (theme.id)}
			{@const act = ACTS[theme.act]}
			{@const breaks = act.breaks ? theme.breaks : []}
			<article class="theme" class:cur={i === current} id={i === 0 ? 'fields' : undefined}>
				<header class="head" style:--i={i}>
					<h2>{theme.name}</h2>
					<p>{theme.line}</p>
				</header>
				<p class="sheet q" data-sheet="q" data-i={i}><Type s={theme.question} /></p>
				<div
					class="sheet room"
					data-sheet="w"
					data-i={i}
					data-act={theme.act}
					style:--valign={act.valign === 'center' ? 'center' : `flex-${act.valign}`}
					style:--lead={act.lead}
					aria-hidden="true"
				>
					<div
						class="word"
						data-word
						style:--len={theme.word.length}
						style:--len-tall={longest(theme.word, breaks)}
					>
						{#each broken(theme.word, breaks) as l (l.k)}{#if l.brk}<br />{/if}<span
								class="g"
								data-ch={l.ch}
								><span class="i"><span class="c">{l.ch}</span></span
								>{#each { length: act.echoes }, e (e)}<span class="e">{l.ch}</span>{/each}</span
							>{/each}
					</div>
					{#each { length: act.rules }, r (r)}<i class="rule" data-rule></i>{/each}
				</div>
			</article>
		{/each}

		<div class="sheet about" data-sheet="about" id="about">
			<h2><Type s={ABOUT.headline} /></h2>
			<div class="under" data-decor>
				<p class="lead">{ABOUT.lead}</p>
				<ol>
					{#each ABOUT.steps as step (step.name)}
						<li data-step>
							<h3>{step.name}</h3>
							<p>{step.text}</p>
						</li>
					{/each}
				</ol>
			</div>
		</div>
	</div>
</section>

<style>
	.breadth {
		position: relative;
	}

	/* ---- type ---- */
	h1,
	h2,
	h3,
	p,
	ol {
		margin: 0;
		padding: 0;
	}
	h1,
	.about h2,
	.q {
		font-weight: 430;
		letter-spacing: -0.03em;
		color: var(--ink);
	}
	h1 {
		font-size: var(--h1);
		line-height: 1.05;
	}
	.q {
		font-size: var(--q);
		line-height: 1.04;
		letter-spacing: -0.034em;
	}
	.about h2 {
		font-size: var(--about);
		line-height: 0.98;
		letter-spacing: -0.038em;
	}

	/* a large word: one element for each letter, and behind each letter its copies */
	.word {
		/* as a document: as large as the line allows. On the stage the engine fits it to its room */
		--fit: calc((100vw - 2 * var(--pad)) / (var(--len) * 0.56));
		font-size: var(--fs, min(22vw, var(--fit)));
		line-height: 1;
		letter-spacing: -0.035em;
		white-space: nowrap;
		color: var(--ink);
		font-variation-settings:
			'wght' 430,
			'wdth' 100;
	}
	.word .g {
		position: relative;
		display: inline-block;
		line-height: 1;
		text-align: center;
		/* lines of a broken word stand closer than the boxes of their letters are tall */
		margin-block: calc((var(--lead, 0.84) - 1) * 0.5em);
	}
	.word .i,
	.word .c {
		display: inline-block;
		line-height: 1;
	}
	.word .e {
		position: absolute;
		left: 50%;
		top: 0;
		translate: -50% 0;
		opacity: 0;
		white-space: nowrap;
		pointer-events: none;
	}
	.word br {
		display: none;
	}
	@media (max-width: 860px) and (orientation: portrait) {
		.word:not(:global(.flat)) br {
			display: inline;
		}
		.word {
			--fit: calc((100vw - 2 * var(--pad)) / (var(--len-tall) * 0.56));
			font-size: var(--fs, min(46vw, var(--fit)));
		}
	}
	/* heat alone has a colour: it runs through the letters, edge to edge */
	[data-act='warm'] .c {
		padding: 0.12em 0.14em 0.16em;
		margin: -0.12em -0.14em -0.16em;
		background-image: linear-gradient(
			90deg,
			var(--c0, var(--ink)),
			var(--c1, var(--ink)) 50%,
			var(--c2, var(--ink))
		);
		-webkit-background-clip: text;
		background-clip: text;
		-webkit-text-fill-color: transparent;
	}
	[data-act='warm'] .e {
		color: var(--warm);
	}
	.rule {
		display: none;
	}

	.under > p,
	.about .lead {
		font-size: var(--lead);
		line-height: 1.45;
		letter-spacing: -0.008em;
		color: var(--ink-2);
		max-width: 30em;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 30px;
		margin-top: clamp(18px, 3svh, 30px);
	}
	.button {
		font-size: 16px;
		line-height: 1;
		font-weight: 560;
		letter-spacing: -0.005em;
		color: var(--bg);
		background: var(--ink);
		text-decoration: none;
		padding: 17px 22px 18px;
		transition:
			background-color 0.18s ease,
			color 0.18s ease;
	}
	.button:hover {
		background: var(--mark);
		color: var(--ink);
	}
	.link {
		font-size: 16px;
		line-height: 44px;
		font-weight: 500;
		color: var(--ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: var(--rule-2);
		text-underline-offset: 5px;
		transition: text-decoration-color 0.18s ease;
	}
	.link:hover {
		text-decoration-color: var(--ink);
	}
	a:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 4px;
	}

	.head h2 {
		font-size: 15px;
		line-height: 1.2;
		font-weight: 600;
		letter-spacing: -0.005em;
	}
	.head p {
		margin-top: 7px;
		font-size: 13px;
		line-height: 1.42;
		max-width: 23em;
	}
	.about ol {
		list-style: none;
	}
	.about h3 {
		font-size: 17px;
		line-height: 1.25;
		font-weight: 600;
		letter-spacing: -0.012em;
	}
	.about li {
		color: var(--ink);
		transition: color 0.3s ease;
	}
	.about li p {
		margin-top: 7px;
		font-size: 14.5px;
		line-height: 1.48;
		color: var(--ink-2);
		max-width: 25em;
		transition: color 0.3s ease;
	}
	/* a step that has not been reached yet */
	.about li:global([data-on='0']),
	.about li:global([data-on='0']) p {
		color: var(--dim);
	}

	/* ---- as a document: no script, reduced motion, or a screen the stage does not fit ---- */
	.stage {
		padding: 0 var(--pad);
	}
	.cap-origin {
		display: none;
	}
	.hero {
		min-height: 100svh;
		padding-top: calc(var(--bar) + 7svh);
		padding-bottom: 6svh;
	}
	.hero .under {
		margin-top: clamp(22px, 4svh, 40px);
	}
	.hero .room {
		margin-top: clamp(28px, 6svh, 64px);
	}
	.theme {
		padding: 44px 0 56px;
		border-top: 1px solid var(--rule);
	}
	.theme .head {
		color: var(--ink);
	}
	.theme .head p {
		color: var(--ink-2);
	}
	.breadth:not(.live) .head h2 {
		font-size: 17px;
	}
	.breadth:not(.live) .head p {
		font-size: 15px;
		max-width: 30em;
	}
	.breadth:not(.live) .q {
		margin-top: 30px;
		max-width: 17em;
		font-size: min(var(--q), calc(var(--h1) * 1.2));
		line-height: 1.08;
	}
	.breadth:not(.live) .theme .room {
		margin-top: 26px;
	}
	.breadth:not(.live) [data-act='warm'] .c {
		--c0: var(--warm);
		--c1: var(--warm);
		--c2: var(--warm);
	}
	.about {
		padding: 64px 0 88px;
		border-top: 1px solid var(--rule);
	}
	.breadth:not(.live) .about h2 {
		font-size: min(var(--about), calc(var(--h1) * 1.5));
	}
	.breadth:not(.live) .about .under {
		margin-top: clamp(24px, 4svh, 40px);
	}
	.breadth:not(.live) .about ol {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 22px 40px;
		margin-top: clamp(26px, 5svh, 48px);
		max-width: 1080px;
	}

	/* The name under the opening is brought there by its letters. Until the page knows whether it
	   is a stage, it is not shown; as a document it is simply there, and so are the marks. */
	.brand .g {
		opacity: 0;
	}
	.doc .brand .g,
	.doc :global(.g.t::before) {
		opacity: 1;
	}
	.doc :global(.g.t::before) {
		transform: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.brand .g {
			opacity: 1;
		}
	}

	/* ---- as a stage ---- */
	.live {
		/* the engine adds to this on a screen too short for the last scene */
		height: calc((var(--screens) + 1) * 100svh);
	}
	.live .stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		grid-template-columns: repeat(var(--n), minmax(0, 1fr));
	}
	.live .stage::before {
		content: '';
		grid-row: 2;
		grid-column: 1 / -1;
		align-self: start;
		border-top: 1px solid var(--rule);
	}
	.live .cap-origin {
		display: block;
		position: absolute;
		visibility: hidden;
		pointer-events: none;
		left: var(--pad);
		top: calc(var(--bar) + var(--cap-top));
		width: 1em;
		height: 1em;
		font-size: var(--cap);
	}
	.live .sheet {
		position: absolute;
		left: var(--pad);
		right: var(--pad);
		margin: 0;
		padding: 0;
		border: 0;
		min-height: 0;
		visibility: hidden;
	}
	/* the opening: the sentence and what goes with it above, and all the room that is left to the name */
	.live .hero {
		top: calc(var(--bar) + var(--hero-top));
		bottom: calc(var(--ledger) + var(--floor));
		visibility: visible;
		display: flex;
		flex-direction: column;
	}
	.live .hero .top {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 25em);
		gap: 0 clamp(28px, 4vw, 72px);
		align-items: start;
	}
	.live .hero .under {
		margin-top: 0.5em;
	}
	.live .hero .room {
		flex: 1 1 0;
		min-height: 0;
		margin-top: clamp(10px, 2svh, 22px);
		display: flex;
		align-items: flex-end;
	}
	/* a question fills the stage, set around its middle */
	.live .q {
		top: calc(var(--bar) + var(--q-top));
		bottom: calc(var(--ledger) + var(--q-top) * 1.6);
		display: flex;
		align-items: center;
	}
	/* the room of a word: everything between the question it came from and the row of fields */
	.live .room[data-sheet] {
		top: calc(var(--bar) + var(--area-top));
		bottom: calc(var(--ledger) + var(--floor));
		display: flex;
		align-items: var(--valign, flex-end);
	}
	.live .rule {
		display: block;
		position: absolute;
		left: 0;
		top: 0;
		width: 1px;
		height: var(--rule-w);
		margin-top: calc(var(--rule-w) * -0.5);
		background: var(--ink);
		transform-origin: 0 50%;
		opacity: 0;
	}
	/* the way the work goes: the sentence takes the stage, the steps stand on the columns of the fields */
	.live .about {
		top: calc(var(--bar) + var(--about-top));
		bottom: calc(var(--ledger) + var(--floor));
		display: flex;
		flex-direction: column;
	}
	.live .about h2 {
		/* as large as the screen gives, or as large as lets the scene stand whole in its room */
		font-size: var(--about-fit, var(--about));
	}
	.live .about .under {
		margin-top: auto;
		padding-top: clamp(16px, 3svh, 30px);
		display: grid;
		grid-template-columns: repeat(var(--n), minmax(0, 1fr));
	}
	.live .about ol {
		display: contents;
	}
	.live .about li {
		padding-right: 22px;
	}
	.live .about .lead {
		grid-row: 1;
		grid-column: 4 / -1;
		color: var(--ink);
		max-width: 21em;
	}
	.live .theme {
		display: contents;
	}
	.live .head {
		grid-row: 2;
		grid-column: calc(var(--i) + 1);
		box-sizing: border-box;
		padding: 18px 22px 0 0;
		height: var(--ledger);
		color: var(--dim);
		transition: color 0.3s ease;
	}
	.live .head p {
		color: inherit;
	}
	.live .cur .head,
	.live .all .head {
		color: var(--ink);
	}
	.live .cur .head p,
	.live .all .head p {
		color: var(--ink-2);
	}

	@media (max-width: 860px) {
		.breadth:not(.live) .about ol {
			grid-template-columns: 1fr;
			gap: 16px;
		}
		.live .about .under {
			display: block;
		}
		.live .about ol {
			display: grid;
			gap: 14px;
			margin-top: clamp(16px, 2.6svh, 26px);
		}
		.live .about li {
			padding-right: 0;
		}
		.live .about .lead {
			color: var(--ink-2);
			max-width: 30em;
		}
		.live .stage {
			grid-template-columns: repeat(var(--n), auto);
			justify-content: space-between;
		}
		.live .head {
			padding: 14px 0 0;
		}
		.head h2 {
			font-size: 13px;
		}
		.live .head p {
			position: absolute;
			left: var(--pad);
			right: var(--pad);
			top: calc(100% - var(--ledger) + 40px);
			margin: 0;
			max-width: none;
			opacity: 0;
			transition: opacity 0.3s ease;
		}
		.live .cur .head p {
			opacity: 1;
		}
		.live .all .head p {
			opacity: 0;
			transition: none;
		}
	}
	/* a tall, narrow screen: the opening is a column, and the name beneath it is set on two lines */
	@media (max-width: 860px) and (orientation: portrait) {
		.live .hero .top {
			display: block;
		}
		.live .hero .under {
			margin-top: clamp(14px, 2.4svh, 24px);
		}
		.live .hero .actions {
			margin-top: clamp(12px, 2.2svh, 22px);
		}
		.live .hero .room {
			margin-top: clamp(16px, 3.8svh, 40px);
		}
	}
	/* a narrow screen that is not tall: the steps of the last scene are set tighter, so that its
	   sentence keeps a size worth the room */
	@media (max-width: 860px) and (max-height: 720px) {
		.live .about .under {
			padding-top: 12px;
		}
		.live .about .lead {
			font-size: 15px;
		}
		.live .about ol {
			gap: 10px;
			margin-top: 12px;
		}
		.live .about h3 {
			font-size: 15px;
		}
		.live .about li p {
			margin-top: 4px;
			font-size: 13.5px;
			line-height: 1.42;
		}
	}
	/* a short screen: what follows the opening sentence is set tighter */
	@media (max-height: 620px) {
		.live .hero .under > p {
			font-size: 15px;
			line-height: 1.4;
		}
		.live .hero .actions {
			margin-top: 12px;
		}
		.live .hero .button {
			padding: 13px 18px 14px;
		}
		.live .hero .link {
			line-height: 40px;
		}
	}
</style>
