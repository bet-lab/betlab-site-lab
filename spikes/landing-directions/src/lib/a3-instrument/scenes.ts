// Geometry for the A3 stage: every scene is a list of polylines (and a few translucent fills) in
// one world space, y up, ground at y = 0. Pure data, no three.js — the stage turns them into
// line batches. All numbers drawn or labelled here are illustrative.
import { hex, mixRGB, type Poly, type RGB, type V3 } from './lines.js';

export const C = {
	line: hex('#a9c4ff'),
	white: hex('#e8eef5'),
	cold: hex('#6f9bff'),
	heat: hex('#ffb547'),
	hot: hex('#ff6a3d'),
	ash: hex('#3b4a63')
};

const TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
	const t = clamp01((v - a) / (b - a));
	return t * t * (3 - 2 * t);
};

export type Anchor = { key: string; pos: V3; text: string; short?: string; dir: 'l' | 'r' | 'u' | 'd'; tone?: 'heat' | 'plain' };

// ---------------------------------------------------------------------------------------------
// Opening: one district drawn in light — buildings, an energy plant, a borehole field, pipes.

type Box = { x: number; z: number; w: number; d: number; h: number; pv?: boolean };
export const BUILDINGS: Box[] = [
	{ x: -5.4, z: -2.0, w: 2.2, d: 2.0, h: 3.0 },
	{ x: -2.5, z: -2.6, w: 1.8, d: 1.6, h: 5.1 },
	{ x: 0.3, z: -2.3, w: 2.4, d: 1.8, h: 2.1, pv: true },
	{ x: -4.9, z: 1.5, w: 1.6, d: 2.2, h: 1.8 },
	{ x: -1.9, z: 1.5, w: 2.6, d: 1.6, h: 3.9 },
	{ x: 1.4, z: 1.7, w: 1.6, d: 1.6, h: 6.6 },
	{ x: 4.1, z: -2.0, w: 2.0, d: 2.2, h: 2.7, pv: true },
	{ x: 4.3, z: 2.2, w: 1.8, d: 1.4, h: 1.5 }
];
export const PLANT = { x: 7.6, z: 0.0 };
const FLOOR = 0.3;
const HMAX = 7;

function boxPolys(b: Box, col: RGB, edgeA: number, floorA: number, dOff = 0, mull = true): Poly[] {
	const x0 = b.x - b.w / 2,
		x1 = b.x + b.w / 2,
		z0 = b.z - b.d / 2,
		z1 = b.z + b.d / 2;
	const out: Poly[] = [];
	const dy = (y: number) => dOff + (y / HMAX) * 0.78;
	for (const [x, z] of [
		[x0, z0],
		[x1, z0],
		[x1, z1],
		[x0, z1]
	])
		out.push({ pts: [[x, 0, z], [x, b.h, z]], color: col, alpha: edgeA, width: 1.25, d: [dy(0), dy(b.h)] });
	const ring = (y: number): V3[] => [
		[x0, y, z0],
		[x1, y, z0],
		[x1, y, z1],
		[x0, y, z1],
		[x0, y, z0]
	];
	out.push({ pts: ring(0), color: col, alpha: edgeA * 0.8, width: 1.1, d: [dy(0), dy(0) + 0.08] });
	out.push({ pts: ring(b.h), color: col, alpha: edgeA, width: 1.25, d: [dy(b.h), dy(b.h) + 0.08] });
	const floors = Math.floor(b.h / FLOOR);
	for (let f = 1; f < floors; f++) {
		const y = f * FLOOR;
		if (b.h - y < FLOOR * 0.6) continue;
		out.push({ pts: ring(y), color: col, alpha: floorA, width: 0.8, d: [dy(y), dy(y) + 0.06] });
	}
	if (mull) {
		// Mullions on the two faces that look at the camera (+x and +z faces).
		const step = 0.42;
		for (let x = x0 + step; x < x1 - step * 0.5; x += step)
			out.push({ pts: [[x, 0, z1], [x, b.h, z1]], color: col, alpha: floorA * 0.55, width: 0.7, d: [dy(0), dy(b.h)] });
		for (let z = z0 + step; z < z1 - step * 0.5; z += step)
			out.push({ pts: [[x1, 0, z], [x1, b.h, z]], color: col, alpha: floorA * 0.55, width: 0.7, d: [dy(0), dy(b.h)] });
	}
	if (b.pv) {
		// Rooftop PV rows: short raked lines.
		for (let z = z0 + 0.2; z < z1 - 0.1; z += 0.26)
			out.push({
				pts: [
					[x0 + 0.18, b.h + 0.02, z],
					[x1 - 0.18, b.h + 0.14, z]
				],
				color: C.heat,
				alpha: 0.42,
				width: 0.9,
				d: [dy(b.h) + 0.05, dy(b.h) + 0.12]
			});
	}
	return out;
}

function ringPts(cx: number, y: number, cz: number, r: number, n = 56): V3[] {
	const p: V3[] = [];
	for (let i = 0; i <= n; i++) p.push([cx + r * Math.cos((i / n) * TAU), y, cz + r * Math.sin((i / n) * TAU)]);
	return p;
}

