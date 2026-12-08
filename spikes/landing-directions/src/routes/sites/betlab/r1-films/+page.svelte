<script lang="ts">
	// R1 — one film opens the page and turns out to be five. Scrolling cuts the opening film into
	// five upright gates; behind each a different film is running, one for each research area.
	// The same five films then take the width in turn, come down beside the newest paper of
	// their area, and stand again as the doors at the end. See notes/r1-films.md.
	import '@fontsource-variable/instrument-sans/wdth.css';
	import '@fontsource-variable/ibm-plex-sans/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import Header from '#lib/r1-films/Header.svelte';
	import { latest, menu, reach, say, site, when } from '#lib/r1-films/copy.js';
	import { hold, run } from '#lib/r1-films/engine.js';
	import { films, media, opening, srcset } from '#lib/r1-films/films.js';
	import { addressOf } from '#lib/site/context.js';
	import { contact, lab, news } from '#lib/site/facts.js';

	const newest = latest();
	const fresh = news.slice(0, 7);
	const door = (slug: string) => addressOf('en', `research/${slug}/`);
	const stills = (file: string) => `${media(`${file}-s.webp`)} 540w, ${media(`${file}.webp`)} 1080w`;

	const page: Attachment<HTMLElement> = (root) => {
		// The films run unless the reader has asked for less motion; then the page is the still
		// composition it is before any script runs.
		const calm = matchMedia('(prefers-reduced-motion: reduce)');
		let stop: (() => void) | undefined;
		const motion = () => {
			if (calm.matches) {
				stop?.();
				stop = undefined;
			} else stop ??= run(root, films);
			onScroll();
		};

		// Text never runs under the header: each block fades out over the last stretch before it.
		// `--cut` is where the header's lower edge falls inside the block. The opening picture
		// starts under the header, so its fade only sets in as it leaves.
		const unders = [...root.querySelectorAll<HTMLElement>('[data-under]')];
		let raf = 0;
		const fade = () => {
			raf = 0;
			const head = parseFloat(getComputedStyle(root).getPropertyValue('--head')) || 64;
			for (const el of unders) {
				const r = el.getBoundingClientRect();
				let cut = -400;
				if (el.dataset.under === 'first') {
					if (r.top < -1 && r.bottom > 0) cut = Math.min(head - r.top, -46 - r.top * 4);
				} else if (r.top < head + 46 && r.bottom > 0) cut = head - r.top;
				el.style.setProperty('--cut', `${cut.toFixed(1)}px`);
			}
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(fade);
		};
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onScroll);
		calm.addEventListener('change', motion);
		motion();

		return () => {
			stop?.();
			cancelAnimationFrame(raf);
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onScroll);
			calm.removeEventListener('change', motion);
		};
	};
</script>

<svelte:head>
	<title>{site.title}</title>
	<meta name="description" content={site.description} />
	<link rel="icon" href="data:," />
</svelte:head>

