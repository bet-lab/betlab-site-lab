<script lang="ts">
	// R4 — the real thing becomes its model. Plant and rooms photographed on studio paper turn, as
	// a scan line passes, into line drawings of themselves standing in exactly the same place, and
	// the drawing of the plant goes on to carry its own operation: a forecast, a schedule, the heat
	// in store. Half photograph, half line is how every picture on the page is set.
	// See notes/r4-twin.md.
	import '@fontsource-variable/instrument-sans/wght.css';
	import '@fontsource-variable/spline-sans-mono/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { addressOf } from '#lib/site/context.js';
	import { menu } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { contact, lab, news } from '#lib/site/facts.js';
	import { recent, topics } from '#lib/site/topics.js';
	import Models from '#lib/r4-twin/Models.svelte';
	import SiteHeader from '#lib/r4-twin/SiteHeader.svelte';
	import Twin from '#lib/r4-twin/Twin.svelte';
	import { areas, doors, lately, opening, page as meta } from '#lib/r4-twin/copy.js';
	import { AREA, PLANT, PLANT_AT } from '#lib/r4-twin/plates.js';

	/** the page holds still: every picture stands half and half, and the plant's operation is laid
	 *  out below the opening instead of arriving with the scroll */
	let reduced = $state(false);
	/** which of the three states the opening plate is in */
	let step = $state(0);

	const papers = recent.slice(0, 3);
	const notes = news.slice(0, 3);
	/** the circulation pump and the valve beside it, on the plant's plate */
	const DETAIL = [1962, 1392, 640, 352] as const;

	const clamp = (v: number) => Math.min(1, Math.max(0, v));
	const ease = (t: number) => t * t * (3 - 2 * t);
	const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

	const drive: Attachment<HTMLElement> = (root) => {
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		const stage = root.querySelector<HTMLElement>('.stage')!;
		const followers = [...root.querySelectorAll<HTMLElement>('[data-follow]')];
		const KEYS = ['s', 'f1', 'f2', 'f3'] as const;
		const cur = { s: PLANT_AT.start as number, f1: 0, f2: 0, f3: 0 };
		/** where the line stands on each of the other pictures */
		let at = new WeakMap<HTMLElement, number>();
		/** the line's first move, on its own: from where the page was drawn to the middle of the fan */
		let rest = PLANT_AT.start as number;
		let introAt = 0;
		let raf = 0;

		const frame = (now: number) => {
			raf = 0;
			const vh = innerHeight;
			let busy = false;

			// text never runs under the head line: each block fades out over the last stretch before it
			const head = parseFloat(getComputedStyle(root).getPropertyValue('--tw-head')) || 72;
			for (const el of root.querySelectorAll<HTMLElement>('[data-under]')) {
				const r = el.getBoundingClientRect();
				if (r.top < head + 4 && r.bottom > 0) el.style.setProperty('--cut', `${head - r.top}px`);
				else el.style.removeProperty('--cut');
			}
			if (reduced) return;

			if (introAt) {
				const t = clamp((now - introAt) / 1500);
				rest = PLANT_AT.start + (PLANT_AT.rest - PLANT_AT.start) * (1 - (1 - t) ** 3);
				if (t < 1) busy = true;
			}
			const r = stage.getBoundingClientRect();
			const p = clamp(-r.top / Math.max(1, r.height - vh));
			const want = {
				s: rest + (1.03 - rest) * ease(span(p, 0.015, 0.25)),
				f1: ease(span(p, 0.29, 0.49)),
				f2: ease(span(p, 0.45, 0.65)),
				f3: ease(span(p, 0.61, 0.85))
			};
			for (const k of KEYS) {
				const d = want[k] - cur[k];
				if (Math.abs(d) > 0.0005) {
					cur[k] += d * 0.22;
					busy = true;
				} else cur[k] = want[k];
				stage.style.setProperty(`--${k}`, cur[k].toFixed(4));
			}
			const next = p < 0.1 ? 0 : p < 0.3 ? 1 : 2;
			if (next !== step) step = next;

			// every other picture: the line crosses it while it crosses the window
			for (const el of followers) {
				const b = el.getBoundingClientRect();
				if (b.bottom < -120 || b.top > vh + 120) continue;
				const target = ease(span((b.top + b.height / 2) / vh, 0.86, 0.42));
				const was = at.get(el) ?? target;
				const d = target - was;
				const v = Math.abs(d) > 0.0005 ? was + d * 0.22 : target;
				if (v !== target) busy = true;
				at.set(el, v);
				el.style.setProperty('--s', v.toFixed(4));
			}
			if (busy) raf = requestAnimationFrame(frame);
		};
		const kick = () => {
			if (!raf) raf = requestAnimationFrame(frame);
		};

		const onMotion = () => {
			reduced = mq.matches;
			if (reduced) {
				for (const k of KEYS) stage.style.removeProperty(`--${k}`);
				for (const el of followers) el.style.removeProperty('--s');
				at = new WeakMap();
				step = 0;
			} else {
				rest = PLANT_AT.rest;
				introAt = 0;
			}
			kick();
		};
		onMotion();
		mq.addEventListener('change', onMotion);
		addEventListener('scroll', kick, { passive: true });
		addEventListener('resize', kick);

		// the line starts once both plates of the opening are there to be compared
		let alive = true;
		const begin = () => {
			if (!alive || introAt || reduced) return;
			if (scrollY > 8) rest = PLANT_AT.rest;
			else {
				rest = PLANT_AT.start;
				introAt = performance.now() + 350;
			}
			kick();
		};
		if (!reduced) rest = PLANT_AT.start;
		const plates = [...stage.querySelectorAll('img')];
		Promise.all(plates.map((img) => img.decode().catch(() => {}))).then(begin);
		const late = setTimeout(begin, 2600);

		return () => {
			alive = false;
			clearTimeout(late);
			mq.removeEventListener('change', onMotion);
			removeEventListener('scroll', kick);
			removeEventListener('resize', kick);
			if (raf) cancelAnimationFrame(raf);
		};
	};
