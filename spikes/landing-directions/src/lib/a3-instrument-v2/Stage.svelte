<script lang="ts">
	// The fixed three.js stage. It reads the page's scene sections ([data-scene="k"]) to know where
	// each change sits, feeds the scroll position (in screens) to the engine, and in reduced motion
	// renders one still per scene instead of running.
	import { onMount } from 'svelte';
	import type { Layout, Snapshot, StageApi } from './stage.js';

	let {
		reduced,
		onsnaps,
		onmode
	}: {
		reduced: boolean;
		onsnaps?: (s: (Snapshot | null)[]) => void;
		onmode?: (m: 'webgl' | 'none') => void;
	} = $props();

	let host: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	let labelsEl: HTMLDivElement;
	const SCENES = 4;

	onMount(() => {
		let api: StageApi | null = null;
		let alive = true;
		let layout: Layout = { T: [0, 1, 2.3, 3.8], H: [1, 1.3, 1.5, 1.4] };

		const measure = () => {
			const vh = window.innerHeight || 1;
			const els = [...document.querySelectorAll<HTMLElement>('[data-scene]')].sort(
				(a, b) => Number(a.dataset.scene) - Number(b.dataset.scene)
			);
			const T: number[] = [],
				H: number[] = [];
			for (const el of els) {
				const r = el.getBoundingClientRect();
				T.push((r.top + window.scrollY) / vh);
				H.push(r.height / vh);
			}
			if (T.length === SCENES) layout = { T, H };
		};
		const push = () => api?.setScroll(window.scrollY / (window.innerHeight || 1), layout);
		const onResize = () => {
			measure();
			api?.resize();
			push();
		};
		const ro = new ResizeObserver(onResize);
		ro.observe(document.body);
		window.addEventListener('scroll', push, { passive: true });

		import('./stage.js').then(({ createStage }) => {
			if (!alive) return;
			api = createStage({ canvas, host, labels: labelsEl, reduced });
			onmode?.(api ? 'webgl' : 'none');
			if (!api) return;
			measure();
			push();
			if (reduced) {
				const phone = window.innerWidth < 720;
				const w = phone ? Math.min(560, window.innerWidth - 32) : Math.min(1100, window.innerWidth - 128);
				const h = Math.round(phone ? w * 1.05 : w * 0.56);
				onsnaps?.(Array.from({ length: SCENES }, (_, k) => api!.snapshot(k, w, h)));
			}
		});

		return () => {
			alive = false;
			ro.disconnect();
			window.removeEventListener('scroll', push);
			api?.dispose();
		};
	});
</script>

<div class="stage" class:reduced bind:this={host} data-running="false" data-mode="pending" aria-hidden="true">
	<canvas bind:this={canvas}></canvas>
	<div class="labels" bind:this={labelsEl}></div>
</div>

<style>
	.stage {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}
	.stage.reduced {
		visibility: hidden;
	}
	canvas {
		display: block;
		width: 100%;
		height: 100%;
	}
	.labels {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
</style>
