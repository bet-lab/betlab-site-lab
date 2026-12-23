<script lang="ts">
	// The walk: one unbroken shot, pinned while the page scrolls under it. It starts at a studio window
	// with a sheet of tracing paper taped to the glass; a hand draws on the paper over the neighbourhood
	// outside: broken lines for what comes away, whole ones for what is new. The camera goes through the
	// paper and walks to five buildings. At each, a roll of the same paper is laid over the whole picture:
	// the building goes pale under it, the pencil marks what comes away and draws what is new; then the
	// paper is rolled up again, and behind the roll the building stands as it was drawn. At dusk the five
	// stand mended among the houses that are not, and the pencil draws those too, one after another, each
	// mended once it is drawn. At the end the camera comes back to the same window, whose paper has come
	// down, and the name stands on the wall where the first words stood.
	//
	// A line lies only on what is not mended yet, and the paper always covers the whole of what is seen.
	//
	// The pencil is a layer of its own over the canvas, in the picture's own coordinates: the reel says
	// which part of which picture is on the screen, and each drawing takes that part as its view, so a
	// line stays on its wall, window or roof while the camera moves. The roll cuts the stage in two: on
	// the paper's side its drawing and its words, in pencil; on the other the photograph and the words
	// over it, in the ink that place has.
	//
	// On a screen held upright the picture is a box under the header and the words stand on the
	// ground beneath it, so the two never cover each other.
	import { MediaQuery } from 'svelte/reactivity';
	import Lines from '../../walk/Lines.svelte';
	import { keep } from '../../walk/keep.js';
	import { paper } from '../../walk/paper.js';
	import { calm, onframe, view } from '../../walk/view.svelte.js';
	import Sheet, { AWAY } from './Sheet.svelte';
	import { AFTER, OPENING, REVEAL, SCENES, SITE, type Ink, type Lines as LineSet, type Spot } from './copy.js';
	import { ABOVE, CROP, TALL, W, WIDE, media, type Rect } from './media.js';
	import { reel } from './reel.js';
	import { REST, restAt } from './rest.js';
	import { leftOf, rightOf, rollAt, thick } from './roll.js';
	import { SHEETS } from './sheets.js';
	import { FIX_AT, REEL, SEGS, clamp, fixed, holdTime, moment, said, sheetAt, smooth } from './timeline.js';

	let { onfail }: { onfail: () => void } = $props();

	let track = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let box = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	/** What lies on the photograph's side of the roll — its shades and the words over it — and on the paper's. */
	let shades = $state<HTMLElement>();
	let lit = $state<HTMLElement>();
	let laid = $state<HTMLElement>();
	let pencilled = $state<HTMLElement>();
	let roll = $state<HTMLElement>();
	/** The canvas has a picture on it. */
	let drawn = $state(false);
	/** The picture's box is narrower than it is wide enough for the film: the upright cut. */
	let upright = $state(false);
	/** Which of the things said is on the screen most: the picture's description follows it. */
	let here = $state(0);
	/** At a building, the work is done: the picture is the building after it. */
	let done = $state(false);
	/** How many of the five have been mended: what was wrong with those is no longer said. */
	let mended = $state(0);

	/** The drawing on the window, the five on the buildings, and those of the houses the walk did not stop at. */
	let dawn = $state<Sheet>();
	let sheets = $state<Sheet[]>([]);
	let rest = $state<Sheet[]>([]);

	/** The screen is held upright: the words stand under the picture. */
	const under = new MediaQuery('(max-aspect-ratio: 1/1)', false);
	const cut = $derived(upright ? TALL : under.current ? ABOVE : WIDE);

	type Say = { title: LineSet; spot: Spot | 'wall'; ink: Ink; alt: string };
	const SAYS: Say[] = [
		{ title: OPENING.title, spot: 'wall', ink: 'light', alt: OPENING.alt },
		...SCENES.map((s) => ({ title: s.title, spot: s.spot, ink: s.ink, alt: s.alt })),
		{ title: AFTER.title, spot: AFTER.spot, ink: AFTER.ink, alt: AFTER.alt },
		{ title: REVEAL.title, spot: 'wall', ink: 'light', alt: REVEAL.alt }
	];
	const LAST = SAYS.length - 1;
	const NOWHERE: Rect = { x: 0, y: 0, w: 1, h: 1 };
	/** The neighbourhood after the work. */
	const NOW = LAST - 1;
	/** Said at one of the five buildings. */
	const atBuilding = (k: number) => k > 0 && k <= SCENES.length;

	/** Where the hillside's drawings lie on the window: they are drawn in the near picture's units, and that picture is the window's own crop. */
	const GLASS = { x: CROP.x, y: CROP.y, k: CROP.w / W };
	/** How long the hand takes to draw the opening sheet, once the window is on the screen. */
	const DRAWING = 4200;
	/** How wide the roll's own picture is drawn, in px, before it is made as thick as the roll is. */
	const TUBE = 56;
	/** Through a fix (0 – 1): the paper covers everything; the roll has taken half of it up again. */
	const ALL_LAID = 0.5;
	const HALF_UP = 0.845;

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
		if (view.reduced || !track || !stage) return;
		return keep(track, stage);
	});

	$effect(() => {
		if (!canvas || !track || !stage || !box || !shades || !lit || !laid || !pencilled || !roll || view.reduced || calm()) return;
		// The cut is known before anything is fetched, so the walk never starts on the other one.
		const want = measure(box);
		if (want !== upright) {
			upright = want;
			return;
		}
		const el = stage;
		const pane = box;
		const scroller = track;
		const on = [laid, pencilled];
		const off = [shades, lit];
		const tube = roll;
		// The panel layout depends on the screen, while the media cut depends on the picture box.
		const panel = matchMedia('(max-aspect-ratio: 1/1)');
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
		const walk = reel(canvas, cut, {
			ready: (has) => {
				drawn = has;
				if (has) begin();
			},
			// a drawing lies only on its own picture: once that has come, though the page stands still
			came: () => lay(drawnAt),
			fail: onfail
		});
		let target = 0;
		let now = -1;
		/** The time the canvas shows: a jump sets `now` a frame before it is drawn, and a drawing lies only on what is there. */
		let drawnAt = 0;
		let raf = 0;
		/** How far the hand has drawn the opening sheet, 0 – 1. */
		let opening = 0;

		/** Everything one thing said is made of — its words over the photograph, the same on the paper, what lies behind either — and the line that says how a building changes. */
		const parts = (what: string, n: number) => Array.from({ length: n }, (_, k) => ({ els: [...el.querySelectorAll<HTMLElement>(`[data-${what}="${k}"]`)], o: '' }));
		const words = parts('said', SAYS.length);
		const changes = parts('change', SCENES.length + 1);
		const fade = (part: { els: HTMLElement[]; o: string }, v: number) => {
			const o = v.toFixed(3);
			if (o === part.o) return;
			part.o = o;
			for (const e of part.els) e.style.setProperty('--o', o);
		};

		let lying = '-';
		/** The paper across the picture as far as the roll has brought it, or taken it up again; none of it without `f`. */
		const spread = (f: { laid: number; off: number } | null) => {
			const w = pane.clientWidth;
			const h = pane.clientHeight;
			const there = f && f.laid > 0 && f.off < 1 ? f : null;
			const key = there ? `${there.laid.toFixed(4)} ${there.off.toFixed(4)} ${w} ${h} ${panel.matches}` : '';
			if (key === lying) return;
			lying = key;
			for (const e of [...on, tube]) e.style.visibility = there ? 'visible' : 'hidden';
			if (!there) {
				for (const e of off) e.style.clipPath = '';
				paper.tell(null);
				return;
			}
			const laying = there.off <= 0;
			const u = laying ? there.laid : there.off;
			const edge = rollAt(u, w, h);
			const [a, b] = edge;
			const [mine, bare] = laying ? [leftOf(edge), rightOf(edge)] : [rightOf(edge), leftOf(edge)];
			for (const e of on) e.style.clipPath = mine;
			shades!.style.clipPath = bare;
			// under an upright picture the words stand on the ground, not on either
			lit!.style.clipPath = panel.matches ? '' : bare;
			// the roll grows thinner as it gives the paper out, and thicker as it takes it up again
			tube.style.transform = `translate(${((a + b) / 2).toFixed(1)}px, -50%) rotate(${Math.atan((a - b) / Math.max(1, h)).toFixed(4)}rad)`;
			const d = thick(w) * (laying ? 1.2 - 0.35 * u : 0.85 + 0.35 * u);
			tube.style.setProperty('--thick', (d / TUBE).toFixed(3));
			tube.style.setProperty('--way', laying ? '1' : '-1');
			// the header is written over the roll as over the sheet
			paper.tell(laying ? { from: 0, to: a + d / 2 } : { from: a - d / 2, to: w });
		};

		/** Lay every drawing for the walk's time `p`. */
		const lay = (p: number) => {
			const v = walk.view();
			const m = moment(p);
			const s = SEGS[m.seg];
			const width = pane.clientWidth;
			const near = v?.space === 'window' ? v.rect : null;
			// the opening sheet: drawn by the hand at the window — what comes away, then what is new — and gone as
			// the paper comes off the glass
			dawn?.set(near ?? NOWHERE, width, near && m.seg <= 2 ? { on: m.seg < 2 ? 1 : 1 - smooth(0, 0.55, m.t), gone: clamp(opening / 0.36), new: clamp((opening - 0.2) / 0.8) } : AWAY);
			// the houses the walk did not stop at, one after another
			for (let i = 0; i < REST.length; i++) {
				const r = near && s.kind === 'turn' ? restAt(i, m.t) : null;
				rest[i]?.set(near ?? NOWHERE, width, r ? { on: r.left, gone: clamp(r.drawn / 0.5), new: clamp((r.drawn - 0.2) / 0.8) } : AWAY);
			}
			// the five: the paper and its drawing, each only while its building is being mended
			let sheet: ReturnType<typeof sheetAt> | null = null;
			for (let k = 0; k < FIX_AT.length; k++) {
				const f = v && m.seg === FIX_AT[k] ? sheetAt(m.t) : null;
				sheets[k]?.set(f && v ? v.rect : NOWHERE, width, f ? { on: 1, gone: f.gone, new: f.new } : AWAY);
				sheet ??= f;
			}
			spread(sheet);
		};

		/** Keep the caption, its image description and the opening links in step with the picture. */
		const show = (p: number) => {
			walk.draw(p);
			drawnAt = p;
			let most = 0;
			let at = here;
			for (let k = 0; k < SAYS.length; k++) {
				const o = said(k, p, panel.matches);
				fade(words[k], o);
				if (o > most) {
					most = o;
					at = k;
				}
			}
			for (let k = 0; k < FIX_AT.length; k++) fade(changes[k + 1], smooth(0.15, 0.36, fixed(k, p)));
			// what was wrong goes as the paper is taken up: behind the roll over the picture, at half its way beneath one
			mended = FIX_AT.filter((_, k) => fixed(k, p) > (panel.matches ? HALF_UP : ALL_LAID)).length;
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
		const undo = onframe(() => {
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
			undo();
			sized.disconnect();
			cancelAnimationFrame(raf);
			cancelAnimationFrame(hand);
			clearTimeout(anyway);
			for (const img of posters) img.removeEventListener('load', seen);
			removeEventListener('scroll', fill);
			removeEventListener('load', later);
			clearTimeout(waiting);
			walk.stop();
			paper.tell(null);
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
			<Sheet plan={SHEETS[0]} at={GLASS} bind:this={dawn} />
			{#each REST as house, i (i)}
				<Sheet plan={house} at={GLASS} ink="chalk" bind:this={rest[i]} />
			{/each}
			<div class="shades" bind:this={shades}>
				{#each SAYS as s, k (k)}
					<div class="scrim {s.spot} {s.ink}" class:whole={k === NOW} data-said={k} style:--o={k ? 0 : 1}></div>
				{/each}
				<div class="fade"></div>
			</div>
			<div class="laid" bind:this={laid}>
				<div class="film" style:background-image="url({media('trace.webp')})"></div>
				{#each SCENES as s, k (s.field)}
					<Sheet plan={SHEETS[k + 1]} bind:this={sheets[k]} />
				{/each}
				{#each SCENES as s, k (s.field)}
					<div class="haze {s.spot}" data-said={k + 1} style:--o={0}></div>
				{/each}
				<div class="brow"></div>
			</div>
		</div>
		<div class="says">
			<div class="lit" bind:this={lit}>
				{#each SAYS as s, k (k)}
					<div class="say {s.spot} {s.ink}" id={atBuilding(k) ? `scene-${k}` : undefined} class:alley={k === SCENES.length} class:past={atBuilding(k) && k <= mended} data-said={k} style:--o={k ? 0 : 1}>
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
							<h2 class="title"><Lines lines={s.title} /></h2>
							<p class="change" data-change={k} style:--o={0}><Lines lines={SCENES[k - 1].change} /></p>
						{/if}
					</div>
				{/each}
			</div>
			<!-- the words of the five once more, in pencil: what the paper's side of the roll shows -->
			<div class="pencilled" aria-hidden="true" bind:this={pencilled}>
				{#each SCENES as s, i (s.field)}
					<div class="say {s.spot}" class:alley={i === SCENES.length - 1} data-said={i + 1} style:--o={0}>
						<p class="title"><Lines lines={s.title} /></p>
						<p class="change" data-change={i + 1} style:--o={0}><Lines lines={s.change} /></p>
					</div>
				{/each}
			</div>
		</div>
		<div class="rolls" aria-hidden="true">
			<div class="roll" bind:this={roll} style:--tube="{TUBE}px">
				<div class="sides"></div>
				<div class="tube" style:background-image="url({media('roll.webp')})"></div>
			</div>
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
		--fs-mended: clamp(20px, calc(13px + 0.62vw), 22px);
	}
	.box,
	.rolls {
		position: absolute;
		inset: 0 0 auto 0;
		height: var(--box-h);
		overflow: hidden;
	}
	.box {
		isolation: isolate;
		container-type: size;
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
	canvas,
	.shades,
	.laid,
	.film,
	.haze,
	.lit,
	.pencilled {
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
	/* the first words and the last stand on the dark wall itself: no shade, except on a screen too low for the wall */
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

	/* the tracing paper over a building: over everything in the picture's box, its drawing and the lighter
	   ground its words stand on lie on it */
	.laid,
	.pencilled {
		visibility: hidden;
		pointer-events: none;
	}
	.laid {
		z-index: 1;
	}
	.film {
		background: #f1eee6 0 0 / 512px;
		opacity: 0.7;
	}
	.haze {
		opacity: var(--o);
	}
	.haze.top-left {
		background: radial-gradient(56% 66% at 6% 24%, rgb(240 237 229 / 0.94), rgb(240 237 229 / 0.8) 42%, rgb(240 237 229 / 0) 78%);
	}
	.haze.bottom-left {
		background: radial-gradient(58% 60% at 6% 84%, rgb(240 237 229 / 0.94), rgb(240 237 229 / 0.8) 42%, rgb(240 237 229 / 0) 78%);
	}
	.haze.right {
		background: radial-gradient(46% 72% at 96% 46%, rgb(240 237 229 / 0.94), rgb(240 237 229 / 0.8) 42%, rgb(240 237 229 / 0) 78%);
	}

	/* the header's words on the paper: the lines behind them grow as light as those behind the rest */
	.brow {
		position: absolute;
		inset: 0 0 auto 0;
		height: calc(var(--head-h) + 40px);
		background: linear-gradient(180deg, rgb(240 237 229 / 0.9), rgb(240 237 229 / 0.8) calc(var(--head-h) - 10px), rgb(240 237 229 / 0));
	}

	/* the roll: a tube of the same paper across the height of the picture, its shadow on the photograph
	   before it and the turn of the sheet behind it. `--way` turns the two round when it goes back up. */
	.rolls,
	.roll {
		pointer-events: none;
	}
	.roll {
		position: absolute;
		left: 0;
		top: 50%;
		width: 0;
		height: 112%;
		visibility: hidden;
		will-change: transform;
	}
	.sides,
	.tube {
		position: absolute;
		inset-block: 0;
	}
	.sides {
		left: -100px;
		width: 200px;
		transform: scaleX(calc(var(--way, 1) * var(--thick, 1)));
		background: linear-gradient(90deg, rgb(74 66 54 / 0) 0, rgb(74 66 54 / 0.04) 16%, rgb(74 66 54 / 0.12) 28%, rgb(74 66 54 / 0.34) 38%, rgb(74 66 54 / 0.34) 50%, rgb(7 12 19 / 0.62) 50%, rgb(7 12 19 / 0.62) 62%, rgb(7 12 19 / 0.34) 72%, rgb(7 12 19 / 0.12) 86%, rgb(7 12 19 / 0) 100%);
	}
	.tube {
		left: calc(var(--tube) / -2);
		width: var(--tube);
		transform: scaleX(var(--thick, 1));
		background: #e8e3d8 0 0 / 100% 100%;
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
	/* the first words and the last: on the dark wall left of the window, as wide as the wall is */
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
		.say.right.past .change {
			font-size: min(var(--fs-mended), var(--wide) / 18);
		}
	}
	.title {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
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
	.pencilled :is(.say, .change) {
		color: var(--paper-ink);
		text-shadow: none;
	}
	/* no line runs into a word: around the words the paper is rubbed clean, with no edge to where that
	   ends. The bare wall beside the clinic has no line on it to rub out. */
	.pencilled :is(.title, .change) {
		position: relative;
		width: fit-content;
	}
	.pencilled .say:not(.right) :is(.title, .change)::before {
		content: '';
		position: absolute;
		inset: -26px -60px;
		z-index: -1;
		background: rgb(240 237 229 / 0.86);
		mask-image: linear-gradient(90deg, transparent, #000 52px calc(100% - 52px), transparent), linear-gradient(transparent, #000 24px calc(100% - 24px), transparent);
		mask-composite: intersect;
	}
	/* over the mended building the problem is gone from sight, and how it was mended stands in its place */
	.past .title {
		position: absolute;
		inset: 0 0 auto 0;
		opacity: 0;
	}
	.past .change {
		margin-top: 0;
		font-size: var(--fs-mended);
		font-weight: var(--fw-ui);
		letter-spacing: -0.012em;
		line-height: 1.52;
	}
	/* on a bright wall it keeps to the bare part of it, in the shorter lines */
	.dark.past :global(.for-d) {
		display: none;
	}
	.dark.past :global(.for-p) {
		display: inline;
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

	/* A low wide screen: too little room to keep the words clear of the picture, so every place's words
	   stand at the top left on one shade that falls off toward the middle, smaller: light words on the
	   photograph's shade, pencil on the paper's. They start where the header's own shade has faded out. */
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
		.haze,
		.haze.top-left,
		.haze.bottom-left,
		.haze.right {
			background: linear-gradient(90deg, rgb(240 237 229 / 0.95), rgb(240 237 229 / 0.88) 40%, rgb(240 237 229 / 0.5) 56%, rgb(240 237 229 / 0) 72%);
		}
		.say,
		.say.top-left,
		.say.bottom-left,
		.say.right,
		.say.wall {
			left: var(--pad);
			right: auto;
			top: calc(var(--head-h) + 48px);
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
		.stage {
			--fs-mended: 17px;
		}
		.change:not(.past *) {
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
	   ground. The box's lower edge melts into the ground; the paper on it is a sheet, and keeps its edge. */
	@media (max-aspect-ratio: 1/1) {
		.stage {
			--panel: clamp(260px, 32svh, 320px);
			--box-h: calc(100svh - var(--panel));
			--fs-mended: clamp(19px, 5.6vw, 22px);
			background: var(--ground);
		}
		.poster.d {
			display: none;
		}
		.poster.p {
			display: block;
			object-position: 50% 50%;
		}
		/* a box wide enough for the film itself: the window in the middle of it */
		@container (min-aspect-ratio: 21/20) {
			.poster.p {
				display: none;
			}
			.poster.d {
				display: block;
				object-position: calc(50cqw - 100cqh * 16 / 9 * 0.53) 50%;
			}
		}
		.box::after {
			content: '';
			position: absolute;
			inset: auto 0 0 0;
			height: 56px;
			background: linear-gradient(to bottom, rgb(11 20 32 / 0), var(--ground));
			pointer-events: none;
		}
		.scrim,
		.haze,
		.pencilled {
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
		.lead {
			margin-top: 12px;
		}
		.change:not(.past *) {
			margin-top: 14px;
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
		.change:not(.past *) {
			font-size: 14px;
			line-height: 1.52;
		}
		.lead {
			margin-top: 8px;
		}
		.change:not(.past *) {
			margin-top: 10px;
		}
	}
</style>
