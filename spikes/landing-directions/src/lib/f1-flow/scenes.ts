// Scene builders: every scene turns the same L lines into one figure. Geometry is in CSS px of
// the figure region F (viewport scenes) or of an anchor element (scenes that ride with content).
// All values drawn here are illustrative, not lab data.
import { topics } from '#lib/content.js';
import { Acc, cubic, gauss, line, offset, ortho, pathD, smooth } from './geom.js';
import type { BuildCtx, Mark, Pt, Rect, Scene } from './types.js';

const fx = (F: Rect, u: number) => F.x + F.w * u;
const fy = (F: Rect, v: number) => F.y + F.h * v;

/* ------------------------------------------------------------------ research intro */
export function intro(ctx: BuildCtx): Scene {
	const { F, L, M, rng: r, mobile } = ctx;
	const acc = new Acc();
	const marks: Mark[] = [];
	const per = Math.floor(L / 4);
	const sig = mobile ? 4.5 : 7;
	for (let c = 0; c < 4; c++) {
		const yc = fy(F, 0.14 + 0.24 * c);
		const amp = F.h * 0.022;
		const ph = c * 1.7;
		const y = (x: number) => yc + amp * Math.sin(((x - F.x) / F.w) * Math.PI * 1.6 + ph);
		for (let j = 0; j < per; j++) {
			const off = gauss(r) * sig;
			const pts: Pt[] = [];
			for (let k = 0; k <= 40; k++) {
				const x = F.x - 30 + ((F.w + 60) * k) / 40;
				pts.push([x, y(x) + off]);
			}
			acc.add(pts, { alpha: 0.24 * Math.exp(-(off * off) / (2 * sig * sig * 2.2)) + 0.04, spd: 80 + 50 * r(), group: c, col: 0.5 });
		}
		const t = topics[c];
		marks.push({ k: 'text', x: F.x, y: yc - (mobile ? 14 : 18), t: `0${c + 1}`, cls: 'idx', at: c * 0.14 });
		marks.push({ k: 'text', x: F.x + 26, y: yc - (mobile ? 14 : 18), t: t.en, cls: 'lab hi', at: c * 0.14 });
	}
	return acc.finish(L, M, r, {
		tail: mobile ? 90 : 130,
		marks,
		gate: (g, p) => 0.3 + 0.7 * smooth((p - g * 0.14) / 0.16)
	});
}