<div class="r1" style:--n={films.length} style:--pin={hold(films.length)} {@attach page}>
	<a class="skip" href="#research">Skip to the research areas</a>
	<Header />

	<main lang="en">
		<!-- The five films live here, in a layer of their own, and are moved from place to place. -->
		<div class="films" aria-hidden="true">
			{#each films as f (f.topic.id)}
				<a class="film" href={door(f.topic.slug)} tabindex="-1" aria-label={f.topic.name}>
					<video
						muted
						loop
						playsinline
						autoplay
						preload="none"
						disablepictureinpicture
						data-full={media(`${f.file}.mp4`)}
						data-small={media(`${f.file}-s.mp4`)}
						data-poster={media(`${f.file}.webp`)}
						data-poster-small={media(`${f.file}-s.webp`)}
					></video>
				</a>
			{/each}
		</div>

		<section class="open" aria-label="Research areas, in five films">
			<div class="pin">
				<div class="hero" data-under="first">
					<picture>
						<source
							media="(max-width: 899px) and (orientation: portrait)"
							srcset={srcset(opening.tall.stills)}
							sizes="100vw"
						/>
						<img
							src={media(opening.wide.stills[0][0])}
							srcset={srcset(opening.wide.stills)}
							sizes="100vw"
							alt={opening.alt}
							fetchpriority="high"
						/>
					</picture>
					<video
						muted
						loop
						playsinline
						autoplay
						preload="auto"
						disablepictureinpicture
						aria-hidden="true"
						tabindex="-1"
						data-wide={media(opening.wide.video)}
						data-tall={media(opening.tall.video)}
					></video>
				</div>

				<div class="say" data-under>
					<h1>{say.line}</h1>
					<p>{say.who}</p>
				</div>

				<div class="area" data-under>
					{#each films as f (f.topic.id)}
						<div class="gate">
							<img
								src={media(`${f.file}-s.webp`)}
								srcset={stills(f.file)}
								sizes="(min-width: 900px) 20vw, 18vw"
								alt={f.alt}
								loading="lazy"
								decoding="async"
								style:object-position="{f.fx}% 50%"
							/>
						</div>
					{/each}
				</div>

				<ul class="names" data-under>
					{#each films as f (f.topic.id)}
						<li>
							<a href={door(f.topic.slug)}>{f.topic.name}</a>
							<div class="lead"><p>{f.topic.lead.en}</p></div>
						</li>
					{/each}
				</ul>
			</div>
		</section>

		<section class="work">
			<div class="pubs">
				<h2 data-under>Recent publications</h2>
				<ol class="rows">
					{#each films as f (f.topic.id)}
						{@const w = newest.get(f.topic.id)}
						<li data-under>
							<span class="tile" data-slot="tile">
								<img
									src={media(`${f.file}-s.webp`)}
									alt=""
									loading="lazy"
									decoding="async"
									style:object-position="{f.fx}% {f.fy}%"
								/>
							</span>
							<div>
								<a class="topic" href={door(f.topic.slug)}>{f.topic.name}</a>
								{#if w}
									<p class="title">{w.title}</p>
									<p class="meta">{w.venue}</p>
								{:else}
									<p class="title">{f.topic.about.en}</p>
								{/if}
							</div>
						</li>
					{/each}
				</ol>
				<a class="more" href={addressOf('en', 'publications/')} data-under>Read all publications</a>
			</div>

			<div class="news">
				<h2 data-under>News</h2>
				<ol>
					{#each fresh as item (item.date + item.title)}
						<li data-under>
							<time datetime={item.date}>{when(item)}</time>
							<p>{item.title}</p>
						</li>
					{/each}
				</ol>
				<a class="more" href={addressOf('en', 'news/')} data-under>Read all news</a>
			</div>
		</section>

		<section class="doors" id="research" aria-labelledby="r1-doors">
			<h2 id="r1-doors" data-under>Research areas</h2>
			<ul class="door-row">
				{#each films as f (f.topic.id)}
					<li data-under>
						<a href={door(f.topic.slug)}>
							<span class="door" data-slot="door">
								<img
									src={media(`${f.file}-s.webp`)}
									srcset={stills(f.file)}
									sizes="(min-width: 900px) 24vw, 100vw"
									alt=""
									loading="lazy"
									decoding="async"
									style:--fx="{f.fx}%"
									style:--fy="{f.fyBand}%"
								/>
							</span>
							<span class="dname">{f.topic.name}</span>
							<span class="dabout">{f.topic.about.en}</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	</main>

	<footer>
		<a class="home" href={addressOf('en')} aria-label="{lab.name}, home" data-under><Wordmark size="m" /></a>
		<address data-under>
			{contact.place}<br />
			{contact.address}<br />
			<a href="mailto:{contact.email}">{contact.email}</a>
		</address>
		<nav aria-label="Sections" data-under>
			<ul>
				{#each menu as item (item.path)}
					<li><a href={addressOf('en', item.path)}>{item.name}</a></li>
				{/each}
			</ul>
			<ul>
				{#each reach as way (way.path)}
					<li><a href={addressOf('en', way.path)}>{way.name}</a></li>
				{/each}
			</ul>
		</nav>
	</footer>
</div>

<style>
	:global(html) {
		background: #f2f3f7;
	}
	:global(body) {
		margin: 0;
	}
	.r1 {
		/* the brightest of the film's overcast sky */
		--paper: #f2f3f7;
		/* the sky itself, behind a film that has not arrived yet */
		--sky: #e2e6ed;
		/* the darkest shadow under the roof's plant */
		--ink: #14171b;
		--ink-2: #474d56;
		--ink-3: #626871;
		--rule: #d5d9e0;
		/* the photovoltaic cells */
		--blue: #1f4279;
		--display: 'Instrument Sans Variable', 'Helvetica Neue', Arial, sans-serif;
		--text: 'IBM Plex Sans Variable', 'Helvetica Neue', Arial, sans-serif;
		--gut: clamp(16px, 3.4vw, 48px);
		--head: 56px;
		--gap: 6px;
		/* how many times wider than the others the film that has the floor stands */
		--ratio: 5.2;
		font-family: var(--text);
		font-size: 16px;
		font-weight: 400;
		line-height: 1.5;
		color: var(--ink);
		background: var(--paper);
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
		overflow-x: clip;
	}
	@media (min-width: 900px) {
		.r1 {
			--head: 64px;
			--gap: 12px;
			--ratio: 3.4;
		}
	}
	.r1 :global(:focus-visible) {
		outline: 2px solid var(--blue);
		outline-offset: 3px;
	}
	.r1 :global(header),
	.r1 :global(.sheet) {
		font-family: var(--display);
	}
	.r1 :global([data-under]),
	.film {
		-webkit-mask-image: linear-gradient(
			to bottom,
			transparent calc(var(--cut, -400px) - 6px),
			#000 calc(var(--cut, -400px) + 46px)
		);
		mask-image: linear-gradient(
			to bottom,
			transparent calc(var(--cut, -400px) - 6px),
			#000 calc(var(--cut, -400px) + 46px)
		);
	}
	.skip {
		position: fixed;
		top: 10px;
		left: var(--gut);
		z-index: 40;
		padding: 8px 14px;
		font-family: var(--display);
		font-size: 0.9375rem;
		font-weight: 500;
		color: var(--paper);
		background: var(--ink);
		text-decoration: none;
		transform: translateY(-64px);
	}
	.skip:focus-visible {
		transform: none;
	}
	main {
		position: relative;
	}
	h1,
	h2 {
		margin: 0;
		font-family: var(--display);
		font-weight: 500;
	}
	p {
		margin: 0;
	}
	ul,
	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* ── the films' own layer ─────────────────────────────────────────────────────────── */
	.films {
		position: absolute;
		top: 0;
		left: 0;
		z-index: 1;
		display: none;
		width: 0;
		height: 0;
	}
	.r1:global([data-live]) .films {
		display: block;
	}
	.film {
		position: fixed;
		top: 0;
		left: 0;
		display: block;
		overflow: hidden;
		background: var(--sky);
		contain: layout paint size;
		will-change: transform;
	}
	.film video {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* ── the opening: as it stands still ──────────────────────────────────────────────── */
	.open {
		position: relative;
		z-index: 2;
	}
	.pin {
		position: relative;
	}
	.hero {
		position: relative;
		width: 100%;
		aspect-ratio: 16 / 9;
		max-height: 100svh;
		overflow: hidden;
		background: var(--sky);
	}
	.hero img,
	.hero video {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% var(--oy, 50%);
	}
	.say {
		position: absolute;
		top: calc(var(--head) + clamp(20px, 10svh, 104px));
		left: var(--gut);
		z-index: 3;
		max-width: min(33rem, 100% - 2 * var(--gut));
	}
	h1 {
		font-size: clamp(1.75rem, 1.1rem + 2.5vw, 3.25rem);
		font-stretch: 92%;
		line-height: 1.07;
		letter-spacing: -0.018em;
		text-wrap: balance;
	}
	.say p {
		margin-top: clamp(10px, 1.6svh, 18px);
		font-size: 1rem;
		color: var(--ink-2);
	}
	.area {
		display: grid;
		grid-template-columns: repeat(var(--n), minmax(0, 1fr));
		column-gap: var(--gap);
		margin: var(--gap) var(--gut) 0;
	}
	.gate {
		height: 46svh;
		overflow: hidden;
		background: var(--sky);
	}
	.gate img,
	.tile img,
	.door img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.names {
		margin: 16px var(--gut) 0;
	}
	.names li {
		padding: 9px 0;
	}
	.names a,
	.dname,
	.topic {
		font-family: var(--display);
		font-weight: 500;
		font-stretch: 90%;
		color: var(--ink);
		text-decoration: none;
	}
	.names a {
		font-size: 1.0625rem;
		line-height: 1.22;
		text-decoration: underline transparent 1.5px;
		text-underline-offset: 4px;
		transition: text-decoration-color 0.2s ease;
	}
	.names a:hover {
		text-decoration-color: var(--blue);
	}
	.lead p {
		padding-top: 5px;
		font-size: 0.9375rem;
		line-height: 1.47;
		color: var(--ink-2);
	}
	@media (min-width: 900px) {
		.gate {
			height: auto;
			aspect-ratio: 9 / 16;
		}
		.names {
			display: grid;
			grid-template-columns: repeat(var(--n), minmax(0, 1fr));
			column-gap: var(--gap);
		}
		.names li {
			padding: 0 16px 0 0;
		}
	}
	@media (max-width: 899px) and (orientation: portrait) {
		.hero {
			height: 100svh;
			aspect-ratio: auto;
		}
	}

	/* ── the opening: as it runs ─────────────────────────────────────────────────────── */
	.r1:global([data-live]) .open {
		height: calc(100svh * (1 + var(--pin)));
		/* the films are under the stage and take the pointer themselves */
		pointer-events: none;
	}
	.r1:global([data-live]) .pin {
		position: sticky;
		top: 0;
		box-sizing: border-box;
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		row-gap: 14px;
		height: 100svh;
		padding: calc(var(--head) + 4px) var(--gut) 18px;
		pointer-events: none;
	}
	.r1:global([data-live]) .hero {
		position: absolute;
		top: 0;
		left: 0;
		z-index: 2;
		height: 100%;
		max-height: none;
		aspect-ratio: auto;
		will-change: transform, clip-path;
	}
	.r1:global([data-live]) .area {
		min-height: 0;
		margin: 0;
	}
	.r1:global([data-live]) .gate {
		display: none;
	}
	.r1:global([data-live]) .names {
		margin: 0;
	}
	.r1:global([data-live]) .names li {
		opacity: var(--in, 0);
	}
	.r1:global([data-live]) .names a {
		pointer-events: auto;
	}
	@media (min-width: 900px) {
		.r1:global([data-live]) .names {
			position: relative;
			display: block;
			height: 6.25rem;
		}
		.r1:global([data-live]) .names li {
			position: absolute;
			top: 0;
			left: 0;
			display: grid;
			grid-template-columns: var(--narrow, 10rem) minmax(0, 1fr);
			width: var(--wide, 30rem);
			padding: 0;
			transform: translateX(var(--x, 0));
		}
		.r1:global([data-live]) .names a {
			padding-right: 14px;
		}
		.r1:global([data-live]) .lead {
			padding-left: 10px;
			opacity: var(--a, 0);
		}
		.r1:global([data-live]) .lead p {
			max-width: 27rem;
			padding-top: 1px;
		}
	}
	@media (max-width: 899px) {
		.r1:global([data-live]) .names {
			height: 17.5rem;
			overflow: hidden;
		}
		.r1:global([data-live]) .names li {
			padding: 0;
		}
		.r1:global([data-live]) .names a {
			display: block;
			padding: 9px 0;
			color: var(--ink-2);
			transition: color 0.25s ease;
		}
		.r1:global([data-live]) .names li:global([data-on]) a {
			color: var(--ink);
		}
		.r1:global([data-live]) .lead {
			display: grid;
			grid-template-rows: 0fr;
			opacity: 0;
			transition:
				grid-template-rows 0.38s cubic-bezier(0.3, 0, 0.2, 1),
				opacity 0.25s ease;
		}
		.r1:global([data-live]) .lead p {
			min-height: 0;
			padding-top: 0;
			overflow: hidden;
		}
		.r1:global([data-live]) li:global([data-on]) .lead {
			grid-template-rows: 1fr;
			opacity: 1;
		}
	}
	/* a low, wide phone: the films on the left, the names beside them */
	@media (max-width: 899px) and (max-height: 520px) {
		.r1:global([data-live]) .pin {
			grid-template-rows: minmax(0, 1fr);
			grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
			column-gap: 20px;
		}
		.r1:global([data-live]) .names {
			height: auto;
		}
		.r1:global([data-live]) .names a {
			padding: 5px 0;
			font-size: 0.9375rem;
		}
		.r1:global([data-live]) .lead p {
			font-size: 0.8125rem;
			line-height: 1.4;
		}
	}

	/* ── the newest work, a film beside each area's paper ─────────────────────────────── */
	.work {
		position: relative;
		z-index: 0;
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		column-gap: clamp(40px, 7vw, 112px);
		padding: clamp(40px, 7svh, 72px) var(--gut) 0;
	}
	/* the list is already coming up while the films are on their way down to it */
	.r1:global([data-live]) .work {
		margin-top: -18svh;
	}
	h2 {
		margin-bottom: 22px;
		font-size: 1.75rem;
		font-stretch: 92%;
		line-height: 1.15;
		letter-spacing: -0.012em;
	}
	/* A film comes down the left-hand margin to its row, so nothing is set in that margin but
	   the films: the heading and the link stand in the column of the text. */
	.pubs {
		--rail: 120px;
	}
	.pubs h2,
	.pubs .more {
		margin-left: var(--rail);
	}
	.doors h2,
	.rows li > div,
	.dname,
	.dabout {
		opacity: var(--in, 1);
	}
	.r1:global([data-live]) .rows li:not(:global([data-in])) .tile {
		background: none;
	}
	.r1:global([data-live]) .rows li:not(:global([data-in])) .tile img {
		visibility: hidden;
	}
	.rows li {
		display: grid;
		grid-template-columns: 96px minmax(0, 1fr);
		column-gap: 24px;
		padding: 16px 0;
		border-top: 1px solid var(--rule);
	}
	.tile {
		display: block;
		width: 96px;
		height: 128px;
		overflow: hidden;
		background: var(--sky);
	}
	.topic {
		display: inline-block;
		font-size: 0.9375rem;
		line-height: 1.3;
		color: var(--ink-2);
		text-decoration: underline transparent 1.5px;
		text-underline-offset: 4px;
		transition:
			color 0.2s ease,
			text-decoration-color 0.2s ease;
	}
	.topic:hover {
		color: var(--ink);
		text-decoration-color: var(--blue);
	}
	.title {
		max-width: 44rem;
		margin-top: 6px;
		font-size: 1.0625rem;
		font-weight: 450;
		line-height: 1.38;
		text-wrap: pretty;
	}
	.meta,
	time {
		display: block;
		font-size: 0.8125rem;
		font-variant-numeric: tabular-nums;
		color: var(--ink-3);
	}
	.meta {
		margin-top: 6px;
	}
	.news li {
		padding: 13px 0 14px;
		border-top: 1px solid var(--rule);
	}
	.news p {
		margin-top: 3px;
		font-size: 0.9375rem;
		line-height: 1.42;
		text-wrap: pretty;
	}
	.more {
		display: inline-block;
		margin-top: 8px;
		padding: 12px 0;
		font-family: var(--display);
		font-size: 0.9375rem;
		font-weight: 500;
		color: var(--ink);
		text-decoration: underline var(--blue) 1.5px;
		text-underline-offset: 5px;
		transition: color 0.2s ease;
	}
	.more:hover {
		color: var(--blue);
	}
	.rows,
	.news ol {
		border-bottom: 1px solid var(--rule);
	}

	/* ── the five stand again, as doors ──────────────────────────────────────────────── */
	.doors {
		position: relative;
		z-index: 0;
		padding: clamp(56px, 9svh, 96px) var(--gut) 0;
	}
	.door-row {
		display: flex;
		gap: var(--gap);
	}
	.door-row li {
		flex: 1 1 0;
		min-width: 0;
		transition: flex-grow 0.5s cubic-bezier(0.3, 0, 0.2, 1);
	}
	.door-row a {
		display: block;
		color: inherit;
		text-decoration: none;
	}
	.door {
		display: block;
		height: clamp(240px, 52svh, 580px);
		overflow: hidden;
		background: var(--sky);
	}
	.door img {
		object-position: var(--fx) 50%;
	}
	.r1:global([data-live]) .door {
		background: none;
	}
	.r1:global([data-live]) .door img {
		visibility: hidden;
	}
	.dname {
		display: block;
		max-width: 12rem;
		margin-top: 14px;
		font-size: 1.0625rem;
		line-height: 1.22;
		text-decoration: underline transparent 1.5px;
		text-underline-offset: 4px;
		transition: text-decoration-color 0.2s ease;
	}
	.door-row a:hover .dname,
	.door-row li:global([data-hot]) .dname {
		text-decoration-color: var(--blue);
	}
	.dabout {
		display: block;
		max-width: 13rem;
		margin-top: 6px;
		font-size: 0.875rem;
		line-height: 1.4;
		color: var(--ink-2);
	}
	@media (min-width: 900px) and (hover: hover) {
		.door-row li:hover,
		.door-row li:global([data-hot]),
		.door-row li:focus-within {
			flex-grow: 1.5;
		}
	}

	footer {
		position: relative;
		z-index: 0;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		gap: 20px clamp(32px, 6vw, 96px);
		align-items: start;
		padding: clamp(48px, 8svh, 88px) var(--gut) 28px;
		font-size: 0.875rem;
		line-height: 1.6;
		color: var(--ink-2);
	}
	footer .home {
		display: inline-flex;
		align-items: center;
		min-height: 24px;
		color: var(--ink);
	}
	address {
		font-style: normal;
	}
	footer a {
		color: inherit;
		text-decoration: underline transparent 1px;
		text-underline-offset: 3px;
		transition:
			color 0.2s ease,
			text-decoration-color 0.2s ease;
	}
	footer a:hover {
		color: var(--ink);
		text-decoration-color: currentColor;
	}
	footer nav {
		display: flex;
		gap: 0 clamp(28px, 4vw, 56px);
		font-family: var(--display);
		font-weight: 500;
	}
	footer nav a {
		line-height: 30px;
		white-space: nowrap;
	}

	@media (max-width: 899px) {
		.work {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 56px;
		}
		.pubs {
			--rail: 88px;
		}
		/* in one column the films go on down the same margin, past the news, to the doors */
		.news {
			padding-left: 88px;
		}
		.rows li {
			grid-template-columns: 72px minmax(0, 1fr);
			column-gap: 16px;
		}
		.tile {
			width: 72px;
			height: 96px;
		}
		.title {
			font-size: 1rem;
		}
		h2 {
			font-size: 1.5rem;
		}
		/* the doors turn on their side: one band to a row, its name under it */
		.door-row {
			flex-direction: column;
			gap: 26px;
		}
		.door {
			height: clamp(116px, 34vw, 230px);
		}
		.door img {
			object-position: 50% var(--fy);
		}
		.dname,
		.dabout {
			max-width: none;
		}
		.dname {
			margin-top: 10px;
		}
		.dabout {
			margin-top: 3px;
		}
		footer {
			grid-template-columns: minmax(0, 1fr);
		}
		footer nav {
			justify-content: start;
		}
		footer nav a,
		address a {
			line-height: 44px;
		}
	}
	@media (max-width: 899px) and (max-height: 520px) {
		.door-row {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 22px 16px;
		}
		.door {
			height: 34vh;
		}
		/* a low window: the footer lies along the foot of the page, so the doors stay in view */
		footer {
			grid-template-columns: minmax(0, 1fr) auto;
			row-gap: 10px;
			padding-top: 28px;
			padding-bottom: 16px;
		}
		footer .home {
			grid-column: 1 / -1;
		}
		footer nav ul:first-child {
			columns: 2;
			column-gap: clamp(28px, 4vw, 56px);
		}
		footer nav a,
		address a {
			line-height: 36px;
		}
	}
</style>
