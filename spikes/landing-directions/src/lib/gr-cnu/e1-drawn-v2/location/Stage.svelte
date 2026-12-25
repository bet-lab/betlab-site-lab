<script lang="ts">
	// The way there, on one drawing: the campus in pencil on a sheet on the desk, with the walk from each gate drawn over it
	// by the coloured pencil that lies beside it, and the building they end at coloured in. Scrolling, the camera comes down
	// to that building, the lamplit desk gives way to plain paper, and what is said about it stands beside it. The page goes
	// on down that paper (Walk.svelte).
	//
	// On a screen held upright it is another sheet, the campus turned on it, and what is said stands under the building.
	//
	// Standing still (`still`: less motion asked for, no script, or the pictures did not come) it is the first screen and
	// no more; Still.svelte has the rest.
	import PartTabs from '../PartTabs.svelte';
	import Phrases from '../Phrases.svelte';
	import { between, type Cam } from '../walk/cam.js';
	import { keep } from '../walk/keep.js';
	import Lines from '../walk/Lines.svelte';
	import { calm, onframe, view } from '../walk/view.svelte.js';
	import { clamp, smooth } from '../walk/timeline.js';
	import Place from './Place.svelte';
	import { FROM, OPEN, PLACE, TO } from './copy.js';
	import { painter } from './paint.js';
	import { album, media } from './pictures.js';
	import { REEL, alone, down, moment, plain, said, type Moment } from './shot.js';
	import { COLOURED, DESK, HERE, WAYS, bent, lastCam, lies, type Cut } from './space.js';

	let { still = false, onfail }: { still?: boolean; onfail: () => void } = $props();

	let track = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let plate = $state<HTMLElement>();
	let panel = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();

	/** The canvas has a picture on it. */
	let drawn = $state(false);
	/** Which of the two sheets the stage has room for. Known before anything is fetched. */
	let cut = $state<Cut>('d');
	let alt = $state(OPEN.alt);

	const cutOf = (el: HTMLElement): Cut => (el.clientWidth / Math.max(1, el.clientHeight) > 8 / 7 ? 'd' : 'p');
	/** How long the coloured pencil takes, in ms: along the ways, and over the building. */
	const DRAW = { ways: 1900, whole: 700 };

	const CUTS: Cut[] = ['d', 'p'];
	/** For the building's name: before its door, past the ways that come to it. */
	const under = { d: { x: 1478, y: 960 }, p: { x: 1700, y: 950 } } satisfies Record<Cut, { x: number; y: number }>;

	$effect(() => {
		if (!stage) return;
		const el = stage;
		let later = 0;
		// a frame later: the whole stage is set up anew for it, and not while the page is being laid out
		const sized = new ResizeObserver(() => {
			cancelAnimationFrame(later);
			later = requestAnimationFrame(() => (cut = cutOf(el)));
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

	/** To where the words of the place are read, unless they already are. */
	function reach() {
		if (track && panel && Number(panel.style.getPropertyValue('--o') || 0) < 0.5) track.scrollIntoView({ block: 'end' });
	}

	/** The ways have been drawn once, and are not drawn again when the stage changes. */
	let along = 0;
	let into = 0;

	$effect(() => {
		if (still || view.reduced || calm()) return;
		if (!canvas || !track || !stage || !plate || !panel) return;
		const want = cutOf(stage);
		if (want !== cut) {
			cut = want;
			return;
		}
		const el = stage;
		const scroller = track;
		const [plateEl, words] = [plate, panel];
		const of = cut;
		drawn = false;

		const pictures = album(of, {
			came(name) {
				brush?.came(name);
				if (over) return;
				paint();
				tick();
			},
			fail: onfail
		});
		const brush = painter(canvas, of, pictures);
		if (!brush) {
			// no canvas to draw on: the page standing still, once this has returned
			queueMicrotask(onfail);
			return () => pictures.stop();
		}

		// ── where everything stands on a stage of this size ──────────────────────────────────
		let w = 0;
		let first: Cam = { x: 0, y: 0, k: 1 };
		let last: Cam = first;
		/** Where the words before the building stand: beside the drawing, or under it. */
		let clear = { left: 0, foot: 0 };
		const survey = () => {
			const s = el.getBoundingClientRect();
			w = el.clientWidth;
			const h = el.clientHeight;
			const r = plateEl.getBoundingClientRect();
			const desk = DESK[of];
			const k = r.width / desk.w;
			first = { k, x: desk.x + (s.left - r.left) / k, y: desk.y + (s.top - r.top) / k };
			last = lastCam(of, w, h);
			const stands = HERE[of].box;
			el.style.setProperty('--at', `${((stands.y + stands.h / 2 - last.y) * last.k).toFixed(1)}px`);
			const box = words.getBoundingClientRect();
			clear = of === 'd' ? { left: box.right - s.left + 18, foot: h } : { left: 0, foot: box.top - s.top - 12 };
			for (const n of names) {
				const t = n.tag?.getBoundingClientRect();
				if (t) n.lies = { x: t.left - s.left - n.by[0], y: t.top - s.top - n.by[1], w: t.width, h: t.height };
			}
			brush.fit();
		};

		const told = (what: string) => [...el.querySelectorAll<HTMLElement>(`[data-o="${what}"]`)];
		const parts = { desk: told('desk'), open: told('open'), here: told('here') };
		/** Each name keeps to its place on the paper. */
		const names = [...el.querySelectorAll<HTMLElement>('[data-u]')].map((e) => {
			const [x, y] = (e.dataset[of] ?? '0,0').split(',').map(Number);
			return { e, x, y, tag: e.querySelector('.tag'), lies: { x: 0, y: 0, w: 0, h: 0 }, by: [0, 0] };
		});
		const was = new WeakMap<HTMLElement, string>();
		const fade = (els: HTMLElement[], v: number) => {
			const o = clamp(v).toFixed(3);
			for (const e of els) {
				if (was.get(e) === o) continue;
				was.set(e, o);
				e.style.setProperty('--o', o);
				if (e === words) e.style.pointerEvents = v < 0.5 ? 'none' : '';
			}
		};

		let over = false;
		let now = -1;
		let target = 0;
		let raf = 0;
		let before = 0;

		const camera = ({ kind, t }: Moment): Cam => (kind === 'open' ? first : kind === 'go' ? between(first, last, down(t)) : last);

		/** Everything on the stage at the page's time `now`. */
		function paint() {
			if (!w || now < 0) return;
			const m = moment(now);
			const { kind, t } = m;
			const here = kind === 'here';
			const cam = camera(m);
			/** How far down the camera is, 0 – 1, in even steps of nearness. */
			const near = kind === 'open' ? 0 : here ? 1 : down(t);
			const narrow = w < 600;
			const open = kind === 'open' ? 1 : kind === 'go' ? 1 - smooth(0, 0.26, t) : 0;
			if (open > 0)
				for (const n of names) {
					n.by = [(n.x - cam.x) * cam.k - (n.x - first.x) * first.k, (n.y - cam.y) * cam.k - (n.y - first.y) * first.k];
					n.e.style.translate = `${n.by[0].toFixed(1)}px ${n.by[1].toFixed(1)}px`;
				}
			const white = here ? 1 : kind === 'go' ? plain(t) : 0;
			const has = brush!.draw({
				cam,
				plain: white,
				alone: here ? 1 : kind === 'go' ? alone(t) : 0,
				clear,
				names: names.map(({ lies, by }) => ({ ...lies, x: lies.x + by[0], y: lies.y + by[1] })),
				said: open,
				ways: smooth(0, 1, along),
				line: (narrow ? 2.7 : 3.1) + near * 1.9,
				into: smooth(0, 1, into),
				twice: 0.85 * (1 - smooth(0.2, 0.75, near))
			});
			if (has && !drawn) drawn = true;
			else if (brush!.lost() && drawn) drawn = false;
			// while the pictures are on their way the words have their own ground: the desk, or the paper
			fade(parts.desk, white > 0.5 ? 0 : 1);
			el.style.background = white > 0.5 ? 'var(--paper)' : '';

			fade(parts.open, open);
			fade(parts.here, here ? 1 : kind === 'go' ? said(t) : 0);
			alt = near < 0.5 ? OPEN.alt : PLACE.alt;
		}

		/** One frame: the page's time follows the scroll, and the coloured pencil its own. */
		function step(at: number) {
			raf = 0;
			const dt = before ? Math.min(50, at - before) : 16;
			before = at;
			now = now < 0 ? target : now + (target - now) * (1 - 0.8 ** (dt / 16.7));
			if (Math.abs(target - now) < 0.0002) now = target;
			// it does not keep a reader waiting who has gone on
			const pace = moment(now).kind === 'open' ? 1 : 5;
			if (drawn && along < 1) along = Math.min(1, along + (dt * pace) / DRAW.ways);
			else if (drawn && into < 1) into = Math.min(1, into + (dt * pace) / DRAW.whole);
			paint();
			if (now !== target || (drawn && into < 1)) tick();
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
			tick();
		});
		sized.observe(el);
		// the nearer drawings are fetched once the page has loaded, or at the first scroll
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
			el.style.background = '';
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

<section class="shown" class:still bind:this={track} style:--reel={REEL} aria-labelledby="location-title">
	<div class="tabs"><PartTabs /></div>
	<div class="stage" bind:this={stage}>
		<div class="in">
			<!-- the sheet and the drawing on it, where the canvas will draw them -->
			<div class="plate" bind:this={plate} data-o="desk" style:--o={1}>
				{#each CUTS as c (c)}
					<div class="cut {c}">
						<img class="desk" src={media(`${c}/sheet`)} alt={still ? OPEN.alt : ''} width={c === 'd' ? 2880 : 1576} height={c === 'd' ? 1620 : 2101} loading="lazy" decoding="async" fetchpriority="high" />
						<img class="ink" src={media(`${c}/all`)} alt="" width={c === 'd' ? 3200 : 1760} height={c === 'd' ? 1265 : 1681} loading="lazy" decoding="async" />
						<div class="colour fixed" style="{lies(COLOURED[c], DESK[c])};--of:url({media(`${c}/colour`)})"></div>
						<svg class="fixed" viewBox="{DESK[c].x} {DESK[c].y} {DESK[c].w} {DESK[c].h}" aria-hidden="true">
							{#each WAYS as way (way)}<path d={bent(HERE[c].ways[way])} />{/each}
						</svg>
					</div>
				{/each}
			</div>
			{#if !still}
				<div class="screen moves" role="img" aria-label={alt}><canvas bind:this={canvas} class:drawn></canvas></div>
			{/if}
			<div class="brow" data-o="open" style:--o={1}></div>

			<div class="open" data-o="open" style:--o={1}>
				<h1 id="location-title"><Lines lines={OPEN.title} /></h1>
				<p><Phrases of={OPEN.lead} /></p>
				<address><Phrases of={OPEN.address} /></address>
			</div>
			<ul class="from" class:wait={!still && !drawn} data-o="open" style:--o={1}>
				{#each WAYS as way (way)}
					{@const [d, p] = CUTS.map((c) => HERE[c].ways[way][0])}
					<li class={way} data-u data-d={d.join(',')} data-p={p.join(',')} style="--dx:{d[0]};--dy:{d[1]};--px:{p[0]};--py:{p[1]}">
						<span class="tag"><b>{FROM[way].name}</b><span>{FROM[way].walk}</span></span>
					</li>
				{/each}
				<li class="to" data-u data-d="{under.d.x},{under.d.y}" data-p="{under.p.x},{under.p.y}" style="--dx:{under.d.x};--dy:{under.d.y};--px:{under.p.x};--py:{under.p.y}">
					<span class="tag"><b>{TO}</b></span>
				</li>
			</ul>

			{#if !still}
				<!-- before it is seen it is read, but not pressed; and whoever comes to its link by the keyboard is taken to it -->
				<div class="here moves" bind:this={panel} data-o="here" style:--o={0} style:pointer-events="none" onfocusin={reach}><Place /></div>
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
	/* every measure of the stage is taken from the stage itself: `--k` px to a unit of the photograph, whose left and top end
	   stand at `--x`, `--y`. The far edge of the sheet keeps under the title. */
	.in {
		position: absolute;
		inset: 0;
		--side: max(var(--pad), calc((100cqw - var(--max)) / 2 + var(--pad)));
		/* the title ends here, as it does on the pages before this one */
		--head: clamp(192px, 26cqh, 252px);
		--k: max(100cqw / 2667, 100cqh / 1500);
		--x: max(100cqw - 2667 * var(--k), min(0px, 50cqw - 1225 * var(--k)));
		--y: max(100cqh - 1500 * var(--k), min(0px, max(100cqh - 1310 * var(--k), var(--head) + 14px - 451 * var(--k))));
	}
	.plate {
		position: absolute;
		left: var(--x);
		top: var(--y);
		width: calc(2667 * var(--k));
		height: calc(1500 * var(--k));
		opacity: var(--o);
	}
	.cut {
		position: absolute;
		inset: 0;
		isolation: isolate;
	}
	.cut.p {
		display: none;
	}
	.cut img,
	.cut svg {
		position: absolute;
		left: 0;
		top: 0;
		width: 100%;
		height: 100%;
	}
	/* the drawing begins at the far edge of the sheet */
	.cut .ink {
		top: calc(446 / 1500 * 100%);
		height: calc(1054.3 / 1500 * 100%);
		mix-blend-mode: multiply;
	}
	.cut.p .ink {
		top: calc(596 / 2101 * 100%);
		height: calc(1505.3 / 2101 * 100%);
	}
	/* the colour on the building and the ways where nothing moves: the canvas draws its own */
	.fixed {
		display: none;
		fill: none;
		stroke: var(--lamp-deep);
		stroke-linecap: round;
		stroke-linejoin: round;
		mix-blend-mode: multiply;
	}
	/* laid on twice, as the canvas does from so far */
	.colour {
		position: absolute;
		background:
			var(--of) 0 0 / 100% 100%,
			var(--of) 0 0 / 100% 100%;
		background-blend-mode: multiply;
	}
	.fixed path {
		stroke-width: 3px;
		vector-effect: non-scaling-stroke;
	}
	.still .fixed {
		display: block;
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

	/* the shade on the wall behind the tabs and the title: the sheet keeps the lamp's light */
	.brow {
		position: absolute;
		inset: 0 0 auto 0;
		height: calc(var(--y) + 451 * var(--k));
		pointer-events: none;
		opacity: var(--o);
		background:
			linear-gradient(180deg, rgb(7 12 19 / 0.26), rgb(7 12 19 / 0) 62%),
			linear-gradient(90deg, rgb(7 12 19 / 0.66) 0, rgb(7 12 19 / 0.54) calc(var(--side) + 380px), rgb(7 12 19 / 0) calc(var(--side) + 820px));
		mask-image: linear-gradient(#000 70%, transparent);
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
		/* the title stands where it does on the pages before this one: the address is one line more */
		bottom: calc(100cqh - var(--head) + clamp(18px, 2.6cqh, 30px) - 1.7em);
		opacity: var(--o);
		transform: translateY(calc((1 - var(--o)) * -14px));
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	.open p {
		margin-top: clamp(4px, 1cqh, 12px);
		color: rgb(238 240 242 / 0.94);
	}
	.open address {
		font-style: normal;
		color: rgb(238 240 242 / 0.8);
	}

	/* each name beside the place its way begins at */
	.from {
		list-style: none;
		margin: 0;
		padding: 0;
		color: var(--paper-ink);
		font-size: clamp(14px, calc(11px + 0.3cqw), 17px);
		line-height: 1.36;
		pointer-events: none;
		opacity: var(--o);
	}
	/* they are written on the paper, and not before it is there */
	@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
		.wait {
			visibility: hidden;
		}
	}
	.from li {
		position: absolute;
		--l: calc(var(--x) + (var(--dx) + 165) * var(--k));
		--t: calc(var(--y) + (var(--dy) - 150) * var(--k));
		left: var(--l);
		top: var(--t);
		/* no name runs off the foot of the stage */
		--up: min(0px, calc(100cqh - 36px - var(--t)));
	}
	.tag {
		position: absolute;
		display: grid;
		white-space: nowrap;
		--gap: 11px;
	}
	.from b {
		font-weight: var(--fw-mark);
		letter-spacing: -0.012em;
	}
	.tag > span {
		font-size: 0.9em;
		font-weight: var(--fw-ui);
		color: #353c45;
	}
	.east .tag,
	.stop .tag {
		/* moved up, it keeps clear of the way, which leans to the right */
		left: calc(var(--gap) - var(--up) * 0.5);
		transform: translateY(calc(-50% + var(--up)));
	}
	/* over its way, which sets out under it */
	.north .tag {
		left: 17px;
		bottom: -3px;
	}
	.gate .tag {
		right: var(--gap);
		transform: translateY(calc(-50% + var(--up)));
		text-align: right;
	}
	/* before the door, and clear of the way that goes down beside it */
	.to .tag {
		top: 0;
		transform: translateX(min(-50%, calc(105 * var(--k) - 11px - 100%)));
	}

	/* before the building: beside it, half way down it */
	.here {
		position: absolute;
		left: var(--side);
		top: var(--at, 44cqh);
		max-width: calc(44cqw - var(--side) - 20px);
		transform: translateY(-50%);
		color: var(--paper-ink);
		opacity: var(--o);
		visibility: visible;
	}

	/* standing still: the first screen, wherever the page had come to */
	.still {
		height: auto;
	}
	.still [data-o] {
		--o: 1 !important;
	}
	.still [data-u] {
		translate: none !important;
	}
	.still .stage {
		position: relative;
		top: 0;
	}

	/* a stage nearly square has no room at the sides of the sheet: one name under its place, the other over it */
	@container (min-aspect-ratio: 8/7) and (max-aspect-ratio: 3/2) {
		.gate .tag {
			right: auto;
			left: max(-24px, calc(14px - var(--l)));
			top: 9px;
			transform: none;
			text-align: left;
		}
		.stop .tag {
			left: auto;
			right: max(-46px, calc(var(--l) + 14px - 100cqw));
			bottom: 15px;
			transform: none;
			text-align: right;
		}
	}

	/* upright: the sheet the campus is turned on */
	@container (max-aspect-ratio: 8/7) {
		.in {
			--k: max(100cqw / 1576, 100cqh / 2101, min(100cqw / 1045, 100cqh / 1700));
			--x: max(100cqw - 1576 * var(--k), min(0px, 50cqw - 930 * var(--k)));
			--y: max(100cqh - 2101 * var(--k), min(0px, max(100cqh - 1700 * var(--k), var(--head) + 14px - 601 * var(--k))));
		}
		.plate {
			width: calc(1576 * var(--k));
			height: calc(2101 * var(--k));
		}
		.cut.d {
			display: none;
		}
		.cut.p {
			display: block;
		}
		.brow {
			height: calc(var(--y) + 601 * var(--k));
		}
		.from li {
			--l: calc(var(--x) + (var(--px) - 760) * var(--k));
			--t: calc(var(--y) + var(--py) * var(--k));
		}
		.stop .tag {
			left: auto;
			right: max(-44px, calc(var(--l) + 14px - 100cqw));
			bottom: 9px;
			transform: none;
			text-align: right;
		}
		.to .tag {
			transform: translateX(-50%);
		}
		/* the sheet ends just above it: beside the first bend of its way */
		.north .tag {
			left: calc(88 * var(--k) + 8px);
			bottom: -19px;
		}
		.here {
			top: 72cqh;
			right: var(--side);
			max-width: none;
			transform: none;
		}
	}
	/* a phone: the tabs take two rows, the title stands under them, and what it says of the address is said at the end */
	@container (max-width: 599px) and (max-aspect-ratio: 8/7) {
		.in {
			--k: max(100cqw / 1576, 100cqh / 2101, 214px / 601, min(100cqw / 1045, 100cqh / 1700));
		}
		.open {
			top: 107px;
			bottom: auto;
		}
		.open address {
			display: none;
		}
		.brow {
			background: linear-gradient(180deg, rgb(7 12 19 / 0.5), rgb(7 12 19 / 0.42) 60%, rgb(7 12 19 / 0.2));
		}
		.from {
			font-size: 14px;
		}
		/* no name runs off a narrow screen */
		.east .tag {
			left: auto;
			right: max(-31px, calc(var(--l) + 14px - 100cqw));
			top: 9px;
			transform: none;
			text-align: right;
		}
		.gate .tag {
			right: auto;
			left: max(-24px, calc(14px - var(--l)));
			top: 10px;
			transform: none;
			text-align: left;
		}
		.here {
			top: 68cqh;
		}
	}
	/* a phone on its side: the title and its line stand on one row, over the sheet */
	@container (max-height: 460px) and (min-aspect-ratio: 8/7) {
		.in {
			--head: 112px;
		}
		.open {
			display: flex;
			align-items: baseline;
			gap: 16px;
			top: 62px;
			bottom: auto;
		}
		.open h1 {
			flex: none;
			font-size: 22px;
		}
		.open p {
			margin-top: 0;
			font-size: 13px;
		}
		.open address {
			display: none;
		}
		.here {
			font-size: 14px;
		}
		.north .tag {
			left: calc(61 * var(--k) + 8px);
			bottom: -19px;
		}
		/* these two set out below the foot of so low a stage */
		.gate,
		.east {
			display: none;
		}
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
		.fixed {
			display: block;
		}
	}
</style>
