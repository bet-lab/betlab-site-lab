// The score: where the page is (`sigma`) decides what the light is doing.
//
// `sigma` counts sections: 0–1 the opening, 1–2 Molecules, 2–3 Heat, 3–4 Inference, 4–5 Learning,
// 5–6 Control, 6– the close. It is measured at the middle of the viewport, so the page opens at 0.5
// and a section's words are on screen around n + 0.5. The light changes form around the whole
// numbers, between two sets of words.

import { PHOTOS } from './media.js';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};

// Points inside the photographs (fractions of the file, y down).
const CRYSTAL = { x: 0.63, y: 0.52, lightX: 0.645, lightY: 0.61 };
const PLUME = { x: 0.655, sourceX: 0.627, lightY: 0.78 };
const THREADS = { lineX: 0.541, meetY: 0.24 };

export type Placement = [number, number, number, number];

// A photograph placed so that its point (cx, cy) sits at (tx, ty) on screen, `s` viewport heights tall.
const place = (ia: number, cx: number, cy: number, s: number, tx: number, ty: number): Placement => [
	cx - tx / (s * ia),
	cy + ty / s,
	1 / (s * ia),
	-1 / s
];

export type Frame = {
	portrait: boolean;
	crystal: Placement;
	plume: Placement;
	threads: Placement;
	glass: number;
	leak: number;
	toPlume: number;
	toThreads: number;
	threadsOut: number;
	lineX: number;
	lineGain: number;
	lineSway: number;
	lineLow: number;
	light: [number, number, number];
	appear: number;
	order: number;
	gather: number;
	fill: number;
};

export function frame(sigma: number, aspect: number): Frame {
	const portrait = aspect < 0.9;

	const glass = mix(0.13, 1, ramp(0.54, 1.3, sigma));
	const leak = ramp(0.56, 1.72, sigma);
	const toPlume = ramp(1.72, 2.3, sigma);
	const toThreads = ramp(2.72, 3.28, sigma);
	const pan = ramp(3.12, 3.92, sigma);
	const threadsOut = ramp(3.86, 4.32, sigma);
	const appear = ramp(3.9, 4.22, sigma);
	const order = ramp(4.42, 4.76, sigma);
	const gather = ramp(4.94, 5.34, sigma);
	const sway = ramp(4.98, 5.26, sigma) * (1 - ramp(5.36, 5.66, sigma));
	const fill = ramp(5.74, 6.06, sigma);

	const wide = Math.max(1, aspect / PHOTOS.plume.aspect);
	const push = 1 + 0.1 * ramp(0.5, 2.2, sigma);

	let crystal: Placement, plume: Placement, threads: Placement;
	let lineX: number, meet: number;
	let lightC: [number, number], lightP: [number, number];

	if (portrait) {
		const sC = aspect * 0.88 * (1 + 0.06 * ramp(0.5, 2.2, sigma));
		crystal = place(PHOTOS.crystal.aspect, CRYSTAL.x, 0.5, sC, 0, 0.12);
		lightC = [(CRYSTAL.lightX - CRYSTAL.x) * sC * PHOTOS.crystal.aspect, 0.12 - (CRYSTAL.lightY - 0.5) * sC];
		const sP = Math.min(0.95, aspect * 1.36);
		const tyP = mix(0.21, 0.18, ramp(2, 3, sigma));
		plume = place(PHOTOS.plume.aspect, PLUME.x, 0.5, sP, 0, tyP);
		lightP = [0, tyP - (PLUME.lightY - 0.5) * sP];
		const sT = 0.8;
		const cy = mix(0.6, 0.38, pan);
		lineX = 0;
		threads = place(PHOTOS.threads.aspect, THREADS.lineX, cy, sT, lineX, 0.17);
		meet = 0.17 + (cy - THREADS.meetY) * sT;
	} else {
		// The crystal stands a little right of the middle and leaves the left to the words.
		const sC = 0.8 * wide * push;
		const tx = 0.19 * aspect;
		const ty = -0.015;
		crystal = place(PHOTOS.crystal.aspect, CRYSTAL.x, CRYSTAL.y, sC, tx, ty);
		lightC = [tx + (CRYSTAL.lightX - CRYSTAL.x) * sC * PHOTOS.crystal.aspect, ty - (CRYSTAL.lightY - CRYSTAL.y) * sC];
		const tyP = mix(0.02, -0.03, ramp(2, 3, sigma));
		plume = place(PHOTOS.plume.aspect, 0.5, 0.5, wide, 0, tyP);
		lineX = (PLUME.sourceX - 0.5) * PHOTOS.plume.aspect * wide;
		lightP = [lineX, tyP - (PLUME.lightY - 0.5) * wide];
		const ia = PHOTOS.threads.aspect;
		const sT = Math.max(
			1.34,
			((aspect / 2 + lineX) / (THREADS.lineX * ia)) * 1.04,
			((aspect / 2 - lineX) / ((1 - THREADS.lineX) * ia)) * 1.04
		);
		const cy = mix(0.62, 0.36, pan);
		threads = place(ia, THREADS.lineX, cy, sT, lineX, 0);
		meet = (cy - THREADS.meetY) * sT;
	}

	const drop = ramp(3.9, 4.36, sigma);
	// On a tall screen the line stops above the words; on a wide one it runs past the bottom edge.
	const lineLow = mix(meet, portrait ? -0.1 : -0.75, drop);
	const lineGain = ramp(3.3, 3.95, sigma) * (1 + 0.55 * gather);

	const lightT: [number, number] = [lineX, mix(meet, portrait ? 0.15 : 0.02, drop)];
	const lx = mix(mix(lightC[0], lightP[0], toPlume), lightT[0], toThreads);
	const ly = mix(mix(lightC[1], lightP[1], toPlume), lightT[1], toThreads);
	const lg = mix(mix(0.5, 1, leak), 0.8, toThreads) + 0.3 * gather;

	return {
		portrait,
		crystal,
		plume,
		threads,
		glass,
		leak,
		toPlume,
		toThreads,
		threadsOut,
		lineX,
		lineGain,
		lineSway: sway,
		lineLow,
		light: [lx, ly, lg],
		appear,
		order,
		gather,
		fill
	};
}