function plantPolys(col: RGB): Poly[] {
	const out: Poly[] = [];
	const { x, z } = PLANT;
	// Hyperboloid tower drawn with its two families of ruled lines.
	const H = 2.6,
		rb = 1.0,
		rw = 0.58,
		rt = 0.72;
	const r = (y: number) => {
		const t = y / H;
		return t < 0.68 ? rb + (rw - rb) * Math.sin(((t / 0.68) * Math.PI) / 2) : rw + (rt - rw) * ((t - 0.68) / 0.32) ** 1.6;
	};
	const tz = z - 0.6;
	for (const y of [0, H])
		out.push({ pts: ringPts(x, y, tz, r(y)), color: col, alpha: 0.95, width: 1.2, d: [0.05 + (y / HMAX) * 0.78, 0.18 + (y / HMAX) * 0.78] });
	for (let k = 1; k < 9; k++) {
		const y = (k / 9) * H;
		out.push({ pts: ringPts(x, y, tz, r(y), 48), color: col, alpha: 0.18, width: 0.75, d: [(y / HMAX) * 0.78, (y / HMAX) * 0.78 + 0.08] });
	}
	const M = 28;
	for (let i = 0; i < M; i++) {
		for (const twist of [0.55, -0.55]) {
			const pts: V3[] = [];
			for (let s = 0; s <= 16; s++) {
				const y = (s / 16) * H;
				const a = (i / M) * TAU + twist * (y / H);
				pts.push([x + r(y) * Math.cos(a), y, tz + r(y) * Math.sin(a)]);
			}
			out.push({ pts, color: col, alpha: 0.26, width: 0.75, d: [0.02, 0.02 + (H / HMAX) * 0.78] });
		}
	}
	// Two storage tanks.
	for (const [tx, tzz] of [
		[x - 0.7, z + 1.7],
		[x + 0.7, z + 1.7]
	]) {
		const hT = 1.5,
			rT = 0.48;
		for (let k = 0; k <= 5; k++) {
			const y = (k / 5) * hT;
			out.push({
				pts: ringPts(tx, y, tzz, rT, 40),
				color: col,
				alpha: k === 0 || k === 5 ? 0.9 : 0.2,
				width: k === 0 || k === 5 ? 1.1 : 0.75,
				d: [(y / HMAX) * 0.78, (y / HMAX) * 0.78 + 0.08]
			});
		}
		for (let i = 0; i < 8; i++) {
			const a = (i / 8) * TAU + 0.3;
			out.push({
				pts: [
					[tx + rT * Math.cos(a), 0, tzz + rT * Math.sin(a)],
					[tx + rT * Math.cos(a), hT, tzz + rT * Math.sin(a)]
				],
				color: col,
				alpha: 0.35,
				width: 0.8,
				d: [0, (hT / HMAX) * 0.78]
			});
		}
	}
	return out;
}

function groundPolys(): Poly[] {
	const out: Poly[] = [];
	const R = 11;
	const fall = (x: number, z: number) => {
		const r = Math.hypot(x * 0.8, z * 1.25) / R;
		return 0.15 * Math.max(0, 1 - r) ** 1.4;
	};
	for (let gx = -10; gx <= 11; gx += 1) {
		const pts: V3[] = [],
			al: number[] = [];
		for (let k = 0; k <= 24; k++) {
			const z = -7 + (14 * k) / 24;
			pts.push([gx, 0, z]);
			al.push(fall(gx, z));
		}
		out.push({ pts, color: C.line, alpha: al, width: 0.7, d: [0, 0.12] });
	}
	for (let gz = -7; gz <= 7; gz += 1) {
		const pts: V3[] = [],
			al: number[] = [];
		for (let k = 0; k <= 30; k++) {
			const x = -10 + (21 * k) / 30;
			pts.push([x, 0, gz]);
			al.push(fall(x, gz));
		}
		out.push({ pts, color: C.line, alpha: al, width: 0.7, d: [0, 0.12] });
	}
	return out;
}

/** Borehole field under the plant: nine U-tubes going down, drawn cold. */
export function underPolys(): Poly[] {
	const out: Poly[] = [];
	const D = 2.2;
	for (let i = 0; i < 3; i++)
		for (let j = 0; j < 3; j++) {
			const x = PLANT.x - 0.9 + i * 0.9,
				z = PLANT.z + 3.4 + j * 0.9;
			const pts: V3[] = [];
			for (let k = 0; k <= 12; k++) pts.push([x - 0.07, -(D * k) / 12, z]);
			for (let k = 0; k <= 8; k++) {
				const a = Math.PI + (k / 8) * Math.PI;
				pts.push([x + 0.07 * Math.cos(a), -D + 0.07 * Math.sin(a), z]);
			}
			for (let k = 12; k >= 0; k--) pts.push([x + 0.07, -(D * k) / 12, z]);
			out.push({ pts, color: C.cold, alpha: 0.55, width: 0.9, d: [0.02, 0.5] });
			out.push({ pts: ringPts(x, 0, z, 0.12, 16), color: C.cold, alpha: 0.6, width: 0.8, d: [0, 0.05] });
		}
	return out;
}

export function districtPolys(): Poly[] {
	return [...groundPolys(), ...BUILDINGS.flatMap((b, i) => boxPolys(b, C.line, 0.9, 0.2, i * 0.015)), ...plantPolys(C.line)];
}

