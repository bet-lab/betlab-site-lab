// The landing's ground in perspective (`?geo=k|l`, scenes.ts `trialPhoto`): a house on a block of
// ground cut away at its corner, seen from above at three quarters, and under it four boreholes of a
// vertical closed loop: 15 cm wide, 5–6 m apart, running down past the block's floor (they are 100–200 m
// deep), each with its U-tube, joined 1.5 m below the lawn by pipes that go into the house, where the heat
// pump is. Two of them lie in the front cut and one in the side cut, as a section shows them; the fourth
// stands inside the block. Everything is drawn with the photograph's own camera (depth-cam.ts), so the
// cut faces, the pipes and the ground's warmth recede with it.
//
// The ground's temperature is the line source's periodic answer to the seasons: each borehole puts heat
// into the ground in summer and takes it back in winter (as much as it put in), and the ground answers
// with the Kelvin functions ker and kei of the distance from the borehole (the heat equation's periodic
// solution round a line source). So the ground warms and cools later than the season, the more so the
// farther from the borehole, and less: each season's warmth or cold spreads out as a ring while the
// next one begins at the pipes. The soil's diffusivity is a soil's (1e-6 m²/s), the year 10 s long.
// - `k` the section: the photograph stays whole; the warmth and the cold are painted on its two cut faces,
//   in perspective, and the U-tubes in the faces turn the season's colour
// - `l` the ground drawn: below the topsoil the cut faces fade away and the block goes on as a drawing in
//   their planes, its strata as fine lines and the ground's temperature as isotherms round the boreholes,
//   which move out from them as the seasons pass; the fourth borehole shows through
import type { FrameId, MakePainter, View } from '../scenes.js';
import { clamp, lensOf, type Cam3, type Crop, type Lens, type V3 } from './depth-cam.js';

const CAM: Cam3 = { pos: [38.6, 27.1, 40.9], target: [-9.5, -6, -8.5], fov: 31 };
const CROP: Record<FrameId, Crop> = { L: [0, 0.06, 1, 0.81], V: [0.1, 0, 0.9, 1] };
/** the block of ground, m: the lawn is y = 0, the front cut z = 0, the side cut x = 0 */
const BLOCK = { x0: -70, y0: -24, z0: -95 };
/** the boreholes (x, z), m: two in the front cut, one in the side cut, one inside */
const HOLES: readonly (readonly [number, number])[] = [
	[-3.5, 0],
	[-9.5, 0],
	[0, -5.5],
	[-5.2, -7.4]
];
/** the header pipes' depth, m (the boreholes' tops) */
const TOP = -1.5;
/** where the pipes go into the house: its corner nearest the boreholes (x, z; they lie at the boreholes' depth) */
const INTO: V3 = [-9.1, TOP, -6.1];
/** the boreholes' radius and the U-tube legs' half spacing, m */
const BORE = 0.075;
const LEG = 0.04;

/** a year, s; the season: +1 summer (heat into the ground), −1 winter, each held a while, then turning */
const PERIOD = 10;
const season = (t: number) => Math.tanh(3 * Math.sin((2 * Math.PI * t) / PERIOD)) / Math.tanh(3);
/** the soil's diffusivity on the 10 s year, m²/s: 1e-6 m²/s × (3.156e7 s / 10 s) */
const ALPHA = 1e-6 * (3.156e7 / PERIOD);
const OMEGA = (2 * Math.PI) / PERIOD;
/** the season's odd harmonics that are drawn */
const HARM = [1, 3, 5, 7] as const;

/** ker and kei (Kelvin functions of order 0), by their series: enough for x ≤ 8, past which they are 0 here */
const kelvin = (x: number): [number, number] => {
	if (x > 8) return [0, 0];
	const h = x / 2;
	const L = Math.log(h) + 0.5772156649015329;
	let ber = 0;
	let bei = 0;
	let sk = 0;
	let si = 0;
	let phi = 0;
	let fact = 1;
	let pow = 1;
	for (let k = 0; k < 30; k++) {
		// (x/2)^(4k) / ((2k)!)² and (x/2)^(4k+2) / ((2k+1)!)², with their harmonic numbers
		const n0 = 2 * k;
		const f0 = n0 === 0 ? 1 : fact;
		const t0 = (pow / (f0 * f0)) * (k % 2 ? -1 : 1);
		const phi0 = phi;
		const f1 = f0 * (n0 + 1);
		const phi1 = phi0 + 1 / (n0 + 1);
		const t1 = ((pow * h * h) / (f1 * f1)) * (k % 2 ? -1 : 1);
		ber += t0;
		bei += t1;
		sk += t0 * phi0;
		si += t1 * phi1;
		if (Math.abs(t0) + Math.abs(t1) < 1e-14) break;
		fact = f1 * (n0 + 2);
		phi = phi1 + 1 / (n0 + 2);
		pow *= h * h * h * h;
	}
	return [-L * ber + (Math.PI / 4) * bei + sk, -L * bei - (Math.PI / 4) * ber + si];
};

