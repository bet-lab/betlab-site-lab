// The swarm's shapes, one per chapter, in the chapter frame's CSS px (frame = one viewport).
// Every function returns the dot figure and the vector overlay built from the same geometry.
// All numbers in the drawings are illustrative.
import { Fig, emptyVec, type Group, type Out, type Vec } from './figure.js';
import {
	Poly,
	bezier,
	circle,
	clamp,
	gauss,
	inBox,
	lerp,
	pathD,
	roundRect,
	sstep,
	type Box,
	type Pt
} from './geom.js';

const TAU = Math.PI * 2;
const frac = (x: number) => x - Math.floor(x);
const tmp = new Float64Array(4);

export type Built = { fig: Fig; vec: Vec };
export type View = { w: number; h: number; portrait: boolean };

/** A stream of dots along a polyline: a = start fraction, b = across offset (gaussian), c = speed factor. */
function stream(
	p: Poly,
	w: number,
	opts: { speed?: number; jit?: number; tight?: number; size?: number; fadeEnds?: boolean } = {}
): Group {
	const speed = opts.speed ?? 30; // px per second
	const jit = opts.jit ?? 3;
	const tight = opts.tight ?? 0.7;
	const size = opts.size ?? 0.8;
	return {
		w,
		gen: (_k, _n, r) => [r(), gauss(r, 2.4), 0.6 + 0.8 * r()],
		pos: (a, b, c, t, f, o) => {
			const s = frac(a + (t * speed * c) / p.len);
			p.at(s, tmp);
			const j = jit * (1 - tight * f);
			o[0] = tmp[0] + tmp[2] * b * j;
			o[1] = tmp[1] + tmp[3] * b * j;
			o[2] = size * (0.85 + 0.3 * c);
			if (opts.fadeEnds && !p.closed) o[3] = Math.min(1, s * 8, (1 - s) * 8);
		}
	};
}

/** Dots sitting on a closed or open outline, breathing slightly. */
function outline(p: Poly, w: number, jit = 1.6, size = 0.75, march = 0): Group {
	return {
		w,
		gen: (k, n, r) => [(k + r() * 0.6) / n, gauss(r, 2), r()],
		pos: (a, b, c, t, f, o) => {
			p.at(a + (march * t) / p.len, tmp);
			const j = jit * (1 - 0.65 * f) * (1 + 0.25 * Math.sin(t * 1.3 + c * TAU));
			o[0] = tmp[0] + tmp[2] * b * j;
			o[1] = tmp[1] + tmp[3] * b * j;
			o[2] = size;
		}
	};
}

/** ---------- opening tail: one loose ribbon under the statement ---------- */
export function drift(v: View, n: number): Built {
	const { w, h, portrait } = v;
	const y0 = portrait ? h * 0.74 : h * 0.7;
	const amp = portrait ? h * 0.05 : h * 0.07;
	const thick = portrait ? h * 0.1 : h * 0.13;
	const g: Group = {
		w: 1,
		gen: (_k, _n, r) => [r(), gauss(r, 2.6), r()],
		pos: (a, b, c, t, _f, o) => {
			const u = frac(a + t * 0.012 * (0.6 + 0.8 * c));
			const x = -w * 0.08 + u * w * 1.16;
			const phase = u * TAU * 1.15 + t * 0.12;
			const centre = y0 + Math.sin(phase) * amp;
			// the ribbon twists: thickness breathes along its length
			const th = thick * (0.35 + 0.65 * Math.abs(Math.cos(phase * 0.8 + 0.6)));
			o[0] = x;
			o[1] = centre + b * th * 0.42 + Math.sin(t * 0.6 + c * TAU) * 3;
			o[2] = 0.7 + 0.5 * c;
			o[3] = Math.min(1, u * 10, (1 - u) * 10);
		}
	};
	return { fig: new Fig(n, [g], 11), vec: emptyVec() };
}

/** ---------- 1. renewable energy network ---------- */
export function networkBox(v: View): Box {
	const { w, h, portrait } = v;
	if (portrait) return { x: w * 0.06, y: h * 0.42, w: w * 0.88, h: h * 0.48 };
	return { x: w * 0.4, y: h * 0.17, w: w * 0.54, h: h * 0.72 };
}