/* ------------------------------------------------------------------ renewable energy networks */
export function network(ctx: BuildCtx): Scene {
	const { F, L, M, rng: r, mobile } = ctx;
	const acc = new Acc();
	const marks: Mark[] = [];
	const P = (u: number, v: number): Pt => [fx(F, u), fy(F, v)];
	const s1 = P(0.03, 0.16);
	const s2 = P(0.03, 0.8);
	const st = P(0.44, 0.48);
	const b = [P(0.96, 0.1), P(0.96, 0.48), P(0.96, 0.88)];
	const trunk = fx(F, 0.62);
	const rad = mobile ? 16 : 28;
	const edges: { pts: Pt[]; at: number }[] = [
		{ pts: ortho(s1, st, fx(F, 0.22), rad), at: 0 },
		{ pts: ortho(s2, st, fx(F, 0.22), rad), at: 0.06 },
		{ pts: ortho(st, b[0], trunk, rad), at: 0.26 },
		{ pts: ortho(st, b[1], trunk, rad), at: 0.36 },
		{ pts: ortho(st, b[2], trunk, rad), at: 0.46 }
	];
	const per = Math.floor(L / (edges.length * 2));
	const gap = mobile ? 3.2 : 4.6;
	const sig = mobile ? 0.9 : 1.2;
	edges.forEach((e, ei) => {
		for (const dir of [1, -1]) {
			for (let j = 0; j < per; j++) {
				const d = dir * gap + gauss(r) * sig;
				let pts = offset(e.pts, d);
				if (dir < 0) pts = pts.slice().reverse();
				acc.add(pts, {
					alpha: 0.5,
					spd: (dir > 0 ? 120 : 95) + 30 * r(),
					group: ei,
					col: dir > 0 ? 0.9 : 0.1,
					key: ei * 10 + (dir > 0 ? 0 : 5) + r()
				});
			}
		}
	});
	const sq = (p: Pt, s: number, cls: string, at: number) =>
		marks.push({ k: 'rect', x: p[0] - s / 2, y: p[1] - s / 2, w: s, h: s, cls, at });
	const lab = (p: Pt, t: string, dx: number, dy: number, at: number, anchor: 'start' | 'end' = 'start') =>
		marks.push({ k: 'text', x: p[0] + dx, y: p[1] + dy, t, cls: 'lab', at, anchor });
	sq(s1, 9, 'node', 0);
	sq(s2, 9, 'node', 0.06);
	sq(st, 14, 'node', 0.18);
	b.forEach((p, i) => sq(p, 11, 'node', 0.3 + i * 0.1));
	lab(s1, 'source', 0, -16, 0);
	lab(s2, 'source', 0, 22, 0.06);
	lab(st, 'storage', 0, 26, 0.18);
	b.forEach((p, i) => lab(p, 'building', 0, i === 2 ? 24 : -14, 0.3 + i * 0.1, 'end'));
	const ly = fy(F, 1) + (mobile ? 18 : 30);
	marks.push({ k: 'path', d: `M${F.x} ${ly - 4}h18`, cls: 'key ember', at: 0.1 });
	marks.push({ k: 'text', x: F.x + 26, y: ly, t: 'supply', cls: 'lab', at: 0.1 });
	marks.push({ k: 'path', d: `M${F.x + 92} ${ly - 4}h18`, cls: 'key cool', at: 0.1 });
	marks.push({ k: 'text', x: F.x + 118, y: ly, t: 'return', cls: 'lab', at: 0.1 });
	marks.push({ k: 'text', x: fx(F, 1), y: ly, t: 'illustrative', cls: 'lab', anchor: 'end', at: 0.1 });
	const ats = edges.map((e) => e.at);
	return acc.finish(L, M, r, {
		tail: mobile ? 80 : 120,
		marks,
		gate: (g, p) => 0.16 + 0.84 * smooth((p - ats[g]) / 0.14)
	});
}