/** Heating network: supply (warm) out from the plant, return (cool) back; power lines behind. */
export function networkPolys(): Poly[] {
	const out: Poly[] = [];
	const y = 0.05;
	const sep = 0.13;
	const trunkZ = 0;
	const x0 = PLANT.x - 1.1;
	// Trunk.
	out.push({ pts: [[x0, y, trunkZ + sep], [-6.6, y, trunkZ + sep]], color: C.heat, alpha: 0.95, width: 1.5, d: [0, 0.5], flow: 0.42 });
	out.push({ pts: [[-6.6, y, trunkZ - sep], [x0, y, trunkZ - sep]], color: C.cold, alpha: 0.95, width: 1.5, d: [0, 0.5], flow: 0.42 });
	// Branches to each building's nearer face.
	for (const b of BUILDINGS) {
		const zf = b.z > 0 ? b.z - b.d / 2 : b.z + b.d / 2;
		const s = Math.sign(b.z);
		const dStart = ((x0 - b.x) / (x0 + 6.6)) * 0.5;
		out.push({
			pts: [
				[b.x + sep, y, trunkZ + sep * s],
				[b.x + sep, y, zf]
			],
			color: C.heat,
			alpha: 0.9,
			width: 1.2,
			d: [dStart, dStart + 0.12],
			flow: 0.42
		});
		out.push({
			pts: [
				[b.x - sep, y, zf],
				[b.x - sep, y, trunkZ - sep * s]
			],
			color: C.cold,
			alpha: 0.9,
			width: 1.2,
			d: [dStart, dStart + 0.12],
			flow: 0.42
		});
		// Riser inside the building.
		out.push({
			pts: [
				[b.x, y, zf + s * 0.2],
				[b.x, b.h * 0.92, zf + s * 0.2]
			],
			color: C.heat,
			alpha: 0.35,
			width: 0.8,
			d: [dStart + 0.12, dStart + 0.3],
			flow: 0.3
		});
	}
	// Link plant ↔ borehole field.
	out.push({
		pts: [
			[PLANT.x, y, PLANT.z + 0.6],
			[PLANT.x, y, PLANT.z + 3.4]
		],
		color: C.cold,
		alpha: 0.9,
		width: 1.2,
		d: [0, 0.15],
		flow: 0.42
	});
	// Power: poles and two sagging conductors behind the district, from the PV roofs to the plant.
	const zP = -4.6;
	const poles = [-7, -4.2, -1.4, 1.4, 4.2, 7];
	for (const [i, px] of poles.entries())
		out.push({ pts: [[px, 0, zP], [px, 1.7, zP], [px - 0.3, 1.7, zP], [px + 0.3, 1.7, zP]], color: C.white, alpha: 0.5, width: 0.9, d: [0.05 + i * 0.06, 0.1 + i * 0.06] });
	for (const off of [-0.25, 0.25]) {
		const pts: V3[] = [];
		for (let i = 0; i < poles.length - 1; i++)
			for (let k = 0; k <= 12; k++) {
				if (i > 0 && k === 0) continue;
				const t = k / 12;
				const xx = poles[i] + (poles[i + 1] - poles[i]) * t + off;
				pts.push([xx, 1.7 - 0.32 * Math.sin(Math.PI * t), zP]);
			}
		out.push({ pts, color: C.white, alpha: 0.8, width: 1.0, d: [0.05, 0.4], flow: 0.6 });
	}
	return out;
}

export const MAP_ANCHORS: Anchor[] = [
	{ key: 'network', pos: [-3.6, 0.05, 0], text: '01 · Networks', dir: 'd' },
	{ key: 'probabilistic', pos: [1.4, 6.6, 1.7], text: '02 · Uncertainty', dir: 'u' },
	{ key: 'ml', pos: [-2.5, 5.1, -2.6], text: '03 · Learning', dir: 'l' },
	{ key: 'exergy', pos: [PLANT.x, 2.6, PLANT.z - 0.6], text: '04 · Exergy', dir: 'r' }
];
export const NET_ANCHORS: Anchor[] = [
	{ key: 'sup', pos: [2.8, 0.05, 0.13], text: 'Supply · 45 °C', dir: 'u', tone: 'heat' },
	{ key: 'ret', pos: [-1.0, 0.05, -0.13], text: 'Return · 35 °C', dir: 'd' },
	{ key: 'pv', pos: [-2.8, 1.45, -4.6], text: 'PV feed-in · 120 kW', short: 'PV · 120 kW', dir: 'u' },
	{ key: 'bh', pos: [PLANT.x, -1.6, PLANT.z + 4.3], text: 'Ground loop · 9 boreholes', short: 'Ground loop', dir: 'l' }
];

// ---------------------------------------------------------------------------------------------
// Uncertainty: one value spreads into a distribution; other cases rise behind it as ridges.

export const PROB = { x0: -6, x1: 6, n: 160, zFront: 1.6, base: 0 };
const gauss = (x: number, mu: number, s: number) => Math.exp(-0.5 * ((x - mu) / s) ** 2);