export function network(v: View, n: number): Built {
	const B = networkBox(v);
	const P = (u: number, vv: number) => inBox(B, u, vv);
	const ground = 0.8;
	const vec = emptyVec();
	const groups: Group[] = [];
	const unit = Math.min(B.w, B.h);

	// buildings (left, top, right) — floors as window rows
	const bl = [
		{ id: 'bldg a', u0: 0.06, u1: 0.2, top: 0.3 },
		{ id: 'bldg b', u0: 0.27, u1: 0.44, top: 0.52 },
		{ id: 'bldg c', u0: 0.52, u1: 0.66, top: 0.4 }
	];
	bl.forEach((b, i) => {
		const a = P(b.u0, b.top);
		const c = P(b.u1, ground);
		const bw = c.x - a.x;
		const bh = c.y - a.y;
		const cols = Math.max(3, Math.round(bw / 11));
		const rows = Math.max(4, Math.round(bh / 13));
		groups.push({
			w: 0.075 + bw * bh * 0.0000012,
			gen: (k, cnt, r) => {
				const cell = k % (cols * rows);
				return [(cell % cols) + 0.5, Math.floor(cell / cols) + 0.5, r()];
			},
			pos: (cx, cy, c2, t, f, o) => {
				const jit = (1 - 0.7 * f) * 2.2;
				o[0] = a.x + (cx / cols) * bw + Math.sin(c2 * 40 + t * 0.7) * jit;
				o[1] = a.y + 6 + (cy / rows) * (bh - 8) + Math.cos(c2 * 33 + t * 0.6) * jit;
				// some windows lit brighter
				o[2] = 0.75 + 0.5 * (frac(c2 * 7.3) > 0.6 ? 1 : 0);
			}
		});
		const roof = [
			{ x: a.x, y: c.y },
			{ x: a.x, y: a.y },
			{ x: c.x, y: a.y },
			{ x: c.x, y: c.y }
		];
		vec.strokes.push({ d: pathD(roof), kind: 'main', d0: 0.05 + i * 0.06 });
		// floor lines inside, fine
		for (let fl = 1; fl < 4; fl++) {
			const y = a.y + (bh * fl) / 4;
			vec.strokes.push({ d: `M${(a.x + 4).toFixed(1)} ${y.toFixed(1)}H${(c.x - 4).toFixed(1)}`, kind: 'fine', d0: 0.2 + i * 0.05 });
		}
		vec.labels.push({ x: a.x, y: a.y - 8, t: b.id, d0: 0.35 + i * 0.05 });
	});

	// ground and the ground-loop field
	const g0 = P(-0.02, ground);
	const g1 = P(1.02, ground);
	vec.strokes.push({ d: `M${g0.x.toFixed(1)} ${g0.y.toFixed(1)}H${g1.x.toFixed(1)}`, kind: 'main', d0: 0 });
	const bores = [0.08, 0.16, 0.24, 0.32, 0.4];
	const boreBottom = 0.985;
	bores.forEach((u, i) => {
		const top = P(u, ground + 0.06);
		const bot = P(u, boreBottom);
		vec.strokes.push({ d: `M${top.x.toFixed(1)} ${top.y.toFixed(1)}V${bot.y.toFixed(1)}`, kind: 'dash', d0: 0.25 + i * 0.03 });
		groups.push(outline(new Poly([top, bot]), 0.012, 1.4, 0.6));
	});
	const header = new Poly([P(0.4, ground + 0.06), P(0.02, ground + 0.06), P(0.02, 0.24), ...bezier(P(0.02, 0.24), P(0.02, 0.14), P(0.12, 0.12), P(0.22, 0.13), 16).slice(1)]);
	vec.labels.push({ x: P(0.42, 0.97).x + 6, y: P(0.42, 0.97).y, t: 'ground loop', d0: 0.55 });

	// heat pump (circle) and storage (tank)
	const hp = P(0.3, 0.13);
	const hpR = unit * 0.06;
	const hpPoly = new Poly(circle(hp.x, hp.y, hpR, 40), true);
	groups.push(outline(hpPoly, 0.05, 1.6, 0.9, 14));
	vec.strokes.push({ d: pathD(circle(hp.x, hp.y, hpR, 64), true), kind: 'main', d0: 0.1 });
	vec.strokes.push({ d: pathD(circle(hp.x, hp.y, hpR * 0.55, 48), true), kind: 'fine', d0: 0.25 });
	vec.labels.push({ x: hp.x, y: hp.y - hpR - 10, t: 'heat pump', a: 'middle', d0: 0.4 });

	const tk = { x: P(0.47, 0.04).x, y: P(0.47, 0.04).y, w: unit * 0.09, h: unit * 0.2 };
	const tkPoly = new Poly(roundRect(tk.x, tk.y, tk.w, tk.h, tk.w * 0.5, 8), true);
	groups.push(outline(tkPoly, 0.05, 1.4, 0.85, 10));
	groups.push({
		w: 0.03,
		gen: (_k, _n, r) => [r(), r(), r()],
		pos: (a, b, c, t, f, o) => {
			// stratified tank: dots settle in layers
			const layer = Math.floor(b * 5) / 5 + 0.1;
			o[0] = tk.x + 5 + a * (tk.w - 10) + Math.sin(t * 0.5 + c * TAU) * 1.5;
			o[1] = tk.y + tk.w * 0.5 + layer * (tk.h - tk.w) + (1 - f) * (c - 0.5) * 4;
			o[2] = 0.65;
		}
	});
	vec.strokes.push({ d: pathD(roundRect(tk.x, tk.y, tk.w, tk.h, tk.w * 0.5, 10), true), kind: 'main', d0: 0.14 });
	vec.labels.push({ x: tk.x + tk.w + 8, y: tk.y + 12, t: 'storage', d0: 0.42 });

	// solar field: four tilted panels on the ground, right
	const pv: Pt[][] = [];
	for (let i = 0; i < 4; i++) {
		const u = 0.74 + i * 0.065;
		const a = P(u, ground - 0.015);
		const b = P(u + 0.05, ground - 0.11);
		pv.push([a, b]);
		vec.strokes.push({ d: pathD([a, b]), kind: 'main', d0: 0.18 + i * 0.03 });
		const leg = P(u + 0.035, ground);
		const mid = P(u + 0.035, ground - 0.085);
		vec.strokes.push({ d: pathD([mid, leg]), kind: 'fine', d0: 0.25 + i * 0.03 });
		groups.push(outline(new Poly([a, b]), 0.012, 1.2, 0.9));
	}
	vec.labels.push({ x: P(0.74, ground - 0.15).x, y: P(0.74, ground - 0.15).y, t: 'pv', d0: 0.45 });

	// links: the network itself
	const toward = (p: Pt, q: Pt, lift: number) =>
		bezier(p, { x: lerp(p.x, q.x, 0.25), y: Math.min(p.y, q.y) - lift }, { x: lerp(p.x, q.x, 0.75), y: Math.min(p.y, q.y) - lift }, q, 40);
	const hpEdge = (dx: number, dy: number) => ({ x: hp.x + dx * hpR, y: hp.y + dy * hpR });
	const links: Pt[][] = [
		bezier(hpEdge(-0.7, 0.7), P(0.2, 0.22), P(0.13, 0.22), P(0.13, 0.3), 32),
		bezier(hpEdge(0, 1), P(0.3, 0.3), P(0.355, 0.38), P(0.355, 0.52), 32),
		bezier(hpEdge(0.8, 0.6), P(0.45, 0.26), P(0.59, 0.28), P(0.59, 0.4), 32),
		bezier(hpEdge(1, -0.1), P(0.4, 0.12), P(0.44, 0.13), { x: tk.x, y: tk.y + tk.h * 0.5 }, 24),
		toward(P(0.8, ground - 0.12), { x: tk.x + tk.w, y: tk.y + tk.h * 0.4 }, B.h * 0.08),
		bezier(P(0.79, ground - 0.07), P(0.74, ground - 0.07), P(0.7, 0.55), P(0.66, 0.55), 24)
	];
	links.forEach((pts, i) => {
		const p = new Poly(pts);
		groups.push(stream(p, 0.05 + p.len * 0.00022, { speed: 26 + i * 3, jit: 3.2, size: 0.7, fadeEnds: true }));
		vec.strokes.push({ d: pathD(pts), kind: 'aux', d0: 0.3 + i * 0.05 });
		// a small arrow head two thirds along
		p.at(0.66, tmp);
		const ax = tmp[0];
		const ay = tmp[1];
		const tx = tmp[3];
		const ty = -tmp[2];
		const s = 4.5;
		vec.strokes.push({
			d: `M${(ax - tx * s + tmp[2] * s * 0.7).toFixed(1)} ${(ay - ty * s + tmp[3] * s * 0.7).toFixed(1)}L${ax.toFixed(1)} ${ay.toFixed(1)}L${(ax - tx * s - tmp[2] * s * 0.7).toFixed(1)} ${(ay - ty * s - tmp[3] * s * 0.7).toFixed(1)}`,
			kind: 'aux',
			d0: 0.5 + i * 0.04
		});
	});
	const hdr = header;
	groups.push(stream(hdr, 0.05, { speed: 22, jit: 2.4, size: 0.65 }));
	vec.strokes.push({ d: hdr.d(), kind: 'aux', d0: 0.3 });
	vec.marks.push({ x: hp.x, y: hp.y, r: 2.2, d0: 0.3, fill: true });
	return { fig: new Fig(n, groups, 21), vec };
}