/* ------------------------------------------------------------------ probabilistic forecasting */
export function probabilistic(ctx: BuildCtx): Scene {
	const { F, L, M, rng: r, mobile } = ctx;
	const acc = new Acc();
	const marks: Mark[] = [];
	const xn = fx(F, mobile ? 0.3 : 0.34);
	const x1 = fx(F, 1);
	const yb = fy(F, 0.5);
	const obs = (x: number) => {
		const u = (x - F.x) / F.w;
		return yb + F.h * (0.07 * Math.sin(u * 9 + 0.4) + 0.035 * Math.sin(u * 23 + 1.3));
	};
	const yN = obs(xn);
	const med = (x: number) => {
		const u = (x - xn) / (x1 - xn);
		return yN + (yb - F.h * 0.04 - yN) * smooth(u * 1.6) + F.h * 0.05 * Math.sin(u * 7.2 + 0.3) * smooth(u * 4);
	};
	const spread = (x: number) => F.h * 0.25 * Math.pow(Math.max(0, (x - xn) / (x1 - xn)), 0.85);
	const NH = 22;
	const NF = 40;
	const hist: number[] = [];
	for (let k = 0; k <= NH; k++) hist.push(F.x + ((xn - F.x) * k) / NH);
	const fut: number[] = [];
	for (let k = 1; k <= NF; k++) fut.push(xn + ((x1 - xn) * k) / NF);
	for (let i = 0; i < L; i++) {
		const z0 = gauss(r) * 0.85;
		const ph = [r() * 6.28, r() * 6.28, r() * 6.28];
		const fr = [1.3 + r(), 3 + r() * 2, 6 + r() * 3];
		const jit = gauss(r) * 0.7;
		const pts: Pt[] = hist.map((x) => [x, obs(x) + jit]);
		const alt: Pt[] = pts.slice();
		for (const x of fut) {
			const u = (x - xn) / (x1 - xn);
			const w = 0.7 * Math.sin(fr[0] * u * 6.28 + ph[0]) + 0.3 * Math.sin(fr[1] * 0.5 * u * 6.28 + ph[1]);
			const z = z0 + w * 0.22 * smooth(u * 3);
			const y = Math.min(fy(F, 1) - 2, Math.max(F.y + 2, med(x) + spread(x) * z));
			pts.push([x, y]);
			alt.push([x, med(x) + jit]);
		}
		acc.add(pts, {
			alpha: 0.08 + 0.3 * Math.exp(-(z0 * z0) / 1.6),
			spd: 120 + 40 * r(),
			col: (x) => (x < xn ? 0.5 : 0.5 - 0.14 * smooth((x - xn) / 60)),
			alt,
			altCol: 0.5,
			key: z0
		});
	}
	// envelope and median as crisp marks
	const env = (q: number) => {
		const pts: Pt[] = [[xn, yN]];
		for (const x of fut) pts.push([x, med(x) + spread(x) * q * 0.88]);
		return pts;
	};
	const medPts: Pt[] = [[xn, yN], ...fut.map((x) => [x, med(x)] as Pt)];
	const histPts: Pt[] = hist.map((x) => [x, obs(x)]);
	const base = fy(F, 1);
	marks.push({ k: 'path', d: `M${F.x} ${base}H${x1}`, cls: 'axis' });
	marks.push({ k: 'path', d: `M${xn} ${fy(F, 0.04)}V${base}`, cls: 'dash' });
	marks.push({ k: 'text', x: xn + 8, y: fy(F, 0.04) + 10, t: 'forecast issued', cls: 'lab' });
	marks.push({ k: 'path', d: pathD(histPts), cls: 'solid' });
	marks.push({ k: 'text', x: F.x, y: obs(F.x) - 16, t: 'observed', cls: 'lab' });
	marks.push({ k: 'path', d: pathD(env(1.2816)), cls: 'env', draw: [0.42, 0.8] });
	marks.push({ k: 'path', d: pathD(env(-1.2816)), cls: 'env', draw: [0.42, 0.8] });
	marks.push({ k: 'path', d: pathD(medPts), cls: 'median', draw: [0.55, 0.9] });
	const e1 = env(1.2816).at(-1) as Pt;
	const e0 = env(-1.2816).at(-1) as Pt;
	const m1 = medPts.at(-1) as Pt;
	marks.push({ k: 'text', x: x1, y: e0[1] - 8, t: 'p90', cls: 'lab', anchor: 'end', at: 0.8 });
	marks.push({ k: 'text', x: x1, y: e1[1] + 16, t: 'p10', cls: 'lab', anchor: 'end', at: 0.8 });
	marks.push({ k: 'text', x: x1, y: m1[1] - 8, t: 'median', cls: 'lab ember-t', anchor: 'end', at: 0.9 });
	marks.push({ k: 'text', x: x1, y: base + (mobile ? 18 : 26), t: 'ensemble · illustrative', cls: 'lab', anchor: 'end' });
	return acc.finish(L, M, r, {
		tail: mobile ? 110 : 170,
		marks,
		altGate: (_g, p) => 1 - smooth((p - 0.04) / 0.42)
	});
}

