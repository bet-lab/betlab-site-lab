<script lang="ts">
	// The field: a fixed, full-screen canvas behind the page. It owns the solver, the drawing, the
	// pointer and the clock; the page tells it where in the story the visitor is.
	import { Engine, type Kind } from './engine.js';
	import { Renderer, type Look } from './render.js';
	import { layoutFor, type Probe } from './types.js';

	export type Track = {
		/** Scene on stage and how far the next has come in (0–1). */
		a: number;
		w: number;
		/** Scroll progress within each of the two. */
		pa: number;
		pb: number;
		gain: number;
		open: [number, number];
		head: number;
			/** Height of the footer showing at the bottom of the screen, CSS px. */
		foot: number;
	};

	let {
		kinds,
		track,
		fixed,
		onfail,
		onlive
	}: {
		kinds: Kind[];
		track: (portrait: boolean) => Track;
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
		let L = layoutFor(innerWidth, innerHeight);
		const build = () => {
			L = layoutFor(innerWidth, innerHeight);
			const phone = L.portrait && Math.min(innerWidth, innerHeight) < 600;
			renderer.resize(L, Math.min(devicePixelRatio || 1, phone ? 2 : 1.75));
			engine = new Engine(L, kinds);
			if (fixed) preset();
		};

		// The pointer in page px; `until` is when it stops counting as present.
		const pointer = { x: 0, y: 0, until: 0 };
		const probe: Probe = { x: 0, y: 0, on: true };
		const aim = (t: number, now: number) => {
			if (!fixed && now < pointer.until) {
				probe.x = pointer.x / L.h;
				probe.y = pointer.y / L.h;
			} else {
				// Nobody pointing: a slow stand-in keeps the field moving.
				probe.x = L.cx + L.R * (0.12 + 0.6 * Math.cos(0.21 * t + 0.4));
				probe.y = L.cy + L.R * 0.56 * Math.sin(0.29 * t + 0.2);
			}
		};
		const onMove = (event: PointerEvent) => {
			pointer.x = event.clientX;
			pointer.y = event.clientY;
			pointer.until = performance.now() + (event.pointerType === 'mouse' ? 30000 : 3500);
		};
		const onDown = (event: PointerEvent) => {
			onMove(event);
			if ((event.target as Element | null)?.closest?.('a, button')) return;
			engine.tap(event.clientX / L.h, event.clientY / L.h);
		};
		const onLeave = () => (pointer.until = 0);

		// Walk the story up to a scene and hold it there.
		function preset() {
			if (!fixed) return;
			aim(0, 0);
			for (let s = 0; s < fixed.scene; s++) {
				for (let i = 0; i < 170; i++) engine.frame(s, 0, 1, 0, probe, i / 60);
				for (let i = 1; i <= 20; i++) engine.frame(s, i / 20, 1, 0, probe, (170 + i) / 60);
			}
			for (let i = 0; i < fixed.frames; i++) engine.frame(fixed.scene, 0, fixed.p, 0, probe, i / 60);
		}

		let raf = 0;
		let clock = 0;
		let before = 0;
		let debt = 0;
		let first = true;
		let cost = 0;
		const frame = (now: number) => {
			raf = requestAnimationFrame(frame);
			const dt = before ? Math.min(100, now - before) : 16.7;
			before = now;
			const where = track(L.portrait);
			if (!fixed) {
				debt += dt;
				let steps = 0;
				const t0 = performance.now();
				while (debt >= 16.6 && steps < 2) {
					debt -= 16.67;
					clock += 1 / 60;
					aim(clock, now);
					engine.frame(where.a, where.w, where.pa, where.pb, probe, clock);
					steps++;
				}
				if (debt > 50) debt = 0;
				if (steps) cost += (performance.now() - t0 - cost) * 0.05;
			} else if (first) {
				engine.frame(fixed.scene, 0, fixed.p, 0, probe, fixed.frames / 60);
			}
			const look: Look = {
				time: fixed ? 2 : clock,
				gain: where.gain,
				haze: engine.haze,
				open: where.open,
				foot: where.foot,
				head: where.head
			};
			renderer.draw(engine.data, engine.glyphs, look);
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
				if (layoutFor(innerWidth, innerHeight).nx !== L.nx || innerWidth !== L.W || Math.abs(innerHeight - L.H) > 120) {
					build();
				}
			}, 160);
		};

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
