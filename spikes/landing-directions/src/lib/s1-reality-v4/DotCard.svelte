<script lang="ts" module>
	export type Motif = 'grid' | 'loop' | 'wave' | 'band' | 'cycle' | 'rows' | 'fan';
</script>

<script lang="ts">
	// A card that is gathered from dots: when it comes into view, a few hundred dots fly in from a
	// loose cloud and settle on its edge and on a small motif; then the clean edge draws itself and
	// the text arrives. Canvas 2D, animates once (about 2 s), then stops. Reduced motion: settled.
	import { onMount, type Snippet } from 'svelte';
	import { rng } from './geom.js';

	let {
		motif,
		seed = 1,
		delay = 0,
		reduced,
		tone = 'ink',
		children
	}: {
		motif: Motif;
		seed?: number;
		delay?: number;
		reduced: boolean;
		tone?: 'ink' | 'ochre' | 'slate';
		children: Snippet;
	} = $props();

	let host: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	let done = $state(false);
	let started = $state(false);
	let w = $state(0);
	let h = $state(0);

	type P = { x: number; y: number };

	function motifPts(m: Motif, bx: number, by: number, bw: number, bh: number): P[] {
		const out: P[] = [];
		const X = (u: number) => bx + u * bw;
		const Y = (v: number) => by + v * bh;
		if (m === 'grid') {
			for (let j = 0; j < 5; j++)
				for (let i = 0; i < 9; i++) {
					const big = (i * 7 + j * 3) % 5 === 0;
					out.push({ x: X(i / 8), y: Y(j / 4) });
					if (big) out.push({ x: X(i / 8) + 4, y: Y(j / 4) });
				}
		} else if (m === 'loop') {
			for (let k = 0; k < 64; k++) {
				const a = (k / 64) * Math.PI * 2;
				out.push({ x: X(0.5 + 0.22 * Math.cos(a) * (bh / bw) * 2), y: Y(0.5 + 0.44 * Math.sin(a)) });
			}
			for (let k = 0; k < 30; k++) out.push({ x: X(k / 29), y: Y(0.5) });
		} else if (m === 'wave' || m === 'fan') {
			for (let k = 0; k < 70; k++) {
				const u = k / 69;
				out.push({ x: X(u), y: Y(0.5 - 0.3 * Math.sin(u * 9) * (0.7 + 0.3 * Math.cos(u * 3))) });
				if (m === 'fan' && u > 0.55) {
					const s = (u - 0.55) * 0.9;
					out.push({ x: X(u), y: Y(0.5 - 0.3 * Math.sin(u * 9) - s) });
					out.push({ x: X(u), y: Y(0.5 - 0.3 * Math.sin(u * 9) + s) });
				}
			}
		} else if (m === 'band') {
			for (let k = 0; k < 60; k++) {
				const u = k / 59;
				const hw = 0.42 - 0.3 * u;
				out.push({ x: X(u), y: Y(0.5 - hw) }, { x: X(u), y: Y(0.5 + hw) });
				if (k % 3 === 0) out.push({ x: X(u), y: Y(0.5) });
			}
		} else if (m === 'cycle') {
			const pts: P[] = [
				{ x: X(0.15), y: Y(0.1) },
				{ x: X(0.85), y: Y(0.1) },
				{ x: X(0.85), y: Y(0.9) },
				{ x: X(0.15), y: Y(0.9) }
			];
			for (let s = 0; s < 4; s++) {
				const a = pts[s];
				const b = pts[(s + 1) % 4];
				for (let k = 0; k < 18; k++) out.push({ x: a.x + ((b.x - a.x) * k) / 18, y: a.y + ((b.y - a.y) * k) / 18 });
			}
			for (let k = 0; k < 24; k++) {
				const a = (k / 24) * Math.PI * 2;
				out.push({ x: X(0.15) + Math.cos(a) * 8, y: Y(0.5) + Math.sin(a) * 8 });
			}
		} else {
			for (let j = 0; j < 4; j++) {
				for (let k = 0; k < 26; k++) out.push({ x: X(0.08 + (k / 25) * 0.72), y: Y(0.12 + j * 0.25) });
				out.push({ x: X(0.9), y: Y(0.12 + j * 0.25) }, { x: X(0.93), y: Y(0.12 + j * 0.25) - 3 });
			}
		}
		return out;
	}

	function edgePts(W: number, H: number, r: number, gap: number): P[] {
		const out: P[] = [];
		const L = 2 * (W + H - 4 * r) + 2 * Math.PI * r;
		const n = Math.round(L / gap);
		for (let k = 0; k < n; k++) {
			let d = (k / n) * L;
			const straight = [W - 2 * r, H - 2 * r];
			// walk: top, corner, right, corner, bottom, corner, left, corner
			const parts: [number, (t: number) => P][] = [
				[straight[0], (t) => ({ x: r + t, y: 0.5 })],
				[(Math.PI * r) / 2, (t) => corner(W - r, r, -Math.PI / 2 + t / r)],
				[straight[1], (t) => ({ x: W - 0.5, y: r + t })],
				[(Math.PI * r) / 2, (t) => corner(W - r, H - r, t / r)],
				[straight[0], (t) => ({ x: W - r - t, y: H - 0.5 })],
				[(Math.PI * r) / 2, (t) => corner(r, H - r, Math.PI / 2 + t / r)],
				[straight[1], (t) => ({ x: 0.5, y: H - r - t })],
				[(Math.PI * r) / 2, (t) => corner(r, r, Math.PI + t / r)]
			];
			for (const [len, f] of parts) {
				if (d <= len) {
					out.push(f(d));
					break;
				}
				d -= len;
			}
		}
		return out;
		function corner(cx: number, cy: number, a: number): P {
			return { x: cx + Math.cos(a) * (r - 0.5), y: cy + Math.sin(a) * (r - 0.5) };
		}
	}

	onMount(() => {
		const r = host.getBoundingClientRect();
		w = Math.round(r.width);
		h = Math.round(r.height);
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		canvas.width = Math.round(w * dpr);
		canvas.height = Math.round(h * dpr);
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			done = true;
			started = true;
			return;
		}
		ctx.scale(dpr, dpr);
		const rand = rng(seed * 7919);
		const radius = 20;
		const pad = 22;
		const mb = { x: pad, y: pad, w: w - pad * 2, h: Math.min(84, h * 0.32) };
		const color = tone === 'ochre' ? '#a8662b' : tone === 'slate' ? '#3f5d74' : '#141412';
		type Dot = { sx: number; sy: number; ex: number; ey: number; cx: number; cy: number; s: number; d: number; c: string; a: number };
		const dots: Dot[] = [];
		const add = (p: P, s: number, c: string, a: number, d: number) => {
			const ang = rand() * Math.PI * 2;
			const dist = 80 + rand() * Math.max(w, h) * 0.6;
			const sx = p.x + Math.cos(ang) * dist;
			const sy = p.y + Math.sin(ang) * dist * 0.6 - 40;
			dots.push({
				sx,
				sy,
				ex: p.x,
				ey: p.y,
				cx: (sx + p.x) / 2 + (rand() - 0.5) * 120,
				cy: (sy + p.y) / 2 - 30 - rand() * 60,
				s,
				d,
				c,
				a
			});
		};
		for (const p of edgePts(w, h, radius, 7)) add(p, 1.5, '#141412', 0.42, rand() * 0.35);
		for (const p of motifPts(motif, mb.x, mb.y, mb.w, mb.h)) add(p, 2.2 + rand() * 1.4, rand() < 0.3 ? '#a8662b' : color, 0.92, 0.15 + rand() * 0.35);

		const draw = (t: number) => {
			ctx.clearRect(0, 0, w, h);
			for (const d of dots) {
				const k = Math.min(1, Math.max(0, (t - d.d) / 0.95));
				const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
				if (k <= 0) continue;
				const u = 1 - e;
				const x = u * u * d.sx + 2 * u * e * d.cx + e * e * d.ex;
				const y = u * u * d.sy + 2 * u * e * d.cy + e * e * d.ey;
				const swell = 1 + Math.sin(Math.PI * e) * 1.4;
				ctx.globalAlpha = d.a * Math.min(1, k * 3) * (1 - 0.3 * Math.sin(Math.PI * e));
				ctx.fillStyle = d.c;
				ctx.beginPath();
				ctx.arc(x, y, (d.s * swell) / 2, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.globalAlpha = 1;
		};

		if (reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			draw(10);
			started = true;
			done = true;
			return;
		}
		let raf = 0;
		let t0 = 0;
		const loop = (now: number) => {
			if (!t0) t0 = now;
			const t = (now - t0) / 1000 - delay / 1000;
			draw(t);
			if (t > 0.9 && !done) done = true;
			if (t < 1.6) raf = requestAnimationFrame(loop);
		};
		const io = new IntersectionObserver(
			(e) => {
				if (e[0]?.isIntersecting && !started) {
					started = true;
					raf = requestAnimationFrame(loop);
					io.disconnect();
				}
			},
			{ threshold: 0.3 }
		);
		io.observe(host);
		return () => {
			io.disconnect();
			cancelAnimationFrame(raf);
		};
	});
</script>

<div class="card" class:started class:done bind:this={host}>
	<canvas bind:this={canvas} aria-hidden="true"></canvas>
	{#if w > 0}
		<svg class="edge" viewBox="0 0 {w} {h}" aria-hidden="true">
			<rect x="0.5" y="0.5" width={w - 1} height={h - 1} rx="20" pathLength="1" />
		</svg>
	{/if}
	<div class="body">
		{@render children()}
	</div>
</div>

<style>
	.card {
		position: relative;
		height: 100%;
		min-height: inherit;
		border-radius: 20px;
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
	.edge {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}
	.edge rect {
		fill: none;
		stroke: rgba(20, 20, 18, 0.34);
		stroke-width: 1;
		stroke-dasharray: 1 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 1.3s cubic-bezier(0.6, 0.05, 0.2, 1) 0.2s;
	}
	.done .edge rect {
		stroke-dashoffset: 0;
	}
	.body {
		position: relative;
		height: 100%;
		opacity: 0;
		transform: translateY(10px);
		transition:
			opacity 0.7s ease 0.3s,
			transform 0.9s cubic-bezier(0.4, 0.25, 0.2, 1) 0.3s;
	}
	.done .body {
		opacity: 1;
		transform: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.edge rect,
		.body {
			transition: none;
		}
	}
</style>
