<script lang="ts">
	// The walk: one unbroken shot, pinned while the page scrolls under it. It starts at a studio window
	// with a sheet of tracing paper taped to the glass; a hand draws on the paper over the neighbourhood
	// outside: broken lines for what comes away, whole ones for what is new. The camera goes through the
	// paper and walks to five buildings. At each, a sheet is laid across part of the building as it stands;
	// the problem is named, how the place changes is drawn on the sheet and said in one line, and inside the
	// sheet the building as it stands after the work comes up under the lines, beside the rest of it as it
	// is; then the sheet comes off and the whole building is the mended one. Then the window's drawing is
	// laid over the whole neighbourhood at dusk, and under it the neighbourhood as it stands once the work
	// is done sweeps in. At the end the camera comes back to the same window, and the name stands on the paper.
	//
	// The pencil is a layer of its own over the canvas, in the picture's own coordinates: the reel says
	// which part of which picture is on the screen, and each sheet takes that part as its view, so a
	// line stays on its wall, window or roof while the camera moves.
	//
	// On a screen held upright the picture is a box under the header and the words stand on the
	// ground beneath it, so the two never cover each other.
	import Lines from '../../walk/Lines.svelte';
	import { calm, onframe, view } from '../../walk/view.svelte.js';
	import Sheet, { AWAY } from './Sheet.svelte';
	import { AFTER, OPENING, REVEAL, SCENES, SITE, type Ink, type Lines as LineSet, type Spot } from './copy.js';
	import { CROP, TALL, W, WIDE, media, type Rect } from './media.js';
	import { reel } from './reel.js';
	import { SHEETS, type Words } from './sheets.js';
	import { FIX_AT, REEL, SEGS, clamp, fixed, holdTime, moment, said, sheetAt, smooth } from './timeline.js';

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
	/** At a building, the work is done: the picture is the building after it. */
	let done = $state(false);

	let dawn = $state<Sheet>();
	let dusk = $state<Sheet>();
	let sheets = $state<Sheet[]>([]);

	const cut = $derived(upright ? TALL : WIDE);

	type Say = { title: LineSet; spot: Spot | 'wall' | 'paper'; ink: Ink; alt: string };
	const SAYS: Say[] = [
		{ title: OPENING.title, spot: 'wall', ink: 'light', alt: OPENING.alt },
		...SCENES.map((s) => ({ title: s.title, spot: s.spot, ink: s.ink, alt: s.alt })),
		{ title: AFTER.title, spot: AFTER.spot, ink: AFTER.ink, alt: AFTER.alt },
		{ title: REVEAL.title, spot: 'paper', ink: 'light', alt: REVEAL.alt }
	];
	const LAST = SAYS.length - 1;
	const NOWHERE: Rect = { x: 0, y: 0, w: 1, h: 1 };
	/** The neighbourhood after the work. */
	const NOW = LAST - 1;
	/** Said at one of the five buildings. */
	const atBuilding = (k: number) => k > 0 && k <= SCENES.length;

	/** The tracing paper in the studio window, in the window picture's units. */
	const PAPER: Rect = { x: 528, y: 158, w: 584, h: 442 };
	/** Where the drawing on it lies: it is drawn in the near picture's units, and that picture is the window's own crop. */
	const GLASS = { x: CROP.x, y: CROP.y, k: CROP.w / W };
	/** How long the hand takes to draw the opening sheet, once the window is on the screen. */
	const DRAWING = 4200;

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
		const pane = box;
		const scroller = track;
		const shown = cut;
		const tall = upright;
		// The panel layout depends on the screen, while the media cut depends on the picture box.
		const panel = matchMedia('(max-aspect-ratio: 1/1)');
		const low = matchMedia('(max-height: 520px)');
		const words = (): Words => (panel.matches ? 'under' : low.matches ? 'low' : 'beside');
		drawn = false;
		// the hand starts drawing once there is a picture to draw over: the window on the canvas or its
		// poster, or after a moment without either
		let started = false;
		let hand = 0;
		let began = 0;
		const begin = () => {
			if (started) return;
			started = true;
			hand = requestAnimationFrame(drawing);
		};
		const walk = reel(canvas, shown, words, {
			ready: (on) => {
				drawn = on;
				if (on) begin();
			},
			// a sheet is laid only on its own picture: once that has come, though the page stands still
			came: () => lay(drawnAt),
			fail: onfail
		});
		let target = 0;
		let now = -1;
		/** The time the canvas shows: a jump sets `now` a frame before it is drawn, and a sheet lies only on what is there. */
		let drawnAt = 0;
		let raf = 0;
		/** How far the hand has drawn the opening sheet, 0 – 1. */
		let opening = 0;

		/** Lay every sheet for the walk's time `p`. */
		const lay = (p: number) => {
			const v = walk.view();
			const m = moment(p);
			const s = SEGS[m.seg];
			const width = pane.clientWidth;
			const last = SEGS.length - 1;
			// the opening sheet: drawn by the hand at the window — what comes away, then what is new — and gone as
			// the paper comes off the glass
			let a = AWAY;
			if (m.seg <= 2) {
				const on = m.seg < 2 ? 1 : 1 - smooth(0, 0.55, m.t);
				a = { on, veil: 0, gone: clamp(opening / 0.36), new: clamp((opening - 0.2) / 0.8) };
			}
			// the dusk sheet: laid over the whole neighbourhood and lifted once the change has swept in; drawn once
			// more as the paper comes back — by then nothing is left to take away — and quieter under the name
			let b = AWAY;
			// how far the lines step back before the name comes: on an upright screen it stands clear of them
			const quiet = tall ? 0 : 0.76;
			if (s.kind === 'turn') {
				b = {
					on: smooth(0, 0.1, m.t) * (1 - smooth(0.84, 0.98, m.t)),
					veil: 0,
					gone: clamp((m.t - 0.02) / 0.2) * (1 - smooth(0.56, 0.8, m.t)),
					new: clamp((m.t - 0.08) / 0.4)
				};
			} else if (m.seg === last - 2) b = { on: smooth(0.3, 0.9, m.t), veil: 0, gone: 0, new: smooth(0.25, 0.95, m.t) };
			else if (m.seg === last - 1) b = { on: 1 - quiet * smooth(0.36, 0.68, m.t), veil: 0, gone: 0, new: 1 };
			else if (m.seg === last) b = { on: 1 - quiet, veil: 0, gone: 0, new: 1 };
			if (v && v.space === 'window') {
				dawn?.set(v.rect, width, a);
				dusk?.set(v.rect, width, b);
				// where the paper is on the screen, for the name at the end
				const kx = width / v.rect.w;
				const ky = pane.clientHeight / v.rect.h;
				el.style.setProperty('--px', `${((PAPER.x - v.rect.x) * kx).toFixed(1)}px`);
				el.style.setProperty('--py', `${((PAPER.y - v.rect.y) * ky).toFixed(1)}px`);
				el.style.setProperty('--pw', `${(PAPER.w * kx).toFixed(1)}px`);
				el.style.setProperty('--ph', `${(PAPER.h * ky).toFixed(1)}px`);
			} else {
				dawn?.set(NOWHERE, width, AWAY);
				dusk?.set(NOWHERE, width, AWAY);
			}
			// the five sheets: each only while its fix runs
			for (let k = 0; k < FIX_AT.length; k++) {
				const here = v && m.seg === FIX_AT[k];
				sheets[k]?.set(here ? v.rect : NOWHERE, width, here ? sheetAt(m.t) : AWAY, words());
			}
		};

		/** Keep the caption, its image description and the opening links in step with the picture. */
		const show = (p: number) => {
			walk.draw(p);
			drawnAt = p;
			let most = 0;
			let at = here;
			for (let k = 0; k < SAYS.length; k++) {
				const o = said(k, p, panel.matches);
				el.style.setProperty(`--s${k}`, o.toFixed(3));
				if (o > most) {
					most = o;
					at = k;
				}
			}
			for (let k = 0; k < FIX_AT.length; k++) {
				const f = fixed(k, p);
				el.style.setProperty(`--a${k + 1}`, smooth(0.15, 0.36, f).toFixed(3));
			}
			// between two things said, the picture's description stays with the last one
			here = at;
			done = atBuilding(at) && fixed(at - 1, p) > 0.8;
			lay(p);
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
			// A link or a history jump can cross the entire walk in one frame.
			// Skip the intermediate shots instead of playing them backwards at high speed.
			if (Math.abs(target - now) * REEL > 1) now = target;
			if (!raf) raf = requestAnimationFrame(step);
		});
		// the hand draws the opening sheet once, by the clock, not by the scroll
		function drawing(t: number) {
			if (!began) began = t;
			opening = clamp((t - began) / DRAWING);
			lay(drawnAt);
			hand = opening < 1 ? requestAnimationFrame(drawing) : 0;
		}
		const posters = [...pane.querySelectorAll<HTMLImageElement>('img.poster')];
		const seen = () => {
			if (posters.some((img) => img.complete && img.naturalWidth > 0 && img.offsetParent)) begin();
		};
		for (const img of posters) img.addEventListener('load', seen);
		seen();
		const anyway = window.setTimeout(begin, 1500);

		const sized = new ResizeObserver(() => {
			walk.fit();
			lay(drawnAt);
		});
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

		return () => {
			off();
			sized.disconnect();
			cancelAnimationFrame(raf);
			cancelAnimationFrame(hand);
			clearTimeout(anyway);
			for (const img of posters) img.removeEventListener('load', seen);
			removeEventListener('scroll', fill);
			removeEventListener('load', later);
			clearTimeout(waiting);
			walk.stop();
		};
	});

	const alt = $derived(done && atBuilding(here) ? SCENES[here - 1].altAfter : SAYS[here].alt);
