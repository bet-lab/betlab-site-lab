<script lang="ts" module>
	export const sstep = (a: number, b: number, x: number) => {
		const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
		return t * t * (3 - 2 * t);
	};
	const lin = (a: number, b: number, x: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));

	/** The choreography in screens of scroll through the pinned stage. */
	export const T = {
		turn: [0, 0.3],
		lift: [0.3, 0.85],
		toBraid: [1.3, 1.75],
		toSheet: [2.25, 2.7],
		toConverge: [3.2, 3.65],
		end: 4.2
	} as const;

	export function shapeAt(s: number) {
		return lin(T.toBraid[0], T.toBraid[1], s) + lin(T.toSheet[0], T.toSheet[1], s) + lin(T.toConverge[0], T.toConverge[1], s);
	}
</script>

<script lang="ts">
	// The D3 stage. Layers, back to front: an inline 368-byte placeholder (painted with the HTML),
	// the photograph as a plain <img> (fetchpriority high), and the WebGL canvas, which fades in over
	// the photo once it has drawn its first frame — the first GL frame is the same photo at the same
	// framing, so the fade is invisible. If WebGL, the image decode or the context fails, the photo
	// stays. A lost context is rebuilt on `webglcontextrestored` and when a hidden tab comes back.
	import { onMount, tick } from 'svelte';
	import { PHOTO, PLACEHOLDER, frame, type Frame } from './photo.js';
	import type { StreamStage } from './stream.js';

	let { s, reduced }: { s: number; reduced: boolean } = $props();

	let host: HTMLDivElement;
	let img: HTMLImageElement;
	let canvasEl: HTMLCanvasElement | undefined = $state();
	let glKey = $state(0);
	let ready = $state(false);
	let rect: Frame | null = $state(null);
	let target = 0;
	let kick: () => void = () => {};
	$effect(() => {
		target = s;
		kick();
	});

	// without GL the photo dims as the page moves on, so the lines over it stay readable
	const dimPhoto = $derived(ready ? 1 : 1 - 0.7 * sstep(0.25, 1.0, s));

	onMount(() => {
		let stage: StreamStage | null = null;
		let raf = 0;
		let disposed = false;
		let visible = true;
		let initing = false;
		let smooth = target;
		let last = performance.now();
		let t0 = performance.now();
		const flow: [number, number, number, number] = [0, 0, 0, 0];

		const measure = () => {
			const r = host.getBoundingClientRect();
			rect = frame(r.width, r.height);
			return r;
		};
		measure();
		if (reduced) return;

		let glOk = false;
		try {
			const probe = document.createElement('canvas').getContext('webgl2');
			glOk = !!probe;
			probe?.getExtension('WEBGL_lose_context')?.loseContext();
		} catch {
			glOk = false;
		}
		if (!glOk) return;

		const frameFn = (now: number) => {
			raf = 0;
			if (disposed || !stage || !visible || document.hidden) return;
			const dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			smooth += (target - smooth) * Math.min(1, dt * 5);
			const x = smooth;
			const lift = sstep(T.lift[0], T.lift[1], x);
			const shape = shapeAt(x);
			// phones have a narrow view, so the camera moves less
			const narrow = host.clientWidth < host.clientHeight * 0.9 ? 0.35 : 1;
			const amp = narrow * lift * (1 - sstep(T.toConverge[0] - 0.05, T.toConverge[1] + 0.05, x));
			const flowOn = Math.min(1, lift * 1.5);
			flow[0] += dt * 0.03 * flowOn;
			flow[1] += dt * 0.045 * flowOn;
			flow[2] += dt * 0.022 * flowOn;
			flow[3] += dt * 0.05 * flowOn;
			const zfs = [5.2, 6.4, 7.2, 6.5];
			const i = Math.min(2, Math.floor(shape));
			const zf = zfs[i] + (zfs[i + 1] - zfs[i]) * (shape - i);
			stage.render({
				time: (now - t0) / 1000,
				turn: lin(T.turn[0], T.turn[1], x),
				lift,
				shape,
				flow,
				cam: [0.7 * Math.sin(x * 1.25) * amp, 0.25 * Math.sin(x * 0.8 + 1) * amp, 0.8 * Math.sin(x * 0.95) * amp],
				yaw: 0.16 * Math.sin(x * 0.7 + 0.4) * amp,
				zf
			});
			// the photo phase is static; once the dots fly they keep moving
			const moving = Math.abs(target - smooth) > 0.0005 || lift > 0;
			if (moving) raf = requestAnimationFrame(frameFn);
		};
		kick = () => {
			if (!raf && !disposed && stage && visible && !document.hidden) {
				last = performance.now();
				raf = requestAnimationFrame(frameFn);
			}
		};

		const teardown = (loseContext: boolean) => {
			cancelAnimationFrame(raf);
			raf = 0;
			stage?.dispose(loseContext);
			stage = null;
			ready = false;
		};

		const onLost = (e: Event) => {
			e.preventDefault();
			teardown(false);
		};
		const onRestored = () => {
			init();
		};

		const init = async () => {
			if (initing || disposed) return;
			initing = true;
			try {
				if (!img.complete || !img.naturalWidth) {
					await new Promise<void>((res, rej) => {
						img.addEventListener('load', () => res(), { once: true });
						img.addEventListener('error', () => rej(new Error('photo failed')), { once: true });
					});
				}
				await img.decode();
				// GL gets its own Image of the same (cached) file: an <img> with srcset reports a
				// density-corrected naturalWidth, which breaks the texture upload
				const src = new Image();
				src.src = img.currentSrc || img.src;
				await src.decode();
				const mod = await import('./stream.js');
				if (disposed) return;
				teardown(true);
				glKey++;
				await tick();
				const cv = canvasEl;
				if (!cv) return;
				cv.addEventListener('webglcontextlost', onLost);
				cv.addEventListener('webglcontextrestored', onRestored);
				const st = new mod.StreamStage(cv);
				const r = measure();
				st.resize(r.width, r.height, window.devicePixelRatio || 1);
				st.setImage(src);
				stage = st;
				t0 = performance.now();
				smooth = target;
				last = performance.now();
				frameFn(last);
				// reveal only after the first frame is on the canvas
				requestAnimationFrame(() => {
					if (stage === st) ready = true;
				});
			} catch (err) {
				console.warn('D3: keeping the photograph (WebGL stage unavailable)', err);
				teardown(true);
			} finally {
				initing = false;
			}
		};

		const io = new IntersectionObserver((entries) => {
			visible = entries[0]?.isIntersecting ?? true;
			if (visible) kick();
		});
		io.observe(host);
		const onVis = () => {
			if (document.hidden) return;
			if (!stage || stage.isLost()) init();
			else kick();
		};
		let rt = 0;
		const onResize = () => {
			clearTimeout(rt);
			rt = window.setTimeout(() => {
				const r = measure();
				stage?.resize(r.width, r.height, window.devicePixelRatio || 1);
				kick();
			}, 140);
		};
		document.addEventListener('visibilitychange', onVis);
		window.addEventListener('resize', onResize);
		init();

		return () => {
			disposed = true;
			kick = () => {};
			clearTimeout(rt);
			io.disconnect();
			document.removeEventListener('visibilitychange', onVis);
			window.removeEventListener('resize', onResize);
			teardown(true);
		};
	});