/* ------------------------------------------------------------------ machine learning: transfer between buildings */
export function ml(ctx: BuildCtx): Scene {
	const { F, L, M, rng: r, mobile } = ctx;
	const acc = new Acc();
	const marks: Mark[] = [];
	const sc = mobile ? 0.62 : 1;
	const dims: [number, number][] = [
		[30, 58],
		[40, 42],
		[26, 72],
		[38, 50],
		[32, 62]
	];
	const src = dims.map(([w, h], j) => {
		const c: Pt = mobile ? [fx(F, 0.08 + 0.21 * j), fy(F, 0.12)] : [fx(F, 0.05), fy(F, 0.08 + 0.21 * j)];
		return { c, w: w * sc, h: h * sc };
	});
	const gate: Pt = mobile ? [fx(F, 0.5), fy(F, 0.42)] : [fx(F, 0.4), fy(F, 0.5)];
	const tw = 56 * sc;
	const th = 104 * sc;
	const tc: Pt = mobile ? [fx(F, 0.16), fy(F, 0.76)] : [fx(F, 0.64), fy(F, 0.52)];
	const exitX = tc[0] + tw / 2;
	const x1 = fx(F, 1);
	const amp = F.h * (mobile ? 0.09 : 0.11);
	const load = (x: number) => {
		const u = (x - exitX) / (x1 - exitX);
		return tc[1] - amp * (0.55 * Math.sin(u * 6.28 * 1.4 - 0.6) + 0.3 * Math.sin(u * 6.28 * 3.1 + 0.8)) * smooth(u * 5);
	};
	const per = Math.floor(L / src.length);
	src.forEach((s, j) => {
		for (let i = 0; i < per; i++) {
			const a: Pt = [s.c[0] + gauss(r) * s.w * 0.18, s.c[1] + gauss(r) * s.h * 0.16];
			const g: Pt = [gate[0] + gauss(r) * 1.2, gate[1] + gauss(r) * 1.2];
			const offT = gauss(r) * (mobile ? 2.2 : 3.2);
			const offF = gauss(r) * 1.1;
			let p1: Pt[];
			let p2: Pt[];
			if (mobile) {
				const dy = g[1] - a[1];
				p1 = cubic(a, [a[0], a[1] + dy * 0.6], [g[0], g[1] - dy * 0.45], g, 26);
				const top: Pt = [tc[0] + offT, tc[1] - th / 2];
				p2 = [
					...cubic(g, [g[0], g[1] + 50], [top[0], top[1] - 60], top, 22, true),
					...line(top, [tc[0] + offT, tc[1] + offF], 6, true),
					...line([tc[0] + offT, tc[1] + offF], [exitX, tc[1] + offF], 4, true)
				];
			} else {
				const dx = g[0] - a[0];
				p1 = cubic(a, [a[0] + dx * 0.55, a[1]], [g[0] - dx * 0.45, g[1]], g, 26);
				const ent: Pt = [tc[0] - tw / 2, tc[1] + offT];
				p2 = [
					...cubic(g, [g[0] + 60, g[1]], [ent[0] - 70, ent[1]], ent, 20, true),
					...line(ent, [exitX, tc[1] + offF], 6, true)
				];
			}
			const p3: Pt[] = [];
			for (let k = 1; k <= 36; k++) {
				const x = exitX + ((x1 - exitX) * k) / 36;
				p3.push([x, load(x) + offF]);
			}
			const pts = [...p1, ...p2.slice(), ...p3];
			const gi = p1.length - 1;
			acc.add(pts, {
				alpha: 0.46,
				spd: 125 + 30 * r(),
				group: j,
				col: (_x, _y, sFrac) => 0.5 + 0.47 * smooth((sFrac * (pts.length - 1) - gi) / 8),
				key: j * 10 + r()
			});
		}
	});
	// glyphs: source buildings, the shared model, the new building and its forecast
	const bld = (c: Pt, w: number, h: number, cls: string, at: number) => {
		marks.push({ k: 'rect', x: c[0] - w / 2, y: c[1] - h / 2, w, h, cls, at });
		const floors = Math.floor(h / 11);
		let d = '';
		for (let f = 1; f < floors; f++) {
			const y = c[1] - h / 2 + (h * f) / floors;
			d += `M${(c[0] - w / 2 + 4).toFixed(1)} ${y.toFixed(1)}h${(w - 8).toFixed(1)}`;
		}
		if (d) marks.push({ k: 'path', d, cls: 'floor', at });
	};
	src.forEach((s, j) => {
		bld(s.c, s.w, s.h, 'bld', j * 0.09);
		const t = String.fromCharCode(65 + j);
		if (mobile) marks.push({ k: 'text', x: s.c[0], y: s.c[1] - s.h / 2 - 8, t, cls: 'lab', anchor: 'middle', at: j * 0.09 });
		else marks.push({ k: 'text', x: s.c[0] - s.w / 2 - 12, y: s.c[1] + 4, t, cls: 'lab', anchor: 'end', at: j * 0.09 });
	});
	// faint data links between source buildings
	let mesh = '';
	for (let j = 0; j < src.length - 1; j++) {
		const a = src[j];
		const b2 = src[j + 1];
		if (mobile) mesh += `M${a.c[0] + a.w / 2} ${a.c[1]}H${b2.c[0] - b2.w / 2}`;
		else mesh += `M${a.c[0]} ${a.c[1] + a.h / 2}V${b2.c[1] - b2.h / 2}`;
	}
	marks.push({ k: 'path', d: mesh, cls: 'mesh', at: 0.3 });
	const gs = mobile ? 9 : 11;
	marks.push({
		k: 'path',
		d: `M${gate[0]} ${gate[1] - gs}L${gate[0] + gs} ${gate[1]}L${gate[0]} ${gate[1] + gs}L${gate[0] - gs} ${gate[1]}Z`,
		cls: 'gate',
		at: 0.1
	});
	const gl = mobile ? [gate[0] + 18, gate[1] + 4] : [gate[0], gate[1] + 30];
	marks.push({ k: 'text', x: gl[0], y: gl[1], t: 'shared model', cls: 'lab', anchor: mobile ? 'start' : 'middle', at: 0.1 });
	marks.push({ k: 'text', x: gl[0], y: gl[1] + 14, t: 'anonymized data', cls: 'lab dim', anchor: mobile ? 'start' : 'middle', at: 0.1 });
	bld(tc, tw, th, 'bld target', 0.42);
	marks.push({ k: 'text', x: tc[0] - tw / 2, y: tc[1] - th / 2 - 10, t: 'new building', cls: 'lab ember-t', at: 0.42 });
	const fpts: Pt[] = [];
	for (let k = 0; k <= 60; k++) {
		const x = exitX + ((x1 - exitX) * k) / 60;
		fpts.push([x, load(x)]);
	}
	marks.push({ k: 'path', d: `M${exitX} ${tc[1] + th / 2}H${x1}`, cls: 'axis', at: 0.42 });
	marks.push({ k: 'path', d: pathD(fpts), cls: 'median', draw: [0.55, 0.92] });
	marks.push({ k: 'text', x: x1, y: tc[1] + th / 2 + (mobile ? 16 : 22), t: 'forecast · illustrative', cls: 'lab', anchor: 'end', at: 0.6 });
	if (!mobile)
		marks.push({ k: 'text', x: src[0].c[0] - src[0].w / 2, y: fy(F, 0) - 26, t: 'source buildings', cls: 'lab', at: 0 });
	else marks.push({ k: 'text', x: F.x, y: fy(F, 0) - 14, t: 'source buildings', cls: 'lab', at: 0 });
	return acc.finish(L, M, r, {
		tail: mobile ? 100 : 150,
		marks,
		gate: (g, p) => 0.14 + 0.86 * smooth((p - g * 0.09) / 0.14)
	});
}

