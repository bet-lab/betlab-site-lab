// The landing's ground as a photograph that comes apart into grains (`?geo=n`, scenes.ts `trialPhoto`):
// a house on a small block of ground, seen from above at three quarters, on the page's paper. The block
// is real down its cut faces, then over its lower part and along its outer edges it loosens into grains
// that thin out onto the paper; the photograph's grains were made from the photograph itself
// (static/…/e3-strata-v2/MEDIA.md), and the grains drawn here are of the same colours, taken from the
// same faces by depth, so that the photograph and the drawing are one body of grains.
//
// Under the house is a vertical closed loop, as buildings have it: boreholes 15 cm wide, 5–6 m apart,
// each with its U-tube, joined 1.5 m below the lawn by pipes that go into the house, where the heat pump
// is. Two lie in the front cut and one in the side cut, as a section shows them; the fourth stands inside
// the block. They run on down past the block's floor (they are 100–200 m deep), and there they too go to
// grains. Everything is drawn with the photograph's own camera (depth-cam.ts).
//
// The ground's temperature is the line source's periodic answer to the seasons (as in renew-depth.ts):
// each borehole puts heat into the ground in summer and takes it back in winter, and the ground answers
// with the Kelvin functions ker and kei of the distance, later than the season and the later the farther.
// It is shown by the grains themselves: on the solid face a grain shows only where the ground is warmer
// or colder than it was, as a stipple of warm or cool grains round each borehole; where the face has come
// apart every grain shows, in its stratum's colour, warmed or cooled by the ground it left. The loose
// grains drift slowly out and down from the faces and fade, and new ones loosen in their place.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { clamp, lensOf, type Cam3, type Crop, type Lens, type V3 } from './depth-cam.js';

const CAM: Cam3 = { pos: [62, 52, 64], target: [-13, -7, -12], fov: 30 };
const CROP: Record<FrameId, Crop> = { L: [0, 0.15, 1, 0.9], V: [0.1, 0, 0.9, 1] };
/** the block of ground, m: the lawn is y = 0, the front cut z = 0, the side cut x = 0 */
const BLOCK = { x0: -26, y0: -20, z0: -24 };
/** the boreholes (x, z), m: two in the front cut, one in the side cut, one inside */
const HOLES: readonly (readonly [number, number])[] = [
	[-3.5, 0],
	[-9.5, 0],
	[0, -5.5],
	[-5.2, -7.4]
];
/** the boreholes a cut passes through (the fourth stands inside the block) */
const SEEN = 3;
/** the header pipes' depth, m */
const TOP = -1.5;
/** where the pipes go into the house: its corner nearest the boreholes */
const INTO: V3 = [-9.1, TOP, -6.1];
const BORE = 0.075;
const LEG = 0.04;

/** a year, s; the season: +1 summer (heat into the ground), −1 winter, each held a while, then turning */
const PERIOD = 10;
const season = (t: number) => Math.tanh(3 * Math.sin((2 * Math.PI * t) / PERIOD)) / Math.tanh(3);
const ALPHA = 1e-6 * (3.156e7 / PERIOD);
const OMEGA = (2 * Math.PI) / PERIOD;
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
const HB = HARM.map((n) => {
	let s = 0;
	const m = 400;
	for (let i = 0; i < m; i++) {
		const th = ((i + 0.5) / m) * Math.PI;
		s += (Math.tanh(3 * Math.sin(th)) / Math.tanh(3)) * Math.sin(n * th);
	}
	return (2 / m) * s;
});
const NR = 120;
const RMAX = 16;
const radiusOf = (i: number) => BORE + RMAX * (i / (NR - 1)) ** 2;
const indexOf = (r: number) => Math.min(NR - 1, Math.sqrt(Math.max(0, r - BORE) / RMAX) * (NR - 1));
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
const groundAt = (t: number, out: Float32Array) => {
	for (let i = 0; i < NR; i++) {
		let v = 0;
		for (let h = 0; h < HARM.length; h++) {
			const a = HARM[h] * OMEGA * t;
			v += HB[h] * (KEI[h][i] * Math.cos(a) + KER[h][i] * Math.sin(a));
		}
		out[i] = v / SCALE;
	}
};
const lookup = (F: Float32Array, k: number) => {
	const i = k | 0;
	return i >= NR - 1 ? F[NR - 1] : F[i] + (F[i + 1] - F[i]) * (k - i);
};
/** the surface holds the boreholes' warmth back near the top; full from 5 m down */
const taper = (y: number) => {
	const k = clamp((-y + TOP - 0.2) / 3.5);
	return k * k * (3 - 2 * k);
};
const smooth = (a: number, b: number, x: number) => {
	const k = clamp((x - a) / (b - a));
	return k * k * (3 - 2 * k);
};
/**
 * How far a cut face has come apart at a point (0 solid … 1 gone): down its lower part, and along its
 * outer edge. The photograph was dissolved by the same rule (MEDIA.md), so the drawn grains begin where
 * the photograph's thin out.
 */
