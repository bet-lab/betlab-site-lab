<script lang="ts">
	// The pinned stage: the opening sentence, one question and one word for each field, and the
	// way the work goes. Without the engine (no script, or reduced motion) the same markup is an
	// ordinary document that reads from top to bottom.
	import { ABOUT, BRAND, HERO, THEMES } from './content.js';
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

	// Coming from another page of the site, the router scrolls the page itself once it has brought
	// it in (to the offset the entry had, or to the link's target). What puts the reader in place
	// is done once more after that.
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
	// guessed from the size of the screen: laid out as a stage, the opening, every question and
	// every word must end above the row of fields. Where they do not, the page stays a document.
	const holds = (el: HTMLElement, floor: HTMLElement) => {
		const was = el.classList.contains('live');
		el.classList.add('live');
		const limit = floor.getBoundingClientRect().top - 12;
		const sheets = el.querySelectorAll<HTMLElement>(
			'[data-sheet="hero"], [data-sheet="q"], [data-sheet="w"]'
		);
		const ok = [...sheets].every((s) => s.getBoundingClientRect().bottom <= limit);
		if (!was) el.classList.remove('live');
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
		const set = async () => {
			if (gone) return;
			const was = on;
			on = !calm.matches && holds(el, floor);
			live = on;
			await tick();
			if (gone) return;
			if (settled) {
				if (busy || was !== on) put();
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
			oncurrent: (i) => (current = i)
		});
		return () => made.destroy();
	});
</script>

