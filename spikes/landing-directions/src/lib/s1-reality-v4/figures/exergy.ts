// Exergy: cooling towers and steam dissolve into one band of flowing dots. The band narrows as it
// goes and sheds thin branches (exergy destroyed); each dot's colour follows the quality of the
// energy where it is — deep warm at the source, amber, then a cool grey where little work is left.
import { clamp, cubic, gauss, lerp, rng, sstep, type Pt } from '../geom.js';
import type { DotOut, Figure, Mark, Stroke } from '../types.js';
import { C, dissolve, gp, isPhone, lumRank, rider, stroke, topicFrame } from './common.js';

export function exergy(w: number, h: number): Figure {
	const phone = isPhone(w);
	const F = topicFrame(w, h, 'left');
	const X = (f: number) => F.x + F.w * f;
	const Y = (f: number) => F.y + F.h * f;
	const N = 200;
	const steps = [0.26, 0.5, 0.72];
	const hw0 = F.h * (phone ? 0.16 : 0.17);
	const hw1 = F.h * 0.06;
	const width = (u: number) => {
		// narrows in soft steps where a branch leaves
		let k = 0;
		for (const s of steps) k += sstep(s - 0.05, s + 0.07, u);
		return lerp(hw0, hw1, k / steps.length) * (1 - 0.08 * u);
	};
	const quality = (u: number) => clamp(1 - 0.85 * Math.pow(u, 0.9));
	const centre: Pt[] = [];
	const hw: number[] = [];
	const q: number[] = [];
	for (let k = 0; k <= N; k++) {
		const u = k / N;
		centre.push({ x: lerp(X(-0.02), X(1.02), u), y: Y(0.36) + F.h * 0.06 * Math.sin(u * 4.2 + 0.3) + u * F.h * 0.04 });
		hw.push(width(u));
		q.push(quality(u));
	}
	// sample the centre line evenly in "width-weighted length", not in length: dots spread evenly
	// over it then fill the band at an even density, and move slower where it is wide
	const cum = [0];
	for (let k = 1; k <= N; k++) {
		const seg = Math.hypot(centre[k].x - centre[k - 1].x, centre[k].y - centre[k - 1].y);
		cum.push(cum[k - 1] + seg * (hw[k] + hw[k - 1]) * 0.5);
	}
	const mPts: Pt[] = [];
	const mHw: number[] = [];
	const mQ: number[] = [];
	let j = 1;
	for (let i = 0; i < 256; i++) {
		const target = (i / 255) * cum[N];
		while (j < N && cum[j] < target) j++;
		const t = clamp((target - cum[j - 1]) / (cum[j] - cum[j - 1] || 1));
		mPts.push({ x: lerp(centre[j - 1].x, centre[j].x, t), y: lerp(centre[j - 1].y, centre[j].y, t) });
		mHw.push(lerp(hw[j - 1], hw[j], t));
		mQ.push(lerp(q[j - 1], q[j], t));
	}
	const main = { pts: mPts, hw: mHw, q: mQ };
	const edge = (sign: number) =>
		centre.map((p, k) => {
			const a = centre[Math.max(0, k - 1)];
			const b = centre[Math.min(N, k + 1)];
			const dx = b.x - a.x;
			const dy = b.y - a.y;
			const l = Math.hypot(dx, dy) || 1;
			return { x: p.x - (dy / l) * hw[k] * sign, y: p.y + (dx / l) * hw[k] * sign };
		});
	const top = edge(-1);
	const bottom = edge(1);

	const branches: Pt[][] = steps.map((s, i) => {
		const k = Math.round(s * N);
		const p = bottom[k];
		const end = { x: p.x + F.w * (0.1 + i * 0.02), y: Y(0.95) };
		return cubic({ x: p.x - 6, y: p.y - 4 }, { x: p.x + F.w * 0.04, y: p.y + F.h * 0.12 }, { x: end.x - F.w * 0.04, y: end.y - F.h * 0.2 }, end, 80);
	});
	const branchGpu = branches.map((b, i) => gp(b, 3 + i, 0.08));

	const strokes: Stroke[] = [
		stroke(top, 'ink', 0.5, 0.68),
		stroke(bottom, 'ink', 0.52, 0.7),
		...branches.map((b, i) => stroke(b, 'thin', 0.62 + i * 0.03, 0.76 + i * 0.03))
	];
	const tp = (u: number) => top[Math.round(u * N)];
	const marks: Mark[] = [
		{ x: tp(0.06).x, y: tp(0.06).y - 16, text: 'high-grade heat', cls: 'accent-t', at: 0.72 },
		{ x: tp(0.56).x, y: tp(0.56).y - 16, text: 'quality falls →', at: 0.74, anchor: 'middle' },
		{ x: tp(0.97).x, y: tp(0.97).y - 16, text: 'low-grade', at: 0.76, anchor: 'end' },
		{ x: branches[1].at(-1)!.x + 8, y: Y(0.95) - 6, text: 'exergy destroyed', at: 0.8 },
		{ x: F.x + F.w, y: F.y + F.h + 22, text: 'illustrative', anchor: 'end', at: 0.82 }
	];

	return {
		photo: F,
		focus: { u: 0.42, v: 0.4 },
		sweep: [1, -0.3],
		radius: phone ? 18 : 24,
		cell: phone ? 3.6 : 4.2,
		dot: phone ? 0.85 : 0.92,
		ramp: ['#8c9aa5', '#d0954a', '#a23d1c'],
		paths: [main, ...branchGpu],
		strokes,
		marks,
		assign(dots) {
			const r = rng(51);
			const rank = lumRank(dots);
			return dots.map((d, i): DotOut => {
				const delay = ((d.x - F.x) / F.w) * 0.4 + r() * 0.08;
				if (rank[i] < 0.22) return dissolve(d, gauss(r) * 20, -50 - r() * 80, delay * 0.4);
				if (r() < 0.1) {
					const b = Math.floor(r() * branches.length);
					return rider(1 + b, r(), gauss(r) * 0.8, (30 + r() * 20) / (F.h * 0.8), 1.6 + r() * 1.2, C.stone, 0.75, {
						ramp: true,
						delay
					});
				}
				const s = r();
				const off = (r() * 2 - 1) * 0.94 * (0.75 + 0.25 * r());
				const bright = rank[i] > 0.78;
				return rider(0, s, off, 0.045 + r() * 0.02, bright ? 3.4 + r() : 2 + r() * 1.3, C.ochre, bright ? 1 : 0.7, {
					ramp: true,
					delay
				});
			});
		}
	};
}