/* ------------------------------------------------------------------ exergy */
export function exergy(ctx: BuildCtx): Scene {
	const { F, L, M, rng: r, mobile } = ctx;
	const acc = new Acc();
	const marks: Mark[] = [];
	const x0 = F.x;
	const x1 = fx(F, 1);
	const W0 = F.h * (mobile ? 0.42 : 0.4);
	const yt = (x: number) => fy(F, 0.12) + F.h * 0.07 * Math.sin(((x - x0) / F.w) * Math.PI * 0.9 + 0.2);
	const steps = [0.26, 0.5, 0.73].map((u) => fx(F, u));
	const rem = [1, 0.76, 0.58, 0.44];
	const losses = [24, 18, 14];
	const loss = ['destroyed', 'destroyed', 'lost'];
	const colX = (x: number) => 1 - 0.92 * smooth(((x - x0) / F.w) * 1.05);
	const N = 60;
	const xs: number[] = [];
	for (let k = 0; k <= N; k++) xs.push(x0 + ((x1 - x0) * k) / N);
	// the band packs its remaining lines a little tighter as it goes
	const yOf = (x: number, rr: number) => yt(x) + rr * W0 * (1 - 0.1 * ((x - x0) / F.w));
	for (let i = 0; i < L; i++) {
		const rr = (i + r()) / L;
		// which step this line peels at: the bottom slice goes first
		const k = rr > rem[1] ? 0 : rr > rem[2] ? 1 : 2;
		const retained = rr <= rem[3];
		const full: Pt[] = xs.map((x) => [x, yOf(x, rr)]);
		if (retained) {
			acc.add(full, { alpha: 0.4, spd: 120 + 30 * r(), group: 0, col: (x) => colX(x), key: rr });
			continue;
		}
		const xk = steps[k];
		const before = xs.filter((x) => x <= xk).map((x) => [x, yOf(x, rr)] as Pt);
		const s = before.at(-1) as Pt;
		const end: Pt = [xk + F.w * (0.13 + 0.05 * r()), fy(F, 1) - 4 - r() * F.h * 0.06];
		const peel = cubic(s, [s[0] + F.w * 0.07, s[1]], [end[0] - F.w * 0.03, s[1] + (end[1] - s[1]) * 0.45], end, 24, true);
		const pts = [...before, ...peel];
		acc.add(pts, {
			alpha: 0.4,
			spd: 120 + 30 * r(),
			group: k + 1,
			col: (x, y) => (y > s[1] + 2 ? Math.max(0.3, colX(xk) - 0.4 * smooth((y - s[1]) / (end[1] - s[1]))) : colX(x)),
			alt: full,
			altCol: (x) => colX(x),
			key: rr
		});
	}
	// crisp outline: top edge, and the bottom edge as it ends up
	const top = xs.map((x) => [x, yt(x)] as Pt);
	const remAt = (x: number) => {
		let v = rem[0];
		for (let k = 0; k < 3; k++) v -= (rem[k] - rem[k + 1]) * smooth((x - steps[k]) / (F.w * 0.06));
		return v;
	};
	const bottom: Pt[] = [];
	for (let k = 0; k <= 160; k++) {
		const x = x0 + ((x1 - x0) * k) / 160;
		bottom.push([x, yOf(x, remAt(x))]);
	}
	marks.push({ k: 'path', d: pathD(top), cls: 'edge' });
	marks.push({ k: 'path', d: pathD(bottom), cls: 'edge', draw: [0.1, 0.78] });
	const bx = x0 - (mobile ? 6 : 12);
	marks.push({ k: 'path', d: `M${bx} ${yt(x0)}V${yOf(x0, 1)}`, cls: 'tick' });
	marks.push({ k: 'text', x: x0, y: yt(x0) - 12, t: 'exergy in · 100', cls: 'lab ember-t' });
	const ex = x1 + (mobile ? 6 : 12);
	marks.push({ k: 'path', d: `M${ex} ${yt(x1)}V${yOf(x1, rem[3])}`, cls: 'tick', at: 0.72 });
	marks.push({ k: 'text', x: x1, y: yOf(x1, rem[3]) + 18, t: 'out · 44', cls: 'lab cool-t', anchor: 'end', at: 0.72 });
	steps.forEach((xk, k) => {
		const lx = xk + F.w * (0.155 + 0.01);
		marks.push({
			k: 'text',
			x: lx,
			y: fy(F, 1) + (mobile ? 16 : 22),
			t: mobile ? `${k === 2 ? 'lost' : 'destr.'} ${losses[k]}` : `${loss[k]} · ${losses[k]}`,
			cls: 'lab',
			anchor: 'middle',
			at: 0.18 + 0.22 * k
		});
	});
	marks.push({ k: 'text', x: x1, y: fy(F, 1) + (mobile ? 34 : 44), t: 'illustrative', cls: 'lab dim', anchor: 'end', at: 0.1 });
	return acc.finish(L, M, r, {
		tail: mobile ? 140 : 220,
		marks,
		altGate: (g, p) => (g === 0 ? 0 : 1 - smooth((p - (0.06 + 0.22 * (g - 1))) / 0.16))
	});
}

