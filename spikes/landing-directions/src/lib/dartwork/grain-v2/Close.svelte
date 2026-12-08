<script lang="ts">
	// The last screen: the contact lines, and under them the five fields standing side by side, each
	// a way back to its place on the page.
	//
	// On the pinned stage it is fixed to the screen, set on the stage's own measure (1600 × 900), and
	// lies under the sheet of text. It is only ever seen below the sheet's lower edge as that lifts
	// away, and climbs a little as it is uncovered. Each strip runs its field's film and drawing, and
	// only while this screen is near.
	// Laid out as a document it is the last section of the page. On a wide screen the strips stand
	// as they do on the stage, their drawings running while they are on screen, or held at one
	// moment where less motion is asked for. On a narrow one each field is a band across the page: a
	// window on its scene, the first frame of the film with the drawing standing over it at one
	// moment. (Asked to, the bands are cut from the first frame alone, as they first were.)
	import { CONTACT, EMAIL, FIELDS } from './content.js';
	import { WHOLE } from './engine.js';
	import { smooth } from './grains.js';
	import { MEDIA } from './media.js';
	import { motion } from './motion.svelte.js';
	import { BAND, FOOTAGE, KEEP, LOOK, QUIET, Runner, STILL, UNDER } from './scenes.js';
	import { CALM, PINNED, WIDE } from './screens.js';

	type Props = {
		/** Hold every drawing and its footage at this time, in seconds. */
		freeze?: number | null;
		/** The page's footer. On the pinned stage it is the foot of this screen and moves with it. */
		foot?: HTMLElement;
		/** A narrow screen's bands have their fields' drawings in them. */
		drawn?: boolean;
	};
	let { freeze = null, foot, drawn = true }: Props = $props();

	const n = FIELDS.length;

	let root = $state<HTMLElement>();
	let board = $state<HTMLElement>();
	const doorEls = $state<(HTMLElement | undefined)[]>([]);
	const filmEls = $state<(HTMLVideoElement | undefined)[]>([]);

	/** The script is running: the films are in the page. */
	let alive = $state(false);
	let pinned = $state(false);
	let wide = $state(false);
	let calm = $state(false);

	$effect(() => {
		const asks = [matchMedia(PINNED), matchMedia(WIDE), matchMedia(CALM)];
		const read = () => {
			pinned = asks[0].matches;
			wide = asks[1].matches;
			calm = asks[2].matches;
		};
		read();
		alive = true;
		for (const ask of asks) ask.addEventListener('change', read);
		return () => {
			for (const ask of asks) ask.removeEventListener('change', read);
		};
	});

	/**
	 * The pinned stage. The strips wake when the sheet's lower edge is within 0.8 of a screen of
	 * the foot of the screen, and sleep when it is further.
	 */
	function fixed(runners: Runner[], held: number | null, end: HTMLElement, screen: HTMLElement, base: HTMLElement | undefined) {
		let near = false,
			raf = 0,
			last = 0,
			count = 0,
			/** How far the screen has been set down, and the edge it was last cut to. */
			climbed = 0,
			cut = NaN;
		// Every strip's drawing is renewed each frame until that makes frames come late; then each
		// in turn, every second or third frame. Late is measured against `quiet`, the pace kept while
		// the sheet still covers the strips and nothing is drawn, and thirty frames a second is never
		// late: a browser may hold a page to that by itself while several films are on the screen.
		let every = 1,
			quiet = 0;
		const pace = { frames: 0, late: 0, easy: 0, need: 4 };

		// Where the screen and its foot lie on the screen before they are moved.
		let own = 0,
			ownBase = 0;
		const place = () => {
			own = screen.getBoundingClientRect().top - climbed;
			ownBase = base ? base.getBoundingClientRect().top - climbed : 0;
		};
		/**
		 * The screen is set `climb` lower than where it will stand, and shows only below `edge`, the
		 * sheet's lower edge: it is never seen above the sheet, however short a sheet there is.
		 */
		const move = (climb: number, edge: number) => {
			if (climb === climbed && edge === cut) return;
			cut = edge;
			if (climb !== climbed) {
				climbed = climb;
				const to = `translate3d(0, ${climb.toFixed(2)}px, 0)`;
				screen.style.transform = to;
				if (base) base.style.transform = to;
			}
			screen.style.clipPath = `inset(${Math.max(0, edge - own - climb).toFixed(2)}px 0 0 0)`;
			if (base) base.style.clipPath = `inset(${Math.max(0, edge - ownBase - climb).toFixed(2)}px 0 0 0)`;
		};
		const frame = (now: number) => {
			raf = near ? requestAnimationFrame(frame) : 0;
			const gap = now - last;
			last = now;
			const dt = Math.min(0.1, Math.max(0, gap / 1000));
			const tall = end.offsetHeight || innerHeight;
			const edge = end.getBoundingClientRect().top;
			// How much of this screen the sheet has let go of.
			const r = (innerHeight - edge) / tall;
			// It climbs the last tenth of a screen as the sheet lifts.
			move((1 - smooth(0, 1, r)) * 0.1 * tall, edge);
			count++;
			runners.forEach((runner, k) => {
				if (held === null) {
					if (!motion.paused) runner.clock += dt;
					runner.play(!motion.paused);
				}
				if (r > 0 && (count + k) % every === 0) runner.paint();
			});
			if (r <= 0) {
				if (gap < 250) quiet = quiet ? quiet + 0.08 * (gap - quiet) : gap;
				return;
			}
			pace.frames++;
			if (gap > Math.max(40, 1.4 * (quiet || 16.7))) pace.late++;
			if (pace.frames < 20) return;
			if (pace.late >= 10) {
				if (every < 3) every++;
				pace.easy = 0;
				pace.need = Math.min(32, 2 * pace.need);
			} else if (pace.late <= 1) {
				if (every > 1 && ++pace.easy >= pace.need) {
					every--;
					pace.easy = 0;
				}
			} else pace.easy = 0;
			pace.frames = pace.late = 0;
		};
		const show = (on: boolean) => {
			screen.style.visibility = on ? 'visible' : '';
			if (base) base.style.visibility = on ? 'visible' : '';
		};
		const watch = new IntersectionObserver(
			([entry]) => {
				near = entry.isIntersecting;
				if (near) {
					// Out of sight until the first frame has cut it to the sheet's edge.
					place();
					move(0.1 * (end.offsetHeight || innerHeight), innerHeight);
				}
				show(near);
				for (const runner of runners) {
					if (!near) {
						runner.sleep();
						continue;
					}
					runner.wake();
					if (held === null) runner.play(!motion.paused);
					else {
						runner.clock = held;
						runner.hold(held);
					}
					runner.paint();
				}
				if (near && !raf) {
					last = performance.now();
					raf = requestAnimationFrame(frame);
				}
			},
			{ rootMargin: '0px 0px 80% 0px' }
		);
		watch.observe(end);

		// A link on this screen that takes the keyboard while the sheet still covers it: the page
		// goes to its end, where the screen is whole.
		const reveal = (event: FocusEvent) => {
			if (!(event.target instanceof Element) || !event.target.matches(':focus-visible')) return;
			const max = document.documentElement.scrollHeight - innerHeight;
			if (scrollY < max - 1) scrollTo({ top: max, behavior: 'instant' });
		};
		screen.addEventListener('focusin', reveal);
		base?.addEventListener('focusin', reveal);

		const fit = () => {
			place();
			cut = NaN;
			for (const runner of runners) if (runner.fit()) runner.paint();
		};
		addEventListener('resize', fit);
		return () => {
			cancelAnimationFrame(raf);
			watch.disconnect();
			removeEventListener('resize', fit);
			screen.removeEventListener('focusin', reveal);
			base?.removeEventListener('focusin', reveal);
			show(false);
			screen.style.transform = screen.style.clipPath = '';
			if (base) base.style.transform = base.style.clipPath = '';
		};
	}

	/** The document, on a wide screen. The strips run while they are on screen, or stand at `held`. */
	function standing(runners: Runner[], held: number | null, strips: HTMLElement) {
		let seen = false,
			raf = 0,
			last = 0;
		const frame = (now: number) => {
			raf = seen ? requestAnimationFrame(frame) : 0;
			const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
			last = now;
			for (const runner of runners) {
				if (!motion.paused) runner.clock += dt;
				runner.play(!motion.paused);
				runner.paint();
			}
		};
		const watch = new IntersectionObserver(
			([entry]) => {
				seen = entry.isIntersecting;
				for (const runner of runners) {
					if (!seen) {
						runner.sleep();
						continue;
					}
					runner.wake();
					if (held === null) runner.play(!motion.paused);
					else runner.clock = held;
					runner.paint();
				}
				if (seen && held === null && !raf) {
					last = performance.now();
					raf = requestAnimationFrame(frame);
				}
			},
			{ rootMargin: '25% 0px' }
		);
		watch.observe(strips);
		const fit = () => {
			for (const runner of runners) if (runner.fit()) runner.paint();
		};
		const sizes = new ResizeObserver(fit);
		sizes.observe(strips);
		return () => {
			cancelAnimationFrame(raf);
			watch.disconnect();
			sizes.disconnect();
		};
	}

	$effect(() => {
		const end = root;
		const screen = board;
		// A narrow screen's bands: the drawings stand in them at one moment, and no film runs.
		const bands = !wide && drawn;
		if (!alive || !(wide || bands) || !end || !screen) return;
		const held = freeze ?? (calm || bands ? STILL : null);
		const runners: Runner[] = [];
		for (let k = 0; k < n; k++) {
			const el = doorEls[k];
			const film = el?.querySelector<HTMLElement>('.film');
			const draw = el?.querySelector<HTMLCanvasElement>('canvas.draw');
			if (!el || !film || !draw) return;
			const under = el.querySelector<HTMLCanvasElement>('canvas.under');
			// A strip shows the stage at about half size: its canvases need no more than it shows. A
			// band shows it smaller still, too small for the words in the picture: they are left out.
			// A band shows a part of the stage: what its edge would cut through is left out of the drawing.
			const port = bands ? el.querySelector<HTMLElement>('.view') : null;
			const runner = new Runner(FIELDS[k].id, { film, video: filmEls[k] ?? null, draw, under, port }, bands ? QUIET : WHOLE, held !== null, false, 0.75);
			// Each drawing is met well under way, at the moment it stands at where nothing moves.
			runner.clock = held ?? STILL;
			// A band's name is set over the lower left of its picture.
			if (bands) runner.hush(1);
			runners.push(runner);
		}
		const strips = screen.querySelector<HTMLElement>('.doors');
		if (!strips) return;
		const stop = wide && pinned ? fixed(runners, held, end, screen, foot) : standing(runners, held, strips);
		// The drawings that take a while to get going do it between frames, before they are asked for.
		let at = 0,
			idle = 0;
		const warm = () => {
			while (at < n && runners[at].warm(5)) at++;
			idle = at < n ? window.setTimeout(warm, 40) : 0;
		};
		idle = window.setTimeout(warm, 600);
		return () => {
			clearTimeout(idle);
			stop();
			for (const runner of runners) runner.sleep();
		};
	});
