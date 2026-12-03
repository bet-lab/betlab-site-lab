<script lang="ts">
	// One lens scene: a photo that stays intact, read differently inside its lenses. Scroll time
	// T (screens since the host section's top reached the viewport top) drives the lens paths;
	// a moving mouse steers lens 0. The WebGL context exists only near the viewport.
	import { onMount, type Snippet } from 'svelte';
	import { drawScene, sharedTexture, webglAvailable } from './gl.js';
	import { at, clamp, cover, smooth, spring, tick } from './geom.js';
	import type { LensView, SceneConfig, View } from './types.js';

	let {
		config,
		reduced = false,
		overlay,
		label,
		t = $bindable(-1)
	}: {
		config: SceneConfig;
		reduced?: boolean;
		overlay?: Snippet<[View]>;
		label: string;
		/** scroll time, for the host's copy */
		t?: number;
	} = $props();

	let root: HTMLDivElement;
	let canvasEl: HTMLCanvasElement | undefined = $state();

	const view: View = $state({
		T: -1,
		time: 0,
		w: 1,
		h: 1,
		mobile: false,
		cover: { x: 0, y: 0, w: 1, h: 1 },
		lenses: [],
		steering: false,
		ready: false,
		gl: true
	});

	onMount(() => {
		const cfg = config;
		const host = (root.closest('section') as HTMLElement) ?? root;
		const hasGL = webglAvailable();
		view.gl = hasGL;
		let ctx2d: CanvasRenderingContext2D | null = null;
		let tex = -1;
		let near = false;
		let stopTick: (() => void) | null = null;
		let building = false;
		const springs: { x: { x: number; v: number }; y: { x: number; v: number }; r: { x: number; v: number }; o: { x: number; v: number } }[] = [];
		const pointer = { x: 0, y: 0, last: -1e9, inside: false };
		let Ts = -1;
		let first = true;
		let readyAt = -1;

		const measure = () => {
			const r = root.getBoundingClientRect();
			view.w = Math.max(1, r.width);
			view.h = Math.max(1, r.height);
			view.mobile = window.matchMedia('(max-width: 720px)').matches;
		};

		const scrollT = () => {
			const r = host.getBoundingClientRect();
			return -r.top / (window.innerHeight || 1);
		};

		const frame = (time: number, dt: number) => {
			const raw = reduced ? cfg.still : scrollT();
			Ts = first || reduced ? raw : Ts + (raw - Ts) * (1 - Math.exp(-dt * 11));
			const T = Ts;
			const f = view.mobile ? (cfg.focusMobile ?? cfg.focus) : cfg.focus;
			const zoom = reduced ? 1 : 1 + 0.07 * (1 - smooth(-1, -0.05, T));
			const c = cover(view.w, view.h, cfg.photo.aspect, f.u, f.v, zoom);
			const plan = cfg.plan(T, { w: view.w, h: view.h, mobile: view.mobile, time: reduced ? 0 : time, age: reduced ? 99 : readyAt < 0 ? 0 : time - readyAt });
			const now = performance.now();
			const steering =
				!reduced && !view.mobile && pointer.inside && now - pointer.last < 2400 && plan.some((p) => p.follow);
			const out: LensView[] = [];
			plan.forEach((p, i) => {
				let s = springs[i];
				let [tx, ty] = at(c, p.u, p.v);
				if (p.follow && steering) {
					tx = pointer.x;
					ty = pointer.y;
				}
				if (!s || first || reduced) {
					s = springs[i] = {
						x: { x: tx, v: 0 },
						y: { x: ty, v: 0 },
						r: { x: p.r, v: 0 },
						o: { x: reduced ? p.open : first ? p.open : 0, v: 0 }
					};
				}
				const w = p.follow && steering ? 13 : 6.5;
				spring(s.x, tx, dt, w);
				spring(s.y, ty, dt, w);
				spring(s.r, p.r, dt, 7);
				spring(s.o, p.open, dt, 8);
				out.push({ x: s.x.x, y: s.y.x, r: Math.max(0, s.r.x), open: clamp(s.o.x, 0, 1.2) });
			});
			first = false;
			view.T = T;
			view.time = reduced ? 0 : time;
			t = T;
			view.cover = c;
			view.lenses = out;
			view.steering = steering;
			const r = root.getBoundingClientRect();
			const onScreen = r.bottom > 0 && r.top < window.innerHeight;
			if (ctx2d && tex >= 0 && onScreen) {
				drawScene(
					ctx2d,
					[{ x: 0, y: 0, w: view.w, h: view.h, cover: c, mode: cfg.mode, lenses: out, tex, dim: cfg.dim ?? 1 }],
					view.w,
					view.h,
					window.devicePixelRatio || 1
				);
			}
		};

		const build = async () => {
			if (building || ctx2d || !hasGL) return;
			building = true;
			try {
				ctx2d = canvasEl?.getContext('2d', { alpha: false }) ?? null;
				measure();
				const big = view.w * Math.min(2, window.devicePixelRatio || 1) > 1300;
				const t = await sharedTexture(big ? cfg.photo.src : cfg.photo.small);
				if (!ctx2d) return;
				tex = t;
				if (readyAt < 0) readyAt = performance.now() / 1000;
				view.ready = true;
				if (reduced) frame(0, 1 / 60);
			} catch {
				view.gl = false;
				teardown();
			} finally {
				building = false;
			}
		};

		const teardown = () => {
			ctx2d = null;
			tex = -1;
			if (canvasEl) {
				canvasEl.width = 1;
				canvasEl.height = 1;
			}
			view.ready = false;
		};

		const start = () => {
			// reduced motion still ticks (cheap): everything is pinned to the still frame, so nothing
			// moves, but the scene redraws when it comes on screen
			if (!stopTick) {
				first = true;
				stopTick = tick(frame);
			}
		};
		const stop = () => {
			stopTick?.();
			stopTick = null;
		};

		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					near = e.isIntersecting;
					if (near) {
						build();
						start();
					} else {
						stop();
						teardown();
					}
				}
			},
			{ rootMargin: '60% 0px 60% 0px' }
		);
		io.observe(host);

		const ro = new ResizeObserver(() => {
			measure();
			if (reduced) frame(0, 1 / 60);
		});
		ro.observe(root);
		measure();
		frame(0, 1 / 60);

		const onMove = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			const r = root.getBoundingClientRect();
			pointer.x = e.clientX - r.left;
			pointer.y = e.clientY - r.top;
			pointer.last = performance.now();
			pointer.inside = true;
		};
		const onLeave = () => {
			pointer.inside = false;
		};
		root.addEventListener('pointermove', onMove);
		root.addEventListener('pointerleave', onLeave);

		return () => {
			io.disconnect();
			ro.disconnect();
			stop();
			teardown();
			root.removeEventListener('pointermove', onMove);
			root.removeEventListener('pointerleave', onLeave);
		};
	});
</script>

<div class="stage" class:steering={view.steering} bind:this={root} role="img" aria-label={label}>
	{#if !view.gl}
		{@const f = view.mobile ? (config.focusMobile ?? config.focus) : config.focus}
		<img
			class="fallback"
			src={config.photo.small}
			alt=""
			style:object-position="{f.u * 100}% {f.v * 100}%"
		/>
	{/if}
	{#if view.gl}
		<canvas class="scene" class:ready={view.ready} bind:this={canvasEl} aria-hidden="true"></canvas>
	{/if}
	{#if overlay}
		{@render overlay(view)}
	{/if}
</div>

<style>
	.stage {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: #0b0c0d;
	}
	.scene {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.scene.ready {
		opacity: 1;
	}
	.fallback {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	@media (pointer: fine) {
		.stage.steering {
			cursor: none;
		}
	}
</style>
