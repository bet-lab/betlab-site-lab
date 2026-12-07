<script lang="ts">
	// The particle scene: a still image first, the live canvas over it once a frame is ready.
	// Without WebGL2, or when motion is reduced, the still is the scene.
	import { untrack } from 'svelte';
	import { createScene, type Theme } from './engine.js';
	import { light, viewFor, type Mode } from './views.js';

	type Props = {
		mode: Mode;
		/** 0..1 — how far order has moved into the cloud (hero only). */
		progress?: number;
		poster: string;
		posterPortrait?: string;
		alt: string;
		theme?: Theme;
		/** Element whose box the dots keep clear of. */
		keep?: HTMLElement | null;
		/** Height (px) of the band at the top where dots thin out. */
		top?: number;
		/** Start time of the scene's clock, seconds: the still shows this moment. */
		start?: number;
		eager?: boolean;
	};

	let {
		mode,
		progress = 0,
		poster,
		posterPortrait,
		alt,
		theme = light,
		keep = null,
		top = 0,
		start = 24,
		eager = false
	}: Props = $props();

	let canvas = $state<HTMLCanvasElement>();
	let ready = $state(false);

	// Props are read as they change, inside the frame loop: setting the scene up happens once.
	$effect(() => {
		const el = canvas;
		if (!el) return;
		return untrack(() => setup(el));
	});

	function setup(el: HTMLCanvasElement) {
		// dev only: ?freeze=<time>&p=<progress> holds one frame, which is how the stills are rendered
		const params = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
		const frozen = params?.get('freeze') ?? null;
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		if (reduce.matches && frozen === null) return;

		const scene = createScene(el);
		if (!scene) return;

		let width = 1;
		let height = 1;
		const kind = mode;
		let view = viewFor(kind, 1, 1);
		let raf = 0;
		let visible = false;
		let last = 0;
		const t0 = start;
		let time = frozen !== null ? Number(frozen) || t0 : t0;
		// props are read as they change, inside the frame loop: the effect itself runs once
		let eased = frozen !== null && params?.has('p') ? Number(params.get('p')) : progress;
		let text: { cx: number; cy: number; hw: number; hh: number } | null = null;
		let frames = 0;
		const ptr = { x: 0, y: 0, a: 0, target: 0, sx: 0, sy: 0, tx: 0, ty: 0, at: 0 };

		const measure = () => {
			const box = el.getBoundingClientRect();
			width = box.width;
			height = box.height;
			scene.resize(width, height, Math.min(devicePixelRatio || 1, 2));
			view = viewFor(kind, width, height);
			measureText();
		};
		const measureText = () => {
			if (!keep) {
				text = null;
				return;
			}
			const box = el.getBoundingClientRect();
			const t = keep.getBoundingClientRect();
			text = {
				cx: t.left - box.left + t.width / 2,
				cy: t.top - box.top + t.height / 2,
				hw: t.width / 2,
				hh: t.height / 2
			};
		};

		const draw = (now: number) => {
			raf = 0;
			const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
			last = now;
			if (frozen === null) {
				time += dt;
				eased += (progress - eased) * Math.min(1, dt * 7);
				if (performance.now() - ptr.at > 1400) ptr.target = 0;
				ptr.a += (ptr.target - ptr.a) * Math.min(1, dt * 3);
				ptr.sx += (ptr.tx - ptr.sx) * Math.min(1, dt * 2.2);
				ptr.sy += (ptr.ty - ptr.sy) * Math.min(1, dt * 2.2);
			}
			if (frames++ % 40 === 0) measureText();
			scene.draw(view, theme, {
				time,
				progress: eased,
				pointer: { x: ptr.x, y: ptr.y, a: ptr.a },
				sway: { x: ptr.sx * 0.035, y: ptr.sy * 0.02 },
				text,
				top
			});
			if (!ready) ready = true;
			if (frozen === null) schedule();
		};
		const schedule = () => {
			if (!raf && visible && !document.hidden) raf = requestAnimationFrame(draw);
		};
		const stop = () => {
			if (raf) cancelAnimationFrame(raf);
			raf = 0;
			last = 0;
		};

		const io = new IntersectionObserver(
			([entry]) => {
				visible = entry.isIntersecting;
				if (visible) schedule();
				else stop();
			},
			{ rootMargin: '80px 0px' }
		);
		io.observe(el);
		const ro = new ResizeObserver(() => {
			measure();
			if (frozen !== null) draw(0);
		});
		ro.observe(el);
		const onVisibility = () => (document.hidden ? stop() : schedule());
		const onMove = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			const box = el.getBoundingClientRect();
			const inside =
				e.clientX >= box.left &&
				e.clientX <= box.right &&
				e.clientY >= box.top &&
				e.clientY <= box.bottom;
			ptr.x = e.clientX - box.left;
			ptr.y = e.clientY - box.top;
			ptr.target = inside ? 1 : 0;
			ptr.at = performance.now();
			ptr.tx = Math.max(-1, Math.min(1, (ptr.x / box.width) * 2 - 1));
			ptr.ty = Math.max(-1, Math.min(1, (ptr.y / box.height) * 2 - 1));
		};
		const onReduce = () => {
			if (reduce.matches) {
				stop();
				ready = false;
			}
		};
		document.addEventListener('visibilitychange', onVisibility);
		window.addEventListener('pointermove', onMove, { passive: true });
		reduce.addEventListener('change', onReduce);
		measure();

		return () => {
			stop();
			io.disconnect();
			ro.disconnect();
			document.removeEventListener('visibilitychange', onVisibility);
			window.removeEventListener('pointermove', onMove);
			reduce.removeEventListener('change', onReduce);
			scene.dispose();
			ready = false;
		};
	}
</script>

<div class="scene">
	<picture>
		{#if posterPortrait}
			<source media="(max-aspect-ratio: 4/5)" srcset={posterPortrait} />
		{/if}
		<img src={poster} {alt} loading={eager ? 'eager' : 'lazy'} fetchpriority={eager ? 'high' : 'auto'} decoding="async" />
	</picture>
	<canvas bind:this={canvas} class:ready aria-hidden="true"></canvas>
</div>

<style>
	.scene {
		position: absolute;
		inset: 0;
		overflow: hidden;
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
	}
	canvas {
		opacity: 0;
		transition: opacity 0.5s ease;
	}
	canvas.ready {
		opacity: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		canvas {
			display: none;
		}
	}
</style>
