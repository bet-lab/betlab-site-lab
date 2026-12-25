<script lang="ts">
	// The partners, told by one building on the day it is being mended: four kinds of them are at work before it, each at
	// what it does, and their names stand on the street under them. Scrolling, the camera goes up to one after the other,
	// with what they do and how the students meet them under the picture; then back to the whole front, while the evening
	// after the work comes over it from where it was being built, and the lamps go on one by one from the door. The street
	// of that evening is Meet.svelte: the page scrolls on down the same photograph.
	//
	// On a screen held upright the photograph is a band with the names under it, and grows over the title on the way in.
	//
	// Standing still (`still`: less motion asked for, no script, or the pictures did not come) it is the first screen and
	// no more; Still.svelte has the rest.
	import PartTabs from '../PartTabs.svelte';
	import Phrases from '../Phrases.svelte';
	import { between, type Box, type Cam } from '../walk/cam.js';
	import { keep } from '../walk/keep.js';
	import Lines from '../walk/Lines.svelte';
	import { calm, onframe, view } from '../walk/view.svelte.js';
	import { clamp, smooth } from '../walk/timeline.js';
	import { LAST, NAMES, OPEN, PLACES } from './copy.js';
	import { NAMED } from './names.js';
	import { painter } from './paint.js';
	import { album, lies, media, type Cut } from './pictures.js';
	import { REEL, all, away, evening, lamp, moment, type Moment } from './shot.js';
	import { LAMPS, WHO, lastCam, spotCam } from './space.js';

	let { still = false, onfail, onend }: { still?: boolean; onfail: () => void; onend: (end: { cam: Cam; cut: Cut }) => void } = $props();

	let track = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let band = $state<HTMLElement>();
	let plate = $state<HTMLElement>();
	let panel = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();

	/** The canvas has a picture on it. */
	let drawn = $state(false);
	/** The stage is upright, or that and no wider than a phone. Known before anything is fetched. */
	let shape = $state<'wide' | 'tall' | 'phone'>('wide');
	let alt = $state(OPEN.alt);

	const shapeOf = (el: HTMLElement) => (el.clientWidth / Math.max(1, el.clientHeight) > 8 / 7 ? 'wide' : el.clientWidth < 600 ? 'phone' : 'tall');
	const mix = (a: Box, b: Box, t: number): Box => [0, 1, 2, 3].map((i) => a[i] + (b[i] - a[i]) * t) as unknown as Box;

	$effect(() => {
		if (!stage) return;
		const el = stage;
		let later = 0;
		// a frame later: the whole stage is set up anew for it, and not while the page is being laid out
		const sized = new ResizeObserver(() => {
			cancelAnimationFrame(later);
			later = requestAnimationFrame(() => (shape = shapeOf(el)));
		});
		sized.observe(el);
		return () => {
			sized.disconnect();
			cancelAnimationFrame(later);
		};
	});

	$effect(() => {
		if (still || !track || !stage) return;
		return keep(track, stage);
	});

	$effect(() => {
		if (still || view.reduced || calm()) return;
		if (!canvas || !track || !stage || !band || !plate || !panel) return;
		const want = shapeOf(stage);
		if (want !== shape) {
			shape = want;
			return;
		}
		const el = stage;
		const scroller = track;
		const [bandEl, plateEl, low] = [band, plate, panel];
		const cut: Cut = shape === 'phone' ? 'p' : 'd';
		const tall = shape !== 'wide';
		drawn = false;

		const pictures = album(cut, { came: () => paint(), fail: onfail });
		const brush = painter(canvas, cut, pictures);
		if (!brush) {
			// no canvas to draw on: the page standing still, once this has returned
			queueMicrotask(onfail);
			return () => pictures.stop();
		}

		// ── where everything stands on a stage of this size ──────────────────────────────────
		let w = 0;
		let h = 0;
		/** How much of the stage is the picture's while there are words under it. */
		let free = 0;
		let first: { cam: Cam; box: Box } = { cam: { x: 0, y: 0, k: 1 }, box: [0, 0, 0, 0] };
		let spots: Cam[] = [];
		let last: Cam = first.cam;
		const survey = () => {
			const s = el.getBoundingClientRect();
			w = el.clientWidth;
			h = el.clientHeight;
			free = h - low.offsetHeight;
			const b = bandEl.getBoundingClientRect();
			const r = plateEl.getBoundingClientRect();
			const seen = lies(`${cut}/yard`);
			const k = r.width / seen.w;
			first = { cam: { k, x: seen.x + (s.left - r.left) / k, y: seen.y + (s.top - r.top) / k }, box: [0, b.top - s.top, w, b.bottom - s.top] };
			spots = WHO.map((who) => spotCam(who, w, free));
			last = lastCam(w, h);
			onend({ cam: last, cut });
			brush.fit();
		};

		// ── what is seen at a moment ─────────────────────────────────────────────────────────
		const camera = ({ kind, i, t }: Moment): Cam =>
			kind === 'open' ? first.cam : kind === 'go' ? between(i ? spots[i - 1] : first.cam, spots[i], smooth(0, 1, t)) : kind === 'at' ? spots[i] : kind === 'back' ? between(spots[i], last, away(t)) : last;
		/** On an upright stage the picture ends where the words begin; on a wide one it lies under them. */
		const part = ({ kind, i, t }: Moment): Box => {
			const whole: Box = [0, 0, w, h];
			if (!tall) return whole;
			const over: Box = [0, 0, w, free];
			if (kind === 'open') return first.box;
			if (kind === 'go') return i ? over : mix(first.box, over, smooth(0, 0.9, t));
			if (kind === 'at') return over;
			return kind === 'back' ? mix(over, whole, smooth(0.02, 0.5, t)) : whole;
		};

		const told = (what: string) => [...el.querySelectorAll<HTMLElement>(`[data-o="${what}"]`)];
		const parts = { open: told('open'), low: told('low'), says: WHO.map((who) => told(who)) };
		const jump = el.querySelector<HTMLElement>('.lead a');
		const was = new WeakMap<HTMLElement, string>();
		const fade = (els: HTMLElement[], v: number) => {
			const o = clamp(v).toFixed(3);
			for (const e of els) {
				if (was.get(e) === o) continue;
				was.set(e, o);
				e.style.setProperty('--o', o);
			}
		};

		let over = false;
		let now = -1;
		let target = 0;
		let raf = 0;
		let before = 0;

		/** Everything on the stage at the page's time `now`. */
		function paint() {
			if (!w || now < 0) return;
			const m = moment(now);
			const { kind, i, t } = m;
			const [back, end] = [kind === 'back', kind === 'last'];
			const has = brush!.draw({
				cam: camera(m),
				box: part(m),
				evening: end ? 1 : back ? evening(t) : 0,
				lamps: LAMPS.map((_, j) => (end ? 1 : back ? lamp(j, LAMPS.length, t) : 0)),
				all: end ? 1 : back ? all(t) : 0
			});
			if (has && !drawn) drawn = true;
			else if (brush!.lost() && drawn) drawn = false;

			const open = kind === 'open' ? 1 : kind === 'go' && !i ? 1 - smooth(0, 0.3, t) : 0;
			fade(parts.open, open);
			// a link that cannot be seen is not there to be reached
			if (jump) jump.style.visibility = open > 0 ? '' : 'hidden';
			fade(parts.low, kind === 'go' ? (i ? 1 : smooth(0.2, 0.8, t)) : kind === 'at' ? 1 : back ? 1 - smooth(0.04, 0.42, t) : 0);
			parts.says.forEach((say, j) => {
				const v = kind === 'at' ? (i === j ? 1 : 0) : kind === 'go' ? (i === j ? smooth(0.62, 0.96, t) : i === j + 1 ? 1 - smooth(0, 0.3, t) : 0) : back && j === i ? 1 - smooth(0, 0.2, t) : 0;
				fade(say, v);
			});
			alt = kind === 'open' || (kind === 'go' && !i && t < 0.5) ? OPEN.alt : end || (back && t > 0.45) ? LAST.alt : PLACES[WHO[kind === 'go' && i && t < 0.5 ? i - 1 : i]].alt;
		}

		/** One frame: the page's time follows the scroll. */
		function step(at: number) {
			raf = 0;
			const dt = before ? Math.min(50, at - before) : 16;
			before = at;
			now = now < 0 ? target : now + (target - now) * (1 - 0.8 ** (dt / 16.7));
			if (Math.abs(target - now) < 0.0002) now = target;
			paint();
			if (now !== target) tick();
			else before = 0;
		}
		function tick() {
			if (!raf && !over) raf = requestAnimationFrame(step);
		}

		survey();
		const undo = onframe(() => {
			const r = scroller.getBoundingClientRect();
			const length = r.height - (el.offsetHeight + parseFloat(getComputedStyle(scroller).paddingTop));
			target = length > 0 ? clamp(-r.top / length) : 0;
			// a link or a step back in history can cross the whole stage at once
			if (now >= 0 && Math.abs(target - now) * REEL > 1) now = target;
			tick();
		});
		const sized = new ResizeObserver(() => {
			survey();
			paint();
		});
		sized.observe(el);
		// the evening is fetched once the page has loaded, or at the first scroll
		let waiting = 0;
		const fill = () => {
			removeEventListener('scroll', fill);
			removeEventListener('load', later);
			clearTimeout(waiting);
			pictures.fill();
		};
		const later = () => (waiting = window.setTimeout(fill, 600));
		addEventListener('scroll', fill, { passive: true });
		if (document.readyState === 'complete') later();
		else addEventListener('load', later);

		return () => {
			over = true;
			undo();
			sized.disconnect();
			cancelAnimationFrame(raf);
			removeEventListener('scroll', fill);
			removeEventListener('load', later);
			clearTimeout(waiting);
			pictures.stop();
		};
	});