const loose = (along: number, y: number) => Math.max(0.93 * smooth(-7, -21, y), 0.85 * smooth(3.5, 0, along) * smooth(-2, -6, y));

/** the colours of the cut faces' grains, 2 m bands from the lawn down, five each (taken from the photograph) */
const BANDS = [
	['#221912', '#29221c', '#373127', '#54483c', '#d0c1ac'],
	['#493521', '#5a422f', '#6c5539', '#8d6846', '#d4be97'],
	['#4f3520', '#60402a', '#7a583d', '#926848', '#be9672'],
	['#4c463c', '#5c5246', '#7a6b5a', '#988d7b', '#e7d8c1'],
	['#463e30', '#605442', '#7c6d58', '#a99680', '#ddd4c3'],
	['#554a3c', '#706557', '#897b63', '#b69f7d', '#decbb1'],
	['#2b2822', '#5b554a', '#7e7165', '#9c9387', '#dcddde'],
	['#353838', '#464641', '#605b52', '#7c796e', '#b8ad9f'],
	['#3a3731', '#56483a', '#716557', '#9b8a77', '#cecfce'],
	['#3d3d3f', '#54524b', '#7f6e5c', '#9c9080', '#eceae7']
];
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] as const;
/** cool – warm, softened: the thermal camera's two ends, low in saturation (as renew-depth.ts) */
const COOL = [86, 140, 192] as const;
const WARM = [224, 128, 78] as const;
const PALE = [236, 233, 226] as const;
/** a grain's look: its colour (band × five), warmed or cooled in nine steps, at six strengths */
const TINTS = 9;
const STRENGTHS = 6;
const COLOURS = BANDS.flat().map(hex);
const STYLE = (() => {
	const out: string[] = [];
	for (const c of COLOURS)
		for (let t = 0; t < TINTS; t++) {
			const m = (t - (TINTS - 1) / 2) / ((TINTS - 1) / 2);
			const end = m < 0 ? COOL : WARM;
			const k = Math.abs(m) * 0.88;
			const rgb = c.map((v, j) => Math.round(v + (end[j] - v) * k));
			for (let a = 1; a <= STRENGTHS; a++) out.push(`rgba(${rgb[0]},${rgb[1]},${rgb[2]},${((a / STRENGTHS) * 0.92).toFixed(3)})`);
		}
	return out;
})();
/** the pipes' fluid, from the winter's cold through a pale neutral to the summer's warmth */
const FLUID = Array.from({ length: 21 }, (_, i) => {
	const s = i / 10 - 1;
	const end = s < 0 ? COOL : WARM;
	const k = Math.abs(s) ** 0.8;
	return `rgb(${end.map((e, j) => Math.round(PALE[j] + (e - PALE[j]) * k)).join(',')})`;
});
const fluidOf = (s: number) => FLUID[Math.round((clamp(s, -1, 1) + 1) * 10)];
/** the summer's still: the warmth at the pipes inside the ring of the winter's cold, which has moved out */
const STILL = 2 * PERIOD + 1.9;

