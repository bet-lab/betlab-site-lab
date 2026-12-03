<script lang="ts">
	// Effect 8: the green sheet breaks into square blocks that drop out, row by row from the
	// bottom, uncovering the dark title-block footer. A few blocks flash the pin colour on the way.
	let { still = false }: { still?: boolean } = $props();

	let host: HTMLElement | undefined = $state();
	let canvas: HTMLCanvasElement | undefined = $state();

	$effect(() => {
		if (!host || !canvas) return;
		const el = host;
		const cv = canvas;
		const ctx = cv.getContext('2d');
		if (!ctx) return;
		let cols = 0;
		let rows = 0;
		let size = 56;
		let seeds: Float32Array = new Float32Array(0);
		let accents: Float32Array = new Float32Array(0);
		let raf = 0;
		let lastP = -1;
		let inView = false;

		const rand = (i: number) => {
			const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
			return x - Math.floor(x);
		};
		const size_ = () => {
			const w = el.clientWidth;
			const h = el.clientHeight;
			size = w < 760 ? 30 : 56;
			const dpr = Math.min(2, devicePixelRatio || 1);
			cv.width = Math.round(w * dpr);
			cv.height = Math.round(h * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			cols = Math.ceil(w / size);
			rows = Math.ceil(h / size);
			seeds = new Float32Array(cols * rows);
			accents = new Float32Array(cols * rows);
			for (let i = 0; i < seeds.length; i++) {
				seeds[i] = rand(i);
				accents[i] = rand(i + 9999);
			}
			lastP = -1;
		};
		const draw = (p: number) => {
			const w = el.clientWidth;
			const h = el.clientHeight;
			ctx.clearRect(0, 0, w, h);
			for (let r = 0; r < rows; r++) {
				const depth = r / Math.max(1, rows - 1);
				for (let c = 0; c < cols; c++) {
					const i = r * cols + c;
					const thr = 0.08 + (1 - depth) * 0.62 + seeds[i] * 0.3;
					if (p > thr) continue;
					const near = thr - p < 0.07;
					if (near && accents[i] < 0.16) ctx.fillStyle = '#ff8a4c';
					else if (near && accents[i] < 0.42) ctx.fillStyle = '#1d6655';
					else ctx.fillStyle = '#0f4a3c';
					ctx.fillRect(c * size, r * size, size + 0.5, size + 0.5);
				}
			}
		};
		const progress = () => {
			const b = el.getBoundingClientRect();
			const vh = innerHeight;
			return Math.min(1.2, Math.max(0, (vh - b.top) / (b.height + vh * 0.35)));
		};
		const tick = () => {
			raf = 0;
			const p = still ? 0.42 : progress();
			if (Math.abs(p - lastP) < 0.002) return;
			lastP = p;
			draw(p);
		};
		const req = () => {
			if (inView && !raf) raf = requestAnimationFrame(tick);
		};
		size_();
		const ro = new ResizeObserver(() => {
			size_();
			req();
		});
		ro.observe(el);
		const io = new IntersectionObserver(([e]) => {
			inView = e.isIntersecting;
			req();
		});
		io.observe(el);
		addEventListener('scroll', req, { passive: true });
		inView = true;
		req();
		return () => {
			if (raf) cancelAnimationFrame(raf);
			ro.disconnect();
			io.disconnect();
			removeEventListener('scroll', req);
			cv.width = 0;
			cv.height = 0;
		};
	});
</script>

<div class="cut" bind:this={host} aria-hidden="true">
	<canvas bind:this={canvas}></canvas>
</div>

<style>
	.cut {
		position: relative;
		height: 78svh;
		background: var(--k4-night);
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
</style>
