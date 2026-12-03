<script lang="ts" module>
	let glChecked: boolean | null = null;
	function webglAvailable(): boolean {
		if (glChecked !== null) return glChecked;
		try {
			const gl = document.createElement('canvas').getContext('webgl2');
			glChecked = !!gl;
			gl?.getExtension('WEBGL_lose_context')?.loseContext();
		} catch {
			glChecked = false;
		}
		return glChecked;
	}
</script>

<script lang="ts">
	// One section's scene: WebGL dots (photo -> figure) under an SVG overlay that draws the same
	// figure as clean strokes once the dots have arrived. The WebGL stage exists only while the
	// section is within about a screen of the viewport, renders only while visible and the tab is
	// shown, and is disposed when the section moves away. Reduced motion: the finished figure, one
	// frame. No WebGL: the photo and the strokes, no dots.
	import { onMount, tick } from 'svelte';
	import { sstep, toD } from './geom.js';
	import type { Figure, FigureBuilder } from './types.js';
	import type { DotStage } from './stage.js';

	let {
		builder,
		photo,
		still,
		alt,
		progress,
		enter,
		reduced,
		theme = 'light',
		reveal = 'sweep',
		dim = 0.9,
		seed = 7,
		morphAt = [0.14, 0.62],
		flowing = true,
		reducedAt = 1,
		turn = null,
		openSpeed = 1,
		onopen
	}: {
		builder: FigureBuilder;
		/** [large, small] image urls */
		photo: [string, string];
		/** image for the no-WebGL fallback */
		still: string;
		alt: string;
		/** 0..1 through the pinned part of the section */
		progress: number;
		/** 0..1 while the section scrolls into view */
		enter: number;
		reduced: boolean;
		theme?: 'light' | 'dark';
		reveal?: 'blob' | 'sweep';
		dim?: number;
		seed?: number;
		morphAt?: [number, number];
		flowing?: boolean;
		/** progress shown under reduced motion (1 = the finished figure) */
		reducedAt?: number;
		/** v2: 0..1 photo-to-dots turn driven by the page; null = already dots (S1 behaviour) */
		turn?: number | null;
		/** v3: speeds up the entry reveal (2 = twice as fast) */
		openSpeed?: number;
		/** v3: called once the stage has loaded its photo and starts drawing */
		onopen?: () => void;
	} = $props();

	let host: HTMLDivElement;
	// a fresh canvas for every stage: a canvas whose context was released cannot get a new one
	let glKey = $state(0);
	let canvasEl: HTMLCanvasElement | undefined = $state();
	let w = $state(0);
	let h = $state(0);
	let failed = $state(false);
	let shownP = $state(0);
	let opened = $state(false);
	const fig: Figure | null = $derived(w > 0 && h > 0 ? builder(w, h) : null);
	// without WebGL there is no render loop to smooth progress, so the strokes follow the scroll directly
	const drawP = $derived(reduced ? reducedAt : failed ? progress : shownP);

	let target = { p: 0, e: 0, turn: 1 };
	let kick: () => void = () => {};
	$effect(() => {
		target = { p: progress, e: enter, turn: turn ?? 1 };
		kick();
	});


	const frac = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

	onMount(() => {
		let stage: DotStage | null = null;
		let canvas: HTMLCanvasElement | null = null;
		let creating = false;
		let raf = 0;
		let near = false;
		let visible = false;
		let pageShown = !document.hidden;
		let disposed = false;
		let loadedAt = 0;
		let last = performance.now();
		const s = { p: target.p, e: target.e, turn: target.turn };
		const canGL = webglAvailable();
		if (!canGL) failed = true;

		const measure = () => {
			const r = host.getBoundingClientRect();
			w = Math.round(r.width);
			h = Math.round(r.height);
		};
		measure();

		const openAt = (t0: number) => {
			const t = t0 * openSpeed;
			if (reduced) return 1.25;
			if (t < 0.35) return 0;
			if (t < 1.5) {
				const x = (t - 0.35) / 1.15;
				return 0.4 * (1 - Math.pow(1 - x, 3));
			}
			const x = Math.min(1, (t - 1.5) / 1.4);
			return 0.4 + 0.85 * (x * x * (3 - 2 * x));
		};

		const frame = (now: number) => {
			raf = 0;
			if (disposed || !stage || !visible || !pageShown) return;
			const dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			const t = (now - loadedAt) / 1000;
			const k = Math.min(1, dt * 6);
			s.p += (target.p - s.p) * k;
			s.e += (target.e - s.e) * k;
			s.turn += (target.turn - s.turn) * k;
			const p = reduced ? reducedAt : s.p;
			const morph = sstep(morphAt[0], morphAt[1], p);
			const rev = reveal === 'blob' ? openAt(t) : reduced ? 1.3 : Math.min(1.3, s.e * 1.35);
			stage.render({
				time: reduced ? 0 : t,
				reveal: rev,
				morph,
				hold: reduced ? 0 : 1 - morph,
				zoom: 1 + 0.035 * sstep(0, morphAt[0] + 0.05, p) * (1 - morph),
				flowDt: reduced || !flowing ? 0 : dt * sstep(0.45, 0.85, morph),
				turn: turn === null ? 1 : reduced ? 0 : s.turn
			});
			if (Math.abs(shownP - s.p) > 0.0005) shownP = s.p;
			if (!reduced) raf = requestAnimationFrame(frame);
		};
		kick = () => {
			if (!raf && !disposed && stage && visible && pageShown) {
				last = performance.now();
				raf = requestAnimationFrame(frame);
			}
		};

		const create = async () => {
			if (stage || creating || !canGL) return;
			creating = true;
			try {
				const mod = await import('./stage.js');
				if (disposed || !near) return;
				glKey++;
				await tick();
				if (!canvasEl) return;
				canvas = canvasEl;
				const st = new mod.DotStage(canvas, builder, {
					background: theme === 'dark' ? '#0b0e14' : '#f5f1e8',
					revealMode: reveal,
					dim,
					seed
				});
				const r = host.getBoundingClientRect();
				st.resize(r.width, r.height, window.devicePixelRatio || 1);
				const small = Math.min(window.innerWidth, window.innerHeight) < 700;
				await st.load(small ? photo[1] : photo[0]);
				if (disposed || !near) {
					st.dispose();
					canvas = null;
					glKey++;
					return;
				}
				stage = st;
				loadedAt = performance.now();
				opened = true;
				onopen?.();
				kick();
			} catch (err) {
				console.warn('S1: WebGL stage unavailable, showing the still', err);
				failed = true;
			} finally {
				creating = false;
				if (near && !stage && !failed && !disposed) create();
			}
		};
		const destroy = () => {
			cancelAnimationFrame(raf);
			raf = 0;
			stage?.dispose();
			stage = null;
			if (canvas) glKey++;
			canvas = null;
			opened = false;
		};

		const nearIo = new IntersectionObserver(
			(entries) => {
				near = entries[0]?.isIntersecting ?? false;
				if (near) create();
				else destroy();
			},
			{ rootMargin: '90% 0px 90% 0px' }
		);
		const visIo = new IntersectionObserver((entries) => {
			visible = entries[0]?.isIntersecting ?? false;
			if (visible) kick();
		});
		nearIo.observe(host);
		visIo.observe(host);

		let resizeTimer = 0;
		const onResize = () => {
			clearTimeout(resizeTimer);
			resizeTimer = window.setTimeout(() => {
				measure();
				const r = host.getBoundingClientRect();
				stage?.resize(r.width, r.height, window.devicePixelRatio || 1);
				kick();
			}, 140);
		};
		const onVis = () => {
			pageShown = !document.hidden;
			if (pageShown) kick();
		};
		window.addEventListener('resize', onResize);
		document.addEventListener('visibilitychange', onVis);

		return () => {
			disposed = true;
			kick = () => {};
			clearTimeout(resizeTimer);
			nearIo.disconnect();
			visIo.disconnect();
			window.removeEventListener('resize', onResize);
			document.removeEventListener('visibilitychange', onVis);
			destroy();
		};
	});
