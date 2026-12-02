<script lang="ts">
	// The opening object: a year of synthetic hourly load as a perspective ridgeline.
	// Decorative canvas (aria-hidden); the meaning is given in text next to it.
	// Motion: rows assemble near-to-far, the perspective drifts slightly with time and pointer,
	// and the forecast band is re-issued every few seconds. Reduced motion draws one still frame.
	import type { Attachment } from 'svelte/attachments';
	import { DAYS } from './load.js';
	import { FUTURE_DAYS, RidgeScene, layoutFor, type Drift } from './ridge.js';

	let { reissueMs = 4200 }: { reissueMs?: number } = $props();

	const ridge: Attachment<HTMLDivElement> = (host) => {
		const found = host.querySelector('canvas');
		const context = found?.getContext('2d');
		if (!found || !context) return;
		const canvas: HTMLCanvasElement = found;
		const ctx: CanvasRenderingContext2D = context;
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
		let scene = new RidgeScene(layoutFor(host.clientWidth, host.clientHeight));
		let dpr = 1;
		let raf = 0;
		let running = false;
		let visible = true;
		let start = performance.now();
		let lastFrame = 0;
		let lastIssue = 0;
		let issueStart = -1;
		const drift: Drift = { dx: 0, dy: 0, persp: 0 };
		const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

		const ENTRY_DELAY = 150;
		const ENTRY_SPREAD = 1500;
		const ROW_DRAW = 650;
		const BAND_IN = ENTRY_DELAY + ENTRY_SPREAD + ROW_DRAW;
		const TOTAL = DAYS + FUTURE_DAYS;

		function size() {
			const w = host.clientWidth;
			const h = host.clientHeight;
			dpr = Math.min(2, window.devicePixelRatio || 1);
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			canvas.style.width = `${w}px`;
			canvas.style.height = `${h}px`;
			scene.setLayout(layoutFor(w, h));
		}

		function frame(now: number, still = false) {
			const t = still ? 1e9 : now - start;
			if (!still) {
				pointer.x += (pointer.tx - pointer.x) * 0.04;
				pointer.y += (pointer.ty - pointer.y) * 0.04;
				const sec = t / 1000;
				drift.dx = 9 * Math.sin(sec * 0.31) + 5 * Math.sin(sec * 0.13 + 1.7) + pointer.x * 16;
				drift.dy = 3 * Math.sin(sec * 0.23 + 0.4) + pointer.y * 7;
				drift.persp = 0.012 * Math.sin(sec * 0.17) + pointer.y * 0.01;
			} else {
				drift.dx = 0;
				drift.dy = 0;
				drift.persp = 0;
			}
			const reveal = (r: number) => {
				if (still) return 1;
				const t0 = ENTRY_DELAY + (r / TOTAL) * ENTRY_SPREAD;
				return Math.max(0, Math.min(1, (t - t0) / ROW_DRAW));
			};
			let bandAlpha = still ? 1 : Math.max(0, Math.min(1, (t - BAND_IN) / 700));
			if (!still && t > BAND_IN + 700) {
				if (issueStart < 0 && now - lastIssue > reissueMs) {
					scene.reissue();
					issueStart = now;
				}
				if (issueStart >= 0) {
					const k = Math.min(1, (now - issueStart) / 1100);
					scene.blend(k);
					if (k >= 1) {
						issueStart = -1;
						lastIssue = now;
					}
				}
			}
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			scene.draw(ctx, drift, reveal, bandAlpha);
		}

		function loop(now: number) {
			raf = requestAnimationFrame(loop);
			const t = now - start;
			// full rate while assembling, ~30 fps for the slow drift afterwards
			if (t > BAND_IN + 800 && now - lastFrame < 31) return;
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
		else {
			lastIssue = performance.now();
			play();
		}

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
				start = performance.now() - 1e6;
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
			// drop the backing store so the canvas memory is released promptly
			canvas.width = 0;
			canvas.height = 0;
			scene = null as unknown as RidgeScene;
		};
	};
</script>

<div class="ridge" {@attach ridge}>
	<canvas aria-hidden="true"></canvas>
</div>

<style>
	.ridge {
		position: absolute;
		inset: 0;
	}
	canvas {
		display: block;
	}
</style>