/** Front ridge for a spread s in [0,1]: a needle at s = 0, the full distribution at s = 1. */
export function frontRidge(s: number): { curve: V3[]; mu: number; sigma: number; peak: number } {
	const mu = 0.4,
		sig = Math.max(0.04, 0.04 + (1.25 - 0.04) * s);
	const peak = 3.0 * (1 - 0.32 * s);
	const curve: V3[] = [];
	for (let i = 0; i <= PROB.n; i++) {
		const x = PROB.x0 + ((PROB.x1 - PROB.x0) * i) / PROB.n;
		curve.push([x, peak * gauss(x, mu, sig), PROB.zFront]);
	}
	return { curve, mu, sigma: sig, peak };
}

export function frontPolys(s: number): Poly[] {
	const { curve, mu, peak } = frontRidge(s);
	const col = curve.map((p) => mixRGB(C.cold, C.white, clamp01(p[1] / 2.4)));
	return [
		{ pts: curve, color: col, alpha: 1, width: 1.6, d: [0, 1] },
		{ pts: [[mu, 0, PROB.zFront], [mu, peak, PROB.zFront]], color: C.heat, alpha: 0.9, width: 1.1, d: [0, 0.6] }
	];
}

/** Fill under the front ridge between P10 and P90. */
export function frontFill(s: number) {
	const { curve, mu, sigma } = frontRidge(s);
	const lo = mu - 1.2816 * sigma,
		hi = mu + 1.2816 * sigma;
	const keep = curve.filter((p) => p[0] >= lo && p[0] <= hi);
	const base = keep.map((p) => [p[0], 0, p[2]] as V3);
	return [
		{
			lo: base,
			hi: keep,
			c: keep.map((p) => [...mixRGB(C.cold, C.line, clamp01(p[1] / 2.4)), 0.16] as [number, number, number, number]),
			d: keep.map(() => 0)
		}
	];
}

export function probAxisPolys(): Poly[] {
	const out: Poly[] = [];
	const z = PROB.zFront + 0.02;
	out.push({ pts: [[PROB.x0, 0, z], [PROB.x1, 0, z]], color: C.line, alpha: 0.7, width: 1, d: [0, 0.5] });
	for (let x = PROB.x0; x <= PROB.x1 + 1e-6; x += 0.5) {
		const major = Math.abs(x - Math.round(x)) < 1e-6;
		out.push({ pts: [[x, 0, z], [x, major ? -0.22 : -0.11, z]], color: C.line, alpha: major ? 0.6 : 0.35, width: 0.8, d: [0.25, 0.3] });
	}
	return out;
}

/** Quantile ticks (P10, P50, P90) for the current spread. */
export function quantilePolys(s: number): Poly[] {
	const { mu, sigma } = frontRidge(s);
	const z = PROB.zFront + 0.02;
	return [-1.2816, 0, 1.2816].map((k) => ({
		pts: [[mu + k * sigma, -0.36, z], [mu + k * sigma, 0, z]] as V3[],
		color: C.heat,
		alpha: k === 0 ? 1 : 0.8,
		width: 1.2,
		d: [0, 0.2] as [number, number]
	}));
}

export const RIDGES = 8;
export function backRidgePolys(): Poly[] {
	const out: Poly[] = [];
	for (let r = 0; r < RIDGES; r++) {
		const z = PROB.zFront - 0.85 * (r + 1);
		const mu = 0.4 + 1.5 * Math.sin(r * 1.7 + 0.6) * (0.4 + r * 0.07);
		const sig = 0.75 + 0.55 * (0.5 + 0.5 * Math.sin(r * 2.3 + 1.1)) + r * 0.05;
		const bi = r % 3 === 1 ? 0.45 : 0; // a few cases are bimodal
		const peak = 2.1 - r * 0.08;
		const pts: V3[] = [];
		for (let i = 0; i <= PROB.n; i++) {
			const x = PROB.x0 + ((PROB.x1 - PROB.x0) * i) / PROB.n;
			const y = peak * ((1 - bi) * gauss(x, mu, sig) + bi * gauss(x, mu + 2.2, sig * 0.6));
			pts.push([x, y, z]);
		}
		out.push({ pts, color: C.cold, alpha: 0.85 - r * 0.075, width: 1.15, d: [r * 0.08, r * 0.08 + 0.4] });
		out.push({ pts: [[PROB.x0, 0, z], [PROB.x1, 0, z]], color: C.line, alpha: 0.1, width: 0.7, d: [r * 0.08, r * 0.08 + 0.4] });
	}
	return out;
}

export function probAnchors(s: number): Anchor[] {
	const { mu, sigma, peak } = frontRidge(s);
	const z = PROB.zFront;
	return [
		{ key: 'p50', pos: [mu, peak, z], text: s < 0.08 ? 'Point forecast · 412 kW' : 'P50 · 412 kW', dir: 'u', tone: 'heat' },
		{ key: 'p10', pos: [mu - 1.2816 * sigma, -0.36, z], text: 'P10 · 358', dir: 'd' },
		{ key: 'p90', pos: [mu + 1.2816 * sigma, -0.36, z], text: 'P90 · 471', dir: 'd' },
		{ key: 'cases', pos: [PROB.x0 + 0.6, 0.05, PROB.zFront - 0.85 * RIDGES], text: '8 more buildings', dir: 'u' }
	];
}