</script>

<section class="shown" class:still bind:this={track} style:--reel={REEL} aria-labelledby="partners-title">
	<div class="tabs"><PartTabs /></div>
	<div class="stage" bind:this={stage}>
		<div class="in" style:--more={NAMED.length ? 1 : 0}>
			<!-- the photograph where the canvas will draw it -->
			<div class="band" bind:this={band}>
				<div class="plate" bind:this={plate}>
					<img class="whole" src={media('d/yard')} alt={still ? OPEN.alt : ''} width="3200" height="2400" loading="lazy" decoding="async" fetchpriority="high" />
					<img class="cut" src={media('p/yard')} alt={still ? OPEN.alt : ''} width="1357" height="1380" loading="lazy" decoding="async" fetchpriority="high" />
				</div>
			</div>
			{#if !still}
				<div class="screen moves" role="img" aria-label={alt}><canvas bind:this={canvas} class:drawn></canvas></div>
				<div class="low moves" bind:this={panel} data-o="low" style:--o={0}></div>
			{/if}
			<div class="brow" data-o="open" style:--o={1}></div>

			<div class="open" data-o="open" style:--o={1}>
				<h1 id="partners-title"><Lines lines={OPEN.title} /></h1>
				<div class="lead">
					<p><Phrases of={OPEN.lead} /></p>
					{#if NAMED.length}<a class="under" href="#{NAMES.id}">{OPEN.names}</a>{/if}
				</div>
			</div>
			<ul class="four" data-o="open" style:--o={1}>
				{#each WHO as who (who)}
					<li>
						<b><Phrases of={PLACES[who].name} /></b>
						<span><Phrases of={PLACES[who].line} /></span>
					</li>
				{/each}
			</ul>

			{#if !still}
				{#each WHO as who (who)}
					{@const p = PLACES[who]}
					<div class="say moves" data-o={who} style:--o={0}>
						<h2><Phrases of={p.name} /></h2>
						<p class="does"><Phrases of={p.does} /></p>
						<p class="way"><b>{p.way.name}</b><Phrases of={p.way.line} /></p>
					</div>
				{/each}
			{/if}
		</div>
	</div>
</section>

<style>
	.shown {
		position: relative;
		height: calc(var(--reel) * 100svh + 100svh);
		padding-top: var(--head-h);
		box-sizing: border-box;
		background: var(--ground);
		color: var(--ink);
	}
	.stage {
		position: sticky;
		top: var(--head-h);
		height: calc(100svh - var(--head-h));
		overflow: hidden;
		container-type: size;
		background: var(--ground);
	}
	/* every measure of the stage is taken from the stage itself: `--k` px to a unit of the photograph, whose foot stands on
	   the stage's. The first of the four begins where the title does, wherever the photograph is wide enough for it. */
	.in {
		position: absolute;
		inset: 0;
		--side: max(var(--pad), calc((100cqw - var(--max)) / 2 + var(--pad)));
		--k: max(100cqw / 1600, min(100cqw / 1360, 100cqh / 760));
		--x: max(100cqw - 1600 * var(--k), min(0px, var(--side) - 262 * var(--k)));
		--y: calc(100cqh - 1200 * var(--k));
		/* the title ends here, as it does on the page before this one */
		--head: clamp(192px, 26cqh, 252px);
		/* the words under the picture while the camera is before one of the four */
		--low: clamp(124px, 16.5cqh, 164px);
	}
	.band {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}
	.plate {
		position: absolute;
		left: var(--x);
		top: var(--y);
		width: calc(1600 * var(--k));
		height: calc(1200 * var(--k));
	}
	.plate img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.plate .cut {
		display: none;
	}
	.moves {
		display: block;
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

	/* the shades: under the tabs and the title, and under the words at the foot */
	.brow,
	.low {
		position: absolute;
		pointer-events: none;
		opacity: var(--o);
	}
	/* down to the ledge over the ground floor */
	.brow {
		inset: 0 0 auto 0;
		height: max(248px, calc(var(--y) + 656 * var(--k)));
		background:
			linear-gradient(90deg, rgb(7 12 19 / 0.78) 0, rgb(7 12 19 / 0.68) calc(var(--side) + 300px), rgb(7 12 19 / 0) calc(var(--side) + 720px)),
			linear-gradient(180deg, rgb(7 12 19 / 0.6), rgb(7 12 19 / 0.24) 60%, rgb(7 12 19 / 0));
		mask-image: linear-gradient(#000 78%, transparent);
	}
	.low {
		inset: auto 0 0 0;
		height: var(--low);
		background: linear-gradient(180deg, rgb(11 20 32 / 0.8), var(--ground) 64%);
	}
	.low::before {
		content: '';
		position: absolute;
		inset: auto 0 100% 0;
		height: 110px;
		background: linear-gradient(180deg, rgb(11 20 32 / 0), rgb(11 20 32 / 0.24) 46%, rgb(11 20 32 / 0.8));
	}

	.tabs {
		position: absolute;
		inset: var(--head-h) 0 auto 0;
		z-index: 2;
		padding-inline: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		--paper-ink: var(--ink);
		--paper-ink-3: rgb(238 240 242 / 0.86);
		--paper-rule: transparent;
		--lamp-deep: var(--glow);
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.4), 0 1px 14px rgb(5 9 14 / 0.6);
	}
	.tabs :global(.strip) {
		margin-bottom: 0;
	}
	.open {
		position: absolute;
		left: var(--side);
		right: var(--side);
		bottom: calc(100cqh - var(--head) + clamp(18px, 2.6cqh, 30px));
		opacity: var(--o);
		transform: translateY(calc((1 - var(--o)) * -14px));
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	.lead {
		display: flex;
		flex-wrap: wrap;
		gap: 0 24px;
		margin-top: clamp(4px, 1cqh, 12px);
		color: rgb(238 240 242 / 0.94);
	}
	.lead a {
		font-weight: var(--fw-item);
		text-decoration-color: var(--glow);
	}

	/* on the street, each under the feet of those it names: as far apart as they stand, and each name on one line */
	.four {
		position: absolute;
		left: calc(var(--x) + 262 * var(--k));
		top: calc(var(--y) + 1010 * var(--k));
		display: grid;
		grid-template-columns: max(212 * var(--k), 10.7em) calc(211 * var(--k)) max(236 * var(--k), 10.4em) calc(300 * var(--k));
		row-gap: 6px;
		list-style: none;
		margin: 0;
		padding: 0;
		font-size: clamp(15px, calc(18.2 * var(--k)), 22px);
		pointer-events: none;
		opacity: var(--o);
	}
	.four li {
		display: grid;
		grid-row: span 2;
		grid-template-rows: subgrid;
		padding-right: 14px;
	}
	.four b {
		font-size: 1em;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.4;
	}
	.four span {
		color: rgb(238 240 242 / 0.84);
		font-size: clamp(13px, calc(14.4 * var(--k)), 17px);
		line-height: 1.58;
	}
	.four b > :global(span) {
		color: inherit;
		font-size: inherit;
		line-height: inherit;
	}

	/* before one of them: who they are, what they do, and how the students meet them */
	.say {
		position: absolute;
		inset: calc(100cqh - var(--low)) var(--side) 0 var(--side);
		display: grid;
		grid-template-columns: minmax(0, 36fr) minmax(0, 31fr) minmax(0, 33fr);
		column-gap: clamp(24px, 4cqw, 64px);
		align-items: first baseline;
		align-content: start;
		opacity: var(--o);
		visibility: visible;
		pointer-events: none;
	}
	.say h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.say p {
		max-width: 25em;
		line-height: 1.62;
		color: rgb(238 240 242 / 0.88);
	}
	.way b {
		display: block;
		font-weight: var(--fw-item);
		color: var(--ink);
	}

	/* a stage nearly square shows the top floor too, and the shade ends with it */
	@container (min-aspect-ratio: 8/7) and (max-aspect-ratio: 5/4) {
		.brow {
			height: calc(var(--y) + 424 * var(--k));
		}
	}

	/* upright: the photograph a band under the title, the four names under that */
	@container (max-aspect-ratio: 8/7) {
		.in {
			--zone: clamp(214px, 27.5cqh, 264px);
			--names: 150px;
			--wide: 1333;
			--least: 1180;
			--from: 190;
			--k: max(100cqw / var(--wide), min(100cqw / var(--least), (100cqh - var(--zone) - var(--names)) / 1040));
			--x: calc(-1 * var(--from) * var(--k));
			--tallness: min(1040 * var(--k), 100cqh - var(--zone) - var(--names));
			--low: clamp(196px, 27cqh, 250px);
		}
		.band {
			inset: var(--zone) 0 auto 0;
			height: var(--tallness);
		}
		.plate {
			top: auto;
			bottom: calc(-160 * var(--k));
		}
		.brow {
			display: none;
		}
		.open {
			bottom: calc(100cqh - var(--zone) + 18px);
			text-shadow: none;
		}
		.four {
			left: 0;
			right: 0;
			top: calc(var(--zone) + var(--tallness));
			grid-template-columns: repeat(4, minmax(0, 1fr));
			column-gap: 20px;
			padding: 22px var(--side) 0;
			font-size: 17px;
		}
		.four li {
			padding-right: 0;
		}
		.four span {
			color: var(--ink-2);
			font-size: 14px;
		}
		.low {
			background: var(--ground);
			opacity: 1;
			transform: translateY(calc((1 - var(--o)) * 100%));
		}
		.low::before {
			display: none;
		}
		.say {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			row-gap: 12px;
			padding-top: 26px;
		}
		.say h2 {
			grid-column: 1 / -1;
		}
	}
	@container (max-width: 599px) and (max-aspect-ratio: 8/7) {
		.in {
			--wide: 1060;
			--least: 1060;
			--from: 186;
			/* the link to the names is a line of its own here */
			--zone: calc(clamp(196px, 25cqh, 250px) + var(--more) * 26px);
			--names: 204px;
		}
		.plate {
			left: calc((130 - var(--from)) * var(--k));
			width: calc(1180 * var(--k));
		}
		.plate .whole {
			display: none;
		}
		.plate .cut {
			display: block;
		}
		/* the longest of the names is in the first column */
		.four {
			grid-template-columns: minmax(0, 1.14fr) minmax(0, 1fr);
			column-gap: 14px;
			padding-top: 20px;
			font-size: 16px;
		}
		.four li:nth-child(n + 3) {
			margin-top: 12px;
		}
		.say {
			grid-template-columns: minmax(0, 1fr);
			padding-top: 22px;
			row-gap: 10px;
		}
	}

	/* a phone on its side: the names alone on the street */
	@container (max-height: 460px) and (min-aspect-ratio: 8/7) {
		.in {
			--low: 104px;
		}
		/* the title and its line side by side: the people are right under them */
		.brow {
			height: 124px;
		}
		.open {
			display: flex;
			align-items: baseline;
			gap: 16px;
			top: 58px;
			bottom: auto;
		}
		h1 {
			flex: none;
			font-size: 22px;
		}
		.lead {
			margin-top: 0;
			font-size: 13px;
		}
		.four {
			font-size: 13px;
		}
		.four li > span {
			display: none;
		}
		.say h2 {
			font-size: 18px;
		}
		.say p {
			font-size: 13px;
			line-height: 1.5;
		}
	}

	/* standing still: the first screen, wherever the page had come to */
	.still {
		height: auto;
	}
	.still [data-o] {
		--o: 1 !important;
	}
	.still .lead a {
		visibility: visible !important;
	}
	.still .stage {
		position: relative;
		top: 0;
	}
	@media (scripting: none), (prefers-reduced-motion: reduce) {
		.shown {
			height: auto;
		}
		.stage {
			position: relative;
			top: 0;
		}
		.moves {
			display: none;
		}
	}
</style>
