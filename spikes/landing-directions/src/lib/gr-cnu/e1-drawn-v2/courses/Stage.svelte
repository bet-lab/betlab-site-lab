<script lang="ts">
	// A desk at night, and on it one model of a building that every stage of the courses adds to. The bare building stands,
	// its section on the sheet before it. Then, stage after stage, the pencil draws what comes next and the model gets it,
	// piece by piece: the gallery and the yard, the ducts and the panels, the people. The four names beside it tell which
	// stage it is at; pressed, or pointed at, each takes the model there.
	//
	// Standing still (`still`: less motion asked for, no script, or the pictures did not come) it is the finished model with
	// the whole of its drawing.
	import PartTabs from '../PartTabs.svelte';
	import Phrases from '../Phrases.svelte';
	import Lines from '../walk/Lines.svelte';
	import Sheet from '../walk/Sheet.svelte';
	import { clamp, smooth } from '../walk/timeline.js';
	import { calm, onframe, view } from '../walk/view.svelte.js';
	import { HELD, builder, type Held } from './build.js';
	import { OPEN, STAGES, STEPS } from './copy.js';
	import { album, media } from './pictures.js';
	import { FINE, planOf } from './plan.js';
	import { CUTS, LIES, MODEL, PAPER, outline, within, type Cut } from './space.js';

	let { still = false, onfail }: { still?: boolean; onfail: () => void } = $props();

	const PLANS = { d: planOf(PAPER.d), p: planOf(PAPER.p) };
	const LAST = STAGES.length - 1;
	/** The upright phone's own pictures: the same words as in the style sheet below. */
	const PHONE = '(max-width: 599px) and (max-aspect-ratio: 1/1)';

	/** The opening: a moment with the bare building, then the steps one after another, with a breath between them (ms). */
	const [HOLD, STEP, REST] = [400, 1300, 90];
	/** How far the opening has come: whole numbers are the stages. */
	const opened = (ms: number) => [0, 1, 2].reduce((sum, i) => sum + clamp((ms - HOLD - i * (STEP + REST)) / STEP), 0);
	const till = (steps: number) => HOLD + steps * (STEP + REST);
	/** Of a step, first the pencil, then the pieces. */
	const drawnBy = (t: number) => clamp(t / 0.46);
	const grownBy = (t: number) => clamp((t - 0.24) / 0.76);

	let stage = $state<HTMLElement>();
	let canvases = $state<Record<string, HTMLCanvasElement>>({});
	let sheets = $state<Record<string, Sheet>>({});

	let cut = $state<Cut>('d');
	/** The model can be taken from stage to stage: its first pictures are here. */
	let live = $state(false);
	/** It has been: the names stay buttons while it is set up anew, and keep the focus. */
	let been = $state(false);
	/** The stage the reader chose, the one the pointer is on (-1 for none), and the one the opening has come to. */
	let picked = $state(LAST);
	let over = $state(-1);
	let passing = $state(0);
	let opening = $state(true);
	const shown = $derived(opening ? passing : over >= 0 ? over : picked);
	let alt = $state(STAGES[0].alt);

	/** Where the model is: 0 the bare building, 3 the last stage. */
	let now = 0;
	let clock = 0;
	let wake = () => {};

	const pick = (i: number) => {
		picked = i;
		opening = false;
		wake();
	};
	let resting = 0;
	/** The pointer is on a name; the model follows once it has stayed there a moment. */
	const point = (i: number, e?: PointerEvent) => {
		if (e && e.pointerType !== 'mouse') return;
		clearTimeout(resting);
		if (opening) return;
		resting = window.setTimeout(() => {
			over = i;
			wake();
		}, i < 0 ? 160 : 70);
	};

	$effect(() => {
		const q = matchMedia(PHONE);
		const set = () => (cut = q.matches ? 'p' : 'd');
		q.addEventListener('change', set);
		return () => {
			q.removeEventListener('change', set);
			clearTimeout(resting);
		};
	});

	$effect(() => {
		if (still || view.reduced || calm()) return;
		const want: Cut = matchMedia(PHONE).matches ? 'p' : 'd';
		if (want !== cut) {
			cut = want;
			return;
		}
		const [el, canvas] = [stage, canvases[want]];
		const inks = [1, 2, 3].map((i) => sheets[`${want}${i}`]);
		if (!el || !canvas || inks.some((s) => !s)) return;
		live = false;
		// set up anew (a phone unfolded, or turned), the model grows again from the bare building the page shows meanwhile
		now = clock = 0;

		const brush = builder(canvas, want === 'd', onfail);
		if (!brush) {
			// nothing to draw on: the page standing still, once this has returned
			queueMicrotask(onfail);
			return;
		}
		const has = new Set<Held>();
		/** How far the pictures that have come can take the model. */
		const reach = () => (!has.has('s3') ? 1 : !has.has('s4') ? 2 : 3);
		let ready = false;
		const pictures = album(want, {
			came: (name) => {
				const own = HELD.find((h) => name === `${want}/${h}`);
				if (own) {
					brush.take(own, pictures.get(name)!);
					has.add(own);
				}
				if (!ready && pictures.get(`${want}/first`) && has.has('when') && has.has('s2')) {
					paint();
					live = ready = been = true;
				}
				tick();
			},
			fail: onfail
		});

		const band = PAPER[want].band;
		let width = 0;
		function paint() {
			if (!width) return;
			const own = [0, 1, 2].map((i) => clamp(now - i));
			brush!.draw([grownBy(own[0]), grownBy(own[1]), grownBy(own[2])]);
			inks.forEach((s, i) => s.set(band, width, { on: 1, gone: 0, new: drawnBy(own[i]) }));
			alt = STAGES[Math.round(now)].alt;
		}

		let raf = 0;
		let before = 0;
		let done = false;
		/** The reader has scrolled on: the opening does not keep them. */
		let pace = 1;
		function step(at: number) {
			raf = 0;
			const dt = before ? Math.min(50, at - before) : 16;
			before = at;
			let more: boolean;
			if (opening) {
				const most = till(reach());
				clock = Math.max(clock, Math.min(clock + dt * pace, most));
				now = opened(clock);
				passing = Math.min(LAST, Math.ceil(now));
				if (now >= LAST) opening = false;
				more = opening && clock < most;
			} else {
				const goal = Math.min(over >= 0 ? over : picked, reach());
				const left = goal - now;
				now += Math.sign(left) * Math.min(Math.abs(left), ((0.55 + 0.95 * Math.abs(left)) * dt) / 1000);
				more = now !== goal;
			}
			paint();
			if (more) tick();
			else before = 0;
		}
		function tick() {
			if (ready && !raf && !done) raf = requestAnimationFrame(step);
		}
		wake = tick;

		const survey = () => {
			brush.fit();
			width = canvas.closest<HTMLElement>('.plate')!.clientWidth;
			paint();
		};
		const sized = new ResizeObserver(survey);
		sized.observe(el);
		const undo = onframe(() => {
			const r = el.getBoundingClientRect();
			const past = -r.top / Math.max(1, r.height);
			pace = 1 + 4 * smooth(0.02, 0.3, past);
			// out of sight it is over at once
			if (past > 0.8 && opening) {
				clock = Math.max(clock, till(reach()));
				tick();
			}
		});
		return () => {
			done = true;
			wake = () => {};
			undo();
			sized.disconnect();
			cancelAnimationFrame(raf);
			pictures.stop();
			brush.stop();
		};
	});
