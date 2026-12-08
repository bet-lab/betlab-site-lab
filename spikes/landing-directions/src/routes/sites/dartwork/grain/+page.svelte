<script lang="ts">
	import { tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import '@fontsource-variable/archivo/wght.css';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import Header from '#lib/dartwork/grain/Header.svelte';
	import Stage from '#lib/dartwork/grain/Stage.svelte';
	import { CONTACT, EMAIL, FIELDS, NAV, PATH, WORKS } from '#lib/dartwork/grain/content.js';
	import { fadeUnderHeader } from '#lib/dartwork/grain/fade.js';
	import { PINNED } from '#lib/dartwork/grain/screens.js';
	import { beat } from '#lib/dartwork/grain/timeline.js';

	let root = $state<HTMLElement>();
	let pathEl = $state<HTMLElement>();
	let worksEl = $state<HTMLElement>();
	let contactEl = $state<HTMLElement>();
	let footEl = $state<HTMLElement>();
	let footH = $state(0);
	/** `?freeze=<seconds>` in the address stands every drawing and its footage at that time. */
	let freeze = $state<number | null>(null);
	let ready = false;

	$effect(() => {
		const asked = new URLSearchParams(location.search).get('freeze');
		if (asked !== null && asked !== '' && Number.isFinite(Number(asked))) freeze = Number(asked);
	});

	$effect(() => {
		if (root) return fadeUnderHeader(root);
	});

	const barHeight = () => (root ? parseFloat(getComputedStyle(root).getPropertyValue('--bar')) : 0) || 72;

	// The browser puts the page where it was asked to (a place named in the address, or where a
	// reload found it) before this script runs and before the text has its typeface. Once the
	// layout is the one that stays, the page is put there again.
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
				if (Math.abs(scrollY - how.y) > 1) scrollTo({ top: how.y, behavior: 'instant' });
				return;
			}
			const place = document.getElementById(how.id);
			if (!place) return;
			const put = () => place.scrollIntoView({ behavior: 'instant', block: 'start' });
			put();
			// A move the browser had begun toward the old place can still nudge the page: once
			// more, a frame on.
			requestAnimationFrame(put);
		});
	}

	// What the visitor is reading, so that it is still in front of them when the window changes.
	// The pinned stage counts its scroll in screens, and the two layouts are not the same length.
	type Place =
		| { kind: 'top' }
		// On the pinned stage: screens of scroll into the score, and the field that is on there.
		| { kind: 'score'; y: number; i: number }
		// In the document: a field, or one of the parts after them, and how far through it.
		| { kind: 'field'; i: number; at: number }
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
	const fieldEls = () => [...(root?.querySelectorAll<HTMLElement>('[data-field]') ?? [])];
	let pin: MediaQueryList | undefined;

	function place(): Place {
		const line = LINE * innerHeight;
		for (const el of [contactEl, worksEl, pathEl]) {
			if (el && el.getBoundingClientRect().top < line) return { kind: 'part', el, at: through(el) };
		}
		const fields = fieldEls();
		if (pin?.matches) {
			const y = scrollY / innerHeight;
			const b = beat(y, FIELDS.length);
			if (b.kind === 'open' || (b.kind === 'in' && b.t < 0.5)) return { kind: 'top' };
			const i = b.kind === 'rest' ? b.i : b.kind === 'across' ? (b.t < 0.5 ? b.i : b.i + 1) : b.kind === 'in' ? 0 : FIELDS.length - 1;
			return { kind: 'score', y, i };
		}
		let i = -1;
		fields.forEach((li, k) => {
			if (li.getBoundingClientRect().top < line) i = k;
		});
		return i < 0 ? { kind: 'top' } : { kind: 'field', i, at: through(fields[i]) };
	}
	function restore(at: Place) {
		const pinned = !!pin?.matches;
		let top = 0;
		if (at.kind === 'part') top = putAt(at.el, at.at);
		else if (at.kind === 'score' && pinned) top = at.y * innerHeight;
		else if (at.kind !== 'top') {
			const li = fieldEls()[at.i];
			if (!li) return;
			// From one layout to the other: the same field, at rest on the stage or at its top in
			// the document.
			if (pinned || at.kind === 'score') {
				const mark = document.getElementById(`field-${FIELDS[at.i].id}`);
				top = (mark ?? li).getBoundingClientRect().top + scrollY;
			} else top = putAt(li, at.at);
		}
		scrollTo({ top: Math.max(0, top), behavior: 'instant' });
	}

	$effect(() => {
		if (!root || !footEl) return;
		const here = root;
		const foot = footEl;
		pin = matchMedia(PINNED);
		const ask = pin;

		// The footer's height (the last screen is sized by it) and the width a scrollbar takes
		// (the page is set on the stage's frame, which is measured without it). The height is
		// compared with a copy kept here: reading the state would start this effect over every
		// time the footer wraps, and what was being read would be forgotten with it.
		let tall = -1;
		const measure = () => {
			if (foot.offsetHeight !== tall) footH = tall = foot.offsetHeight;
			here.style.setProperty('--sb', `${Math.max(0, innerWidth - document.documentElement.clientWidth)}px`);
		};
		measure();
		const sizes = new ResizeObserver(measure);
		sizes.observe(foot);
		sizes.observe(here);

		let reading: Place = place();
		let seen = { w: innerWidth, h: innerHeight, pinned: ask.matches };
		let quiet = 0;
		let frame = 0;
		// By the time a resize is heard the browser has already moved the page, so what is being
		// read is kept from the last scroll and not asked then.
		const remember = () => {
			if (performance.now() < quiet || innerWidth !== seen.w || innerHeight !== seen.h) return;
			reading = place();
		};
		const settle = () => {
			frame = 0;
			const next = { w: innerWidth, h: innerHeight, pinned: ask.matches };
			// A window that only got taller or shorter moves nothing in the document (and a phone's
			// toolbar does that all the time); on the pinned stage every screen of scroll changed.
			const moved = next.w !== seen.w || next.pinned !== seen.pinned || (next.pinned && next.h !== seen.h);
			seen = next;
			if (moved) restore(reading);
		};
		const onResize = () => {
			quiet = performance.now() + 300;
			measure();
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(settle);
		};
		addEventListener('resize', onResize);
		ask.addEventListener('change', onResize);
		addEventListener('scroll', remember, { passive: true });
		document.fonts?.ready.then(measure);

		ready = true;
		arrive();
		return () => {
			sizes.disconnect();
			cancelAnimationFrame(frame);
			removeEventListener('resize', onResize);
			ask.removeEventListener('change', onResize);
			removeEventListener('scroll', remember);
		};
	});