// ---------------------------------------------------------------------------------------------
// Transfer learning: six source buildings share what they learned through one model; the
// pattern travels along thin links to a new building, whose forecast is then drawn.

export const ML = {
	R: 6.4,
	model: [0.4, 0, 0] as V3,
	layers: [
		{ y: 2.2, s: 2.0 },
		{ y: 2.7, s: 1.5 },
		{ y: 3.2, s: 1.0 }
	],
	target: { x: 5.6, z: 0, w: 1.5, d: 1.5, h: 3.2 },
	panel: { x0: 7.3, x1: 10.5, y0: 1.2, y1: 3.6, z: 0 }
};

export function sources() {
	return Array.from({ length: 6 }, (_, k) => {
		const th = Math.PI * (0.62 + (k / 5) * 0.76);
		const h = [1.2, 1.8, 1.0, 2.1, 1.4, 1.1][k];
		return { x: ML.R * Math.cos(th) + ML.model[0], z: ML.R * Math.sin(th), h, w: 1.0, d: 1.0, k };
	});
}

/** A small "learned pattern": a load signature, different per source but related. */
function signature(u: number, k: number) {
	const a = 0.55 + 0.1 * Math.sin(k * 1.3);
	return (
		a * Math.exp(-(((u - 0.32 - 0.03 * Math.sin(k)) / 0.12) ** 2)) +
		(0.8 - a * 0.6) * Math.exp(-(((u - 0.72 + 0.02 * k * 0.3) / 0.1) ** 2)) +
		0.12 * Math.sin(u * TAU * 3 + k)
	);
}

export function mlSourcePolys(): Poly[] {
	const out: Poly[] = [];
	for (const s of sources()) {
		out.push(...boxPolys({ x: s.x, z: s.z, w: s.w, d: s.d, h: s.h }, C.line, 0.85, 0.14, s.k * 0.03, false));
		// Pattern panel floating above the roof.
		const y0 = s.h + 0.35,
			w = 1.1,
			hh = 0.6;
		const pts: V3[] = [];
		for (let i = 0; i <= 40; i++) {
			const u = i / 40;
			pts.push([s.x - w / 2 + w * u, y0 + 0.05 + hh * 0.8 * clamp01(0.15 + signature(u, s.k) * 0.8), s.z]);
		}
		out.push({ pts, color: C.cold, alpha: 1, width: 1.2, d: [0.45 + s.k * 0.03, 0.75 + s.k * 0.03] });
		out.push({
			pts: [
				[s.x - w / 2, y0, s.z],
				[s.x + w / 2, y0, s.z]
			],
			color: C.line,
			alpha: 0.35,
			width: 0.7,
			d: [0.4, 0.5]
		});
	}
	return out;
}

function bez(a: V3, c: V3, b: V3, n = 40): V3[] {
	const p: V3[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n,
			u = 1 - t;
		p.push([
			u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
			u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
			u * u * a[2] + 2 * u * t * c[2] + t * t * b[2]
		]);
	}
	return p;
}

/** Links from each source roof to the model's input layer: three fine threads per link. */
export function mlLinkPolys(): Poly[] {
	const out: Poly[] = [];
	const L0 = ML.layers[0];
	for (const s of sources()) {
		const ang = Math.atan2(s.z, s.x - ML.model[0]);
		// Land on the input layer's perimeter, facing the source.
		const t = [Math.cos(ang), Math.sin(ang)];
		const k = (L0.s / 2) / Math.max(Math.abs(t[0]), Math.abs(t[1]));
		const end: V3 = [ML.model[0] + t[0] * k, L0.y, t[1] * k];
		const start: V3 = [s.x, s.h + 0.05, s.z];
		for (const off of [-0.07, 0, 0.07]) {
			const ox = -t[1] * off,
				oz = t[0] * off;
			const a: V3 = [start[0] + ox, start[1], start[2] + oz];
			const b: V3 = [end[0] + ox * 0.4, end[1], end[2] + oz * 0.4];
			const c: V3 = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 2.2, (a[2] + b[2]) / 2];
			out.push({ pts: bez(a, c, b), color: off === 0 ? C.white : C.line, alpha: off === 0 ? 0.75 : 0.4, width: off === 0 ? 1.1 : 0.8, d: [0, 1], flow: 0.55 });
		}
	}
	return out;
}

export function mlModelPolys(): Poly[] {
	const out: Poly[] = [];
	const [mx, , mz] = ML.model;
	for (const [li, L] of ML.layers.entries()) {
		const h = L.s / 2;
		const sq: V3[] = [
			[mx - h, L.y, mz - h],
			[mx + h, L.y, mz - h],
			[mx + h, L.y, mz + h],
			[mx - h, L.y, mz + h],
			[mx - h, L.y, mz - h]
		];
		out.push({ pts: sq, color: C.white, alpha: 0.95, width: 1.25, d: [li * 0.2, li * 0.2 + 0.3] });
		const n = 5 - li;
		for (let i = 1; i < n; i++) {
			const f = -h + (L.s * i) / n;
			out.push({ pts: [[mx + f, L.y, mz - h], [mx + f, L.y, mz + h]], color: C.line, alpha: 0.28, width: 0.75, d: [li * 0.2 + 0.1, li * 0.2 + 0.3] });
			out.push({ pts: [[mx - h, L.y, mz + f], [mx + h, L.y, mz + f]], color: C.line, alpha: 0.28, width: 0.75, d: [li * 0.2 + 0.1, li * 0.2 + 0.3] });
		}
		if (li > 0) {
			const P = ML.layers[li - 1];
			const hp = P.s / 2;
			for (const [sx, sz] of [
				[-1, -1],
				[1, -1],
				[1, 1],
				[-1, 1]
			])
				out.push({
					pts: [
						[mx + sx * hp, P.y, mz + sz * hp],
						[mx + sx * h, L.y, mz + sz * h]
					],
					color: C.line,
					alpha: 0.45,
					width: 0.8,
					d: [li * 0.2, li * 0.2 + 0.1]
				});
		}
	}
	return out;
}

