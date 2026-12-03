<script lang="ts">
	// The fixed three.js stage. It reads the page's scene sections ([data-scene="k"]) to know where
	// each chapter sits, feeds the scroll position (in screens) to the engine, and in reduced
	// motion renders one still per chapter instead of running.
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

	onMount(() => {
		let api: StageApi | null = null;
		let alive = true;
		let layout: Layout = { T: [0, 1, 2, 3, 4, 5], H: [1, 1, 2, 2, 2, 2] };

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
			if (T.length === 6) layout = { T, H };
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
				const snaps = [0, 1, 2, 3, 4, 5].map((k) => api!.snapshot(k, w, h));
				onsnaps?.(snaps);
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
	/* Labels are created by the engine; they sit on a projected point (the reticle centre). */
	.labels :global(.lab) {
		position: absolute;
		left: 0;
		top: 0;
		opacity: 0;
		will-change: transform, opacity;
	}
	.labels :global(.ret) {
		position: absolute;
		left: -7px;
		top: -7px;
		width: 14px;
		height: 14px;
		box-sizing: border-box;
		border: 1px dashed rgba(226, 230, 233, 0.7);
		border-radius: 50%;
	}
	.labels :global(.ret::after) {
		content: '';
		position: absolute;
		left: 5px;
		top: 5px;
		width: 2px;
		height: 2px;
		border-radius: 50%;
		background: var(--a-heat);
	}
	.labels :global(.lead) {
		position: absolute;
		background: rgba(226, 230, 233, 0.35);
	}
	.labels :global(.tag) {
		position: absolute;
		padding: 3px 7px;
		font: 400 10.5px/16px var(--a-mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		white-space: nowrap;
		color: var(--a-text);
		background: rgba(5, 8, 11, 0.82);
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 4px;
	}
	.labels :global(.heat .tag) {
		color: var(--a-heat);
		border-color: rgba(255, 181, 71, 0.35);
	}
	.labels :global(.dir-u .lead) {
		left: 0;
		top: -34px;
		width: 1px;
		height: 27px;
	}
	.labels :global(.dir-u .tag) {
		left: 0;
		bottom: 34px;
		transform: translateX(-50%);
	}
	.labels :global(.dir-d .lead) {
		left: 0;
		top: 7px;
		width: 1px;
		height: 22px;
	}
	.labels :global(.dir-d .tag) {
		left: 0;
		top: 29px;
		transform: translateX(-50%);
	}
	.labels :global(.dir-r .lead) {
		left: 7px;
		top: 0;
		width: 26px;
		height: 1px;
	}
	.labels :global(.dir-r .tag) {
		left: 33px;
		top: -12px;
	}
	.labels :global(.dir-l .lead) {
		right: 7px;
		top: 0;
		width: 26px;
		height: 1px;
	}
	.labels :global(.dir-l .tag) {
		right: 33px;
		top: -12px;
	}
</style>