/** ---------- 2. probabilistic forecasting ---------- */
export function probBox(v: View): Box {
	const { w, h, portrait } = v;
	if (portrait) return { x: w * 0.05, y: h * 0.47, w: w * 0.9, h: h * 0.42 };
	return { x: w * 0.07, y: h * 0.41, w: w * 0.86, h: h * 0.48 };
}

export function probabilistic(v: View, n: number): Built {
	const B = probBox(v);
	const P = (u: number, vv: number) => inBox(B, u, vv);
	const now = 0.52;
	const end = 0.86;
	const obs = (u: number) => 0.52 + 0.13 * Math.sin(u * 11 + 0.4) * Math.cos(u * 3.1) + 0.05 * Math.sin(u * 37);
	const med = (u: number) => {
		const k = (u - now) / (end - now);
		return obs(now) + (0.16 * Math.sin(k * 2.4 + 0.2) - 0.05) * k;
	};
	const sig = (u: number) => 0.012 + 0.2 * clamp((u - now) / (end - now)) ** 1.15;
	const groups: Group[] = [];
	const vec = emptyVec();

	// observed: dots tight along the measured line, drifting slowly to the left edge of "now"
	const obsPts: Pt[] = [];
	for (let i = 0; i <= 120; i++) {
		const u = (i / 120) * now;
		obsPts.push(P(u, obs(u)));
	}
	const obsPoly = new Poly(obsPts);
	groups.push(stream(obsPoly, 0.16, { speed: 9, jit: 2, tight: 0.6, size: 0.75 }));
	vec.strokes.push({ d: obsPoly.d(), kind: 'main', d0: 0 });

	// forecast fan: samples flow from "now" outward, spread by the predictive sigma
	groups.push({
		w: 0.58,
		gen: (_k, _n, r) => [r(), gauss(r, 2.3), r()],
		pos: (a, b, c, t, f, o) => {
			const k = frac(a + t * 0.018 * (0.7 + 0.6 * c));
			const u = now + k * (end - now);
			const p = P(u, med(u) + b * sig(u) * (1 - 0.12 * f));
			o[0] = p.x + Math.sin(t * 0.9 + c * TAU) * 1.2;
			o[1] = p.y;
			o[2] = 0.65 + 0.35 * (1 - Math.abs(b) / 2.3);
			o[3] = Math.min(1, k * 14, (1 - k) * 6 + 0.25);
		}
	});

	// the marginal at the horizon, stacked as a dot histogram to the right
	const m = med(end);
	const s = sig(end);
	const bins = 23;
	const vLo = m - 2.6 * s;
	const vHi = m + 2.6 * s;
	const binH = (vHi - vLo) / bins;
	const maxW = 0.12;
	const dens = (vv: number) => Math.exp(-0.5 * ((vv - m) / s) ** 2);
	let binCount: number[] = [];
	let binStart: number[] = [];
	groups.push({
		w: 0.22,
		gen: (k, cnt) => {
			// fill bins in proportion to density; within a bin the dots pack a small grid
			// (three sub-rows) whose width is the density — a silhouette made of dots
			if (k === 0 || binCount.length === 0) {
				const d = Array.from({ length: bins }, (_, i) => dens(vLo + (i + 0.5) * binH));
				const total = d.reduce((p, q) => p + q, 0);
				binCount = d.map((x) => Math.round((x / total) * cnt));
				let diff = cnt - binCount.reduce((p, q) => p + q, 0);
				for (let i = Math.floor(bins / 2); diff !== 0; diff -= Math.sign(diff)) binCount[i] += Math.sign(diff);
				binStart = [];
				binCount.reduce((acc, c, i) => ((binStart[i] = acc), acc + c), 0);
			}
			let bi = 0;
			while (bi < bins - 1 && k >= binStart[bi] + binCount[bi]) bi++;
			return [bi, k - binStart[bi], binCount[bi]];
		},
		pos: (bi, idx, count, t, f, o) => {
			const vv = vLo + (bi + 0.5) * binH;
			const wv = dens(vv) * maxW;
			const sub = 3;
			const cols = Math.max(1, Math.ceil(count / sub));
			const col = idx % cols;
			const row = Math.floor(idx / cols);
			const p = P(end + 0.035 + ((col + 0.5) / cols) * wv, vv);
			const rowH = (B.h * binH) / sub;
			o[0] = p.x + (1 - f) * Math.sin(idx * 12.9 + t) * 1.5;
			o[1] = p.y + (row - (sub - 1) / 2) * rowH * 0.9;
			o[2] = 0.62;
		}
	});

	// vector: median, quantile envelopes, now, density outline
	const line = (fn: (u: number) => number, a: number, b: number) => {
		const pts: Pt[] = [];
		for (let i = 0; i <= 80; i++) {
			const u = a + ((b - a) * i) / 80;
			pts.push(P(u, fn(u)));
		}
		return pts;
	};
	vec.strokes.push({ d: pathD(line(med, now, end)), kind: 'main', d0: 0.12 });
	const z90 = 1.2816;
	const z75 = 0.6745;
	vec.strokes.push({ d: pathD(line((u) => med(u) - z90 * sig(u), now, end)), kind: 'aux', d0: 0.24 });
	vec.strokes.push({ d: pathD(line((u) => med(u) + z90 * sig(u), now, end)), kind: 'aux', d0: 0.24 });
	vec.strokes.push({ d: pathD(line((u) => med(u) - z75 * sig(u), now, end)), kind: 'dash', d0: 0.32 });
	vec.strokes.push({ d: pathD(line((u) => med(u) + z75 * sig(u), now, end)), kind: 'dash', d0: 0.32 });
	const nTop = P(now, 0.02);
	const nBot = P(now, 1.02);
	vec.strokes.push({ d: `M${nTop.x.toFixed(1)} ${nTop.y.toFixed(1)}V${nBot.y.toFixed(1)}`, kind: 'fine', d0: 0.05 });
	vec.labels.push({ x: nTop.x + 6, y: nTop.y + 4, t: 'now', d0: 0.2 });
	const densPts: Pt[] = [];
	for (let i = 0; i <= 64; i++) {
		const vv = vLo + ((vHi - vLo) * i) / 64;
		densPts.push(P(end + 0.035 + dens(vv) * maxW + 0.004, vv));
	}
	vec.strokes.push({ d: pathD(densPts), kind: 'main', d0: 0.45 });
	const ax = P(end + 0.035, vLo);
	const ay = P(end + 0.035, vHi);
	vec.strokes.push({ d: `M${ax.x.toFixed(1)} ${ax.y.toFixed(1)}V${ay.y.toFixed(1)}`, kind: 'fine', d0: 0.4 });
	const lab = (q: number, t: string, d0: number) => {
		const p = P(end, med(end) + q * sig(end));
		vec.labels.push({ x: p.x - 6, y: p.y + 3.5, t, a: 'end', d0, kind: 'num' });
	};
	if (!v.portrait) {
		lab(-z90, 'p90', 0.55);
		lab(0, 'p50', 0.5);
		lab(z90, 'p10', 0.55);
	}
	const mid = P(now + 0.02, med(now + 0.25 * (end - now)) - 1.6 * sig(now + 0.6 * (end - now)) - 0.05);
	vec.labels.push({ x: mid.x + 6, y: mid.y, t: 'posterior predictive', d0: 0.6 });
	return { fig: new Fig(n, groups, 31), vec };
}

