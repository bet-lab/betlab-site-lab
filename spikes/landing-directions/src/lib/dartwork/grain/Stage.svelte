<script lang="ts">
	// The fields: footage of a real subject with the field's work drawn over it, one after another.
	//
	// The layout is the stylesheet's alone, so it is right before this script runs:
	//  - the pinned stage (PINNED): every scene is fixed to the screen and the scroll is a score
	//    (timeline.ts). The drawing of one field lets go as grains and settles as the next;
	//  - otherwise a document: the opening screen, then the scenes in order, each running while it
	//    is on screen. On a narrow upright screen each is cut to its subject (UPRIGHT), and where
	//    less motion is asked for (CALM) nothing runs and the drawings stand at one moment.
	// The script asks the same questions and runs the drawings to match.
	import { FIELDS } from './content.js';
	import { MEDIA } from './media.js';
	import { soften } from './backdrop.js';
	import { H, W, WHOLE } from './engine.js';
	import { drawGrains, entering, leaving, sample, smooth, type Grain, type Pair, type Play } from './grains.js';
	import { FOOTAGE, Runner, STILL, TALL, UNDER } from './scenes.js';
	import { CALM, PINNED, UPRIGHT } from './screens.js';
	import { beat, HOLD, lead, OPEN, TAIL } from './timeline.js';
	import Opening from './Opening.svelte';

	type Props = {
		/** Hold every drawing and its footage at this time, in seconds. */
		freeze?: number | null;
	};
	let { freeze = null }: Props = $props();

	const n = FIELDS.length;

	let root = $state<HTMLElement>();
	let leadEl = $state<HTMLElement>();
	let fx = $state<HTMLCanvasElement>();
	let opening = $state<ReturnType<typeof Opening>>();
	const sceneEls = $state<(HTMLElement | undefined)[]>([]);
	/** The films. They are put in the page once the script runs, a moment after the scenes. */
	const filmEls = $state<(HTMLVideoElement | undefined)[]>([]);

	/** The script is running: the drawings are there, and the pictures are named by what they show. */
	let alive = $state(false);
	let pinned = $state(false);
	let upright = $state(false);
	let calm = $state(false);

	$effect(() => {
		const asks = [matchMedia(PINNED), matchMedia(UPRIGHT), matchMedia(CALM)];
		const read = () => {
			pinned = asks[0].matches;
			upright = asks[1].matches;
			calm = asks[2].matches;
		};
		read();
		alive = true;
		for (const ask of asks) ask.addEventListener('change', read);
		return () => {
			for (const ask of asks) ask.removeEventListener('change', read);
		};
	});

	type Scene = {
		el: HTMLElement;
		copy: HTMLElement;
		runner: Runner;
		/** It has a layer under the drawing, which shows for as long as the footage does. */
		under: boolean;
		/** What the page was last told about it. */
		off: boolean | null;
		whole: number;
		drawing: number;
		words: number;
		front: boolean | null;
	};

	function make(i: number, el: HTMLElement, video: HTMLVideoElement, pin: boolean, cut: boolean, still: boolean): Scene | null {
		const film = el.querySelector<HTMLElement>('.film');
		const draw = el.querySelector<HTMLCanvasElement>('canvas.draw');
		const copy = el.querySelector<HTMLElement>('.copy');
		if (!film || !draw || !copy) return null;
		const under = el.querySelector<HTMLCanvasElement>('canvas.under');
		const id = FIELDS[i].id;
		const runner = new Runner(id, { film, video, draw, under }, !pin && cut ? TALL[id] : WHOLE, still, !pin);
		return { el, copy, runner, under: !!under, off: null, whole: -1, drawing: -1, words: -1, front: null };
	}

	/** Hand a scene back to the stylesheet. */
	function plain(sc: Scene, i: number) {
		sc.el.style.opacity = sc.el.style.zIndex = '';
		sc.copy.style.opacity = '';
		sc.runner.parts.draw.style.opacity = '';
		sc.el.classList.toggle('off', i > 0);
	}

	/**
	 * The pinned stage. The scroll is read against the score every frame: which field is on, which
	 * one waits under it, and how far a hand-over has gone. `held` stands every clock at one time.
	 */
	function pin(scenes: Scene[], held: number | null) {
		const canvas = fx;
		const head = leadEl;
		const stage = root;
		if (!canvas || !head || !stage) return () => {};
		const g = canvas.getContext('2d');
		let vw = 0,
			vh = 0,
			s = 1,
			dpr = 1,
			screen = 1,
			top = 0;
		let pair: Pair | null = null,
			key = '',
			inked = false,
			said = -1;
		// Grains are drawn in full until they make frames come late; then every second, third or
		// fourth one. Late is measured against `calm`, the time from frame to frame with no grains in
		// the air: a screen that only shows thirty frames a second is not late at thirty.
		let every = 1,
			calm = 0;
		const pace = {
			frames: 0,
			late: 0,
			sum: 0,
			/** Clean runs in a row, and how many it takes to try more grains again. */
			easy: 0,
			need: 3,
			/** The step last come back to. Going late again there doubles `need`. */
			back: 0,
			/** How long a frame took when all the grains first proved too many. */
			full: 0,
			/** Fewer grains made no difference, so they are all drawn and this is left alone. */
			off: false
		};
		let last = performance.now(),
			raf = 0;

		const fit = () => {
			vw = canvas.clientWidth;
			vh = canvas.clientHeight;
			s = Math.min(vw / W, vh / H);
			dpr = Math.min(2, devicePixelRatio || 1);
			canvas.width = Math.round(vw * dpr);
			canvas.height = Math.round(vh * dpr);
			screen = head.offsetHeight / OPEN.hold || innerHeight;
			top = stage.getBoundingClientRect().top + scrollY;
			for (const sc of scenes) sc.runner.fit();
			// The grains were taken from the drawings at their old size.
			pair = part = null;
			key = '';
			// What a frame costs has changed with the size: the pace is found again.
			every = 1;
			calm = 0;
			Object.assign(pace, { frames: 0, late: 0, sum: 0, easy: 0, need: 3, back: 0, full: 0, off: false });
		};

		const put = (sc: Scene, whole: number, drawing: number, words: number, front: boolean) => {
			const off = whole <= 0.001;
			if (off !== sc.off) {
				sc.off = off;
				sc.el.classList.toggle('off', off);
				if (off) {
					sc.el.style.opacity = '';
					sc.whole = -1;
				}
			}
			if (off) return;
			if (whole !== sc.whole) {
				sc.whole = whole;
				sc.el.style.opacity = whole.toFixed(3);
			}
			if (drawing !== sc.drawing) {
				sc.drawing = drawing;
				sc.runner.parts.draw.style.opacity = drawing.toFixed(3);
			}
			if (words !== sc.words) {
				sc.words = words;
				sc.copy.style.opacity = words.toFixed(3);
			}
			if (front !== sc.front) {
				sc.front = front;
				sc.el.style.zIndex = front ? '2' : '1';
			}
		};

		/** The grains of one drawing, as it stands now. */
		const take = (sc: Scene): Grain[] | null => {
			sc.runner.paint();
			const grains = sample(sc.runner.parts.draw);
			return grains.length ? grains : null;
		};
		/**
		 * The grains of a hand-over are taken from the drawings as they stand when it begins. One
		 * drawing is read a frame (reading two back in one frame is felt as a stumble), so going
		 * across takes two frames; `part` is the first of the two, and `tries` the frames left to
		 * get them in.
		 */
		let part: Grain[] | null = null,
			tries = 0;
		const gather = (play: Play, a: Scene, b: Scene | null) => {
			tries--;
			const from = part ?? take(a);
			if (!from) return;
			if (play === 'in') pair = { from: entering(from), to: from };
			else if (play === 'out') pair = { from, to: leaving(from) };
			else if (!part) part = from;
			else {
				const to = b ? take(b) : null;
				if (to) pair = { from, to };
			}
			if (pair) {
				part = null;
				tries = 0;
			}
		};

		const frame = (now: number) => {
			raf = requestAnimationFrame(frame);
			const gap = now - last;
			last = now;
			const dt = Math.min(0.1, Math.max(0, gap / 1000));
			const b = beat((scrollY - top) / screen, n);

			// The field on show, and the one after it, kept ready underneath.
			let a = -1,
				next = -1,
				t = 0,
				play: Play = 'across';
			if (b.kind === 'open' || b.kind === 'in') a = 0;
			else if (b.kind === 'rest' || b.kind === 'across') {
				a = b.i;
				next = b.i + 1 < n ? b.i + 1 : -1;
			} else if (b.kind === 'out') a = n - 1;
			if (b.kind === 'in' || b.kind === 'across' || b.kind === 'out') t = b.t;
			if (b.kind === 'in') play = 'in';
			else if (b.kind === 'out') play = 'out';
			const moving = b.kind === 'in' || b.kind === 'across' || b.kind === 'out';

			scenes.forEach((sc, i) => {
				if (i !== a && i !== next) return sc.runner.sleep();
				const woke = !sc.runner.awake;
				sc.runner.wake();
				if (held === null) {
					sc.runner.clock += dt;
					sc.runner.play(true);
				} else if (woke) {
					sc.runner.clock = held;
					sc.runner.hold(held);
				}
				// The one waiting underneath is drawn once as it wakes, out of sight: its canvases
				// are made then, and not in the frame its grains are first asked for.
				if (woke && i === next) sc.runner.paint();
			});

			const now_ = moving ? `${b.kind}:${a}` : '';
			if (now_ !== key) {
				key = now_;
				pair = part = null;
				tries = moving ? 6 : 0;
				pace.frames = pace.late = pace.sum = 0;
			}
			if (tries > 0 && !pair) gather(play, scenes[a], next >= 0 ? scenes[next] : null);
			const grains = !!pair;

			scenes.forEach((sc, i) => {
				let whole = 0,
					drawing = 1,
					words = 1;
				if (i === a) {
					if (b.kind === 'open') {
						whole = 1;
						drawing = words = 0;
					} else if (b.kind === 'in') {
						// The footage is already there; its drawing gathers on it, and the name follows.
						whole = 1;
						words = smooth(0.52, 0.86, t);
						drawing = grains ? smooth(0.86, 1, t) : words;
					} else if (b.kind === 'rest') whole = 1;
					else {
						// The subject dims while the grains are in the air.
						whole = 1 - smooth(0.1, 0.44, t);
						drawing = grains ? 1 - smooth(0, 0.1, t) : 1;
					}
				} else if (i === next && b.kind === 'across') {
					// The next one comes up under them.
					whole = smooth(0.52, 0.86, t);
					drawing = grains ? smooth(0.86, 1, t) : 1;
				}
				put(sc, whole, drawing, words, i === a);
				if (sc.runner.awake && whole > 0.001 && (drawing > 0.001 || sc.under)) sc.runner.paint();
			});

			const hero = b.kind === 'open' ? 1 : b.kind === 'in' ? 1 - smooth(0.1, 0.44, t) : 0;
			if (hero !== said) {
				said = hero;
				opening?.show(hero);
			}

			if (!g) return;
			if (inked) {
				g.setTransform(dpr, 0, 0, dpr, 0, 0);
				g.clearRect(0, 0, vw, vh);
				inked = false;
			}
			if (!pair) {
				// No grains in the air: this is the pace the screen and the drawings keep by themselves.
				if (gap < 250) calm = calm ? calm + 0.08 * (gap - calm) : gap;
				return;
			}
			g.setTransform(dpr, 0, 0, dpr, 0, 0);
			drawGrains(g, pair, t, { vw, vh, s }, play, every);
			inked = true;
			// Twenty frames at a time. Half of them late: fewer grains. Next to none late, a few times
			// running: more again.
			if (pace.off || t <= 0.08 || t >= 0.9) return;
			pace.frames++;
			pace.sum += gap;
			if (gap > Math.max(24, 1.4 * calm)) pace.late++;
			if (pace.frames < 20) return;
			const took = pace.sum / pace.frames;
			if (pace.late >= 10) {
				if (every === 1) pace.full = took;
				if (every < 4) {
					if (every === pace.back) pace.need = Math.min(48, 2 * pace.need);
					every++;
				} else if (took > 0.8 * pace.full) {
					// A quarter of the grains, and the frames come no sooner: it was never the grains.
					every = 1;
					pace.off = true;
				}
				pace.easy = 0;
			} else if (pace.late <= 1) {
				if (every > 1 && ++pace.easy >= pace.need) {
					every--;
					pace.back = every;
					pace.easy = 0;
				}
			} else pace.easy = 0;
			pace.frames = pace.late = pace.sum = 0;
		};

		fit();
		// What fills the screen round each stage, where the screen is not the stage's shape.
		scenes.forEach((sc, i) => {
			const ground = sc.el.querySelector<HTMLCanvasElement>('canvas.backdrop');
			if (ground) soften(ground, `${MEDIA}/${FOOTAGE[FIELDS[i].id]}.jpg`);
		});
		const sizes = new ResizeObserver(fit);
		sizes.observe(canvas);
		addEventListener('resize', fit);
		raf = requestAnimationFrame(frame);
		return () => {
			cancelAnimationFrame(raf);
			sizes.disconnect();
			removeEventListener('resize', fit);
			canvas.width = canvas.height = 0;
			opening?.show(1);
		};
	}

	/**
	 * The document. Each scene runs while it is on screen, or near it. With `held` its drawing
	 * stands at that time instead; with `film` so does its footage (it is the first frame otherwise).
	 */
	function flow(scenes: Scene[], held: number | null, film: boolean) {
		const stage = root;
		if (!stage) return () => {};
		const by = new Map<Element, Scene>(scenes.map((sc) => [sc.el, sc]));
		const seen = new Set<Scene>();
		let raf = 0,
			last = 0;
		const frame = (now: number) => {
			raf = seen.size ? requestAnimationFrame(frame) : 0;
			const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
			last = now;
			for (const sc of seen) {
				sc.runner.clock += dt;
				sc.runner.paint();
			}
		};
		const watch = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					const sc = by.get(entry.target);
					if (!sc) continue;
					if (!entry.isIntersecting) {
						seen.delete(sc);
						sc.runner.sleep();
						continue;
					}
					seen.add(sc);
					sc.runner.wake();
					if (held === null) {
						sc.runner.play(true);
						if (!raf) {
							last = performance.now();
							raf = requestAnimationFrame(frame);
						}
					} else {
						sc.runner.clock = held;
						if (film) sc.runner.hold(held);
						sc.runner.paint();
					}
				}
			},
			{ rootMargin: '25% 0px' }
		);
		for (const sc of scenes) watch.observe(sc.el);
		const fit = () => {
			for (const sc of seen) if (sc.runner.fit() && held !== null) sc.runner.paint();
		};
		const sizes = new ResizeObserver(fit);
		sizes.observe(stage);
		addEventListener('resize', fit);
		return () => {
			cancelAnimationFrame(raf);
			watch.disconnect();
			sizes.disconnect();
			removeEventListener('resize', fit);
		};
	}

	$effect(() => {
		if (!alive || !root || !fx || !leadEl) return;
		const els = FIELDS.map((_, i) => sceneEls[i]);
		const films = FIELDS.map((_, i) => filmEls[i]);
		const held = freeze ?? (calm ? STILL : null);
		const scenes: Scene[] = [];
		for (let i = 0; i < n; i++) {
			const el = els[i];
			const film = films[i];
			const sc = el && film ? make(i, el, film, pinned, upright, held !== null) : null;
			if (!sc) return;
			scenes.push(sc);
		}
		const stop = pinned ? pin(scenes, held) : flow(scenes, held, freeze !== null);
		// The drawings that take a while to get going do it between frames, before they are asked for.
		let at = 0,
			idle = 0;
		const warm = () => {
			while (at < n && scenes[at].runner.warm(5)) at++;
			idle = at < n ? window.setTimeout(warm, 40) : 0;
			// A canvas is slow to read back the first time. Once here, where nothing waits on it,
			// and not in the frame the first grains are taken.
			if (at >= n && pinned) sample(scenes[0].runner.parts.draw);
		};
		idle = window.setTimeout(warm, 160);
		return () => {
			clearTimeout(idle);
			stop();
			scenes.forEach((sc, i) => {
				sc.runner.sleep();
				plain(sc, i);
			});
		};
	});
