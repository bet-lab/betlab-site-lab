<script lang="ts">
	// The building, from its first hall to the open end of its terrace. Without script, or when
	// motion is turned down, the nine views are nine pictures read one after another, each with its
	// words. With motion the same markup becomes one pinned stage: scroll walks the camera from view
	// to view, and each view's words stand only while the camera rests there.
	import type { Attachment } from 'svelte/attachments';
	import { contact, fields, how, opening, reach, tools } from './content.js';
	import { still } from './media.js';
	import { LENGTH, STOPS } from './timeline.js';
	import { scrollTopFor, start } from './engine.js';

	let { onlive }: { onlive?: (live: boolean) => void } = $props();

	let live = $state(false);
	let view = $state(0);
	let track: HTMLElement | undefined;

	const TALL = '(max-width: 760px), (max-aspect-ratio: 1/1)';
	const alts = [opening.alt, ...fields.map((f) => f.alt), how.alt, tools.alt, reach.alt];
	const ids = ['opening', 'fields', 'field-2', 'field-3', 'field-4', 'field-5', 'about', 'open-source', 'contact'];
	const kinds = ['open', 'field', 'field', 'field', 'field', 'field', 'how', 'tools', 'reach'];
	const views = alts.map((alt, i) => ({ alt, id: ids[i], kind: kinds[i] }));

	const run: Attachment<HTMLElement> = (el) => {
		track = el;
		const calm = matchMedia('(prefers-reduced-motion: reduce)');
		let stop: (() => void) | undefined;
		const apply = () => {
			stop?.();
			stop = undefined;
			view = 0;
			live = !calm.matches;
			onlive?.(live);
			if (live) stop = start(el, (r) => (view = r.view));
		};
		apply();
		calm.addEventListener('change', apply);
		return () => {
			calm.removeEventListener('change', apply);
			stop?.();
			track = undefined;
		};
	};

	/** Walk to a view. False when the building is not a stage (the views are then plain sections). */
	export function walkTo(i: number): boolean {
		if (!track || !live) return false;
		goTo(i, true);
		return true;
	}

	function goTo(i: number, focus = false) {
		if (!track || !live) return;
		scrollTo({ top: scrollTopFor(track, STOPS[i]), behavior: 'smooth' });
		if (!focus) return;
		// The view's words take focus once the camera is there and they are on screen.
		const el = track.querySelector<HTMLElement>(`[data-words="${i}"]`);
		const until = performance.now() + 4000;
		const hand = () => {
			if (!el || !el.isConnected) return;
			if (el.style.pointerEvents === 'auto') el.focus({ preventScroll: true });
			else if (performance.now() < until) requestAnimationFrame(hand);
		};
		hand();
	}

	// A link reached by keyboard while its view's words are away: go to that view.
	function onFocusIn(i: number, e: FocusEvent) {
		if (!live || !track) return;
		if ((e.currentTarget as HTMLElement).style.pointerEvents === 'none') {
			scrollTo({ top: scrollTopFor(track, STOPS[i]) });
		}
	}
</script>

