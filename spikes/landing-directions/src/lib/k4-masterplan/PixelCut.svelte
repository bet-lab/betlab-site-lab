<script lang="ts">
	// Effect 8: while the dark title-block footer rises over the last screen of the stage, the
	// drawing just above its edge breaks into square blocks that go dark, so the footer seems to
	// eat into the sheet block by block. A few blocks flash the pin colour or a lighter green.
	// `p` runs 0 → 1 as the footer edge travels from the bottom of the screen to the top.
	let { p = 0 }: { p?: number } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let grid = $state({ cols: 0, rows: 0, size: 56, w: 0, h: 0 });
	let seeds = new Float32Array(0);
	let accents = new Float32Array(0);

	const rand = (i: number) => {
		const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
		return x - Math.floor(x);
	};

	// size the canvas with its box
	$effect(() => {
		if (!canvas) return;
		const cv = canvas;
		const resize = () => {
			const w = cv.clientWidth;
			const h = cv.clientHeight;
			const size = w < 760 ? 32 : 56;
			const dpr = Math.min(2, devicePixelRatio || 1);
			cv.width = Math.round(w * dpr);
			cv.height = Math.round(h * dpr);
			const cols = Math.ceil(w / size);
			const rows = Math.ceil(h / size);
			seeds = new Float32Array(cols * rows);
			accents = new Float32Array(cols * rows);
			for (let i = 0; i < seeds.length; i++) {
				seeds[i] = rand(i);
				accents[i] = rand(i + 9999);
			}
			grid = { cols, rows, size, w, h };
		};
		resize();
		const ro = new ResizeObserver(resize);
		ro.observe(cv);
		return () => {
			ro.disconnect();
			cv.width = 0;
			cv.height = 0;
		};
	});

	// draw whenever the progress or the grid changes
	$effect(() => {
		const ctx = canvas?.getContext('2d');
		const g = grid;
		const q = p;
		if (!ctx || !canvas || !g.cols) return;
		const dpr = canvas.width / Math.max(1, g.w);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, g.w, g.h);
		if (q <= 0) return;
		for (let r = 0; r < g.rows; r++) {
			const depth = r / Math.max(1, g.rows - 1);
			for (let c = 0; c < g.cols; c++) {
				const i = r * g.cols + c;
				const thr = 1 - depth - 0.32 + seeds[i] * 0.3;
				const lead = thr - q;
				if (lead > 0.07) continue;
				if (lead > 0) {
					if (accents[i] < 0.16) ctx.fillStyle = '#ff8a4c';
					else if (accents[i] < 0.42) ctx.fillStyle = '#1d6655';
					else continue;
				} else ctx.fillStyle = '#0b1411';
				ctx.fillRect(c * g.size, r * g.size, g.size + 0.5, g.size + 0.5);
			}
		}
	});
</script>

<canvas class="cut" class:on={p > 0} bind:this={canvas} aria-hidden="true"></canvas>

<style>
	.cut {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		visibility: hidden;
	}
	.cut.on {
		visibility: visible;
	}
</style>
