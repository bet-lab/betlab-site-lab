<script lang="ts">
	// The papers chapter's round window: it shows the scene of the active paper's theme, already
	// read the way that theme reads it. A new theme opens as an iris from the centre.
	import { onMount } from 'svelte';
	import { drawScene, sharedTexture, webglAvailable } from './gl.js';
	import { cover, ease, tick } from './geom.js';
	import type { SceneConfig } from './types.js';
	import type { TopicId } from '#lib/content.js';

	let {
		topic,
		scenes,
		reduced = false
	}: { topic: TopicId; scenes: Record<TopicId, SceneConfig>; reduced?: boolean } = $props();

	let box: HTMLDivElement;
	let canvasEl: HTMLCanvasElement;
	let ready = $state(false);
	let gl = $state(true);
	const ids: TopicId[] = ['network', 'probabilistic', 'ml', 'exergy'];
	let goFn: ((t: TopicId) => void) | null = null;

	onMount(() => {
		if (!webglAvailable()) {
			gl = false;
			return;
		}
		let r: CanvasRenderingContext2D | null = null;
		const tex: Partial<Record<TopicId, number>> = {};
		let shown: TopicId = topic;
		let next: TopicId | null = null;
		let t0 = 0;
		let stop: (() => void) | null = null;
		let size = 1;

		const draw = (iris: number) => {
			if (!r) return;
			const a = tex[shown];
			if (a === undefined) return;
			const sa = scenes[shown];
			const pane = {
				x: 0,
				y: 0,
				w: size,
				h: size,
				cover: cover(size, size, sa.photo.aspect, sa.focus.u, sa.focus.v),
				mode: sa.mode,
				lenses: [],
				tex: a,
				full: true,
				second: null as null | { tex: number; cover: ReturnType<typeof cover>; mode: SceneConfig['mode']; iris: number }
			};
			if (next && tex[next] !== undefined) {
				const sb = scenes[next];
				pane.second = {
					tex: tex[next]!,
					cover: cover(size, size, sb.photo.aspect, sb.focus.u, sb.focus.v),
					mode: sb.mode,
					iris
				};
			}
			drawScene(r, [pane], size, size, window.devicePixelRatio || 1);
		};

		const step = (time: number) => {
			if (!next) {
				stop?.();
				stop = null;
				return;
			}
			const k = ease(Math.min(1, (time - t0) / 0.75));
			draw(k * size * 0.72);
			if (k >= 1) {
				shown = next;
				next = null;
				draw(-1);
			}
		};

		const go = (to: TopicId) => {
			if (to === shown && !next) return;
			if (reduced || !r) {
				shown = to;
				next = null;
				draw(-1);
				return;
			}
			if (next) shown = next;
			next = to;
			t0 = performance.now() / 1000;
			if (!stop) stop = tick((t) => step(t));
		};

		const build = async () => {
			try {
				r = canvasEl.getContext('2d', { alpha: false });
				size = box.getBoundingClientRect().width;
				const idx = await Promise.all(ids.map((id) => sharedTexture(scenes[id].photo.small)));
				if (!r) return;
				ids.forEach((id, i) => (tex[id] = idx[i]));
				ready = true;
				draw(-1);
			} catch {
				gl = false;
			}
		};
		const teardown = () => {
			stop?.();
			stop = null;
			r = null;
			if (canvasEl) {
				canvasEl.width = 1;
				canvasEl.height = 1;
			}
			ready = false;
		};

		const io = new IntersectionObserver(
			(es) => {
				for (const e of es) {
					if (e.isIntersecting) {
						if (!r) build();
					} else teardown();
				}
			},
			{ rootMargin: '80% 0px 80% 0px' }
		);
		io.observe(box);
		const ro = new ResizeObserver(() => {
			size = box.getBoundingClientRect().width;
			draw(-1);
		});
		ro.observe(box);

		goFn = go;

		return () => {
			io.disconnect();
			ro.disconnect();
			teardown();
		};
	});

	$effect(() => {
		const t = topic;
		goFn?.(t);
	});

	const fallback = $derived(scenes[topic].photo.small);
</script>

<div class="window" bind:this={box} role="img" aria-label="{scenes[topic].photo.alt}, read as {scenes[topic].mode}">
	{#if !gl}
		<img src={fallback} alt="" />
	{/if}
	<canvas class="scene" class:ready bind:this={canvasEl} aria-hidden="true"></canvas>
</div>

<style>
	.window {
		position: relative;
		width: 100%;
		aspect-ratio: 1;
		border-radius: 50%;
		overflow: hidden;
		background: #1a1b1c;
	}
	.scene {
		position: absolute;
		inset: 0;
		opacity: 0;
		transition: opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.scene.ready {
		opacity: 1;
	}
	.scene,
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
