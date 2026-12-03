// ML forecasting and control: the lit buttons of a control desk become two building elevations.
// Building A carries a learned pattern (a grid of dots sized by a load pattern); its brightest dots
// fly along an arc to building B, where the same pattern settles fainter and a forecast line draws.
import { clamp, cubic, fn, gauss, rng, type Pt, type Rect } from '../geom.js';
import type { DotOut, Figure, Mark, Stroke } from '../types.js';
import { C, dissolve, gp, isPhone, lumRank, rider, settle, spaced, stroke, topicFrame } from './common.js';

const pattern = (i: number, j: number, cols: number, rows: number) => {
	const u = i / (cols - 1);
	const v = j / (rows - 1);
	return clamp(0.5 + 0.32 * Math.sin(u * 6.6 + v * 1.3) + 0.22 * Math.cos(v * 5.2 - u * 2.1) - 0.1 * v);
};

export function ml(w: number, h: number): Figure {
	const phone = isPhone(w);
	const F = topicFrame(w, h, 'right');
	const X = (f: number) => F.x + F.w * f;
	const Y = (f: number) => F.y + F.h * f;
	const A: Rect = { x: X(0.04), y: Y(0.36), w: F.w * 0.28, h: F.h * 0.56 };
	const B: Rect = { x: X(0.66), y: Y(0.28), w: F.w * 0.3, h: F.h * 0.64 };
	const cols = phone ? 7 : 9;
	const rowsA = phone ? 9 : 11;
	const rowsB = phone ? 10 : 13;

	const outline = (b: Rect): Pt[] => [
		{ x: b.x, y: b.y + b.h },
		{ x: b.x, y: b.y },
		{ x: b.x + b.w, y: b.y },
		{ x: b.x + b.w, y: b.y + b.h }
	];
	const grid = (b: Rect, rows: number) => {
		const out: { x: number; y: number; v: number }[] = [];
		const px = b.w / cols;
		const py = (b.h - 10) / rows;
		for (let j = 0; j < rows; j++)
			for (let i = 0; i < cols; i++)
				out.push({ x: b.x + px * (i + 0.5), y: b.y + 8 + py * (j + 0.5), v: pattern(i, j, cols, rows) });
		return out;
	};
	const gA = grid(A, rowsA);
	const gB = grid(B, rowsB);

	// arcs from A's roof to B's roof
	const a0 = { x: A.x + A.w * 0.5, y: A.y - 10 };
	const a1 = { x: B.x + B.w * 0.5, y: B.y - 10 };
	const ctrlY = a0.y - F.h * (phone ? 0.34 : 0.27);
	const apex = 0.25 * a0.y + 0.75 * ctrlY;
	const arcs = [-1, 0, 1].map((o) =>
		cubic(
			{ x: a0.x + o * 8, y: a0.y },
			{ x: a0.x + (a1.x - a0.x) * 0.2, y: ctrlY + o * 12 },
			{ x: a0.x + (a1.x - a0.x) * 0.8, y: ctrlY + o * 12 },
			{ x: a1.x + o * 8, y: a1.y },
			120
		)
	);

	// forecast on B: the pattern's row average, drawn across the facade
	const fy = (x: number) => {
		const u = (x - B.x) / B.w;
		return B.y + B.h * (0.5 - 0.16 * Math.sin(u * 6.6 + 0.6) - 0.08 * Math.cos(u * 13));
	};
	const fx0 = B.x - B.w * 0.12;
	const fx1 = B.x + B.w * 1.06;
	const forecast = fn(fx0, fx1, fy, 120);
	const learned = fn(A.x - A.w * 0.08, A.x + A.w * 1.08, (x) => {
		const u = (x - A.x) / A.w;
		return A.y + A.h * (0.5 - 0.16 * Math.sin(u * 6.6 + 0.6) - 0.08 * Math.cos(u * 13));
	}, 120);

	const strokes: Stroke[] = [
		stroke(outline(A), 'ink', 0.5, 0.64),
		stroke(outline(B), 'ink', 0.52, 0.66),
		stroke([{ x: F.x, y: A.y + A.h }, { x: F.x + F.w, y: A.y + A.h }], 'faint', 0.48, 0.62)
	];
	for (let j = 1; j < 4; j++) {
		strokes.push(stroke([{ x: A.x, y: A.y + (A.h * j) / 4 }, { x: A.x + A.w, y: A.y + (A.h * j) / 4 }], 'faint', 0.56, 0.66));
		strokes.push(stroke([{ x: B.x, y: B.y + (B.h * j) / 4 }, { x: B.x + B.w, y: B.y + (B.h * j) / 4 }], 'faint', 0.58, 0.68));
	}
	strokes.push(stroke(arcs[1], 'accent', 0.58, 0.74));
	strokes.push(stroke(arcs[0], 'faint', 0.6, 0.76));
	strokes.push(stroke(arcs[2], 'faint', 0.6, 0.76));
	strokes.push(stroke(learned, 'thin', 0.62, 0.74));
	strokes.push(stroke(forecast, 'cool', 0.72, 0.86));

	const marks: Mark[] = [
		{ x: A.x, y: A.y + A.h + 20, text: 'BUILDING A · learned pattern', at: 0.66 },
		{ x: B.x + B.w, y: B.y + B.h + 20, text: 'BUILDING B · forecast', anchor: 'end', at: 0.76 },
		{ x: (a0.x + a1.x) / 2, y: apex + 44, text: phone ? 'transfer' : 'transfer, without sharing raw data', anchor: 'middle', cls: 'accent-t', at: 0.7 },
		{ x: F.x + F.w, y: F.y + F.h + 22, text: 'illustrative', anchor: 'end', at: 0.82 }
	];

	const gpu = arcs.map((a) => gp(a, 1, 0));
	const forecastDots = spaced(forecast, phone ? 4.5 : 5);

	return {
		photo: F,
		focus: { u: 0.5, v: 0.55 },
		sweep: [1, 0.2],
		radius: phone ? 18 : 24,
		cell: phone ? 3.6 : 4.2,
		dot: phone ? 0.85 : 0.92,
		paths: gpu,
		strokes,
		marks,
		assign(dots) {
			const r = rng(41);
			const rank = lumRank(dots);
			const order = dots.map((_, i) => i).sort((a, b) => rank[b] - rank[a]);
			const out: DotOut[] = new Array(dots.length);
			const sweep = (p: { x: number; y: number }) => p.x * 0.7 + p.y * 0.3;
			let k = 0;
			// A's pattern: bright-ish dots, nearest by a sweep so the flights stay short
			const take = (n: number) => {
				const s = order.slice(k, k + n);
				k += n;
				return s;
			};
			const aIdx = take(gA.length).sort((a, b) => sweep(dots[a]) - sweep(dots[b]));
			const aSlots = gA.slice().sort((a, b) => sweep(a) - sweep(b));
			aIdx.forEach((di, j) => {
				const s = aSlots[j];
				out[di] = settle(s.x, s.y, 2 + s.v * (phone ? 6 : 8.5), s.v > 0.62 ? C.ochre : C.ink, 0.92, {
					delay: 0.05 + j / aIdx.length * 0.2
				});
			});
			const riders = take(Math.floor(dots.length * 0.07));
			riders.forEach((di) => {
				const lane = Math.floor(r() * 3);
				const big = r() < 0.35;
				out[di] = rider(lane, r(), gauss(r) * 0.8, (60 + r() * 40) / 900, big ? 3 + r() : 1.6 + r() * 0.8, lane === 1 ? C.ochre : C.warm, big ? 1 : 0.5, {
					delay: 0.25 + r() * 0.2
				});
			});
			const bIdx = take(gB.length).sort((a, b) => sweep(dots[a]) - sweep(dots[b]));
			const bSlots = gB.slice().sort((a, b) => sweep(a) - sweep(b));
			bIdx.forEach((di, j) => {
				const s = bSlots[j];
				out[di] = settle(s.x, s.y, 2 + s.v * (phone ? 5 : 7), C.slate, 0.55, { delay: 0.55 + (j / bIdx.length) * 0.25 });
			});
			const fIdx = take(forecastDots.length).sort((a, b) => dots[a].x - dots[b].x);
			fIdx.forEach((di, j) => {
				const p = forecastDots[j];
				out[di] = settle(p.x, p.y, 3, C.slate, 0.95, { delay: 0.7 + (j / fIdx.length) * 0.25 });
			});
			for (; k < order.length; k++) {
				const di = order[k];
				const d = dots[di];
				out[di] =
					r() < 0.18
						? settle(d.x + gauss(r) * 30, A.y + A.h + 4 + r() * 6, 1.4, C.stone, 0.35, { delay: 0.3 })
						: dissolve(d, gauss(r) * 30, 40 + r() * 80, 0.05);
			}
			return out;
		}
	};
}
