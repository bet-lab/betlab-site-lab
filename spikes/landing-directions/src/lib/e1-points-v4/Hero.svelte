<script lang="ts">
	// The head of a research area's page: that area's place, its dots at work on their own clock,
	// with the area's name and opening paragraph beside them. The still of the place stands until
	// the dots are ready, and stays where they cannot be drawn or motion is not wanted. As the page
	// moves up, the words thin out before they reach the clear head line (`thin`).
	import type { Attachment } from 'svelte/attachments';
	import { pinned } from '#lib/people-kit/photos.js';
	import type { Topic } from '#lib/site/topics.js';
	import { arrived, getSite, media, PHONE, SQUARE, still } from './context.js';
	import { sceneOf } from './results.js';
	import { Points } from './engine/engine.js';
	import type { Rect } from './engine/gl.js';
	import { GRAIN } from './engine/grain.js';
	import { around, linesOf } from './engine/lines.js';
	import { placeOf, type Pose } from './engine/places.js';
	import { watchRatio } from './engine/ratio.js';

	let { topic }: { topic: Topic } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	/** how far the pointer moves the camera (world units for each unit of its offset from the middle, -0.5…0.5):
	 *  sideways, and up or down */
	const MOVE = [0.05, 0.012] as const;

	const scene: Attachment<HTMLElement> = (hero) => {
		const less = matchMedia('(prefers-reduced-motion: reduce)');
		// (read here, so that another area's head starts anew)
		const { id } = topic;
		let stop: (() => void) | undefined, left = false;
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
			const small = matchMedia(PHONE).matches;
			const kind = small ? 'phone' : 'wide';
			const def = placeOf(id);
			let eng: Points;
			try {
				eng = new Points(canvas, media, small, GRAIN, true);
			} catch {
				return;
			}
			const ctl = new AbortController();
			// since: s the dots have been drawn; shown: when (the page's clock, ms) the canvas began to fade in over the
			// still — its CSS fade runs on that clock too
			let ready = false, since = 0, shown = -1;
			eng.load(id, ctl.signal).then(
				() => (ready = true),
				() => {
					// the place's media could not be had: the still stays, and this run lets go of its
					// loop and its drawing surface (a run that has been stopped already is left alone). A run whose
					// surface has been taken away lets go only of the media still coming, and waits for the surface
					// to come back: it starts over then
					if (ctl.signal.aborted) return;
					if (eng.lost) ctl.abort();
					else stop?.();
				}
			);
			const at = def.head?.[kind] ?? def.work[kind];
			let text: Rect = { x: 0, y: 0, w: 0, h: 0 }, headH = 64;
			const size = () => {
				const w = hero.clientWidth, h = hero.clientHeight;
				if (!w || !h) return;
				eng.resize(w, h);
				// the picture darkens under the lines themselves, not under all of the box they stand in
				text = around(linesOf(words, hero.getBoundingClientRect()));
				headH = parseFloat(getComputedStyle(hero).getPropertyValue('--head')) || 64;
			};
			// the words are measured again when they change (the other language) or are laid out anew (a font
			// that has come in), as well as when the head does
			const ro = new ResizeObserver(size);
			ro.observe(hero);
			ro.observe(words);
			const mo = new MutationObserver(size);
			mo.observe(words, { subtree: true, childList: true, characterData: true });
			size();
			const unwatch = watchRatio(size);
			void document.fonts?.ready.then(() => {
				if (!ctl.signal.aborted) size();
			});
			// a font that comes in later (the other language's, after a switch) may move the lines' ends without
			// changing the words' box
			document.fonts?.addEventListener('loadingdone', size);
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
				hero.classList.remove('live');
			};
			canvas.addEventListener('webglcontextlost', onLost);
			canvas.addEventListener('webglcontextrestored', begin);
			const frame = (now: number) => {
				if (lost) return;
				raf = requestAnimationFrame(frame);
				const dt = Math.min(0.1, (now - last) / 1000);
				last = now;
				if (!seen || !ready) return;
				since += dt;
				cx += (mx - cx) * (1 - Math.exp(-dt * 3));
				cy += (my - cy) * (1 - Math.exp(-dt * 3));
				// the head line stays at the top of the window while the picture leaves under it: the dots
				// dim where the line is now
				const gone = Math.max(0, -hero.getBoundingClientRect().top);
				// the pointer's pull comes in (over 0.6 s) only once the dots have come over the still — the canvas
				// fades in over 0.7 s from when it is shown — so that the two stand together while one gives way to
				// the other
				const pull = shown < 0 ? 0 : Math.min(1, Math.max(0, (now - shown - 700) / 600));
				const pose: Pose = { ...at, cam: [at.cam[0] + pull * cx * MOVE[0], at.cam[1] - pull * cy * MOVE[1], at.cam[2]] };
				eng.render(
					[
						{
							id,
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
				if (since > 0.05 && shown < 0) {
					shown = now;
					hero.classList.add('live');
				}
			};
			raf = requestAnimationFrame(frame);
			stop = () => {
				stop = undefined;
				cancelAnimationFrame(raf);
				io.disconnect();
				ro.disconnect();
				mo.disconnect();
				document.fonts?.removeEventListener('loadingdone', size);
				unwatch();
				ctl.abort();
				hero.removeEventListener('pointermove', onMove);
				canvas.removeEventListener('webglcontextlost', onLost);
				canvas.removeEventListener('webglcontextrestored', begin);
				eng.dispose();
			};
		};
		void arrived().then(() => {
			if (!left) begin();
		});
		less.addEventListener('change', begin);
		// a window that crosses from wide to phone needs the other plate
		const small = matchMedia(PHONE);
		small.addEventListener('change', begin);
		return () => {
			left = true;
			less.removeEventListener('change', begin);
			small.removeEventListener('change', begin);
			stop?.();
		};
	};

	/** where the words are gone: this far under the head line's foot (px) */
	const GAP = 6;
	/** the band above that over which they thin out, line by line (px) */
	const BAND = 44;
	/** how far the head moves up before the band is at full strength (px): the words at rest are drawn as they are,
	 *  however close under the line they stand */
	const RAMP = 24;
	// The line stays clear over the head, so the words would pass right under the wordmark and the menu as the page
	// moves up: they thin out over a band under the line, and are gone before they reach it. They go up with the
	// page; a line the band has not reached yet reads as it is.
	const thin: Attachment<HTMLElement> = (words) => {
		const hero = words.parentElement!;
		let raf = 0;
		const draw = () => {
			raf = 0;
			const o = hero.getBoundingClientRect();
			// where the band starts, in the words' own box
			const y0 = (parseFloat(getComputedStyle(hero).getPropertyValue('--head')) || 64) + GAP - (o.top + words.offsetTop);
			// the band is let go only once it is above their ground too, which reaches --ground above them
			const ground = parseFloat(getComputedStyle(words).getPropertyValue('--ground')) || 0;
			if (o.top >= 0 || y0 + BAND <= -ground) {
				words.removeAttribute('data-thin');
				return;
			}
			words.style.setProperty('--thin-y', `${y0.toFixed(1)}px`);
			words.style.setProperty('--thin-k', Math.min(1, -o.top / RAMP).toFixed(3));
			words.setAttribute('data-thin', '');
		};
		const ask = () => {
			if (!raf) raf = requestAnimationFrame(draw);
		};
		// the words' place in the head moves when they or the head are laid out anew (another width, a font, the
		// other language), and when the window only grows or shrinks in height: they stand a share of its height
		// down, and neither box need change size for that
		const ro = new ResizeObserver(ask);
		ro.observe(hero);
		ro.observe(words);
		addEventListener('scroll', ask, { passive: true });
		addEventListener('resize', ask);
		draw();
		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
			removeEventListener('scroll', ask);
			removeEventListener('resize', ask);
		};
	};
