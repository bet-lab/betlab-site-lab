<script lang="ts">
	// The walk on from the landing's end, pinned while the page scrolls under it: one picture fills the box,
	// and as the reader scrolls the next comes in over it and the camera drifts a little toward what the
	// scene is about. The words of each scene stand over the calm part of its picture, as the landing's do;
	// on a screen held upright the picture is a box under the header and the words stand on the ground
	// beneath it. Two scenes carry the landing's pencil: the window, where the hand draws the landing's
	// opening sheet again on its paper, and the old neighbourhood, where a sheet of tracing paper is taped
	// over the picture and the hand rings old houses and draws why the programme was set up.
	import Lines from '../../walk/Lines.svelte';
	import Sheet from '../../walk/Sheet.svelte';
	import { PLAN } from '../../walk/sketch.js';
	import { TALL, WIDE, cover, type Rect } from '../../walk/media.js';
	import { STILLS } from '../../walk/timeline.js';
	import { onframe } from '../../walk/view.svelte.js';
	import { SCENES, statsSaid } from './copy.js';
	import Tracing, { type Fit } from './Tracing.svelte';

	/** Screens of scrolling over which one picture dissolves into the next. */
	const T = 0.4;
	/** How far the camera comes in across a scene. */
	const PUSH = 0.05;
	const LAST = SCENES.length - 1;
	/** Where each scene's picture is halfway in, in screens of scrolling. */
	const B = SCENES.map((_, k) => SCENES.slice(0, k).reduce((a, s) => a + s.len, 0));
	const TOTAL = SCENES.reduce((a, s) => a + s.len, 0);
	const WHY = SCENES.findIndex((s) => s.id === 'why');
	/** The window at dusk and the neighbourhood at dusk are the landing's stills: their units are known. */
	const K0D = STILLS.indexOf('k0d');
	const K6 = STILLS.indexOf('k6');

	let track = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let bw = $state(1440);
	let bh = $state(828);
	/** The screen is held upright: the picture is a box and the words stand under it. */
	let upright = $state(false);
	/** Where the walk is, in screens of scrolling (eased toward the scroll). */
	let s = $state(0);
	/** How far the hand has drawn on the window's paper (by the clock, once the window is there). */
	let hand = $state(0);
	let dawn = $state<Sheet>();
	/** The scenes whose pictures have been asked for: the one on the screen and its neighbours. */
	let asked = $state<boolean[]>(SCENES.map((_, k) => k < 2));

	const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
	const smooth = (a: number, b: number, v: number) => {
		const t = clamp((v - a) / (b - a));
		return t * t * (3 - 2 * t);
	};

	/** The picture of scene k: how much of it is in. */
	const shown = (k: number, at: number) => (k === 0 ? 1 : smooth(B[k] - T / 2, B[k] + T / 2, at));
	/** The words of scene k. Below an upright picture the panel goes straight from one scene to the next. */
	function said(k: number, at: number, panel: boolean) {
		const next = k === LAST ? Infinity : B[k + 1];
		if (panel) return at >= B[k] && at < next ? 1 : 0;
		const inn = k === 0 ? 1 : smooth(B[k] + 0.02, B[k] + 0.24, at);
		const out = k === LAST ? 0 : smooth(next - 0.32, next - 0.12, at);
		return inn * (1 - out);
	}
	/** The camera over scene k: from 1 as its picture starts to come in to 1 + PUSH as it has gone. */
	function push(k: number, at: number) {
		const from = k === 0 ? 0 : B[k] - T / 2;
		const to = k === LAST ? TOTAL : B[k + 1] + T / 2;
		return 1 + PUSH * clamp((at - from) / (to - from));
	}

	const here = $derived.by(() => {
		let k = 0;
		for (let i = 0; i < SCENES.length; i++) if (s >= B[i]) k = i;
		return k;
	});
	const fit = $derived<Fit>(upright ? 'tall' : bw / Math.max(1, bh) < 1.45 ? 'square' : 'wide');
	const cut = $derived(upright ? TALL : WIDE);
	const whyPart = $derived<Rect>(cover(cut, K6, bw, bh, SCENES[WHY].fx));
	const openPart = $derived<Rect>(cover(cut, K0D, bw, bh, SCENES[0].fx));
	/** The hand on the tracing: it starts as the words have come and is done while they still stand. */
	const drawn = $derived(clamp((s - (B[WHY] + 0.1)) / (SCENES[WHY].len * 0.62)));
	/** A sheet is lifted off just before its picture dissolves, so one photograph gives way to the next. */
	const lifted = (k: number, at: number) => 1 - smooth(B[k + 1] - T / 2 - 0.16, B[k + 1] - T / 2 + 0.02, at);

	$effect(() => {
		// ask for the pictures one scene ahead of the reader, and keep what has come
		const want = SCENES.map((_, k) => asked[k] || Math.abs(k - here) <= 1);
		if (want.some((w, k) => w !== asked[k])) asked = want;
	});

	$effect(() => {
		const q = matchMedia('(max-aspect-ratio: 1/1)');
		const on = () => (upright = q.matches);
		on();
		q.addEventListener('change', on);
		return () => q.removeEventListener('change', on);
	});

	// the window's sheet: laid over the part of the window on the screen, drawn as far as the hand has come
	$effect(() => {
		dawn?.set(openPart, bw, lifted(0, s), hand);
	});

	// the hand draws the window's sheet once, by the clock, as soon as the window is on the screen
	$effect(() => {
		let raf = 0;
		let began = 0;
		const draw = (t: number) => {
			if (!began) began = t;
			hand = clamp((t - began) / 2600);
			if (hand < 1) raf = requestAnimationFrame(draw);
		};
		const start = window.setTimeout(() => (raf = requestAnimationFrame(draw)), 500);
		return () => {
			clearTimeout(start);
			cancelAnimationFrame(raf);
		};
	});

	$effect(() => {
		if (!track || !stage) return;
		const scroller = track;
		const el = stage;
		let target = 0;
		let now = -1;
		let raf = 0;
		const step = () => {
			raf = 0;
			now = now < 0 ? target : now + (target - now) * 0.2;
			if (Math.abs(target - now) < 0.0005) now = target;
			s = now;
			if (now !== target) raf = requestAnimationFrame(step);
		};
		const off = onframe(() => {
			// how far the walk has gone under the header, in heights of the pinned stage
			const pin = parseFloat(getComputedStyle(el).top) || 0;
			const h = Math.max(1, el.offsetHeight);
			target = clamp((pin - scroller.getBoundingClientRect().top) / h, 0, TOTAL);
			// a jump (a link, Home, End) crosses the walk at once rather than playing it through
			if (Math.abs(target - now) > 1.2) now = target;
			if (!raf) raf = requestAnimationFrame(step);
		});
		return () => {
			off();
			cancelAnimationFrame(raf);
		};
	});
