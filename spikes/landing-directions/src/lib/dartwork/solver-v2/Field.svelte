<script lang="ts">
	// The field: a fixed, full-screen canvas behind the page. It owns the solver, the drawing, the
	// pointer and the clock; the page tells it where in the scroll the visitor is.
	import { Engine, type Kind } from './engine.js';
	import { Renderer, type Shot } from './render.js';
	import { LOOKS, regionFor, stageFor } from './scenes.js';
	import { layoutFor, STACKED, type Layout, type Probe } from './types.js';

	export type Track = {
		/** Scene on stage and how far the next has come in (0–1). */
		a: number;
		w: number;
		/** Scroll progress within each of the two. */
		pa: number;
		pb: number;
		/** Height kept clear under the header, CSS px. */
		head: number;
		/** Height of the footer showing at the bottom of the screen, CSS px. */
		foot: number;
		/** Where the closing words end on the screen right now, CSS px. */
		under: number;
	};

	let {
		kinds,
		track,
		clear,
		fixed,
		onfail,
		onlive
	}: {
		kinds: Kind[];
		track: (portrait: boolean) => Track;
		/** Where a field's name and line end on the screen, CSS px: the picture starts under them. */
		clear: () => number;
		/** Hold one scene still (used to make the stills). */
		fixed?: { scene: number; p: number; frames: number };
		onfail: () => void;
		onlive: () => void;
	} = $props();

	let canvas = $state<HTMLCanvasElement>();
	let marks = $state<HTMLCanvasElement>();

	$effect(() => {
		if (!canvas || !marks) return;
		let renderer: Renderer;
		try {
			renderer = new Renderer(canvas, marks);
		} catch (error) {
			if (import.meta.env.DEV) console.error(String(error));
			onfail();
			return;
		}
		let engine: Engine;
		const stacked = matchMedia(STACKED);
		let L = layoutFor(innerWidth, innerHeight, stacked.matches, clear());
		const build = () => {
			L = layoutFor(innerWidth, innerHeight, stacked.matches, clear());
			const phone = L.portrait && Math.min(innerWidth, innerHeight) < 600;
			renderer.resize(L, Math.min(devicePixelRatio || 1, phone ? 2 : 1.75));
			engine = new Engine(L, kinds);
			if (fixed) for (let i = 0; i < fixed.frames; i++) engine.frame(fixed.scene, 0, fixed.p, 0, aim(i / 60, 0, fixed.scene), i / 60);
		};

		// The pointer in page px; `until` is when it stops counting as present.
		const pointer = { x: 0, y: 0, until: 0 };
		const probe: Probe = { x: 0, y: 0, on: true };
		const aim = (t: number, now: number, scene: number) => {
			if (!fixed && now < pointer.until) {
				probe.x = pointer.x / L.h;
				probe.y = pointer.y / L.h;
			} else {
				// Nobody pointing: a stand-in keeps the field moving. It opens with one quick pass
				// across the field, then settles into a slow round.
				const region = regionFor(kinds[Math.max(0, Math.min(kinds.length - 1, scene))], L);
				const rx = Math.min(region.R * 1.25, 0.5 * (region.x1 - region.x0) * 0.86);
				const ry = Math.min(region.R * 1.25, 0.5 * (region.y1 - region.y0) * 0.8);
				const lead = Math.max(0, 1 - t / 2.4);
				const angle = 0.23 * t + 0.4 + 3.2 * (1 - lead * lead);
				probe.x = region.cx + rx * (0.1 + 0.72 * Math.cos(angle));
				probe.y = region.cy + ry * 0.66 * Math.sin(1.27 * angle + 0.2);
			}
			return probe;
		};
		const onMove = (event: PointerEvent) => {
			pointer.x = event.clientX;
			pointer.y = event.clientY;
			pointer.until = performance.now() + (event.pointerType === 'mouse' ? 30000 : 2600);
		};
		const onDown = (event: PointerEvent) => {
			onMove(event);
			if ((event.target as Element | null)?.closest?.('a, button')) return;
			const where = track(L.portrait);
			engine.tap(where.a, where.w, event.clientX / L.h, event.clientY / L.h);
		};
		const onLeave = () => (pointer.until = 0);

		let raf = 0;
		let clock = 0;
		let before = 0;
		let debt = 0;
		let first = true;
		let cost = 0;
		let resting = -1;
		let rested = 0;
		const frame = (now: number) => {
			raf = requestAnimationFrame(frame);
			const dt = before ? Math.min(100, now - before) : 16.7;
			before = now;
			const where: Track = fixed
				? { a: fixed.scene, w: 0, pa: fixed.p, pb: 0, head: 0, foot: 0, under: 0 }
				: track(L.portrait);
			if (!fixed) {
				debt += dt;
				let steps = 0;
				const t0 = performance.now();
				while (debt >= 16.6 && steps < 2) {
					debt -= 16.67;
					clock += 1 / 60;
					aim(clock, now, where.w > 0.5 ? where.a + 1 : where.a);
					engine.frame(where.a, where.w, where.pa, where.pb, probe, clock, where.head, where.foot);
					steps++;
				}
				if (debt > 50) debt = 0;
				if (steps) cost += (performance.now() - t0 - cost) * 0.05;
				// While the visitor rests on a scene, the next one is built behind it.
				if (where.a === resting && where.w === 0) {
					if (++rested === 40) engine.prepare(where.a + 1);
				} else {
					resting = where.a;
					rested = 0;
				}
			}
			const last = kinds.length - 1;
			const a = Math.max(0, Math.min(last, where.a));
			const b = Math.min(last, a + 1);
			const stages: Shot['stages'] = [stageFor(kinds[a], L), stageFor(kinds[b], L)];
			// On a tall screen the closing words sit above the field: it starts under them, wherever
			// they are on their way up.
			if (L.portrait) {
				for (const [k, stage] of [[a, stages[0]], [b, stages[1]]] as const) {
					if (k !== last) continue;
					const from = Math.max(stage.t0, where.under + 4);
					stage.t1 += from - stage.t0;
					stage.t0 = from;
				}
			}
			const shot: Shot = {
				time: fixed ? 2 : clock,
				stages,
				looks: [LOOKS[kinds[a]], LOOKS[kinds[b]]],
				front: engine.front(b),
				w: a === last ? 0 : where.w,
				foot: where.foot,
				head: where.head,
				pulse: engine.pulse
			};
			renderer.draw(engine.data, engine.glyphs, engine.glyphScene, shot);
			if (first) {
				first = false;
				onlive();
			}
			if (import.meta.env.DEV) (window as unknown as { __solver?: object }).__solver = { cost, L };
		};
		const run = () => {
			if (!raf && !document.hidden) {
				before = 0;
				raf = requestAnimationFrame(frame);
			}
		};
		const stop = () => {
			cancelAnimationFrame(raf);
			raf = 0;
		};
		const onVisible = () => (document.hidden ? stop() : run());
		let timer = 0;
		const onResize = () => {
			clearTimeout(timer);
			timer = window.setTimeout(() => {
				const next = layoutFor(innerWidth, innerHeight, stacked.matches, clear());
				if (next.nx !== L.nx || innerWidth !== L.W || Math.abs(innerHeight - L.H) > 120 || moved(next)) build();
			}, 160);
		};
		// The text above the picture changed height (a font arrived, the text was resized).
		const moved = (next: Layout) => next.portrait && Math.abs(next.top - L.top) > 6;
		const watch = window.setInterval(() => {
			if (!fixed && !document.hidden && moved(layoutFor(innerWidth, innerHeight, stacked.matches, clear()))) build();
		}, 900);

		build();
		run();
		window.addEventListener('pointermove', onMove, { passive: true });
		window.addEventListener('pointerdown', onDown, { passive: true });
		document.documentElement.addEventListener('pointerleave', onLeave);
		document.addEventListener('visibilitychange', onVisible);
		window.addEventListener('resize', onResize);
		return () => {
			stop();
			clearTimeout(timer);
			clearInterval(watch);
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerdown', onDown);
			document.documentElement.removeEventListener('pointerleave', onLeave);
			document.removeEventListener('visibilitychange', onVisible);
			window.removeEventListener('resize', onResize);
			renderer.dispose();
		};
	});
</script>

<div class="field" aria-hidden="true">
	<canvas bind:this={canvas}></canvas>
	<canvas bind:this={marks}></canvas>
</div>

<style>
	.field {
		position: fixed;
		inset: 0;
		z-index: 0;
		pointer-events: none;
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
</style>
