<script lang="ts">
	// Reduced motion: a still plate of one formation, drawn once in the section's own flow
	// (no fixed field, no morph). Hidden unless the reader prefers reduced motion.
	import type { Attachment } from 'svelte/attachments';
	import { Engine } from './engine.js';
	import { build } from './formations.js';

	let { f, ratio = 0.78 }: { f: number; ratio?: number } = $props();

	const plate: Attachment<HTMLDivElement> = (host) => {
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
		const found = host.querySelector('canvas');
		const context = found?.getContext('2d');
		if (!found || !context || !reduce.matches) return;
		const canvas: HTMLCanvasElement = found;
		const engine = new Engine(context);
		const draw = () => {
			const w = host.clientWidth;
			const h = Math.round(w * ratio);
			const dpr = Math.min(2, window.devicePixelRatio || 1);
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			canvas.style.width = `${w}px`;
			canvas.style.height = `${h}px`;
			const compact = w < 520;
			engine.forms = [build(f, { x: 8, y: 30, w: w - 16, h: h - 62 }, compact)];
			engine.draw(
				{ k: 0, t: 0, pA: 1, pB: 0, time: 0, since: Infinity, compact, live: false },
				w,
				h,
				dpr
			);
		};
		const ro = new ResizeObserver(draw);
		ro.observe(host);
		document.fonts?.ready.then(draw);
		return () => {
			ro.disconnect();
			canvas.width = 0;
			canvas.height = 0;
		};
	};
</script>

<div class="plate" aria-hidden="true" {@attach plate}><canvas></canvas></div>

<style>
	.plate {
		display: none;
	}
	canvas {
		display: block;
	}
	@media (prefers-reduced-motion: reduce) {
		.plate {
			display: block;
			width: 100%;
			margin: 24px 0;
		}
	}
</style>