</script>

<section class="walk" bind:this={track} style:--reel={REEL} aria-label="설계실 창에서 동네까지">
	<!-- Each anchor occupies the actual scroll position of a finished building. -->
	{#each SCENES as scene, i (scene.field)}
		<div class="marker" id="walk-{i + 1}" style:--at={holdTime(i + 1)}
			role="group" tabindex="-1" aria-label={scene.building} aria-describedby="scene-{i + 1}"></div>
	{/each}
	<div class="stage" bind:this={stage}>
		<div class="box" bind:this={box}>
			<!-- one poster for each shape of screen; the one the screen does not show is never fetched -->
			<img class="poster d" src={media('d/k0-poster.webp')} alt="" loading="lazy" decoding="async" fetchpriority="high" />
			<img class="poster p" src={media('p/k0-poster.webp')} alt="" loading="lazy" decoding="async" fetchpriority="high" />
			<div class="screen" role="img" aria-label={alt}>
				<canvas bind:this={canvas} class:drawn></canvas>
			</div>
			<Sheet plan={SHEETS[0]} at={GLASS} bare bind:this={dawn} />
			<Sheet plan={SHEETS[0]} at={GLASS} bare ink="chalk" bind:this={dusk} />
			{#each SCENES as s, k (s.field)}
				<Sheet plan={SHEETS[k + 1]} bind:this={sheets[k]} />
			{/each}
			{#each SAYS as s, k (k)}
				{#if s.spot !== 'paper'}
					<div class="scrim {s.spot} {s.ink}" class:whole={k === NOW} style:--o="var(--s{k}, {k === 0 ? 1 : 0})"></div>
				{/if}
			{/each}
			<div class="fade"></div>
		</div>
		<div class="says">
			{#each SAYS as s, k (k)}
				<div
					class="say {s.spot} {s.ink}"
					id={atBuilding(k) ? `scene-${k}` : undefined}
					class:alley={k === SCENES.length}
					style:--o="var(--s{k}, {k === 0 ? 1 : 0})"
				>
					{#if k === 0}
						<h1 class="title hero"><Lines lines={s.title} /></h1>
						<p class="lead"><Lines lines={OPENING.lead} /></p>
					{:else if k === NOW}
						<h2 class="title"><Lines lines={s.title} /></h2>
						<p class="lead"><Lines lines={AFTER.lead} /></p>
					{:else if k === LAST}
						<p class="kicker">{REVEAL.lead}</p>
						<h2 class="title big"><Lines lines={s.title} /></h2>
						<p class="mark">
							<span class="name">{SITE.name}</span>
							<span class="house">{SITE.house}</span>
						</p>
					{:else}
						{@const sc = SCENES[k - 1]}
						<h2 class="title"><Lines lines={s.title} /></h2>
						<p class="change" style:--o="var(--a{k}, 0)"><Lines lines={sc.change} /></p>
					{/if}
				</div>
			{/each}
		</div>
	</div>
</section>

<style>
	.walk {
		position: relative;
		height: calc((1 + var(--reel)) * 100svh);
		background: var(--ground);
	}
	.marker {
		position: absolute;
		top: calc((100% - 100svh) * var(--at));
		width: 1px;
		height: 1px;
		scroll-margin: 0;
		outline: none;
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		--box-h: 100svh;
		/* the paper in the window, until the walk has measured it: where it lies on a 1440 × 900 screen */
		--px: 573px;
		--py: 186px;
		--pw: 687px;
		--ph: 520px;
	}
	.box {
		position: absolute;
		inset: 0 0 auto 0;
		height: var(--box-h);
		overflow: hidden;
		background: #16202c;
	}
	.poster {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 0% 50%;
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
	   the words are — a dusk shade under light words, a paper-white haze under dark ones. */
	.scrim {
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: var(--o);
	}
	.scrim.top-left.light {
		background: radial-gradient(70% 80% at 4% 22%, rgb(7 12 19 / 0.74), rgb(7 12 19 / 0.5) 36%, rgb(7 12 19 / 0) 70%);
	}
	/* the whole neighbourhood is busy to its edges: a deeper shade, falling off before the middle */
	.scrim.top-left.light.whole {
		background: radial-gradient(64% 78% at 2% 24%, rgb(7 12 19 / 0.86), rgb(7 12 19 / 0.68) 40%, rgb(7 12 19 / 0) 74%);
	}
	.scrim.top-left.dark {
		background: radial-gradient(62% 72% at 4% 20%, rgb(246 243 236 / 0.8), rgb(246 243 236 / 0.5) 38%, rgb(246 243 236 / 0) 72%);
	}
	.scrim.bottom-left.light {
		background: radial-gradient(72% 80% at 4% 90%, rgb(7 12 19 / 0.82), rgb(7 12 19 / 0.56) 36%, rgb(7 12 19 / 0) 70%);
	}
	.scrim.right.dark {
		background: radial-gradient(56% 86% at 97% 46%, rgb(246 243 236 / 0.8), rgb(246 243 236 / 0.48) 40%, rgb(246 243 236 / 0) 74%);
	}
	/* the opening stands on the dark wall itself: no shade, except on a screen too low for the wall */
	.scrim.wall {
		display: none;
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
		width: clamp(340px, 38vw, 548px);
		opacity: var(--o);
		transform: translateY(calc((1 - var(--o)) * 14px));
		color: var(--ink);
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
	}
	.say.dark {
		color: var(--paper-ink);
		text-shadow: 0 1px 16px rgb(255 252 245 / 0.55);
	}
	/* the opening: on the dark wall left of the window, as wide as the wall is */
	.say.wall {
		left: var(--pad);
		top: calc(var(--head-h) + 15svh);
		width: min(440px, calc(max(30.1vw, 53.6svh) - var(--pad) - 32px));
		text-shadow: none;
	}
	.say.top-left {
		left: var(--pad);
		top: calc(var(--head-h) + 8svh);
	}
	.say.bottom-left {
		left: var(--pad);
		bottom: 9svh;
	}
	.say.right {
		right: var(--pad);
		top: 26svh;
		width: clamp(324px, 27.5vw, 410px);
	}
	/* the clinic: its words stand on the bare wall beside it, however much of that wall the screen shows */
	@media (min-aspect-ratio: 13/10) and (min-height: 521px) {
		.say.right {
			--wall: calc(max(100vw / 1360, 100svh / 765) * 406);
			--wide: min(410px, var(--wall) - 40px);
			width: var(--wide);
			right: min(var(--pad), var(--wall) - 16px - var(--wide));
		}
		.say.right .title {
			font-size: min(var(--fs-scene), var(--wide) / 11.8);
		}
	}
	/* the end: on the tracing paper in the window */
	.say.paper {
		--sheet-left: min(calc(var(--px) + var(--pw) * 0.1), 100% - 300px - var(--pad));
		left: var(--sheet-left);
		top: calc(var(--py) + var(--ph) * 0.5);
		width: min(calc(var(--pw) * 0.8), 100% - var(--sheet-left) - var(--pad));
		transform: translateY(calc(-50% + (1 - var(--o)) * 14px));
	}
	/* the paper a little darker where the name stands on it, falling off before its edges */
	.say.paper::before {
		content: '';
		position: absolute;
		inset: -56px -40px -56px -72px;
		z-index: -1;
		background: radial-gradient(closest-side, rgb(7 12 19 / 0.42), rgb(7 12 19 / 0.3) 50%, rgb(7 12 19 / 0));
	}
	.title {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
	}
	.title :global(.ln) {
		text-wrap: balance;
	}
	@media (max-width: 1299px) {
		.alley :global(.for-d),
		.right :global(.for-d) {
			display: none;
		}
		.alley :global(.for-p),
		.right :global(.for-p) {
			display: inline;
		}
	}
	.title.hero {
		font-size: var(--fs-hero);
	}
	.title.big {
		font-size: var(--fs-reveal);
	}
	.lead {
		margin-top: 20px;
		font-size: var(--fs-body);
		line-height: var(--lh-body);
		color: var(--ink-2);
	}
	.kicker {
		margin-bottom: 16px;
		font-size: var(--fs-body);
		line-height: 1.5;
		color: rgb(238 240 242 / 0.94);
	}
	/* how the place changes: one line under the problem, arriving as the drawing does */
	.change {
		margin-top: 20px;
		font-size: var(--fs-body);
		line-height: 1.62;
		color: rgb(238 240 242 / 0.92);
		text-wrap: balance;
		opacity: var(--o);
		transform: translateY(calc((1 - var(--o)) * 8px));
	}
	.dark .change {
		color: var(--paper-ink);
	}
	/* over the whole neighbourhood, as over the five buildings: the second lines as light as theirs */
	.top-left .lead {
		color: rgb(238 240 242 / 0.92);
	}
	.mark {
		margin-top: 28px;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.name {
		font-size: 18px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
	}
	.house {
		font-size: var(--fs-small);
		color: var(--ink);
	}

	/* A low wide screen: too little room to keep the words clear of the picture and its sheet, so
	   every place's words stand at the top left on one shade that falls off toward the middle, light
	   words, smaller. */
	@media (min-aspect-ratio: 1/1) and (max-height: 520px) {
		.scrim.wall,
		.scrim.top-left.light,
		.scrim.top-left.light.whole,
		.scrim.top-left.dark,
		.scrim.bottom-left.light,
		.scrim.right.dark {
			display: block;
			background: linear-gradient(90deg, rgb(7 12 19 / 0.9), rgb(7 12 19 / 0.82) 40%, rgb(7 12 19 / 0.5) 56%, rgb(7 12 19 / 0) 72%);
		}
		.say,
		.say.top-left,
		.say.bottom-left,
		.say.right,
		.say.wall {
			left: var(--pad);
			right: auto;
			top: calc(var(--head-h) + 2svh);
			bottom: auto;
			width: min(48vw, 420px);
		}
		.say.dark,
		.say.dark .change {
			color: var(--ink);
			text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
		}
		.title,
		.title.big {
			font-size: 20px;
		}
		.title.hero {
			font-size: 24px;
		}
		.lead {
			margin-top: 8px;
			font-size: 13px;
			line-height: 1.55;
		}
		.kicker {
			margin-bottom: 8px;
			font-size: 13px;
		}
		.change {
			margin-top: 8px;
			font-size: 13px;
			line-height: 1.5;
		}
		.mark {
			margin-top: 12px;
		}
		.name {
			font-size: 15px;
		}
	}

	/* A screen held upright: the picture is a box under the header, the words stand under it on the
	   ground. The box's lower edge melts into the ground. */
	@media (max-aspect-ratio: 1/1) {
		.stage {
			--panel: clamp(260px, 32svh, 320px);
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
			background: linear-gradient(to bottom, rgb(11 20 32 / 0), var(--ground));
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
		.say.top-left,
		.say.bottom-left,
		.say.wall,
		.say.paper {
			left: var(--pad);
			right: var(--pad);
			top: 10px;
			bottom: auto;
			width: auto;
			color: var(--ink);
			text-shadow: none;
			transform: none;
		}
		.title:not(.hero, .big) {
			font-size: clamp(20px, 6.2vw, var(--fs-scene));
		}
		.say.dark .change {
			color: rgb(238 240 242 / 0.9);
		}
		.say.paper::before {
			display: none;
		}
		.lead {
			margin-top: 12px;
		}
		.change {
			margin-top: 14px;
			font-size: var(--fs-body);
			line-height: 1.58;
		}
		.mark {
			margin-top: 14px;
		}
		.kicker {
			margin-bottom: 10px;
		}
	}
	/* a short upright phone: the shorter lines first */
	@media (max-aspect-ratio: 1/1) and (max-height: 700px) {
		.lead,
		.change {
			font-size: 14px;
			line-height: 1.52;
		}
		.lead {
			margin-top: 8px;
		}
		.change {
			margin-top: 10px;
		}
	}
</style>
