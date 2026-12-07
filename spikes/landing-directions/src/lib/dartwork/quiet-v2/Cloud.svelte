<script lang="ts">
	// The one cloud of dots: a canvas fixed behind the whole page. Its shape follows the scroll
	// through the score, and each shape sits in a box of the page (a slot), so it scrolls with the
	// text it belongs to. Without WebGL2 or a worker, or when motion is reduced, nothing is drawn
	// and the page shows its stills instead (`onflat`).
	import { untrack } from 'svelte';
	import { createEngine, type Pose, type Rgb } from './engine.js';
	import type { FormId, FormParams } from './forms.js';
	import type { Reply, Request } from './forms.worker.js';
	import { ARRIVE, KEYS, SEGS, STAGE_LAST, buildStops, scoreAt, type SlotName, type Stop } from './score.js';

	type Props = {
		/** The tall element whose scroll length plays the pinned part of the score. */
		wrap: HTMLElement | undefined;
		/** The boxes the shapes sit in. */
		slots: () => Partial<Record<SlotName, HTMLElement | undefined>>;
		/** Height (px) of the band at the top where dots thin out. */
		top?: number;
		/** Called with the place in the score whenever the scroll moves it. */
		onscore?: (g: number) => void;
		/** Called when nothing can be drawn. */
		onflat?: () => void;
		/** True once a frame is on screen. */
		live?: boolean;
	};

	let { wrap, slots, top = 64, onscore, onflat, live = $bindable(false) }: Props = $props();

	let canvas = $state<HTMLCanvasElement>();

	const hex = (v: string): Rgb => [
		parseInt(v.slice(1, 3), 16) / 255,
		parseInt(v.slice(3, 5), 16) / 255,
		parseInt(v.slice(5, 7), 16) / 255
	];

	const FOCAL = 1.5;
	const Z0 = 5.6;
	const ORDER: FormId[] = ['cloud', 'bayes', 'ml', 'chem', 'energy', 'mesh', 'path', 'reach'];

	$effect(() => {
		const el = canvas;
		const tall = wrap;
		if (!el || !tall) return;
		return untrack(() => setup(el, tall));
	});

	function setup(el: HTMLCanvasElement, tall: HTMLElement) {
		// dev only: ?freeze=<time>&g=<place in the score> holds one frame — how the stills are made
		const params = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
		const frozen = params?.get('freeze') ?? null;
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		if (reduce.matches && frozen === null) {
			onflat?.();
			return;
		}
		const engine = createEngine(el, hex('#f4f5f7'), hex('#1b1e27'), hex('#1c32d6'));
		if (!engine || typeof Worker === 'undefined') {
			onflat?.();
			return;
		}
		let worker: Worker;
		try {
			worker = new Worker(new URL('./forms.worker.ts', import.meta.url), { type: 'module' });
		} catch {
			engine.dispose();
			onflat?.();
			return;
		}

		let width = 1;
		let height = 1;
		let portrait = false;
		let count = 0;
		let tag = 0;
		const boxes = new Map<FormId, { ax: number; ay: number; cx: number; cy: number }>();
		let stops: Stop[] = [{ y: 0, g: 0 }];
		let raf = 0;
		let last = 0;
		let time = frozen !== null ? Number(frozen) || 0 : 0;
		let target = 0;
		let eased = 0;
		let frames = 0;
		let moved = true;
		let keep: number[] = [];
		let dead = false;
		const ptr = { x: 0, y: 0, a: 0, target: 0, sx: 0, sy: 0, tx: 0, ty: 0, at: 0 };

		const request = (id: FormId) => {
			const p: FormParams = { count, aspect: width / height, portrait };
			worker.postMessage({ id, params: p, tag } satisfies Request);
		};
		worker.onmessage = (event: MessageEvent<Reply>) => {
			const reply = event.data;
			if (dead || reply.tag !== tag) return;
			boxes.set(reply.id, reply.box);
			KEYS.forEach((k, i) => {
				if (k.form !== reply.id) return;
				const key = reply.keys[Math.min(k.sub, reply.keys.length - 1)];
				engine.setKey(i, key.pos, key.meta, key.radius);
			});
			schedule();
		};
		worker.onerror = () => {
			if (!engine.has(0)) fail();
		};
		const fail = () => {
			teardown();
			live = false;
			onflat?.();
		};

		const measure = () => {
			width = innerWidth;
			height = el.clientHeight || innerHeight;
			engine.resize(width, height, Math.min(devicePixelRatio || 1, 2));
			const wasPortrait = portrait;
			portrait = width < 720;
			if (!count) {
				const budget = Math.min(1, Math.max(0.5, (width * height) / (1440 * 900)));
				count = Math.round(340000 * budget);
				tag++;
				for (const id of ORDER) request(id);
			} else if (wasPortrait !== portrait) {
				// the shapes that are laid out for the page's width are made again; the rest stay
				for (const id of ['cloud', 'path', 'reach'] as FormId[]) request(id);
			}
			timeline();
		};
		const timeline = () => {
			const vh = innerHeight;
			const s = slots();
			const max = document.documentElement.scrollHeight - vh;
			const after = KEYS.map((k, i) => ({ k, i }))
				.filter(({ i }) => i > STAGE_LAST)
				.map(({ k, i }) => {
					const box = s[k.slot]?.getBoundingClientRect();
					const centre = box ? box.top + scrollY + box.height / 2 : max;
					return { key: i, centre, arrive: ARRIVE[k.slot] ?? 0.55 };
				});
			stops = buildStops(tall.getBoundingClientRect().top + scrollY, vh, max, after);
			onScroll();
		};
		const onScroll = () => {
			const g = frozen !== null && params?.has('g') ? Number(params.get('g')) : scoreAt(stops, scrollY);
			if (g !== target) {
				target = g;
				onscore?.(g);
			}
			moved = true;
			schedule();
		};
		const measureKeep = () => {
			keep = [];
			for (const node of document.querySelectorAll<HTMLElement>('[data-keep]')) {
				const b = node.getBoundingClientRect();
				if (b.bottom < 0 || b.top > height || b.width === 0) continue;
				keep.push(b.left + b.width / 2, b.top + b.height / 2, b.width / 2, b.height / 2);
				if (keep.length >= 16) break;
			}
		};

		const pose = (index: number, f: number): Pose | null => {
			const k = KEYS[index];
			const box = boxes.get(k.form);
			const rect = slots()[k.slot]?.getBoundingClientRect();
			if (!box || !rect) return null;
			const px = k.fit * Math.min(rect.width / (2 * box.ax), rect.height / (2 * box.ay));
			const scale = (px * Z0) / f;
			return {
				centre: [
					((rect.left + rect.width / 2 - width / 2) * Z0) / f - box.cx * scale,
					(-(rect.top + rect.height / 2 - height / 2) * Z0) / f - box.cy * scale,
					Z0
				],
				scale,
				yaw: k.yaw.base + k.yaw.amp * Math.sin(time * k.yaw.rate + index) + k.yaw.spin * time,
				pitch: k.pitch,
				live: k.live,
				gain: k.gain,
				core: k.core
			};
		};

		const draw = (now: number) => {
			raf = 0;
			const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
			last = now;
			if (frozen === null) {
				time += dt;
				eased += (target - eased) * Math.min(1, dt * 6.5);
				if (Math.abs(target - eased) < 0.0004) eased = target;
				if (performance.now() - ptr.at > 1400) ptr.target = 0;
				ptr.a += (ptr.target - ptr.a) * Math.min(1, dt * 3);
				ptr.sx += (ptr.tx - ptr.sx) * Math.min(1, dt * 2.2);
				ptr.sy += (ptr.ty - ptr.sy) * Math.min(1, dt * 2.2);
			} else {
				eased = target;
			}
			// the words move with the page: measure them again whenever it has scrolled
			if (moved || frames % 12 === 0) measureKeep();
			moved = false;
			frames++;
			// do not run ahead of the shapes that have arrived
			let ready = 0;
			while (ready + 1 < KEYS.length && engine.has(ready + 1)) ready++;
			const g = Math.min(eased, ready);
			const key = Math.min(Math.floor(g), KEYS.length - 2);
			const f = FOCAL * height;
			const a = pose(key, f);
			const b = pose(Math.min(key + 1, ready), f) ?? a;
			if (a && b && engine.has(key)) {
				const seg = SEGS[key];
				engine.draw({
					time,
					key,
					t: Math.min(1, g - key),
					a,
					b,
					seg: [seg.spread, seg.carry, seg.sweep],
					focal: FOCAL,
					focus: Z0,
					aperture: 0.016,
					pointer: { x: ptr.x, y: ptr.y, a: ptr.a },
					sway: { x: ptr.sx * 0.03, y: ptr.sy * 0.018 },
					keep,
					top
				});
				if (!live) live = true;
			}
			if (frozen === null) schedule();
		};
		const schedule = () => {
			if (!raf && !document.hidden && !dead) raf = requestAnimationFrame(draw);
		};
		const stop = () => {
			if (raf) cancelAnimationFrame(raf);
			raf = 0;
			last = 0;
		};

		let resizeTimer = 0;
		const onResize = () => {
			clearTimeout(resizeTimer);
			resizeTimer = window.setTimeout(measure, 120);
		};
		const ro = new ResizeObserver(() => timeline());
		ro.observe(document.body);
		const onVisibility = () => (document.hidden ? stop() : schedule());
		const onMove = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			ptr.x = e.clientX;
			ptr.y = e.clientY;
			ptr.target = 1;
			ptr.at = performance.now();
			ptr.tx = Math.max(-1, Math.min(1, (ptr.x / width) * 2 - 1));
			ptr.ty = Math.max(-1, Math.min(1, (ptr.y / height) * 2 - 1));
		};
		const onReduce = () => {
			if (reduce.matches) fail();
		};
		const teardown = () => {
			if (dead) return;
			dead = true;
			stop();
			clearTimeout(resizeTimer);
			ro.disconnect();
			worker.terminate();
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onResize);
			document.removeEventListener('visibilitychange', onVisibility);
			window.removeEventListener('pointermove', onMove);
			reduce.removeEventListener('change', onReduce);
			engine.dispose();
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onResize);
		document.addEventListener('visibilitychange', onVisibility);
		window.addEventListener('pointermove', onMove, { passive: true });
		reduce.addEventListener('change', onReduce);
		measure();

		return () => {
			teardown();
			live = false;
		};
	}
</script>

<canvas bind:this={canvas} class:live aria-hidden="true"></canvas>

<style>
	canvas {
		position: fixed;
		z-index: 0;
		inset: 0;
		width: 100%;
		height: 100lvh;
		display: block;
		opacity: 0;
		transition: opacity 0.5s ease;
		pointer-events: none;
	}
	canvas.live {
		opacity: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		canvas {
			display: none;
		}
	}
</style>
