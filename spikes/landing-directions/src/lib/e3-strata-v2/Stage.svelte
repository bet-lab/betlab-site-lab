<script module lang="ts">
	/** Stages that stand still and are not the one looked at: drawn after it, one a frame. */
	const waiting: (() => void)[] = [];
	let going = 0;
	const next = () => {
		going = 0;
		waiting.shift()?.();
		if (waiting.length) going = requestAnimationFrame(next);
	};
	const inTurn = (draw: () => void) => {
		waiting.push(draw);
		going ||= requestAnimationFrame(next);
	};

	// A story that goes with the scroll (scenes.ts `tells`).
	/** it is this far behind the reader, s, so that a wheel's steps run into one another; and goes no faster than this, in
	 *  stories a second, where it has to catch up (its pictures came in late), and no slower than this at its end, so that it
	 *  stands still soon after the reader does */
	const [BEHIND, FASTEST, SLOWEST] = [0.13, 1.6, 0.08];
	/** where nothing is scrolled (the head of an area's own page) it goes on by itself, once, to its end: s to a window height
	 *  of it. It starts where the landing left it, no longer than so many s ago */
	const [PACE, SINCE] = [2.8, 5];
	const left = new Map<string, { told: number; when: number }>();
</script>

<script lang="ts">
	// One scene, layered: the sky at the back, the scene's motion drawn over the sky (behind the
	// buildings), the buildings and the ground, and what is drawn on the buildings in front. The
	// sky can be moved apart from the rest (depth on scroll); the drawings move with the buildings
	// so that they stay on them. The motion runs only while the stage is on screen.
	import type { Attachment } from 'svelte/attachments';
	import { painters } from './physics/index.js';
	import { rest } from './physics/sight.js';
	import { FRAMES, fit, focus, keep, media, ownMedia, tells, trialPhoto, viewOf, type FrameId, type Layer, type Painter, type Pt, type SceneId, type Trial } from './scenes.js';
	import { getSite } from './context.js';

	let {
		id,
		label,
		live = true,
		eager = false,
		sizes = '100vw',
		drift = 0,
		lift = 0,
		vt,
		at,
		layer = 'field',
		trial = '',
		tell,
		class: cls = ''
	}: {
		id: SceneId;
		/** what the scene shows, for readers who cannot see it */
		label?: string;
		/** the motion may run (a stage hidden behind another passes false) */
		live?: boolean;
		/** the stage is on the first screen */
		eager?: boolean;
		sizes?: string;
		/** px the sky moves apart from the buildings */
		drift?: number;
		/** px the buildings (and their drawings) move */
		lift?: number;
		/** a name for view transitions between pages */
		vt?: string;
		/** where to keep the wide photograph in a frame wider than the scene's own (object-position) */
		at?: Pt;
		/** how the computed layer is drawn (scenes.ts) */
		layer?: Layer;
		/** a trial version of the computed layer (scenes.ts `Trial`) */
		trial?: Trial;
		/** how far the reader's scroll has come through its story, 0–1 (scenes.ts `tells`) */
		tell?: number;
		class?: string;
	} = $props();

	const site = getSite();

	let back: HTMLCanvasElement | undefined = $state();
	let front: HTMLCanvasElement | undefined = $state();
	/** the photograph in its tall frame, shown where the box wants it (the style below decides) */
	let upright: HTMLImageElement | undefined = $state();

	/** the photograph a trial version brings (scenes.ts `trialPhoto`), with its focus and band; without one the stage
	 *  shows the scene's (scenes.ts `media`: the one chosen for it, or the original's) */
	const own = $derived(trial ? trialPhoto[id]?.[trial] : undefined);
	const pic = (rest: string) => (own ? ownMedia(`${own.stem}-${rest}`) : media(id, rest));
	const L = $derived({
		sky: `${pic('sky-1200.webp')} 1200w, ${pic('sky-2336.webp')} 2336w`,
		fg: `${pic('fg-1200.webp')} 1200w, ${pic('fg-2336.webp')} 2336w`
	});
	/** the box's size, for the focus that keeps a computed layer's band in view (scenes.ts `keep`) */
	let box = $state({ w: 0, h: 0 });
	const band = $derived(layer === 'line' ? undefined : (own?.keep ?? keep[id]));
	/** the sky moves no further than it reaches past the stage (.sky below) */
	const slide = $derived(box.h ? Math.min(drift, box.h * 0.09) : drift);
	/** the buildings going up carry their drawing's words along, but never past the frame's edge */
	let room = $state(Infinity);
	const up = $derived(Math.max(lift, -room));
	/** and they are drawn that much larger from their top, so their foot stays at the stage's */
	const rise = $derived(up ? `translate3d(0, ${up}px, 0) scale(${1 + (box.h ? Math.abs(up) / box.h : 0)})` : undefined);
	const fL = $derived(fit(box.w, box.h, 'L', own?.focus?.L ?? at ?? focus[id].L, band?.L));
	const fV = $derived(fit(box.w, box.h, 'V', (own?.focus ?? focus[id]).V, band?.V));

	const run: Attachment<HTMLElement> = (node) => {
		if (!back || !front || !upright) return;
		const bc = back;
		const fc = front;
		const v = upright;
		const bctx = bc.getContext('2d');
		const fctx = fc.getContext('2d');
		if (!bctx || !fctx) return;
		const calm = matchMedia('(prefers-reduced-motion: reduce)');
		const air = id === 'open' || id === 'env';
		let painter: Painter | undefined;
		let made: FrameId | undefined;
		// the language the painter writes its words in (the names and figures at its things)
		let madeIn: string | undefined;
		let madeAs: string | undefined;
		// set when the stage is taken down: an observer's entry queued before that must not start it again
		let gone = false;
		let visible = false;
		let raf = 0;
		let last = 0;
		let W = 0;
		let H = 0;
		/** how far its story is told, where it goes with the scroll */
		let told: number | undefined;

		// whole px, never less than the stage: on a box of 390 × 491.48 the canvases would end a row of the screen's
		// px above the photograph's foot
		const whole = (x: number) => Math.max(1, Math.ceil(x - 0.01));

		const size = () => {
			// as it is laid out, whatever a transform further up makes of it on the screen
			const s = getComputedStyle(node);
			W = whole(parseFloat(s.width) || 0);
			H = whole(parseFloat(s.height) || 0);
			if (box.w !== W || box.h !== H) box = { w: W, h: H };
			const d = devicePixelRatio || 1;
			// (the default wind is drawn softly; a trial version draws its own as sharp as the rest)
			const bd = Math.min(d, air && !trial ? 1.25 : 2);
			const fd = Math.min(d, 2);
			bc.width = Math.round(W * bd);
			bc.height = Math.round(H * bd);
			fc.width = Math.round(W * fd);
			fc.height = Math.round(H * fd);
			bctx.setTransform(bd, 0, 0, bd, 0, 0);
			fctx.setTransform(fd, 0, 0, fd, 0, 0);
			return { bd, fd };
		};

		const make = () => {
			const dpr = size();
			const frame: FrameId = getComputedStyle(v).display === 'none' ? 'L' : 'V';
			const as = `${layer}${trial}`;
			// in the other language a painter that can say its words in it goes on as it is
			if (painter?.speak && made === frame && madeAs === as && madeIn !== site.lang) {
				painter.speak(site.lang);
				madeIn = site.lang;
			}
			if (!painter || made !== frame || madeIn !== site.lang || madeAs !== as) {
				painter?.dispose?.();
				// (another version's story is another: it does not go on from where this one was)
				if (madeAs !== as) told = undefined;
				painter = painters[id]({ back: bctx, front: fctx, frame, lang: site.lang, layer, trial, dpr: { back: dpr.bd, front: dpr.fd } });
				made = frame;
				madeIn = site.lang;
				madeAs = as;
			}
			painter.resize(viewOf(W, H, frame, frame === 'L' ? fL : fV));
			if (calm.matches) {
				painter.still();
				room = painter.room ?? Infinity;
			} else if (told !== undefined) painter.frame(performance.now() / 1000, 0, told);
		};

		/** how far the story is told now */
		const follow = (dt: number, fresh: boolean) => {
			const long = site.by && tells[id]?.[trial];
			if (!long) return (told = undefined);
			const name = `${id}${trial}`;
			const held = painter?.waits;
			if (tell === undefined) {
				const it = left.get(name);
				if (told === undefined) told = it && performance.now() - it.when < SINCE * 1000 ? it.told : 0;
				else if (!held && !painter?.stays) told = Math.min(1, told + dt / ((painter?.pace ?? PACE) * long));
			} else if (told === undefined || fresh) {
				// (out of sight it may have lost what it is drawn with: what was drawn last still stands, and it goes on from there)
				told = held ? (told ?? 0) : tell;
			} else if (!held) {
				const off = Math.abs(tell - told);
				const way = Math.min(FASTEST * dt, Math.max(SLOWEST * dt, off * (1 - Math.exp(-dt / BEHIND))));
				told = off <= way ? tell : told + Math.sign(tell - told) * way;
			}
			left.set(name, { told, when: performance.now() });
			return told;
		};

		const tick = (t: number) => {
			raf = 0;
			if (gone || !painter) return;
			// reduced motion turned on between frames: the still, here as well as on the media query's change
			// event (which can come late, or not at all under emulation), so that the motion never stops on
			// an in-between frame
			if (calm.matches) {
				painter.still();
				loop();
				return;
			}
			const dt = Math.min(0.05, last ? (t - last) / 1000 : 1 / 60);
			const now = follow(dt, !last);
			last = t;
			painter.frame(t / 1000, dt, now);
			room = painter.room ?? Infinity;
			loop();
		};
		const loop = () => {
			const inSight = visible && live && !document.hidden;
			const go = !gone && inSight && !calm.matches;
			if (go && !raf) raf = requestAnimationFrame(tick);
			if (!go && raf) {
				cancelAnimationFrame(raf);
				raf = 0;
				last = 0;
			}
			// (a picture that stands still because less motion is asked for has not gone out of sight)
			if (!inSight) rest(fc);
		};

		// a scene is set up when it is first needed: on screen and allowed to move (or still). The landing's lie on one
		// another, so all of them are on screen at once: standing still, the one the reader is at (it has the name the
		// pages cross by) is drawn first. In one go, they kept a reader who came back to the page before the bare
		// photograph for half a second, most of it for the wind of the scene after.
		let queued = false;
		const ready = () => {
			if (gone || painter || !visible) return;
			if (vt || (live && !calm.matches)) make();
			else if (calm.matches && !queued) {
				queued = true;
				inTurn(() => {
					queued = false;
					if (!gone && !painter && visible && (live || calm.matches)) make();
				});
			}
		};
		const seen = new IntersectionObserver(
			(all) => {
				// the last is how it is now (a busy page is told of several at once)
				visible = all[all.length - 1].isIntersecting;
				ready();
				loop();
			},
			{ rootMargin: '120px 0px' }
		);
		seen.observe(node);
		let pending = 0;
		const resized = new ResizeObserver(([e]) => {
			// taken out of the page for a while (display: none): the canvases keep what they show
			if (gone || !e.contentRect.width || !e.contentRect.height) return;
			const w = whole(e.contentRect.width);
			const h = whole(e.contentRect.height);
			if (box.w !== w || box.h !== h) box = { w, h };
			if (!painter) return;
			cancelAnimationFrame(pending);
			pending = requestAnimationFrame(() => {
				if (gone) return;
				make();
				pending = 0;
			});
		});
		resized.observe(node);
		const onShow = () => loop();
		const onCalm = () => {
			ready();
			if (painter && calm.matches) painter.still();
			loop();
		};
		document.addEventListener('visibilitychange', onShow);
		calm.addEventListener('change', onCalm);
		// `live` changes come through the effect below
		poke = () => {
			// a page in the other language reuses the stage: the painter goes on in it, or is made again
			if (painter && (madeIn !== site.lang || madeAs !== `${layer}${trial}`)) make();
			ready();
			loop();
		};
		return () => {
			gone = true;
			painter?.dispose?.();
			seen.disconnect();
			resized.disconnect();
			cancelAnimationFrame(pending);
			if (raf) cancelAnimationFrame(raf);
			document.removeEventListener('visibilitychange', onShow);
			calm.removeEventListener('change', onCalm);
			poke = undefined;
		};
	};
	let poke: (() => void) | undefined;
	$effect(() => {
		void live;
		void vt;
		void site.lang;
		void layer;
		void trial;
		poke?.();
	});