</script>

<svelte:head>
	<title>{meta.title}</title>
	<meta name="description" content={meta.description} />
	<link rel="icon" href="data:," />
</svelte:head>

<div class="tw" id="top" class:still={reduced} {@attach drive}>
	<a class="skip" href="#areas">Skip to the research areas</a>
	<SiteHeader />

	<main lang="en">
		<section class="stage" aria-labelledby="tw-h1">
			<div class="pin">
				<div class="plate" data-under>
					<Twin plate={PLANT} s={reduced ? PLANT_AT.rest : PLANT_AT.start} eager sizes="(max-width: 899px) 149vw, 104vw">
						<Models of="plant" />
					</Twin>
				</div>
				<div class="say">
					<h1 id="tw-h1" data-under>{opening.headline}</h1>
					<div class="col" data-under>
						<p class="who">{lab.statement[1]}</p>
						<ol class="steps">
							{#each opening.steps as one, i (one.id)}
								<li class:on={step === i} aria-current={step === i && !reduced ? 'step' : undefined}>
									<b>{one.name}</b>
									<span><span>{one.say}</span></span>
								</li>
							{/each}
						</ol>
					</div>
				</div>
			</div>
		</section>

		{#if reduced}
			<section class="held" aria-label={opening.steps[2].name}>
				<div class="plate" data-under>
					<Twin plate={PLANT} s={1.03} sizes="(max-width: 899px) 149vw, 104vw">
						<Models of="plant" />
					</Twin>
				</div>
			</section>
		{/if}

		<section class="areas" id="areas" aria-labelledby="tw-areas">
			<header class="lede" data-under>
				<h2 id="tw-areas">{areas.heading}</h2>
				<p>{areas.say}</p>
				<a class="more" href={addressOf('en', 'research/')}>{areas.all}</a>
			</header>

			{#each topics as topic, i (topic.id)}
				<article class="area" class:flip={i % 2 === 1}>
					<div class="fig" data-under data-follow>
						<Twin plate={AREA[topic.id]} sizes="(max-width: 899px) 100vw, 62vw">
							<Models of={topic.id} />
						</Twin>
					</div>
					<div class="txt" data-under>
						<h3><a href={addressOf('en', `research/${topic.slug}/`)}>{topic.name}</a></h3>
						<p class="about">{topic.about.en}</p>
						<p class="lead">{topic.lead.en}</p>
						<p class="key">{areas.model[topic.id]}</p>
					</div>
				</article>
			{/each}
		</section>

		<section class="lately" aria-labelledby="tw-lately">
			<div class="close" data-under data-follow>
				<Twin plate={PLANT} view={DETAIL} sizes="(max-width: 899px) 480vw, 190vw" />
			</div>
			<div class="lists">
				<h2 id="tw-lately" data-under>{lately.heading}</h2>
				<div class="list" data-under>
					<h3>{lately.papers}</h3>
					<ul>
						{#each papers as work (work.title)}
							<li>
								{#if work.doi}
									<a class="title" href="https://doi.org/{work.doi}" rel="external">{work.title}</a>
								{:else}
									<span class="title">{work.title}</span>
								{/if}
								<span class="meta">{work.venue.split('.')[0]}, {work.year}</span>
							</li>
						{/each}
					</ul>
					<a class="more" href={addressOf('en', 'publications/')}>{lately.allPapers}</a>
				</div>
				<div class="list" data-under>
					<h3>{lately.news}</h3>
					<ul>
						{#each notes as item (item.date + item.title)}
							<li>
								<span class="title">{item.title}</span>
								<span class="meta">{day(item.date, 'en', item.until)}</span>
							</li>
						{/each}
					</ul>
					<a class="more" href={addressOf('en', 'news/')}>{lately.allNews}</a>
				</div>
			</div>
		</section>

		<section class="doors" id="end" aria-labelledby="tw-doors">
			<h2 id="tw-doors" data-under>{doors.heading}</h2>
			<ul>
				{#each topics as topic (topic.id)}
					<li data-under>
						<a href={addressOf('en', `research/${topic.slug}/`)}>
							<span class="thumb"><Twin plate={AREA[topic.id]} s={0.5} sizes="(max-width: 899px) 40vw, 260px" /></span>
							<strong>{topic.name}</strong>
							<span class="about">{topic.about.en}</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	</main>

	<footer>
		<div class="id">
			<a class="home" href={addressOf('en')} aria-label="{lab.name}, home"><Wordmark size="m" /></a>
			<p>{lab.fullName}<br />{lab.school}, {lab.university}</p>
		</div>
		<address>
			{contact.address}<br />
			<a href="mailto:{contact.email}">{contact.email}</a>
		</address>
		<nav aria-label="Footer">
			{#each menu as item (item.id)}
				<a href={addressOf('en', item.path)}>{item.name}</a>
			{/each}
			<a href={lab.github} rel="external">GitHub</a>
		</nav>
	</footer>
</div>

<style>
	:global(html) {
		background: #dedcd6;
	}
	:global(body) {
		margin: 0;
	}
	.tw {
		/* the studio paper the plant was photographed on */
		--tw-paper: #dedcd6;
		/* a lighter sheet, for what opens over the page */
		--tw-sheet: #ebe9e4;
		/* graphite */
		--tw-ink: #24262b;
		--tw-ink-2: #4a4d55;
		--tw-rule: rgb(36 38 43 / 0.24);
		/* the red of the pump and the valve handles */
		--tw-red: #c4261d;
		--tw-mono: 'Spline Sans Mono Variable', ui-monospace, 'SF Mono', Menlo, monospace;
		--tw-gut: clamp(20px, 4.6vw, 72px);
		--tw-head: 72px;
		font-family: 'Instrument Sans Variable', 'Helvetica Neue', Arial, sans-serif;
		font-size: 16px;
		font-weight: 400;
		line-height: 1.5;
		color: var(--tw-ink);
		background: var(--tw-paper);
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	.tw :global(:focus-visible) {
		outline: 2px solid var(--tw-red);
		outline-offset: 3px;
	}
	.tw :global(::selection) {
		background: var(--tw-ink);
		color: var(--tw-paper);
	}
	.skip {
		position: fixed;
		top: 14px;
		left: var(--tw-gut);
		z-index: 40;
		padding: 8px 14px;
		background: var(--tw-ink);
		color: var(--tw-paper);
		font-size: 0.9375rem;
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus-visible {
		transform: none;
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
	/* what scrolls up to the head line fades before it gets there */
	[data-under] {
		-webkit-mask-image: linear-gradient(to bottom, transparent calc(var(--cut, -400px) - 16px), #000 calc(var(--cut, -400px) + 4px));
		mask-image: linear-gradient(to bottom, transparent calc(var(--cut, -400px) - 16px), #000 calc(var(--cut, -400px) + 4px));
	}
	/* a link that leads on: a hairline under it, which darkens */
	.more,
	.title[href],
	address a,
	footer nav a {
		color: inherit;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 5px;
		text-decoration-color: var(--tw-rule);
		transition: text-decoration-color 0.2s ease;
	}
	.more:hover,
	.title[href]:hover,
	address a:hover,
	footer nav a:hover {
		text-decoration-color: currentColor;
	}
	.more {
		display: inline-block;
		font-size: 1rem;
		font-weight: 500;
		line-height: 44px;
	}

	/* ── the opening: the plant on its paper, pinned while the line crosses it ─────────────────── */
	.stage {
		/* how far the plate is from the window's sides once the window is wider than the scene */
		--off: max(0px, calc((100vw - 210svh) / 2));
		/* the plate's width: as tall as the window allows, but leaving the left for the text */
		--pw: min(166.4svh, calc((100vw - 2 * var(--off) - min(380px, 40vw)) / 0.707));
		/* what is left of the solar panel's top edge, for the headline */
		--room: calc(100vw - 2 * var(--off) - var(--tw-gut) - 0.595 * var(--pw) - 24px);
		height: 330svh;
	}
	/* held still, the opening keeps to the plant and its model; the operation stands below */
	.still .stage {
		--f1: 0;
		--f2: 0;
		--f3: 0;
		height: auto;
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100svh;
		min-height: 360px;
		overflow: hidden;
	}
	.still .pin {
		position: relative;
	}
	.plate {
		position: absolute;
		right: var(--off);
		bottom: 0;
		width: var(--pw);
	}
	.say {
		position: absolute;
		inset: 0 var(--off);
		pointer-events: none;
	}
	h1 {
		position: absolute;
		top: calc(var(--tw-head) + 3svh);
		left: var(--tw-gut);
		/* it ends before the forecast drawn over the solar panel begins */
		max-width: min(11.6em, var(--room));
		font-size: clamp(26px, min(3.55vw, 6.3svh, calc(var(--room) / 10.6)), 54px);
		font-weight: 450;
		line-height: 1.06;
		letter-spacing: -0.028em;
		text-wrap: balance;
	}
	.col {
		position: absolute;
		left: var(--tw-gut);
		bottom: max(16px, 5svh);
		/* as far as the foot of the solar panel's stand */
		width: min(310px, calc(100% - 0.707 * var(--pw) - var(--tw-gut) - 30px));
	}
	.who {
		font-size: 1rem;
		line-height: 1.5;
		color: var(--tw-ink-2);
		text-wrap: pretty;
	}
	.steps {
		margin-top: clamp(18px, 3.4svh, 34px);
		border-top: 1px solid var(--tw-rule);
	}
	.steps li {
		padding: 9px 0 10px;
		border-bottom: 1px solid var(--tw-rule);
		color: var(--tw-ink-2);
		transition: color 0.3s ease;
	}
	.steps b {
		display: block;
		font-size: 1rem;
		font-weight: 450;
		line-height: 1.35;
	}
	.steps li > span {
		display: grid;
		grid-template-rows: 0fr;
		transition: grid-template-rows 0.42s cubic-bezier(0.3, 0, 0.15, 1);
	}
	.steps li > span > span {
		overflow: hidden;
		font-size: 0.9375rem;
		line-height: 1.45;
		color: var(--tw-ink-2);
	}
	.steps li.on,
	.still .steps li {
		color: var(--tw-ink);
	}
	.steps li.on b,
	.still .steps b {
		font-weight: 600;
	}
	.steps li.on > span,
	.still .steps li > span {
		grid-template-rows: 1fr;
	}
	.steps li.on > span > span,
	.still .steps li > span > span {
		padding-top: 3px;
	}

	/* held still: the plant's model with its operation, below the opening */
	.held {
		--off: max(0px, calc((100vw - 210svh) / 2));
		--pw: min(166.4svh, calc(100vw - 2 * var(--off)));
		display: flex;
		justify-content: flex-end;
		padding: 0 var(--off);
		overflow: hidden;
	}
	.held .plate {
		position: static;
		flex: none;
		margin-top: calc(var(--pw) * -0.12);
	}

	/* ── the research areas: one plate each, the line crossing it as it passes ─────────────────── */
	.areas {
		padding: clamp(72px, 14svh, 150px) var(--tw-gut) 0;
	}
	.lede {
		max-width: 36em;
	}
	h2 {
		font-size: clamp(28px, 3vw, 42px);
		font-weight: 450;
		line-height: 1.1;
		letter-spacing: -0.024em;
	}
	.lede p {
		margin-top: 12px;
		font-size: 1.125rem;
		line-height: 1.45;
		color: var(--tw-ink-2);
	}
	.lede .more {
		margin-top: 6px;
	}
	.area {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: clamp(16px, 2vw, 28px);
		align-items: end;
		margin-top: clamp(56px, 11svh, 128px);
	}
	.fig {
		grid-column: 5 / 13;
		grid-row: 1;
	}
	.txt {
		grid-column: 1 / 5;
		grid-row: 1;
		padding-bottom: clamp(20px, 5vw, 76px);
	}
	.flip .fig {
		grid-column: 1 / 8;
	}
	.flip .txt {
		grid-column: 9 / 13;
	}
	h3 {
		font-size: clamp(24px, 2.2vw, 32px);
		font-weight: 450;
		line-height: 1.14;
		letter-spacing: -0.02em;
	}
	h3 a {
		color: inherit;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 7px;
		text-decoration-color: var(--tw-rule);
		transition: text-decoration-color 0.2s ease;
	}
	h3 a:hover {
		text-decoration-color: currentColor;
	}
	.about {
		margin-top: 14px;
		font-size: 1.0625rem;
		font-weight: 500;
		line-height: 1.4;
	}
	.lead {
		margin-top: 8px;
		font-size: 1rem;
		color: var(--tw-ink-2);
		text-wrap: pretty;
	}
	.key {
		margin-top: 16px;
		padding-top: 12px;
		border-top: 1px solid var(--tw-rule);
		font-size: 0.875rem;
		line-height: 1.45;
		color: var(--tw-ink-2);
	}

	/* ── from the lab ──────────────────────────────────────────────────────────────────────────── */
	.lately {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: clamp(16px, 2vw, 28px);
		align-items: start;
		padding: clamp(96px, 18svh, 190px) var(--tw-gut) 0;
	}
	.close {
		grid-column: 1 / 6;
		margin-left: calc(var(--tw-gut) * -1);
	}
	.lists {
		grid-column: 7 / 13;
		display: grid;
		grid-template-columns: 1fr 1fr;
		column-gap: clamp(20px, 3vw, 48px);
	}
	.lists h2 {
		grid-column: 1 / -1;
		margin-bottom: clamp(20px, 3vw, 36px);
	}
	.list h3 {
		padding-bottom: 10px;
		border-bottom: 1px solid var(--tw-ink);
		font-size: 1rem;
		font-weight: 600;
		letter-spacing: 0;
	}
	.list li {
		padding: 13px 0 14px;
		border-bottom: 1px solid var(--tw-rule);
	}
	.title {
		display: block;
		font-size: 0.9375rem;
		line-height: 1.4;
		text-wrap: pretty;
	}
	.meta {
		display: block;
		margin-top: 4px;
		font-size: 0.875rem;
		color: var(--tw-ink-2);
	}
	.list .more {
		margin-top: 4px;
	}

	/* ── the end: the areas again, each a way in ───────────────────────────────────────────────── */
	.doors {
		padding: clamp(96px, 18svh, 190px) var(--tw-gut) clamp(56px, 9svh, 96px);
	}
	.doors ul {
		margin-top: clamp(20px, 3vw, 36px);
		border-top: 1px solid var(--tw-ink);
	}
	.doors li {
		border-bottom: 1px solid var(--tw-rule);
	}
	.doors a {
		--tw-glide: 0.6s;
		display: grid;
		grid-template-columns: clamp(150px, 17vw, 250px) minmax(0, 1.1fr) minmax(0, 1fr);
		column-gap: clamp(16px, 3vw, 48px);
		align-items: center;
		padding: 6px 0;
		color: inherit;
		text-decoration: none;
	}
	/* a door stands half and half until it is about to be opened: then the photograph is whole */
	.doors a:hover,
	.doors a:focus-visible {
		--s: 0;
	}
	.doors strong {
		font-size: clamp(22px, 2.3vw, 34px);
		font-weight: 450;
		line-height: 1.14;
		letter-spacing: -0.02em;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 7px;
		text-decoration-color: transparent;
		transition: text-decoration-color 0.2s ease;
	}
	.doors a:hover strong {
		text-decoration-color: currentColor;
	}
	.doors .about {
		margin: 0;
		font-size: 1rem;
		font-weight: 400;
		color: var(--tw-ink-2);
	}

	footer {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 1.3fr) minmax(0, 1fr);
		column-gap: clamp(20px, 4vw, 64px);
		row-gap: 28px;
		align-items: start;
		padding: 30px var(--tw-gut) 40px;
		border-top: 1px solid var(--tw-ink);
		font-size: 0.875rem;
		line-height: 1.55;
		color: var(--tw-ink-2);
	}
	footer .home {
		display: inline-flex;
		align-items: center;
		min-height: 32px;
		color: var(--tw-ink);
	}
	footer p {
		margin-top: 6px;
	}
	address {
		font-style: normal;
	}
	footer nav {
		display: flex;
		flex-wrap: wrap;
		gap: 2px 22px;
		justify-content: flex-end;
	}
	footer nav a,
	address a {
		line-height: 28px;
		color: var(--tw-ink);
	}

	/* the head line has folded its menu */
	@media (max-width: 900px) {
		.tw {
			--tw-head: 60px;
		}
	}
	/* ── an upright window, or a narrow one not lying on its side: the words above, the plant below ── */
	@media (max-width: 899px) and (max-aspect-ratio: 13/10), (max-aspect-ratio: 1/1) {
		.stage {
			--off: 0px;
			--pw: 149vw;
			--room: 100vw;
		}
		.plate {
			right: -3vw;
			bottom: max(10px, 2svh);
			/* the empty paper above the tank is left out, and with it the top of the scan line */
			clip-path: inset(calc(var(--pw) * 0.097) 0 0 0);
		}
		.held {
			--pw: 149vw;
			padding: 0;
		}
		.held .plate {
			margin: -8vw -3vw 0 0;
		}
		.say {
			inset: calc(var(--tw-head) + 6px) var(--tw-gut) auto;
		}
		h1,
		.col {
			position: static;
			width: auto;
			max-width: 16em;
		}
		h1 {
			font-size: clamp(27px, min(7.4vw, 5.2svh), 46px);
		}
		.col {
			max-width: 26em;
			margin-top: clamp(12px, 2svh, 22px);
		}
		.steps {
			max-width: 21em;
			margin-top: clamp(12px, 2svh, 22px);
		}
		.steps li {
			padding: 7px 0 8px;
		}
		/* held still, the three states are all spelled out: the plant moves down to make room */
		.still .pin {
			display: flex;
			flex-direction: column-reverse;
			height: auto;
			min-height: 0;
		}
		.still .say {
			position: static;
			padding: calc(var(--tw-head) + 6px) var(--tw-gut) 0;
		}
		.still .stage .plate {
			position: static;
			flex: none;
			align-self: flex-end;
			margin: -4vw -3vw 0 0;
		}
	}
	/* wide enough for the lab's statement and the three states to stand side by side */
	@media (min-width: 600px) and (max-width: 899px) and (max-aspect-ratio: 13/10), (min-width: 600px) and (max-aspect-ratio: 1/1) {
		h1 {
			max-width: none;
		}
		.col {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: clamp(24px, 5vw, 56px);
			align-items: start;
			max-width: none;
		}
		.steps {
			max-width: none;
			margin-top: 0;
		}
	}
	/* ── a narrow window: one column ───────────────────────────────────────────────────────────── */
	@media (max-width: 899px) {
		.area,
		.lately {
			display: block;
		}
		/* a picture runs from side to side, unless the window is too low to hold it whole */
		.fig,
		.close {
			position: relative;
			left: 50%;
			width: min(100vw, 150svh);
			margin: 0;
			translate: -50% 0;
		}
		.txt {
			max-width: 34em;
			margin-top: 18px;
			padding-bottom: 0;
		}
		.lists {
			margin-top: 40px;
			grid-template-columns: 1fr;
			row-gap: 40px;
		}
		.lists h2 {
			margin-bottom: 0;
		}
		.doors a {
			grid-template-columns: clamp(104px, 30vw, 200px) minmax(0, 1fr);
			padding: 8px 0;
		}
		.doors .about {
			grid-column: 2;
			font-size: 0.9375rem;
		}
		.doors strong {
			align-self: end;
		}
		.doors .thumb {
			grid-row: 1 / 3;
		}
		footer {
			grid-template-columns: 1fr;
		}
		footer nav {
			justify-content: flex-start;
		}
	}
	/* between the two: the foot of the page in two columns */
	@media (min-width: 600px) and (max-width: 899px) {
		footer {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
		}
		footer nav {
			grid-column: 2;
		}
	}
	/* a small phone: the three states are named, and what each one is waits for a taller window */
	@media (max-height: 600px) and (max-width: 899px) and (max-aspect-ratio: 13/10) {
		.tw:not(.still) .steps li > span {
			display: none;
		}
	}
	/* too short for everything: the three states stay, the lab's statement steps aside */
	@media (max-height: 740px) and (max-width: 899px), (max-height: 520px) {
		.who {
			display: none;
		}
		.steps {
			margin-top: 0;
		}
	}
</style>
