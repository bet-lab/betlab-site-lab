<script lang="ts">
	// R3 — one bundle of several hundred fine ink lines runs from the top of the page to its end
	// and takes a different shape for each research area. See notes/r3-ensemble.md.
	import '@fontsource-variable/archivo/wdth.css';
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { addressOf } from '#lib/site/context.js';
	import { day } from '#lib/site/dates.js';
	import { contact, lab, news } from '#lib/site/facts.js';
	import { recent, topics } from '#lib/site/topics.js';
	import Fig from '#lib/r3-ensemble/Fig.svelte';
	import Header from '#lib/r3-ensemble/Header.svelte';
	import { drawn, explore, lines, menu, opening, openingDrawn, site, words } from '#lib/r3-ensemble/copy.js';
	import { run, type Handle } from '#lib/r3-ensemble/run.js';
	import { PINNED, keys, stillKey } from '#lib/r3-ensemble/score.js';
	import { areaShapes, hank } from '#lib/r3-ensemble/shapes.js';
	import { INKS_HEX } from '#lib/r3-ensemble/strands.js';

	/** nothing moves: by preference */
	let reduced = $state(false);
	/** there is no drawing surface: the shapes are still drawings instead */
	let plain = $state(false);
	/** the canvas has drawn its first frame */
	let ready = $state(false);
	let handle: Handle | undefined;

	const papers = recent.filter((w) => w.type === 'journal').slice(0, 4);
	const latest = news.slice(0, 4);
	const journal = (venue: string) => venue.split('. ')[0];

	const page: Attachment<HTMLElement> = (root) => {
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		const onMotion = () => {
			reduced = mq.matches;
			onScroll();
		};

		// Text never runs under the head line: each block fades out over the last stretch before it.
		// `--cut` is where the head line's lower edge falls inside the block.
		let raf = 0;
		const fade = () => {
			raf = 0;
			const head = parseFloat(getComputedStyle(root).getPropertyValue('--head')) || 72;
			for (const el of root.querySelectorAll<HTMLElement>('[data-under]')) {
				const r = el.getBoundingClientRect();
				// only a block that is at the head line is masked: a mask would cut a focus outline off at the block's edge
				const near = r.top < head + 46 && r.bottom > 0;
				el.classList.toggle('under', near);
				if (near) el.style.setProperty('--cut', `${head - r.top}px`);
				else el.style.removeProperty('--cut');
			}
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(fade);
		};
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onScroll);
		onMotion();
		mq.addEventListener('change', onMotion);
		return () => {
			mq.removeEventListener('change', onMotion);
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onScroll);
			if (raf) cancelAnimationFrame(raf);
		};
	};

	// A canvas gives out one drawing context in its life, so each way of drawing gets a canvas of
	// its own (the key block below); this runs once for each.
	const bundle: Attachment<HTMLCanvasElement> = (canvas) => {
		const h = run(canvas.closest<HTMLElement>('.r3')!, canvas, {
			still: untrack(() => reduced),
			onready: () => (ready = true),
			onfail: () => (plain = true)
		});
		handle = h;
		return () => {
			h.destroy();
			handle = undefined;
			ready = false;
		};
	};
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
	<link rel="icon" href="data:," />
</svelte:head>