/* ------------------------------------------------------------------ anchored scenes (ride with content) */
export type Boxes = { w: number; h: number; boxes: Rect[] };

/** Software cards: a fan of lines comes down and lands on each card's top edge. */
export function work(ctx: BuildCtx, b: Boxes): Scene {
	const { L, M, H, rng: r, mobile } = ctx;
	const acc = new Acc();
	const n = Math.max(1, b.boxes.length);
	const per = Math.floor(L / n);
	const stacked = mobile || b.boxes.every((x) => Math.abs(x.x - b.boxes[0].x) < 2);
	b.boxes.forEach((c, j) => {
		for (let i = 0; i < per; i++) {
			let pts: Pt[];
			if (!stacked) {
				const o: Pt = [b.w * 0.74 + gauss(r) * 30, -H * 0.3];
				const t: Pt = [c.x + (0.05 + 0.9 * r()) * c.w, c.y];
				pts = cubic(o, [o[0], o[1] + H * 0.16], [t[0], t[1] - H * 0.2], t, 40);
			} else {
				const o: Pt = [-40, c.y - H * 0.22 + gauss(r) * 40];
				const t: Pt = [c.x, c.y + (0.12 + 0.76 * r()) * c.h];
				pts = cubic(o, [c.x * 0.5, o[1] + (t[1] - o[1]) * 0.15], [c.x * 0.2, t[1]], t, 40);
			}
			acc.add(pts, { alpha: stacked ? 0.22 : 0.3, spd: 150 + 40 * r(), group: j, col: (_x, _y, s) => 0.5 + 0.4 * smooth((s - 0.75) / 0.25) });
		}
	});
	return acc.finish(L, M, r, { tail: mobile ? 120 : 170, marks: [], anchor: '.f1-sw' });
}

