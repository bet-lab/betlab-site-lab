<script lang="ts">
	// The walk: one unbroken shot, pinned while the page scrolls under it. The scroll is the camera's
	// step — up the lane to a wall, through the misted window into a cold room, on to the boiler, up
	// the stairs to the roof, over the parapet to the street, and up to the whole neighbourhood at
	// dusk. The words are a layer of their own: where the camera stops, a line or two stands in the
	// part of the picture that has room for it, and goes as the camera moves on. At the end the camera
	// stays on the neighbourhood: the five problems are said together, the same neighbourhood is
	// renovated in front of it, and the last words say who the programme trains for that future.
	//
	// On a screen held upright the picture is a box under the header and the words stand on the
	// ground beneath it, so the two never cover each other.
	import Lines from './Lines.svelte';
	import { FUTURE, OPENING, REVEAL, SCENES, SITE, WHOLE, type Ink, type Lines as LineSet, type Spot } from './copy.js';
	import { TALL, WIDE, media } from './media.js';
	import { reel } from './reel.js';
	import { REEL, SAY_AT, clamp, holdTime, said } from './timeline.js';
	import { back, calm, onframe, view } from './view.svelte.js';

	let { onfail }: { onfail: () => void } = $props();

	let track = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let box = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	/** The canvas has a picture on it. */
	let drawn = $state(false);
	/** The picture's box is narrower than it is wide enough for the film: the upright cut. */
	let upright = $state(false);
	/** Which of the things said is on the screen most: the picture's description follows it. */
	let here = $state(0);

	const cut = $derived(upright ? TALL : WIDE);

	type Say = { title: LineSet; line?: string; spot: Spot; ink: Ink; alt: string };
	const SAYS: Say[] = [
		{ title: OPENING.title, line: OPENING.lead, spot: OPENING.spot, ink: 'light', alt: OPENING.alt },
		...SCENES.map((s) => ({ title: s.title, line: s.line, spot: s.spot, ink: s.ink, alt: s.alt })),
		{ title: WHOLE.title, line: WHOLE.line, spot: WHOLE.spot, ink: 'light', alt: WHOLE.alt },
		{ title: FUTURE.title, line: FUTURE.line, spot: FUTURE.spot, ink: 'light', alt: FUTURE.alt },
		{ title: REVEAL.title, spot: REVEAL.spot, ink: 'light', alt: REVEAL.alt }
	];
	const LAST = SAYS.length - 1;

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
		if (!canvas || !track || !stage || !box || view.reduced || calm()) return;
		// The cut is known before anything is fetched, so the walk never starts on the other one.
		const want = measure(box);
		if (want !== upright) {
			upright = want;
			return;
		}
		const el = stage;
		const scroller = track;
		const shown = cut;
		drawn = false;
		const walk = reel(canvas, shown, (on) => (drawn = on), onfail);
		let target = 0;
		let now = -1;
		let raf = 0;

		const show = (p: number) => {
			walk.draw(p);
			let most = 0;
			for (let k = 0; k < SAYS.length; k++) {
				const o = said(SAY_AT[k], p);
				el.style.setProperty(`--s${k}`, o.toFixed(3));
				if (o > most) {
					most = o;
					here = k;
				}
			}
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
		});
		const sized = new ResizeObserver(() => walk.fit());
		sized.observe(canvas);
		walk.fit();
		walk.open();
		// The rest of the walk is fetched once the page has loaded, or at the first scroll.
		let waiting = 0;
		const fill = () => {
			removeEventListener('scroll', fill);
			removeEventListener('load', later);
			clearTimeout(waiting);
			walk.fill();
		};
		const later = () => (waiting = window.setTimeout(fill, 500));
		addEventListener('scroll', fill, { passive: true });
		if (document.readyState === 'complete') later();
		else addEventListener('load', later);

		back.to = (problem: number) => {
			const top = scroller.getBoundingClientRect().top + scrollY;
			scrollTo({ top: top + holdTime(SAY_AT[problem]) * (scroller.offsetHeight - el.offsetHeight) });
		};

		return () => {
			back.to = null;
			off();
			sized.disconnect();
			cancelAnimationFrame(raf);
			removeEventListener('scroll', fill);
			removeEventListener('load', later);
			clearTimeout(waiting);
			walk.stop();
		};
	});
