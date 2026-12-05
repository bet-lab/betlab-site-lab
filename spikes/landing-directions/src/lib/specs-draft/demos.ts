// Draft: drawing helpers for the glossary's looping demos (Demo.svelte). Pure functions, so every
// demo draws the same source picture the same way and the differences between terms stand out.
import type { Attachment } from 'svelte/attachments';

/** Runs `frame(seconds)` on every animation frame while the element is on screen. */
export function ticker(frame: (t: number) => void): Attachment<HTMLElement> {
	return (node) => {
		let raf = 0;
		let on = false;
		const t0 = performance.now();
		const step = (now: number) => {
			frame((now - t0) / 1000);
			raf = requestAnimationFrame(step);
		};
		const io = new IntersectionObserver(([e]) => {
			if (e.isIntersecting && !on) {
				on = true;
				raf = requestAnimationFrame(step);
			} else if (!e.isIntersecting && on) {
				on = false;
				cancelAnimationFrame(raf);
			}
		});
		io.observe(node);
		return () => {
			io.disconnect();
			cancelAnimationFrame(raf);
		};
	};
}

const smooth = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/**
 * A pretend scroll position over time, 0 (top) to 1 (bottom), for the scroll demos: down to 0.55,
 * a pause, down to the end, a pause, back up to 0.3 (to show what reverses), then to the top.
 */
const SCROLL: [number, number][] = [
	[0, 0],
	[1.2, 0.55],
	[2.6, 0.55],
	[3.4, 1],
	[4.0, 1],
	[5.4, 0.3],
	[6.0, 0.3],
	[7.0, 0],
	[7.6, 0]
];
export const SCROLL_PERIOD = 7.6;
export function scrollAt(t: number): number {
	const u = t % SCROLL_PERIOD;
	for (let i = 1; i < SCROLL.length; i++) {
		const [t1, p1] = SCROLL[i];
		const [t0, p0] = SCROLL[i - 1];
		if (u <= t1) return lerp(p0, p1, smooth((u - t0) / (t1 - t0 || 1)));
	}
	return 0;
}

/** The shared source picture, tone 0 (dark) to 1 (light): a lit sphere in front of a sky gradient. */
export function tone(x: number, y: number): number {
	const sky = 0.82 - 0.5 * y;
	const dx = (x - 0.4) / 0.26;
	const dy = (y - 0.52) / 0.42;
	const r2 = dx * dx + dy * dy;
	if (r2 < 1) {
		const z = Math.sqrt(1 - r2);
		const lit = Math.max(0, -0.55 * dx - 0.5 * dy + 0.67 * z);
		return 0.06 + 0.9 * lit;
	}
	const ground = y > 0.8 ? 0.25 + 0.2 * (1 - y) : sky;
	return Math.min(1, Math.max(0, ground));
}

/** Fits a canvas to its CSS size at the device pixel ratio; returns the context in CSS pixels. */
export function fit(canvas: HTMLCanvasElement): { g: CanvasRenderingContext2D; w: number; h: number } | null {
	const g = canvas.getContext('2d');
	if (!g) return null;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const dpr = Math.min(2, window.devicePixelRatio || 1);
	if (canvas.width !== Math.round(w * dpr)) {
		canvas.width = Math.round(w * dpr);
		canvas.height = Math.round(h * dpr);
	}
	g.setTransform(dpr, 0, 0, dpr, 0, 0);
	return { g, w, h };
}

/** Small seeded random, so stippling and grain look the same on every load. */
export function rng(seed: number) {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let r = Math.imul(s ^ (s >>> 15), 1 | s);
		r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
		return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
	};
}

const PAPER = '#f1ede4';
const INK = '#1d2026';

export function drawHalftone(c: HTMLCanvasElement, ink = INK, paper = PAPER) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	g.fillStyle = paper;
	g.fillRect(0, 0, w, h);
	g.fillStyle = ink;
	const cell = 7;
	for (let y = cell / 2; y < h; y += cell)
		for (let x = cell / 2; x < w; x += cell) {
			const r = (cell / 2) * 1.12 * Math.sqrt(1 - tone(x / w, y / h));
			if (r < 0.25) continue;
			g.beginPath();
			g.arc(x, y, r, 0, Math.PI * 2);
			g.fill();
		}
}

export function drawStipple(c: HTMLCanvasElement) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	g.fillStyle = PAPER;
	g.fillRect(0, 0, w, h);
	g.fillStyle = INK;
	const rand = rng(7);
	const n = Math.round(w * h * 0.32);
	for (let i = 0; i < n; i++) {
		const x = rand() * w;
		const y = rand() * h;
		if (rand() > Math.pow(1 - tone(x / w, y / h), 1.3) * 0.55) continue;
		g.beginPath();
		g.arc(x, y, 0.95, 0, Math.PI * 2);
		g.fill();
	}
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function drawDither(c: HTMLCanvasElement) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	g.fillStyle = PAPER;
	g.fillRect(0, 0, w, h);
	g.fillStyle = INK;
	const px = 3;
	for (let j = 0; j * px < h; j++)
		for (let i = 0; i * px < w; i++) {
			const v = tone((i * px) / w, (j * px) / h);
			if (v < (BAYER[(j % 4) * 4 + (i % 4)] + 0.5) / 16) g.fillRect(i * px, j * px, px, px);
		}
}

