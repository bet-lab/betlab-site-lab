<script lang="ts">
	// The surface behind the whole page, and the one loop that keeps page and surface together:
	// it reads the scroll, fades each scene's words, tells the surface which state it is in, how
	// it is looked at and where words lie on it, and feeds pointer and scroll into the water.
	//
	// Scenes are the elements under `root` that carry `data-surface`. Inside each, `.copy` holds
	// the words, `[data-still]` marks what the surface should lie still under, and `canvas.plate`
	// takes a still of the scene when motion is reduced.
	import { untrack } from 'svelte';
	import type { SurfaceState } from './content.js';
	import { createEngine, type Calm, type Engine } from './engine.js';
	import { RELIEF, blend, lookFor } from './looks.js';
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
	// What the layout in use does when a lost WebGL context has come back.
	let restored: (() => void) | undefined;

	// How far along each state looks most like itself, for the stills.
	const STILL_RUN: Record<SurfaceState, number> = {
		open: 0.5,
		lattice: 0.8,
		molten: 0.7,
		resolve: 0.62,
		practice: 0.86,
		steady: 0.6,
		align: 0.9,
		swell: 0.5,
		still: 0.5
	};
	const DRIFT = 1.6; // plane units per screen of scroll
	// px over which the surface comes back to life around words: less on a narrow screen, where
	// the words already take half of it
	const soft = (width: number) => (width < 700 ? 96 : 170);
	const BEAD = 0.15; // radius of the bead, in camera heights

	const smooth = (v: number) => {
		const t = Math.min(1, Math.max(0, v));
		return t * t * (3 - 2 * t);
	};
	/** The bead of the `steady` state: offset now, swing of its old track, radius, presence. */
	const bead = (run: number, time: number, presence: number): [number, number, number, number] => [
		0.5 * Math.exp(-5.2 * run) * Math.sin(time * 1.9),
		0.62 * (1 - smooth((run - 0.4) / 0.5)),
		BEAD,
		presence
	];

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
			// A context the browser takes away leaves the canvas empty: it is faded out to the
			// colours of the surface at rest until the context is back and drawn again.
			engine = createEngine(el, detail, (lost) => {
				if (lost) awake = false;
				else restored?.();
			});
		} catch {
			engine = null;
		}

		// Pinned, a scene has one screen for its words: the header above them, the footer under the
		// last. Measured from the words themselves, so it holds for any window, zoom or text size.
		const fits = () => {
			const room = window.innerHeight;
			const under = foot?.offsetHeight ?? 0;
			return scenes.every((s, i) => {
				if (!s.copy) return true;
				const pad = getComputedStyle(s.copy);
				const words = Math.max(0, ...s.stills.map((b) => b.offsetHeight));
				const last = i === scenes.length - 1 ? under : 0;
				return words + parseFloat(pad.paddingTop) + parseFloat(pad.paddingBottom) + last <= room;
			});
		};
		// The scene that is being read: the last one whose top has come into the upper part of the
		// window. Pinned, that is the scene whose words show; stacked, the one being scrolled through.
		const reading = () => {
			const line = window.innerHeight * 0.35;
			let at = 0;
			scenes.forEach((s, i) => {
				if (s.el.getBoundingClientRect().top <= line) at = i;
			});
			return at;
		};

		// The page follows the motion setting and the room it has while it is open. With reduced
		// motion, or when a screen cannot hold a scene's words, the scenes are stacked as a document
		// over stills; otherwise they are pinned and the scroll drives the surface.
		const calmer = window.matchMedia('(prefers-reduced-motion: reduce)');
		let stop: (() => void) | undefined;
		let pinned: boolean | null = null;
		let asked = 0;
		// The frames a change of layout is still waiting on, and whether the page has been left:
		// nothing here may scroll a page that came after this one.
		let returning = 0;
		let gone = false;
		// A window that changes size moves every scene, and the scroll with them, before anything
		// here hears of it. So where the reader is is kept while the page is read — on every scroll
		// and every move of the focus in the window as it was — and never asked for once the window
		// has changed: the scene being read and how far into it, and whether the link that holds
		// the keyboard focus could be seen.
		let room = [window.innerWidth, window.innerHeight];
		let read = 0;
		let below = 0; // px the top of that scene stood under the top of the window
		let past = 0; // or, once it had gone above it, the part of the scene gone by
		let shape = [0, 0]; // where that scene began in the page, and its height
		let held: HTMLElement | null = null;
		let seen = false;
		let settling = false;
		let looking = 0;
		const unchanged = () => window.innerWidth === room[0] && window.innerHeight === room[1];
		const kept = () => settling || pinned === null || !unchanged();
		const focusOf = () => {
			const a = document.activeElement;
			return a instanceof HTMLElement && a !== page && page.contains(a) ? a : null;
		};
		// On the screen, and not in words that are faded out.
		const visible = (a: HTMLElement) => {
			const r = a.getBoundingClientRect();
			if (!(r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth)) {
				return false;
			}
			let o = 1;
			for (let n: HTMLElement | null = a; n && n !== page; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity);
			return o >= 0.6;
		};
		const look = () => {
			if (kept()) return;
			held = focusOf();
			seen = !!held && visible(held);
		};
		const note = () => {
			if (kept()) return;
			read = reading();
			const r = scenes[read].el.getBoundingClientRect();
			below = Math.max(0, r.top);
			past = r.top < 0 ? Math.min(1, -r.top / Math.max(1, r.height)) : 0;
			shape = [r.top + window.scrollY, r.height];
			// Now, and once more after this frame has faded the pinned words for where the scroll is.
			look();
			cancelAnimationFrame(looking);
			looking = requestAnimationFrame(look);
		};
		// Puts the page back where the reader was. A focused link that could be seen stays the
		// focus and stays in view, and so does one the focus has moved to since. A focused link the
		// reader had scrolled away from decides nothing: the place being read does.
		const place = (changed: boolean) => {
			const now = focusOf();
			const lead = now && !(now === held && !seen) ? now : null;
			let to: number;
			if (changed) {
				// Another layout: the top of the scene, the one that holds that link before the one
				// that was read.
				const holding = lead ? scenes.findIndex((s) => s.el.contains(lead)) : -1;
				const at = scenes[holding >= 0 ? holding : read].el;
				if (!at.isConnected) return;
				to = at.getBoundingClientRect().top + window.scrollY;
			} else {
				// The same layout in another window: as far into the scene as before. Where the scene
				// has not moved (a phone's toolbar sliding away), the scroll is left alone.
				const r = scenes[read].el.getBoundingClientRect();
				const top = r.top + window.scrollY;
				if (Math.abs(top - shape[0]) <= 1 && Math.abs(r.height - shape[1]) <= 1) return;
				to = past > 0 ? top + past * r.height : top - Math.min(below, window.innerHeight * 0.35);
			}
			if (Math.abs(to - window.scrollY) > 1) window.scrollTo({ top: to, behavior: 'instant' });
			// Still out of view (a stacked scene taller than the window, or a link of the footer):
			// bring the link itself in. What is in the header stays with the window anyway.
			if (lead && document.activeElement === lead && !lead.closest('header')) {
				const r = lead.getBoundingClientRect();
				const under = parseFloat(getComputedStyle(page).getPropertyValue('--header')) || 0;
				if (r.top < under || r.bottom > window.innerHeight) {
					lead.scrollIntoView({ block: 'center', behavior: 'instant' });
				}
			}
		};
		const mode = () => {
			if (gone) return;
			const same = unchanged();
			note();
			room = [window.innerWidth, window.innerHeight];
			const want = !calmer.matches && fits();
			if (want === pinned) {
				if (!same && !settling) {
					place(false);
					note();
				}
				return;
			}
			const first = pinned === null;
			stop?.();
			pinned = want;
			stop = want ? play(page, scenes, engine, small) : still(el, scenes, engine);
			if (first) return;
			// Back to where the reader was, once the new layout is in place. Until then nothing
			// that is kept about the reader is touched.
			settling = true;
			cancelAnimationFrame(returning);
			returning = requestAnimationFrame(() => {
				returning = requestAnimationFrame(() => {
					if (gone) return;
					place(true);
					returning = requestAnimationFrame(() => {
						settling = false;
						note();
					});
				});
			});
		};
		const ask = () => {
			cancelAnimationFrame(asked);
			asked = requestAnimationFrame(mode);
		};
		const watch = new ResizeObserver(ask);
		watch.observe(page);
		calmer.addEventListener('change', mode);
		window.addEventListener('resize', ask);
		window.addEventListener('scroll', note, { passive: true });
		page.addEventListener('focusin', note);
		page.addEventListener('focusout', note);
		document.fonts?.ready.then(ask);
		mode();

		return () => {
			gone = true;
			cancelAnimationFrame(asked);
			cancelAnimationFrame(returning);
			cancelAnimationFrame(looking);
			watch.disconnect();
			calmer.removeEventListener('change', mode);
			window.removeEventListener('resize', ask);
			window.removeEventListener('scroll', note);
			page.removeEventListener('focusin', note);
			page.removeEventListener('focusout', note);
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
		let head = 0;
		let stale = true;
		let scale = 1;
		let slow = 0;
		let frames = 0;
		let scrollWas = window.scrollY;
		let dropAt = 0;
		let greeted = false;
		let tap: [number, number] | null = null;
		let pointer: [number, number] | null = null;
		let pointerWas: [number, number] | null = null;

		const budget = small ? 0.95e6 : 2.3e6;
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
			head = parseFloat(getComputedStyle(page).getPropertyValue('--header')) || 0;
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
						calm.push({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, k: Math.min(1, show * 5), soft: soft(vw) });
					}
				}
			});
			calm.sort((p, q) => q.k - p.k);
			if (lift > 0) calm.unshift({ x0: 0, y0: footTop, x1: vw, y1: vh + 200, k: 1, soft: 70 });

			if (!engine || engine.lost) return;

			// How the surface is looked at: the camera and the lights move with the front.
			const a = scenes[bt.a].surface;
			const b = scenes[bt.b].surface;
			const aspect = vw / vh;
			const turn = smooth(bt.front);
			const look = a === b ? lookFor(a, aspect) : blend(lookFor(a, aspect), lookFor(b, aspect), turn * turn * (3 - 2 * turn));
			engine.view(look);

			// Water: the pointer's path, a tap, the scroll, and a drop now and then.
			const here = bt.front > 0.7 ? b : a;
			let drop = 0;
			let where: [number, number] | null = null;
			if (tap) {
				drop = 1.1;
				where = tap;
				tap = null;
			} else if (!greeted && time > 0.3 && scroll < 4) {
				// The first drop: the surface answers before anyone has touched it.
				greeted = true;
				drop = 1.45;
				where = [look.at[0] * vw, (look.at[1] + (small ? -0.06 : 0.1)) * vh];
			} else if (here === 'still' && time - dropAt > 3.6) {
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
					wake: Math.min(0.05, (Math.abs(scroll - scrollWas) / vh) * 0.8),
					drop,
					dropAt: where
				});
				pointerWas = pointer;
				scrollWas = scroll;
			} else if (drop > 0 && where) {
				tap = where;
			}

			const settled = smooth((bt.front - 0.5) / 0.45);
			const presence = (a === 'steady' ? 1 - settled : 0) + (b === 'steady' ? settled : 0);
			const iSteady = scenes.findIndex((s) => s.surface === 'steady');
			engine.draw({
				time,
				a,
				b,
				ua: bt.run[bt.a],
				ub: bt.run[bt.b],
				front: bt.front,
				drift: (scroll / vh) * DRIFT,
				look,
				relief: Math.max(RELIEF[a], RELIEF[b]),
				bead: bead(iSteady >= 0 ? bt.run[iSteady] : 0, time, presence),
				calm,
				head
			});
			if (!awake) awake = true;

			// A device that cannot keep up draws fewer pixels.
			frames++;
			if (frames > 20) {
				// A frame twice as late counts four times: a very slow device is not left waiting.
				slow = dt > 0.043 ? slow + 4 : dt > 0.0215 ? slow + 1 : Math.max(0, slow - 1);
				if (slow > 24) {
					// First fewer pixels, then, at the floor, a lighter picture.
					if (scale > 0.5) {
						scale = Math.max(0.5, scale * 0.84);
						size();
					} else {
						engine.lighten();
					}
					slow = 0;
					frames = 0;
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
		const onDown = (e: PointerEvent) => {
			if (!(e.target as Element | null)?.closest('a, button')) tap = [e.clientX, e.clientY];
		};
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
		window.addEventListener('pointerdown', onDown, { passive: true });
		window.addEventListener('pointercancel', onLeave);
		document.documentElement.addEventListener('pointerleave', onLeave);
		document.addEventListener('visibilitychange', run);
		page.addEventListener('focusin', onFocus);
		// A context that comes back has still water and nothing drawn: measure and draw again.
		restored = () => {
			stale = true;
			pending = 0;
			pointerWas = null;
		};
		run();

		return () => {
			restored = undefined;
			cancelAnimationFrame(raf);
			watch.disconnect();
			window.removeEventListener('resize', onResize);
			window.removeEventListener('pointermove', onPointer);
			window.removeEventListener('pointerdown', onDown);
			window.removeEventListener('pointercancel', onLeave);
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

	// Reduced motion, or a screen too low for a scene: nothing is pinned and nothing moves. Each
	// scene gets one still of its state.
	function still(el: HTMLCanvasElement, scenes: Scene[], engine: Engine | null) {
		flat = true;
		if (!engine) return () => (flat = false);
		let timer = 0;
		// Set when the stills are left, so nothing that was still waiting (a timer, the fonts)
		// draws over the moving surface afterwards.
		let over = false;
		const paint = () => {
			// Without a context there is nothing to copy: the stills already taken stay.
			if (over || engine.lost) return;
			scenes.forEach((s, i) => {
				if (!s.plate) return;
				const w = s.el.clientWidth;
				const h = s.el.clientHeight;
				if (w < 2 || h < 2) return;
				engine.resize(w, h, Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1.5e6 / (w * h))));
				const box = s.el.getBoundingClientRect();
				const calm = s.stills.map((b) => {
					const r = b.getBoundingClientRect();
					return { x0: r.left - box.left, y0: r.top - box.top, x1: r.right - box.left, y1: r.bottom - box.top, k: 1, soft: soft(w) };
				});
				const run = STILL_RUN[s.surface];
				const look = lookFor(s.surface, w / h);
				engine.view(look);
				engine.draw({
					time: 7.3,
					a: s.surface,
					b: s.surface,
					ua: run,
					ub: run,
					front: 0,
					drift: i * DRIFT,
					look,
					relief: RELIEF[s.surface],
					bead: bead(run, 7.3, s.surface === 'steady' ? 1 : 0),
					calm,
					head: 0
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
		restored = paint;
		return () => {
			restored = undefined;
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
		transition: opacity 0.3s ease;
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
