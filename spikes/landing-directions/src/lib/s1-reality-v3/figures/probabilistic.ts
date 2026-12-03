// Probabilistic forecasting: an office facade's lit windows fall into a forecast — observed dots on
// the left, a fan of samples that widens to the right, and the predictive distribution stacked as a
// dot histogram at the horizon. Then the median, the 50 % and 90 % bands and the density draw in.
import { clamp, fn, gauss, lerp, rng, type Pt } from '../geom.js';
import type { DotOut, Figure, Mark, Stroke } from '../types.js';
import { C, dissolve, isPhone, lumRank, settle, stroke, topicFrame } from './common.js';

export function probabilistic(w: number, h: number): Figure {
	const phone = isPhone(w);
	const F = topicFrame(w, h, 'left');
	const X = (f: number) => F.x + F.w * f;
	const Y = (f: number) => F.y + F.h * f;
	const x0 = X(0.04);
	const xn = X(phone ? 0.42 : 0.46);
	const xe = X(phone ? 0.74 : 0.78);
	const xd = X(phone ? 0.79 : 0.83);
	const amp = F.h * 0.1;
	const yc = Y(0.5);
	const med = (x: number) => {
		const u = (x - x0) / (xe - x0);
		return yc - amp * Math.sin(u * 9.4 + 0.6) * (0.8 + 0.2 * Math.sin(u * 3.1)) - amp * 0.35 * Math.sin(u * 23 + 1);
	};
	const sig = (x: number) => {
		const u = clamp((x - xn) / (xe - xn));
		return F.h * (0.012 + 0.13 * Math.pow(u, 0.85));
	};
	const medE = med(xe);
	const sigE = sig(xe);

	const strokes: Stroke[] = [];
	const band = (z: number) => fn(xn, xe, (x) => med(x) - z * sig(x), 96);
	const bandB = (z: number) => fn(xn, xe, (x) => med(x) + z * sig(x), 96);
	const fill90 = [...band(1.64), ...bandB(1.64).reverse()];
	const fill50 = [...band(0.67), ...bandB(0.67).reverse()];
	strokes.push(stroke(fill90, 'band90', 0.56, 0.66, true));
	strokes.push(stroke(fill50, 'band50', 0.6, 0.7, true));
	strokes.push(stroke(fn(x0, xn, med, 120), 'ink', 0.46, 0.6));
	strokes.push(stroke(fn(xn, xe, med, 120), 'accent', 0.58, 0.72));
	strokes.push(stroke(band(0.67), 'thin', 0.6, 0.74));
	strokes.push(stroke(bandB(0.67), 'thin', 0.6, 0.74));
	strokes.push(stroke(band(1.64), 'faint', 0.62, 0.76));
	strokes.push(stroke(bandB(1.64), 'faint', 0.62, 0.76));
	strokes.push(stroke([{ x: xn, y: Y(0.14) }, { x: xn, y: Y(0.88) }], 'dash', 0.5, 0.62));

	// stacked histogram at the horizon
	const gap = phone ? 5.5 : 7.5;
	const maxCols = Math.floor((F.x + F.w - xd - 10) / gap);
	const slots: Pt[] = [];
	const binTop = medE - sigE * 2.4;
	const bins = Math.floor((sigE * 4.8) / gap);
	const dens: Pt[] = [];
	for (let b = 0; b <= bins; b++) {
		const y = binTop + b * gap;
		const z = (y - medE) / sigE;
		const pdf = Math.exp(-0.5 * z * z);
		const n = Math.round(pdf * maxCols * 0.8);
		for (let k = 0; k < n; k++) slots.push({ x: xd + 6 + k * gap, y });
		dens.push({ x: xd + 6 + pdf * maxCols * 0.8 * gap + gap * 0.6, y });
	}
	strokes.push(stroke([{ x: xd, y: binTop - 14 }, { x: xd, y: binTop + bins * gap + 14 }], 'ink', 0.58, 0.66));
	strokes.push(stroke(smooth(dens), 'accent', 0.68, 0.8));
	strokes.push(stroke([{ x: xe, y: medE }, { x: xd, y: medE }], 'dash', 0.66, 0.7));

	const marks: Mark[] = [
		{ x: x0, y: med(x0) - 34, text: 'observed', at: 0.6 },
		{ x: xn + 8, y: Y(0.12), text: 'forecast', cls: 'accent-t', at: 0.62 },
		{ x: xe, y: bandB(1.64).at(-1)!.y + 18, text: '50 % · 90 %', anchor: 'end', at: 0.74 },
		{ x: phone ? F.x + F.w : xd + 6, y: binTop - 22, text: phone ? 'distribution' : 'predictive distribution', anchor: phone ? 'end' : 'start', at: 0.78 },
		{ x: F.x + F.w, y: F.y + F.h + 22, text: 'illustrative forecast', anchor: 'end', at: 0.8 }
	];

	const obs: Pt[] = [];
	const obsGap = phone ? 4.2 : 5;
	const r0 = rng(5);
	for (let x = x0; x <= xn; x += obsGap) obs.push({ x, y: med(x) + gauss(r0) * F.h * 0.012 });

	return {
		photo: F,
		focus: { u: 0.5, v: 0.45 },
		sweep: [0.25, 1],
		radius: phone ? 18 : 24,
		cell: phone ? 3.6 : 4.2,
		dot: phone ? 0.85 : 0.92,
		paths: [],
		strokes,
		marks,
		assign(dots) {
			const r = rng(31);
			const rank = lumRank(dots);
			const order = dots.map((_, i) => i).sort((a, b) => rank[b] - rank[a]);
			const out: DotOut[] = new Array(dots.length);
			let k = 0;
			// brightest -> histogram, then observed, then samples; the darkest fall away
			const hist = order.slice(0, slots.length);
			const histSlots = slots.slice().sort((a, b) => a.y - b.y || a.x - b.x);
			hist.sort((a, b) => dots[a].y - dots[b].y);
			hist.forEach((di, j) => {
				const s = histSlots[j];
				out[di] = settle(s.x, s.y, gap * 0.78, j % 7 === 0 ? C.ink : C.ochre, 0.95, {
					delay: 0.35 + ((s.x - xd) / (F.x + F.w - xd)) * 0.3
				});
			});
			k = hist.length;
			const obsIdx = order.slice(k, k + obs.length);
			obsIdx.sort((a, b) => dots[a].x - dots[b].x);
			obsIdx.forEach((di, j) => {
				const o = obs[j];
				out[di] = settle(o.x, o.y, 3.2, C.ink, 0.9, { delay: ((o.x - x0) / (xn - x0)) * 0.25 });
			});
			k += obs.length;
			for (; k < order.length; k++) {
				const di = order[k];
				const d = dots[di];
				const frac = (k - slots.length - obs.length) / Math.max(1, order.length - slots.length - obs.length);
				if (frac > 0.4) {
					out[di] = dissolve(d, gauss(r) * 20, 60 + r() * 80, 0.1);
					continue;
				}
				const x = lerp(xn, xe, Math.pow(r(), 0.9));
				const z = clamp(gauss(r), -2.6, 2.6);
				const y = med(x) + z * sig(x);
				const inner = Math.abs(z) < 0.67;
				out[di] = settle(x, y, inner ? 2 + r() * 0.9 : 1.5 + r() * 0.8, inner ? C.ochre : C.warm, inner ? 0.55 : 0.4, {
					delay: 0.12 + ((x - xn) / (xe - xn)) * 0.4
				});
			}
			return out;
		}
	};
}

function smooth(pts: Pt[]): Pt[] {
	const out: Pt[] = [];
	for (let i = 0; i < pts.length; i++) {
		const a = pts[Math.max(0, i - 1)];
		const b = pts[i];
		const c = pts[Math.min(pts.length - 1, i + 1)];
		out.push({ x: (a.x + 2 * b.x + c.x) / 4, y: b.y });
	}
	return out;
}