export function mlTransferPolys(): Poly[] {
	const top = ML.layers[2];
	const T = ML.target;
	const a: V3 = [ML.model[0], top.y, 0];
	const b: V3 = [T.x, T.h + 0.05, T.z];
	const out: Poly[] = [];
	for (const off of [-0.08, 0, 0.08]) {
		const aa: V3 = [a[0], a[1], a[2] + off],
			bb: V3 = [b[0], b[1], b[2] + off];
		out.push({
			pts: bez(aa, [(a[0] + b[0]) / 2, 5.2, off], bb, 48),
			color: C.heat,
			alpha: off === 0 ? 1 : 0.5,
			width: off === 0 ? 1.5 : 0.9,
			d: [0, 1],
			flow: 0.6
		});
	}
	return out;
}

export function mlTargetPolys(): Poly[] {
	const T = ML.target;
	return boxPolys({ x: T.x, z: T.z, w: T.w, d: T.d, h: T.h }, C.heat, 0.95, 0.24, 0, true);
}

/** The new building's forecast: drawn on a panel next to it, with a narrow band. */
export function mlForecast(): { lines: Poly[]; band: { lo: V3[]; hi: V3[]; c: [number, number, number, number][]; d: number[] }[] } {
	const P = ML.panel;
	const T = ML.target;
	const n = 80;
	const mid: V3[] = [],
		lo: V3[] = [],
		hi: V3[] = [];
	for (let i = 0; i <= n; i++) {
		const u = i / n;
		const y = P.y0 + 0.25 + (P.y1 - P.y0 - 0.6) * clamp01(0.12 + 0.82 * (0.5 * signature(u, 2.5) + 0.5 * signature(u, 3.5)));
		const w = 0.1 + 0.16 * u;
		const x = P.x0 + (P.x1 - P.x0) * u;
		mid.push([x, y, P.z]);
		lo.push([x, y - w, P.z]);
		hi.push([x, y + w, P.z]);
	}
	const frame: V3[] = [
		[P.x0, P.y0, P.z],
		[P.x1, P.y0, P.z],
		[P.x1, P.y1, P.z],
		[P.x0, P.y1, P.z],
		[P.x0, P.y0, P.z]
	];
	const lines: Poly[] = [
		{ pts: frame, color: C.line, alpha: 0.35, width: 0.8, d: [0, 0.25] },
		{
			pts: [
				[T.x + T.w / 2, T.h * 0.7, T.z],
				[P.x0, T.h * 0.7, P.z]
			],
			color: C.heat,
			alpha: 0.5,
			width: 0.8,
			d: [0, 0.1]
		},
		{ pts: lo, color: C.cold, alpha: 0.5, width: 0.8, d: [0.1, 1] },
		{ pts: hi, color: C.cold, alpha: 0.5, width: 0.8, d: [0.1, 1] },
		{ pts: mid, color: C.heat, alpha: 1, width: 1.7, d: [0.1, 1] }
	];
	for (let i = 1; i < 8; i++) {
		const x = P.x0 + ((P.x1 - P.x0) * i) / 8;
		lines.push({ pts: [[x, P.y0, P.z], [x, P.y0 + 0.1, P.z]], color: C.line, alpha: 0.45, width: 0.7, d: [0.05, 0.12] });
	}
	const band = [
		{
			lo,
			hi,
			c: lo.map(() => [...C.cold, 0.12] as [number, number, number, number]),
			d: lo.map((_, i) => 0.1 + (0.9 * i) / n)
		}
	];
	return { lines, band };
}

export function mlAnchors(): Anchor[] {
	const s = sources();
	const T = ML.target,
		P = ML.panel;
	return [
		{ key: 'src', pos: [s[5].x, s[5].h + 1.05, s[5].z], text: '6 source buildings · anonymized', short: '6 sources', dir: 'u' },
		{ key: 'model', pos: [ML.model[0], ML.layers[2].y + 0.05, 0], text: 'Shared model', dir: 'u' },
		{ key: 'tgt', pos: [T.x, 0, T.z + T.d / 2], text: 'New building · little own data', short: 'New building', dir: 'd', tone: 'heat' },
		{ key: 'fc', pos: [P.x1, P.y1, P.z], text: 'Its forecast · illustrative', short: 'Forecast', dir: 'u', tone: 'heat' }
	];
}

// ---------------------------------------------------------------------------------------------
// Exergy: a Grassmann band. 28 parallel streamlines enter hot; at three places a share peels off
// downward and dies away (exergy destroyed); the rest narrows and cools toward the outlet.

