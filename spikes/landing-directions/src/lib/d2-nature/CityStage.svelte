<script lang="ts">
	// Runs the WebGL scene: entry (dark -> organic opening), scroll-driven gathering of the city
	// lights into one flow, pauses when idle, hidden or off screen, one still frame under reduced
	// motion, and a still image when WebGL is missing. three.js loads only in the browser.
	import { onMount } from 'svelte';
	import type { CityScene } from './scene.js';

	let {
		progress,
		reduced,
		onready,
		onfail
	}: {
		progress: number;
		reduced: boolean;
		onready?: () => void;
		onfail?: () => void;
	} = $props();

	let canvas: HTMLCanvasElement;
	let failed = $state(false);
	let target = 0;
	let kick: () => void = () => {};

	$effect(() => {
		target = progress;
		kick();
	});

	function webglAvailable(): boolean {
		try {
			return !!document.createElement('canvas').getContext('webgl2');
		} catch {
			return false;
		}
	}

	onMount(() => {
		let scene: CityScene | null = null;
		let raf = 0;
		let disposed = false;
		let visible = true;
		let pageShown = !document.hidden;
		let loadedAt = 0;
		let smooth = target;
		let last = performance.now();
		let drawnOnce = false;
		const motionless = reduced;

		const fail = () => {
			failed = true;
			onfail?.();
		};
		if (!webglAvailable()) {
			fail();
			return;
		}

		const openAt = (t: number) => {
			if (motionless) return 1.25;
			// 0–0.45 s dark, then a small organic opening, then the whole frame by ~3 s
			if (t < 0.45) return 0;
			if (t < 1.6) {
				const x = (t - 0.45) / 1.15;
				return 0.4 * (1 - Math.pow(1 - x, 3));
			}
			const x = Math.min(1, (t - 1.6) / 1.4);
			return 0.4 + 0.85 * (x * x * (3 - 2 * x));
		};

		/** Draws if anything changed; returns whether more frames are needed. */
		const step = (now: number): boolean => {
			if (!scene) return false;
			const dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			const t = (now - loadedAt) / 1000;
			smooth = motionless ? 0 : smooth + (target - smooth) * Math.min(1, dt * 6);
			const moving = Math.abs(target - smooth) > 0.0004;
			const opening = !motionless && t < 3.2;
			// once the lights have joined the flow they keep streaming
			const living = !motionless && smooth > 0.12;
			if (opening || moving || living || !drawnOnce) {
				scene.render({ time: t, open: openAt(t), progress: smooth });
				drawnOnce = true;
			}
			return opening || moving || living;
		};

		const loop = (now: number) => {
			raf = 0;
			if (disposed || !visible || !pageShown) return;
			if (step(now)) raf = requestAnimationFrame(loop);
		};
		kick = () => {
			if (!raf && !disposed && visible && pageShown && scene) {
				last = performance.now();
				raf = requestAnimationFrame(loop);
			}
		};

		const sizeNow = () => {
			const r = canvas.getBoundingClientRect();
			scene?.resize(r.width, r.height, window.devicePixelRatio || 1);
		};
		let resizeTimer = 0;
		const onResize = () => {
			clearTimeout(resizeTimer);
			resizeTimer = window.setTimeout(() => {
				sizeNow();
				drawnOnce = false;
				kick();
			}, 120);
		};
		const onVisibility = () => {
			pageShown = !document.hidden;
			if (pageShown) kick();
		};
		const io = new IntersectionObserver((entries) => {
			visible = entries[0]?.isIntersecting ?? true;
			if (visible) kick();
		});
		io.observe(canvas);
		window.addEventListener('resize', onResize);
		document.addEventListener('visibilitychange', onVisibility);

		(async () => {
			try {
				const mod = await import('./scene.js');
				if (disposed) return;
				scene = new mod.CityScene(canvas);
				sizeNow();
				const small = Math.min(window.innerWidth, window.innerHeight) < 700;
				await scene.load(
					small ? '/sites/betlab/d2-nature/media/copenhagen-dusk-1400.webp' : '/sites/betlab/d2-nature/media/copenhagen-dusk-2400.webp'
				);
				if (disposed) return;
				loadedAt = performance.now();
				onready?.();
				kick();
			} catch (err) {
				console.warn('direction D2: WebGL scene unavailable, showing a still image', err);
				scene?.dispose();
				scene = null;
				fail();
			}
		})();

		return () => {
			disposed = true;
			kick = () => {};
			cancelAnimationFrame(raf);
			clearTimeout(resizeTimer);
			io.disconnect();
			window.removeEventListener('resize', onResize);
			document.removeEventListener('visibilitychange', onVisibility);
			scene?.dispose();
			scene = null;
		};
	});
</script>

<canvas bind:this={canvas} class="gl" class:failed aria-hidden="true"></canvas>
{#if failed}
	<img class="still" src="/sites/betlab/d2-nature/media/copenhagen-dusk-1400.webp" alt="" decoding="async" />
{/if}

<style>
	.gl {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		background: #0a0e16;
	}
	.gl.failed {
		visibility: hidden;
	}
	.still {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 58% 50%;
	}
</style>