// The sparks: a loose field around the line, and the lattice they settle into. Each spark takes
// the lattice place nearest to where it was drifting (columns by x, then rows by y), so the
// field straightens without sparks crossing each other.
export function sparks(aspect: number) {
	const portrait = aspect < 0.9;
	const lineX = frame(4.5, aspect).lineX;
	const step = portrait ? 0.021 : 0.025;
	const half = portrait ? Math.max(0.12, aspect / 2 - 0.035) : 0.43;
	const cols = Math.max(2, Math.floor((half * 2) / step / 2) * 2);
	const y0 = portrait ? -0.04 : -0.36;
	const y1 = portrait ? 0.4 : 0.36;
	const rows = Math.floor((y1 - y0) / step) + 1;
	const n = cols * rows;

	let seed = 20261208;
	const rand = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 4294967296;
	};
	const x0 = portrait ? -aspect / 2 - 0.02 : -0.44;
	const x1 = portrait ? aspect / 2 + 0.02 : aspect / 2 - lineX + 0.03;
	const fy0 = portrait ? -0.08 : -0.52;
	const free = Array.from({ length: n }, () => ({
		x: mix(x0, x1, rand()),
		y: mix(fy0, 0.52, rand()),
		seed: [rand(), rand(), rand(), rand()]
	}));
	free.sort((a, b) => a.x - b.x);

	const data = new Float32Array(n * 8);
	for (let c = 0; c < cols; c++) {
		const column = free.slice(c * rows, (c + 1) * rows).sort((a, b) => a.y - b.y);
		const cx = (c - cols / 2 + 0.5) * step;
		column.forEach((f, r) => {
			const o = (c * rows + r) * 8;
			data.set(f.seed, o);
			data[o + 4] = f.x;
			data[o + 5] = f.y;
			data[o + 6] = cx;
			data[o + 7] = y0 + r * step;
		});
	}
	return { data, count: n, half: (cols / 2) * step };
}

export function dust(count: number) {
	let seed = 977;
	const rand = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 4294967296;
	};
	const data = new Float32Array(count * 8);
	for (let i = 0; i < count; i++) for (let k = 0; k < 4; k++) data[i * 8 + k] = rand();
	return { data, count };
}