/** the season's sine harmonics b_n (its half-wave symmetry leaves the odd ones) */
const HB = HARM.map((n) => {
	let s = 0;
	const m = 400;
	for (let i = 0; i < m; i++) {
		const th = ((i + 0.5) / m) * Math.PI;
		s += (Math.tanh(3 * Math.sin(th)) / Math.tanh(3)) * Math.sin(n * th);
	}
	return (2 / m) * s;
});

/** the radii of the ground's table, m: close together near the borehole */
const NR = 120;
const RMAX = 16;
const radiusOf = (i: number) => BORE + RMAX * (i / (NR - 1)) ** 2;
const indexOf = (r: number) => Math.min(NR - 1, Math.sqrt(Math.max(0, r - BORE) / RMAX) * (NR - 1));
/** ker, kei of each radius, for each harmonic (fixed) */
const KER = HARM.map((n) => Float64Array.from({ length: NR }, (_, i) => kelvin(radiusOf(i) * Math.sqrt((n * OMEGA) / ALPHA))[0]));
const KEI = HARM.map((n) => Float64Array.from({ length: NR }, (_, i) => kelvin(radiusOf(i) * Math.sqrt((n * OMEGA) / ALPHA))[1]));
/** the scale at which the ground's colour is full: the warmth 1.4 m from a borehole at the height of summer */
const SCALE = (() => {
	let most = 0;
	const i = Math.round(indexOf(1.4));
	for (let s = 0; s < 40; s++) {
		const t = (s / 40) * PERIOD;
		let v = 0;
		HARM.forEach((n, h) => (v += HB[h] * (KEI[h][i] * Math.cos(n * OMEGA * t) + KER[h][i] * Math.sin(n * OMEGA * t))));
		most = Math.max(most, v);
	}
	return most;
})();

/** the ground's change of temperature round one borehole at each radius of the table, at t, −1…1 at the scale */
const groundAt = (t: number, out: Float32Array) => {
	const c = HARM.map((n) => Math.cos(n * OMEGA * t));
	const s = HARM.map((n) => Math.sin(n * OMEGA * t));
	for (let i = 0; i < NR; i++) {
		let v = 0;
		for (let h = 0; h < HARM.length; h++) v += HB[h] * (KEI[h][i] * c[h] + KER[h][i] * s[h]);
		out[i] = v / SCALE;
	}
};
const lookup = (F: Float32Array, k: number) => {
	const i = k | 0;
	return i >= NR - 1 ? F[NR - 1] : F[i] + (F[i + 1] - F[i]) * (k - i);
};
/** the ground's surface holds the boreholes' warmth back near the top; full from 5 m down */
const taper = (y: number) => {
	const k = clamp((-y + TOP - 0.2) / 3.5);
	return k * k * (3 - 2 * k);
};
/** the deep ground fades into the haze, as the photograph's does */
const deep = (y: number, from: number, to: number) => {
	const k = clamp((-y - from) / (to - from));
	return 1 - k * k * (3 - 2 * k);
};

/** cool – warm, softened: the thermal camera's two ends, low in saturation */
const COOL = [94, 146, 192] as const;
const WARM = [222, 132, 86] as const;
/** the pipes' fluid, from the winter's cold through a pale neutral to the summer's warmth */
const PALE = [236, 233, 226] as const;
const FLUID = Array.from({ length: 21 }, (_, i) => {
	const s = i / 10 - 1;
	const end = s < 0 ? COOL : WARM;
	const k = Math.abs(s) ** 0.8;
	return `rgb(${end.map((e, j) => Math.round(PALE[j] + (e - PALE[j]) * k)).join(',')})`;
});
const fluidOf = (s: number) => FLUID[Math.round((clamp(s, -1, 1) + 1) * 10)];
/** the summer's still: the warmth at the pipes inside the ring of the winter's cold, which has moved out */
const STILL = 2 * PERIOD + 1.9;

