// The landing's renewables scene in the axonometric versions (`?geo=i|j`, physics/iso.ts): a
// house on a block of ground cut away on two faces, seen along one axonometric camera, and the
// ground's temperature drawn on those faces, on the planes of the render. Over a year the house's
// heat pump puts heat into the ground in summer (it cools the rooms) and takes it back out in winter
// (it heats them). The ground answers slowly: round the exchanger it warms and cools with the
// seasons, and the farther from it, the later and the less — the periodic heat-conduction solution
// round a line source, an amplitude that falls away as e^(−r/δ) and a lag that grows as r/δ
// (δ = √(2α/ω), a few metres for a year), with the ground's own seasonal wave coming down from the
// surface in the same way. The deep ground goes on below the block's fade.
// - `i` vertical closed loop: the block is cut through the house and its garden. Two boreholes (15 cm,
//   6 m apart, going on far below) stand in the section under the lawn, each a grout column with a
//   U-tube; one header pair at 1.5 m runs to them from the heat pump in the utility room. The ground
//   is a soft warm–cool field on both cut faces, wrapping the corner; the rooms in the section take
//   the opposite colour (cooled in summer, warmed in winter)
// - `j` shallow horizontal loop: the garden is dug open to 1.5 m and two slinky coils lie on the
//   trench floor (in the render). The ground's temperature is drawn as fine isotherms on every face
//   the cut shows — the trench floor, its walls and the block's faces — closed round the coils and
//   moving out from them as the season turns
import type { MakePainter, View } from '../scenes.js';
import { LH, applyMask, clamp, ease, fadeAt, fadeMask, inPhoto, mapOf, poly, rgb, wipe, type Ctx, type Map, type Tall, type XY } from './iso.js';

/** the tall frames: the wide photograph's x0.. across, scaled by k, its top at dy (scripts in the notes) */
export const TALL_I: Tall = { x0: 300, k: 1817 / 1736, dy: 150 };
export const TALL_J: Tall = { x0: 300, k: 1817 / 1736, dy: 150 };

/** a year, s */
const YEAR = 14;
/** px of the wide photograph per metre, along either horizontal axis and down */
const M = 50;
/** the periodic penetration depth of the ground round the exchanger and from the surface, m */
const DELTA = 2.6;
const DELTA_N = 3;
/** the ground's own seasonal wave against the exchanger's, at the surface */
const NATURAL = 0.32;
/** the colours of the warm and the cool ground: the scene's orange and blue, low in saturation */
const WARM = [222, 136, 90] as const;
const COOL = [118, 168, 214] as const;
const INK = [38, 40, 44] as const;
const GROUT = [232, 228, 220] as const;

/** the exchanger's amplitude at r metres from it (a line source of finite radius r0) and its lag, rad */
const amp = (r: number, r0: number) => Math.exp(-r / DELTA) / Math.sqrt(1 + r / r0);

/**
 * A plane of the cut, as a grid of points: where each lies in the photograph (an affine map of the grid)
 * and its share of the year's swing, split into the parts in phase with cos ωt and with sin ωt, so that
 * a frame only adds the two.
 */
type Plane = { nx: number; ny: number; o: XY; ex: XY; ey: XY; C: Float32Array; S: Float32Array; V: Float32Array; W: Float32Array };

const plane = (nx: number, ny: number, o: XY, ex: XY, ey: XY, at: (p: number, q: number) => [number, number, number], field: (u: number, w: number, z: number) => [number, number]): Plane => {
	const C = new Float32Array(nx * ny);
	const S = new Float32Array(nx * ny);
	const W = new Float32Array(nx * ny);
	for (let j = 0; j < ny; j++)
		for (let i = 0; i < nx; i++) {
			const p = i / (nx - 1);
			const q = j / (ny - 1);
			const [u, w, z] = at(p, q);
			const [c, s] = field(u, w, z);
			const k = j * nx + i;
			C[k] = c;
			S[k] = s;
			// how strongly the point may show: the fade of the deep ground at its place in the photograph
			W[k] = fadeAt(o[1] + p * ex[1] + q * ey[1]);
		}
	return { nx, ny, o, ex, ey, C, S, V: new Float32Array(nx * ny), W };
};