<div class="r3" id="top" class:flow={reduced || plain} class:plain class:ready style:--pinned={PINNED} {@attach page}>
	<a class="skip" href="#areas">{words.skip}</a>
	{#if !plain}
		{#key reduced}
			<canvas class="bundle" aria-hidden="true" {@attach bundle}></canvas>
		{/key}
	{/if}
	<Header />

	<main lang="en">
		<section class="stage" data-stage>
			<div class="screen" data-screen></div>
			<div class="pin">
				<div class="scene opening" data-scene>
					<div class="art first" role="img" aria-label={openingDrawn}>
						<div class="wide"><Fig shape={hank} w={1440} h={900} count={130} points={56} /></div>
						<div class="tall"><Fig shape={hank} w={390} h={844} count={110} points={48} /></div>
					</div>
					<div class="say" data-under>
						<h1>{opening.say}</h1>
						<p class="who">{opening.who}</p>
					</div>
				</div>
				{#each topics as topic, i (topic.id)}
					<article class="scene" data-scene style:--hue={INKS_HEX[i % INKS_HEX.length]}>
						<div class="art" role="img" aria-label={drawn[topic.id]}>
							{#if plain}
								{@const key = keys[stillKey(i + 1)]}
								<div class="wide"><Fig shape={key.shape} phase={key.phase} w={1440} h={900} count={170} points={72} /></div>
								<div class="tall"><Fig shape={key.shape} phase={key.phase} w={390} h={844} count={130} points={64} /></div>
							{/if}
						</div>
						<div class="say" data-under>
							<h2>{topic.name}</h2>
							<p>{lines[topic.id]}</p>
							<a class="go" href={addressOf('en', `research/${topic.slug}/`)}>{explore(topic.name)}</a>
						</div>
					</article>
				{/each}
			</div>
		</section>

		<section class="lately" aria-label="Recent publications and news">
			<div class="grid" data-rails>
				<div class="col" data-under>
					<h2>{words.publications}</h2>
					<ul role="list">
						{#each papers as w, i (w.title)}
							<li data-rung data-rung-end={i === papers.length - 1 ? '' : undefined}>
								{#if w.doi}
									<a class="t" href="https://doi.org/{w.doi}">{w.title}</a>
								{:else}
									<span class="t">{w.title}</span>
								{/if}
								<span class="m">{journal(w.venue)}, {w.year}</span>
							</li>
						{/each}
					</ul>
					<p class="more"><a class="go" href={addressOf('en', 'publications/')}>{words.allPublications}</a></p>
				</div>
				<div class="col" data-under>
					<h2>{words.news}</h2>
					<ul role="list">
						{#each latest as item, i (item.date + item.title)}
							<li data-rung data-rung-end={i === latest.length - 1 ? '' : undefined}>
								<span class="t">{item.title}</span>
								<span class="m"><time datetime={item.date}>{day(item.date, 'en', item.until)}</time></span>
							</li>
						{/each}
					</ul>
					<p class="more"><a class="go" href={addressOf('en', 'news/')}>{words.allNews}</a></p>
				</div>
			</div>
		</section>

		<section class="areas" id="areas">
			<h2 data-under>{words.areas}</h2>
			<ul class="doors" role="list">
				{#each topics as topic, i (topic.id)}
					<li data-under>
						<a
							href={addressOf('en', `research/${topic.slug}/`)}
							style:--hue={INKS_HEX[i % INKS_HEX.length]}
							onpointerenter={() => handle?.hot(i)}
							onpointerleave={() => handle?.hot(-1)}
							onfocus={() => handle?.hot(i)}
							onblur={() => handle?.hot(-1)}
						>
							<span class="box" data-door role="img" aria-label={drawn[topic.id]}>
								{#if plain}
									<Fig shape={areaShapes[i % areaShapes.length]} phase={[1, 0.35, 0.3, 0.3, 1][i % 5]} w={320} h={240} box count={120} points={64} />
								{/if}
							</span>
							<strong>{topic.name}</strong>
							<span class="about">{topic.about.en}</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	</main>

	<footer data-foot>
		<div class="in" data-under>
			<a class="home" href="#top" aria-label="{lab.name}, back to the top"><Wordmark size="m" /></a>
			<address>
				{lab.fullName}<br />
				{contact.place}<br />
				{contact.address}
			</address>
			<nav aria-label="Footer">
				<a href={addressOf('en', 'research/')}>Research</a>
				{#each menu as m (m.path)}
					<a href={addressOf('en', m.path)}>{m.name}</a>
				{/each}
			</nav>
			<p class="reach">
				<a href="mailto:{contact.email}">{contact.email}</a>
				<a href={lab.github}>GitHub</a>
			</p>
		</div>
	</footer>
</div>

<style>
	:global(html) {
		background: #f1f3f6;
	}
	:global(body) {
		margin: 0;
	}
	.r3 {
		/* drafting film: a cool white */
		--paper: #f1f3f6;
		/* the bundle's blue-black ink */
		--ink: #161b33;
		--ink-2: #434963;
		--ink-3: #5b6178;
		--gut: clamp(20px, 5vw, 72px);
		--head: 72px;
		position: relative;
		font-family: 'Archivo Variable', 'Helvetica Neue', Arial, sans-serif;
		font-size: 16px;
		font-weight: 400;
		line-height: 1.5;
		color: var(--ink);
		background: var(--paper);
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	.r3 :global(:focus-visible) {
		outline: 2px solid var(--ink);
		outline-offset: 3px;
	}
	.r3 :global([data-under].under) {
		-webkit-mask-image: linear-gradient(to bottom, transparent calc(var(--cut, -400px) - 6px), #000 calc(var(--cut, -400px) + 46px));
		mask-image: linear-gradient(to bottom, transparent calc(var(--cut, -400px) - 6px), #000 calc(var(--cut, -400px) + 46px));
	}

	/* on the fixed stage the scenes' text stays where it is: nothing to fade */
	.r3:not(.flow) .say {
		-webkit-mask-image: none;
		mask-image: none;
	}

	.bundle {
		position: fixed;
		inset: 0 auto auto 0;
		z-index: 0;
		width: 100vw;
		height: 100vh;
		height: 100lvh;
		opacity: 0;
		transition: opacity 0.6s ease;
		pointer-events: none;
	}
	.ready .bundle {
		opacity: 1;
	}
	main,
	footer {
		position: relative;
		z-index: 1;
	}
	h1,
	h2,
	p,
	ul,
	address {
		margin: 0;
		padding: 0;
	}
	ul {
		list-style: none;
	}
	address {
		font-style: normal;
	}

	/* the stage: fixed while the bundle passes through its shapes */
	.stage {
		position: relative;
		height: calc((1 + var(--pinned)) * 100svh);
	}
	.screen {
		position: absolute;
		top: 0;
		left: 0;
		width: 0;
		height: 100svh;
		visibility: hidden;
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: clip;
	}
	.scene {
		position: absolute;
		inset: 0;
	}
	.scene + .scene {
		opacity: 0;
	}
	.art {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.art > div {
		position: absolute;
		inset: 0;
	}
	.tall {
		display: none;
	}
	/* the opening's stand-in drawing: it fades out as the canvas, which draws the same shape, fades in */
	.first > div {
		transition:
			opacity 0.6s ease,
			visibility 0s 0.6s;
	}
	.ready .first > div {
		opacity: 0;
		visibility: hidden;
	}
	.say {
		position: absolute;
		left: var(--gut);
		top: clamp(118px, 26svh, 250px);
		width: min(33rem, 35vw);
	}
	.opening .say {
		width: min(44rem, 47vw);
	}
	h1,
	.say h2,
	.areas h2 {
		font-size: clamp(1.9rem, 3.2vw, 3.2rem);
		font-weight: 330;
		font-stretch: 112%;
		line-height: 1.07;
		letter-spacing: -0.022em;
		text-wrap: balance;
	}
	.say h2,
	.areas h2 {
		font-size: clamp(1.75rem, 2.7vw, 2.7rem);
	}
	.who {
		margin-top: 22px;
		font-size: 1rem;
		color: var(--ink-2);
	}
	.say p:not(.who) {
		max-width: 25em;
		margin-top: 16px;
		font-size: clamp(1.0625rem, 1.25vw, 1.25rem);
		line-height: 1.42;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.go {
		display: inline-block;
		font-size: 1rem;
		font-weight: 450;
		color: inherit;
		text-decoration: underline;
		text-decoration-color: var(--hue, var(--ink));
		text-decoration-thickness: 2px;
		text-underline-offset: 0.32em;
		transition: text-decoration-color 0.2s ease;
	}
	.go:hover {
		text-decoration-color: currentColor;
	}
	.say .go {
		margin-top: 22px;
		padding: 6px 0;
	}

	/* nothing moves: the scenes stand one under another */
	.flow .stage {
		height: auto;
	}
	.flow .pin {
		position: static;
		height: auto;
		overflow: visible;
	}
	/* here the text scrolls and fades at the head line: room around for its link's focus outline */
	.flow .say {
		box-sizing: content-box;
		margin: -8px;
		padding: 8px;
	}
	.flow .scene {
		position: relative;
		inset: auto;
		min-height: 100svh;
		opacity: 1;
	}

	/* recent publications and news: the rules between the rows are strands of the bundle */
	.lately {
		padding: clamp(96px, 17svh, 190px) var(--gut) 0;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
		column-gap: clamp(36px, 7vw, 120px);
	}
	.col {
		display: grid;
		grid-row: 1 / span 6;
		grid-template-rows: subgrid;
		/* room around for a focus outline: the fade at the head line masks the block to its box */
		margin: 0 -8px -8px;
		padding: 0 8px 8px;
	}
	.col ul {
		display: contents;
	}
	.lately h2 {
		padding-bottom: 26px;
		font-size: 1.5rem;
		font-weight: 340;
		font-stretch: 112%;
		line-height: 1.15;
		letter-spacing: -0.014em;
	}
	.lately li {
		display: grid;
		align-content: start;
		gap: 7px;
		padding: 22px 0 26px;
	}
	.t {
		max-width: 38em;
		font-size: 1.0625rem;
		line-height: 1.38;
		color: inherit;
		text-decoration: underline transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.26em;
		text-wrap: pretty;
		transition: text-decoration-color 0.2s ease;
	}
	a.t:hover {
		text-decoration-color: currentColor;
	}
	.m {
		font-size: 0.875rem;
		color: var(--ink-3);
	}
	.more {
		padding-top: 24px;
	}
	.plain .lately li {
		border-top: 1px solid rgb(22 27 51 / 0.3);
	}

	/* the doors: the bundle parts into five and each part takes its area's shape */
	.areas {
		padding: clamp(110px, 19svh, 210px) var(--gut) 60px;
	}
	.doors {
		display: grid;
		grid-auto-columns: minmax(0, 1fr);
		grid-auto-flow: column;
		gap: clamp(40px, 3.6vw, 56px);
		margin-top: clamp(64px, 9svh, 92px);
	}
	/* room around for the door's focus outline: the fade at the head line masks the item to its box */
	.doors li {
		margin: -8px;
		padding: 8px;
	}
	.doors a {
		display: grid;
		align-content: start;
		color: inherit;
		text-decoration: none;
	}
	.box {
		display: block;
		aspect-ratio: 5 / 4;
	}
	.doors strong {
		margin-top: 16px;
		font-size: 1.0625rem;
		font-weight: 480;
		line-height: 1.25;
		text-decoration: underline transparent;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.3em;
		text-wrap: balance;
		transition: text-decoration-color 0.2s ease;
	}
	.doors a:hover strong,
	.doors a:focus-visible strong {
		text-decoration-color: var(--hue);
	}
	.about {
		margin-top: 6px;
		font-size: 0.875rem;
		line-height: 1.4;
		color: var(--ink-2);
		text-wrap: pretty;
	}

	footer {
		padding: 30px var(--gut) 36px;
		font-size: 0.875rem;
		line-height: 1.55;
		color: var(--ink-2);
	}
	.plain footer {
		border-top: 1px solid rgb(22 27 51 / 0.3);
	}
	.in {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr) auto auto;
		gap: 16px clamp(28px, 5vw, 80px);
		align-items: start;
		margin: -8px;
		padding: 8px;
	}
	.home {
		display: inline-flex;
		align-items: center;
		min-height: 24px;
		color: var(--ink);
	}
	footer nav,
	.reach {
		display: grid;
		gap: 3px;
	}
	footer a:not(.home) {
		color: inherit;
		text-decoration: underline transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.26em;
		transition:
			color 0.2s ease,
			text-decoration-color 0.2s ease;
	}
	footer a:not(.home):hover {
		color: var(--ink);
		text-decoration-color: currentColor;
	}

	.skip {
		position: fixed;
		left: 12px;
		top: 12px;
		z-index: 100;
		padding: 10px 14px;
		background: var(--ink);
		color: var(--paper);
		font-size: 0.875rem;
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus-visible {
		transform: none;
	}

	/* an upright window: the words above, the bundle below them */
	@media (max-aspect-ratio: 9/10) {
		.wide {
			display: none;
		}
		.tall {
			display: block;
		}
		.say,
		.opening .say {
			left: var(--gut);
			right: var(--gut);
			top: calc(var(--head) + clamp(20px, 5svh, 56px));
			width: auto;
		}
		.say p:not(.who) {
			margin-top: 12px;
		}
		.say .go {
			margin-top: 12px;
		}
	}
	@media (max-width: 900px) {
		.r3 {
			--head: 60px;
		}
		.grid {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 72px;
		}
		.col {
			display: block;
			grid-row: auto;
		}
		.col ul {
			display: block;
		}
		.doors {
			gap: 22px;
		}
		.doors strong {
			font-size: 0.9375rem;
		}
		.about {
			font-size: 0.8125rem;
		}
		.in {
			grid-template-columns: auto minmax(0, 1.5fr) auto auto;
			gap: 16px 28px;
		}
	}
	@media (max-width: 700px) {
		.doors {
			grid-auto-flow: row;
			gap: 26px;
			margin-top: 44px;
		}
		.box {
			aspect-ratio: 5 / 2;
		}
		.doors strong {
			margin-top: 10px;
			font-size: 1.0625rem;
		}
		.about {
			font-size: 0.875rem;
		}
		.in {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 16px 28px;
		}
		.in address {
			grid-column: 1 / -1;
			grid-row: 2;
		}
	}
	/* a phone held sideways */
	@media (max-height: 520px) and (min-aspect-ratio: 9/10) {
		.say {
			top: calc(var(--head) + 6px);
			width: min(21rem, 36vw);
		}
		.opening .say {
			top: calc(var(--head) + 6px);
			width: min(26rem, 42vw);
		}
		h1 {
			font-size: 1.5rem;
		}
		.say h2 {
			font-size: 1.25rem;
		}
		.lately {
			padding-top: 72px;
		}
		.areas {
			padding-top: 64px;
		}
		.doors {
			margin-top: 30px;
		}
		.box {
			aspect-ratio: 5 / 3;
		}
		.who {
			margin-top: 10px;
			font-size: 0.875rem;
		}
		.say p:not(.who) {
			margin-top: 8px;
			font-size: 0.875rem;
		}
		.say .go {
			margin-top: 6px;
			font-size: 0.9375rem;
		}
	}
</style>