/** a seeded random (the frost lies the same at every visit) */
const seeded = (seed: number) => () => {
	seed = (seed * 1664525 + 1013904223) >>> 0;
	return seed / 4294967296;
};

type Hit = { kind: 0 | 1 | 2 | 3; p: V3 };
/** what a ray from the camera meets first: 1 the lawn, 2 the front cut, 3 the side cut, 0 nothing */
const hit = (o: V3, d: readonly number[]): Hit => {
	let best = Infinity;
	let kind: Hit['kind'] = 0;
	let p: V3 = [0, 0, 0];
	// the lawn, y = 0
	let s = -o[1] / d[1];
	if (s > 0) {
		const x = o[0] + s * d[0];
		const z = o[2] + s * d[2];
		if (x >= BLOCK.x0 && x <= 0 && z >= BLOCK.z0 && z <= 0) {
			best = s;
			kind = 1;
			p = [x, 0, z];
		}
	}
	// the front cut, z = 0
	s = -o[2] / d[2];
	if (s > 0 && s < best) {
		const x = o[0] + s * d[0];
		const y = o[1] + s * d[1];
		if (x >= BLOCK.x0 && x <= 0 && y >= BLOCK.y0 && y <= 0) {
			best = s;
			kind = 2;
			p = [x, y, 0];
		}
	}
	// the side cut, x = 0
	s = -o[0] / d[0];
	if (s > 0 && s < best) {
		const z = o[2] + s * d[2];
		const y = o[1] + s * d[1];
		if (z >= BLOCK.z0 && z <= 0 && y >= BLOCK.y0 && y <= 0) {
			kind = 3;
			p = [0, y, z];
		}
	}
	return { kind, p };
};

/**
 * The house as the photograph shows it (the render's): walls x −20…−9, z −14.5…−6, eaves at 6.2 m, the
 * ridge along x at 9.4 m, a little overhang. Convex, so a ray meets it if it is inside all its planes
 * somewhere ahead (each plane: n · p ≤ c).
 */
const HOUSE: readonly (readonly [number, number, number, number])[] = (() => {
	const o = -0.12;
	const [z0, z1, eave, ridge] = [-14.5 - o, -6 + o, 6.2, 9.4];
	const zm = (z0 + z1) / 2;
	// the roof's two slopes through (z1, eave) – (zm, ridge) and (z0, eave) – (zm, ridge)
	const a = [0, ridge - eave, z1 - zm];
	const b = [0, ridge - eave, zm - z0];
	return [
		[-1, 0, 0, 20 + o],
		[1, 0, 0, -9 + o],
		[0, -1, 0, 0],
		[0, 0, -1, -z0],
		[0, 0, 1, z1],
		[0, a[2], a[1], a[2] * ridge + a[1] * zm],
		[0, b[2], -b[1], b[2] * ridge - b[1] * zm]
	] as const;
})();
const inHouse = (o: V3, d: readonly number[]) => {
	let lo = 0;
	let hi = Infinity;
	for (const [nx, ny, nz, c] of HOUSE) {
		const nd = nx * d[0] + ny * d[1] + nz * d[2];
		const no = nx * o[0] + ny * o[1] + nz * o[2];
		if (Math.abs(nd) < 1e-12) {
			if (no > c) return false;
			continue;
		}
		const s = (c - no) / nd;
		if (nd > 0) hi = Math.min(hi, s);
		else lo = Math.max(lo, s);
		if (lo > hi) return false;
	}
	return true;
};

