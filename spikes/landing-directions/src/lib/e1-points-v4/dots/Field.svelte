<script lang="ts">
	// Holds a picture made of dots (field.ts) in the page: draws it while it is in sight, stops while it is not, keeps
	// its size, and starts again after the browser has taken the graphics away. Its clock runs only while it is seen.
	// A reader who asked for less motion gets one drawing, at `still` seconds, and a new one when the page asks (`wake`).
	import { onMount } from 'svelte';
	import { watchRatio } from '../engine/ratio.js';
	import { Field, type FieldSpec } from './field.js';

	let {
		spec,
		still = 0,
		live = true,
		step,
		ready,
		class: name = ''
	}: {
		spec: FieldSpec;
		/** the moment a reader who asked for less motion is shown (s) */
		still?: number;
		/** false: drawn only when asked (`wake`), for a picture that rests between changes */
		live?: boolean;
		/** called before every drawing with the clock and the time since the last one (s); true asks for another drawing,
		 *  'same' says nothing has changed: the picture is left as it was drawn, and asked about again a frame later */
		step?: (time: number, dt: number, calm: boolean) => boolean | 'same' | void;
		/** called once the picture can be drawn, with what the page may do with it; with null when it cannot be, and when
		 *  the browser has taken the graphics away (it is called with a picture again once they are back) */
		ready?: (field: Field | null, wake: () => void) => void;
		class?: string;
	} = $props();

	let box = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	let failed = $state(false);

	onMount(() => {
		if (!box || !canvas) return;
		const el = canvas, holder = box;
		const calm = matchMedia('(prefers-reduced-motion: reduce)');
		let field: Field | null = null;
		let frame = 0, clock = 0, last = 0, seen = false, asked = true;

		const tick = (now: number) => {
			frame = 0;
			const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
			last = now;
			if (!calm.matches) clock += dt;
			const time = calm.matches ? still : clock;
			const said = step?.(time, dt, calm.matches), more = said === true;
			if (said !== 'same') field?.draw(time);
			asked = more;
			if (more || (live && !calm.matches)) next();
			else last = 0;
		};
		const next = () => {
			if (!frame && field && seen && !document.hidden) frame = requestAnimationFrame(tick);
		};
		const rest = () => {
			cancelAnimationFrame(frame);
			frame = 0;
			last = 0;
		};
		const wake = () => {
			asked = true;
			next();
		};
		const start = () => {
			try {
				field = new Field(el, spec);
				field.size(holder.clientWidth, holder.clientHeight);
				failed = false;
			} catch (e) {
				if (import.meta.env.DEV) console.error(e);
				field = null;
				failed = true;
			}
			ready?.(field, wake);
			wake();
		};
		const lost = (e: Event) => {
			e.preventDefault();
			rest();
			field = null;
			failed = true;
			ready?.(null, wake);
		};
		const fit = () => {
			field?.size(holder.clientWidth, holder.clientHeight);
			// drawn at once: a canvas that was given a new size is empty until it is
			if (field && seen) field.draw(calm.matches ? still : clock);
			wake();
		};
		const size = new ResizeObserver(fit);
		const sight = new IntersectionObserver(([x]) => {
			seen = x.isIntersecting;
			if (seen && (live || asked)) next();
			else if (!seen) rest();
		}, { rootMargin: '80px' });
		const shown = () => (document.hidden ? rest() : next());

		start();
		size.observe(holder);
		sight.observe(holder);
		const unwatch = watchRatio(fit);
		el.addEventListener('webglcontextlost', lost);
		el.addEventListener('webglcontextrestored', start);
		document.addEventListener('visibilitychange', shown);
		calm.addEventListener('change', wake);
		return () => {
			rest();
			size.disconnect();
			sight.disconnect();
			unwatch();
			el.removeEventListener('webglcontextlost', lost);
			el.removeEventListener('webglcontextrestored', start);
			document.removeEventListener('visibilitychange', shown);
			calm.removeEventListener('change', wake);
			field?.dispose();
			field = null;
		};
	});
</script>

<div class="field {name}" class:failed bind:this={box} aria-hidden="true" data-sky="night">
	<canvas bind:this={canvas}></canvas>
</div>

<style>
	.field {
		position: relative;
		overflow: hidden;
		background: var(--bg);
	}
	canvas {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}
	.failed canvas {
		visibility: hidden;
	}
</style>
