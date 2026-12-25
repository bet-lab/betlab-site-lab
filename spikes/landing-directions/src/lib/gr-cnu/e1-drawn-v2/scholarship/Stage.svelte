<script lang="ts">
	// The three steps, told by the house of the page before this one. Tracing paper lies over all of it, and a pencil draws on it
	// what the house is to become, from the ground to the roof. As the page is scrolled the paper is rolled up from the foot, and
	// it rests at three heights: over the second floor, over the fourth, at the roof. Up to there the house is what was drawn, and
	// at that height stands the step it takes to come so far.
	//
	// Standing still (`still`: less motion asked for, no script, or the picture under the paper did not come) it is the first
	// screen with the drawing finished, and under it the sheet without the paper.
	import Roll from '../apply/Roll.svelte';
	import PartTabs from '../PartTabs.svelte';
	import Phrases from '../Phrases.svelte';
	import { keep } from '../walk/keep.js';
	import Lines from '../walk/Lines.svelte';
	import { media as land } from '../walk/media.js';
	import { thick } from '../walk/roll.js';
	import Sheet from '../walk/Sheet.svelte';
	import { clamp, smooth } from '../walk/timeline.js';
	import { calm, onframe, view } from '../walk/view.svelte.js';
	import { ALT, OPEN, STEPS } from './copy.js';
	import { media } from './pictures.js';
	import { GONE, NEW, type Piece } from './plan.js';

	let { still = false, onfail }: { still?: boolean; onfail: () => void } = $props();

	/** Units: 1280 to the photograph's width. The part of it the pencil draws on: the style sheet lays it out (.ink). */
	const DRAWN = { x: 70, y: 70, w: 1210, h: 650 };
	/** Where the paper rests: at the floor of the third storey, of the fifth, and at the edge of the roof. */
	const AT = [433, 233, 87.6];

	/** The opening: a moment with the old house alone, then the broken lines, then the drawing (ms). */
	const [HOLD, OFF, DRAW] = [450, 900, 5200];
	const LONG = HOLD + 350 + DRAW;
	/** The scroll, in screens: how long the stage is held, and in which parts of that the paper goes up. Between them it rests. */
	const REEL = 1.7;
	const MOVES = [[0.04, 0.4], [0.54, 0.84], [0.98, 1.24], [1.36, 1.6]] as const;
	/** How far the roll leans off the level while it goes, as a share of the stage's width. */
	const LEAN = 0.012;

	let track = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let built = $state<HTMLElement>();
	let marks = $state<HTMLElement>();
	let paper = $state<HTMLElement>();
	let ink = $state<HTMLElement>();
	let sheet = $state<Sheet>();
	let roll = $state<Roll>();

	/** From where to where the house is on this screen, in units: the pencil draws what is to be seen of it. */
	let seen = $state.raw([0, 1280]);
	const plan = $derived.by(() => {
		const there = (p: Piece) => still || (p.x[1] > seen[0] && p.x[0] < seen[1]);
		return { gone: GONE.filter(there), new: NEW.filter(there) };
	});
	/** How long the pencil has been at it, ms: it goes on from there when the window becomes another. */
	let clock = 0;

	$effect(() => {
		if (still || !track || !stage) return;
		return keep(track, stage);
	});

	$effect(() => {
		if (still || view.reduced || calm()) return;
		if (!track || !stage || !built || !marks || !paper || !ink || !sheet || !roll) return;
		const [scroller, el, builtEl, marksEl, paperEl, inkEl, pencil, tube] = [track, stage, built, marks, paper, ink, sheet, roll];

		// ── where everything is on a stage of this size ──────────────────────────────────────
		let [w, h] = [0, 0];
		/** How many px the page is scrolled while the stage is held. */
		let length = 1;
		/** Where the middle of the roll is before, between and after its ways, px down; not known until the drawing is the one for this screen. */
		let rests: number[] = [];
		let anew = 0;
		const survey = () => {
			[w, h] = [el.clientWidth, el.clientHeight];
			const k = inkEl.offsetWidth / DRAWN.w;
			// in steps, so that a window pulled wider does not have it drawn anew at every px; with the new plan comes a new sheet,
			// and all this begins again on that — in the next frame: what is measured may not be changed while it is measured
			const from = DRAWN.x - inkEl.offsetLeft / k;
			const span = [Math.floor(from / 40) * 40, Math.ceil((from + inkEl.parentElement!.clientWidth / k) / 40) * 40];
			if (span.join() !== seen.join()) {
				cancelAnimationFrame(anew);
				anew = requestAnimationFrame(() => (seen = span));
				return;
			}
			const t = thick(w);
			// it lies on the line of a step, over it
			rests = [h + 3 * t, ...[...marksEl.children].map((m) => (m as HTMLElement).offsetTop).map((y) => y - 0.5 * t * (0.85 + 0.35 * (1 - y / h)) - 1), -3 * t];
			length = Math.max(1, scroller.offsetHeight - h - parseFloat(getComputedStyle(scroller).paddingTop));
			follow();
			paint();
		};

		/** The one of a house's two pictures this screen shows. */
		const shown = (house: HTMLElement) => [...house.querySelectorAll('img')].find((i) => i.offsetWidth);
		const ready = () => !!shown(builtEl)?.naturalWidth && shown(builtEl)!.complete;
		/** The old house is there, or will not come: the pencil begins. */
		const open = () => !!shown(paperEl)?.complete;

		/** How far the page has been scrolled, in screens; the stage follows it a little behind. */
		let target = 0;
		let now = -1;
		let raf = 0;
		let before = 0;
		let done = false;

		function paint() {
			if (!rests.length || now < 0) return;
			let edge: [number, number] | null = null;
			let up = 0;
			// the paper stays where it is until the house under it is there
			const i = ready() ? MOVES.findLastIndex(([a]) => now >= a) : -1;
			if (i >= 0) {
				const [from, to] = MOVES[i];
				const t = smooth(from, to, now);
				const y = rests[i] + (rests[i + 1] - rests[i]) * t;
				const lean = LEAN * w * Math.sin(Math.PI * t);
				if (i < MOVES.length - 1 || t < 1) edge = [y + lean, y - lean];
				up = clamp(1 - y / h);
			}
			const gone = i === MOVES.length - 1 && !edge;
			paperEl.style.visibility = gone ? 'hidden' : 'visible';
			paperEl.style.clipPath = edge ? `polygon(0 0, 100% 0, 100% ${edge[1].toFixed(1)}px, 0 ${edge[0].toFixed(1)}px)` : '';
			tube.set(edge, w, up);
			pencil.set(DRAWN, inkEl.offsetWidth, { on: gone ? 0 : 1, gone: clamp((clock - HOLD) / OFF), new: clamp((clock - LONG + DRAW) / DRAW) });
		}
		/** One frame: the page's time follows the scroll, and the pencil's clock runs while its picture is there. */
		function step(at: number) {
			raf = 0;
			const dt = before ? Math.min(50, at - before) : 16;
			before = at;
			const left = target - now;
			now = now < 0 || Math.abs(left) < 0.0004 || Math.abs(left) > 1.1 ? target : now + left * (1 - 0.8 ** (dt / 16.7));
			// a reader who scrolls does not wait for the drawing
			if (open()) clock = Math.max(Math.min(LONG, clock + dt), LONG * smooth(0, 0.2, now));
			paint();
			if (now !== target || (open() && clock < LONG)) tick();
			else before = 0;
		}
		function tick() {
			if (!raf && !done) raf = requestAnimationFrame(step);
		}
		function follow() {
			if (!rests.length) return;
			target = clamp(-scroller.getBoundingClientRect().top / length) * REEL;
			if (now < 0) {
				now = target;
				if (now > 0.2) clock = LONG;
			}
			tick();
		}

		/** Without the house under the paper there is nothing to roll it up from. */
		const missed = () => shown(builtEl)?.complete && !shown(builtEl)!.naturalWidth && onfail();
		const come = (e: Event) => (e.type === 'error' && missed(), tick());
		for (const on of ['load', 'error']) el.addEventListener(on, come, true);
		const sized = new ResizeObserver(survey);
		sized.observe(el);
		const undo = onframe(follow);
		queueMicrotask(missed);
		return () => {
			done = true;
			undo();
			sized.disconnect();
			cancelAnimationFrame(raf);
			cancelAnimationFrame(anew);
			for (const on of ['load', 'error']) el.removeEventListener(on, come, true);
			paperEl.style.cssText = '';
			tube.set(null);
		};
	});
