<script lang="ts">
	// The stage behind the page: one fixed canvas. It reads where the page is from the sections
	// marked `data-scene` and lets the score decide what the light does there.
	const dev = import.meta.env.DEV;
	import { MEDIA, PHOTOS } from './media.js';
	import { createEngine, type Engine, type Pointer } from './engine.js';
	import { ramp } from './score.js';

	let {
		onstill,
		onlit
	}: {
		// Called when the page has to stand without motion (reduced motion, or no WebGL2).
		onstill: () => void;
		// Called when the room turns from dark to light and back.
		onlit: (lit: boolean) => void;
	} = $props();

	let canvas = $state<HTMLCanvasElement>();
	let ready = $state(false);

	const load = (file: string) =>
		new Promise<HTMLImageElement>((resolve, reject) => {
			const img = new Image();
			img.decoding = 'async';
			img.onload = () => resolve(img);
			img.onerror = () => reject(new Error(`could not load ${file}`));
			img.src = `${MEDIA}/${file}`;
		});

	$effect(() => {
		const el = canvas;
		if (!el) return;
		const query = new URLSearchParams(dev ? location.search : '');
		const fixedSigma = query.has('s') ? Number(query.get('s')) : null;
		const fixedTime = query.has('t') ? Number(query.get('t')) : null;

		const reduced = matchMedia('(prefers-reduced-motion: reduce)');
		if (reduced.matches && fixedSigma === null) {
			onstill();
			return;
		}

		let engine: Engine | undefined;
		let raf = 0;
		let gone = false;
		let lit = false;

		const scenes = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
		let tops: number[] = [];
		const measure = () => {
			tops = scenes.map((s) => s.getBoundingClientRect().top + window.scrollY);
			const last = scenes[scenes.length - 1];
			tops.push(tops[tops.length - 1] + last.offsetHeight);
			engine?.resize();
		};
		const target = () => {
			if (fixedSigma !== null) return fixedSigma;
			const mid = window.scrollY + window.innerHeight / 2;
			let i = 0;
			while (i < tops.length - 2 && mid >= tops[i + 1]) i++;
			return i + (mid - tops[i]) / Math.max(1, tops[i + 1] - tops[i]);
		};

		const pointer: Pointer = { x: 0, y: 2, vx: 0, vy: 0, stir: 0 };
		let px = 0;
		let py = 2;
		let moved = false;
		const onMove = (e: PointerEvent) => {
			const h = window.innerHeight;
			px = (e.clientX - window.innerWidth / 2) / h;
			py = (h / 2 - e.clientY) / h;
			if (!moved) {
				pointer.x = px;
				pointer.y = py;
				moved = true;
			}
		};

		let sigma = 0.5;
		let before = 0;
		let clock = 0;
		const tick = (now: number) => {
			raf = requestAnimationFrame(tick);
			if (!engine) return;
			const dt = Math.min(0.05, before ? (now - before) / 1000 : 0.016);
			before = now;
			clock += dt;
			const want = target();
			sigma += (want - sigma) * (1 - Math.exp(-dt * 9));
			if (Math.abs(want - sigma) < 0.0004) sigma = want;

			if (moved) {
				const k = 1 - Math.exp(-dt * 12);
				const nx = pointer.x + (px - pointer.x) * k;
				const ny = pointer.y + (py - pointer.y) * k;
				const vx = ((nx - pointer.x) / dt) * 0.035;
				const vy = ((ny - pointer.y) / dt) * 0.035;
				const ease = 1 - Math.exp(-dt * 5);
				pointer.vx += (vx - pointer.vx) * ease;
				pointer.vy += (vy - pointer.vy) * ease;
				const len = Math.hypot(pointer.vx, pointer.vy);
				if (len > 0.05) {
					pointer.vx *= 0.05 / len;
					pointer.vy *= 0.05 / len;
				}
				pointer.x = nx;
				pointer.y = ny;
				pointer.stir = 1;
			}

			engine.render(sigma, fixedTime ?? clock, pointer);
			const now_lit = ramp(5.74, 6.06, sigma) > 0.5;
			if (now_lit !== lit) {
				lit = now_lit;
				onlit(lit);
			}
		};

		const start = () => {
			if (!raf && engine && !document.hidden) {
				before = 0;
				raf = requestAnimationFrame(tick);
			}
		};
		const stop = () => {
			if (raf) cancelAnimationFrame(raf);
			raf = 0;
		};
		const onVisibility = () => (document.hidden ? stop() : start());
		const onLost = (e: Event) => {
			e.preventDefault();
			stop();
			ready = false;
			onstill();
		};
		const onReduced = () => {
			if (reduced.matches) location.reload();
		};

		const small = Math.max(window.innerWidth, window.innerHeight) * Math.min(devicePixelRatio, 2) < 1500;
		const pick = (p: { large: string; small: string }) => (small ? p.small : p.large);
		Promise.all([load(pick(PHOTOS.crystal)), load(pick(PHOTOS.plume)), load(pick(PHOTOS.threads))])
			.then(([crystal, plume, threads]) => {
				if (gone) return;
				engine = createEngine(el, { crystal, plume, threads });
				measure();
				sigma = target();
				ready = true;
				start();
			})
			.catch(() => {
				if (!gone) onstill();
			});

		const observer = new ResizeObserver(measure);
		observer.observe(document.documentElement);
		window.addEventListener('resize', measure);
		window.addEventListener('pointermove', onMove, { passive: true });
		document.addEventListener('visibilitychange', onVisibility);
		el.addEventListener('webglcontextlost', onLost);
		reduced.addEventListener('change', onReduced);
		measure();

		return () => {
			gone = true;
			stop();
			observer.disconnect();
			window.removeEventListener('resize', measure);
			window.removeEventListener('pointermove', onMove);
			document.removeEventListener('visibilitychange', onVisibility);
			el.removeEventListener('webglcontextlost', onLost);
			reduced.removeEventListener('change', onReduced);
			engine?.dispose();
		};
	});
</script>

<canvas bind:this={canvas} class:ready aria-hidden="true"></canvas>

<style>
	canvas {
		position: fixed;
		z-index: 0;
		inset: 0;
		width: 100%;
		height: 100vh;
		height: 100lvh;
		display: block;
		opacity: 0;
		transition: opacity 0.9s ease;
		pointer-events: none;
	}
	canvas.ready {
		opacity: 1;
	}
</style>