<section
	class="breadth"
	class:live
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
		<i class="act-area" aria-hidden="true"></i>

		<div class="sheet hero" data-sheet="hero">
			<h1><Type s={HERO.headline} /></h1>
			<div class="under" data-decor>
				<p>{HERO.lead}</p>
				<div class="actions">
					<a class="button" href={HERO.primary.href}>{HERO.primary.name}</a>
					<a class="link" href={HERO.secondary.href}>{HERO.secondary.name}</a>
				</div>
			</div>
		</div>

		{#each THEMES as theme, i (theme.id)}
			<article class="theme" class:cur={i === current} id={i === 0 ? 'fields' : undefined}>
				<header class="head" style:--i={i}>
					<h2>{theme.name}</h2>
					<p>{theme.line}</p>
				</header>
				<p class="sheet q" data-sheet="q" data-i={i}><Type s={theme.question} /></p>
				<div
					class="sheet word"
					data-sheet="w"
					data-i={i}
					style:--len={theme.word.length}
					aria-hidden="true"
				>
					{#each [...theme.word] as ch, k (k)}<span class="g" data-ch={ch}
							><span class="i"
								><span class="c">{ch}</span
								>{#each { length: ACTS[theme.act].echoes }, e (e)}<span class="e">{ch}</span
									>{/each}</span
							></span
						>{/each}
				</div>
			</article>
		{/each}

		<div class="sheet about" data-sheet="about" id="about">
			<h2><Type s={ABOUT.headline} /></h2>
			<div class="under" data-decor>
				<p class="lead">{ABOUT.lead}</p>
				<ol>
					{#each ABOUT.steps as step (step.name)}
						<li>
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
		letter-spacing: -0.028em;
		color: var(--ink);
	}
	h1 {
		font-size: var(--h1);
		line-height: 1.04;
	}
	.q,
	.about h2 {
		font-size: var(--q);
		line-height: 1.1;
	}
	.word {
		/* as large as the stage allows, and never wider than the line: short words are larger */
		--fit: calc((100vw - 2 * var(--pad)) / (var(--len) * 0.54));
		font-size: min(var(--word), var(--fit));
		line-height: 1;
		letter-spacing: -0.035em;
		white-space: nowrap;
		color: var(--ink);
		font-variation-settings:
			'wght' 430,
			'wdth' 100;
	}
	.word .g,
	.word .i {
		position: relative;
		display: inline-block;
		line-height: 1;
	}
	.word .e {
		position: absolute;
		left: 0;
		top: 0;
		opacity: 0;
	}

	.under > p,
	.about .lead {
		font-size: var(--lead);
		line-height: 1.45;
		letter-spacing: -0.008em;
		color: var(--ink-2);
		max-width: 34em;
	}
	.hero .under {
		margin-top: clamp(26px, 4.4svh, 44px);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 30px;
		margin-top: clamp(22px, 3.6svh, 34px);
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
	.about .under {
		margin-top: clamp(20px, 3.4svh, 34px);
	}
	.about ol {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 22px 40px;
		margin-top: clamp(26px, 5svh, 52px);
		max-width: 1080px;
	}
	.about h3 {
		font-size: 18px;
		line-height: 1.25;
		font-weight: 600;
		letter-spacing: -0.012em;
		color: var(--ink);
	}
	.about li p {
		margin-top: 8px;
		font-size: 15px;
		line-height: 1.5;
		color: var(--ink-2);
		max-width: 26em;
	}

	/* ---- as a document: no script, or reduced motion ---- */
	.stage {
		padding: 0 var(--pad);
	}
	.cap-origin,
	.act-area {
		display: none;
	}
	.hero {
		min-height: 100svh;
		padding-top: calc(var(--bar) + 9svh);
		padding-bottom: 8svh;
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
	.theme .q {
		margin-top: 30px;
		max-width: 17em;
	}
	.theme .word {
		margin-top: 26px;
		font-size: min(calc(var(--word) * 0.72), var(--fit));
	}
	.about {
		padding: 64px 0 88px;
		border-top: 1px solid var(--rule);
	}

	/* as a document the marks are simply there */
	.breadth:not(.live) :global(.g.t::before) {
		opacity: 1;
		transform: none;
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
	.live .cap-origin,
	.live .act-area {
		display: block;
		position: absolute;
		visibility: hidden;
		pointer-events: none;
	}
	.live .cap-origin {
		left: var(--pad);
		top: calc(var(--bar) + var(--cap-top));
		width: 1em;
		height: 1em;
		font-size: var(--cap);
	}
	.live .act-area {
		left: var(--pad);
		right: var(--pad);
		top: calc(var(--bar) + var(--area-top));
		bottom: calc(var(--ledger) + 30px);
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
	.live .hero {
		top: calc(var(--bar) + var(--hero-top));
		visibility: visible;
	}
	.live .q {
		top: calc(var(--bar) + var(--q-top));
		max-width: var(--q-measure);
	}
	.live .word {
		top: calc(var(--bar) + var(--word-top));
	}
	.live .about {
		top: calc(var(--bar) + var(--hero-top));
		bottom: calc(var(--ledger) + clamp(26px, 5svh, 48px));
		display: flex;
		flex-direction: column;
	}
	.live .about .under {
		flex: 1;
		display: flex;
		flex-direction: column;
	}
	.live .about ol {
		margin-top: auto;
		padding-top: clamp(22px, 4svh, 44px);
	}
	.live .theme {
		display: contents;
	}
	.live .head {
		grid-row: 2;
		grid-column: calc(var(--i) + 1);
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
		.about ol {
			grid-template-columns: 1fr;
			gap: 16px;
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
	/* a short phone: less air under the opening sentence */
	@media (max-width: 860px) and (max-height: 620px) {
		.live .hero .under {
			margin-top: 18px;
		}
		.live .hero .actions {
			margin-top: 16px;
		}
	}
	/* a phone on its side: the opening is set tighter, so that it clears the row of fields */
	@media (max-width: 860px) and (max-height: 620px) and (orientation: landscape) {
		.live .hero .under {
			margin-top: 14px;
		}
		.live .hero .actions {
			margin-top: 12px;
		}
		.live .hero .button {
			padding: 13px 18px 14px;
		}
	}
	/* a short, wide screen: what follows the opening sentence sits beside itself, not in a stack */
	@media (min-width: 861px) and (max-height: 540px) {
		.live .hero .under {
			display: flex;
			flex-wrap: wrap;
			align-items: flex-end;
			gap: 14px 48px;
			margin-top: clamp(16px, 4.4svh, 26px);
		}
		.live .hero .actions {
			margin-top: 0;
		}
	}
</style>