/** the swing at each point now: T = C cos ωt + S sin ωt */
const sample = (P: Plane, wt: number) => {
	const c = Math.cos(wt);
	const s = Math.sin(wt);
	for (let k = 0; k < P.V.length; k++) P.V[k] = P.C[k] * c + P.S[k] * s;
};

const along = (A: XY, B: XY, k: number): [number, number] => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];

export const makeRenewIso: MakePainter = (setup) => (setup.trial === 'j' ? makeTrench(setup) : makeBoreholes(setup));

/* ------------------------------------------------------------------ i: boreholes in the section */

/** the block's left face (through the house and the lawn) and its right face, in the wide photograph */
const BI = { L: [397, 668] as XY, F: [1507, 1222] as XY, R: [1940, 1005] as XY, depth: 892 };
const topI = (x: number) => BI.L[1] + ((BI.F[1] - BI.L[1]) / (BI.F[0] - BI.L[0])) * (x - BI.L[0]);
/** the boreholes' places on the left face (6 m apart, 3.3 m and more from the house), the header's depth */
const HOLES = [1070, 1370];
const HEADER = 1.5 * M;
/** the borehole (15 cm) and the U-tube's legs either side of its middle */
const HOLE_W = 0.15 * M;
const LEG = 2.3;
/** the heat pump's foot in the utility room */
const PUMP: XY = [566, 712];
/** the rooms in the section, the two storeys between the walls (the roof space left out) */
const ROOMS: XY[] = [
	[489, 714],
	[489, 412],
	[903, 619],
	[903, 920]
];

