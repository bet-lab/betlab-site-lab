// Canvas 2D stills for reduced motion and for browsers without WebGL2: the same photo dots and
// the same settled formations, drawn once per chapter.
import { GRID_STRIDE, type PhotoData } from './photo.js';
import type { Shape, Swarm } from './swarm.js';

const lum = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;
const sst = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** same deepening the swarm shader applies on cream */
export function deepen(r: number, g: number, b: number): [number, number, number] {
	const k = 1 - 0.36 * sst(0.42, 0.95, lum(r, g, b));
	r *= k;
	g *= k;
	b *= k;
	const l2 = lum(r, g, b);
	const c = (v: number) => Math.min(1, Math.max(0, l2 + (v - l2) * 1.3));
	return [c(r), c(g), c(b)];
}

export function prepCanvas(cv: HTMLCanvasElement, w: number, h: number) {
	const dpr = Math.min(2, window.devicePixelRatio || 1);
	cv.width = Math.round(w * dpr);
	cv.height = Math.round(h * dpr);
	const ctx = cv.getContext('2d');
	if (!ctx) return null;
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, w, h);
	return ctx;
}

/** the photo as dots on its dark ground; optionally mapped into a rounded frame */
export function drawPhoto(
	ctx: CanvasRenderingContext2D,
	d: PhotoData,
	map: [number, number, number] = [0, 0, 1],
	clip?: { x: number; y: number; w: number; h: number; r: number }
) {
	const [jx, jy, js] = map;
	ctx.save();
	if (clip) {
		ctx.beginPath();
		ctx.roundRect(clip.x, clip.y, clip.w, clip.h, clip.r);
		ctx.clip();
	}
	ctx.fillStyle = '#121722';
	if (clip) ctx.fillRect(clip.x, clip.y, clip.w, clip.h);
	else ctx.fillRect(0, 0, d.w, d.h);
	const g = d.grid;
	for (let k = 0; k < d.gridCount; k++) {
		const o = k * GRID_STRIDE;
		const x = jx + g[o] * js;
		const y = jy + g[o + 1] * js;
		const r = (g[o + 2] * Math.max(0.62, js)) / 2;
		ctx.fillStyle = `rgb(${(g[o + 3] * 255) | 0},${(g[o + 4] * 255) | 0},${(g[o + 5] * 255) | 0})`;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}

/** a settled formation, with the swarm's own colours, sizes and soft shadows */
export function drawShape(ctx: CanvasRenderingContext2D, sw: Swarm, s: Shape) {
	for (let pass = 0; pass < 2; pass++) {
		for (let i = 0; i < sw.n; i++) {
			const a = s.A[i];
			if (a < 0.02) continue;
			const size = s.S[i] * sw.size[i];
			const m = s.M[i];
			let r = sw.cr[i] + (s.R[i] - sw.cr[i]) * m;
			let g = sw.cg[i] + (s.G[i] - sw.cg[i]) * m;
			let b = sw.cb[i] + (s.B[i] - sw.cb[i]) * m;
			if (s.cream > 0.5) [r, g, b] = deepen(r, g, b);
			ctx.beginPath();
			if (pass === 0) {
				ctx.fillStyle = `rgba(16,18,22,${(0.07 * a).toFixed(3)})`;
				ctx.arc(s.X[i] + 0.6, s.Y[i] + 1.4, size * 0.8 + 0.8, 0, Math.PI * 2);
			} else {
				ctx.fillStyle = `rgba(${(r * 255) | 0},${(g * 255) | 0},${(b * 255) | 0},${a.toFixed(3)})`;
				ctx.arc(s.X[i], s.Y[i], size / 2, 0, Math.PI * 2);
			}
			ctx.fill();
		}
	}
}