export const makeRenewDepth: MakePainter = ({ back, front, trial, dpr }) => {
	const kind: 'k' | 'l' = trial === 'l' ? 'l' : 'k';
	let view: View | undefined;
	let lens: Lens | undefined;
	let clock = STILL;
	const F = new Float32Array(NR);
	const tmp = [0, 0, 0];

	// ---------------------------------------------------------------- the lawn's frost, and `k`'s cut faces
	/**
	 * The low-resolution buffer's cells: the lawn's (where the house does not stand in front of it), for the
	 * winter's frost, and in `k` the cut faces', each with its depth and its table index for each borehole.
	 */
	let cell = 3;
	let cw = 0;
	let ch = 0;
	let lawn = new Int32Array(0);
	let lawnA = new Float32Array(0);
	let cells = new Int32Array(0);
	let cellK = new Float32Array(0);
	let cellA = new Float32Array(0);
	const buf = typeof document === 'undefined' ? null : document.createElement('canvas');
	const bctx = buf?.getContext('2d');
	let data: ImageData | undefined;

	const cellsLayout = (v: View, ln: Lens) => {
		if (!buf || !bctx) return;
		cell = Math.max(2, Math.round(Math.max(v.W, v.H) / 360));
		cw = Math.ceil(v.W / cell);
		ch = Math.ceil(v.H / cell);
		buf.width = cw;
		buf.height = ch;
		data = bctx.createImageData(cw, ch);
		const rand = seeded(7);
		const li: number[] = [];
		const la: number[] = [];
		const idx: number[] = [];
		const ks: number[] = [];
		const as: number[] = [];
		for (let j = 0; j < ch; j++)
			for (let i = 0; i < cw; i++) {
				const d = ln.ray((i + 0.5) * cell, (j + 0.5) * cell);
				const h = hit(CAM.pos, d);
				if (h.kind === 1) {
					if (inHouse(CAM.pos, d)) continue;
					// frost lies unevenly; it thins into the haze far off, as the lawn does
					const far = clamp((-h.p[2] - h.p[0] - 60) / 70);
					li.push(j * cw + i);
					la.push((0.62 + 0.38 * rand()) * (1 - 0.7 * far));
					continue;
				}
				if (h.kind < 2) continue;
				const [x, y, z] = h.p;
				const a = taper(y) * deep(y, 7, 19);
				if (a <= 0.002) continue;
				idx.push(j * cw + i);
				as.push(a);
				for (const [bx, bz] of HOLES) ks.push(indexOf(Math.hypot(x - bx, z - bz)));
			}
		lawn = Int32Array.from(li);
		lawnA = Float32Array.from(la);
		cells = Int32Array.from(idx);
		cellK = Float32Array.from(ks);
		cellA = Float32Array.from(as);
	};

	/**
	 * The winter's frost on the lawn, made once for the box: a pale veil and, over it, fine crystals lying on
	 * the lawn in perspective (grainy near, a haze far off), none where the house stands in front.
	 */
	const FROST = [236, 241, 245] as const;
	const frostCv = typeof document === 'undefined' ? null : document.createElement('canvas');
	const frostLayout = (v: View, ln: Lens) => {
		const fx = frostCv?.getContext('2d');
		if (!frostCv || !fx || !buf || !bctx || !data) return;
		const d = dpr.front;
		frostCv.width = Math.max(1, Math.round(v.W * d));
		frostCv.height = Math.max(1, Math.round(v.H * d));
		fx.setTransform(d, 0, 0, d, 0, 0);
		const px4 = data.data;
		px4.fill(0);
		for (let c = 0; c < lawn.length; c++) {
			const o = lawn[c] * 4;
			px4[o] = FROST[0];
			px4[o + 1] = FROST[1];
			px4[o + 2] = FROST[2];
			px4[o + 3] = Math.round(0.26 * lawnA[c] * 255);
		}
		bctx.putImageData(data, 0, 0);
		fx.imageSmoothingEnabled = true;
		fx.imageSmoothingQuality = 'high';
		fx.drawImage(buf, 0, 0, cw * cell, ch * cell);
		const rand = seeded(1219);
		const n = Math.round(clamp((v.W * v.H) / 22, 6000, 45000));
		fx.fillStyle = 'rgb(246,249,251)';
		const q = [0, 0, 0];
		for (let i = 0; i < n; i++) {
			const x = BLOCK.x0 * rand() ** 1.15;
			const z = BLOCK.z0 * rand() ** 1.15;
			ln.at([x, 0, z], q);
			if (q[0] < 0 || q[0] > v.W || q[1] < 0 || q[1] > v.H) continue;
			const dir = [x - CAM.pos[0], -CAM.pos[1], z - CAM.pos[2]];
			if (inHouse(CAM.pos, dir)) continue;
			const r = clamp(0.035 * ln.scale(q[2]), 0.4, 0.9) * (0.6 + 0.5 * rand());
			fx.globalAlpha = (0.2 + 0.4 * rand()) * (1 - 0.75 * clamp((-z - x - 60) / 70));
			fx.fillRect(q[0] - r / 2, q[1] - r / 2, r, r);
		}
		fx.globalAlpha = 1;
	};

	/** the winter's frost: it comes as the season turns cold and goes as it turns warm */
	const frost = (ctx: CanvasRenderingContext2D, t: number) => {
		const cold = clamp(-season(t));
		if (!frostCv || cold <= 0.01) return;
		ctx.save();
		ctx.globalAlpha = cold * cold;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.drawImage(frostCv, 0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
	};

	/** the ground's warmth and cold on the cut faces, into the low-resolution buffer: `most` at full, eased by `pow` */
	const faceField = (most: number, pow: number) => {
		if (!buf || !bctx || !data) return false;
		const px4 = data.data;
		px4.fill(0);
		const n = HOLES.length;
		for (let c = 0; c < cells.length; c++) {
			let T = 0;
			for (let b = 0; b < n; b++) T += lookup(F, cellK[c * n + b]);
			const m = clamp(T, -1, 1);
			const end = m < 0 ? COOL : WARM;
			const o = cells[c] * 4;
			px4[o] = end[0];
			px4[o + 1] = end[1];
			px4[o + 2] = end[2];
			px4[o + 3] = Math.round(most * Math.abs(m) ** pow * cellA[c] * 255);
		}
		bctx.putImageData(data, 0, 0);
		return true;
	};
	const blit = (ctx: CanvasRenderingContext2D) => {
		if (!buf) return;
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(buf, 0, 0, cw * cell, ch * cell);
	};

	// ---------------------------------------------------------------- `l`: the block drawn
	/**
	 * Below the topsoil the photograph's cut faces fade out and the block goes on as a drawing in the same
	 * planes: its strata as fine lines along the two cuts, made once for the box (`lineCv`), and on the cuts
	 * the ground's temperature as isotherms, lines of equal warmth or cold round the boreholes, which move
	 * out from them as the seasons pass.
	 */
	const lineCv = typeof document === 'undefined' ? null : document.createElement('canvas');
	/** the strata's boundaries (m), and the fine bedding between them from this depth down */
	const BEDS = [-1.0, -2.6, -4.8, -8.6, -12.8, -17.5];
	const BEDDED = -4.8;
	/** a bed's line wanders a little along the cut */
	const wander = (u: number, k: number) => 0.22 * Math.sin(0.19 * u + k * 1.7) + 0.1 * Math.sin(0.53 * u + k * 2.9);
	const facePt = (face: number, u: number, y: number): V3 => (face === 0 ? [u, y, 0] : [0, y, u]);

	const linesLayout = (v: View, ln: Lens) => {
		const lx = lineCv?.getContext('2d');
		if (!lineCv || !lx) return;
		const d = dpr.back;
		lineCv.width = Math.max(1, Math.round(v.W * d));
		lineCv.height = Math.max(1, Math.round(v.H * d));
		lx.setTransform(d, 0, 0, d, 0, 0);
		lx.lineCap = 'round';
		lx.lineJoin = 'round';
		const q = [0, 0, 0];
		const sc = ln.scale(ln.at([0, -6, 0], q)[2]);
		const bed = (y0: number, k: number, major: boolean) => {
			const fade = deep(y0, 8, 21);
			if (fade < 0.03) return;
			lx.strokeStyle = major ? 'rgb(112,96,78)' : 'rgb(138,126,110)';
			lx.globalAlpha = (major ? 0.55 : 0.24) * fade;
			lx.lineWidth = major ? clamp(0.03 * sc, 0.7, 1.1) : clamp(0.02 * sc, 0.5, 0.8);
			for (let face = 0; face < 2; face++) {
				const far = face === 0 ? BLOCK.x0 : BLOCK.z0;
				lx.beginPath();
				for (let u = 0, i = 0; u >= far; u -= 0.5, i++) {
					ln.at(facePt(face, u, y0 + wander(u + face * 37, k)), q);
					if (i === 0) lx.moveTo(q[0], q[1]);
					else lx.lineTo(q[0], q[1]);
				}
				lx.stroke();
			}
		};
		BEDS.forEach((y, k) => bed(y, k, true));
		// the fine bedding of the rock, closer together the deeper
		for (let k = 0; k < BEDS.length - 1; k++) {
			if (BEDS[k] > BEDDED) continue;
			const gap = BEDS[k] - BEDS[k + 1];
			const n = Math.max(2, Math.round(gap / 0.75));
			for (let j = 1; j < n; j++) bed(BEDS[k] - (gap * j) / n, k * 7 + j, false);
		}
		const below = BEDS[BEDS.length - 1];
		for (let j = 1; j < 6; j++) bed(below - 0.75 * j, 60 + j, false);
		// the block's corner, down into the haze
		lx.strokeStyle = 'rgb(112,96,78)';
		lx.lineWidth = clamp(0.03 * sc, 0.7, 1.1);
		for (let y = -0.6; y > -21; y -= 0.5) {
			lx.globalAlpha = 0.5 * deep(y, 8, 21);
			lx.beginPath();
			ln.at([0, y, 0], q);
			lx.moveTo(q[0], q[1]);
			ln.at([0, y - 0.5, 0], q);
			lx.lineTo(q[0], q[1]);
			lx.stroke();
		}
		lx.globalAlpha = 1;
		isoLayout(ln);
	};

	/** the isotherms' grid on each cut: along it from the corner (u, m), down it (y, m) */
	const NU = 65;
	const UST = 0.25;
	const NY = 50;
	const YST = 0.4;
	const yOf = (j: number) => TOP - 0.1 - j * YST;
	const NODES = NU * NY;
	const isoK = new Float32Array(2 * NODES * HOLES.length);
	const isoX = new Float32Array(2 * NODES);
	const isoY = new Float32Array(2 * NODES);
	const isoV = new Float32Array(2 * NODES);
	const TAPER = Float32Array.from({ length: NY }, (_, j) => taper(yOf(j)));
	let isoW = 1;
	const isoLayout = (ln: Lens) => {
		const q = [0, 0, 0];
		for (let face = 0; face < 2; face++)
			for (let j = 0; j < NY; j++)
				for (let i = 0; i < NU; i++) {
					const n = face * NODES + j * NU + i;
					const p = facePt(face, -i * UST, yOf(j));
					ln.at(p, q);
					isoX[n] = q[0];
					isoY[n] = q[1];
					HOLES.forEach(([bx, bz], b) => (isoK[n * HOLES.length + b] = indexOf(Math.hypot(p[0] - bx, p[2] - bz))));
				}
		isoW = clamp(0.034 * ln.scale(ln.at([0, -6, 0], q)[2]), 0.8, 1.35);
	};
	/** the isotherms' levels, the cold's and the warmth's, and their colours (cold–pale–warm, quiet) */
	const LEVELS = [-0.62, -0.26, 0.26, 0.62];
	const LEVEL_RGB = LEVELS.map((L) => {
		const end = L < 0 ? COOL : WARM;
		const k = 0.7 + 0.3 * (Math.abs(L) / 0.62);
		// a little deeper than the field's own colour, so that the lines hold on the pale cuts
		return `rgb(${PALE.map((c, j) => Math.round((c + (end[j] - c) * k) * 0.86)).join(',')})`;
	});
	/** the grid's rows in bands, each band one strength as the ground fades into the haze */
	const BANDS = 5;
	const BAND_A = Float32Array.from({ length: BANDS }, (_, k) => deep(yOf(((k + 0.5) * (NY - 1)) / BANDS), 8, 21));

	/** a piece of an isotherm between two cell edges: each edge from node `a` to node `b`, where the field crosses `L` */
	const seg = (ctx: CanvasRenderingContext2D, L: number, a0: number, b0: number, a1: number, b1: number) => {
		const t0 = (L - isoV[a0]) / (isoV[b0] - isoV[a0] || 1e-6);
		const t1 = (L - isoV[a1]) / (isoV[b1] - isoV[a1] || 1e-6);
		ctx.moveTo(isoX[a0] + (isoX[b0] - isoX[a0]) * t0, isoY[a0] + (isoY[b0] - isoY[a0]) * t0);
		ctx.lineTo(isoX[a1] + (isoX[b1] - isoX[a1]) * t1, isoY[a1] + (isoY[b1] - isoY[a1]) * t1);
	};
	const isotherms = (ctx: CanvasRenderingContext2D) => {
		const nh = HOLES.length;
		for (let n = 0; n < 2 * NODES; n++) {
			let T = 0;
			for (let b = 0; b < nh; b++) T += lookup(F, isoK[n * nh + b]);
			isoV[n] = T * TAPER[((n % NODES) / NU) | 0];
		}
		ctx.save();
		ctx.lineWidth = isoW;
		ctx.lineCap = 'round';
		for (let li = 0; li < LEVELS.length; li++) {
			const L = LEVELS[li];
			ctx.strokeStyle = LEVEL_RGB[li];
			for (let band = 0; band < BANDS; band++) {
				const j0 = Math.floor((band * (NY - 1)) / BANDS);
				const j1 = Math.floor(((band + 1) * (NY - 1)) / BANDS);
				ctx.globalAlpha = 0.92 * BAND_A[band];
				if (ctx.globalAlpha < 0.02) continue;
				ctx.beginPath();
				for (let face = 0; face < 2; face++)
					for (let j = j0; j < j1; j++)
						for (let i = 0; i < NU - 1; i++) {
							const a = face * NODES + j * NU + i;
							const b = a + 1;
							const c = b + NU;
							const d = a + NU;
							const s = (isoV[a] >= L ? 1 : 0) | (isoV[b] >= L ? 2 : 0) | (isoV[c] >= L ? 4 : 0) | (isoV[d] >= L ? 8 : 0);
							if (s === 0 || s === 15) continue;
							// the edges: AB = (a, b), BC = (b, c), CD = (c, d), DA = (d, a)
							const mid = (isoV[a] + isoV[b] + isoV[c] + isoV[d]) / 4 >= L;
							switch (s) {
								case 1:
								case 14:
									seg(ctx, L, d, a, a, b);
									break;
								case 2:
								case 13:
									seg(ctx, L, a, b, b, c);
									break;
								case 3:
								case 12:
									seg(ctx, L, d, a, b, c);
									break;
								case 4:
								case 11:
									seg(ctx, L, b, c, c, d);
									break;
								case 6:
								case 9:
									seg(ctx, L, a, b, c, d);
									break;
								case 7:
								case 8:
									seg(ctx, L, c, d, d, a);
									break;
								case 5:
									if (mid) {
										seg(ctx, L, a, b, b, c);
										seg(ctx, L, c, d, d, a);
									} else {
										seg(ctx, L, d, a, a, b);
										seg(ctx, L, b, c, c, d);
									}
									break;
								case 10:
									if (mid) {
										seg(ctx, L, d, a, a, b);
										seg(ctx, L, b, c, c, d);
									} else {
										seg(ctx, L, a, b, b, c);
										seg(ctx, L, c, d, d, a);
									}
									break;
							}
						}
				ctx.stroke();
			}
		}
		ctx.restore();
	};

	const drawn = (ctx: CanvasRenderingContext2D) => {
		if (lineCv) {
			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.drawImage(lineCv, 0, 0, ctx.canvas.width, ctx.canvas.height);
			ctx.restore();
		}
		// a breath of the warmth and the cold on the cuts, under their isotherms
		if (faceField(0.42, 0.9)) {
			ctx.save();
			blit(ctx);
			ctx.restore();
		}
		isotherms(ctx);
	};

	// ---------------------------------------------------------------- the boreholes, the U-tubes, the pipes
	/** a straight line in the scene, in pieces whose strength follows `alpha` along it (0 → 1) */
	const lineA = [0, 0, 0];
	const lineB = [0, 0, 0];
	const lineP = [0, 0, 0];
	const line3 = (ctx: CanvasRenderingContext2D, ln: Lens, a: V3, b: V3, pieces: number, alpha: (k: number) => number) => {
		let p = ln.at(a, lineA);
		let q = lineB;
		for (let i = 1; i <= pieces; i++) {
			const k = i / pieces;
			lineP[0] = a[0] + (b[0] - a[0]) * k;
			lineP[1] = a[1] + (b[1] - a[1]) * k;
			lineP[2] = a[2] + (b[2] - a[2]) * k;
			ln.at(lineP, q);
			const al = alpha(k - 0.5 / pieces);
			if (al > 0.01) {
				ctx.globalAlpha = al;
				ctx.beginPath();
				ctx.moveTo(p[0], p[1]);
				ctx.lineTo(q[0], q[1]);
				ctx.stroke();
			}
			const was = p;
			p = q;
			q = was;
		}
	};

	/** the leg offsets of a borehole's U-tube: across its cut (in the cut's plane), or along x inside */
	const legsOf = (h: number): [V3, V3] => {
		const [bx, bz] = HOLES[h];
		if (bx === 0) return [[0, 0, LEG], [0, 0, -LEG]];
		return [[-LEG, 0, 0], [LEG, 0, 0]];
	};

	const tubes = (ctx: CanvasRenderingContext2D, ln: Lens, t: number, which: number[], bottom: number, fadeFrom: number) => {
		const s = season(t);
		const sc = ln.scale(ln.at([HOLES[0][0], -6, HOLES[0][1]], tmp)[2]);
		ctx.save();
		ctx.lineCap = 'butt';
		const depthAlpha = (k: number) => {
			const y = TOP + (bottom - TOP) * k;
			return deep(y, fadeFrom, -bottom);
		};
		for (const h of which) {
			const [bx, bz] = HOLES[h];
			// the borehole: grout, pale, 15 cm wide
			ctx.strokeStyle = 'rgb(232,228,218)';
			ctx.lineWidth = Math.max(1, 2 * BORE * sc);
			line3(ctx, ln, [bx, TOP, bz], [bx, bottom, bz], 10, (k) => 0.34 * depthAlpha(k));
			// the U-tube's two legs: the one going down carries the house's fluid, the one coming up has
			// given it to the ground or taken from it, so is a little nearer the ground's own temperature
			const [la, lb] = legsOf(h);
			ctx.lineWidth = Math.max(0.75, 0.032 * sc);
			ctx.strokeStyle = fluidOf(s);
			line3(ctx, ln, [bx + la[0], TOP, bz + la[2]], [bx + la[0], bottom, bz + la[2]], 10, (k) => 0.95 * depthAlpha(k));
			ctx.strokeStyle = fluidOf(s * 0.7);
			line3(ctx, ln, [bx + lb[0], TOP, bz + lb[2]], [bx + lb[0], bottom, bz + lb[2]], 10, (k) => 0.9 * depthAlpha(k));
		}
		ctx.restore();
	};

	/**
	 * The pipes from each borehole to the house: their line on the lawn above them, as a plan marks a
	 * buried pipe, a soft trace meeting at the house's corner, where they go in; and where a cut passes
	 * through a borehole, the pipe's drop from the lawn's edge down to its depth, on the cut
	 */
	// the boreholes' heads on the lawn and at the pipes' depth, and where the pipes go into the house
	const HEAD_UP: readonly V3[] = HOLES.map(([bx, bz]): V3 => [bx, 0, bz]);
	const HEAD_DOWN: readonly V3[] = HOLES.map(([bx, bz]): V3 => [bx, TOP, bz]);
	const INTO_UP: V3 = [INTO[0], 0, INTO[2]];
	/** the pipes of the first `n` boreholes, and their drops from the lawn to the pipes' depth (in `k` the fourth, inside the block, is not shown, nor its pipe) */
	const headers = (ctx: CanvasRenderingContext2D, ln: Lens, t: number, strength: number, n: number) => {
		const s = season(t);
		const soft = () => strength * 0.22;
		const full = () => strength;
		ctx.save();
		ctx.lineCap = 'round';
		ctx.strokeStyle = fluidOf(s * 0.85);
		ctx.lineWidth = 6;
		for (let h = 0; h < n; h++) line3(ctx, ln, HEAD_UP[h], INTO_UP, 1, soft);
		ctx.lineWidth = 1.1;
		for (let h = 0; h < n; h++) line3(ctx, ln, HEAD_UP[h], INTO_UP, 1, full);
		for (let h = 0; h < n; h++) line3(ctx, ln, HEAD_UP[h], HEAD_DOWN[h], 1, full);
		ctx.restore();
	};

	/** the band at the box's foot where the drawing fades out (made once for the box) */
	const RIM = 0.07;
	let rim: CanvasGradient | undefined;

	const draw = (t: number) => {
		for (const ctx of [back, front]) {
			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
			ctx.restore();
		}
		if (!view || !lens) return;
		groundAt(t, F);
		frost(front, t);
		if (kind === 'k') {
			if (faceField(0.55, 0.8)) {
				front.save();
				blit(front);
				front.restore();
			}
			// the boreholes the cuts pass through (the fourth stands inside the block)
			tubes(front, lens, t, [0, 1, 2], -20, 6);
			headers(front, lens, t, 0.6, 3);
		} else {
			drawn(back);
			tubes(back, lens, t, [0, 1, 2, 3], -21, 6);
			headers(front, lens, t, 0.6, 4);
		}
		// where the box cuts the block off before the ground has faded, what is drawn fades out before its edge
		if (rim) {
			for (const ctx of [back, front]) {
				ctx.save();
				ctx.globalAlpha = 1;
				ctx.globalCompositeOperation = 'destination-out';
				ctx.fillStyle = rim;
				ctx.fillRect(0, view.H - RIM * view.H, view.W, RIM * view.H + 1);
				ctx.restore();
			}
		}
	};

	return {
		resize(v) {
			view = v;
			lens = lensOf(CAM, CROP, v);
			clock = STILL;
			cellsLayout(v, lens);
			frostLayout(v, lens);
			if (kind === 'l') linesLayout(v, lens);
			rim = front.createLinearGradient(0, v.H - RIM * v.H, 0, v.H);
			rim.addColorStop(0, 'rgba(0,0,0,0)');
			rim.addColorStop(0.8, 'rgba(0,0,0,1)');
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			draw(clock);
		},
		still() {
			draw(clock);
		}
	};
};