/** ---------- 3. ML forecasting and control (transfer) ---------- */
export function mlBox(v: View): Box {
	const { w, h, portrait } = v;
	if (portrait) return { x: w * 0.05, y: h * 0.42, w: w * 0.9, h: h * 0.5 };
	return { x: w * 0.06, y: h * 0.2, w: w * 0.54, h: h * 0.7 };
}

export function ml(v: View, n: number): Built {
	const B = mlBox(v);
	const P = (u: number, vv: number) => inBox(B, u, vv);
	const groups: Group[] = [];
	const vec = emptyVec();
	const pattern = (x: number, y: number) =>
		0.5 + 0.5 * Math.sin(x * 7.2 + y * 3.1) * Math.cos(y * 5.3 - x * 2.2 + 0.7);

	const grid = (u0: number, v0: number, u1: number, v1: number, learned: number, d0: number, label: string) => {
		const a = P(u0, v0);
		const b = P(u1, v1);
		const gw = b.x - a.x;
		const gh = b.y - a.y;
		const cols = Math.max(8, Math.round(gw / 9));
		const rows = Math.max(10, Math.round(gh / 9));
		groups.push({
			w: 0.23,
			gen: (k, _cnt, r) => [k % (cols * rows), r(), r()],
			pos: (cell, c1, c2, t, f, o) => {
				const ix = cell % cols;
				const iy = Math.floor(cell / cols);
				const x = ix / (cols - 1);
				const y = iy / (rows - 1);
				// learned weight: a moving pattern; the target only partly carries it
				const pa = pattern(x + t * 0.03, y);
				const pb = 0.5 + 0.5 * Math.sin(x * 4.0 - y * 6.0 + 1.9 + t * 0.05);
				const p = lerp(pb, pa, learned);
				o[0] = a.x + x * gw + (c1 - 0.5) * 3 * (1 - f);
				o[1] = a.y + y * gh + (c2 - 0.5) * 3 * (1 - f);
				o[2] = 0.25 + 1.15 * p * p;
				o[3] = 0.35 + 0.65 * p;
			}
		});
		const cs = 7;
		vec.strokes.push({ d: pathD([a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }], true), kind: 'fine', d0 });
		// corner ticks, slightly outside the frame
		const ticks = `M${a.x - 5} ${a.y + cs}V${a.y - 5}H${a.x + cs}M${b.x - cs} ${a.y - 5}H${b.x + 5}V${a.y + cs}M${b.x + 5} ${b.y - cs}V${b.y + 5}H${b.x - cs}M${a.x + cs} ${b.y + 5}H${a.x - 5}V${b.y - cs}`;
		vec.strokes.push({ d: ticks, kind: 'main', d0: d0 + 0.05 });
		vec.labels.push({ x: a.x - 5, y: b.y + 20, t: label, d0: d0 + 0.3 });
		return { a, b };
	};
	const A = grid(0.02, 0.06, 0.32, 0.6, 1, 0.02, 'source · building a');
	const Bg = grid(0.44, 0.3, 0.7, 0.6, 0.62, 0.1, 'target · building b');

	// the transfer arc, over the top
	const p0 = { x: (A.a.x + A.b.x) / 2, y: A.a.y - 14 };
	const p3 = { x: (Bg.a.x + Bg.b.x) / 2, y: Bg.a.y - 14 };
	const arcPts = bezier(p0, { x: p0.x + (p3.x - p0.x) * 0.15, y: p0.y - B.h * 0.2 }, { x: p3.x - (p3.x - p0.x) * 0.1, y: p0.y - B.h * 0.2 }, p3, 72);
	const arc = new Poly(arcPts);
	groups.push(stream(arc, 0.2, { speed: 70, jit: 5, tight: 0.75, size: 0.7, fadeEnds: true }));
	vec.strokes.push({ d: arc.d(), kind: 'main', d0: 0.3 });
	arc.at(0.985, tmp);
	const tipX = p3.x;
	const tipY = p3.y;
	vec.strokes.push({ d: `M${tipX - 5} ${tipY - 7}L${tipX} ${tipY}L${tipX + 5} ${tipY - 7}`, kind: 'main', d0: 0.55 });
	arc.at(0.5, tmp);
	vec.labels.push({ x: tmp[0], y: tmp[1] - 16, t: 'transfer', a: 'middle', d0: 0.55 });

	// forecast line under the target: measured dots, then the forecast continuing
	const fy = (u: number) => 0.86 + 0.045 * Math.sin(u * 19) + 0.02 * Math.sin(u * 47 + 1);
	const nowU = 0.56;
	const meas: Pt[] = [];
	for (let i = 0; i <= 90; i++) {
		const u = 0.02 + (i / 90) * (nowU - 0.02);
		meas.push(P(u, fy(u)));
	}
	const fc: Pt[] = [];
	for (let i = 0; i <= 40; i++) {
		const u = nowU + (i / 40) * 0.2;
		fc.push(P(u, fy(u) * 0.6 + 0.86 * 0.4));
	}
	groups.push(stream(new Poly(meas), 0.11, { speed: 8, jit: 2.2, size: 0.7 }));
	groups.push(stream(new Poly(fc), 0.03, { speed: 14, jit: 1.2, size: 0.6 }));
	vec.strokes.push({ d: pathD(meas), kind: 'aux', d0: 0.35 });
	vec.strokes.push({ d: pathD(fc), kind: 'dash', d0: 0.5 });
	const nt = P(nowU, 0.79);
	const nb = P(nowU, 0.95);
	vec.strokes.push({ d: `M${nt.x} ${nt.y}V${nb.y}`, kind: 'fine', d0: 0.45 });
	const fl = P(nowU + 0.21, 0.86);
	vec.labels.push({ x: fl.x + 6, y: fl.y + 4, t: 'forecast', d0: 0.65 });
	return { fig: new Fig(n, groups, 41), vec };
}