</script>

<section class="steps" class:still style:--reel={REEL} bind:this={track} aria-labelledby="grants-title">
	<div class="tabs"><PartTabs /></div>
	<div class="stage" bind:this={stage}>
		<div class="in">
			<!-- the paper lies over what is under it, and is read before it -->
			<div class="paper" bind:this={paper}>
				<div class="house">
					<img class="wide" src={media('d/before')} alt={ALT.before} width="1820" height="1685" loading="lazy" decoding="async" fetchpriority="high" />
					<img class="tall" src={media('p/before')} alt={ALT.before} width="780" height="2040" loading="lazy" decoding="async" fetchpriority="high" />
				</div>
				<div class="film" style:background-image="url({land('trace.webp')})"></div>
				<div class="house line">
					<!-- drawn anew when the page comes to stand still, or shows another part of the house: the hand may have been anywhere -->
					<div class="ink" bind:this={ink}>{#key plan}<Sheet {plan} {still} part={DRAWN} px={1090} bind:this={sheet} />{/key}</div>
				</div>
				<div class="open">
					<h1 id="grants-title"><Lines lines={OPEN.title} /></h1>
					<p>{#each OPEN.lead as l, i (i)}{i ? ' ' : ''}<span class="ln"><Phrases of={l} /></span>{/each}</p>
				</div>
				<div aria-hidden="true">
					{#each STEPS.of as s, i (s.name)}<p class="lv" style:--at={AT[i]}><span class="step">{s.name}{#if s.amount}<b>{s.amount}</b>{/if}</span></p>{/each}
				</div>
			</div>
			<div class="built" bind:this={built}>
				<div class="house">
					<img class="wide" src={media('d/after')} srcset="{media('d/after')} 2420w, {media('d/after-l')} 3630w" sizes="calc(192vh - 600px)" alt={ALT.after} width="2420" height="2240" loading="lazy" decoding="async" />
					<img class="tall" src={media('p/after')} alt={ALT.after} width="1170" height="3060" loading="lazy" decoding="async" />
				</div>
				<div class="name">
					<h2>{STEPS.name}</h2>
					<p><Phrases of={STEPS.more} /></p>
				</div>
				<ol bind:this={marks}>
					{#each STEPS.of as s, i (s.name)}
						<li class="lv" style:--at={AT[i]}>
							<h3><span class="step">{s.name}{#if s.amount}{' '}<b>{s.amount}</b>{/if}</span></h3>
							<p>{#each s.line as l, j (j)}{j ? ' ' : ''}<span class="ln"><Phrases of={l} /></span>{/each}</p>
						</li>
					{/each}
				</ol>
			</div>
			<div class="over"><Roll bind:this={roll} /></div>
		</div>
	</div>
</section>

<style>
	.steps {
		position: relative;
		height: calc(var(--reel) * 100svh + 100svh);
		padding-top: var(--head-h);
		box-sizing: border-box;
		background: var(--paper);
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
	}
	/* the words stand at the left, on the axis of the page; the house beside them, and out over the right side of the stage.
	   `--k` px to a unit of the photograph, 1280 to its width */
	.in {
		position: absolute;
		inset: 0;
		--side: max(var(--pad), calc((100cqw - var(--max)) / 2 + var(--pad)));
		--gap: clamp(14px, 2cqw, 28px);
		--air: clamp(4px, 1cqh, 12px);
		/* the title as high as on the pages beside this one, and how many lines the words under it may take */
		--head: clamp(192px, 26cqh, 252px);
		--drop: clamp(18px, 2.6cqh, 30px);
		--top: calc(var(--head) - var(--drop) - 1.34 * var(--fs-hero) - var(--air) - 1.7 * var(--fs-body));
		--lead: 2;
		--roof: calc(var(--top) + 1.34 * var(--fs-hero) + var(--air) + var(--lead) * 1.7 * var(--fs-body) + clamp(20px, 4cqh, 40px));
		--k: calc((100cqh - var(--roof)) / (720 - 87.6));
		/* where the picture of the house begins, in its units: always on a bare piece of wall */
		--from: 263;
		--words: 250px;
		--left: max(var(--side) + var(--words) + var(--gap), 100cqw - (1280 - var(--from)) * var(--k));
		/* the words of a step begin here */
		--in: var(--side);
	}
	.house {
		position: absolute;
		left: var(--left);
		right: 0;
		top: 0;
		bottom: 0;
		overflow: hidden;
		/* the colour of its sky */
		background: #bdd4ed;
	}
	.line {
		background: none;
		pointer-events: none;
	}
	.house img {
		position: absolute;
		left: calc((70 - var(--from)) * var(--k));
		top: calc(var(--roof) - (87.6 + 400) * var(--k));
		width: calc(1210 * var(--k));
		height: calc(1120 * var(--k));
		max-width: none;
	}
	.house .tall {
		display: none;
		left: calc((690 - var(--from)) * var(--k));
		top: calc(var(--roof) - (87.6 + 300) * var(--k));
		width: calc(390 * var(--k));
		height: calc(1020 * var(--k));
	}
	.built,
	.paper,
	.film,
	.over {
		position: absolute;
		inset: 0;
	}

	/* ── the paper: over all of it, with the drawing and the words on it ── */
	.paper {
		z-index: 1;
		background: var(--paper);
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
	/* DRAWN */
	.ink {
		position: absolute;
		left: calc((70 - var(--from)) * var(--k));
		top: calc(var(--roof) - (87.6 - 70) * var(--k));
		width: calc(1210 * var(--k));
		height: calc(650 * var(--k));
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
	@media (max-height: 520px) and (orientation: landscape) {
		.tabs :global(.strip .tabs a) {
			padding-block: 9px 7px;
		}
	}
	.open,
	.name {
		position: absolute;
		left: var(--side);
		top: var(--top);
		width: calc(var(--in) - var(--side) + var(--left) - var(--in) - var(--gap));
	}
	.ln {
		display: block;
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	.open p,
	.name p {
		margin-top: var(--air);
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.name p {
		line-height: 1.62;
		color: var(--paper-ink-2);
	}

	/* ── a step, at its height: a line from its words to the house ── */
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.lv {
		position: absolute;
		left: var(--in);
		top: calc(var(--roof) + (var(--at) - 87.6) * var(--k));
		width: calc(var(--left) - var(--in));
		box-sizing: border-box;
		margin: 0;
		padding: clamp(6px, 1.4cqh, 14px) var(--gap) 0 0;
		border-top: 1px solid rgb(32 37 43 / 0.72);
	}
	.lv,
	h3 {
		font-size: clamp(17px, calc(13px + 0.5vw), 21px);
		font-weight: var(--fw-item);
		letter-spacing: -0.014em;
		line-height: 1.45;
	}
	/* a step, and at the end of its line what it gives */
	.step {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 8px;
		white-space: nowrap;
	}
	.step b {
		font-weight: inherit;
		color: var(--lamp-deep);
	}
	.lv p {
		margin-top: 2px;
		font-size: var(--fs-body);
		font-weight: var(--fw-body);
		letter-spacing: var(--ls-body);
		line-height: 1.62;
		color: var(--paper-ink-2);
	}

	/* a wide stage has room for one more bay of the house, a squarer one for less */
	@container (min-aspect-ratio: 2/1) {
		.in {
			--from: 70;
		}
	}
	@container (max-aspect-ratio: 43/25) {
		.in {
			--from: 499;
		}
	}
	@container (max-aspect-ratio: 7/5) {
		.in {
			--lead: 4;
		}
	}
	/* upright: the title as high as on the other pages */
	@container (max-aspect-ratio: 9/10) {
		.in {
			--head: clamp(214px, 27.5cqh, 264px);
			--drop: 18px;
		}
	}
	/* a phone: one row of balconies beside the words */
	@container (max-width: 599px) and (max-aspect-ratio: 9/10) {
		.in {
			--top: 67px;
			--words: 184px;
			--gap: 10px;
			--from: 706;
		}
	}
	@container (max-width: 460px) and (max-aspect-ratio: 2/3) {
		.house .wide {
			display: none;
		}
		.house .tall {
			display: block;
		}
	}
	/* a short one */
	@container (max-width: 599px) and (max-aspect-ratio: 9/10) and (max-height: 660px) {
		.in {
			--top: 58px;
			--roof: calc(var(--top) + 1.34 * var(--fs-hero) + var(--air) + 6.4 * var(--fs-body) + 14px);
		}
		.open p,
		.name p,
		.lv p {
			font-size: 14px;
			line-height: 1.55;
		}
	}
	/* a phone lying down: the title, the steps and the house side by side */
	@container (max-height: 460px) and (min-aspect-ratio: 9/10) {
		.in {
			--from: 499;
			--roof: 50px;
			--top: 46px;
			--in: calc(var(--left) - 264px);
			--words: 440px;
			--gap: 14px;
		}
		.open,
		.name {
			width: calc(var(--in) - var(--side) - 16px);
		}
		/* where the paper rests below the title, what lies under it begins below the roll */
		.name {
			top: 58px;
		}
		.open p {
			font-size: 14px;
		}
		.name p {
			margin-top: 18px;
			font-size: 14px;
		}
		.lv {
			padding-top: 4px;
		}
		.lv,
		h3 {
			font-size: 15px;
			line-height: 1.4;
		}
		.lv p {
			margin-top: 0;
			font-size: 13px;
			line-height: 1.42;
		}
		/* what the last step takes, on one line: the one below it is close */
		.lv:last-child .ln {
			display: inline;
		}
		.lv:last-child .ln + .ln::before {
			content: '· ';
		}
	}
	@container (max-height: 460px) and (min-aspect-ratio: 9/10) and (max-width: 760px) {
		.in {
			--from: 706;
		}
	}

	/* ── standing still: the first screen, and under it the sheet without the paper ── */
	.still {
		height: auto;
	}
	.still .stage {
		position: relative;
		top: 0;
		overflow: visible;
		margin-bottom: calc(100svh - var(--head-h));
	}
	.still .built {
		inset: 100% 0 -100%;
	}
	@media (scripting: none), (prefers-reduced-motion: reduce) {
		.steps {
			height: auto;
		}
		.stage {
			position: relative;
			top: 0;
			overflow: visible;
			margin-bottom: calc(100svh - var(--head-h));
		}
		.built {
			inset: 100% 0 -100%;
		}
		.ink :global(.sheet) {
			opacity: 1 !important;
		}
	}
</style>