</script>

<div
	class="stage {cls}"
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
	style:view-transition-name={vt}
	style:--fl="{fL[0] * 100}% {fL[1] * 100}%"
	style:--fv="{fV[0] * 100}% {fV[1] * 100}%"
	{@attach run}
>
	<div class="sky" style:transform="translate3d(0, {slide}px, 0)">
		<img class="L" srcset={L.sky} {sizes} src={pic('sky-1200.webp')} alt="" width={FRAMES.L.w} height={FRAMES.L.h} loading={eager ? 'eager' : 'lazy'} decoding="async" />
		<img class="V" src={pic('v-sky-1080.webp')} alt="" width={FRAMES.V.w} height={FRAMES.V.h} loading="lazy" decoding="async" />
	</div>
	<!-- the photograph and the canvases share the painter's box (whole px), so that a drawing stays on what it is drawn on -->
	<div class="ground" style:width={box.w ? `${box.w}px` : undefined} style:height={box.h ? `${box.h}px` : undefined} style:transform={rise}>
		<canvas bind:this={back} class="back"></canvas>
		<img
			class="L"
			srcset={L.fg}
			{sizes}
			src={pic('fg-1200.webp')}
			alt=""
			width={FRAMES.L.w}
			height={FRAMES.L.h}
			loading={eager ? 'eager' : 'lazy'}
			fetchpriority={eager ? 'high' : undefined}
			decoding="async"
		/>
		<img bind:this={upright} class="V" src={pic('v-fg-1080.webp')} alt="" width={FRAMES.V.w} height={FRAMES.V.h} loading="lazy" decoding="async" />
		<canvas bind:this={front} class="front"></canvas>
	</div>
</div>

<style>
	.stage {
		position: relative;
		overflow: hidden;
		background: var(--sky, #cdd8e3);
		contain: paint;
		container-type: size;
	}
	.sky,
	.ground {
		position: absolute;
		inset: 0;
		will-change: transform;
	}
	.ground {
		transform-origin: 50% 0;
	}
	/* the sky reaches past the stage so that moving it never shows an edge */
	.sky {
		inset: -9% 0;
	}
	img,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	img {
		object-fit: cover;
		object-position: var(--fl);
		user-select: none;
		-webkit-user-drag: none;
	}
	.sky img {
		object-position: 50% 50%;
	}
	.V {
		display: none;
	}
	canvas {
		pointer-events: none;
	}
	/* the tall photograph where the window is taller than wide, and the box is no wider than about its own height (scenes.ts
	   `FrameId`): the picture above the words of a tablet held upright is a wide one, and the wide photograph fits it better */
	@media (max-aspect-ratio: 1/1) {
		@container (max-aspect-ratio: 21/20) {
			.L {
				display: none;
			}
			.V {
				display: block;
			}
			.ground img {
				object-position: var(--fv);
			}
		}
	}
</style>