</script>

<section class="walk" bind:this={track} style:--len={TOTAL} aria-label="설계실 창에서 동네로">
	<div class="stage" bind:this={stage}>
		<div class="box" bind:clientWidth={bw} bind:clientHeight={bh}>
			{#each SCENES as sc, k (sc.id)}
				{@const o = shown(k, s)}
				<div
					class="layer"
					class:gone={o <= 0 || (k < LAST && shown(k + 1, s) >= 1)}
					style:opacity={o}
					style:transform="scale({push(k, s).toFixed(4)})"
					style:transform-origin="{sc.toward[0] * 100}% {sc.toward[1] * 100}%"
				>
					{#if asked[k]}
						<img class="pic d" src={sc.d} alt="" decoding="async" style:object-position="{sc.fx * 100}% 50%" />
						<img class="pic p" src={sc.p} alt="" decoding="async" />
					{/if}
					{#if sc.id === 'open'}
						<Sheet sheet={PLAN} ink="chalk" bind:this={dawn} />
					{:else if sc.id === 'why'}
						<div class="lift" aria-hidden="true" style:opacity={lifted(WHY, s)}>
							<Tracing {fit} part={whyPart} px={bw} {drawn} />
						</div>
					{/if}
				</div>
			{/each}
			{#each SCENES as sc, k (sc.id)}
				{#if sc.spot !== 'wall'}
					<div class="scrim {sc.spot} {sc.ink}" style:opacity={said(k, s, false)}></div>
				{/if}
			{/each}
			<div class="screen" role="img" aria-label={SCENES[here].alt}></div>
		</div>
		<div class="says">
			{#each SCENES as sc, k (sc.id)}
				<!-- every scene's words stay in the reading order; only their light follows the walk -->
				<div class="say {sc.spot} {sc.ink}" style:--o={said(k, s, upright)}>
					{#if sc.kicker}
						<p class="kicker">
							{#each sc.kicker as w, i (i)}{#if i}<span class="dot" aria-hidden="true">·</span>{/if}<span>{w}</span>{/each}
						</p>
					{/if}
					{#if k === 0}
						<h1 class="title hero"><Lines lines={sc.title} /></h1>
					{:else}
						<h2 class="title"><Lines lines={sc.title} /></h2>
					{/if}
					{#if typeof sc.body === 'string'}
						<p class="lead">{sc.body}</p>
					{:else}
						<p class="lead"><Lines lines={sc.body} /></p>
					{/if}
					{#if sc.id === 'why' && statsSaid()}
						<p class="sr">{statsSaid()}</p>
					{/if}
				</div>
			{/each}
		</div>
	</div>
</section>

<style>
	.walk {
		--stage-h: calc(100svh - var(--head-h));
		position: relative;
		height: calc((1 + var(--len)) * var(--stage-h));
		background: var(--ground);
		color: var(--ink);
	}
	.stage {
		position: sticky;
		top: var(--head-h);
		height: var(--stage-h);
		overflow: hidden;
		--box-h: var(--stage-h);
	}
	.box {
		position: absolute;
		inset: 0 0 auto 0;
		height: var(--box-h);
		overflow: hidden;
		background: #16202c;
	}
	.layer {
		position: absolute;
		inset: 0;
		will-change: opacity, transform;
	}
	.layer.gone {
		visibility: hidden;
	}
	.pic {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.pic.p {
		display: none;
	}
	.lift {
		position: absolute;
		inset: 0;
	}
	.screen {
		position: absolute;
		inset: 0;
	}

	/* Each scene's shade: one smooth falloff toward the corner its words stand in, there only while the words
	   are — a dusk shade under light words, a paper-white haze under dark ones (the landing's). */
	.scrim {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.scrim.top-left.light {
		background: radial-gradient(66% 80% at 2% 22%, rgb(7 12 19 / 0.84), rgb(7 12 19 / 0.64) 40%, rgb(7 12 19 / 0) 74%);
	}
	.scrim.bottom-left.light {
		background: radial-gradient(72% 80% at 4% 90%, rgb(7 12 19 / 0.82), rgb(7 12 19 / 0.56) 36%, rgb(7 12 19 / 0) 70%);
	}
	.scrim.right.dark {
		background: radial-gradient(56% 86% at 97% 46%, rgb(246 243 236 / 0.8), rgb(246 243 236 / 0.48) 40%, rgb(246 243 236 / 0) 74%);
	}

	.says {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.say {
		position: absolute;
		width: clamp(380px, 40vw, 560px);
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
		top: 15svh;
		width: min(440px, calc(max(30.1vw, var(--stage-h) * 0.536) - var(--pad) - 32px));
		text-shadow: none;
	}
	.say.top-left {
		left: var(--pad);
		top: 8svh;
	}
	.say.bottom-left {
		left: var(--pad);
		bottom: 9svh;
	}
	/* on the pale wall right of the clinic: as wide as the wall is */
	.say.right {
		right: max(32px, calc(var(--pad) - 16px));
		top: 18svh;
		width: clamp(300px, 25vw, 372px);
	}
	.say.right::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -36px -44px;
		background: rgb(246 243 236 / 0.6);
		filter: blur(26px);
	}
	.kicker {
		margin-bottom: 14px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
		line-height: 1.5;
	}
	.dark .kicker {
		color: var(--paper-ink-2);
	}
	.dot {
		margin: 0 0.45em;
	}
	.title {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
	}
	.title.hero {
		font-size: var(--fs-hero);
	}
	.title :global(.ln) {
		text-wrap: balance;
	}
	.lead {
		margin-top: 20px;
		max-width: 31em;
		font-size: var(--fs-body);
		line-height: 1.66;
		color: rgb(238 240 242 / 0.9);
		text-wrap: pretty;
	}
	.wall .lead {
		color: var(--ink-2);
	}
	.dark .lead {
		color: rgb(29 34 40 / 0.9);
	}

	/* A low wide screen: every scene's words at the top left on one shade, smaller, as the landing does. */
	@media (min-aspect-ratio: 1/1) and (max-height: 560px) {
		.scrim.top-left.light,
		.scrim.bottom-left.light,
		.scrim.right.dark {
			background: linear-gradient(90deg, rgb(7 12 19 / 0.9), rgb(7 12 19 / 0.82) 40%, rgb(7 12 19 / 0.5) 56%, rgb(7 12 19 / 0) 72%);
		}
		.say,
		.say.top-left,
		.say.bottom-left,
		.say.right,
		.say.wall {
			left: var(--pad);
			right: auto;
			top: 3svh;
			bottom: auto;
			width: min(48vw, 420px);
		}
		.say.right::before {
			display: none;
		}
		.say.dark,
		.say.dark .lead,
		.say.dark .kicker {
			color: var(--ink);
			text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
		}
		.title {
			font-size: 20px;
		}
		.title.hero {
			font-size: 24px;
		}
		.kicker {
			margin-bottom: 6px;
			font-size: 12px;
		}
		.lead {
			margin-top: 8px;
			font-size: 13px;
			line-height: 1.55;
		}
	}

	/* A screen held upright: the picture is a 4:5 box under the header, the words stand under it on the
	   ground. The box's lower edge melts into the ground. */
	@media (max-aspect-ratio: 1/1) {
		.stage {
			--box-h: min(calc(100vw * 1.25), calc(var(--stage-h) - 250px));
			background: var(--ground);
		}
		.pic.d {
			display: none;
		}
		.pic.p {
			display: block;
		}
		.box::after {
			content: '';
			position: absolute;
			inset: auto 0 0 0;
			height: 48px;
			background: linear-gradient(to bottom, rgb(11 20 32 / 0), var(--ground));
			pointer-events: none;
		}
		.scrim,
		.say.right::before {
			display: none;
		}
		.says {
			inset: var(--box-h) 0 0 0;
		}
		.say,
		.say.right,
		.say.top-left,
		.say.bottom-left,
		.say.wall {
			left: var(--pad);
			right: var(--pad);
			top: 8px;
			bottom: auto;
			width: auto;
			color: var(--ink);
			text-shadow: none;
			transform: none;
		}
		.say.dark .kicker {
			color: var(--ink-2);
		}
		.say.dark .lead {
			color: rgb(238 240 242 / 0.9);
		}
		.kicker {
			margin-bottom: 8px;
		}
		.title {
			font-size: clamp(20px, 5.6vw, var(--fs-scene));
		}
		.title.hero {
			font-size: clamp(24px, 6.6vw, var(--fs-hero));
		}
		.lead {
			margin-top: 10px;
			font-size: 15px;
			line-height: 1.6;
		}
	}
	@media (max-aspect-ratio: 1/1) and (max-height: 760px) {
		.kicker {
			margin-bottom: 4px;
			font-size: 13px;
		}
		.lead {
			margin-top: 8px;
			font-size: 14px;
			line-height: 1.52;
		}
		.title {
			font-size: 19px;
		}
		.title.hero {
			font-size: 22px;
		}
	}
</style>