/** Quality colour for exergy: high (warm) -> low (cool), in the photo's own two families. */
export function quality(q: number, o: Out) {
	const hi = [0.86, 0.45, 0.13];
	const mid = [0.7, 0.6, 0.46];
	const lo = [0.28, 0.43, 0.64];
	const t = clamp(q);
	const [a, b, k] = t > 0.5 ? [mid, hi, (t - 0.5) * 2] : [lo, mid, t * 2];
	o[4] = lerp(a[0], b[0], k);
	o[5] = lerp(a[1], b[1], k);
	o[6] = lerp(a[2], b[2], k);
}

/** ---------- 4. exergy ---------- */
export function exergyBox(v: View): Box {
	const { w, h, portrait } = v;
	if (portrait) return { x: w * 0.04, y: h * 0.4, w: w * 0.92, h: h * 0.42 };
	return { x: w * 0.05, y: h * 0.15, w: w * 0.9, h: h * 0.56 };
}

export function exergy(v: View, n: number): Built {
	const B = exergyBox(v);
	const P = (u: number, vv: number) => inBox(B, u, vv);
	const W0 = 0.44;
	const top = (u: number) => 0.16 + 0.07 * Math.sin(u * 3.2 + 0.3);
	const branches = [
		{ u: 0.3, r: 0.1 },
		{ u: 0.52, r: 0.09 },
		{ u: 0.72, r: 0.08 }
	];
	const removedBefore = (u: number) =>
		branches.reduce((s, b) => s + b.r * sstep(b.u - 0.03, b.u + 0.05, u), 0);
	const bottom = (u: number) => top(u) + W0 - removedBefore(u);
	const branchPath = (bi: number) => {
		const b = branches[bi];
		const lo = branches.slice(0, bi).reduce((s, x) => s + x.r, 0);
		// centre of this branch's share where it leaves
		const y0 = top(b.u) + W0 - lo - b.r / 2;
		return { b, lo, y0 };
	};
	const groups: Group[] = [];
	const vec = emptyVec();
	const brLen = 0.16;
	groups.push({
		w: 1,
		gen: (_k, _n, r) => [r(), r() * W0, r()],
		pos: (a, lane, c, t, f, o) => {
			const s = frac(a + t * 0.022 * (0.75 + 0.5 * c));
			const u = -0.02 + s * 1.08;
			// which branch does this lane leave by (lanes counted from the bottom)
			let acc = 0;
			let leave = -1;
			for (let i = 0; i < branches.length; i++) {
				if (lane < acc + branches[i].r) {
					leave = i;
					break;
				}
				acc += branches[i].r;
			}
			const jitter = (1 - 0.6 * f) * 0.006 * Math.sin(t * 1.1 + c * 40);
			let x: number;
			let y: number;
			let q: number;
			let alpha = Math.min(1, s * 20, (1 - s) * 20);
			if (leave >= 0 && u > branches[leave].u) {
				const { b, lo } = branchPath(leave);
				const k = (u - b.u) / brLen;
				if (k > 1) alpha = 0;
				const kk = clamp(k);
				// curve down and out: each dot keeps its place within the branch's share
				const y0 = top(b.u) + W0 - lane;
				const ux = b.u + kk * brLen * 0.75;
				const ey = 1.02 - (lane - lo) * 0.6;
				y = y0 + (ey - y0) * (kk * kk * (3 - 2 * kk));
				x = ux;
				q = (1 - b.u * 0.8) * (1 - 0.8 * kk);
				alpha *= 1 - kk * 0.65;
			} else {
				x = u;
				y = top(u) + (W0 - lane);
				q = 1 - 0.78 * clamp(u);
			}
			const p = P(x, y + jitter);
			o[0] = p.x;
			o[1] = p.y;
			o[2] = 0.6 + 0.45 * c;
			o[3] = alpha;
			quality(q, o);
			o[7] = 0.82;
		}
	});

	// vector: top edge, stepped bottom edge, branch outlines
	const N = 120;
	const topPts: Pt[] = [];
	const botPts: Pt[] = [];
	for (let i = 0; i <= N; i++) {
		const u = i / N;
		topPts.push(P(u, top(u)));
		botPts.push(P(u, bottom(u)));
	}
	vec.strokes.push({ d: pathD(topPts), kind: 'main', d0: 0 });
	vec.strokes.push({ d: pathD(botPts), kind: 'main', d0: 0.08 });
	branches.forEach((b, i) => {
		const { lo } = branchPath(i);
		for (const edge of [lo, lo + b.r]) {
			const pts: Pt[] = [];
			const y0 = top(b.u) + W0 - edge;
			for (let j = 0; j <= 30; j++) {
				const k = j / 30;
				const ey = 1.02 - (edge - lo) * 0.6;
				pts.push(P(b.u + k * brLen * 0.75, y0 + (ey - y0) * (k * k * (3 - 2 * k))));
			}
			vec.strokes.push({ d: pathD(pts), kind: edge === lo ? 'aux' : 'fine', d0: 0.25 + i * 0.08 });
		}
		const lp = P(b.u + brLen * 0.78, 1.04);
		vec.labels.push({ x: lp.x + 4, y: lp.y + 4, t: 'destroyed', d0: 0.45 + i * 0.08 });
	});
	const inL = P(0, top(0) - 0.05);
	vec.labels.push({ x: inL.x, y: inL.y, t: 'exergy in', d0: 0.3 });
	const outL = P(1, top(1) - 0.05);
	vec.labels.push({ x: outL.x, y: outL.y, t: 'useful out', a: 'end', d0: 0.6 });
	return { fig: new Fig(n, groups, 51), vec };
}