</script>

<!-- the place stays at night on either ground: the head stands on the night's -->
<section class="hero" data-e1v4-under data-e1v4-hero data-sky="night" {@attach scene}>
	<picture class="poster">
		<source media={PHONE} srcset={still(topic.id, 'tall', true)} {@attach pinned} />
		<source media={SQUARE} srcset={still(topic.id, 'square', true)} {@attach pinned} />
		<img src={still(topic.id, 'wide', true)} {@attach pinned} alt={sceneOf(topic.id, lang)} fetchpriority="high" decoding="async" />
	</picture>
	<canvas aria-hidden="true"></canvas>
	<!-- (where the sky is full of its layers the words stand on the water, as the others' do) -->
	<div class="words {placeOf(topic.id).layers ? 'low' : topic.id}" {@attach thin}>
		<div class="ink">
			<h1 class="h-page" lang="en">{topic.name}</h1>
			<p class="lead">{topic.lead[lang]}</p>
		</div>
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
		view-transition-name: e1v4-scene;
	}
	.poster,
	.poster img,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.poster img {
		object-fit: cover;
	}
	/* the still is dimmed under the head line as the dots are (engine/shaders.ts) */
	.poster::after {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: calc(var(--head) + 48px);
		background: linear-gradient(to bottom, rgb(var(--bg-rgb) / 0.8) var(--head), rgb(var(--bg-rgb) / 0));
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
	/* the picture has no lower edge: it goes out into the night it stands on */
	.hero::after {
		content: '';
		position: absolute;
		inset: auto 0 0;
		height: clamp(80px, 15vh, 150px);
		background: linear-gradient(to bottom, rgb(var(--bg-rgb) / 0) 0%, rgb(var(--bg-rgb) / 0.14) 26%, rgb(var(--bg-rgb) / 0.46) 52%, rgb(var(--bg-rgb) / 0.8) 77%, var(--bg) 100%);
		pointer-events: none;
	}
	.words {
		/* how far the ground reaches above and below the words */
		--ground: 64px;
		position: absolute;
		z-index: 1;
		left: var(--pad);
		bottom: clamp(28px, 5.2vh, 56px);
		/* (a name takes one line, low under the picture) */
		width: min(1180px, calc(100% - 2 * var(--pad)));
	}
	/* the ground the words stand on where the picture is a still (the dots go dim under them by themselves): deepest at
	   the lines' start */
	.words::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: calc(-1 * var(--ground)) -96px calc(-1 * var(--ground)) calc(-1 * var(--pad));
		background: radial-gradient(ellipse farthest-side at 0 56%, rgb(var(--bg-rgb) / 0.88) 0%, rgb(var(--bg-rgb) / 0.8) 62%, rgb(var(--bg-rgb) / 0) 100%);
		transition: opacity 0.7s;
		pointer-events: none;
	}
	:global(.hero.live) .words::before {
		opacity: 0;
	}
	/* the words thin out over a band under the clear head line (`thin` above): gone at --thin-y in their own box,
	   whole BAND px below it; --thin-k brings the band in as the head starts to move up. A mask cuts what it covers
	   at its element's box, so the words and their ground are masked each in their own box, the same band in both:
	   the words' box reaches --ink-out past them (a letter's overhang is not cut), the ground's starts --ground above */
	.ink {
		--ink-out: 32px;
		margin: calc(-1 * var(--ink-out));
		padding: var(--ink-out);
	}
	.words:global([data-thin]) .ink,
	.words:global([data-thin])::before {
		-webkit-mask-image: linear-gradient(
			180deg,
			rgb(0 0 0 / calc(1 - var(--thin-k))) var(--y),
			rgb(0 0 0 / calc(1 - var(--thin-k) * 0.62)) calc(var(--y) + 22px),
			#000 calc(var(--y) + 44px)
		);
		mask-image: linear-gradient(
			180deg,
			rgb(0 0 0 / calc(1 - var(--thin-k))) var(--y),
			rgb(0 0 0 / calc(1 - var(--thin-k) * 0.62)) calc(var(--y) + 22px),
			#000 calc(var(--y) + 44px)
		);
	}
	.words:global([data-thin]) .ink {
		--y: calc(var(--ink-out) + var(--thin-y));
	}
	.words:global([data-thin])::before {
		--y: calc(var(--ground) + var(--thin-y));
	}
	/* (the chimney stands in the middle and burns to the right: the words have the sky left of it) */
	.words.exergy {
		bottom: auto;
		top: calc(var(--head) + 6vh);
		width: min(520px, 45vw);
	}
	.words h1 {
		/* (a low window keeps more of its picture) */
		font-size: clamp(38px, min(4.6vw, 7.4vh), 68px);
	}
	.words .lead {
		margin-top: 16px;
		max-width: 62ch;
		color: var(--ink);
	}
	/* the phone's head (context.ts `PHONE`) */
	@media (max-width: 559px), (max-width: 700px) and (orientation: portrait) {
		.hero {
			min-height: 620px;
		}
		.words,
		.words.exergy {
			top: 65%;
			bottom: auto;
			width: calc(100% - 2 * var(--pad));
		}
		.words::before {
			inset-inline: calc(-1 * var(--pad));
			background: linear-gradient(to bottom, rgb(var(--bg-rgb) / 0), rgb(var(--bg-rgb) / 0.84) var(--ground), rgb(var(--bg-rgb) / 0.84) calc(100% - var(--ground)), rgb(var(--bg-rgb) / 0));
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
