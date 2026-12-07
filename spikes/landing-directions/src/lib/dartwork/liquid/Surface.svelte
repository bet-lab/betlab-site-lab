<script lang="ts">
	// The surface behind the whole page, and the one loop that keeps page and surface together:
	// it reads the scroll, fades each scene's words, tells the surface which state it is in and
	// where words lie on it, and feeds pointer and scroll into the water.
	//
	// Scenes are the elements under `root` that carry `data-surface`. Inside each, `.copy` holds
	// the words, `[data-still]` marks what the surface should lie still under, and `canvas.plate`
	// takes a still of the scene when motion is reduced.
	import { untrack } from 'svelte';
	import type { SurfaceState } from './content.js';
	import { createEngine, type Calm, type Engine } from './engine.js';
	import { beat, type Mark } from './score.js';

	type Props = {
		root: HTMLElement | undefined;
		foot: HTMLElement | undefined;
		/** True while the scenes are pinned and driven by the scroll. */
		live?: boolean;
	};
	let { root, foot, live = $bindable(false) }: Props = $props();

	let canvas = $state<HTMLCanvasElement>();
	let awake = $state(false);
	let flat = $state(false);

	// How far along each state looks most like itself, for the stills.
	const STILL_RUN: Record<SurfaceState, number> = {
		open: 0.5,
		lattice: 0.8,
		cells: 0.85,
		settle: 0.5,
		valley: 0.86,
		steady: 0.72,
		align: 0.9,
		swell: 0.5,
		still: 0.5
	};
	const DRIFT = 1.6; // plane units per screen of scroll
	const SOFT = 190; // px over which the surface comes back to life around words

	type Scene = {
		el: HTMLElement;
		surface: SurfaceState;
		copy: HTMLElement | null;
		stills: HTMLElement[];
		plate: HTMLCanvasElement | null;
		steps: number;
		shown: number;
	};

	function start(el: HTMLCanvasElement, page: HTMLElement) {
		const scenes: Scene[] = [...page.querySelectorAll<HTMLElement>('[data-surface]')].map((s) => ({
			el: s,
			surface: s.dataset.surface as SurfaceState,
			copy: s.querySelector<HTMLElement>('.copy'),
			stills: [...s.querySelectorAll<HTMLElement>('[data-still]')],
			plate: s.querySelector<HTMLCanvasElement>('canvas.plate'),
			steps: Number(s.dataset.steps ?? 0),
			shown: -1
		}));
		if (!scenes.length) return;

		const small = window.matchMedia('(max-width: 859.98px), (pointer: coarse)').matches;
		const detail = small ? 0.5 : 1;

		let engine: Engine | null = null;
		try {
			engine = createEngine(el, detail);
		} catch {
			engine = null;
		}

		// The page follows the motion setting while it is open: the moving surface stops and the
		// stills take over as soon as reduced motion is asked for, and the other way round.
		const calmer = window.matchMedia('(prefers-reduced-motion: reduce)');
		let stop: (() => void) | undefined;
		const mode = () => {
			stop?.();
			stop = calmer.matches ? still(el, scenes, engine) : play(page, scenes, engine, small);
		};
		calmer.addEventListener('change', mode);
		mode();

		return () => {
			calmer.removeEventListener('change', mode);
			stop?.();
			engine?.dispose();
		};
	}

	// Motion: the scenes are pinned and the scroll drives the surface.
	function play(page: HTMLElement, scenes: Scene[], engine: Engine | null, small: boolean) {
		live = true;

		let raf = 0;
		let last = 0;
		let time = 0;
		let pending = 0;
		let vh = window.innerHeight;
		let vw = window.innerWidth;
		let marks: Mark[] = [];
		let end = 0;
		let stale = true;
		let scale = 1;
		let slow = 0;
		let frames = 0;
		let scrollWas = window.scrollY;
		let dropAt = 0;
		let pointer: [number, number] | null = null;
		let pointerWas: [number, number] | null = null;

		const budget = small ? 1.0e6 : 2.3e6;
		const size = () => {
			vw = window.innerWidth;
			vh = window.innerHeight;
			const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(budget / (vw * vh)));
			engine?.resize(vw, vh, ratio * scale);
		};
		const measure = () => {
			size();
			const y = window.scrollY;
			marks = scenes.map((s) => {
				const r = s.el.getBoundingClientRect();
				return { top: r.top + y, height: r.height };
			});
			end = document.documentElement.scrollHeight - vh;
			stale = false;
			for (const s of scenes) s.shown = -1;
		};

		const tick = (now: number) => {
			raf = requestAnimationFrame(tick);
			const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
			last = now;
			time += dt;
			if (stale) measure();

			const scroll = window.scrollY;
			const bt = beat(scroll, vh, marks, end);
			const footTop = foot ? foot.getBoundingClientRect().top : vh;
			const lift = Math.max(0, vh - footTop);

			const calm: Calm[] = [];
			scenes.forEach((s, i) => {
				const show = bt.show[i];
				if (s.copy && (Math.abs(show - s.shown) > 0.0005 || i === scenes.length - 1)) {
					s.shown = show;
					const rise = i === scenes.length - 1 ? -lift : 0;
					s.copy.style.opacity = show.toFixed(3);
					s.copy.style.transform = `translate3d(0, ${((1 - show) * 14 + rise).toFixed(1)}px, 0)`;
					s.copy.classList.toggle('on', show > 0.6);
				}
				if (s.steps) {
					const step = String(Math.min(s.steps - 1, Math.floor(bt.run[i] * s.steps * 1.12)));
					if (s.el.dataset.step !== step) s.el.dataset.step = step;
				}
				if (show > 0.02) {
					for (const b of s.stills) {
						const r = b.getBoundingClientRect();
						calm.push({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, k: Math.min(1, show * 5), soft: SOFT });
					}
				}
			});
			calm.sort((p, q) => q.k - p.k);
			if (lift > 0) calm.unshift({ x0: 0, y0: footTop, x1: vw, y1: vh + 200, k: 1, soft: 70 });

			if (!engine) return;

			// Water: the pointer's path, the scroll, and a drop on the still surface.
			const a = scenes[bt.a].surface;
			const b = scenes[bt.b].surface;
			const here = bt.front > 0.7 ? b : a;
			let drop = 0;
			if (here === 'still' && time - dropAt > 3.6) {
				dropAt = time;
				drop = 1.15;
			}
			const moved = pointer && pointerWas ? Math.hypot(pointer[0] - pointerWas[0], pointer[1] - pointerWas[1]) : 0;
			pending += dt * 120;
			const count = Math.min(4, Math.floor(pending));
			pending -= count;
			if (count > 0) {
				engine.advance(count, {
					from: moved > 0 ? pointerWas : null,
					to: moved > 0 ? pointer : null,
					push: Math.min(0.42, moved * 0.014),
					wake: Math.min(0.1, (Math.abs(scroll - scrollWas) / vh) * 1.6),
					drop
				});
				pointerWas = pointer;
				scrollWas = scroll;
			}

			const closing = scenes[bt.b].surface === 'still' ? (bt.front > 0 ? bt.front : 1) : 0;
			engine.draw({
				time,
				a,
				b,
				ua: bt.run[bt.a],
				ub: bt.run[bt.b],
				front: bt.front,
				drift: (scroll / vh) * DRIFT,
				glow: 1 + 0.75 * closing,
				calm
			});
			if (!awake) awake = true;

			// A device that cannot keep up draws fewer pixels.
			frames++;
			if (frames > 40) {
				slow = dt > 0.0215 ? slow + 1 : Math.max(0, slow - 1);
				if (slow > 24 && scale > 0.5) {
					scale = Math.max(0.5, scale * 0.84);
					slow = 0;
					frames = 0;
					size();
				}
			}
		};

		const run = () => {
			cancelAnimationFrame(raf);
			if (document.hidden) return;
			last = 0;
			raf = requestAnimationFrame(tick);
		};
		const onResize = () => (stale = true);
		const onPointer = (e: PointerEvent) => (pointer = [e.clientX, e.clientY]);
		const onLeave = () => (pointer = pointerWas = null);
		// Words that take the keyboard focus while they are faded out are scrolled to.
		const onFocus = (e: FocusEvent) => {
			const i = scenes.findIndex((s) => s.el.contains(e.target as Node));
			if (i >= 0 && scenes[i].shown < 0.6 && marks[i]) window.scrollTo(0, marks[i].top);
		};
		const watch = new ResizeObserver(onResize);
		watch.observe(page);
		window.addEventListener('resize', onResize);
		window.addEventListener('pointermove', onPointer, { passive: true });
		document.documentElement.addEventListener('pointerleave', onLeave);
		document.addEventListener('visibilitychange', run);
		page.addEventListener('focusin', onFocus);
		run();

		return () => {
			cancelAnimationFrame(raf);
			watch.disconnect();
			window.removeEventListener('resize', onResize);
			window.removeEventListener('pointermove', onPointer);
			document.documentElement.removeEventListener('pointerleave', onLeave);
			document.removeEventListener('visibilitychange', run);
			page.removeEventListener('focusin', onFocus);
			// Hand the words back to the stylesheet.
			for (const s of scenes) {
				s.shown = -1;
				delete s.el.dataset.step;
				if (!s.copy) continue;
				s.copy.style.opacity = '';
				s.copy.style.transform = '';
				s.copy.classList.remove('on');
			}
			live = false;
		};
	}

	// Reduced motion: nothing is pinned and nothing moves. Each scene gets one still of its state.
	function still(el: HTMLCanvasElement, scenes: Scene[], engine: Engine | null) {
		flat = true;
		if (!engine) return () => (flat = false);
		let timer = 0;
		// Set when the stills are left, so nothing that was still waiting (a timer, the fonts)
		// draws over the moving surface afterwards.
		let over = false;
		const paint = () => {
			if (over) return;
			scenes.forEach((s, i) => {
				if (!s.plate) return;
				const w = s.el.clientWidth;
				const h = s.el.clientHeight;
				if (w < 2 || h < 2) return;
				engine.resize(w, h, Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1.5e6 / (w * h))));
				const box = s.el.getBoundingClientRect();
				const calm = s.stills.map((b) => {
					const r = b.getBoundingClientRect();
					return { x0: r.left - box.left, y0: r.top - box.top, x1: r.right - box.left, y1: r.bottom - box.top, k: 1, soft: SOFT };
				});
				const run = STILL_RUN[s.surface];
				engine.draw({
					time: 7.3,
					a: s.surface,
					b: s.surface,
					ua: run,
					ub: run,
					front: 0,
					drift: i * DRIFT,
					glow: s.surface === 'still' ? 1.75 : 1,
					calm
				});
				s.plate.width = el.width;
				s.plate.height = el.height;
				s.plate.getContext('2d')?.drawImage(el, 0, 0);
			});
		};
		const later = () => {
			clearTimeout(timer);
			if (over) return;
			timer = window.setTimeout(paint, 120);
		};
		paint();
		// Once more when the layout has settled (fonts, or the scenes coming out of their pins).
		later();
		document.fonts?.ready.then(later);
		window.addEventListener('resize', later);
		return () => {
			over = true;
			clearTimeout(timer);
			window.removeEventListener('resize', later);
			flat = false;
		};
	}

	$effect(() => {
		if (!canvas || !root) return;
		const el = canvas;
		const page = root;
		return untrack(() => start(el, page));
	});
</script>

<div class="stage" class:flat aria-hidden="true">
	<canvas bind:this={canvas} class:awake></canvas>
</div>

<style>
	/* The colours of the surface at rest, so the page is never blank before the first frame. */
	.stage {
		position: fixed;
		inset: 0;
		z-index: 0;
		background: linear-gradient(
			to bottom,
			#0c0e10 0%,
			#14171a 7%,
			#3f3e3b 12.4%,
			#77736c 14.1%,
			#4f4d49 15.2%,
			#26282a 20%,
			#141719 31%,
			#0c0e10 52%,
			#0b0d0f 100%
		);
	}
	canvas {
		display: block;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 0.5s ease;
	}
	canvas.awake {
		opacity: 1;
	}
	.stage.flat canvas {
		visibility: hidden;
	}
	@media (prefers-reduced-motion: reduce) {
		canvas {
			transition: none;
		}
	}
</style>
