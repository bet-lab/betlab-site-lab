// Geometry for the A3 v2 stage: every scene is a list of polylines (and a few translucent fills) in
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