<div class="track" class:live style:--len={LENGTH + 1} {@attach run}>
	<div class="stage" data-stage>
		{#each views as v, i (v.id)}
			<section class="view k-{v.kind}" id={v.id} data-view={i} aria-labelledby="jv-title-{i}">
				<picture class="still" data-still>
					<source data-tall={TALL} media={TALL} srcset={still(i, 'tall')} width="1152" height="1440" />
					<img
						src={still(i, 'wide')}
						srcset="{still(i, 'wide')} 1600w, {still(i, 'wide-2x')} 2560w"
						sizes="100vw"
						width="1600"
						height="900"
						alt={v.alt}
						loading={i === 0 ? 'eager' : 'lazy'}
						fetchpriority={i === 0 ? 'high' : 'auto'}
						decoding={i === 0 ? 'sync' : 'async'}
					/>
				</picture>

				<div class="words" data-words={i} tabindex="-1" onfocusin={(e) => onFocusIn(i, e)}>
					{#if v.kind === 'open'}
						<h1 id="jv-title-{i}">{opening.title}</h1>
						<p class="body">{opening.body}</p>
						<p class="acts">
							<a class="go" href="mailto:{contact.email}">Start a project</a>
							<a
								class="more"
								href="#fields"
								onclick={(e) => {
									if (live) {
										e.preventDefault();
										goTo(1, true);
									}
								}}
							>
								See the fields we work in
							</a>
						</p>
					{:else if v.kind === 'field'}
						<h2 id="jv-title-{i}">{fields[i - 1].name}</h2>
						<p class="body">{fields[i - 1].line}</p>
					{:else if v.kind === 'how'}
						<h2 id="jv-title-{i}">{how.title}</h2>
						<ol class="steps">
							{#each how.steps as s (s.name)}
								<li>
									<strong>{s.name}</strong>
									<span>{s.line}</span>
								</li>
							{/each}
						</ol>
					{:else if v.kind === 'tools'}
						<h2 id="jv-title-{i}">{tools.title}</h2>
						<ul class="open">
							{#each tools.items as t (t.name)}
								<li>
									<a href={t.href}>{t.name}</a>
									<span class="license">{t.license}</span>
									<p>{t.what}</p>
								</li>
							{/each}
						</ul>
					{:else}
						<h2 id="jv-title-{i}">{reach.title}</h2>
						<p class="next">{reach.next}</p>
						<p class="mail"><a href="mailto:{contact.email}">{contact.email}</a></p>
						<p class="terms">
							<span>{contact.reply}</span>
							<span>{contact.office}</span>
						</p>
					{/if}
				</div>
			</section>
		{/each}

		<canvas class="walk" data-canvas aria-hidden="true"></canvas>
		<div class="grain" aria-hidden="true"></div>

		<nav class="rail" data-rail aria-label="Fields">
			<ol>
				{#each fields as f, i (f.name)}
					<li>
						<button type="button" aria-current={view === i + 1 ? 'step' : undefined} onclick={() => goTo(i + 1, true)}>
							{f.name}
						</button>
					</li>
				{/each}
			</ol>
		</nav>
		<span class="gauge" aria-hidden="true"><i></i></span>
	</div>
</div>

<style>
	/* ---------- one view: a picture and the words that stand on it ---------- */
	.track {
		position: relative;
		background: var(--jv-night);
		color: var(--jv-chalk);
	}
	.view {
		position: relative;
		min-height: calc(100svh - var(--jv-bar));
		overflow: hidden;
		scroll-margin-top: var(--jv-bar);
	}
	.still {
		position: absolute;
		inset: 0;
	}
	.still img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	/* Where the words stand, the picture is a shade darker: the dark side of a hall, or its floor. */
	.view::before {
		content: '';
		position: absolute;
		z-index: 3;
		inset: 0;
		pointer-events: none;
	}
	.k-open::before,
	.k-field::before {
		background: linear-gradient(90deg, rgb(13 15 17 / 0.66) 0%, rgb(13 15 17 / 0.4) 27%, rgb(13 15 17 / 0) 56%);
	}
	.k-how::before {
		background: linear-gradient(0deg, rgb(13 15 17 / 0.86) 0%, rgb(13 15 17 / 0.7) 20%, rgb(13 15 17 / 0) 46%);
	}
	.k-tools::before,
	.k-reach::before {
		content: none;
	}

	.words {
		position: absolute;
		z-index: 5;
		box-sizing: border-box;
		outline: none;
	}
	.k-open .words,
	.k-field .words {
		bottom: 0;
		left: 0;
		width: min(100%, calc(var(--jv-gutter) + var(--jv-col)));
		padding: 0 0 clamp(40px, 8.5svh, 88px) var(--jv-gutter);
	}
	.k-how .words {
		right: 0;
		bottom: 0;
		left: 0;
		display: grid;
		grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
		gap: 20px clamp(32px, 6vw, 96px);
		align-items: end;
		padding: 0 var(--jv-gutter) clamp(30px, 6svh, 60px);
	}
	/* The colonnade frames a block of sky: the two tools are set in it. */
	.k-tools .words {
		--sky: calc(max(100vw, (100svh - var(--jv-bar)) * 1.7778) * 0.313);
		top: 31%;
		left: 50%;
		/* The sky block sits a little left of centre, so the right edge gives up more than the left. */
		width: calc(var(--sky) - 68px);
		margin-left: calc((var(--sky) - 44px) / -2);
		color: var(--jv-ink);
	}
	.k-reach .words {
		top: clamp(40px, 13%, 120px);
		left: 0;
		width: min(100%, calc(var(--jv-gutter) + 46rem));
		padding-left: var(--jv-gutter);
		color: var(--jv-ink);
	}

	h1,
	h2 {
		margin: 0;
		font-weight: 420;
		letter-spacing: -0.028em;
		text-wrap: balance;
	}
	h1 {
		font-size: clamp(38px, 4vw, 60px);
		line-height: 1.04;
	}
	h2 {
		font-size: clamp(34px, 3.4vw, 50px);
		line-height: 1.06;
	}
	.k-how h2 {
		font-size: clamp(28px, 2.7vw, 40px);
		line-height: 1.1;
	}
	.k-tools h2 {
		font-size: clamp(26px, 2.5vw, 38px);
		line-height: 1.08;
	}
	p,
	ol,
	ul {
		margin: 0;
		padding: 0;
	}
	.body {
		margin-top: clamp(14px, 2svh, 22px);
		max-width: 30em;
		font-size: clamp(16px, 1.18vw, 17.5px);
		line-height: 1.55;
		color: color-mix(in srgb, currentColor 88%, transparent);
		text-wrap: pretty;
	}
	.acts {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 28px;
		margin-top: clamp(22px, 3.4svh, 34px);
	}
	.go {
		display: inline-flex;
		align-items: center;
		min-height: 46px;
		padding: 0 22px;
		border-radius: 2px;
		background: var(--jv-signal);
		color: var(--jv-ink);
		font-size: 15.5px;
		font-weight: 550;
		letter-spacing: -0.005em;
		text-decoration: none;
		transition: background-color 0.18s ease;
	}
	.go:hover {
		background: #ffd95a;
	}
	.more,
	.open a,
	.mail a {
		color: inherit;
		font-weight: 500;
		text-decoration: underline;
		text-decoration-thickness: 1.5px;
		text-underline-offset: 0.3em;
		transition: text-decoration-color 0.18s ease;
	}
	.more {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: 15.5px;
		text-decoration-color: var(--jv-signal);
	}
	.more:hover {
		text-decoration-color: currentColor;
	}
	a:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--jv-signal);
		outline-offset: 4px;
	}
	.k-tools a:focus-visible,
	.k-reach a:focus-visible {
		outline-color: var(--jv-ink);
	}

	.steps {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0 clamp(20px, 2.6vw, 40px);
		list-style: none;
	}
	.steps li {
		display: grid;
		gap: 6px;
		align-content: start;
		padding-top: 14px;
		border-top: 1px solid rgb(243 242 236 / 0.34);
	}
	.steps strong {
		font-size: clamp(16px, 1.3vw, 19px);
		font-weight: 520;
		letter-spacing: -0.012em;
		line-height: 1.25;
	}
	.steps span {
		font-size: 15px;
		line-height: 1.45;
		color: color-mix(in srgb, currentColor 84%, transparent);
	}

	.open {
		display: grid;
		margin-top: clamp(16px, 2.6svh, 26px);
		list-style: none;
	}
	.open li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 4px 16px;
		align-items: baseline;
		padding: 13px 0 15px;
		border-top: 1px solid rgb(21 23 26 / 0.3);
	}
	.open a {
		justify-self: start;
		font-size: clamp(17px, 1.4vw, 20px);
		letter-spacing: -0.012em;
		line-height: 1.25;
		text-decoration-color: rgb(21 23 26 / 0.5);
		text-decoration-thickness: 1px;
	}
	.open .license {
		font-size: 13px;
		font-weight: 450;
		color: #2c3036;
	}
	.open p {
		grid-column: 1 / -1;
		font-size: 15px;
		line-height: 1.4;
		color: #23262b;
	}
	.open a:hover,
	.mail a:hover {
		text-decoration-color: currentColor;
	}

	.next {
		margin-top: clamp(10px, 1.6svh, 16px);
		font-size: clamp(20px, 1.9vw, 27px);
		letter-spacing: -0.015em;
		line-height: 1.25;
	}
	.mail {
		margin-top: clamp(26px, 4.4svh, 44px);
		font-size: clamp(22px, 2.2vw, 32px);
		letter-spacing: -0.02em;
		line-height: 1.2;
	}
	.mail a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: 480;
		text-decoration-color: rgb(21 23 26 / 0.45);
	}
	.terms {
		display: flex;
		flex-wrap: wrap;
		gap: 2px 26px;
		margin-top: 12px;
		font-size: 15px;
		color: #2c3036;
	}

	.walk,
	.grain,
	.rail,
	.gauge {
		display: none;
	}

	/* ---------- the pinned stage ---------- */
	.track.live {
		height: calc((100svh - var(--jv-bar)) * var(--len));
	}
	.live .stage {
		position: sticky;
		top: var(--jv-bar);
		height: calc(100svh - var(--jv-bar));
		overflow: hidden;
		background: var(--jv-night);
		--cam: scale(1.02);
		--walk: 0;
	}
	.live .view {
		position: absolute;
		inset: 0;
		min-height: 0;
		overflow: visible;
		pointer-events: none;
		--lit: 0;
	}
	.live .view:first-child {
		--lit: 1;
	}
	.live .view::before {
		opacity: var(--lit);
	}
	.live .still {
		display: none;
		z-index: 0;
		opacity: 0;
		transform: var(--cam);
		will-change: transform;
	}
	.live .view:first-child .still,
	.live .still:global(.near) {
		display: block;
	}
	.live .view:first-child .still:not(:global(.near)),
	.live .still:global(.on) {
		opacity: 1;
	}
	.live .still:global(.near) {
		transition: opacity 0.25s linear;
	}
	.live .words {
		opacity: var(--lit);
		will-change: opacity, transform;
	}
	.live .view:first-child .words {
		pointer-events: auto;
	}
	.live .walk {
		display: block;
		position: absolute;
		inset: 0;
		z-index: 1;
		width: 100%;
		height: 100%;
		opacity: 0;
		transform: var(--cam);
		will-change: transform, opacity;
	}
	.live .grain {
		display: block;
		position: absolute;
		inset: 0;
		z-index: 2;
		opacity: 0.085;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 1.1 -0.2'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E");
		background-size: 220px 220px;
		pointer-events: none;
	}

	/* The rail: the five fields, where the camera is among them, and a way to walk straight to one. */
	.live .rail {
		display: block;
		position: absolute;
		z-index: 6;
		top: 44%;
		left: var(--jv-gutter);
		transform: translateY(-50%);
		opacity: 0;
		visibility: hidden;
	}
	.rail ol {
		display: grid;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.rail button {
		position: relative;
		display: block;
		height: 34px;
		padding: 0 0 0 18px;
		border: 0;
		background: none;
		color: rgb(243 242 236 / 0.74);
		font: inherit;
		font-size: 13.5px;
		font-weight: 450;
		letter-spacing: 0.004em;
		text-align: left;
		cursor: pointer;
		transition: color 0.2s ease;
	}
	.rail button::before {
		content: '';
		position: absolute;
		top: 50%;
		left: 0;
		width: 8px;
		height: 1px;
		background: currentColor;
		transition:
			width 0.25s ease,
			background-color 0.25s ease;
	}
	.rail button:hover,
	.rail button[aria-current] {
		color: var(--jv-chalk);
	}
	.rail button[aria-current]::before {
		width: 12px;
		height: 2px;
		margin-top: -1px;
		background: var(--jv-signal);
	}

	/* ---------- phones and upright screens: the picture is a window at the top, the words stand on
	   solid ground under it ---------- */
	@media (max-width: 760px), (max-aspect-ratio: 1/1) {
		.track {
			--window: min(64svh, calc(100svh - var(--jv-bar) - 304px));
		}
		.view {
			min-height: 0;
		}
		.view::before {
			content: none;
		}
		.still {
			position: relative;
			display: block;
			height: var(--window);
		}
		.words,
		.k-open .words,
		.k-field .words,
		.k-how .words,
		.k-tools .words,
		.k-reach .words {
			position: relative;
			inset: auto;
			display: block;
			width: auto;
			margin: 0;
			padding: 22px var(--jv-gutter) 40px;
			color: var(--jv-chalk);
		}
		h1,
		h2 {
			font-size: clamp(28px, 8vw, 36px);
			line-height: 1.08;
		}
		.k-how h2 {
			font-size: clamp(22px, 6.2vw, 26px);
			line-height: 1.12;
		}
		.body {
			margin-top: 12px;
			font-size: 16px;
			line-height: 1.5;
		}
		.acts {
			margin-top: 18px;
		}
		.steps {
			grid-template-columns: minmax(0, 1fr);
			gap: 8px;
			margin-top: 14px;
		}
		.steps li {
			grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
			gap: 12px;
			padding-top: 8px;
			border-top-color: rgb(243 242 236 / 0.22);
		}
		.steps strong {
			font-size: 14.5px;
		}
		.steps span {
			font-size: 13.5px;
			line-height: 1.36;
		}
		.open {
			margin-top: 12px;
		}
		.open li {
			padding: 10px 0 12px;
			border-top-color: rgb(243 242 236 / 0.22);
		}
		.open a {
			font-size: 17px;
		}
		.open .license,
		.open p,
		.terms {
			color: rgb(243 242 236 / 0.82);
		}
		.open a,
		.mail a {
			text-decoration-color: rgb(243 242 236 / 0.5);
		}
		.next {
			margin-top: 8px;
			font-size: 19px;
		}
		.mail {
			margin-top: 16px;
			font-size: 22px;
		}
		.k-tools a:focus-visible,
		.k-reach a:focus-visible {
			outline-color: var(--jv-signal);
		}

		.live .still,
		.live .walk,
		.live .grain {
			position: absolute;
			inset: 0 0 auto;
			height: var(--window);
		}
		.live .walk {
			width: 100%;
		}
		.live .words {
			position: absolute;
			inset: var(--window) 0 0;
			padding: 18px var(--jv-gutter) 0;
			background: var(--jv-night);
		}
		.live .rail {
			display: none;
		}
		/* A thin gauge under the window: how far along the walk the camera is. */
		.live .gauge {
			display: block;
			position: absolute;
			z-index: 6;
			top: calc(var(--window) - 1px);
			right: 0;
			left: 0;
			height: 2px;
			background: rgb(243 242 236 / 0.16);
		}
		.gauge i {
			position: absolute;
			inset: 0 auto 0 0;
			width: calc(var(--walk) * 100%);
			background: var(--jv-signal);
		}
	}
	@media (min-width: 761px) and (max-width: 1080px) and (min-aspect-ratio: 1/1) {
		.k-how .words {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-height: 620px) and (min-width: 761px) {
		.live .rail {
			display: none;
		}
	}
</style>
