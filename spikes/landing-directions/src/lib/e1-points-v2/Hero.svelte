<script lang="ts">
	// The head of a research area's page: that area's place, its dots at work on their own clock,
	// with the area's name and opening paragraph beside them. The still of the place stands until
	// the dots are ready, and stays where they cannot be drawn or motion is not wanted.
	import type { Attachment } from 'svelte/attachments';
	import type { Topic } from '#lib/site/topics.js';
	import { getSite, media, still, stillRight } from './context.js';
	import { sceneOf } from './copy.js';
	import { Points, watchRatio } from './engine/engine.js';
	import { GRAIN } from './engine/grain.js';
	import { placeOf, type Pose } from './engine/places.js';

	let { topic }: { topic: Topic } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const scene: Attachment<HTMLElement> = (hero) => {
		const less = matchMedia('(prefers-reduced-motion: reduce)');
		let stop: (() => void) | undefined;
		const begin = () => {
			stop?.();
			stop = undefined;
			hero.classList.remove('live');
			if (less.matches) return;
			// An engine that has gone leaves its canvas with a context that stays lost, so each start
			// draws on a new one.
			const old = hero.querySelector('canvas')!;
			const canvas = old.cloneNode() as HTMLCanvasElement;
			old.replaceWith(canvas);
			const words = hero.querySelector<HTMLElement>('.words')!;
			const small = matchMedia('(max-width: 700px)').matches;
			const kind = small ? 'phone' : 'wide';
			const def = placeOf(topic.id);
			let eng: Points;
			try {
				eng = new Points(canvas, media, small, GRAIN);
			} catch {
				return;
			}
			const ctl = new AbortController();
			let ready = false, since = 0;
			eng.load(topic.id, ctl.signal).then(
				() => (ready = true),
				() => {
					// the place's media could not be had: the still stays, and this run lets go of its
					// loop and its drawing surface (a run that has been stopped already is left alone)
					if (!ctl.signal.aborted) stop?.();
				}
			);
			let text = { x: 0, y: 0, w: 0, h: 0 }, headH = 64;
			const size = () => {
				const w = hero.clientWidth, h = hero.clientHeight;
				if (!w || !h) return;
				eng.resize(w, h);
				const o = hero.getBoundingClientRect(), r = words.getBoundingClientRect();
				text = { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
				headH = parseFloat(getComputedStyle(hero).getPropertyValue('--head')) || 64;
			};
			const ro = new ResizeObserver(size);
			ro.observe(hero);
			size();
			const unwatch = watchRatio(size);
			void document.fonts?.ready.then(() => {
				if (!ctl.signal.aborted) size();
			});
			let seen = true;
			const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
			io.observe(hero);
			// the pointer moves the camera a little
			let mx = 0, my = 0, cx = 0, cy = 0;
			const onMove = (e: PointerEvent) => {
				if (e.pointerType !== 'mouse') return;
				const r = hero.getBoundingClientRect();
				mx = (e.clientX - r.left) / r.width - 0.5;
				my = (e.clientY - r.top) / r.height - 0.5;
			};
			hero.addEventListener('pointermove', onMove);
			// where the browser takes the drawing surface away, the still stands again, until the
			// browser gives it back and the picture starts over
			let raf = 0, last = performance.now(), lost = false;
			const onLost = (e: Event) => {
				e.preventDefault();
				lost = true;
				cancelAnimationFrame(raf);
				eng.hold();
				hero.classList.remove('live');
			};
			canvas.addEventListener('webglcontextlost', onLost);
			canvas.addEventListener('webglcontextrestored', begin);
			const frame = (now: number) => {
				if (lost) return;
				raf = requestAnimationFrame(frame);
				const dt = Math.min(0.1, (now - last) / 1000);
				last = now;
				if (!seen || !ready) {
					eng.hold();
					return;
				}
				since += dt;
				cx += (mx - cx) * (1 - Math.exp(-dt * 3));
				cy += (my - cy) * (1 - Math.exp(-dt * 3));
				const w = def.head?.[kind] ?? def.work[kind];
				// the head line stays at the top of the window while the picture leaves under it: the dots
				// dim where the line is now
				const gone = Math.max(0, -hero.getBoundingClientRect().top);
				const pose: Pose = { ...w, cam: [w.cam[0] + cx * 0.05, w.cam[1] - cy * 0.012, w.cam[2]] };
				eng.render(
					[
						{
							id: topic.id,
							rect: { x: 0, y: 0, w: eng.w, h: eng.h },
							kind,
							pose,
							morph: 1,
							alpha: 1,
							work: 1,
							// the picture opens at the moment its still shows, and runs on from there
							floor: since < 0.3 ? def.moment : 0,
							text,
							textA: 1,
							nav: headH + gone
						}
					],
					dt
				);
				if (since > 0.05) hero.classList.add('live');
			};
			raf = requestAnimationFrame(frame);
			stop = () => {
				stop = undefined;
				cancelAnimationFrame(raf);
				io.disconnect();
				ro.disconnect();
				unwatch();
				ctl.abort();
				hero.removeEventListener('pointermove', onMove);
				canvas.removeEventListener('webglcontextlost', onLost);
				canvas.removeEventListener('webglcontextrestored', begin);
				eng.dispose();
			};
		};
		begin();
		less.addEventListener('change', begin);
		// a window that crosses from wide to phone needs the other plate
		const small = matchMedia('(max-width: 700px)');
		small.addEventListener('change', begin);
		return () => {
			less.removeEventListener('change', begin);
			small.removeEventListener('change', begin);
			stop?.();
		};
	};
</script>

<section class="hero" data-e1v2-under data-e1v2-hero {@attach scene}>
	<picture class="poster">
		<source media="(max-width: 700px)" srcset={still(topic.id, 'tall', true)} />
		<img src={still(topic.id, 'wide', true)} alt={sceneOf(topic.id, lang)} class:right={stillRight(topic.id)} fetchpriority="high" decoding="async" />
	</picture>
	<canvas aria-hidden="true"></canvas>
	<div class="words {topic.id}">
		<h1 class="h-page" lang="en">{topic.name}</h1>
		<p class="lead">{topic.lead[lang]}</p>
	</div>
</section>

<style>
	.hero {
		position: relative;
		height: 88vh;
		height: 88svh;
		min-height: 560px;
		overflow: hidden;
		background: var(--bg);
		view-transition-name: e1v2-scene;
	}
	.poster,
	.poster img,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.poster {
		container-type: size;
	}
	.poster img {
		object-fit: cover;
	}
	/* a wide still whose far end must stay (readings.svelte.ts `right`), in a landscape box: the left goes first.
	   The width test is the exact opposite of the <picture> source's, so only the wide still moves (a phone has
	   its tall still), and the box's own shape decides, as the landing's stand does — a portrait box keeps the middle */
	@media not all and (max-width: 700px) {
		@container (min-aspect-ratio: 1/1) {
			.poster img.right {
				object-position: 100% 50%;
			}
		}
	}
	canvas {
		display: block;
		opacity: 0;
		transition: opacity 0.7s;
		pointer-events: none;
	}
	:global(.hero.live) canvas {
		opacity: 1;
	}
	.words {
		position: absolute;
		z-index: 1;
		left: var(--pad);
		bottom: clamp(36px, 8vh, 80px);
		width: min(640px, calc(100% - 2 * var(--pad)));
	}
	/* the ground the words stand on where the picture is a still */
	.words::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -64px -96px -64px calc(-1 * var(--pad));
		background: radial-gradient(ellipse closest-side, rgb(6 13 22 / 0.86) 0%, rgb(6 13 22 / 0.7) 58%, rgb(6 13 22 / 0) 100%);
		pointer-events: none;
	}
	/* each place keeps its words clear of where its dots work */
	.words.probabilistic {
		bottom: auto;
		top: 30%;
		width: min(520px, calc(100% - 2 * var(--pad)));
	}
	.words.exergy,
	.words.renewable,
	.words.environment {
		bottom: auto;
		top: calc(var(--head) + 6vh);
		width: min(520px, calc(100% - 2 * var(--pad)));
	}
	.words h1 {
		font-size: clamp(38px, 4.6vw, 68px);
	}
	.words .lead {
		margin-top: 18px;
		max-width: 42ch;
		color: var(--ink);
	}
	@media (max-width: 700px) {
		.hero {
			min-height: 620px;
		}
		.words,
		.words.exergy,
		.words.renewable,
		.words.probabilistic {
			top: 65%;
			bottom: auto;
			width: calc(100% - 2 * var(--pad));
		}
		.words.probabilistic,
		.words.renewable {
			top: calc(var(--head) + 3.5vh);
		}
		.words h1 {
			font-size: clamp(30px, 8.6vw, 38px);
		}
		.words .lead {
			margin-top: 12px;
			font-size: 16.5px;
		}
	}
</style>