export const EX = {
	N: 28,
	s: 0.15,
	x0: -7.4,
	x1: 7.4,
	losses: [
		{ x: -3.4, n: 8 },
		{ x: 0.52, n: 5 },
		{ x: 3.72, n: 4 }
	],
	yEnd: -4.6
};
const yc = (x: number) => 0.9 - 0.45 * Math.tanh(x / 5);
const DX = EX.x1 - EX.x0;
const dOf = (x: number) => ((x - EX.x0) / DX) * 0.92;

/** Smoothed count of lines that have left the band by position x. */
function removed(x: number) {
	let L = 0;
	for (const l of EX.losses) {
		const R0 = 1.4 + (l.n - 1) * EX.s;
		L += l.n * smooth(l.x + 0.55 * R0, l.x + R0 + 1.6, x);
	}
	return L;
}
const yLine = (i: number, x: number) => yc(x) + (i - (EX.N - 1) / 2 - removed(x) / 2) * EX.s;

const QUAL: [number, RGB][] = [
	[1, hex('#fff1dc')],
	[0.74, hex('#ffb547')],
	[0.44, hex('#d08a63')],
	[0.0, hex('#6f9bff')]
];
export function quality(q: number): RGB {
	for (let k = 0; k < QUAL.length - 1; k++) {
		const [qa, ca] = QUAL[k],
			[qb, cb] = QUAL[k + 1];
		if (q <= qa && q >= qb) return mixRGB(cb, ca, (q - qb) / (qa - qb));
	}
	return q > 1 ? QUAL[0][1] : QUAL[QUAL.length - 1][1];
}
const qOf = (x: number) => clamp01(1 - (x - EX.x0) / DX);
const intensity = (x: number) => 1 - 0.42 * (1 - qOf(x));

type ExLine = { pts: V3[]; col: RGB[]; al: number[]; d: number[] };

function exergyLines(): { lines: ExLine[]; branches: { lines: ExLine[]; x: number; n: number }[]; main: ExLine[] } {
	const lines: ExLine[] = [];
	const main: ExLine[] = [];
	const branches: { lines: ExLine[]; x: number; n: number }[] = EX.losses.map((l) => ({ lines: [], x: l.x, n: l.n }));
	let idx = 0;
	const exitOf: number[] = [];
	for (const [k, l] of EX.losses.entries()) for (let j = 0; j < l.n; j++) exitOf[idx++] = k;
	const stepX = 0.08;
	for (let i = 0; i < EX.N; i++) {
		const L: ExLine = { pts: [], col: [], al: [], d: [] };
		const ex = exitOf[i];
		const xEnd = ex === undefined ? EX.x1 : EX.losses[ex].x;
		for (let x = EX.x0; x <= xEnd + 1e-6; x += stepX) {
			L.pts.push([x, yLine(i, x), 0]);
			L.col.push(quality(qOf(x)));
			L.al.push(intensity(x) * 0.95);
			L.d.push(dOf(x));
		}
		if (ex !== undefined) {
			const l = EX.losses[ex];
			// Index of this line among those leaving here (0 = lowest).
			const first = EX.losses.slice(0, ex).reduce((n, q) => n + q.n, 0);
			const j = i - first;
			const R0 = 1.4 + (l.n - 1) * EX.s;
			const yTop = yLine(first + l.n - 1, l.x);
			const cx = l.x,
				cy = yTop - R0;
			const R = R0 - (l.n - 1 - j) * EX.s;
			const c0 = quality(qOf(l.x));
			const a0 = intensity(l.x) * 0.95;
			const d0 = dOf(l.x);
			let arc = 0;
			let prev: V3 = [l.x, yLine(i, l.x), 0];
			const push = (p: V3) => {
				arc += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
				prev = p;
				const fade = clamp01(arc / 5.2);
				L.pts.push(p);
				L.col.push(mixRGB(c0, C.ash, smooth(0, 1, fade)));
				L.al.push(a0 * (1 - fade) ** 1.6 * 0.95 + 0.02);
				L.d.push(d0 + arc * 0.055);
			};
			for (let k = 1; k <= 24; k++) {
				const ph = (k / 24) * (Math.PI / 2);
				push([cx + R * Math.sin(ph), cy + R * Math.cos(ph), 0]);
			}
			for (let y = cy - 0.12; y >= EX.yEnd; y -= 0.12) push([cx + R, y, 0]);
			branches[ex].lines.push(L);
		} else main.push(L);
		lines.push(L);
	}
	return { lines, branches, main };
}