</script>

<div class="stage" bind:this={host} aria-hidden="true">
	<div
		class="ph"
		class:framed={rect}
		style:background-image="url({PLACEHOLDER})"
		style:left={rect ? `${rect.offX}px` : undefined}
		style:top={rect ? `${rect.offY}px` : undefined}
		style:width={rect ? `${rect.dispW}px` : undefined}
		style:height={rect ? `${rect.dispH}px` : undefined}
	></div>
	<img
		bind:this={img}
		class="photo"
		class:framed={rect}
		src={PHOTO.small}
		srcset="{PHOTO.small} 1400w, {PHOTO.large} 2400w"
		sizes="108vw"
		alt=""
		fetchpriority="high"
		style:left={rect ? `${rect.offX}px` : undefined}
		style:top={rect ? `${rect.offY}px` : undefined}
		style:width={rect ? `${rect.dispW}px` : undefined}
		style:height={rect ? `${rect.dispH}px` : undefined}
		style:filter="brightness({dimPhoto})"
	/>
	{#key glKey}
		<canvas class="gl" class:ready bind:this={canvasEl}></canvas>
	{/key}
</div>

<style>
	.stage {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: #0b0e14;
	}
	.ph,
	.photo {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.ph {
		background-size: cover;
		background-position: 52% 52%;
		filter: blur(14px);
		transform: scale(1.04);
	}
	.photo {
		object-fit: cover;
		object-position: 52% 52%;
		display: block;
	}
	.ph.framed,
	.photo.framed {
		inset: auto;
		object-fit: fill;
	}
	.ph.framed {
		background-size: 100% 100%;
	}
	.gl {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		opacity: 0;
		transition: opacity 0.4s ease-out;
	}
	.gl.ready {
		opacity: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		.gl {
			display: none;
		}
	}
</style>
