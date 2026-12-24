<script lang="ts">
	// From the desk out to the place. The page opens on the desk that 교과목 ends on: the finished model, and its section on
	// the sheet before it. A moment later the building itself stands there, on the model's board, under the lamp. Then, as
	// the page is scrolled, the place it belongs to grows out from it over the desk: the forecourt and the street, the
	// neighbours' houses, the hill behind. Day comes, and people stand in the forecourt with a drawing.
	//
	// Standing still (`still`: less motion asked for, no script, or the pictures did not come) it is the words, and under
	// them the place.
	import { FINE, planOf } from '../courses/plan.js';
	import { CUTS, LIES, PAPER, outline, within, type Cut } from '../courses/space.js';
	import PartTabs from '../PartTabs.svelte';
	import Phrases from '../Phrases.svelte';
	import { keep } from '../walk/keep.js';
	import Lines from '../walk/Lines.svelte';
	import type { Rect } from '../walk/media.js';
	import Sheet from '../walk/Sheet.svelte';
	import { clamp, smooth } from '../walk/timeline.js';
	import { calm, onframe, view } from '../walk/view.svelte.js';
	import { ALT, OPEN } from './copy.js';
	import { grower } from './grow.js';
	import { HELD, album, desk, heldAs, media } from './pictures.js';
	import { PLACE, between, whole } from './space.js';

	let { still = false, onfail }: { still?: boolean; onfail: () => void } = $props();

	const PLANS = { d: planOf(PAPER.d), p: planOf(PAPER.p) };
	/** The upright phone's own pictures: the same words as in the style sheet below. */
	const PHONE = '(max-width: 599px) and (max-aspect-ratio: 1/1)';

	/** The opening: a moment with the model, then the building turns into itself (ms). */
	const [HOLD, TURN] = [350, 1700];
	/** The scroll, in screens: how long the stage is held, and in which part of that the place comes. */
	const REEL = 1.35;
	const [FROM, TILL] = [0.04, 1.12];
	/** The forecourt is there: from now on there are people in it. They take a moment to come (ms), however the page is scrolled. */
	const [PEOPLE, ARRIVE] = [0.42, 750];

	let track = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	let plates = $state<Record<string, HTMLElement>>({});

	let cut = $state<Cut>('d');
	/** The canvas has a picture on it. */
	let drawn = $state(false);
	let alt = $state(ALT.model);

	$effect(() => {
		const q = matchMedia(PHONE);
		const set = () => (cut = q.matches ? 'p' : 'd');
		q.addEventListener('change', set);
		return () => q.removeEventListener('change', set);
	});

	$effect(() => {
		if (still || !track || !stage) return;
		return keep(track, stage);
	});

	$effect(() => {
		if (still || view.reduced || calm()) return;
		const want: Cut = matchMedia(PHONE).matches ? 'p' : 'd';
		if (want !== cut) {
			cut = want;
			return;
		}
		const [scroller, el, plate] = [track, stage, plates[want]];
		if (!canvas || !scroller || !el || !plate) return;
		const brush = grower(canvas, PLACE[want], onfail);
		if (!brush) {
			// nothing to draw on: the page standing still, once this has returned
			queueMicrotask(onfail);
			return;
		}
		drawn = false;
		let ready = false;
		const has = new Set<string>();
		const pictures = album(want, {
			came: (name) => {
				const own = heldAs(name);
				if (own) brush.take(own, pictures.get(name)!);
				has.add(own ?? 'desk');
				if (has.size <= HELD.length) return;
				ready = true;
				paint();
				drawn = true;
				tick();
			},
			fail: onfail
		});

		// ── where the photograph lies on a stage of this size ────────────────────────────────
		let [w, h] = [0, 0];
		/** How many px the page is scrolled while the stage is held. */
		let length = 1;
		/** The view the page opens with, as the style sheet lays it, and the last one. */
		let first: Rect;
		let end: Rect;
		const survey = () => {
			[w, h] = [el.clientWidth, el.clientHeight];
			const s = getComputedStyle(plate);
			const k = parseFloat(s.width) / LIES[want].w;
			first = { x: LIES[want].x - parseFloat(s.left) / k, y: LIES[want].y - parseFloat(s.top) / k, w: w / k, h: h / k };
			end = whole(want, first);
			length = Math.max(1, scroller.offsetHeight - h - parseFloat(getComputedStyle(scroller).paddingTop));
			brush.fit();
			follow();
			paint();
		};

		/** How far the page has been scrolled, in screens; the stage follows it a little behind. */
		let target = 0;
		let now = -1;
		let clock = 0;
		let crowd = -1;
		let raf = 0;
		let before = 0;
		let done = false;

		/** How far the place has come, 0 – 1. */
		const come = () => clamp((now - FROM) / (TILL - FROM));
		function paint() {
			if (!w || !ready || now < 0) return;
			const t = come();
			if (crowd < 0) crowd = t > PEOPLE ? 1 : 0;
			const turned = smooth(0, 1, (clock - HOLD) / TURN);
			// the camera draws back as the place grows; a phone's also goes over to the neighbours, once they are there
			const v = between(first, end, want === 'd' ? smooth(0.04, 1, t) : smooth(0.42, 1, t));
			const z = first.w / v.w;
			const by = (a: 'x' | 'y') => ((LIES[want][a] - v[a]) * w) / v.w - ((LIES[want][a] - first[a]) * w) / first.w;
			plate!.style.transform = t ? `translate(${by('x').toFixed(2)}px, ${by('y').toFixed(2)}px) scale(${z.toFixed(5)})` : '';
			plate!.style.setProperty('--off', smooth(0.42, 0.56, t).toFixed(3));
			brush!.draw({ view: v, turned, come: t, crowd, day: smooth(0.06, 0.62, t) });
			alt = t > 0.5 ? ALT.place : turned > 0.5 ? ALT.real : ALT.model;
		}
		function step(at: number) {
			raf = 0;
			const dt = before ? Math.min(50, at - before) : 16;
			before = at;
			const left = target - now;
			now = now < 0 || Math.abs(left) < 0.0004 || Math.abs(left) > 1.1 ? target : now + left * (1 - 0.8 ** (dt / 16.7));
			// a reader who scrolls does not wait for the building to turn
			clock = now > 0.5 ? HOLD + TURN : Math.min(HOLD + TURN, clock + dt * (1 + 5 * smooth(0, 0.3, now)));
			const there = come() > PEOPLE ? 1 : 0;
			crowd = crowd < 0 ? there : there ? Math.min(1, crowd + dt / ARRIVE) : Math.max(0, crowd - dt / ARRIVE);
			paint();
			if (now !== target || clock < HOLD + TURN || crowd !== there) tick();
			else before = 0;
		}
		function tick() {
			if (ready && !raf && !done) raf = requestAnimationFrame(step);
		}
		function follow() {
			if (!w) return;
			target = clamp(-scroller!.getBoundingClientRect().top / length) * REEL;
			if (now < 0) {
				now = target;
				// come upon in the middle: the building has turned already
				if (now > 0.5) clock = HOLD + TURN;
			}
			tick();
		}

		const sized = new ResizeObserver(survey);
		sized.observe(el);
		const undo = onframe(follow);
		return () => {
			done = true;
			undo();
			sized.disconnect();
			cancelAnimationFrame(raf);
			pictures.stop();
			brush.stop();
			plate.style.transform = '';
			plate.style.removeProperty('--off');
		};
	});
