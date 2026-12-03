<script lang="ts">
	// The fixed field: one canvas over the whole viewport holding the bundle of lines. Sections
	// marked `data-f="<formation>"` drive it: as a section's top crosses 75% → 30% of the viewport
	// the bundle rearranges into that section's formation; while the section stays, its hold
	// progress (0 → 1) drives the formation's own change (fan opens, strands peel, forecast draws).
	// Decorative (aria-hidden); every section says the same thing in text.
	import type { Attachment } from 'svelte/attachments';
	import { Engine, type FrameState } from './engine.js';
	import { FORMATIONS, boxFor, build } from './formations.js';

	const MORPH_FROM = 0.75;
	const MORPH_TO = 0.3;

	const field: Attachment<HTMLDivElement> = (host) => {
		const found = host.querySelector('canvas');
		const context = found?.getContext('2d');
		const stage = host.querySelector<HTMLElement>('.stage');
		if (!found || !context) return;
		// reduced motion: the field is hidden and each section shows its own still plate
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const canvas: HTMLCanvasElement = found;
		const engine = new Engine(context);
		let W = 0;
		let H = 0;
		let dpr = 1;
		let compact = false;
		let tops: number[] = [];
		let docH = 0;
		let ys = window.scrollY;
		let raf = 0;
		let last = 0;
		let lastDraw = 0;
		const born = performance.now();
		let hidden = document.hidden;

		function measure() {
			const els = Array.from(document.querySelectorAll<HTMLElement>('[data-f]'));
			tops = new Array(FORMATIONS).fill(Infinity);
			for (const el of els) {
				const k = Number(el.dataset.f);
				const top = el.getBoundingClientRect().top + window.scrollY;
				if (k >= 0 && k < FORMATIONS) tops[k] = Math.min(tops[k], top);
			}
			docH = document.documentElement.scrollHeight;
		}

		function size() {
			W = window.innerWidth;
			H = window.innerHeight;
			dpr = Math.min(2, window.devicePixelRatio || 1);
			compact = W < 700;
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			canvas.style.width = `${W}px`;
			canvas.style.height = `${H}px`;
			engine.forms = Array.from({ length: FORMATIONS }, (_, k) => build(k, boxFor(k, W, H), compact));
			measure();
		}

		function state(y: number, now: number): FrameState {
			const base = { time: now, since: now - born, compact, live: true };
			let k = 0;
			for (let s = 1; s < FORMATIONS; s++) if (y >= tops[s] - MORPH_FROM * H) k = s;
			const hold = (s: number) => {
				const start = s === 0 ? 0 : tops[s] - MORPH_TO * H;
				const end = s + 1 < FORMATIONS ? tops[s + 1] - MORPH_FROM * H : docH - H;
				return end > start ? Math.min(1, Math.max(0, (y - start) / (end - start))) : 1;
			};
			if (k > 0 && y < tops[k] - MORPH_TO * H) {
				const t = (y - (tops[k] - MORPH_FROM * H)) / ((MORPH_FROM - MORPH_TO) * H);
				return { ...base, k: k - 1, t: Math.min(1, Math.max(0, t)), pA: 1, pB: 0 };
			}
			return { ...base, k, t: 0, pA: hold(k), pB: 0 };
		}

		function frame(now: number) {
			raf = requestAnimationFrame(frame);
			if (hidden) return;
			const dt = Math.min(64, now - (last || now));
			last = now;
			const y = window.scrollY;
			const moving = Math.abs(y - ys) > 0.25;
			ys = moving ? ys + (y - ys) * (1 - Math.exp(-dt / 90)) : y;
			const entering = now - born < 2700;
			// idle: 30 fps is enough for the slow drift and the pulses
			if (!moving && !entering && now - lastDraw < 32) return;
			lastDraw = now;
			const st = state(ys, now);
			engine.draw(st, W, H, dpr);
			if (stage) {
				const f = st.k + st.t;
				stage.style.opacity = String(Math.min(1, Math.max(0, f * 1.6 - 0.2)));
			}
		}

		const onResize = () => size();
		const onVis = () => {
			hidden = document.hidden;
		};
		const ro = new ResizeObserver(() => measure());
		ro.observe(document.body);
		window.addEventListener('resize', onResize);
		document.addEventListener('visibilitychange', onVis);
		size();
		document.fonts?.ready.then(() => measure());
		raf = requestAnimationFrame(frame);

		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
			window.removeEventListener('resize', onResize);
			document.removeEventListener('visibilitychange', onVis);
			canvas.width = 0;
			canvas.height = 0;
		};
	};
</script>

<div class="field" aria-hidden="true" {@attach field}>
	<div class="stage"></div>
	<canvas></canvas>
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
		display: block;
	}
	.stage {
		display: none;
	}
	/* phones: the drawing owns the top of the screen; text scrolls underneath it */
	@media (max-width: 699px) {
		.field {
			z-index: 2;
		}
		.stage {
			display: block;
			position: absolute;
			inset: 0 0 auto 0;
			height: calc(44svh + 44px);
			background: linear-gradient(#edeeec 0, #edeeec calc(100% - 14px), rgba(237, 238, 236, 0) 100%);
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.field {
			display: none;
		}
	}
</style>