</script>

<div class="scene {theme}" class:failed class:opened bind:this={host}>
	{#key glKey}
		<canvas class="gl" aria-hidden="true" bind:this={canvasEl}></canvas>
	{/key}
	{#if failed && fig}
		<img
			class="still"
			src={still}
			{alt}
			style:left="{fig.photo.x}px"
			style:top="{fig.photo.y}px"
			style:width="{fig.photo.w}px"
			style:height="{fig.photo.h}px"
			style:border-radius="{fig.radius}px"
			style:opacity={1 - 0.88 * sstep(0.3, 0.55, drawP)}
			decoding="async"
			loading="lazy"
		/>
	{/if}
	{#if fig}
		<svg class="overlay" viewBox="0 0 {w} {h}" width={w} height={h} aria-hidden="true">
			{#each fig.strokes as s, i (i)}
				{#if s.cls.startsWith('band')}
					<path class={s.cls} d={toD(s.pts, true)} style:opacity={sstep(s.from, s.to, drawP)} />
				{:else}
					<path
						class={s.cls}
						d={toD(s.pts, s.close)}
						pathLength="1"
						style:stroke-dashoffset={1 - frac(drawP, s.from, s.to)}
						style:opacity={drawP > s.from ? 1 : 0}
					/>
				{/if}
			{/each}
			{#each fig.marks as m, i (i)}
				<text
					x={m.x}
					y={m.y}
					text-anchor={m.anchor ?? 'start'}
					class={m.cls ?? 'note'}
					style:opacity={sstep(m.at, m.at + 0.06, drawP)}>{m.text}</text
				>
			{/each}
		</svg>
	{/if}
</div>

<style>
	.scene {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}
	.gl {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.failed .gl {
		visibility: hidden;
	}
	.still {
		position: absolute;
		object-fit: cover;
		filter: saturate(0.9);
	}
	.overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
		overflow: visible;
	}
	.overlay path {
		fill: none;
		stroke-dasharray: 1 1;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.overlay :global(path.band90) {
		fill: rgba(168, 102, 43, 0.07);
		stroke: none;
		stroke-dasharray: none;
	}
	.overlay :global(path.band50) {
		fill: rgba(168, 102, 43, 0.09);
		stroke: none;
		stroke-dasharray: none;
	}
	/* light figures on cream */
	.light :global(.ink) {
		stroke: #141412;
		stroke-width: 1.25px;
	}
	.light :global(.thin) {
		stroke: rgba(20, 20, 18, 0.62);
		stroke-width: 0.9px;
	}
	.light :global(.faint) {
		stroke: rgba(20, 20, 18, 0.28);
		stroke-width: 0.8px;
	}
	.light :global(.accent) {
		stroke: #a8662b;
		stroke-width: 1.4px;
	}
	.light :global(.cool) {
		stroke: #3f5d74;
		stroke-width: 1.25px;
	}
	.light :global(.dash) {
		stroke: rgba(20, 20, 18, 0.5);
		stroke-width: 0.9px;
	}
	/* dark (the opening) */
	.dark :global(.ink),
	.dark :global(.cream) {
		stroke: rgba(245, 241, 232, 0.92);
		stroke-width: 1px;
	}
	.dark :global(.thin) {
		stroke: rgba(245, 241, 232, 0.5);
		stroke-width: 0.8px;
	}
	.dark :global(.faint) {
		stroke: rgba(245, 241, 232, 0.22);
		stroke-width: 0.8px;
	}
	.dark :global(.accent) {
		stroke: #e0a25e;
		stroke-width: 1.2px;
	}
	.overlay text {
		font: 400 11px/1 'Red Hat Mono Variable', ui-monospace, monospace;
		letter-spacing: 0.02em;
	}
	.light text {
		fill: #4a4740;
	}
	.light :global(text.strong) {
		fill: #141412;
	}
	.light :global(text.accent-t) {
		fill: #8a5121;
	}
	.dark text {
		fill: rgba(245, 241, 232, 0.78);
	}
	@media (max-width: 640px) {
		.overlay text {
			font-size: 10px;
		}
	}
</style>