</script>

<section class="walk" bind:this={track} style:--reel={REEL} aria-label="골목에서 동네까지">
	<div class="stage" bind:this={stage}>
		<div class="box" bind:this={box}>
			<!-- one poster for each shape of screen; the one the screen does not show is never fetched -->
			<img class="poster d" src={media('d/s0-poster.webp')} alt="" loading="lazy" decoding="async" />
			<img class="poster p" src={media('p/s0-poster.webp')} alt="" loading="lazy" decoding="async" />
			<div class="screen" role="img" aria-label={SAYS[here].alt}>
				<canvas bind:this={canvas} class:drawn></canvas>
			</div>
			{#each SAYS as s, k (k)}
				<div class="scrim {s.spot} {s.ink}" style:--o="var(--s{k}, {k === 0 ? 1 : 0})"></div>
			{/each}
			<div class="fade"></div>
		</div>
		<div class="says">
			{#each SAYS as s, k (k)}
				<div
					class="say {s.spot} {s.ink}"
					id={k > 0 && k <= SCENES.length ? `walk-${k}` : undefined}
					style:--o="var(--s{k}, {k === 0 ? 1 : 0})"
				>
					{#if k === 0}
						<h1 class="title hero"><Lines lines={s.title} /></h1>
					{:else}
						<h2 class="title" class:big={k === LAST}><Lines lines={s.title} /></h2>
					{/if}
					{#if s.line}<p class="line">{s.line}</p>{/if}
					{#if k === LAST}
						<p class="mark">
							<span class="name">{SITE.name}</span>
							<span class="motto">{SITE.motto}</span>
							<span class="house">{SITE.house}</span>
						</p>
					{/if}
				</div>
			{/each}
		</div>
	</div>
</section>

<style>
	.walk {
		height: calc((1 + var(--reel)) * 100svh);
		background: var(--ground);
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		--box-h: 100svh;
	}
	.box {
		position: absolute;
		inset: 0 0 auto 0;
		height: var(--box-h);
		overflow: hidden;
		background: #2a3542;
	}
	.poster {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 64% 50%;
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

	/* Each place's shade: one smooth falloff toward the corner its words stand in, there only while
	   the words are. */
	.scrim {
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: var(--o);
	}
	.scrim.top-left {
		background: radial-gradient(75% 85% at 4% 20%, rgb(7 12 19 / 0.72), rgb(7 12 19 / 0.48) 36%, rgb(7 12 19 / 0) 70%);
	}
	.scrim.bottom-left {
		background: radial-gradient(80% 85% at 4% 92%, rgb(7 12 19 / 0.8), rgb(7 12 19 / 0.55) 36%, rgb(7 12 19 / 0) 70%);
	}
	.scrim.right {
		background: radial-gradient(65% 90% at 96% 46%, rgb(7 12 19 / 0.72), rgb(7 12 19 / 0.46) 38%, rgb(7 12 19 / 0) 72%);
	}
	.scrim.top-right.dark {
		background: radial-gradient(55% 65% at 56% 22%, rgb(250 247 240 / 0.5), rgb(250 247 240 / 0.24) 40%, rgb(250 247 240 / 0) 72%);
	}
	/* the top edge under the header */
	.fade {
		position: absolute;
		inset: 0 0 auto 0;
		height: calc(var(--head-h) + 48px);
		pointer-events: none;
		background: linear-gradient(to bottom, rgb(7 12 19 / 0.5), rgb(7 12 19 / 0));
	}

	.says {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.say {
		position: absolute;
		width: min(38vw, 560px);
		opacity: var(--o);
		transform: translateY(calc((1 - var(--o)) * 14px));
		color: var(--ink);
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
	}
	.say.dark {
		color: var(--paper-ink);
		text-shadow: 0 1px 18px rgb(255 252 245 / 0.5);
	}
	.say.top-left {
		left: var(--pad);
		top: calc(var(--head-h) + 10svh);
	}
	.say.bottom-left {
		left: var(--pad);
		bottom: 10svh;
	}
	.say.right {
		right: var(--pad);
		top: 30svh;
		width: min(34vw, 500px);
	}
	/* the bright sky right of the sun, clear of the wall at the right edge */
	.say.top-right {
		left: 38vw;
		top: calc(var(--head-h) + 8svh);
		width: min(36vw, 520px);
	}
	.title {
		font-size: var(--fs-scene);
	}
	.title :global(.ln) {
		white-space: nowrap;
	}
	.title.hero {
		font-size: var(--fs-hero);
	}
	.title.big {
		font-size: var(--fs-reveal);
	}
	.line {
		margin-top: 16px;
		max-width: 30em;
		font-size: var(--fs-body);
		line-height: var(--lh-body);
		color: rgb(238 240 242 / 0.88);
	}
	.dark .line {
		color: rgb(26 31 38 / 0.86);
	}
	.mark {
		margin-top: 26px;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.name {
		font-size: 18px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
	}
	.motto {
		margin-top: 6px;
		font-size: var(--fs-body);
		color: rgb(238 240 242 / 0.88);
	}
	.house {
		margin-top: 6px;
		font-size: var(--fs-small);
		color: var(--ink-2);
	}

	/* A low wide screen: the words smaller and nearer the edges. */
	@media (min-aspect-ratio: 1/1) and (max-height: 520px) {
		.say {
			width: max(42vw, 300px);
		}
		.say.right,
		.say.top-right {
			width: max(38vw, 280px);
		}
		.say.top-left,
		.say.top-right {
			top: calc(var(--head-h) + 4svh);
		}
		/* too little sky to hold dark words clear of the roofs: light words on a shade */
		.say.dark,
		.say.dark .line {
			color: var(--ink);
			text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
		}
		.scrim.top-right.dark {
			background: radial-gradient(70% 85% at 62% 26%, rgb(7 12 19 / 0.66), rgb(7 12 19 / 0.4) 38%, rgb(7 12 19 / 0) 72%);
		}
		.say.right {
			top: auto;
			bottom: 8svh;
		}
		.say.bottom-left {
			bottom: 7svh;
		}
		.title,
		.title.big {
			font-size: 20px;
		}
		.title.hero {
			font-size: 24px;
		}
		.line {
			margin-top: 8px;
			font-size: 14px;
			line-height: 1.6;
		}
		.mark {
			margin-top: 12px;
		}
		.name {
			font-size: 15px;
		}
		.motto {
			font-size: 14px;
		}
	}

	/* A screen held upright: the picture is a box under the header, the words stand under it on the
	   ground. The box's lower edge melts into the ground. */
	@media (max-aspect-ratio: 1/1) {
		.stage {
			--panel: clamp(220px, 31svh, 340px);
			--box-h: calc(100svh - var(--panel));
			background: var(--ground);
		}
		.poster.d {
			display: none;
		}
		.poster.p {
			display: block;
			object-position: 50% 50%;
		}
		.box::after {
			content: '';
			position: absolute;
			inset: auto 0 0 0;
			height: 56px;
			background: linear-gradient(to bottom, rgb(11 19 28 / 0), var(--ground));
			pointer-events: none;
		}
		.scrim {
			display: none;
		}
		.says {
			inset: var(--box-h) 0 0 0;
		}
		.say,
		.say.right,
		.say.top-right,
		.say.top-left,
		.say.bottom-left {
			left: var(--pad);
			right: var(--pad);
			top: 14px;
			bottom: auto;
			width: auto;
			color: var(--ink);
			text-shadow: none;
		}
		.say.dark .line {
			color: rgb(238 240 242 / 0.86);
		}
		.line {
			margin-top: 12px;
			color: rgb(238 240 242 / 0.86);
		}
		.mark {
			margin-top: 18px;
		}
	}
	/* a short upright phone: the shorter lines first */
	@media (max-aspect-ratio: 1/1) and (max-height: 700px) {
		.line {
			margin-top: 8px;
			font-size: 14px;
			line-height: 1.6;
		}
	}
	/* the last words closer together, so the programme's name, motto and house stay on the ground
	   under the picture with room to spare (a square window 520px tall or less keeps the low-wide sizes) */
	@media (max-aspect-ratio: 1/1) and (min-height: 521px) and (max-height: 760px) {
		.title.big {
			font-size: 22px;
		}
		.mark {
			margin-top: 10px;
			gap: 0;
		}
		.name {
			font-size: 16px;
		}
		.motto {
			margin-top: 2px;
			font-size: 14px;
		}
		.house {
			margin-top: 2px;
		}
	}
</style>