const hex = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
export function drawDuotone(c: HTMLCanvasElement, dark = '#1b2a5c', light = '#f2b45a') {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	const a = hex(dark);
	const b = hex(light);
	const px = 2;
	for (let j = 0; j * px < h; j++)
		for (let i = 0; i * px < w; i++) {
			const v = tone((i * px) / w, (j * px) / h);
			g.fillStyle = `rgb(${a.map((x, k) => Math.round(lerp(x, b[k], v))).join(' ')})`;
			g.fillRect(i * px, j * px, px, px);
		}
}

/** A smooth grey render of the source with fresh film grain on top. */
export function drawGrain(c: HTMLCanvasElement, seed: number) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	const px = 2;
	const rand = rng(seed);
	for (let j = 0; j * px < h; j++)
		for (let i = 0; i * px < w; i++) {
			const v = tone((i * px) / w, (j * px) / h) * 225 + 20 + (rand() - 0.5) * 46;
			const k = Math.max(0, Math.min(255, Math.round(v)));
			g.fillStyle = `rgb(${k} ${k} ${k})`;
			g.fillRect(i * px, j * px, px, px);
		}
}

export type Particle = { x: number; y: number; vx: number; vy: number };

/** A direction at every point, from a few layered sines — a stand-in for noise. */
export function fieldAngle(x: number, y: number, t: number): number {
	return (
		Math.sin(x * 3.1 + t * 0.3) * 1.2 + Math.cos(y * 4.3 - t * 0.2) * 1.1 + Math.sin((x + y) * 2.2) * 0.7
	);
}

export function seedParticles(n: number, seed = 3): Particle[] {
	const rand = rng(seed);
	return Array.from({ length: n }, () => ({ x: rand(), y: rand(), vx: 0, vy: 0 }));
}

/** Particle system: points drift on the field and wrap around; drawn as dots. */
export function stepParticles(c: HTMLCanvasElement, ps: Particle[], t: number, trails: boolean) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	if (trails) {
		g.fillStyle = 'rgb(16 20 26 / 0.09)';
		g.fillRect(0, 0, w, h);
	} else {
		g.fillStyle = '#10141a';
		g.fillRect(0, 0, w, h);
	}
	g.fillStyle = trails ? 'rgb(150 205 255 / 0.85)' : 'rgb(235 240 246 / 0.9)';
	for (const p of ps) {
		const a = fieldAngle(p.x, p.y, t);
		p.vx = lerp(p.vx, Math.cos(a) * 0.0016, 0.08);
		p.vy = lerp(p.vy, Math.sin(a) * 0.0016, 0.08);
		p.x = (p.x + p.vx + 1) % 1;
		p.y = (p.y + p.vy + 1) % 1;
		g.fillRect(p.x * w, p.y * h, trails ? 1.2 : 1.6, trails ? 1.2 : 1.6);
	}
}

/** Gradient (luma) wipe: each cell changes scene when a moving threshold passes its map value. */
export function drawGradientWipe(c: HTMLCanvasElement, t: number) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	const u = (t % 5) / 5;
	// Threshold: up 0→1 in the first half, back down in the second, with holds at the ends.
	const k = u < 0.5 ? smooth(Math.min(1, Math.max(0, (u - 0.08) / 0.34))) : 1 - smooth(Math.min(1, Math.max(0, (u - 0.58) / 0.34)));
	const px = 4;
	for (let j = 0; j * px < h; j++)
		for (let i = 0; i * px < w; i++) {
			const x = (i * px) / w;
			const y = (j * px) / h;
			// The map: far (top) first, with a soft cloud-like wobble.
			const m = Math.min(1, Math.max(0, 0.15 + 0.7 * y + 0.12 * Math.sin(x * 9 + y * 4) * Math.cos(y * 7 - x * 3)));
			const b = m < k * 1.15 - 0.05;
			const v = tone(x, y);
			if (b) {
				const q = Math.round(lerp(40, 236, v));
				g.fillStyle = `rgb(${q} ${Math.round(q * 0.92)} ${Math.round(q * 0.8)})`;
			} else {
				const q = Math.round(lerp(18, 120, 1 - v));
				g.fillStyle = `rgb(${Math.round(q * 0.6)} ${Math.round(q * 0.8)} ${q + 40})`;
			}
			g.fillRect(i * px, j * px, px, px);
		}
}