</script>

<div class="stage" bind:this={root} style:--open={OPEN.hold} style:--hold={HOLD} style:--tail={TAIL}>
	<div class="lead" bind:this={leadEl}>
		<Opening bind:this={opening} film={alive && !pinned && !calm && freeze === null} />
	</div>

	<ol class="fields">
		{#each FIELDS as field, i (field.id)}
			<li class="field" data-field={field.id} style:--lead={lead(i)} style:--cut={TALL[field.id].x0}>
				{#if i === 0}<span class="at" id="fields"></span>{/if}
				<span class="at" id="field-{field.id}"></span>
				<div class="scene" class:off={i > 0} bind:this={sceneEls[i]}>
					<canvas class="backdrop" aria-hidden="true"></canvas>
					<div class="plate" role={alive ? 'img' : undefined} aria-label={alive ? field.picture : undefined}>
						<div class="film">
							<img
								class="bg"
								src="{MEDIA}/{FOOTAGE[field.id]}.jpg"
								alt={field.alt}
								width="1920"
								height="1080"
								loading={i ? 'lazy' : undefined}
								fetchpriority={i ? undefined : 'high'}
								decoding="async"
							/>
							<!-- Only with the script: a browser without it shows a film's controls over the picture. -->
							{#if alive}
								<video
									class="bg"
									bind:this={filmEls[i]}
									src="{MEDIA}/{FOOTAGE[field.id]}.mp4"
									muted
									loop
									playsinline
									preload="none"
									aria-hidden="true"
									tabindex="-1"
									disablepictureinpicture
								></video>
							{/if}
							<div class="grade"></div>
							{#if UNDER[field.id]}
								<canvas class="under {UNDER[field.id]}" aria-hidden="true"></canvas>
							{/if}
							<canvas class="draw" aria-hidden="true"></canvas>
						</div>
					</div>
					<div class="copy">
						<h2>{field.name}</h2>
						<p>{field.line}</p>
					</div>
				</div>
			</li>
		{/each}
	</ol>

	<div class="tail"></div>
	<canvas class="fx" bind:this={fx} aria-hidden="true"></canvas>
</div>

<style>
	.stage {
		position: relative;
		z-index: 0;
		background: var(--ground);
	}
	.fields {
		margin: 0;
		padding: clamp(44px, 9vh, 88px) 0 0;
		list-style: none;
		display: grid;
		gap: clamp(56px, 11vh, 104px);
	}
	.field {
		position: relative;
	}
	/* Where a link to a field lands: its picture, clear of the header. */
	.at {
		position: absolute;
		left: 0;
		top: calc(-1 * (var(--bar) + 20px));
		width: 1px;
		height: 1px;
		pointer-events: none;
	}
	.tail,
	.fx,
	.backdrop {
		display: none;
	}

	/* A scene: the view of the stage (1600 × 900), with the field's name and line under it. */
	.scene {
		position: relative;
	}
	.plate {
		position: relative;
		aspect-ratio: 16 / 9;
		container-type: size;
		overflow: hidden;
		background: #0a0d12;
	}
	/* The stage, fitted into the plate. `--u` is one stage px. */
	.film {
		--span: 1600;
		--x0: 0;
		--u: min(100cqw / var(--span), 100cqh / 900);
		position: absolute;
		left: calc((100cqw - var(--span) * var(--u)) / 2);
		top: calc((100cqh - 900 * var(--u)) / 2);
		width: calc(var(--span) * var(--u));
		height: calc(900 * var(--u));
		overflow: hidden;
		background: #0a0d12;
	}
	.bg {
		position: absolute;
		top: 0;
		left: calc(var(--x0) * -1 * var(--u));
		width: calc(1600 * var(--u));
		max-width: none;
		height: 100%;
		display: block;
		object-fit: cover;
	}
	.grade {
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, rgb(8 12 20 / 0.26) 0%, rgb(8 12 20 / 0.1) 46%, rgb(6 9 14 / 0.1) 70%, rgb(5 8 12 / 0.78) 100%);
	}
	canvas.under,
	canvas.draw {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	/* The drawing, mirrored in the water. */
	.refl {
		filter: blur(calc(5 * var(--u)));
		opacity: 0.34;
		mix-blend-mode: screen;
		-webkit-mask-image: linear-gradient(0deg, #000 0%, rgb(0 0 0 / 0.5) 55%, transparent 100%);
		mask-image: linear-gradient(0deg, #000 0%, rgb(0 0 0 / 0.5) 55%, transparent 100%);
	}
	/* Heat, tinting the metal it is in. */
	.glow {
		filter: blur(calc(1.6 * var(--u)));
		mix-blend-mode: overlay;
	}
	.copy {
		padding: 22px var(--pad) 0;
	}
	h2 {
		margin: 0;
		font-size: clamp(1.5rem, 6vw, 2rem);
		line-height: 1.12;
		letter-spacing: -0.012em;
		font-weight: 600;
		text-wrap: balance;
	}
	p {
		margin: 10px 0 0;
		max-width: 34em;
		font-size: 1.0625rem;
		line-height: 1.45;
		color: var(--text-2);
		text-wrap: pretty;
	}

	/* A narrow upright screen: the stage is cut to four to five, round the subject. */
	@media (max-width: 719.98px) and (max-aspect-ratio: 1/1) {
		.plate {
			aspect-ratio: 4 / 5;
		}
		.film {
			--span: 720;
			--x0: var(--cut);
		}
	}

	/* A wide screen: the name and line stand on the picture, where the stage sets them. */
	@media (min-width: 1120px) {
		.scene {
			/* No taller than the screen. */
			width: min(100%, 100vh * 16 / 9);
			margin-inline: auto;
			aspect-ratio: 16 / 9;
			container-type: size;
		}
		.plate {
			position: absolute;
			inset: 0;
			aspect-ratio: auto;
		}
		.copy {
			--u: min(100cqw / 1600, 100cqh / 900);
			position: absolute;
			left: calc((100cqw - 1600 * var(--u)) / 2 + 100 * var(--u));
			bottom: calc((100cqh - 900 * var(--u)) / 2 + 58 * var(--u));
			max-width: calc(1100 * var(--u));
			padding: 0;
		}
		h2 {
			font-size: calc(44 * var(--u));
			line-height: 1.1;
			text-wrap: wrap;
		}
		p {
			margin-top: calc(14 * var(--u));
			max-width: calc(720 * var(--u));
			font-size: calc(20 * var(--u));
			line-height: 1.4;
			color: rgb(255 255 255 / 0.74);
			text-wrap: wrap;
		}
	}

	/* The pinned stage. The script asks this same question, word for word (screens.ts). */
	@media (min-width: 1120px) and (min-height: 630px) and (min-aspect-ratio: 6/5) and (prefers-reduced-motion: no-preference) and (scripting: enabled) {
		/* The scroll is the score: the opening, then each field arriving and resting. */
		.lead {
			height: calc(var(--open) * 100vh);
		}
		.fields {
			display: block;
			padding: 0;
		}
		.field {
			height: calc((var(--lead) + var(--hold)) * 100vh);
		}
		/* A link to a field lands a little into its rest. */
		.at {
			top: calc((var(--lead) + 0.3 * var(--hold)) * 100vh);
		}
		.tail {
			display: block;
			height: calc(var(--tail) * 100vh);
		}
		.scene {
			position: fixed;
			inset: 0;
			z-index: 1;
			width: auto;
			margin: 0;
			aspect-ratio: auto;
			pointer-events: none;
		}
		/* A scene that is not on leaves nothing to paint, and stays there to be read. */
		.scene.off {
			opacity: 0;
		}
		.scene.off .backdrop,
		.scene.off .film {
			visibility: hidden;
		}
		/* Until the script has it, the first field stands as the opening does: footage, no name. */
		.field:first-child .copy {
			opacity: 0;
		}
		.plate {
			background: none;
		}
		/* A screen that is not sixteen to nine: the same footage fills what is left over, soft and
		   dark (backdrop.ts makes it, small, and it is stretched here), and the edge of the stage
		   melts into it. */
		.backdrop {
			display: block;
			position: absolute;
			inset: 0;
			width: 100%;
			height: 100%;
			object-fit: cover;
			opacity: 0;
			transition: opacity 0.5s ease;
		}
		.film {
			--bx: max(0px, (100cqw - 1600 * var(--u)) / 2);
			--by: max(0px, (100cqh - 900 * var(--u)) / 2);
			--fx: min(var(--bx), 56 * var(--u));
			--fy: min(var(--by), 56 * var(--u));
			background: none;
			-webkit-mask-image:
				linear-gradient(90deg, transparent 0, #000 var(--fx), #000 calc(100% - var(--fx)), transparent 100%),
				linear-gradient(180deg, transparent 0, #000 var(--fy), #000 calc(100% - var(--fy)), transparent 100%);
			mask-image:
				linear-gradient(90deg, transparent 0, #000 var(--fx), #000 calc(100% - var(--fx)), transparent 100%),
				linear-gradient(180deg, transparent 0, #000 var(--fy), #000 calc(100% - var(--fy)), transparent 100%);
			-webkit-mask-composite: source-in;
			mask-composite: intersect;
		}
		/* The grains cross above the scenes and under the opening lines. */
		.fx {
			display: block;
			position: fixed;
			inset: 0;
			z-index: 3;
			width: 100%;
			height: 100%;
			pointer-events: none;
		}
	}
</style>