</script>

<section class="out" class:still style:--reel={REEL} bind:this={track} aria-labelledby="programs-title">
	<div class="words">
		<div class="tabs"><PartTabs /></div>
		<div class="open">
			<h1 id="programs-title"><Lines lines={OPEN.title} /></h1>
			<p>{#each OPEN.lead as l, i (i)}{i ? ' ' : ''}<span class="ln"><Phrases of={l} /></span>{/each}</p>
		</div>
	</div>
	{#if !still}
		<div class="stage" role="img" aria-label={alt} bind:this={stage}>
			{#each CUTS as c (c)}
				<div class="plate {c}" bind:this={plates[c]}>
					<img src={desk(c)} alt="" width={LIES[c].w * 2} height={Math.round(LIES[c].h * 2)} loading="lazy" decoding="async" fetchpriority="high" />
					<div class="ink" style="{within(PAPER[c].band, LIES[c])};clip-path:{outline(PAPER[c].seen, PAPER[c].band)}">
						{#each PLANS[c] as plan, i (i)}<Sheet {plan} at={{ x: 0, y: 0, k: 1 / FINE }} still part={PAPER[c].band} px={c === 'd' ? 1900 : 400} />{/each}
					</div>
				</div>
			{/each}
			<div class="shade"></div>
			<canvas class:drawn bind:this={canvas}></canvas>
		</div>
	{/if}
	<div class="place">
		<img class="d" src={media('d/out')} alt={ALT.place} width="3520" height="1850" loading="lazy" decoding="async" fetchpriority="high" />
		<img class="p" src={media('p/out')} alt={ALT.place} width="1300" height="2411" loading="lazy" decoding="async" fetchpriority="high" />
	</div>
</section>

<style>
	.out {
		position: relative;
		height: calc(var(--reel) * 100svh + 100svh);
		padding-top: var(--head-h);
		box-sizing: border-box;
		background: var(--ground);
		color: var(--ink);
		/* the measures of the stage: a hundredth of its height, and how far down an upright one the words come */
		--c: calc((100svh - var(--head-h)) / 100);
		--words: 176px;
	}
	.stage {
		position: sticky;
		top: var(--head-h);
		height: calc(100svh - var(--head-h));
		overflow: hidden;
		container-type: size;
	}
	.place {
		display: none;
	}

	/* ── the words: they lie over the dark of the wall, and go up with the page ── */
	.words {
		position: absolute;
		z-index: 1;
		inset: var(--head-h) 0 auto;
	}
	.tabs {
		padding-inline: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		--paper-ink: var(--ink);
		--paper-ink-3: rgb(238 240 242 / 0.78);
		--paper-rule: transparent;
		--lamp-deep: var(--glow);
	}
	.tabs :global(.strip) {
		margin-bottom: 0;
	}
	.open {
		padding: clamp(14px, 2.4svh, 26px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) 0;
	}
	.ln {
		display: block;
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	p {
		margin-top: clamp(4px, 1svh, 10px);
		color: rgb(238 240 242 / 0.9);
	}

	/* ── the desk: `--k` px to a unit of the photograph ── */
	.plate {
		position: absolute;
		/* the roof stands clear of the words, and the last view is never larger than this one */
		--k: max(100cqh / 1156.25, min(112cqh / 1156.25, (100cqh - var(--words) - 15px) / 751.25, 100cqw / 900));
		left: calc(50cqw - 1155 * var(--k));
		top: calc(100cqh - 1156.25 * var(--k));
		width: calc(2200 * var(--k));
		height: calc(1156.25 * var(--k));
		transform-origin: 0 0;
		will-change: transform;
	}
	.plate.p {
		display: none;
		--k: max(100cqw / 560, 100cqh / 1205.5);
		left: calc(50cqw - 280 * var(--k));
		/* on a short phone the desk's near edge is out of sight until the words have gone */
		top: max(100cqh - 1205.5 * var(--k), min(0px, var(--words) + 15px - 405 * var(--k)));
		width: calc(560 * var(--k));
		height: calc(1205.5 * var(--k));
	}
	/* the view goes on past this picture's left side: as it does, that side goes over into the dark */
	.plate.p::after {
		content: '';
		position: absolute;
		inset: 0 auto 0 0;
		width: 26%;
		background: linear-gradient(90deg, var(--ground), rgb(11 20 32 / 0));
		opacity: var(--off, 0);
	}
	.plate img,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.ink {
		position: absolute;
	}
	/* the header's own dark goes over into the wall's. It only lightens, so the lamp stays as it is */
	.shade {
		position: absolute;
		inset: 0 0 auto;
		height: 130px;
		background: linear-gradient(180deg, var(--ground), rgb(11 20 32 / 0));
		mix-blend-mode: lighten;
	}
	canvas {
		display: block;
		opacity: 0;
	}
	canvas.drawn {
		opacity: 1;
	}

	/* lying down: the words beside the building, as high as on the pages beside this one */
	@media (min-aspect-ratio: 5/4) and (min-width: 1000px), (min-aspect-ratio: 3/2) and (min-width: 600px) {
		.open {
			position: absolute;
			left: 0;
			top: calc(clamp(192px, 26 * var(--c), 252px) - clamp(18px, 2.6 * var(--c), 30px) - 1.34 * var(--fs-hero) - clamp(4px, var(--c), 12px) - 1.7 * var(--fs-body));
			padding-block: 0;
			padding-right: 0;
		}
		p {
			margin-top: clamp(4px, var(--c), 12px);
		}
		.plate {
			--k: max(min((100cqh - 80px) / 900, 100cqw / 1500), min(100cqw / 2200, 100cqh / 780), 100cqh / 1156.25);
			left: calc(50cqw - 1100 * var(--k));
			top: calc(100cqh - 1156.25 * var(--k) + max(0px, (900 * var(--k) - 100cqh) * 0.48));
		}
		/* in a window wider than the photograph, its sides go over into the dark */
		.plate::after {
			content: '';
			position: absolute;
			inset: 0;
			--fade: clamp(0px, 4 * (100cqw - 2200 * var(--k)), 16%);
			background: linear-gradient(90deg, var(--ground), rgb(11 20 32 / 0) var(--fade), rgb(11 20 32 / 0) calc(100% - var(--fade)), var(--ground));
		}
		/* on the side of the words the wall is the lighter of the two: there the header's dark covers it */
		.stage::before {
			content: '';
			position: absolute;
			z-index: 1;
			inset: 0 0 auto;
			height: 130px;
			background: linear-gradient(180deg, var(--ground), rgb(11 20 32 / 0));
			mask-image: linear-gradient(90deg, #000 40%, transparent 60%);
		}
		canvas {
			z-index: 2;
		}
	}
	/* a low window: the words from right under the tabs, in fewer lines, clear of what lies on the desk under them */
	@media (min-aspect-ratio: 2/1) and (min-width: 600px), (max-height: 700px) and (min-aspect-ratio: 5/4) and (min-width: 1000px) {
		.open {
			top: 74px;
		}
	}
	/* a phone on its side: the lines end where the model's board begins, 344 units left of the middle */
	@media (max-height: 480px) and (min-aspect-ratio: 3/2) and (min-width: 600px) {
		.open {
			top: 68px;
		}
		p {
			width: calc(50vw - 344 * min(100vw / 2200, (100svh - var(--head-h)) / 780) - var(--pad) - 4px);
		}
	}
	@media (max-width: 599px) and (max-aspect-ratio: 1/1) {
		.plate.d {
			display: none;
		}
		.plate.p {
			display: block;
		}
	}

	/* ── standing still: the words, and the place under them ── */
	.place img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 2200 / 1156;
		max-height: calc(100svh - var(--head-h));
		object-fit: cover;
		object-position: 50% 70%;
	}
	.place .p {
		display: none;
	}
	.still {
		height: auto;
	}
	.still .words,
	.still .open {
		position: relative;
		inset: auto;
	}
	.still .open {
		padding-block: clamp(14px, 2.4svh, 26px) clamp(24px, 3vw, 44px);
	}
	.still p {
		width: auto;
	}
	.still .place {
		display: block;
	}
	@media (scripting: none), (prefers-reduced-motion: reduce) {
		.out {
			height: auto;
		}
		.stage {
			display: none;
		}
		.words,
		.open {
			position: relative;
			inset: auto;
		}
		.open {
			padding-block: clamp(14px, 2.4svh, 26px) clamp(24px, 3vw, 44px);
		}
		p {
			width: auto;
		}
		.place {
			display: block;
		}
	}
	@media (max-width: 599px) and (max-aspect-ratio: 1/1) {
		.place .d {
			display: none;
		}
		.place .p {
			display: block;
			aspect-ratio: 4 / 5;
			object-position: 50% 82%;
		}
	}
</style>
