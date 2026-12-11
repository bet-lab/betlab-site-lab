<script lang="ts">
	// The film: a row of cuts, pinned while the page scrolls under it. After the old neighbourhood
	// from a roof, five places each come three times — as they are, as design answers them, as
	// engineering answers them — and the cut between them falls where the two pictures share a shape
	// in the same place of the screen. Then the future: the renovated health centre at dusk, and the
	// same neighbourhood as the opening from the same roof, renovated, the camera rising into the sky.
	// Last, over that sky, who will make that future, and the programme's name.
	//
	// The words of a place stand on a small plate in the lower left corner, like the record sheet
	// pinned beside a drawing: the place, then the problem, design's answer and engineering's answer,
	// a row added with each cut, the newest dark and the older ones greyed. On a screen held upright
	// the picture is a box under the header and the plate's rows stand on the ground beneath it, one at
	// a time, so the two never cover each other.
	import Lines from './Lines.svelte';
	import { FIELDS, FUTURE, OPENING, REVEAL, SITE, TAGS } from './copy.js';
	import { TALL, WIDE, media } from './media.js';
	import { reel } from './reel.js';
	import { FIELD_AT, REEL, clamp, future, holdOf, holdTime, line, moment, opening, record, reveal, stillPlace } from './timeline.js';
	import { back, calm, onframe, view } from './view.svelte.js';

	let { onfail }: { onfail: () => void } = $props();

	let track = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let box = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	let words = $state<HTMLElement>();
	let end = $state<HTMLElement>();
	/** The canvas has a picture on it. */
	let drawn = $state(false);
	/** The picture's box is not much wider than tall: the upright cut. */
	let upright = $state(false);
	/** The still the film stands on most: the picture's description follows it. */
	let here = $state(0);

	const cut = $derived(upright ? TALL : WIDE);

	/** What each still shows, for a reader who does not see it. */
	const ALTS = [OPENING.alt, ...FIELDS.flatMap((f) => f.alts), ...FUTURE.alts];

	const two = (n: number) => String(n + 1).padStart(2, '0');

	/** The box is upright when it is not much wider than tall. */
	const measure = (el: HTMLElement) => el.clientWidth / Math.max(1, el.clientHeight) < 1.05;

	$effect(() => {
		if (!box) return;
		const el = box;
		const sized = new ResizeObserver(() => (upright = measure(el)));
		sized.observe(el);
		return () => sized.disconnect();
	});

	$effect(() => {
		if (!canvas || !track || !stage || !box || !words || !end || view.reduced || calm()) return;
		// The cut is known before anything is fetched, so the film never starts on the other one.
		const want = measure(box);
		if (want !== upright) {
			upright = want;
			return;
		}
		const el = stage;
		const scroller = track;
		const layer = words;
		const last = end;
		const shown = cut;
		// beside the picture (upright) the words wait for the cut; on it they leave the clip clear
		const late = upright;
		drawn = false;
		const film = reel(canvas, shown, (on) => (drawn = on), onfail);
		let target = 0;
		let now = -1;
		let raf = 0;

		const set = (name: string, v: number) => el.style.setProperty(name, v.toFixed(3));
		const show = (p: number) => {
			film.draw(p);
			set('--open', opening(p, late));
			set('--future', future(p, late));
			set('--reveal', reveal(p));
			for (let f = 0; f < FIELDS.length; f++) {
				set(`--r${f}`, record(f, p, late));
				const l = [0, 1, 2].map((c) => line(f, c, p));
				for (let c = 0; c < 3; c++) {
					set(`--l${f}${c}`, l[c]);
					// the newest row is the one whose next has not come yet
					set(`--n${f}${c}`, c < 2 ? l[c] * (1 - l[c + 1]) : l[c]);
				}
			}
			here = Math.min(ALTS.length - 1, Math.round(stillPlace(moment(p))));
		};
		const step = () => {
			raf = 0;
			now = now < 0 ? target : now + (target - now) * 0.2;
			if (Math.abs(target - now) < 0.0002) now = target;
			show(now);
			if (now !== target) raf = requestAnimationFrame(step);
		};
		const off = onframe(() => {
			const r = scroller.getBoundingClientRect();
			const length = r.height - el.offsetHeight;
			target = length > 0 ? clamp(-r.top / length) : 0;
			if (!raf) raf = requestAnimationFrame(step);
			// Once the film is over the stage climbs with the page; the reveal's words go before they
			// reach the header, so the name never stands under the header's own name.
			const up = Math.max(0, el.offsetHeight - r.bottom);
			if (up <= 0) return set('--stay', 1);
			const head = parseFloat(getComputedStyle(el).getPropertyValue('--head-h')) || 0;
			const room = layer.offsetTop + last.offsetTop - head;
			const span = clamp(room, 16, 96);
			set('--stay', clamp((Math.max(room, span) - up) / span));
		});
		const sized = new ResizeObserver(() => film.fit());
		sized.observe(canvas);
		film.fit();
		film.open();
		// The rest of the film is fetched once the page has loaded, or at the first scroll.
		let waiting = 0;
		const fill = () => {
			removeEventListener('scroll', fill);
			removeEventListener('load', later);
			clearTimeout(waiting);
			film.fill();
		};
		const later = () => (waiting = window.setTimeout(fill, 500));
		addEventListener('scroll', fill, { passive: true });
		if (document.readyState === 'complete') later();
		else addEventListener('load', later);

		back.to = (field: number) => {
			const top = scroller.getBoundingClientRect().top + scrollY;
			scrollTo({ top: top + holdTime(holdOf(FIELD_AT[field])) * (scroller.offsetHeight - el.offsetHeight) });
			// the reader goes on from the place's words, not from the strip they pressed
			document.getElementById(`field-${field}`)?.focus({ preventScroll: true });
		};

		return () => {
			back.to = null;
			off();
			sized.disconnect();
			cancelAnimationFrame(raf);
			removeEventListener('scroll', fill);
			removeEventListener('load', later);
			clearTimeout(waiting);
			film.stop();
		};
	});
