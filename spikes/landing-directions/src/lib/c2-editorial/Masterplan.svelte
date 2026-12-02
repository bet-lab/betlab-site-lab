<script lang="ts">
	// The opening object: a synthetic district masterplan in perspective. Decorative canvas
	// (aria-hidden); the meaning is given in text next to it. Motion: the plan draws outward from
	// the energy centre, pulses run along the network, buildings lift small forecasts in turn, and
	// the view drifts a little with time and pointer. Reduced motion draws one still frame.
	import type { Attachment } from 'svelte/attachments';
	import { MasterplanScene, cameraFor, type Drift } from './scene.js';

	let { look = 'solid' }: { look?: 'solid' | 'hatch' } = $props();

	const plan: Attachment<HTMLDivElement> = (host) => {
		const found = host.querySelector('canvas');
		const context = found?.getContext('2d');
		if (!found || !context) return;
		const canvas: HTMLCanvasElement = found;
		const ctx: CanvasRenderingContext2D = context;
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
		let scene = new MasterplanScene(cameraFor(host.clientWidth, host.clientHeight));
		scene.look = look;
		let dpr = 1;
		let raf = 0;
		let running = false;
		let visible = true;
		let start = performance.now();
		let lastFrame = 0;
		const drift: Drift = { yaw: 0, pitch: 0, pan: 0 };
		const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
		const ENTRY = 2200; // plan fully drawn
		const GLYPHS_FROM = 2000;

		function size() {
			const w = host.clientWidth;
			const h = host.clientHeight;
			dpr = Math.min(2, window.devicePixelRatio || 1);
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			canvas.style.width = `${w}px`;
			canvas.style.height = `${h}px`;
			scene.setCamera(cameraFor(w, h));
			scene.setHatch(ctx, dpr);
		}

		function frame(now: number, still = false) {
			const t = still ? 1e9 : now - start;
			if (still) {
				drift.yaw = 0;
				drift.pitch = 0;
				drift.pan = 0;
			} else {
				pointer.x += (pointer.tx - pointer.x) * 0.04;
				pointer.y += (pointer.ty - pointer.y) * 0.04;
				const s = t / 1000;
				drift.yaw = 0.012 * Math.sin(s * 0.11) + pointer.x * 0.02;
				drift.pitch = 0.006 * Math.sin(s * 0.17 + 1) + pointer.y * 0.012;
				drift.pan = 0.02 * Math.sin(s * 0.07 + 2);
			}
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			scene.draw(ctx, t, drift, still ? 0 : t - GLYPHS_FROM, still);
		}

		function loop(now: number) {
			raf = requestAnimationFrame(loop);
			// full rate while the plan draws itself, ~30 fps for drift and pulses afterwards
			if (now - start > ENTRY && now - lastFrame < 31) return;
			lastFrame = now;
			frame(now);
		}
		function play() {
			if (running || reduce.matches || !visible || document.hidden) return;
			running = true;
			raf = requestAnimationFrame(loop);
		}
		function pause() {
			running = false;
			cancelAnimationFrame(raf);
		}
		function still() {
			pause();
			frame(performance.now(), true);
		}

		size();
		if (reduce.matches) still();
		else play();

		const ro = new ResizeObserver(() => {
			size();
			if (reduce.matches || !running) frame(performance.now(), reduce.matches);
		});
		ro.observe(host);
		const io = new IntersectionObserver((entries) => {
			visible = entries.some((e) => e.isIntersecting);
			if (visible) play();
			else pause();
		});
		io.observe(host);
		const onVis = () => (document.hidden ? pause() : play());
		document.addEventListener('visibilitychange', onVis);
		const onMotion = () => {
			if (reduce.matches) still();
			else {
				start = performance.now() - ENTRY;
				play();
			}
		};
		reduce.addEventListener('change', onMotion);
		const onPointer = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			pointer.tx = e.clientX / window.innerWidth - 0.5;
			pointer.ty = e.clientY / window.innerHeight - 0.5;
		};
		window.addEventListener('pointermove', onPointer, { passive: true });

		return () => {
			pause();
			ro.disconnect();
			io.disconnect();
			document.removeEventListener('visibilitychange', onVis);
			reduce.removeEventListener('change', onMotion);
			window.removeEventListener('pointermove', onPointer);
			canvas.width = 0;
			canvas.height = 0;
			scene = null as unknown as MasterplanScene;
		};
	};
</script>

<div class="plan" {@attach plan}>
	<canvas aria-hidden="true"></canvas>
</div>

<style>
	.plan {
		position: absolute;
		inset: 0;
	}
	canvas {
		display: block;
	}
</style>