/** Paper rows: the rule under each row is a thin bundle of lines streaming left to right. */
export function papersScene(ctx: BuildCtx, b: Boxes): Scene {
	const { L, M, rng: r } = ctx;
	const acc = new Acc();
	const n = Math.max(1, b.boxes.length);
	const per = Math.floor(L / n);
	b.boxes.forEach((row, j) => {
		const y = row.y + row.h;
		for (let i = 0; i < per; i++) {
			const off = gauss(r) * 0.8;
			acc.add(line([row.x - 10, y + off], [row.x + row.w + 10, y + off], 24), {
				alpha: 0.2,
				spd: 60 + 50 * r(),
				group: j,
				col: 0.5,
				key: y + off
			});
		}
	});
	return acc.finish(L, M, r, { tail: 240, marks: [], anchor: '.f1-papers ol' });
}

/** Join: lines gather into the link and run on as its underline (a wide fan from the left on
 * desktop, a fall from above when the link sits at the left edge). */
export function joinScene(ctx: BuildCtx, b: Boxes): Scene {
	const { L, M, H, rng: r, mobile } = ctx;
	const acc = new Acc();
	const link = b.boxes[0] ?? { x: b.w * 0.4, y: b.h * 0.5, w: 300, h: 50 };
	const ul = link.y + link.h + 6;
	const fan = link.x > 240;
	for (let i = 0; i < L; i++) {
		let pts: Pt[];
		let key: number;
		if (fan) {
			const y0 = link.y - H * 0.55 + H * 1.25 * r();
			const a: Pt = [-30, y0];
			const p: Pt = [link.x, ul + gauss(r) * 0.6];
			const q: Pt = [link.x + link.w, p[1]];
			pts = [...cubic(a, [link.x * 0.45, y0], [link.x * 0.55, p[1]], p, 40), ...line(p, q, 16, true)];
			key = y0;
		} else {
			const xl = link.x + link.w * (0.02 + 0.9 * r());
			const a: Pt = [xl - 40 + gauss(r) * 50, link.y - H * 0.5 - r() * H * 0.2];
			const p: Pt = [xl, ul + gauss(r) * 0.6];
			const q: Pt = [link.x + link.w, p[1]];
			pts = [...cubic(a, [a[0], a[1] + (p[1] - a[1]) * 0.6], [p[0] - 30, p[1]], p, 36), ...line(p, q, 10, true)];
			key = xl;
		}
		const lx = link.x;
		acc.add(pts, {
			alpha: mobile ? 0.26 : 0.3,
			spd: 130 + 40 * r(),
			col: (x, y) => (y > ul - 2 ? 0.95 : 0.5 + 0.3 * smooth((x - lx + 80) / 120)),
			key
		});
	}
	return acc.finish(L, M, r, { tail: mobile ? 120 : 170, marks: [], anchor: '.f1-join' });
}