const seeded = (seed: number) => () => {
	seed = (seed * 1664525 + 1013904223) >>> 0;
	return seed / 4294967296;
};

/** the house as the photograph shows it (the render's), convex: a ray meets it if inside all its planes ahead */
const HOUSE: readonly (readonly [number, number, number, number])[] = (() => {
	const o = -0.12;
	const [z0, z1, eave, ridge] = [-14.5 - o, -6 + o, 6.2, 9.4];
	const zm = (z0 + z1) / 2;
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

// ---------------------------------------------------------------- the grains (made once: the camera does not move)
/** the cut faces' grains */
const NF = 3400;
const gx = new Float32Array(NF);
const gy = new Float32Array(NF);
const gz = new Float32Array(NF);
/** how far its face has come apart where it sits, and so how much it drifts */
const gw = new Float32Array(NF);
const gcol = new Uint16Array(NF);
const gsize = new Float32Array(NF);
/** its drift (m over a life), its life (s) and where in it it starts */
const gdx = new Float32Array(NF);
const gdy = new Float32Array(NF);
const gdz = new Float32Array(NF);
const glife = new Float32Array(NF);
const gphase = new Float32Array(NF);
/** its table index for each borehole, and its depth's taper */
const gk = new Float32Array(NF * HOLES.length);
const gtap = new Float32Array(NF);
(() => {
	const rand = seeded(2026);
	let i = 0;
	while (i < NF) {
		const front = rand() < 0.52;
		const along = rand() * (front ? -BLOCK.x0 : -BLOCK.z0);
		// from the lawn's edge to a little below the floor; more grains where the face comes apart
		const y = -0.5 - rand() * 22.5;
		const w = y < BLOCK.y0 ? 0.97 : loose(along, y);
		if (rand() > 0.16 + 0.84 * w) continue;
		const u = -(front ? -BLOCK.x0 : -BLOCK.z0) + along;
		gx[i] = front ? u : 0;
		gz[i] = front ? 0 : u;
		// below the floor, the loose grains hang a little out from under it
		if (y < BLOCK.y0) {
			if (front) gz[i] = -rand() * 3 + rand() * 1.2;
			else gx[i] = -rand() * 3 + rand() * 1.2;
		}
		gy[i] = y;
		gw[i] = w;
		const band = Math.min(BANDS.length - 1, Math.max(0, Math.floor(-y / 2)));
		gcol[i] = band * 5 + Math.floor(rand() * 5);
		gsize[i] = 0.06 + 0.1 * rand() ** 1.6;
		// out from the face and down, a little sideways; the more the face has come apart, the farther
		const reach = clamp((w - 0.18) / 0.55);
		const o = (0.5 + 2.2 * rand()) * reach;
		const side = (rand() - 0.5) * 1.2 * reach;
		const down = (0.6 + 3.2 * rand()) * reach;
		gdx[i] = front ? side : o;
		gdz[i] = front ? o : side;
		gdy[i] = -down;
		glife[i] = 8 + 7 * rand();
		gphase[i] = rand();
		HOLES.forEach(([bx, bz], b) => (gk[i * HOLES.length + b] = indexOf(Math.hypot(gx[i] - bx, gz[i] - bz))));
		gtap[i] = taper(y);
		i++;
	}
})();

/** the winter's frost on the lawn: pale grains where the house does not stand in front */
const NFROST = 2200;
const fx3 = new Float32Array(NFROST);
const fz3 = new Float32Array(NFROST);
const fa = new Float32Array(NFROST);
let frostN = 0;
(() => {
	const rand = seeded(1219);
	const d = [0, 0, 0];
	for (let i = 0; i < NFROST * 2 && frostN < NFROST; i++) {
		const x = BLOCK.x0 * rand();
		const z = BLOCK.z0 * rand();
		d[0] = x - CAM.pos[0];
		d[1] = -CAM.pos[1];
		d[2] = z - CAM.pos[2];
		if (inHouse(CAM.pos, d)) continue;
		// the lawn's own edges come apart too (MEDIA.md): no frost on what is gone
		// no frost on the paving round the house
		if (x > -21.6 && x < -7.4 && z > -16.2 && z < -4.4) continue;
		const edge = Math.min(x - BLOCK.x0, z - BLOCK.z0);
		fx3[frostN] = x;
		fz3[frostN] = z;
		fa[frostN] = (0.35 + 0.65 * rand()) * smooth(0, 2.2, edge);
		frostN++;
	}
})();

/** the boreholes below the floor: grains along their two legs, thinning with depth */
const NCOL = 90;
const cx3 = new Float32Array(SEEN * NCOL);
const cy3 = new Float32Array(SEEN * NCOL);
const cz3 = new Float32Array(SEEN * NCOL);
const ca = new Float32Array(SEEN * NCOL);
const cleg = new Uint8Array(SEEN * NCOL);
(() => {
	const rand = seeded(77);
	for (let h = 0; h < SEEN; h++) {
		const [bx, bz] = HOLES[h];
		for (let j = 0; j < NCOL; j++) {
			const n = h * NCOL + j;
			const leg = j % 2;
			const y = -12 - 21 * rand() ** 0.8;
			const off = (leg ? LEG : -LEG) + (rand() - 0.5) * 0.12 * clamp((-y - 16) / 6);
			cx3[n] = bx + (bx === 0 ? 0 : off);
			cz3[n] = bz + (bx === 0 ? off : 0);
			cy3[n] = y;
			cleg[n] = leg;
			// as the face comes apart round them; on below the floor, fewer and fainter
			ca[n] = smooth(-11, -17, y) * (1 - smooth(-24, -33, y)) * (0.45 + 0.55 * rand());
		}
	}
})();

/**
 * The ground's warmth and cold round the boreholes in the cuts: grains on the faces, densest by each
 * borehole and thinning out to 6 m from it, that show only where the ground is warmer or colder than it
 * was, in the thermal camera's two ends. They go on down into the faces' loose part and below the floor.
 */
const NH = 2700;
const hx3 = new Float32Array(NH);
const hy3 = new Float32Array(NH);
const hz3 = new Float32Array(NH);
const hk = new Float32Array(NH * HOLES.length);
const htap = new Float32Array(NH);
const hsize = new Float32Array(NH);
const hfaint = new Float32Array(NH);
let heatN = 0;
(() => {
	const rand = seeded(915);
	for (let tries = 0; tries < NH * 3 && heatN < NH; tries++) {
		const h = heatN % SEEN;
		const [bx, bz] = HOLES[h];
		const d = (rand() < 0.5 ? -1 : 1) * (0.12 + 6 * rand() ** 1.3);
		const y = TOP - 0.6 - 24 * rand() ** 1.15;
		const x = bx === 0 ? 0.02 : bx + d;
		const z = bx === 0 ? bz + d : 0.02;
		if (x < BLOCK.x0 || x > 0.05 || z < BLOCK.z0 || z > 0.05) continue;
		const along = bx === 0 ? -z : -x;
		const w = y < BLOCK.y0 ? 0.97 : loose(along, y);
		// past the floor, fewer
		if (y < BLOCK.y0 && rand() < 0.55) continue;
		hx3[heatN] = x + (y < BLOCK.y0 ? (rand() - 0.5) * 0.8 : 0);
		hz3[heatN] = z + (y < BLOCK.y0 ? (rand() - 0.5) * 0.8 : 0);
		hy3[heatN] = y;
		HOLES.forEach(([cx, cz], b) => (hk[heatN * HOLES.length + b] = indexOf(Math.hypot(x - cx, z - cz))));
		htap[heatN] = taper(y);
		hsize[heatN] = 0.12 + 0.1 * rand();
		// where the face has come apart, the warmth shows in fewer grains, as the ground itself thins
		hfaint[heatN] = (1 - 0.55 * w) * (0.55 + 0.45 * rand());
		heatN++;
	}
})();
/** the heat grains' looks: cool, warm; eight strengths */
const HEAT_LEVELS = 8;
/** on the dark strata the warm end is lifted a little, so the summer reads as well as the winter */
const HEAT_STYLE = [COOL, [240, 150, 96] as const].flatMap((c) =>
	Array.from({ length: HEAT_LEVELS }, (_, a) => `rgba(${c[0]},${c[1]},${c[2]},${(((a + 1) / HEAT_LEVELS) * 0.9).toFixed(3)})`)
);

export const makeRenewDust: MakePainter = ({ front }) => {
	let view: View | undefined;
	let lens: Lens | undefined;
	let clock = STILL;
	const F = new Float32Array(NR);
	const q = [0, 0, 0];
	const pt = [0, 0, 0];
	/** the faces' grains in this box: their place (CSS px), size, look; drawn grouped by look */
	const sx = new Float32Array(NF);
	const sy = new Float32Array(NF);
	const sr = new Float32Array(NF);
	const key = new Int32Array(NF);
	const counts = new Int32Array(STYLE.length + 1);
	const order = new Int32Array(NF);
	/** the still grains' place, made once for the box */
	const hx = new Float32Array(NF);
	const hy = new Float32Array(NF);
	const hr = new Float32Array(NF);
	let shown = NF;
	const frx = new Float32Array(NFROST);
	const fry = new Float32Array(NFROST);
	const frr = new Float32Array(NFROST);
	let frostShown = 0;
	const colx = new Float32Array(SEEN * NCOL);
	const coly = new Float32Array(SEEN * NCOL);
	const colr = new Float32Array(SEEN * NCOL);
	let rim: CanvasGradient | undefined;
	let rimL: CanvasGradient | undefined;
	let rimR: CanvasGradient | undefined;
	const RIM = 0.06;
	const SIDE = 0.04;
	const htx = new Float32Array(NH);
	const hty = new Float32Array(NH);
	const htr = new Float32Array(NH);
	const hkey = new Int32Array(NH);
	const hcounts = new Int32Array(HEAT_STYLE.length + 1);
	const horder = new Int32Array(NH);
	let heatShown = 0;

	const layout = (v: View, ln: Lens) => {
		// fewer grains in a small box, the same everywhere (they are in no order)
		const share = clamp((v.W * v.H) / (900 * 860), 0.32, 1);
		shown = Math.round(NF * share);
		for (let i = 0; i < NF; i++) {
			ln.at([gx[i], gy[i], gz[i]], q);
			hx[i] = q[0];
			hy[i] = q[1];
			hr[i] = clamp(gsize[i] * ln.scale(q[2]), 0.55, 2.4);
		}
		heatShown = Math.round(heatN * Math.max(share, 0.5));
		for (let i = 0; i < heatShown; i++) {
			ln.at([hx3[i], hy3[i], hz3[i]], q);
			htx[i] = q[0];
			hty[i] = q[1];
			htr[i] = clamp(hsize[i] * ln.scale(q[2]), 0.8, 2.6);
		}
		frostShown = Math.round(frostN * share);
		for (let i = 0; i < frostShown; i++) {
			ln.at([fx3[i], 0.05, fz3[i]], q);
			frx[i] = q[0];
			fry[i] = q[1];
			frr[i] = clamp(0.07 * ln.scale(q[2]), 0.6, 1.4);
		}
		for (let n = 0; n < SEEN * NCOL; n++) {
			ln.at([cx3[n], cy3[n], cz3[n]], q);
			colx[n] = q[0];
			coly[n] = q[1];
			colr[n] = clamp(0.07 * ln.scale(q[2]), 0.6, 1.8);
		}
		rim = front.createLinearGradient(0, v.H - RIM * v.H, 0, v.H);
		rim.addColorStop(0, 'rgba(0,0,0,0)');
		rim.addColorStop(0.85, 'rgba(0,0,0,1)');
		// and at the sides, where a narrow box cuts the loose grains off
		const sw = Math.max(8, SIDE * v.W);
		rimL = front.createLinearGradient(0, 0, sw, 0);
		rimL.addColorStop(0, 'rgba(0,0,0,1)');
		rimL.addColorStop(1, 'rgba(0,0,0,0)');
		rimR = front.createLinearGradient(v.W - sw, 0, v.W, 0);
		rimR.addColorStop(0, 'rgba(0,0,0,0)');
		rimR.addColorStop(1, 'rgba(0,0,0,1)');
	};

	/** the faces' grains: where each is at t, how strongly it shows, in what colour */
	const grains = (ctx: CanvasRenderingContext2D, ln: Lens, t: number) => {
		const nh = HOLES.length;
		counts.fill(0);
		const none = STYLE.length;
		for (let i = 0; i < shown; i++) {
			let T = 0;
			for (let b = 0; b < nh; b++) T += lookup(F, gk[i * nh + b]);
			const m = clamp(T * gtap[i], -1, 1);
			const w = gw[i];
			let fade = 1;
			if (w > 0.18) {
				// a loose grain drifts out and down over its life, and fades in and out of it
				const p = (t / glife[i] + gphase[i]) % 1;
				const e = p ** 1.5;
				pt[0] = gx[i] + gdx[i] * e;
				pt[1] = gy[i] + gdy[i] * e;
				pt[2] = gz[i] + gdz[i] * e;
				ln.at(pt, q);
				sx[i] = q[0];
				sy[i] = q[1];
				sr[i] = hr[i];
				fade = Math.sin(Math.PI * p) ** 0.7;
			} else {
				sx[i] = hx[i];
				sy[i] = hy[i];
				sr[i] = hr[i];
			}
			// where the face has come apart every grain shows; on the solid face, only the warmed or cooled
			// a moving grain fades in and out of its life whatever it shows, so none jumps back to its start in view
			const heatA = clamp(Math.abs(m) * 1.5 - 0.12) * (1 - 0.45 * w);
			const a = w > 0.18 ? Math.max(0.3 + 0.7 * w, heatA) * fade : heatA;
			const s = Math.round(a * STRENGTHS);
			if (s < 1) {
				key[i] = none;
				continue;
			}
			const tint = Math.round((m + 1) * ((TINTS - 1) / 2));
			const k = (gcol[i] * TINTS + tint) * STRENGTHS + Math.min(STRENGTHS, s) - 1;
			key[i] = k;
			counts[k]++;
		}
		// grouped by look: one fill style per group
		let acc = 0;
		for (let k = 0; k <= none; k++) {
			const c = counts[k];
			counts[k] = acc;
			acc += c;
		}
		for (let i = 0; i < shown; i++) if (key[i] !== none) order[counts[key[i]]++] = i;
		let last = -1;
		for (let j = 0; j < acc; j++) {
			const i = order[j];
			if (key[i] !== last) {
				last = key[i];
				ctx.fillStyle = STYLE[last];
			}
			const r = sr[i];
			ctx.fillRect(sx[i] - r / 2, sy[i] - r / 2, r, r);
		}
	};

	/** the ground's warmth and cold round the boreholes: a stipple that grows and spreads with the seasons */
	const heat = (ctx: CanvasRenderingContext2D) => {
		const nh = HOLES.length;
		hcounts.fill(0);
		const none = HEAT_STYLE.length;
		for (let i = 0; i < heatShown; i++) {
			let T = 0;
			for (let b = 0; b < nh; b++) T += lookup(F, hk[i * nh + b]);
			const m = clamp(T * htap[i], -1, 1);
			const a = clamp(Math.abs(m) * 1.7 - 0.06) * hfaint[i];
			const lv = Math.round(a * HEAT_LEVELS);
			if (lv < 1) {
				hkey[i] = none;
				continue;
			}
			const k = (m < 0 ? 0 : HEAT_LEVELS) + Math.min(HEAT_LEVELS, lv) - 1;
			hkey[i] = k;
			hcounts[k]++;
		}
		let acc = 0;
		for (let k = 0; k <= none; k++) {
			const c = hcounts[k];
			hcounts[k] = acc;
			acc += c;
		}
		for (let i = 0; i < heatShown; i++) if (hkey[i] !== none) horder[hcounts[hkey[i]]++] = i;
		let last = -1;
		for (let j = 0; j < acc; j++) {
			const i = horder[j];
			if (hkey[i] !== last) {
				last = hkey[i];
				ctx.fillStyle = HEAT_STYLE[last];
			}
			const r = htr[i];
			ctx.fillRect(htx[i] - r / 2, hty[i] - r / 2, r, r);
		}
	};

	/** a straight line in the scene, in pieces whose strength follows `alpha` along it (0 → 1) */
	const la = [0, 0, 0];
	const lb = [0, 0, 0];
	const lp = [0, 0, 0];
	const line3 = (ctx: CanvasRenderingContext2D, ln: Lens, a: V3, b: V3, pieces: number, alpha: (k: number) => number) => {
		let p = ln.at(a, la);
		let r = lb;
		for (let i = 1; i <= pieces; i++) {
			const k = i / pieces;
			lp[0] = a[0] + (b[0] - a[0]) * k;
			lp[1] = a[1] + (b[1] - a[1]) * k;
			lp[2] = a[2] + (b[2] - a[2]) * k;
			ln.at(lp, r);
			const al = alpha(k - 0.5 / pieces);
			if (al > 0.01) {
				ctx.globalAlpha = al;
				ctx.beginPath();
				ctx.moveTo(p[0], p[1]);
				ctx.lineTo(r[0], r[1]);
				ctx.stroke();
			}
			const was = p;
			p = r;
			r = was;
		}
	};

	/** the boreholes in the cuts: grout and the U-tube's legs, solid where the face is, fading as it comes apart */
	const HOLE_TOP: readonly V3[] = HOLES.map(([bx, bz]): V3 => [bx, TOP, bz]);
	const HOLE_DOWN: readonly V3[] = HOLES.map(([bx, bz]): V3 => [bx, -17, bz]);
	const legOf = (h: number, side: number): [V3, V3] => {
		const [bx, bz] = HOLES[h];
		const o = side ? LEG : -LEG;
		const dx = bx === 0 ? 0 : o;
		const dz = bx === 0 ? o : 0;
		return [
			[bx + dx, TOP, bz + dz],
			[bx + dx, -17, bz + dz]
		];
	};
	const LEGS = Array.from({ length: SEEN }, (_, h) => [legOf(h, 0), legOf(h, 1)]);
	const holeFade = (k: number) => 1 - smooth(-9, -17, TOP + (-17 - TOP) * k);
	const groutA = (k: number) => 0.34 * holeFade(k);
	const legA = (k: number) => 0.95 * holeFade(k);
	const legB = (k: number) => 0.9 * holeFade(k);
	const MID: V3 = [HOLES[0][0], -6, HOLES[0][1]];
	const tubes = (ctx: CanvasRenderingContext2D, ln: Lens, s: number) => {
		const sc = ln.scale(ln.at(MID, q)[2]);
		ctx.save();
		ctx.lineCap = 'butt';
		for (let h = 0; h < SEEN; h++) {
			ctx.strokeStyle = 'rgb(232,228,218)';
			ctx.lineWidth = Math.max(1, 2 * BORE * sc);
			line3(ctx, ln, HOLE_TOP[h], HOLE_DOWN[h], 10, groutA);
			ctx.lineWidth = Math.max(0.75, 0.032 * sc);
			ctx.strokeStyle = fluidOf(s);
			line3(ctx, ln, LEGS[h][0][0], LEGS[h][0][1], 10, legA);
			ctx.strokeStyle = fluidOf(s * 0.7);
			line3(ctx, ln, LEGS[h][1][0], LEGS[h][1][1], 10, legB);
		}
		ctx.restore();
		// below, the legs go on as grains of their fluid's colour, into the loose ground and past the floor
		ctx.save();
		for (let leg = 0; leg < 2; leg++) {
			ctx.fillStyle = fluidOf(leg ? s * 0.7 : s);
			for (let n = 0; n < SEEN * NCOL; n++) {
				if (cleg[n] !== leg || ca[n] < 0.02) continue;
				ctx.globalAlpha = ca[n];
				const r = colr[n];
				ctx.fillRect(colx[n] - r / 2, coly[n] - r / 2, r, r);
			}
		}
		ctx.restore();
	};

	/**
	 * The pipes from each borehole to the house: their line on the lawn above them, as a plan marks a buried
	 * pipe, meeting at the house's corner, where they go in; and their drop on the cut from the lawn's edge
	 */
	const HEAD_UP: readonly V3[] = HOLES.map(([bx, bz]): V3 => [bx, 0, bz]);
	const INTO_UP: V3 = [INTO[0], 0, INTO[2]];
	const soft = () => 0.13;
	const full = () => 0.6;
	const headers = (ctx: CanvasRenderingContext2D, ln: Lens, s: number) => {
		ctx.save();
		ctx.lineCap = 'round';
		ctx.strokeStyle = fluidOf(s * 0.85);
		ctx.lineWidth = 6;
		for (let h = 0; h < SEEN; h++) line3(ctx, ln, HEAD_UP[h], INTO_UP, 1, soft);
		ctx.lineWidth = 1.1;
		for (let h = 0; h < SEEN; h++) line3(ctx, ln, HEAD_UP[h], INTO_UP, 1, full);
		for (let h = 0; h < SEEN; h++) line3(ctx, ln, HEAD_UP[h], HOLE_TOP[h], 1, full);
		ctx.restore();
	};

	/** the winter's frost: pale grains on the lawn, coming as the season turns cold */
	const frost = (ctx: CanvasRenderingContext2D, t: number) => {
		const cold = clamp(-season(t));
		if (cold <= 0.01) return;
		ctx.save();
		ctx.fillStyle = 'rgb(246,249,251)';
		const c = cold * cold;
		for (let band = 1; band <= 4; band++) {
			ctx.globalAlpha = c * band * 0.15;
			for (let i = 0; i < frostShown; i++) {
				if (Math.ceil(fa[i] * 4) !== band) continue;
				const r = frr[i];
				ctx.fillRect(frx[i] - r / 2, fry[i] - r / 2, r, r);
			}
		}
		ctx.restore();
	};

	const draw = (t: number) => {
		front.save();
		front.setTransform(1, 0, 0, 1, 0, 0);
		front.clearRect(0, 0, front.canvas.width, front.canvas.height);
		front.restore();
		if (!view || !lens || view.W < 2 || view.H < 2) return;
		groundAt(t, F);
		const s = season(t);
		frost(front, t);
		grains(front, lens, t);
		heat(front);
		tubes(front, lens, s);
		headers(front, lens, s);
		// where the box cuts the ground off below or at the sides, what is drawn fades out before its edge
		if (rim) {
			front.save();
			front.globalCompositeOperation = 'destination-out';
			front.fillStyle = rim;
			front.fillRect(0, view.H - RIM * view.H, view.W, RIM * view.H + 1);
			const sw = Math.max(8, SIDE * view.W);
			if (rimL && rimR) {
				front.fillStyle = rimL;
				front.fillRect(0, 0, sw, view.H);
				front.fillStyle = rimR;
				front.fillRect(view.W - sw, 0, sw, view.H);
			}
			front.restore();
		}
	};

	return {
		resize(v) {
			view = v;
			lens = lensOf(CAM, CROP, v);
			// the season goes on where it was: a new box does not start the year again
			layout(v, lens);
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			draw(clock);
		},
		still() {
			// the season held at its height (summer or winter, whichever it is now), the year going on where it was:
			// a still never stops on the turn between them, and the pipes' colour has reached the ground
			const k = Math.floor(clock / PERIOD);
			draw(k * PERIOD + (season(clock) >= 0 ? STILL - 2 * PERIOD : STILL - 2 * PERIOD + PERIOD / 2));
		}
	};
};
