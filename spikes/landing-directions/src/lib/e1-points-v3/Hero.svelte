<script lang="ts">
	// The head of a research area's page: that area's place, its dots at work on their own clock,
	// with the area's name and opening paragraph beside them. The still of the place stands until
	// the dots are ready, and stays where they cannot be drawn or motion is not wanted. As the page
	// moves up, the words thin out before they reach the clear head line (`thin`).
	import type { Attachment } from 'svelte/attachments';
	import { pinned } from '#lib/people-kit/photos.js';
	import type { Topic } from '#lib/site/topics.js';
	import { getSite, media, PHONE, spanOf, still, WIDE } from './context.js';
	import { say } from './copy.js';
	import { clearing, CLEAR, linesOf, REACH } from './engine/clear.js';
	import { LENS_K } from './engine/cloud.js';
	import { frameOf, Points, watchRatio } from './engine/engine.js';
	import { GRAIN } from './engine/grain.js';
	import { placeOf, type Pose } from './engine/places.js';

	let { topic }: { topic: Topic } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	// where the wide still's chart lies, if it holds one: the CSS below crops it for the box's size
	const span = $derived(spanOf(topic.id, true));
	/** how far the pointer moves the camera (world units for each unit of its offset from the middle, -0.5…0.5):
	 *  sideways, and up or down */
	const MOVE = [0.05, 0.012] as const;

	const scene: Attachment<HTMLElement> = (hero) => {
		const less = matchMedia('(prefers-reduced-motion: reduce)');
		let stop: (() => void) | undefined;
		const poster = hero.querySelector<HTMLElement>('.poster img')!;
		/** the still where the dots' view puts the plate (`box`), or cropped by its CSS (none) */
		const place = (box?: { x: number; y: number; w: number; h: number }) => {
			poster.style.left = box ? `${box.x.toFixed(1)}px` : '';
			poster.style.top = box ? `${box.y.toFixed(1)}px` : '';
			poster.style.width = box ? `${box.w.toFixed(1)}px` : '';
			poster.style.height = box ? `${box.h.toFixed(1)}px` : '';
			// drawn whole, it is wider than the head and has the still's own shape
			poster.style.maxWidth = box ? 'none' : '';
			poster.style.objectPosition = box ? '50% 50%' : '';
		};
		const begin = () => {
			stop?.();
			stop = undefined;
			hero.classList.remove('live');
			place();
			if (less.matches) return;
			// An engine that has gone leaves its canvas with a context that stays lost, so each start
			// draws on a new one.
			const old = hero.querySelector('canvas')!;
			const canvas = old.cloneNode() as HTMLCanvasElement;
			old.replaceWith(canvas);
			const words = hero.querySelector<HTMLElement>('.words')!;
			const small = matchMedia(PHONE).matches;
			const kind = small ? 'phone' : 'wide';
			const def = placeOf(topic.id);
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
			eng.load(topic.id, ctl.signal).then(
				() => {
					ready = true;
					// the chart's depth is known now: how far the pointer may move it (below)
					size();
				},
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
			let text = { x: 0, y: 0, w: 0, h: 0 }, headH = 64;
			// a chart beside the words keeps clear of their lines and stays whole in the window (clear.ts) — the
			// still is cropped on its own (below), so the view moves as far as that needs either way
			let settled: Pick<Pose, 'back' | 'nudge' | 'drop'> = {};
			// the drawing surface has been taken away: the still stands alone, in its CSS crop, until it comes back
			// (and the run starts over)
			let bare = false;
			// how far the pointer may move the camera (as its offset from the middle, -0.5…0.5, below): left and right,
			// and up or down either way. The chart moves with it, and is held where its far end stays in the window
			// and the words stay clear of it
			let sway: [number, number, number] = [-0.5, 0.5, 0.5];
			const size = () => {
				const w = hero.clientWidth, h = hero.clientHeight;
				if (!w || !h) return;
				eng.resize(w, h);
				const o = hero.getBoundingClientRect(), r = words.getBoundingClientRect();
				text = { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
				headH = parseFloat(getComputedStyle(hero).getPropertyValue('--head')) || 64;
				const chart = def.clear?.head;
				sway = [-0.5, 0.5, 0.5];
				if (chart && kind === 'wide') {
					const plate = eng.plateOf(topic.id);
					const { photo, gap, back, nudge, drop, far } = clearing(def, plate, kind, { x: 0, y: 0, w, h }, at, chart, linesOf(words, o), headH, [Infinity, Infinity]);
					settled = { back, nudge, drop };
					// where the view draws back further (`far`), the still — the head's view in a frame of 1440 × 792,
					// as it was taken — is drawn whole where the dots put the plate once they are ready to come, so that
					// the two stay together as one gives way to the other (the head clips what falls outside). Until then,
					// and anywhere else, its CSS crop stands: it covers the head, which the plate it holds would not
					// where the dots draw back
					if (far && ready && !bare) {
						const q = photo({ ...at, ...settled }), c = frameOf(def, plate, kind, { x: 0, y: 0, w: 1440, h: 792 }, at).photo, k = q.w / c.w;
						place({ x: q.x - c.x * k, y: q.y - c.y * k, w: 1440 * k, h: 792 * k });
					} else place();
					// the camera moved by c (world units) moves a point z off it by f·c/z px (the dots' lens, f the
					// photograph's height ÷ LENS_K): the chart by kx px sideways and ky px up or down for each unit
					// of the pointer's offset
					const z = eng.depthOf(topic.id);
					if (z) {
						const pose = { ...at, ...settled }, q = photo(pose), px = q.h / LENS_K / (z - at.cam[2]);
						const kx = px * MOVE[0], ky = px * MOVE[1];
						// what the chart keeps from the words settled (24 px, or less if it had less) it keeps: up or
						// down as far as the band of each line, widened by that much, still leaves it (the gap only
						// shrinks as the band widens: the largest such move, found by halves)
						const want = Math.min(CLEAR[0], gap(pose));
						let v = ky * 0.5;
						if (!(gap(pose, 0, 0, v) >= want)) {
							let lo = 0;
							for (let i = 0; i < 12; i++) {
								const m = (lo + v) / 2;
								if (gap(pose, 0, 0, m) >= want) lo = m;
								else v = m;
							}
							v = lo;
						}
						// right (the pointer to the left) as far as the far end's dots stay inside the window (the dots
						// that run along the futures are about twice the past's, whose reach is REACH); left as far as
						// the words, with the chart up or down that much, still leave it the same, and the past's first
						// dot, where it is in the window, stays in (where it starts off the left edge already, a narrow
						// head's form, it is not held for that)
						const right = w - 2 * REACH - (q.x + (at.keep?.[1] ?? 1) * q.w);
						const start = q.x + (at.keep?.[0] ?? 0) * q.w;
						const left = Math.min(gap(pose, 0, 0, v) - want, start >= 0 ? start - 2 * REACH : Infinity);
						sway = [-Math.min(0.5, Math.max(0, right) / kx), Math.min(0.5, Math.max(0, left) / kx), Math.min(0.5, v / ky)];
					}
				}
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
			// (where the browser is busy its news come several at a time: the last of them is how it is now)
			const io = new IntersectionObserver((all) => (seen = all[all.length - 1].isIntersecting));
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
				bare = true;
				place();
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
				// the head line stays at the top of the window while the picture leaves under it: the dots
				// dim where the line is now
				const gone = Math.max(0, -hero.getBoundingClientRect().top);
				// the pointer's pull comes in (over 0.6 s) only once the dots have come over the still — the canvas
				// fades in over 0.7 s from when it is shown — so that the two stand together while one gives way to
				// the other
				const pull = shown < 0 ? 0 : Math.min(1, Math.max(0, (now - shown - 700) / 600));
				const sx = pull * Math.min(sway[1], Math.max(sway[0], cx)), sy = pull * Math.min(sway[2], Math.max(-sway[2], cy));
				const pose: Pose = { ...at, ...settled, cam: [at.cam[0] + sx * MOVE[0], at.cam[1] - sy * MOVE[1], at.cam[2]] };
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
				// with no run to measure the head again, the still keeps its CSS crop (it stands where the
				// place's media could not be had)
				place();
				document.fonts?.removeEventListener('loadingdone', size);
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
		const small = matchMedia(PHONE);
		small.addEventListener('change', begin);
		return () => {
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
<section class="hero" data-e1v3-under data-e1v3-hero data-sky="night" {@attach scene}>
	<picture class="poster">
		<source media={PHONE} srcset={still(topic.id, 'tall', true)} {@attach pinned} />
		<img src={still(topic.id, 'wide', true)} {@attach pinned} alt={say.scenes[topic.id][lang]} class:span={!!span} style:--from={span?.[0]} style:--to={span?.[1]} style:--wide={WIDE} fetchpriority="high" decoding="async" />
	</picture>
	<canvas aria-hidden="true"></canvas>
	<div class="words {topic.id}" {@attach thin}>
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
		view-transition-name: e1v3-scene;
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
	/* a wide still that holds a chart is cropped to keep it (context.ts `spanOf`; any other keeps its middle). The
	   test is the exact opposite of the <picture> source's (context.ts `PHONE`), so only the wide still moves (a phone
	   held upright has its tall still), and the box's own size decides, as on the landing's stand (context.ts
	   `stillCrop`, the same sums): the chart is kept whole where the box allows, else its far end, in a box of any
	   shape — the still drawn as cover draws it (as wide as the box, or as tall, whichever is more), moved from its
	   middle only as far as that needs. (Not either of the query's two parts: one inside the other.) */
	@media not all and (max-width: 559px) {
		@media not all and (max-width: 700px) and (orientation: portrait) {
			/* without container units (Safari before 16) the chart's far end is still kept: at that share the still's
			   point at the far end of the chart never passes the box's right edge */
			.poster img.span {
				object-position: calc(var(--to) * 100%) 50%;
			}
			@supports (width: 1cqw) {
				.poster img.span {
					--iw: max(100cqw, 100cqh * var(--wide));
					object-position: calc(-1 * max(var(--to) * var(--iw) - 100cqw, min((var(--iw) - 100cqw) / 2, var(--from) * var(--iw)))) 50%;
				}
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
		/* how far the ground reaches above and below the words */
		--ground: 64px;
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
		inset: calc(-1 * var(--ground)) -96px calc(-1 * var(--ground)) calc(-1 * var(--pad));
		background: radial-gradient(ellipse closest-side, rgb(var(--bg-rgb) / 0.86) 0%, rgb(var(--bg-rgb) / 0.7) 58%, rgb(var(--bg-rgb) / 0) 100%);
		pointer-events: none;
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
	/* the phone's head (context.ts `PHONE`) */
	@media (max-width: 559px), (max-width: 700px) and (orientation: portrait) {
		.hero {
			min-height: 620px;
		}
		.words,
		.words.exergy,
		.words.renewable,
		.words.environment,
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