const makeBoreholes: MakePainter = ({ front, frame, dpr }) => {
	let view: View | undefined;
	let map: Map | undefined;
	let clock = 0;
	let mask: CanvasGradient | undefined;
	// the field: the left face from the block's corner to the front corner, the right face from there on
	const LX = 112;
	const LY = 90;
	const RX = 44;
	const xF = BI.F[0];
	const field = (u: number, w: number, z: number): [number, number] => {
		let c = 0;
		let s = 0;
		// the ground's own wave from the surface (weaker here than the holes')
		const an = 0.55 * NATURAL * Math.exp(-z / DELTA_N);
		c += an * Math.cos(z / DELTA_N);
		s += an * Math.sin(z / DELTA_N);
		// the boreholes, from the header down: line sources along the hole
		// the hole's top is at the header (1.5 m): above it the source fades out
		const top = clamp((z - 0.6) / 1.5);
		for (const hx of HOLES) {
			const hu = (hx - BI.L[0]) / M;
			const r = Math.hypot(u - hu, w);
			const a = amp(r, 0.9) * top;
			c += a * Math.cos(r / DELTA);
			s += a * Math.sin(r / DELTA);
		}
		return [c, s];
	};
	const uF = (xF - BI.L[0]) / M;
	const left = plane(
		LX,
		LY,
		BI.L,
		[xF - BI.L[0], BI.F[1] - BI.L[1]],
		[0, BI.depth],
		(p, q) => [p * uF, 0, (q * BI.depth) / M],
		field
	);
	const right = plane(
		RX,
		LY,
		BI.F,
		[BI.R[0] - xF, BI.R[1] - BI.F[1]],
		[0, BI.depth],
		(p, q) => [uF, (p * (BI.R[0] - xF)) / M, (q * BI.depth) / M],
		field
	);
	const canvas = (nx: number, ny: number) => {
		if (typeof document === 'undefined') return null;
		const c = document.createElement('canvas');
		c.width = nx;
		c.height = ny;
		const x = c.getContext('2d');
		return x ? { c, x, d: x.createImageData(nx, ny) } : null;
	};
	const imgL = canvas(LX, LY);
	const imgR = canvas(RX, LY);
	const W1 = rgb(WARM);
	const C1 = rgb(COOL);
	const INK1 = rgb(INK);
	const GROUT1 = rgb(GROUT);

	/** the field drawn into a plane's small picture: warm or cool by its sign, as strong as its swing */
	const paint = (P: Plane, img: NonNullable<ReturnType<typeof canvas>>) => {
		const px4 = img.d.data;
		for (let k = 0; k < P.V.length; k++) {
			const v = P.V[k];
			const end = v < 0 ? COOL : WARM;
			px4[k * 4] = end[0];
			px4[k * 4 + 1] = end[1];
			px4[k * 4 + 2] = end[2];
			// a softened scale, so that the far, late part of the swing still shows (its shape is the solution's)
			px4[k * 4 + 3] = Math.round(255 * 0.72 * Math.min(1, Math.abs(v) ** 0.55) * P.W[k]);
		}
		img.x.putImageData(img.d, 0, 0);
	};
	const place = (ctx: Ctx, P: Plane, img: NonNullable<ReturnType<typeof canvas>>, face: XY[]) => {
		ctx.save();
		ctx.beginPath();
		poly(ctx, face);
		ctx.clip();
		// the grid's cells onto the face: one cell is ex / (nx − 1) across and ey / (ny − 1) down
		ctx.transform(P.ex[0] / (P.nx - 1), P.ex[1] / (P.nx - 1), P.ey[0] / (P.ny - 1), P.ey[1] / (P.ny - 1), P.o[0], P.o[1]);
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(img.c, -0.5, -0.5);
		ctx.restore();
	};

	const FACE_L: XY[] = [BI.L, BI.F, [BI.F[0], BI.F[1] + BI.depth], [BI.L[0], BI.L[1] + BI.depth]];
	const FACE_R: XY[] = [BI.F, BI.R, [BI.R[0], BI.R[1] + BI.depth], [BI.F[0], BI.F[1] + BI.depth]];

	/** the pipes: the header pair from the heat pump down and along to the boreholes, and each U-tube */
	const pipes = (ctx: Ctx, off: number) => {
		const hy = (x: number) => topI(x) + HEADER + off;
		ctx.moveTo(PUMP[0] + off, PUMP[1]);
		ctx.lineTo(PUMP[0] + off, hy(PUMP[0] + off));
		ctx.lineTo(HOLES[HOLES.length - 1] + off, hy(HOLES[HOLES.length - 1] + off));
		for (const x of HOLES) {
			ctx.moveTo(x + off, hy(x + off));
			ctx.lineTo(x + off, LH);
		}
	};

	const draw = (t: number) => {
		wipe(front);
		if (!view || !map) return;
		const wt = (2 * Math.PI * t) / YEAR;
		const ctx = front;
		ctx.save();
		inPhoto(ctx, map, dpr.front);
		sample(left, wt);
		sample(right, wt);
		if (imgL && imgR) {
			paint(left, imgL);
			paint(right, imgR);
			place(ctx, left, imgL, FACE_L);
			place(ctx, right, imgR, FACE_R);
		}
		// the boreholes: grout columns going on down past the fade
		ctx.fillStyle = GROUT1;
		ctx.globalAlpha = 0.6;
		for (const x of HOLES) ctx.fillRect(x - HOLE_W / 2, topI(x) + HEADER, HOLE_W, LH - topI(x) - HEADER);
		// the fluid's colour: warmer than the ground going down in summer, cooler in winter
		const s = Math.cos(wt);
		const sc = map.sc;
		ctx.lineJoin = 'round';
		ctx.lineCap = 'round';
		ctx.lineWidth = 2 / sc;
		ctx.strokeStyle = INK1;
		ctx.globalAlpha = 0.88;
		ctx.beginPath();
		pipes(ctx, -LEG);
		pipes(ctx, LEG);
		ctx.stroke();
		ctx.strokeStyle = s > 0 ? W1 : C1;
		ctx.globalAlpha = 0.25 + 0.7 * Math.abs(s) ** 0.8;
		ctx.lineWidth = 1.3 / sc;
		ctx.beginPath();
		pipes(ctx, -LEG);
		pipes(ctx, LEG);
		ctx.stroke();
		// the rooms: cooled in summer, warmed in winter (the ground's opposite)
		ctx.globalAlpha = 0.34 * Math.abs(s) ** 0.9;
		ctx.globalCompositeOperation = 'soft-light';
		ctx.fillStyle = s > 0 ? C1 : W1;
		ctx.beginPath();
		poly(ctx, ROOMS);
		ctx.fill();
		ctx.globalCompositeOperation = 'source-over';
		ctx.globalAlpha = 0.07 * Math.abs(s);
		ctx.fill();
		ctx.globalAlpha = 1;
		if (mask) applyMask(ctx, mask);
		ctx.restore();
	};

	return {
		resize(v) {
			view = v;
			map = mapOf(v, frame, TALL_I);
			const ctx = front;
			ctx.save();
			inPhoto(ctx, map, dpr.front);
			mask = fadeMask(ctx);
			ctx.restore();
			draw(clock);
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			draw(clock);
		},
		still() {
			// early winter: the heat pump has begun to take heat out, the ground round the holes has turned
			// cool, the warmth of the summer still lies a little farther out, and the rooms are warmed
			draw(STILL_I);
		}
	};
};
const STILL_I = YEAR * 0.41;

