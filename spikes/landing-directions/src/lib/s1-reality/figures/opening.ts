// Opening: the dusk city fills the screen as dots. Scrolling, the lights lift off (bottom rows
// first) and gather into one braided flow; thin cream threads then draw themselves through it.
import { clamp, gauss, lerp, rng, sstep, type Pt } from '../geom.js';
import type { DotOut, Figure } from '../types.js';
import { gp, isPhone, paramOn, rider, stroke } from './common.js';

const LANES = [-1, -0.72, -0.45, -0.2, 0, 0.22, 0.48, 0.74, 1];

export function opening(w: number, h: number): Figure {
	const phone = isPhone(w);
	const paths: Pt[][] = [];
	const hws: number[][] = [];
	const N = 160;
	for (let li = 0; li < LANES.length; li++) {
		const lane = LANES[li];
		const pts: Pt[] = [];
		const hw: number[] = [];
		const ph = li * 1.7;
		for (let k = 0; k <= N; k++) {
			const u = k / N;
			const c = sstep(0.06, 0.82, u);
			if (phone) {
				// a plume rising from behind the sentence to one thread at the top
				const spread = lerp(w * 0.46, w * 0.016, c);
				const wave = w * 0.08 * Math.sin(u * 5.0 + 0.4) * (1 - 0.6 * c);
				const sway = Math.sin(u * 9 + ph) * spread * 0.2 * (1 - c);
				pts.push({ x: w * 0.5 + wave + lane * spread + sway, y: lerp(h * 1.06, -h * 0.06, u) });
				hw.push(spread * 0.32 + 2);
			} else {
				const spread = lerp(h * 0.27, h * 0.012, c);
				const wave = h * 0.07 * Math.sin(u * 5.03 + 0.4) * (1 - 0.55 * c);
				const sway = Math.sin(u * 9 + ph) * spread * 0.22 * (1 - c);
				pts.push({ x: lerp(-w * 0.06, w * 1.06, u), y: h * 0.5 + wave + lane * spread + sway });
				hw.push(spread * 0.3 + 2);
			}
		}
		paths.push(pts);
		hws.push(hw);
	}
	const gpu = paths.map((p, i) => gp(p, resampleArr(hws[i])));

	return {
		photo: { x: 0, y: 0, w, h },
		focus: phone ? { u: 0.6, v: 0.5 } : { u: 0.52, v: 0.52 },
		sweep: [0, -1],
		radius: 0,
		cell: phone ? 4.0 : 4.4,
		dot: phone ? 0.85 : 0.92,
		paths: gpu,
		strokes: paths.map((p, i) =>
			stroke(p, i === 4 ? 'cream' : 'thin', 0.56 + Math.abs(i - 4) * 0.025, 0.84 + Math.abs(i - 4) * 0.015)
		),
		marks: [],
		assign(dots) {
			const r = rng(11);
			return dots.map((d): DotOut => {
				const lit = sstep(0.32, 0.74, d.lum) * lerp(0.45, 1, clamp(d.warm * 2.5 + 0.25));
				// the lane on this dot's side of the flow
				const across = phone ? (d.x - w * 0.5) / (w * 0.46) : (d.y - h * 0.5) / (h * 0.27);
				const side = clamp(across + (r() - 0.5) * 0.9, -1, 1);
				let li = 0;
				let best = 9;
				LANES.forEach((l, i) => {
					const dd = Math.abs(l - side);
					if (dd < best) {
						best = dd;
						li = i;
					}
				});
				const s = paramOn(paths[li], d.x, d.y) * 0.9 + r() * 0.1;
				const spark = lit > 0.35;
				const lum = Math.max(0.12, d.lum);
				const k = lerp(0.45, 1.0, lit) / lum;
				const col: [number, number, number] = [
					Math.min(1, d.c[0] * k),
					Math.min(1, d.c[1] * k),
					Math.min(1, d.c[2] * k)
				];
				const len = phone ? h * 1.12 : w * 1.12;
				const speed = (26 + 46 * r()) / len;
				// bottom rows leave first, like a front rising through the city
				const delay = (phone ? 1 - d.y / h : 1 - d.y / h) * 0.75;
				if (spark) {
					return rider(li, s, gauss(r) * 0.06, speed, lerp(2.8, 4.6, lit) * (0.85 + 0.4 * r()), col, 1, {
						delay
					});
				}
				return rider(li, s, clamp(gauss(r) * 0.55, -2.4, 2.4), speed, 1.5 + r() * 0.9, col, 0.5, {
					delay
				});
			});
		}
	};
}

function resampleArr(a: number[]): number[] {
	const out: number[] = [];
	for (let i = 0; i < 256; i++) {
		const f = (i / 255) * (a.length - 1);
		const k = Math.min(a.length - 2, Math.floor(f));
		out.push(lerp(a[k], a[k + 1], f - k));
	}
	return out;
}