</script>

<section class="end" class:drawn id="contact" bind:this={root}>
	<div class="last" bind:this={board}>
		<div class="top">
			<h2 class="say" data-fade="document">{CONTACT.lead}<br />{CONTACT.rest}</h2>
			<div class="side">
				<p class="mail" data-fade="document"><a href="mailto:{EMAIL}">{EMAIL}</a></p>
				<p class="note" data-fade="document">{CONTACT.note}</p>
			</div>
		</div>
		<ul class="doors">
			{#each FIELDS as field, k (field.id)}
				<li>
					<a
						class="door"
						href="#field-{field.id}"
						bind:this={doorEls[k]}
						style:--lx={LOOK[field.id].x}
						style:--ly={LOOK[field.id].y}
						style:--zoom={LOOK[field.id].zoom}
						style:--keep={KEEP[field.id]}
						style:--bx={BAND[field.id].x}
						style:--by={BAND[field.id].y}
						style:--bw={BAND[field.id].w}
						style:--bh={BAND[field.id].h}
					>
						<span class="view" aria-hidden="true">
							<span class="film">
								<img class="bg" src="{MEDIA}/{FOOTAGE[field.id]}.jpg" alt="" width="1920" height="1080" loading="lazy" decoding="async" />
								<!-- Only with the script, and only where the strips run. -->
								{#if alive && wide && !calm}
									<video
										class="bg"
										bind:this={filmEls[k]}
										src="{MEDIA}/{FOOTAGE[field.id]}.mp4"
										muted
										loop
										playsinline
										preload="none"
										tabindex="-1"
										disablepictureinpicture
									></video>
								{/if}
								<span class="grade"></span>
								{#if UNDER[field.id]}
									<canvas class="under {UNDER[field.id]}"></canvas>
								{/if}
								<canvas class="draw"></canvas>
							</span>
						</span>
						<span class="name">{field.name}</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	h2,
	p,
	ul {
		margin: 0;
	}
	ul {
		padding: 0;
		list-style: none;
	}

	/* The document, narrow: the lines, then each field as a band across the page. */
	.end {
		position: relative;
		padding: clamp(88px, 16vh, 148px) var(--pad) clamp(44px, 8vh, 80px);
	}
	.say {
		max-width: 22em;
		font-size: clamp(1.9rem, 4.1vw, 3.75rem);
		line-height: 1.05;
		letter-spacing: -0.026em;
		font-weight: 600;
		text-wrap: balance;
	}
	.mail {
		margin-top: 32px;
		font-size: clamp(1.35rem, 2.3vw, 2.125rem);
		line-height: 1.2;
		letter-spacing: -0.018em;
		font-weight: 550;
	}
	.mail a {
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: var(--line-2);
		text-decoration-thickness: 1px;
		text-underline-offset: 8px;
		transition: text-decoration-color 0.18s ease;
	}
	.mail a:hover {
		text-decoration-color: var(--warm);
	}
	.note {
		margin-top: 14px;
		font-size: 0.9375rem;
		color: var(--text-3);
	}
	.doors {
		margin-top: clamp(44px, 9vh, 84px);
		display: grid;
		gap: 8px;
	}
	.door {
		position: relative;
		display: block;
		height: clamp(108px, 31vw, 176px);
		overflow: hidden;
		background: #0a0d12;
		color: var(--text);
		text-decoration: none;
	}
	.view,
	.film {
		position: absolute;
		inset: 0;
		display: block;
	}
	.bg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		object-fit: cover;
		object-position: var(--keep);
	}
	video,
	canvas {
		display: none;
	}
	/* The name stands at the left of the band: the picture is held back there, and less across. */
	.grade {
		position: absolute;
		inset: 0;
		background:
			linear-gradient(90deg, rgb(6 9 14 / 0.62) 0%, rgb(6 9 14 / 0.3) 40%, rgb(6 9 14 / 0) 78%),
			linear-gradient(0deg, rgb(6 9 14 / 0.56) 0%, rgb(6 9 14 / 0) 62%);
	}
	.name {
		position: absolute;
		left: 14px;
		right: 14px;
		bottom: 12px;
		font-size: 0.9375rem;
		line-height: 1.28;
		font-weight: 600;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 4px;
		transition: text-decoration-color 0.18s ease;
	}
	.door:hover .name,
	.door:focus-visible .name {
		text-decoration-color: currentColor;
	}
	a:focus-visible {
		outline: 2px solid var(--warm);
		outline-offset: 4px;
		border-radius: 4px;
	}
	.door:focus-visible {
		outline-offset: 2px;
		border-radius: 0;
	}

	/* A band with its drawing: a window on the field's scene. The stage is laid out whole behind
	   it, as large as shows the band's stretch of it (`BAND`) whole, and never with an edge of the
	   stage inside the band. `--k` is one stage px. */
	@media (max-width: 1119.98px) {
		.drawn .door {
			container-type: size;
		}
		.drawn .view {
			overflow: hidden;
		}
		.drawn .film {
			--k: max(min(100cqw / var(--bw), 100cqh / var(--bh)), 100cqw / 1600, 100cqh / 900);
			inset: auto;
			left: clamp(100cqw - 1600 * var(--k), 50cqw - var(--bx) * var(--k), 0px);
			top: clamp(100cqh - 900 * var(--k), 50cqh - var(--by) * var(--k), 0px);
			width: calc(1600 * var(--k));
			height: calc(900 * var(--k));
		}
		.drawn .bg {
			object-position: 50% 50%;
		}
		/* The picture is held back evenly, and under the name a little more. */
		.drawn .grade {
			background: rgb(8 12 20 / 0.14);
		}
		.drawn .view::after {
			content: '';
			position: absolute;
			inset: 0;
			background: linear-gradient(0deg, rgb(6 9 14 / 0.7) 0%, rgb(6 9 14 / 0.26) 36%, rgb(6 9 14 / 0) 64%);
		}
		/* A band much wider than it is tall (the page is not a narrow upright one, Stage.svelte):
		   the stage's whole width, so that nothing in the drawing is cut through at the sides. */
		@media (min-width: 720px) {
			.drawn .film {
				--k: max(100cqw / 1600, 100cqh / 900);
			}
		}
		.drawn canvas {
			display: block;
			position: absolute;
			inset: 0;
			width: 100%;
			height: 100%;
		}
		.drawn .refl {
			filter: blur(calc(5 * var(--k)));
			opacity: 0.34;
			mix-blend-mode: screen;
			-webkit-mask-image: linear-gradient(0deg, #000 0%, rgb(0 0 0 / 0.5) 55%, transparent 100%);
			mask-image: linear-gradient(0deg, #000 0%, rgb(0 0 0 / 0.5) 55%, transparent 100%);
		}
		.drawn .glow {
			filter: blur(calc(1.6 * var(--k)));
			mix-blend-mode: overlay;
		}
	}

	/* A wide screen: the composition of the stage. `--u` is one stage px, as the page frames it. */
	@media (min-width: 1120px) {
		.end {
			padding-top: calc(var(--bar) + 44px);
		}
		.last {
			--u: min(var(--w) / 1600, 100vh / 900);
		}
		.top {
			display: flex;
			justify-content: space-between;
			align-items: flex-start;
		}
		.say {
			max-width: none;
			font-size: calc(44 * var(--u));
			line-height: 1.1;
			letter-spacing: -0.022em;
			white-space: nowrap;
			text-wrap: wrap;
		}
		.side {
			flex: none;
			width: calc(400 * var(--u));
			padding-top: calc(4 * var(--u));
		}
		.mail {
			margin-top: 0;
			font-size: calc(28 * var(--u));
			letter-spacing: -0.02em;
			font-weight: 500;
		}
		.note {
			margin-top: calc(12 * var(--u));
			font-size: max(0.75rem, calc(15 * var(--u)));
			line-height: 1.4;
			color: rgb(255 255 255 / 0.62);
		}
		.doors {
			margin-top: calc(79 * var(--u));
			display: flex;
			gap: calc(10 * var(--u));
		}
		/* A strip: a window on the field's scene, which is laid out whole behind it so that the
		   point the strip looks at is at its middle. `--k` is one stage px of that scene. */
		.door {
			--k: calc(var(--u) * 476 / 900 * var(--zoom));
			flex: none;
			width: calc(272 * var(--u));
			height: calc(476 * var(--u));
		}
		.view {
			overflow: hidden;
		}
		.film {
			inset: auto;
			left: calc(136 * var(--u) - var(--lx) * var(--k));
			top: calc(238 * var(--u) - var(--ly) * var(--k));
			width: calc(1600 * var(--k));
			height: calc(900 * var(--k));
		}
		.bg {
			object-position: 50% 50%;
		}
		video,
		canvas {
			display: block;
		}
		canvas {
			position: absolute;
			inset: 0;
			width: 100%;
			height: 100%;
		}
		.grade {
			background: linear-gradient(180deg, rgb(8 12 20 / 0.26) 0%, rgb(8 12 20 / 0.1) 46%, rgb(6 9 14 / 0.1) 70%, rgb(5 8 12 / 0.78) 100%);
		}
		/* The drawing, mirrored in the water. */
		.refl {
			filter: blur(calc(5 * var(--k)));
			opacity: 0.34;
			mix-blend-mode: screen;
			-webkit-mask-image: linear-gradient(0deg, #000 0%, rgb(0 0 0 / 0.5) 55%, transparent 100%);
			mask-image: linear-gradient(0deg, #000 0%, rgb(0 0 0 / 0.5) 55%, transparent 100%);
		}
		/* Heat, tinting the metal it is in. */
		.glow {
			filter: blur(calc(1.6 * var(--k)));
			mix-blend-mode: overlay;
		}
		.name {
			left: calc(14 * var(--u));
			right: auto;
			bottom: calc(14 * var(--u));
			width: calc(244 * var(--u));
			font-size: max(0.75rem, calc(15 * var(--u)));
		}
	}

	/* The pinned stage. The stage asks this same question, word for word (Stage.svelte). */
	@media (min-width: 1120px) and (min-height: 630px) and (min-aspect-ratio: 6/5) and (prefers-reduced-motion: no-preference) and (scripting: enabled) {
		/* The screen of scroll in which the sheet lifts away. A link to here lands at its end. */
		.end {
			height: 100vh;
			padding: 0;
		}
		/* Fixed under the sheet, and out of sight until the sheet's lower edge is near. */
		.last {
			position: fixed;
			z-index: 1;
			left: calc((var(--w) - 1600 * var(--u)) / 2);
			top: calc((100vh - 900 * var(--u)) / 2);
			width: calc(1600 * var(--u));
			height: calc(900 * var(--u));
			visibility: hidden;
			will-change: transform;
		}
		.top {
			position: absolute;
			left: calc(100 * var(--u));
			top: calc(116 * var(--u));
			width: calc(1400 * var(--u));
		}
		.doors {
			position: absolute;
			left: calc(100 * var(--u));
			top: calc(292 * var(--u));
			margin: 0;
		}
	}
</style>