</script>

<svelte:head>
	<title>dartwork — Engineering problems, whatever field they come from</title>
	<meta
		name="description"
		content="Dartwork does contract research in engineering and science, from an open question to a running system: molecular chemistry, heat transfer, probabilistic forecasting, machine learning and model predictive control."
	/>
	<meta name="theme-color" content="#080b10" />
</svelte:head>

<div class="dw" id="top" bind:this={root} style:--foot="{footH}px">
	<a class="skip" href="#content">Skip to content</a>

	<Header />

	<main id="content">
		<Stage {freeze} />

		<div class="after">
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
				<div class="col">
					<h2 data-fade>{CONTACT.lead}<br />{CONTACT.rest}</h2>
					<p class="mail" data-fade><a href="mailto:{EMAIL}">{EMAIL}</a></p>
					<p class="note" data-fade>{CONTACT.note}</p>
				</div>
			</section>
		</div>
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
		background: #080b10;
	}
	:global(body) {
		margin: 0;
	}

	.dw {
		--ground: #080b10;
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

	/* The first stop for a keyboard: past the header, to the page. Off the screen until then. */
	.skip {
		position: fixed;
		z-index: 40;
		top: 14px;
		left: var(--pad);
		padding: 12px 18px 13px;
		border-radius: 999px;
		background: var(--text);
		color: var(--ground);
		font-size: 0.9375rem;
		line-height: 1.2;
		font-weight: 550;
		text-decoration: none;
		transform: translateY(-80px);
	}
	.skip:focus-visible {
		transform: none;
		border-radius: 999px;
	}

	/* Pictures scroll under the header in the document, so the ground closes over them first. */
	.dw::before {
		content: '';
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 10;
		height: calc(var(--bar) + 40px);
		background: linear-gradient(var(--ground) 40%, transparent);
		pointer-events: none;
	}

	main {
		position: relative;
	}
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

	/* What comes after the fields: plain type on the ground the last field went down to. On the
	   pinned stage it rises over the stage like a sheet. */
	.after {
		position: relative;
		z-index: 1;
		background: var(--ground);
	}
	.path {
		padding: 22vh var(--pad) 0;
	}
	.path h2,
	.contact h2 {
		max-width: 22em;
		font-size: clamp(1.9rem, 4.1vw, 3.75rem);
		line-height: 1.05;
		letter-spacing: -0.026em;
		font-weight: 600;
		text-wrap: balance;
	}
	.method {
		margin-top: 22px;
		max-width: 30em;
		font-size: clamp(1.0625rem, 1.5vw, 1.3125rem);
		line-height: 1.45;
		color: var(--text-2);
	}
	/* The three steps run the width of the page, each under its own rule. */
	.steps {
		margin-top: 11vh;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(24px, 3.4vw, 56px);
	}
	.steps li {
		border-top: 1px solid var(--line-2);
		padding-top: 18px;
	}
	.steps h3 {
		font-size: 1.125rem;
		line-height: 1.35;
		font-weight: 600;
	}
	.steps p {
		margin-top: 8px;
		max-width: 26em;
		font-size: 1rem;
		line-height: 1.5;
		color: var(--text-2);
	}

	/* The evidence is small: one line of what it is, and the two tools beside it. */
	.works {
		padding: 17vh var(--pad) 0;
	}
	.works .col {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		column-gap: clamp(24px, 3.4vw, 56px);
		align-items: start;
	}
	.works h2 {
		max-width: 17em;
		font-size: 1.125rem;
		line-height: 1.35;
		letter-spacing: -0.008em;
		font-weight: 600;
		text-wrap: balance;
	}
	.tools {
		grid-column: 2 / -1;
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
		font-weight: 550;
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
		width: 100%;
	}
	.mail {
		margin-top: 40px;
		font-size: clamp(1.35rem, 2.3vw, 2.125rem);
		line-height: 1.2;
		letter-spacing: -0.018em;
		font-weight: 550;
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

	/* The header's links fold into a menu here (Header.svelte asks the same question). */
	@media (max-width: 859.98px) {
		.dw {
			--bar: 60px;
		}
		.dw::before {
			height: calc(var(--bar) + 22px);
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
		.works .col {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 24px;
		}
		.tools {
			grid-column: auto;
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
		footer nav {
			order: 3;
			width: 100%;
			margin: 0;
		}
	}

	/* A wide screen: the page is set on the stage's own frame (sixteen to nine, fitted into the
	   window), so the header, the fields' names and the text after them share one left edge. */
	@media (min-width: 1120px) {
		.dw {
			--w: calc(100vw - var(--sb, 0px));
			--pad: calc(max(0px, (var(--w) - 100vh * 16 / 9) / 2) + min(var(--w) * 0.0625, 100vh / 9));
		}
	}

	/* The pinned stage fills the screen and holds still: nothing scrolls under the header there
	   but text, which fades before it arrives. */
	@media (min-width: 1120px) and (min-height: 630px) and (min-aspect-ratio: 6/5) and (prefers-reduced-motion: no-preference) and (scripting: enabled) {
		.dw::before {
			display: none;
		}
	}
</style>
