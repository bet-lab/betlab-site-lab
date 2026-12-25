<script lang="ts">
	// The place that is still free. An old house, four people before it looking up at it, and room among them for one more. The
	// tracing paper lies over all of it from the start, and a pencil draws that one in: where they will stand, the outline, the
	// clothes, the shade. As the page is scrolled the paper is rolled up from the foot, and where it has gone the one who was
	// drawn stands there. Then the camera draws back to the house the five are looking at, and in the sky over its roof the page
	// says who may apply.
	//
	// Standing still (`still`: less motion asked for, no script, or the pictures did not come) it is the first screen with the
	// drawing finished, and under it the photograph with everybody there.
	import PartTabs from '../PartTabs.svelte';
	import Phrases from '../Phrases.svelte';
	import type { Notice } from '../content.js';
	import { noticePath } from '../press/notices.js';
	import { to } from '../site.js';
	import { between, type Cam } from '../walk/cam.js';
	import { keep } from '../walk/keep.js';
	import Lines from '../walk/Lines.svelte';
	import { media as land } from '../walk/media.js';
	import { rollAt } from '../walk/roll.js';
	import Sheet from '../walk/Sheet.svelte';
	import { clamp, smooth } from '../walk/timeline.js';
	import { calm, onframe, view } from '../walk/view.svelte.js';
	import { ALT, OPEN, WHO } from './copy.js';
	import { painter } from './paint.js';
	import { DEEP, DETAIL, MARKS, OUTLINE } from './person.js';
	import { album, media } from './pictures.js';
	import Roll from './Roll.svelte';
	import { DRAWN, LIES, whole, type Cut } from './space.js';

	let { still = false, call, onfail }: { still?: boolean; call?: Notice; onfail: () => void } = $props();

	/** A closer picture that did not come leaves nothing in its place: the wide one is under it. */
	const leave = (e: Event) => ((e.currentTarget as HTMLElement).style.display = 'none');

	const PERSON = { gone: [], new: [...MARKS, ...OUTLINE, ...DETAIL, ...DEEP] };
	/** The upright phone's own pictures: the same words as in the style sheet below. */
	const PHONE = '(max-width: 599px) and (max-aspect-ratio: 1/1)';

	/** The opening: a moment with the place still free, then the drawing (ms). */
	const [HOLD, DRAW] = [450, 4300];
	/** The outline is a third of the strokes, and is drawn with care: it gets the longer half of the time. */
	const pace = (t: number) => (t < 0.56 ? (t / 0.56) * 0.34 : 0.34 + ((t - 0.56) / 0.44) * 0.66);
	/** The scroll, in screens: how long the stage is held, and in which parts of that the paper goes up, the camera back, the words come. */
	const REEL = 1.36;
	const [LIFT, BACK, WORDS] = [[0.03, 0.84], [0.62, 1.2], [1.02, 1.2]] as const;

	let track = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let plate = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	let paper = $state<HTMLElement>();
	let ink = $state<HTMLElement>();
	let who = $state<HTMLElement>();
	let sheet = $state<Sheet>();
	let roll = $state<Roll>();

	let cut = $state<Cut>('d');
	/** The canvas has a picture on it. */
	let drawn = $state(false);
	let alt = $state(ALT.drawn);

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
		if (!canvas || !track || !stage || !plate || !paper || !ink || !who || !sheet || !roll) return;
		const [scroller, el, plateEl, paperEl, inkEl, whoEl, pencil, tube] = [track, stage, plate, paper, ink, who, sheet, roll];
		drawn = false;
		const pictures = album(want, {
			came: () => (paint(), tick(), more()),
			// the last of them is not missed: without it the house is only less sharp
			fail: () => pictures.get('one') || onfail()
		});
		const brush = painter(canvas, want, pictures);
		if (!brush) {
			// no canvas to draw on: the page standing still, once this has returned
			queueMicrotask(onfail);
			return () => pictures.stop();
		}

		// ── where everything stands on a stage of this size ──────────────────────────────────
		let [w, h] = [0, 0];
		/** How many px the page is scrolled while the stage is held. */
		let length = 1;
		/** The view the page opens with, as the style sheet lays it, and the last one. */
		let first: Cam;
		let last: Cam;
		const survey = () => {
			[w, h] = [el.clientWidth, el.clientHeight];
			const s = getComputedStyle(plateEl);
			const r = LIES[want];
			const k = parseFloat(s.width) / r.w;
			first = { k, x: r.x - parseFloat(s.left) / k, y: r.y - parseFloat(s.top) / k };
			last = whole(want, first, w, h, whoEl.offsetTop + whoEl.offsetHeight + clamp(h * 0.03, 8, 26));
			length = Math.max(1, scroller.offsetHeight - h - parseFloat(getComputedStyle(scroller).paddingTop));
			brush.fit();
			follow();
			paint();
			more();
		};
		/** The house once more, when all the others are here and the last view is larger than they are. */
		const more = () => void (w && pictures.get('one') && brush.short(last) && pictures.fill());

		/** How far the page has been scrolled, in screens; the stage follows it a little behind. */
		let target = 0;
		let now = -1;
		let clock = 0;
		let raf = 0;
		let before = 0;
		let done = false;
		const ready = () => !!pictures.get(`${want}/wide`) && !!pictures.get(`${want}/near`);

		function paint() {
			if (!w || now < 0 || !ready()) return;
			// the paper stays where it is until the one under it is there
			const off = pictures.get('one') ? smooth(...LIFT, now) : 0;
			const cam = between(first, last, smooth(...BACK, now));
			const edge = off > 0 && off < 1 ? rollAt(1 - off, h, w) : null;
			if (brush!.draw(cam, off >= 1 ? 'all' : edge)) drawn = true;
			else if (brush!.lost()) drawn = false;

			paperEl.style.visibility = off < 1 ? 'visible' : 'hidden';
			paperEl.style.clipPath = edge ? `polygon(0 0, 100% 0, 100% ${edge[1].toFixed(1)}px, 0 ${edge[0].toFixed(1)}px)` : '';
			tube.set(edge, w, off);
			// what is drawn lies on the photograph, and goes with it
			const at = (c: Cam, a: 'x' | 'y') => (DRAWN[a] - c[a]) * c.k;
			inkEl.style.transform = cam === first ? '' : `translate(${(at(cam, 'x') - at(first, 'x')).toFixed(2)}px, ${(at(cam, 'y') - at(first, 'y')).toFixed(2)}px) scale(${(cam.k / first.k).toFixed(5)})`;
			pencil.set(DRAWN, DRAWN.w * first.k, { on: off < 1 ? 1 : 0, gone: 0, new: pace(clamp((clock - HOLD) / DRAW)) });
			whoEl.style.setProperty('--o', smooth(...WORDS, now).toFixed(3));
			alt = off > 0.5 ? ALT.there : ALT.drawn;
		}
		/** One frame: the page's time follows the scroll, and the pencil's clock runs while its picture is there. */
		function step(at: number) {
			raf = 0;
			const dt = before ? Math.min(50, at - before) : 16;
			before = at;
			const left = target - now;
			now = now < 0 || Math.abs(left) < 0.0004 || Math.abs(left) > 1.1 ? target : now + left * (1 - 0.8 ** (dt / 16.7));
			const long = HOLD + DRAW;
			// a reader who scrolls does not wait for the drawing
			if (ready()) clock = Math.max(Math.min(long, clock + dt), long * smooth(0, 0.2, now));
			paint();
			if (now !== target || (ready() && clock < long)) tick();
			else before = 0;
		}
		function tick() {
			if (!raf && !done && ready()) raf = requestAnimationFrame(step);
		}
		function follow() {
			if (!w) return;
			target = clamp(-scroller!.getBoundingClientRect().top / length) * REEL;
			if (now < 0) {
				now = target;
				if (now > 0.2) clock = HOLD + DRAW;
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
			paperEl.style.cssText = inkEl.style.cssText = '';
			whoEl.style.setProperty('--o', '0');
			tube.set(null);
			pencil.set(DRAWN, 1, { on: 0, gone: 0, new: 0 });
		};
	});