</script>

<section class="film" bind:this={track} style:--reel={REEL} aria-label="다섯 자리의 문제와 두 갈래의 답">
	<div class="stage" bind:this={stage}>
		<div class="box" bind:this={box}>
			<!-- one poster for each shape of screen; the one the screen does not show is never fetched -->
			<img class="poster d" src={media('d/o1-poster.webp')} alt="" loading="lazy" decoding="async" />
			<img class="poster p" src={media('p/o1-poster.webp')} alt="" loading="lazy" decoding="async" />
			<div class="screen" role="img" aria-label={ALTS[here]}>
				<canvas bind:this={canvas} class:drawn></canvas>
			</div>
			<div class="scrim open"></div>
			<div class="scrim ahead"></div>
			<div class="scrim end"></div>
			<div class="fade"></div>
		</div>
		<div class="words" bind:this={words}>
			<div class="opening">
				<h1 class="hero"><Lines lines={OPENING.title} /></h1>
				<p class="lead">{OPENING.lead}</p>
			</div>
			{#each FIELDS as f, k (f.name)}
				<article class="plate" id="field-{k}" tabindex="-1" style:--r="var(--r{k}, 0)">
					<h2 class="head">
						<span class="no">{two(k)}</span>
						<span class="name">{f.name}</span>
						<span class="place">{f.place}</span>
					</h2>
					<div class="ticks" aria-hidden="true">
						{#each TAGS as t, c (t)}<span style:--n="var(--n{k}{c}, 0)">{t}</span>{/each}
					</div>
					<dl class="rows">
						{#each TAGS as t, c (t)}
							<div class="row" style:--l="var(--l{k}{c}, 0)" style:--n="var(--n{k}{c}, 0)">
								<dt>{t}</dt>
								<dd>{f.lines[c]}</dd>
							</div>
						{/each}
					</dl>
				</article>
			{/each}
			<div class="future">
				<h2 class="hero"><Lines lines={FUTURE.title} /></h2>
				<p class="lead"><Lines lines={FUTURE.lead} /></p>
			</div>
			<div class="reveal" bind:this={end}>
				<h2 class="close"><Lines lines={REVEAL.title} /></h2>
				<p class="motto">{SITE.motto}</p>
				<p class="mark">
					<span class="name">{SITE.name}</span>
					<span class="house">{SITE.house}</span>
				</p>
			</div>
		</div>
	</div>
</section>

<style>
	.film {
		height: calc((1 + var(--reel)) * 100svh);
		background: var(--ground);
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		--box-h: 100svh;
		--open: 1;
		--future: 0;
		--reveal: 0;
	}
	.box {
		position: absolute;
		inset: 0 0 auto 0;
		height: var(--box-h);
		overflow: hidden;
		background: #2b3036;
	}
	.poster {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 50%;
	}
	.poster.p {
		display: none;
	}
	.screen,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	canvas {
		display: block;
		opacity: 0;
	}
	canvas.drawn {
		opacity: 1;
	}

	/* the opening's shade, in the lower left where its words stand; the end's, along the sky */
	.scrim {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.scrim.open {
		opacity: var(--open);
		background: radial-gradient(85% 90% at 2% 96%, rgb(9 11 13 / 0.78), rgb(9 11 13 / 0.5) 38%, rgb(9 11 13 / 0) 72%);
	}
	.scrim.ahead {
		opacity: var(--future);
		background: radial-gradient(80% 75% at 0% 12%, rgb(9 13 20 / 0.62), rgb(9 13 20 / 0.36) 40%, rgb(9 13 20 / 0) 72%);
	}
	.scrim.end {
		opacity: var(--reveal);
		background: radial-gradient(70% 60% at 50% 26%, rgb(14 24 40 / 0.46), rgb(14 24 40 / 0) 70%);
	}
	/* the top edge under the header */
	.fade {
		position: absolute;
		inset: 0 0 auto 0;
		height: calc(var(--head-h) + 48px);
		pointer-events: none;
		background: linear-gradient(to bottom, rgb(9 11 13 / 0.5), rgb(9 11 13 / 0));
	}

	.words {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	/* the opening: large, light, in the lower left */
	.opening {
		position: absolute;
		left: var(--pad);
		bottom: 11svh;
		width: min(46vw, 640px);
		opacity: var(--open);
		transform: translateY(calc((1 - var(--open)) * -10px));
		text-shadow: 0 1px 2px rgb(5 7 9 / 0.35), 0 1px 18px rgb(5 7 9 / 0.5);
	}
	.hero {
		font-size: var(--fs-hero);
	}
	.hero :global(.ln),
	.close :global(.ln) {
		white-space: nowrap;
	}
	/* the future: the opening's size and voice, in the sky at the upper left, so the renovated roofs
	   below stand clear */
	.future {
		position: absolute;
		left: var(--pad);
		top: calc(var(--head-h) + 6svh);
		width: min(46vw, 640px);
		opacity: var(--future);
		transform: translateY(calc((1 - var(--future)) * 10px));
		text-shadow: 0 1px 2px rgb(5 7 9 / 0.35), 0 1px 18px rgb(5 7 9 / 0.5);
	}
	.lead {
		margin-top: 18px;
		max-width: 30em;
		color: rgb(238 240 241 / 0.9);
	}

	/* a place's plate: the drawing sheet, square, no line on one side */
	.plate:focus {
		outline: none;
	}
	.plate {
		position: absolute;
		left: var(--pad);
		bottom: 7svh;
		width: min(420px, 36vw);
		box-sizing: border-box;
		padding: 18px 22px 16px;
		background: rgb(241 238 232 / 0.95);
		color: var(--paper-ink);
		opacity: var(--r);
		transform: translateY(calc((1 - var(--r)) * 12px));
	}
	.head {
		display: grid;
		grid-template-columns: auto auto 1fr;
		align-items: baseline;
		gap: 10px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		line-height: 1.5;
		padding-bottom: 10px;
		border-bottom: 1px solid var(--paper-rule);
	}
	.no {
		font-variant-numeric: tabular-nums;
		color: var(--paper-accent);
	}
	.place {
		justify-self: end;
		font-weight: var(--fw-body);
		color: var(--paper-ink-3);
	}
	.ticks {
		display: none;
	}
	.rows {
		margin: 0;
		display: flex;
		flex-direction: column;
	}
	.row {
		display: grid;
		grid-template-columns: 2.6em 1fr;
		gap: 10px;
		max-height: calc(var(--l) * 6em);
		overflow: hidden;
		opacity: calc(var(--l) * (0.42 + 0.58 * var(--n)));
		padding-top: calc(var(--l) * 10px);
	}
	dt {
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		line-height: 1.95;
		color: var(--paper-ink-3);
		letter-spacing: 0;
	}
	dd {
		margin: 0;
		font-size: var(--fs-small);
		line-height: 1.62;
		text-wrap: balance;
	}

	/* the end, in the wide dusk sky the camera rose into: who will make that future, the motto, then
	   the programme's name and its house */
	.reveal {
		position: absolute;
		left: 50%;
		top: calc(var(--head-h) + 10svh);
		width: min(80vw, 760px);
		transform: translate(-50%, calc((1 - var(--reveal)) * 12px));
		opacity: calc(var(--reveal) * var(--stay, 1));
		text-align: center;
		text-shadow: 0 1px 2px rgb(5 10 20 / 0.3), 0 1px 22px rgb(5 10 20 / 0.42);
	}
	.close {
		font-size: var(--fs-reveal);
	}
	.motto {
		margin-top: 14px;
		color: rgb(238 240 241 / 0.88);
	}
	.mark {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		margin-top: 30px;
	}
	.mark .name {
		font-size: 20px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
	}
	.mark .house {
		font-size: var(--fs-small);
		color: rgb(238 240 241 / 0.82);
	}

	/* A low wide screen: the words smaller and nearer the edges. */
	@media (min-aspect-ratio: 1/1) and (max-height: 520px) {
		.opening,
		.future {
			bottom: 8svh;
			width: max(52vw, 320px);
		}
		/* the sky is low: the future's words stand where the opening's did, on the same shade */
		.future {
			top: auto;
		}
		.scrim.ahead {
			background: radial-gradient(85% 90% at 2% 96%, rgb(9 11 13 / 0.78), rgb(9 11 13 / 0.5) 38%, rgb(9 11 13 / 0) 72%);
		}
		.hero {
			font-size: 24px;
		}
		.lead {
			margin-top: 8px;
			font-size: 14px;
			line-height: 1.6;
		}
		.plate {
			bottom: 5svh;
			width: max(44vw, 300px);
			padding: 10px 16px 10px;
		}
		.head {
			padding-bottom: 6px;
		}
		.row {
			padding-top: calc(var(--l) * 6px);
		}
		dd {
			font-size: 13px;
			line-height: 1.5;
		}
		dt {
			line-height: 1.7;
		}
		/* the sky is low: each line of the end on one line, the name and its house side by side */
		.reveal {
			top: calc(var(--head-h) + 2svh);
			width: calc(100% - 2 * var(--pad));
		}
		.close {
			font-size: 20px;
		}
		.close :global(.ln) {
			display: inline;
		}
		.close :global(.ln + .ln)::before {
			content: ' ';
		}
		.motto {
			margin-top: 4px;
			font-size: 13px;
			line-height: 1.6;
		}
		.mark {
			flex-direction: row;
			justify-content: center;
			align-items: baseline;
			gap: 10px;
			margin-top: 8px;
		}
		.mark .name {
			font-size: 15px;
		}
		.mark .house {
			font-size: 12px;
		}
	}
	/* a very low wide screen: the older rows go, only the newest stands */
	@media (min-aspect-ratio: 1/1) and (max-height: 360px) {
		.rows {
			display: grid;
		}
		.row {
			grid-area: 1 / 1;
			max-height: none;
			opacity: var(--n);
		}
	}

	/* A screen held upright: the picture is a box under the header, the words stand under it on the
	   ground. The box's lower edge melts into the ground. */
	@media (max-aspect-ratio: 1/1) {
		.stage {
			--panel: clamp(176px, 22svh, 240px);
			--box-h: calc(100svh - var(--panel));
			background: var(--ground);
		}
		.poster.d {
			display: none;
		}
		.poster.p {
			display: block;
		}
		.box::after {
			content: '';
			position: absolute;
			inset: auto 0 0 0;
			height: 48px;
			background: linear-gradient(to bottom, rgb(18 21 24 / 0), var(--ground));
			pointer-events: none;
		}
		.scrim {
			display: none;
		}
		.words {
			inset: var(--box-h) 0 0 0;
		}
		.opening,
		.plate,
		.future,
		.reveal {
			left: var(--pad);
			right: var(--pad);
			top: 12px;
			bottom: auto;
			width: auto;
			transform: translateY(calc((1 - var(--o, 1)) * 10px));
			text-shadow: none;
			text-align: left;
		}
		.opening {
			--o: var(--open);
		}
		.future {
			--o: var(--future);
		}
		.reveal {
			--o: var(--reveal);
		}
		.lead {
			margin-top: 10px;
			font-size: 14px;
			line-height: 1.62;
		}
		.plate {
			--o: var(--r);
			padding: 0;
			background: none;
			color: var(--ink);
		}
		.head {
			border-bottom-color: var(--rule);
			padding-bottom: 8px;
		}
		.no {
			color: var(--glow);
		}
		.place {
			color: var(--ink-3);
		}
		.ticks {
			display: flex;
			gap: 16px;
			margin-top: 10px;
			font-size: var(--fs-tiny);
			font-weight: var(--fw-ui);
			letter-spacing: 0;
		}
		.ticks span {
			color: var(--ink);
			opacity: calc(0.36 + 0.64 * var(--n));
		}
		.rows {
			display: grid;
			margin-top: 6px;
		}
		.row {
			grid-area: 1 / 1;
			grid-template-columns: 1fr;
			max-height: none;
			padding-top: 0;
			opacity: var(--n);
		}
		dt {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		dd {
			font-size: var(--fs-small);
			line-height: 1.62;
			color: rgb(238 240 241 / 0.9);
		}
		.close {
			font-size: 22px;
		}
		.motto {
			margin-top: 6px;
			font-size: 13px;
			line-height: 1.6;
			white-space: nowrap;
		}
		.mark {
			align-items: flex-start;
			margin-top: 12px;
		}
		.mark .name {
			font-size: 15px;
		}
		.mark .house {
			font-size: 13px;
			color: var(--ink-2);
		}
	}
</style>