export function exergyPolys(): Poly[] {
	const { lines } = exergyLines();
	// Split each streamline into short pieces so the reveal follows x (and the branches' arc),
	// not each line's own length; the signal coordinate stays continuous through f0.
	const res: Poly[] = [];
	for (const [i, L] of lines.entries()) {
		const edge = i === 0 || i === EX.N - 1;
		const flow = i % 3 === 1 ? 0.16 + (0.12 * ((i * 7) % 5)) / 5 : 0;
		// Each streamline gets its own signal phase, so the comets never line up across the band.
		let arc = ((i * 0.618034) % 1) * 6.25;
		for (let k = 0; k < L.pts.length - 1; k += 6) {
			const e = Math.min(L.pts.length - 1, k + 6);
			res.push({
				pts: L.pts.slice(k, e + 1),
				color: L.col.slice(k, e + 1),
				alpha: L.al.slice(k, e + 1).map((a) => a * (edge ? 1 : 0.62)),
				width: edge ? 1.4 : 0.85,
				d: [L.d[k], L.d[e]],
				flow,
				f0: arc
			});
			for (let q = k; q < e; q++) arc += Math.hypot(L.pts[q + 1][0] - L.pts[q][0], L.pts[q + 1][1] - L.pts[q][1]);
		}
	}
	// Rulers at inlet and outlet: the band's width is the quantity.
	const rule = (x: number, i0: number, i1: number, dir: number, d: number) => {
		const ya = yLine(i0, x),
			yb = yLine(i1, x);
		res.push({ pts: [[x, ya, 0], [x, yb, 0]], color: C.line, alpha: 0.55, width: 0.9, d: [d, d + 0.02] });
		for (let i = i0; i <= i1; i += 1) {
			const major = (i - i0) % 4 === 0 || i === i1;
			res.push({ pts: [[x, yLine(i, x), 0], [x + dir * (major ? 0.22 : 0.11), yLine(i, x), 0]], color: C.line, alpha: major ? 0.6 : 0.3, width: 0.8, d: [d, d + 0.02] });
		}
	};
	rule(EX.x0 - 0.3, 0, EX.N - 1, -1, 0);
	const nOut = EX.N - EX.losses.reduce((n, l) => n + l.n, 0);
	rule(EX.x1 + 0.3, EX.N - nOut, EX.N - 1, 1, 0.92);
	return res;
}

export function exergyFills() {
	const { main, branches } = exergyLines();
	const strips: { lo: V3[]; hi: V3[]; c: [number, number, number, number][]; d: number[] }[] = [];
	// Main band: between the lowest line still in the band and the top line, at each x.
	const top = main[main.length - 1];
	// One strip per stretch between losses, so the band's lower edge steps exactly where a share
	// leaves (the boundary sample belongs to both stretches; the branch fill starts there).
	const xs = top.pts.map((p) => p[0]);
	const bounds = [EX.x0 - 1, ...EX.losses.map((l) => l.x), EX.x1 + 1];
	let lowest = 0;
	for (let r = 0; r < bounds.length - 1; r++) {
		if (r > 0) lowest += EX.losses[r - 1].n;
		const idx = xs.map((x, i) => [x, i] as const).filter(([x]) => x >= bounds[r] - 1e-6 && x <= bounds[r + 1] + 1e-6);
		if (idx.length < 2) continue;
		strips.push({
			lo: idx.map(([x]) => [x, yLine(lowest, x), 0] as V3),
			hi: idx.map(([, i]) => top.pts[i]),
			c: idx.map(([x]) => [...quality(qOf(x)), 0.1 * intensity(x)] as [number, number, number, number]),
			d: idx.map(([, i]) => top.d[i])
		});
	}
	for (const b of branches) {
		const inner = b.lines[0],
			outer = b.lines[b.lines.length - 1];
		const m = Math.min(inner.pts.length, outer.pts.length);
		// Only the part after the exit point.
		const k0 = inner.pts.findIndex((p) => p[0] >= b.x - 1e-6);
		const ko = outer.pts.findIndex((p) => p[0] >= b.x - 1e-6);
		const len = Math.min(inner.pts.length - k0, outer.pts.length - ko, m);
		const L: V3[] = [],
			H: V3[] = [],
			cc: [number, number, number, number][] = [],
			dd: number[] = [];
		for (let k = 0; k < len; k++) {
			L.push(inner.pts[k0 + k]);
			H.push(outer.pts[ko + k]);
			const c = inner.col[k0 + k];
			cc.push([c[0], c[1], c[2], 0.09 * clamp01(inner.al[k0 + k] * 1.1)]);
			dd.push(inner.d[k0 + k]);
		}
		strips.push({ lo: L, hi: H, c: cc, d: dd });
	}
	return strips;
}

export function exergyAnchors(): Anchor[] {
	const nOut = EX.N - EX.losses.reduce((n, l) => n + l.n, 0);
	const pct = (n: number) => Math.round((n / EX.N) * 100);
	const out: Anchor[] = [
		{ key: 'in', pos: [EX.x0 - 0.3, yLine(EX.N - 1, EX.x0) + 0.1, 0], text: 'Exergy in · 100 %', short: 'In · 100 %', dir: 'u', tone: 'heat' },
		{ key: 'out', pos: [EX.x1 + 0.3, yLine(EX.N - nOut, EX.x1) - 0.1, 0], text: `Delivered · ${pct(nOut)} %`, short: `Out · ${pct(nOut)} %`, dir: 'd' }
	];
	for (const [k, l] of EX.losses.entries()) {
		const R0 = 1.4 + (l.n - 1) * EX.s;
		out.push({ key: `loss${k}`, pos: [l.x + R0 - ((l.n - 1) / 2) * EX.s, EX.yEnd + 0.4, 0], text: `Destroyed · ${pct(l.n)} %`, short: `−${pct(l.n)} %`, dir: 'd' });
	}
	return out;
}