</script>

{#snippet terms()}
	<h2>{WHO.name}</h2>
	<p><Phrases of={WHO.who} /></p>
	<p class="and">{#each WHO.more as s, i (i)}{i ? ' ' : ''}<span class="ln"><Phrases of={s} /></span>{/each}</p>
{/snippet}

<section class="free" class:still style:--reel={REEL} bind:this={track} aria-labelledby="apply-title">
	<div class="tabs"><PartTabs /></div>
	<div class="stage" bind:this={stage}>
		<div class="in">
			<!-- the photograph where the canvas will draw it -->
			<div class="plate" bind:this={plate}>
				<img class="wide" src={media('d/wide')} alt={still ? ALT.drawn : ''} width="2400" height="1029" loading="lazy" decoding="async" fetchpriority="high" />
				<img class="wide near" src={media('d/near')} alt="" width="2992" height="1595" loading="lazy" decoding="async" fetchpriority="high" onerror={leave} />
				<img class="tall" src={media('p/wide')} alt={still ? ALT.drawn : ''} width="1060" height="1885" loading="lazy" decoding="async" fetchpriority="high" />
				<img class="tall near" src={media('p/near')} alt="" width="907" height="1743" loading="lazy" decoding="async" fetchpriority="high" onerror={leave} />
			</div>
			{#if !still}
				<div class="screen moves" role="img" aria-label={alt}><canvas class:drawn bind:this={canvas}></canvas></div>
			{/if}
			<!-- the paper lies over the rest, and is read before it -->
			<div class="paper" bind:this={paper}>
				<div class="film" style:background-image="url({land('trace.webp')})"></div>
				<!-- drawn anew when the page comes to stand still: the hand may have been anywhere -->
				<div class="ink" bind:this={ink}>{#key still}<Sheet plan={PERSON} {still} part={DRAWN} px={520} bind:this={sheet} />{/key}</div>
				<div class="open">
					<h1 id="apply-title"><Lines lines={OPEN.title} /></h1>
					<p>{#each OPEN.lead as l, i (i)}{i ? ' ' : ''}<span class="ln"><Phrases of={l} /></span>{/each}</p>
					{#if call}<a class="under" href={to(noticePath('모집', call))}>{call.title}</a>{/if}
				</div>
			</div>
			{#if !still}
				<div class="who moves" bind:this={who}>{@render terms()}</div>
				<div class="over moves"><Roll bind:this={roll} /></div>
			{/if}
		</div>
	</div>
	<div class="there">
		<img class="wide" src={media('d/all')} alt={ALT.there} width="2400" height="1350" loading="lazy" decoding="async" />
		<img class="tall" src={media('p/all')} alt={ALT.there} width="900" height="1125" loading="lazy" decoding="async" />
		<div class="terms">{@render terms()}</div>
	</div>
</section>

<style>
	.free {
		position: relative;
		height: calc(var(--reel) * 100svh + 100svh);
		padding-top: var(--head-h);
		box-sizing: border-box;
		background: var(--ground);
		color: var(--paper-ink);
		--ring: var(--lamp-deep);
	}
	.stage {
		position: sticky;
		top: var(--head-h);
		height: calc(100svh - var(--head-h));
		overflow: hidden;
		isolation: isolate;
		container-type: size;
		/* the colour of its paper */
		background: #dcdcd8;
	}
	/* every measure of the stage is taken from the stage itself: `--k` px to a unit of the photograph. The one who is drawn
	   stands a little right of the middle, their feet a little over its foot, and everybody's head under the words */
	.in {
		position: absolute;
		inset: 0;
		--side: max(var(--pad), calc((100cqw - var(--max)) / 2 + var(--pad)));
		--c: 1cqh;
		--head: clamp(192px, 26cqh, 252px);
		--drop: clamp(18px, 2.6cqh, 30px);
		/* the words end here */
		--clear: calc(var(--head) - var(--drop) + 1.7 * var(--fs-body) + clamp(8px, 1.4cqh, 16px) + 24px);
		--at: 54cqw;
		--k: min((94cqh - var(--clear) - 14px) / 313, max(1.75px, 100cqh / 560), 100cqw / 690);
		/* their feet, and never so high that the photograph would end over the foot of the stage */
		--foot: max(94cqh, 100cqh - 49 * var(--k));
		/* the corner of the picture, in units, and its size */
		--x: -499;
		--y: -200;
		--w: 2698;
		--h: 1156.25;
	}
	.plate {
		position: absolute;
		left: calc(var(--at) - (851 - var(--x)) * var(--k));
		top: calc(var(--foot) - (907 - var(--y)) * var(--k));
		width: calc(var(--w) * var(--k));
		height: calc(var(--h) * var(--k));
	}
	.plate img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	/* closer up, where the page opens (space.ts: NEAR) */
	.plate .near {
		inset: auto;
		left: calc(799 / 2698 * 100%);
		top: calc(570 / 1156.25 * 100%);
		width: calc(1100 / 2698 * 100%);
		height: calc(586.25 / 1156.25 * 100%);
	}
	.plate .tall.near {
		left: calc(210 / 815.5 * 100%);
		top: calc(580 / 1450 * 100%);
		width: calc(378 / 815.5 * 100%);
		height: calc(726.25 / 1450 * 100%);
	}
	.tall {
		display: none;
	}
	.moves {
		display: block;
	}
	.screen,
	canvas,
	.paper,
	.film,
	.over {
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

	/* ── the paper: over all of it, with the drawing and the words on it ── */
	.paper {
		z-index: 1;
		pointer-events: none;
	}
	.over {
		z-index: 2;
		pointer-events: none;
	}
	.film {
		background: #f1eee6 0 0 / 512px;
		opacity: 0.68;
	}
	/* space.ts: DRAWN */
	.ink {
		position: absolute;
		left: calc(var(--at) - (851 - 620) * var(--k));
		top: calc(var(--foot) - (907 - 570) * var(--k));
		width: calc(300 * var(--k));
		height: calc(365 * var(--k));
		transform-origin: 0 0;
	}
	.tabs {
		position: absolute;
		inset: var(--head-h) 0 auto 0;
		z-index: 2;
		padding-inline: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		--paper-ink-3: #3b434d;
		--paper-rule: transparent;
	}
	.tabs :global(.strip) {
		margin-bottom: 0;
	}
	/* as high as the titles of the pages beside this one */
	.open {
		position: absolute;
		left: var(--side);
		top: calc(var(--head) - var(--drop) - 1.34 * var(--fs-hero) - clamp(4px, 1cqh, 12px) - 1.7 * var(--fs-body));
	}
	.ln {
		display: block;
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	.open p {
		margin-top: clamp(4px, 1cqh, 12px);
	}
	.open .under {
		display: inline-block;
		margin-top: clamp(8px, 1.4cqh, 16px);
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		pointer-events: auto;
	}

	/* ── the terms, in the sky ── */
	.who {
		position: absolute;
		left: var(--side);
		top: clamp(22px, 5cqh, 52px);
		width: min(660px, 100cqw - 2 * var(--side));
		opacity: var(--o, 0);
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	h2 + p {
		margin-top: clamp(4px, 1cqh, 10px);
		font-size: clamp(16px, calc(14px + 0.24vw), 18px);
		line-height: 1.6;
	}
	.and {
		margin-top: 6px;
		font-size: clamp(15px, calc(14px + 0.1vw), 16px);
		line-height: 1.6;
		color: #39424d;
	}

	/* nearly square, and upright: all five of them from side to side */
	@container (max-aspect-ratio: 5/4) {
		.in {
			--k: min((94cqh - var(--clear) - 14px) / 313, 100cqw / 660, 1.75px);
			--at: calc(50cqw - 9 * var(--k));
		}
	}
	/* upright: the title as high as on the other pages */
	@container (max-aspect-ratio: 9/10) {
		.in {
			--head: clamp(214px, 27.5cqh, 264px);
			--drop: 18px;
		}
	}
	/* a phone: the words over the one who is drawn */
	@container (max-width: 599px) and (max-aspect-ratio: 9/10) {
		.in {
			--k: min((94cqh - 230px) / 313, 100cqw / 330);
			--at: 50cqw;
			--foot: 94cqh;
			--x: 452;
			--y: -350;
			--w: 815.5;
			--h: 1450;
		}
		.open {
			top: 67px;
		}
		.plate .wide {
			display: none;
		}
		.plate .tall {
			display: block;
		}
	}
	/* a short one: the sky of the photograph is as high as the words there, and no higher */
	@container (max-width: 599px) and (max-aspect-ratio: 9/10) and (max-height: 600px) {
		.who {
			top: 16px;
		}
		.who .and {
			margin-top: 4px;
			font-size: 14px;
			line-height: 1.55;
		}
	}
	/* lying down: the words beside them */
	@container (max-height: 460px) and (min-aspect-ratio: 9/10) {
		.in {
			--k: 84cqh / 313;
			--at: 70cqw;
		}
		.open {
			top: 64px;
		}
		/* the sky is low: its name beside the words, and each sentence on one line */
		.who {
			display: grid;
			grid-template-columns: auto minmax(0, 1fr);
			column-gap: 24px;
			top: 8px;
			width: calc(100cqw - 2 * var(--side));
		}
		.who h2 + p {
			margin-top: 2px;
		}
		.who .and {
			margin-top: 1px;
			font-size: 13px;
			line-height: 1.5;
		}
		.who h2 {
			grid-row: span 2;
		}
	}

	/* ── standing still: the first screen, and under it everybody ── */
	.there {
		display: none;
		background: var(--paper);
	}
	.there img {
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 9;
		max-height: calc(100svh - var(--head-h));
		object-fit: cover;
		object-position: 50% 80%;
	}
	.terms {
		padding: clamp(24px, 3vw, 44px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(40px, 5vw, 72px);
	}
	.still {
		height: auto;
	}
	.still .stage {
		position: relative;
		top: 0;
	}
	.still .there {
		display: block;
	}
	@media (scripting: none), (prefers-reduced-motion: reduce) {
		.free {
			height: auto;
		}
		.stage {
			position: relative;
			top: 0;
		}
		.moves {
			display: none;
		}
		.ink :global(.sheet) {
			opacity: 1 !important;
		}
		.there {
			display: block;
		}
	}
	@media (max-width: 599px) and (max-aspect-ratio: 1/1) {
		.there .wide {
			display: none;
		}
		.there .tall {
			display: block;
			aspect-ratio: 4 / 5;
		}
	}
</style>
