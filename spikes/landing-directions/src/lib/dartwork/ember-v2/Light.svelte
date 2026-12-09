<script lang="ts">
	// The stage behind the page: one fixed canvas. It reads where the page is from the sections
	// marked `data-scene` and lets the score decide which subject stands there.
	const dev = import.meta.env.DEV;
	import { MEDIA, PHOTOS } from './media.js';
	import { createEngine, type Engine, type Pointer } from './engine.js';

	let {
		onstill
	}: {
		// Called when the page has to stand without motion (reduced motion, or no WebGL2).
		onstill: () => void;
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
		// The close is opaque: once it covers the screen there is nothing to draw.
		const covered = () => fixedSigma === null && window.scrollY >= tops[tops.length - 2];

		// The two subjects that move. A film is fetched when the page comes near it, plays only while
		// its subject is on the stage, and never replaces the photograph if it cannot play.
		const films = new Map<number, HTMLVideoElement>();
		const film = (index: number, on: boolean) => {
			const name = PHOTOS[index].film;
			if (!name || fixedTime !== null) return;
			let video = films.get(index);
			if (!video) {
				video = document.createElement('video');
				video.muted = true;
				video.defaultMuted = true;
				video.loop = true;
				video.playsInline = true;
				video.setAttribute('muted', '');
				video.setAttribute('playsinline', '');
				video.preload = 'auto';
				const mp4 = video.canPlayType('video/mp4; codecs="avc1.640028"') !== '';
				video.src = `${MEDIA}/${name}.${mp4 ? 'mp4' : 'webm'}`;
				const v = video;
				v.addEventListener('playing', () => engine?.film(index, v), { once: true });
				v.addEventListener('error', () => engine?.film(index, null));
				films.set(index, video);
			}
			if (on && video.paused) video.play().catch(() => {});
			else if (!on && !video.paused) video.pause();
		};

		const pointer: Pointer = { x: 0, y: 0, vx: 0, vy: 0, stir: 0 };
		let px = 0;
		let py = 0;
		let moved = false;
		const onMove = (e: PointerEvent) => {
			if (e.pointerType === 'touch') return;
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
		let still = false;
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
				pointer.stir += (1 - pointer.stir) * (1 - Math.exp(-dt * 2.5));
			}

			if (covered()) {
				if (!still) for (const index of films.keys()) film(index, false);
				still = true;
				return;
			}
			still = false;
			// The light comes on over the first seconds; a page opened further down is already lit.
			const i = fixedTime !== null || startedBelow ? 1 : Math.min(1, clock / 2.5);
			const f = engine.render(sigma, fixedTime ?? clock, i * i * (3 - 2 * i), pointer);
			for (let index = 0; index < PHOTOS.length; index++) {
				if (!PHOTOS[index].film) continue;
				const on = f.a === index || (f.b === index && f.k > 0);
				if (on || films.has(index) || f.b >= index - 1) film(index, on);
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
			for (const index of films.keys()) film(index, false);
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

		let startedBelow = false;
		const small = Math.max(window.innerWidth, window.innerHeight) * Math.min(devicePixelRatio, 2) < 1500;
		Promise.all(PHOTOS.map((p) => load(small ? p.small : p.large)))
			.then((images) => {
				if (gone) return;
				engine = createEngine(el, images);
				measure();
				sigma = target();
				startedBelow = sigma > 0.9;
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
			for (const video of films.values()) {
				video.removeAttribute('src');
				video.load();
			}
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
		transition: opacity 0.6s ease;
		pointer-events: none;
	}
	canvas.ready {
		opacity: 1;
	}
</style>