</script>

<section class="first" class:still aria-labelledby="courses-title">
	<div class="tabs"><PartTabs /></div>
	<div class="stage" bind:this={stage}>
		<div class="open">
			<h1 id="courses-title"><Lines lines={OPEN.title} /></h1>
			<p><Phrases of={OPEN.lead} /></p>
			<ol class="steps" aria-label={STEPS} onpointerleave={() => point(-1)}>
				{#each STAGES as s, i (s.name)}
					<li class:on={shown === i} onpointerenter={(e) => point(i, e)}>
						{#if been && !still}
							<button class="name" type="button" aria-pressed={(opening ? passing : picked) === i} onclick={() => pick(i)}><span>{s.name}</span></button>
						{:else}
							<span class="name"><span>{s.name}</span></span>
						{/if}
						<span class="adds">{s.adds}</span>
					</li>
				{/each}
			</ol>
		</div>
		{#each CUTS as c (c)}
			<div class="plate {c}">
				<img class="bare" src={media(`${c}/first`)} alt="" width={LIES[c].w * 2} height={Math.round(LIES[c].h * 2)} loading="lazy" decoding="async" fetchpriority="high" />
				<img class="done" src={media(`${c}/done`)} alt={STAGES[LAST].alt} width={LIES[c].w * 2} height={Math.round(LIES[c].h * 2)} loading="lazy" decoding="async" fetchpriority="high" />
				{#if !still}
					<div class="model" role="img" aria-label={alt} style={within(MODEL[c], LIES[c])}>
						<canvas class:drawn={live && cut === c} bind:this={canvases[c]}></canvas>
					</div>
				{/if}
				<div class="ink" style="{within(PAPER[c].band, LIES[c])};clip-path:{outline(PAPER[c].seen, PAPER[c].band)}">
					{#each PLANS[c] as plan, i (i)}
						{#key still}
							<Sheet {plan} at={{ x: 0, y: 0, k: 1 / FINE }} still={still || !i} part={PAPER[c].band} px={c === 'd' ? 1900 : 400} bind:this={sheets[`${c}${i}`]} />
						{/key}
					{/each}
				</div>
			</div>
		{/each}
	</div>
</section>

<style>
	.first {
		position: relative;
		overflow: hidden;
		padding-top: var(--head-h);
		background: var(--ground);
		color: var(--ink);
	}
	/* the header's own dark goes over into the wall's. It only lightens, so the lamp and the words stay as they are */
	.first::after {
		content: '';
		position: absolute;
		inset: var(--head-h) 0 auto;
		height: 130px;
		background: linear-gradient(180deg, var(--ground), rgb(11 20 32 / 0));
		mix-blend-mode: lighten;
		pointer-events: none;
	}
	.stage {
		position: relative;
		container-type: inline-size;
	}
	.tabs {
		position: relative;
		z-index: 2;
		padding-inline: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		--paper-ink: var(--ink);
		--paper-ink-3: rgb(238 240 242 / 0.78);
		--paper-rule: transparent;
		--lamp-deep: var(--glow);
	}
	.tabs :global(.strip) {
		margin-bottom: 0;
	}

	/* ── the words, over the dark of the wall ── */
	.open {
		position: relative;
		z-index: 1;
		padding: clamp(14px, 2.4svh, 26px) max(var(--pad), calc((100cqw - var(--max)) / 2 + var(--pad))) 0;
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	p {
		margin-top: clamp(4px, 1svh, 10px);
		color: rgb(238 240 242 / 0.9);
	}
	/* the stages: a row to each */
	.steps {
		list-style: none;
		padding: 0;
		margin-top: clamp(10px, 2.4svh, 24px);
		display: grid;
		grid-template-columns: auto 1fr;
		column-gap: 18px;
	}
	.steps li {
		display: grid;
		grid-template-columns: subgrid;
		grid-column: 1 / -1;
		align-items: center;
	}
	.name {
		all: unset;
		display: flex;
		align-items: center;
		min-height: 36px;
		font-size: clamp(16px, calc(13px + 0.32vw), 18px);
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.5;
		white-space: nowrap;
		color: var(--ink-2);
		transition: color 200ms ease;
	}
	button.name {
		cursor: pointer;
	}
	button.name:focus-visible {
		outline: 2px solid var(--glow);
		outline-offset: 2px;
	}
	/* the stage the model is at: the mark the tabs over it have */
	.name > span {
		position: relative;
		padding-block: 3px;
	}
	.name > span::after {
		content: '';
		position: absolute;
		inset: auto 0 0;
		height: 2px;
		background: var(--glow);
		transform: scaleX(0);
		transform-origin: 0 50%;
		transition: transform 260ms ease;
	}
	.adds {
		display: block;
		white-space: nowrap;
		font-size: var(--fs-small);
		line-height: 1.5;
		color: var(--ink-2);
		transition: color 200ms ease;
	}
	.on .name,
	button.name:hover {
		color: var(--ink);
	}
	.on .adds {
		color: rgb(238 240 242 / 0.92);
	}
	.on .name > span::after {
		transform: none;
	}
	.still .name {
		color: var(--ink);
	}
	.still .adds {
		color: rgb(238 240 242 / 0.92);
	}
	.still .name > span::after {
		display: none;
	}

	/* ── the desk: `--k` px to a unit of the photograph ── */
	.plate {
		position: relative;
		--k: calc(100cqw / 1250);
		width: calc(2200 * var(--k));
		height: calc(1156.25 * var(--k));
		margin-left: calc(-530 * var(--k));
		/* the wall goes on up behind the words: the roof stands a little under them */
		margin-top: calc(-372 * var(--k));
	}
	.plate.p {
		display: none;
		--k: calc(100cqw / 560);
		width: 100cqw;
		height: calc(1205.5 * var(--k));
		margin-left: 0;
		margin-top: calc(-370 * var(--k));
	}
	.plate::after {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: calc(170 * var(--k));
		background: linear-gradient(180deg, var(--ground), rgb(11 20 32 / 0));
	}
	.plate img,
	canvas,
	.model,
	.ink {
		position: absolute;
	}
	.plate img,
	canvas {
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
	.done,
	.still .bare {
		display: none;
	}
	.still .done {
		display: block;
	}

	/* over the model, where the lamp leaves room for them: a column to each */
	@media (min-width: 740px) {
		.steps {
			grid-template-columns: repeat(4, auto);
			justify-content: start;
			column-gap: clamp(28px, 4vw, 44px);
		}
		.steps li {
			display: block;
			grid-column: auto;
		}
		.name {
			min-height: 44px;
		}
	}

	/* lying down: the words beside the model, and the title of the table in sight under it */
	@media (min-aspect-ratio: 5/4) and (min-width: 1000px), (min-aspect-ratio: 3/2) and (min-width: 700px) {
		.first {
			--c: calc((100svh - var(--head-h)) / 100);
			--H: max(100svh - var(--head-h) - 80px, 420px);
		}
		.tabs {
			position: absolute;
			inset: var(--head-h) 0 auto 0;
		}
		.stage {
			height: var(--H);
		}
		/* the title as high as on the pages beside this one */
		.open {
			position: absolute;
			left: 0;
			top: calc(clamp(192px, 26 * var(--c), 252px) - clamp(18px, 2.6 * var(--c), 30px) - 1.34 * var(--fs-hero) - clamp(4px, var(--c), 12px) - 1.7 * var(--fs-body));
			padding-block: 0;
			padding-right: 0;
		}
		p {
			width: 13em;
			margin-top: clamp(4px, var(--c), 12px);
		}
		.steps {
			grid-template-columns: auto auto;
			justify-content: start;
			column-gap: 18px;
			margin-top: clamp(10px, 2.6 * var(--c), 28px);
		}
		.steps li {
			display: grid;
			grid-column: 1 / -1;
		}
		.name {
			min-height: clamp(28px, 4.7 * var(--c), 42px);
		}
		.plate {
			position: absolute;
			left: 50%;
			bottom: 0;
			--k: min(var(--H) / 900, 100cqw / 1500);
			margin: 0 0 0 calc(-1100 * var(--k));
		}
		/* in a window wider than the photograph, its sides go over into the dark */
		.plate::after {
			--fade: clamp(0px, 4 * (100cqw - 2200 * var(--k)), 16%);
			inset: 0;
			height: auto;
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
			pointer-events: none;
		}
	}
	/* the narrowest of these windows: what a stage adds is said short of the house next door */
	@media (min-aspect-ratio: 5/4) and (min-width: 1000px) {
		.steps {
			column-gap: clamp(12px, 4vw - 29px, 18px);
		}
		.plate {
			--k: min(var(--H) / 900, 100cqw / 1500, (100cqw - 242px) / 1197);
			margin-left: calc(-1100 * var(--k) + clamp(0px, (1200px - 100cqw) / 12, 16px));
		}
	}
	/* a low window has the whole of it for the picture */
	@media (min-aspect-ratio: 2/1) and (min-width: 700px) {
		.first {
			--H: max(100svh - var(--head-h), 420px);
		}
		.open {
			top: 74px;
		}
	}
	/* a low window: the words in fewer lines, clear of what lies on the desk under them */
	@media (max-height: 700px) and (min-aspect-ratio: 5/4) and (min-width: 1000px) {
		.open {
			top: 74px;
		}
		p {
			width: 23em;
		}
	}
	/* narrower yet: the names alone, two by two */
	@media (min-aspect-ratio: 3/2) and (min-width: 700px) and (max-width: 999px) {
		.open {
			top: 74px;
		}
		.steps {
			column-gap: 30px;
		}
		.steps li {
			display: block;
			grid-column: auto;
		}
		.adds {
			display: none;
		}
	}
	/* a phone on its side: the words from right under the tabs */
	@media (max-height: 480px) and (min-aspect-ratio: 3/2) and (min-width: 700px) {
		.open {
			top: 68px;
		}
		.steps {
			margin-top: 8px;
		}
		.name {
			min-height: 32px;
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

	/* narrow: the four names on one line, and under its name what the stage at hand adds */
	@media (max-width: 739px) and (max-aspect-ratio: 3/2) and (scripting: enabled) and (prefers-reduced-motion: no-preference) {
		.first:not(.still) .steps {
			display: flex;
			gap: 0 32px;
			padding-bottom: 24px;
		}
		.first:not(.still) li {
			display: block;
			position: relative;
		}
		.first:not(.still) .name {
			min-height: 44px;
		}
		.first:not(.still) .adds {
			position: absolute;
			top: 100%;
			left: 50%;
			translate: -50%;
			opacity: 0;
			transition: opacity 200ms ease;
		}
		.first:not(.still) li:first-child .adds {
			left: 0;
			translate: none;
		}
		.first:not(.still) li:last-child .adds {
			left: auto;
			right: 0;
			translate: none;
		}
		.first:not(.still) .on .adds {
			opacity: 1;
		}
	}
	@media (max-width: 599px) and (max-aspect-ratio: 3/2) and (scripting: enabled) and (prefers-reduced-motion: no-preference) {
		.first:not(.still) .steps {
			justify-content: space-between;
			column-gap: 12px;
		}
	}

	@media (scripting: none), (prefers-reduced-motion: reduce) {
		.bare,
		.model {
			display: none;
		}
		.done {
			display: block;
		}
		.ink :global(svg) {
			opacity: 1 !important;
		}
		.name {
			color: var(--ink);
		}
		.adds {
			color: rgb(238 240 242 / 0.92);
		}
		.name > span::after {
			display: none;
		}
	}
</style>
