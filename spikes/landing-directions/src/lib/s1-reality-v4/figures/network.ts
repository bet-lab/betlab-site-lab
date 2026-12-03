// Renewable energy networks: a wall of pipes dissolves and the dots re-run as a network drawing —
// sources (PV, heat pump, storage, a ground loop) on a supply/return header feeding four buildings.
// Supply dots run warm, return dots cool; nodes are traced by dots, then drawn as clean lines.
import { circle, gauss, rng, rounded, roundRect, type Pt } from '../geom.js';
import type { DotOut, Figure, Mark, Stroke } from '../types.js';
import { C, dissolve, gp, isPhone, lumRank, paramOn, rider, settle, spaced, stroke, topicFrame } from './common.js';

export function network(w: number, h: number): Figure {
	const phone = isPhone(w);
	const F = topicFrame(w, h, 'right');
	const X = (f: number) => F.x + F.w * f;
	const Y = (f: number) => F.y + F.h * f;
	const g = phone ? 3 : 4; // half gap between supply and return
	const R = phone ? 10 : 16; // bend radius
	const yH = Y(0.5);

	type Route = { pts: Pt[]; kind: 'supply' | 'return' | 'power' | 'loop' };
	const routes: Route[] = [];
	// header: supply to the right on top, return to the left below
	routes.push({ pts: [{ x: X(0.03), y: yH - g }, { x: X(0.97), y: yH - g }], kind: 'supply' });
	routes.push({ pts: [{ x: X(0.97), y: yH + g }, { x: X(0.03), y: yH + g }], kind: 'return' });

	const sources = phone ? [0.16, 0.5, 0.82] : [0.13, 0.4, 0.66];
	const yS = Y(0.2);
	for (const sx of sources) {
		const x = X(sx);
		routes.push({
			pts: rounded([{ x: x - g, y: yS + 26 }, { x: x - g, y: yH - g }, { x: x + 60, y: yH - g }], R),
			kind: 'supply'
		});
		routes.push({
			pts: rounded([{ x: x - 60, y: yH + g }, { x: x + g, y: yH + g }, { x: x + g, y: yS + 26 }], R),
			kind: 'return'
		});
	}
	const builds = phone ? [0.22, 0.5, 0.78] : [0.27, 0.5, 0.73, 0.92];
	const yB = Y(0.8);
	for (const bx of builds) {
		const x = X(bx);
		routes.push({
			pts: rounded([{ x: x - 60, y: yH - g }, { x: x - g, y: yH - g }, { x: x - g, y: yB - 20 }], R),
			kind: 'supply'
		});
		routes.push({
			pts: rounded([{ x: x + g, y: yB - 20 }, { x: x + g, y: yH + g }, { x: x - 60, y: yH + g }], R),
			kind: 'return'
		});
	}
	// ground loop under the header, left: a serpentine
	const gx0 = X(phone ? 0.03 : 0.035);
	const gx1 = X(phone ? 0.1 : 0.16);
	const loopPts: Pt[] = [{ x: gx0, y: yH + g }];
	const legs = phone ? 3 : 4;
	const step = (gx1 - gx0) / legs;
	for (let i = 0; i <= legs; i++) {
		const x = gx0 + i * step;
		const down = i % 2 === 0;
		loopPts.push({ x, y: down ? yH + 40 : Y(0.92) });
		loopPts.push({ x, y: down ? Y(0.92) : yH + 40 });
	}
	loopPts.push({ x: gx1, y: yH + g });
	routes.push({ pts: rounded(loopPts, Math.min(step / 2 - 1, 14)), kind: 'loop' });
	// power: PV to the heat pump, a thin line above
	const yP = Y(0.08);
	routes.push({
		pts: rounded(
			[
				{ x: X(sources[0]) + 28, y: yS - 6 },
				{ x: X(sources[0]) + 28, y: yP },
				{ x: X(sources[1]), y: yP },
				{ x: X(sources[1]), y: yS - 22 }
			],
			R
		),
		kind: 'power'
	});

	// node outlines
	const nodes: { pts: Pt[]; label: string; lx: number; ly: number; anchor?: 'start' | 'middle' | 'end' }[] = [];
	const pvW = phone ? 44 : 64;
	const pvH = phone ? 28 : 38;
	nodes.push({
		pts: roundRect(X(sources[0]) - pvW / 2, yS - pvH / 2, pvW, pvH, 3),
		label: 'PV',
		lx: X(sources[0]) - pvW / 2,
		ly: yS - pvH / 2 - 10
	});
	nodes.push({ pts: circle(X(sources[1]), yS, phone ? 15 : 22), label: 'HEAT PUMP', lx: X(sources[1]) + 30, ly: yS + 4 });
	const tw = phone ? 22 : 30;
	const th = phone ? 40 : 56;
	nodes.push({
		pts: roundRect(X(sources[2]) - tw / 2, yS - th / 2 + 2, tw, th, tw / 2),
		label: 'STORAGE',
		lx: X(sources[2]) + tw / 2 + 10,
		ly: yS + 4
	});
	const bw = phone ? 34 : 50;
	const bh = phone ? 34 : 46;
	builds.forEach((bx, i) => {
		const x = X(bx);
		nodes.push({
			pts: [
				{ x: x - bw / 2, y: yB + bh },
				{ x: x - bw / 2, y: yB - 4 },
				{ x, y: yB - 20 },
				{ x: x + bw / 2, y: yB - 4 },
				{ x: x + bw / 2, y: yB + bh },
				{ x: x - bw / 2, y: yB + bh }
			],
			label: `B${i + 1}`,
			lx: x,
			ly: yB + bh + 16,
			anchor: 'middle'
		});
	});

	const gpu = routes.map((r) => gp(r.pts));
	const lens = gpu.map((p) => {
		let L = 0;
		for (let i = 1; i < p.pts.length; i++) L += Math.hypot(p.pts[i].x - p.pts[i - 1].x, p.pts[i].y - p.pts[i - 1].y);
		return L;
	});

	const strokes: Stroke[] = [];
	routes.forEach((r, i) => {
		const cls = r.kind === 'power' ? 'dash' : r.kind === 'loop' ? 'thin' : i < 2 ? 'ink' : 'thin';
		const from = i < 2 ? 0.46 : r.kind === 'loop' ? 0.56 : 0.5 + (i % 7) * 0.012;
		strokes.push(stroke(r.pts, cls, from, from + 0.18));
	});
	nodes.forEach((n, i) => strokes.push(stroke(n.pts, 'ink', 0.54 + i * 0.012, 0.7 + i * 0.012)));
	// PV cell lines
	const pv = nodes[0];
	const px0 = pv.pts[0].x - pvW / 2;
	for (let k = 1; k < 4; k++)
		strokes.push(
			stroke(
				[
					{ x: px0 + (pvW * k) / 4, y: yS - pvH / 2 + 3 },
					{ x: px0 + (pvW * k) / 4, y: yS + pvH / 2 - 3 }
				],
				'faint',
				0.66,
				0.74
			)
		);
	// storage stratification
	for (let k = 1; k < 4; k++)
		strokes.push(
			stroke(
				[
					{ x: X(sources[2]) - tw / 2 + 4, y: yS - th / 2 + 2 + (th * k) / 4 },
					{ x: X(sources[2]) + tw / 2 - 4, y: yS - th / 2 + 2 + (th * k) / 4 }
				],
				'faint',
				0.68,
				0.76
			)
		);

	const marks: Mark[] = nodes.map((n) => ({
		x: n.lx,
		y: n.ly,
		text: n.label,
		anchor: n.anchor,
		at: 0.7
	}));
	marks.push({ x: gx0, y: Y(0.92) + 16, text: 'GROUND LOOP', at: 0.72 });
	const sx = (X(sources[1]) + X(sources[2])) / 2;
	const rx = (X(builds[0]) + X(builds[1])) / 2 + 10;
	marks.push({ x: sx, y: yH - g - 10, text: 'supply →', anchor: 'middle', cls: 'accent-t', at: 0.74 });
	marks.push({ x: rx, y: yH + g + 18, text: '← return', anchor: 'middle', at: 0.74 });
	marks.push({ x: F.x + F.w, y: F.y + F.h + 22, text: 'illustrative network', anchor: 'end', at: 0.8 });

	const nodeDots = nodes.flatMap((n) => spaced(n.pts, phone ? 4.5 : 5.5));

	return {
		photo: F,
		focus: { u: 0.62, v: 0.55 },
		sweep: [1, 0.25],
		radius: phone ? 18 : 24,
		cell: phone ? 3.6 : 4.2,
		dot: phone ? 0.85 : 0.92,
		paths: gpu,
		strokes,
		marks,
		assign(dots) {
			const r = rng(21);
			const rank = lumRank(dots);
			// which dots trace the nodes: an even pick from the middle of the tonal range
			const mid = dots.map((_, i) => i).filter((i) => rank[i] > 0.35 && rank[i] < 0.75);
			const nodeOf = new Map<number, Pt>();
			for (let k = 0; k < nodeDots.length && mid.length; k++) {
				const j = Math.floor(r() * mid.length);
				nodeOf.set(mid[j], nodeDots[k]);
				mid.splice(j, 1);
			}
			const weights = routes.map((rt, i) => lens[i] * (rt.kind === 'power' ? 0.4 : rt.kind === 'loop' ? 0.8 : 1));
			const total = weights.reduce((a, b) => a + b, 0);
			const pick = () => {
				let x = r() * total;
				for (let i = 0; i < weights.length; i++) {
					x -= weights[i];
					if (x <= 0) return i;
				}
				return weights.length - 1;
			};
			return dots.map((d, i): DotOut => {
				const delay = (1 - (d.x - F.x) / F.w) * 0.35 + r() * 0.1;
				const nd = nodeOf.get(i);
				if (nd) return settle(nd.x + gauss(r) * 0.6, nd.y + gauss(r) * 0.6, 2.6 + r(), C.ink, 0.85, { delay });
				if (rank[i] < 0.42 && r() < 0.8) {
					// the dark of the photo falls away
					return dissolve(d, gauss(r) * 30, 40 + r() * 60, delay * 0.5);
				}
				const ri = pick();
				const rt = routes[ri];
				const col = rt.kind === 'supply' ? (r() < 0.5 ? C.ochre : C.warm) : rt.kind === 'power' ? C.ochre : C.slate;
				const v = rt.kind === 'power' ? 90 : 34 + r() * 30;
				const s = rt.pts.length > 2 ? r() : paramOn(rt.pts, d.x, d.y) * 0.85 + r() * 0.15;
				const bright = rank[i] > 0.8;
				return rider(
					ri,
					s,
					gauss(r) * (bright ? 0.6 : 1.6),
					v / lens[ri],
					bright ? 3.2 + r() * 1.2 : 1.8 + r() * 1.2,
					col,
					bright ? 1 : 0.6,
					{ delay }
				);
			});
		}
	};
}