/* ------------------------------------------------------------------ j: slinky coils in a trench */

/** the block, the trench (its floor 1.5 m down) and the coils on its floor, in the wide photograph */
const BJ = { L: [344, 681] as XY, F: [1497, 1261] as XY, R: [1986, 1015] as XY, depth: 846 };
const D_J = 77;
/** the trench: from the left face at x 880 to the front corner along u, to x 1765 on the right face along w */
const XN = 880;
const XW = 1765;
const topJ = (x: number) => BJ.L[1] + ((BJ.F[1] - BJ.L[1]) / (BJ.F[0] - BJ.L[0])) * (x - BJ.L[0]);
const topJR = (x: number) => BJ.F[1] + ((BJ.R[1] - BJ.F[1]) / (BJ.R[0] - BJ.F[0])) * (x - BJ.F[0]);
/** the coils across the trench (share of its width) and along it (share of its length) */
const COILS = [0.18, 0.57];
const COIL_RUN = [0.0, 0.89];
/** the isotherms drawn, of the swing (the coils' own is 1) */
const LEVELS = [-0.8, -0.62, -0.46, -0.32, -0.2, -0.1, 0.1, 0.2, 0.32, 0.46, 0.62, 0.8];

const makeTrench: MakePainter = ({ front, frame, dpr }) => {
	let view: View | undefined;
	let map: Map | undefined;
	let clock = 0;
	let mask: CanvasGradient | undefined;
	const U = (x: number) => (x - BJ.L[0]) / M;
	const uN = U(XN);
	const uF = U(BJ.F[0]);
	const wN = (XW - BJ.F[0]) / M;
	const wR = (BJ.R[0] - BJ.F[0]) / M;
	const D = D_J / M;
	const u0 = uN + COIL_RUN[0] * (uF - uN);
	const u1 = uN + COIL_RUN[1] * (uF - uN);
	const ws = COILS.map((k) => k * wN);
	/** the coils' reach along their length: whole along the run, falling away smoothly within a couple of metres
	 *  past the ends (smoothly, so that the lines round the ends do not turn on a corner) */
	const reach = (u: number) => ease((u - (u0 - 2.1)) / 2.4) * ease((u1 + 2.1 - u) / 2.4);
	const field = (u: number, w: number, z: number): [number, number] => {
		let c = 0;
		let s = 0;
		const an = NATURAL * Math.exp(-z / DELTA_N);
		c += an * Math.cos(z / DELTA_N);
		s += an * Math.sin(z / DELTA_N);
		const e = reach(u);
		if (e > 0)
			for (const wc of ws) {
				const r = Math.hypot(w - wc, z - D);
				const a = amp(r, 0.9) * e;
				c += a * Math.cos(r / DELTA);
				s += a * Math.sin(r / DELTA);
			}
		return [c, s];
	};

	// the planes the cut shows, each a grid mapped onto its parallelogram in the photograph
	const A: XY = [XN, topJ(XN) + D_J];
	const B: XY = [BJ.F[0], BJ.F[1] + D_J];
	const C: XY = [XW, topJR(XW) + D_J];
	const Dp: XY = [A[0] + (C[0] - B[0]), A[1] + (C[1] - B[1])];
	const deepL = BJ.depth;
	const planes: { P: Plane; face: XY[]; floor: boolean }[] = [];
	const add = (nx: number, ny: number, o: XY, ex: XY, ey: XY, at: (p: number, q: number) => [number, number, number], floor = false) => {
		const P = plane(nx, ny, o, ex, ey, at, field);
		planes.push({ P, floor, face: [o, [o[0] + ex[0], o[1] + ex[1]], [o[0] + ex[0] + ey[0], o[1] + ex[1] + ey[1]], [o[0] + ey[0], o[1] + ey[1]]] });
	};
	// the left face before the trench: from the ground down
	add(60, 70, BJ.L, [XN - BJ.L[0], topJ(XN) - BJ.L[1]], [0, deepL], (p, q) => [p * uN, 0, (q * deepL) / M]);
	// the left face under the trench: from its floor down
	add(70, 66, A, [B[0] - A[0], B[1] - A[1]], [0, deepL - D_J], (p, q) => [uN + p * (uF - uN), 0, D + (q * (deepL - D_J)) / M]);
	// the trench floor
	add(84, 40, A, [B[0] - A[0], B[1] - A[1]], [Dp[0] - A[0], Dp[1] - A[1]], (p, q) => [uN + p * (uF - uN), q * wN, D], true);
	// the trench's end wall (facing along the coils) and its far side wall
	add(40, 14, [XN, topJ(XN)], [Dp[0] - A[0], Dp[1] - A[1]], [0, D_J], (p, q) => [uN, p * wN, q * D]);
	add(84, 14, [Dp[0], Dp[1] - D_J], [C[0] - Dp[0], C[1] - Dp[1]], [0, D_J], (p, q) => [uN + p * (uF - uN), wN, q * D]);
	// the right face under the trench, and beyond it from the ground down
	add(36, 66, B, [C[0] - B[0], C[1] - B[1]], [0, deepL - D_J], (p, q) => [uF, p * wN, D + (q * (deepL - D_J)) / M]);
	add(30, 70, [XW, topJR(XW)], [BJ.R[0] - XW, BJ.R[1] - topJR(XW)], [0, deepL], (p, q) => [uF, wN + p * (wR - wN), (q * deepL) / M]);

	/** where the coils lie on the floor: kept clear, so that a line on the floor passes under a coil */
	const coilBand = (k: number): XY[] => {
		const half = 0.035;
		const a0 = COIL_RUN[0] - 0.01;
		const a1 = COIL_RUN[1] + 0.02;
		const at = (p: number, q: number): XY => [A[0] + p * (B[0] - A[0]) + q * (Dp[0] - A[0]), A[1] + p * (B[1] - A[1]) + q * (Dp[1] - A[1]) - 8];
		return [at(a0, k - half), at(a1, k - half), at(a1, k + half + 0.03), at(a0, k + half + 0.03)];
	};
	const bands = COILS.map(coilBand);

	// the lines a little deeper than the fields' ends, so that a fine line still reads on the soil
	const W1 = rgb([206, 108, 62]);
	const C1 = rgb([84, 144, 204]);
	const CASE = rgb([246, 242, 234]);

	/** marching squares over a plane at one level: the segments added to the current path */
	const contour = (ctx: Ctx, P: Plane, lv: number) => {
		const { nx, ny, V, o, ex, ey } = P;
		const dx0 = ex[0] / (nx - 1);
		const dx1 = ex[1] / (nx - 1);
		const dy0 = ey[0] / (ny - 1);
		const dy1 = ey[1] / (ny - 1);
		const X = (i: number, j: number) => o[0] + i * dx0 + j * dy0;
		const Y = (i: number, j: number) => o[1] + i * dx1 + j * dy1;
		for (let j = 0; j < ny - 1; j++)
			for (let i = 0; i < nx - 1; i++) {
				const k = j * nx + i;
				const a = V[k] - lv;
				const b = V[k + 1] - lv;
				const c = V[k + nx + 1] - lv;
				const d = V[k + nx] - lv;
				const m = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0);
				if (m === 0 || m === 15) continue;
				// crossings on the four edges, as grid coordinates
				const ta = a / (a - b);
				const tb = b / (b - c);
				const tc = d / (d - c);
				const td = a / (a - d);
				const e0x = i + ta;
				const e0y = j;
				const e1x = i + 1;
				const e1y = j + tb;
				const e2x = i + tc;
				const e2y = j + 1;
				const e3x = i;
				const e3y = j + td;
				const seg = (x0: number, y0: number, x1: number, y1: number) => {
					ctx.moveTo(X(x0, y0), Y(x0, y0));
					ctx.lineTo(X(x1, y1), Y(x1, y1));
				};
				switch (m) {
					case 1:
					case 14:
						seg(e0x, e0y, e3x, e3y);
						break;
					case 2:
					case 13:
						seg(e0x, e0y, e1x, e1y);
						break;
					case 3:
					case 12:
						seg(e1x, e1y, e3x, e3y);
						break;
					case 4:
					case 11:
						seg(e1x, e1y, e2x, e2y);
						break;
					case 6:
					case 9:
						seg(e0x, e0y, e2x, e2y);
						break;
					case 7:
					case 8:
						seg(e2x, e2y, e3x, e3y);
						break;
					case 5:
						seg(e0x, e0y, e1x, e1y);
						seg(e2x, e2y, e3x, e3y);
						break;
					case 10:
						seg(e0x, e0y, e3x, e3y);
						seg(e1x, e1y, e2x, e2y);
						break;
				}
			}
	};

	const draw = (t: number) => {
		wipe(front);
		if (!view || !map) return;
		const wt = (2 * Math.PI * t) / YEAR;
		const ctx = front;
		ctx.save();
		inPhoto(ctx, map, dpr.front);
		const sc = map.sc;
		ctx.lineJoin = 'round';
		ctx.lineCap = 'round';
		for (const { P, face, floor } of planes) {
			sample(P, wt);
			ctx.save();
			ctx.beginPath();
			poly(ctx, face);
			if (floor) for (const b of bands) poly(ctx, b);
			ctx.clip('evenodd');
			for (const lv of LEVELS) {
				const warm = lv > 0;
				const k = Math.abs(lv);
				ctx.beginPath();
				contour(ctx, P, lv);
				// the warm lines take a pale casing first, so that they stay apart from the soil, whose colour is near theirs
				if (warm) {
					ctx.strokeStyle = CASE;
					ctx.globalAlpha = 0.16 + 0.22 * k;
					ctx.lineWidth = 3 / sc;
					ctx.stroke();
				}
				// a soft halo under a fine line
				ctx.strokeStyle = warm ? W1 : C1;
				ctx.globalAlpha = 0.1 + 0.2 * k;
				ctx.lineWidth = 4.2 / sc;
				ctx.stroke();
				ctx.globalAlpha = 0.55 + 0.42 * k;
				ctx.lineWidth = 1.35 / sc;
				ctx.stroke();
			}
			ctx.restore();
		}
		ctx.globalAlpha = 1;
		if (mask) applyMask(ctx, mask);
		ctx.restore();
	};

	return {
		resize(v) {
			view = v;
			map = mapOf(v, frame, TALL_J);
			const ctx = front;
			ctx.save();
			inPhoto(ctx, map, dpr.front);
			mask = fadeMask(ctx);
			ctx.restore();
			draw(clock);
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			draw(clock);
		},
		still() {
			draw(STILL_J);
		}
	};
};
/** late summer: the warmth put in round the coils, the surface's warmth come part of the way down */
const STILL_J = YEAR * 0.08;