/** ---------- 5. projects and software: dots trace the cards ---------- */
export type Rect = { x: number; y: number; w: number; h: number };

export function work(v: View, n: number, cards: Rect[], projects: Rect[]): Built {
	const groups: Group[] = [];
	const vec = emptyVec();
	const glyph = (i: number, r: Rect): Group => {
		const gx = r.x + r.w - 92;
		const gy = r.y + 26;
		const gw = 66;
		const gh = 44;
		return {
			w: 0.05,
			gen: (_k, _n, rr) => [rr(), rr(), rr()],
			pos: (a, b, c, t, f, o) => {
				let x = 0;
				let y = 0;
				if (i === 0) {
					// heat pump: a ring that turns
					const ang = a * TAU + t * 0.6;
					const rad = 17 + (b - 0.5) * 6 * (1 - 0.6 * f);
					x = gx + gw / 2 + Math.cos(ang) * rad;
					y = gy + gh / 2 + Math.sin(ang) * rad;
				} else if (i === 1) {
					// time series: a wave travelling right
					x = gx + a * gw;
					y = gy + gh / 2 + Math.sin(a * 9 - t * 1.4) * 12 + (b - 0.5) * 5 * (1 - 0.6 * f);
				} else if (i === 2) {
					// exergy: a band that narrows
					x = gx + frac(a + t * 0.05) * gw;
					const wv = 20 * (1 - 0.65 * frac(a + t * 0.05));
					y = gy + gh / 2 + (b - 0.5) * wv * 2;
				} else {
					// validator: a checked grid
					const ix = Math.floor(a * 6);
					const iy = Math.floor(b * 4);
					x = gx + 6 + ix * 11 + (c - 0.5) * 1.5;
					y = gy + 4 + iy * 11 + (frac(c * 7) - 0.5) * 1.5;
				}
				o[0] = x;
				o[1] = y;
				o[2] = 0.55;
			}
		};
	};
	cards.forEach((r, i) => {
		const pts = roundRect(r.x, r.y, r.w, r.h, 24, 8);
		const p = new Poly(pts, true);
		groups.push(outline(p, 0.16, 2.4, 0.7, 20));
		groups.push(glyph(i, r));
		vec.strokes.push({ d: pathD(roundRect(r.x, r.y, r.w, r.h, 24, 12), true), kind: 'main', d0: 0.05 + i * 0.07 });
	});
	projects.forEach((r, i) => {
		const pts = roundRect(r.x, r.y, r.w, r.h, 16, 6);
		const p = new Poly(pts, true);
		groups.push(outline(p, 0.05, 6, 0.6, 4));
		vec.strokes.push({ d: pathD(roundRect(r.x, r.y, r.w, r.h, 16, 10), true), kind: 'dash', d0: 0.2 + i * 0.06 });
	});
	if (!cards.length) groups.push({ w: 1, gen: (_k, _n, r) => [r(), r(), 0], pos: (a, b, _c, _t, _f, o) => ((o[0] = a * v.w), (o[1] = b * v.h), (o[3] = 0)) });
	return { fig: new Fig(n, groups, 61), vec };
}

/** ---------- 6. publications: topic marks on each row (document coordinates) ---------- */
export type Marker = { x: number; y: number; w: number; h: number; topic: string };

export function papers(_v: View, n: number, marks: Marker[]): Built {
	const groups: Group[] = [];
	if (!marks.length) {
		groups.push({ w: 1, gen: (_k, _n, r) => [r(), r(), 0], pos: (_a, _b, _c, _t, _f, o) => (o[3] = 0) });
		return { fig: new Fig(n, groups, 71), vec: emptyVec() };
	}
	// a thread through all marks
	const thread: Pt[] = [];
	marks.forEach((m) => thread.push({ x: m.x + m.w / 2, y: m.y + m.h / 2 }));
	const tp = new Poly(thread);
	groups.push(stream(tp, 0.22, { speed: 40, jit: 1.2, size: 0.45 }));
	marks.forEach((m) => {
		const cx = m.x + m.w / 2;
		const cy = m.y + m.h / 2;
		groups.push({
			w: 0.078,
			gen: (_k, _n, r) => [r(), gauss(r, 2.2), r()],
			pos: (a, b, c, t, f, o) => {
				let x = cx;
				let y = cy;
				const j = 1 - 0.55 * f;
				if (m.topic === 'network') {
					// three nodes on a curved link
					const k = frac(a + t * 0.08);
					const nodes = [
						[-0.4, 0.22],
						[0, -0.25],
						[0.4, 0.18]
					];
					if (c < 0.45) {
						const nd = nodes[Math.floor(c * 6.6) % 3];
						const ang = a * TAU;
						x = cx + nd[0] * m.w + Math.cos(ang) * 6;
						y = cy + nd[1] * m.h + Math.sin(ang) * 6;
					} else {
						const seg = k < 0.5 ? 0 : 1;
						const kk = (k - seg * 0.5) * 2;
						const p0 = nodes[seg];
						const p1 = nodes[seg + 1];
						x = cx + lerp(p0[0], p1[0], kk) * m.w;
						y = cy + lerp(p0[1], p1[1], kk) * m.h - Math.sin(kk * Math.PI) * 6 + b * 1.4 * j;
					}
				} else if (m.topic === 'probabilistic') {
					// a small bell of samples
					const u = b / 2.2;
					x = cx + u * m.w * 0.42;
					const hgt = Math.exp(-0.5 * b * b);
					y = cy + m.h * 0.32 - a * hgt * m.h * 0.62;
				} else if (m.topic === 'ml') {
					// a transfer arc between two small grids
					if (c < 0.6) {
						const side = c < 0.3 ? -1 : 1;
						x = cx + side * m.w * 0.3 + (frac(a * 5) - 0.5) * m.w * 0.22;
						y = cy + m.h * 0.12 + (frac(a * 13) - 0.5) * m.h * 0.42;
					} else {
						const k = frac(a + t * 0.2);
						x = cx + lerp(-0.3, 0.3, k) * m.w;
						y = cy - m.h * 0.18 - Math.sin(k * Math.PI) * m.h * 0.24 + b * j;
					}
				} else {
					// exergy: a tapering band
					const k = frac(a + t * 0.06);
					x = cx + (k - 0.5) * m.w * 0.9;
					y = cy + (b / 2.2) * m.h * 0.3 * (1 - 0.7 * k);
				}
				o[0] = x;
				o[1] = y;
				o[2] = 0.5;
			}
		});
	});
	return { fig: new Fig(n, groups, 71), vec: emptyVec() };
}
