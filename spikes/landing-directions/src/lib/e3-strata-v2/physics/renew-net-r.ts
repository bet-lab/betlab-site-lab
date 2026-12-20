// The landing's ground as a neighbourhood that shares its heat, seen as the scene's neighbours are seen
// (`?geo=r`, scenes.ts `trialPhoto`): five pale buildings round a broad lawn, from a neighbouring roof on an
// overcast day. The buildings are joined by one low-temperature heat network, as fifth-generation district
// heating and cooling has it: each has its own heat pump and takes heat from the network or puts heat into
// it, and the ground under the lawn is the network's seasonal store.
//
// The photograph was made from a grey render of the scene's blocks, taken by this camera, and keeps their
// edges (static/…/e3-strata-v2/MEDIA.md); so everything drawn here lies on the photograph's own ground (and
// up its buildings' faces), recedes with it and passes behind its buildings (each grain is tested against the blocks it might lie
// behind). Nothing floats in the air. The drawing is kept quiet, in two colours only: a blue-grey ink for the
// network and the cold, and one muted warm for heat. What is drawn:
//
// - the network, as a pair of fine lanes on the paving round the lawn and along a short branch from each
//   building, which comes out of it down a short riser on its face, the way a heat network has a warm pipe and
//   a cool one beside it: the cool lane always there, in ink, so the ring reads whole;
// - heat moving through it, along the warm lane, as dashes of grains that brighten toward their heads, so the
//   way the heat goes reads in a still: out of the office and the studio, which cool all year, round the ring
//   and into the housing blocks, which need heat; out of the two housing blocks with solar thermal collectors
//   while their summer sun is more than they need, and into them again in winter. The cool lane's grains go
//   back the other way, fainter. Each part shows as strongly as its flow now;
// - the store, as warm dashes crossing a few metres from the ring into the lawn, on short spokes evenly round
//   it, while it fills over the summer,
//   and back out of it as the winter draws it down, later than the season. The grass itself is left as it is.
//
// The scene's blocks, the network's ways and the year's tables are shared with the versions that draw the same
// network more strongly (renew-net-glow.ts, `?geo=x` and `?geo=y`).
//
// All of it follows one year of CYCLE seconds; the store and the grains' drift are integrated over the year
// once, so a moment of the year is the same whenever it is drawn, and a grain never jumps when its flow turns.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { clamp, lensOf, type Cam3, type Crop, type Lens } from './depth-cam.js';

export const CAM: Cam3 = { pos: [82, 54, 100], target: [-8, 17, -16], fov: 43.6 };
export const CROP: Record<FrameId, Crop> = { L: [0, 0.125, 1, 0.875], V: [0.1, 0, 0.9, 1] };

/** a block of the scene, m: its footprint and height (y up, x east, z south) */
export type Block = { x0: number; x1: number; z0: number; z1: number; h: number };
const blk = (x0: number, x1: number, z0: number, z1: number, h: number): Block => ({ x0, x1, z0, z1, h });
/** the scene's buildings, as the render had them (the photograph's buildings stand on these footprints) */
export const BUILDINGS: readonly Block[] = [
	// 0 the office (solar panels), 1 the studio block (a plant room on its roof)
	blk(-40, -12, -46, -24, 22),
	blk(-4, 24, -48, -26, 14),
	// 2 housing on the left (solar thermal collectors), 3 on the right (solar panels), 4 low at the front left (collectors)
	blk(-50, -30, -16, 20, 17.5),
	blk(27, 44, -22, 10, 17.5),
	blk(-42, -18, 30, 46, 11)
];
export const N = BUILDINGS.length;
const OFFICE = 0;
const STUDIO = 1;
/** the lawn over the store */
const LAWN = { x0: -20, x1: 18, z0: -17, z1: 15 };
/** the paving ring round the lawn, where the network runs: its middle line, 2 m out from the lawn */
export const RING = { x0: LAWN.x0 - 2, x1: LAWN.x1 + 2, z0: LAWN.z0 - 2, z1: LAWN.z1 + 2 };
/**
 * each building's branch of the network, from the foot of a face the camera sees to the ring: [x, z] at the
 * face, then at the ring (the right block's and the low block's from the sides turned to the camera, since the
 * paving behind the right block is out of sight). Each comes out of its building up a short riser on that face,
 * where the pipes go in to the plant room
 */
const BRANCH: readonly (readonly [number, number, number, number])[] = [
	[-16, -24, -16, RING.z0],
	[2, -26, 2, RING.z0],
	[-30, 0, RING.x0, 0],
	[29, 10, RING.x1, RING.z1],
	[-18, 36, -16, RING.z1]
];
/** the way out of each building's face that its branch leaves from: [x, z] */
const FACE: readonly (readonly [number, number])[] = [
	[0, 1],
	[0, 1],
	[1, 0],
	[0, 1],
	[1, 0]
];
/** the riser up each building's face, m, and how far out from the face it stands */
export const RISE = 3.2;
const OUT = 0.4;
/** each branch's way along the ground, from the riser's foot to the ring: its start, way, and length */
export const GROUND = BRANCH.map(([ax, az, bx, bz], b) => {
	const x0 = ax + FACE[b][0] * OUT;
	const z0 = az + FACE[b][1] * OUT;
	const len = Math.hypot(bx - x0, bz - z0);
	const ex = (bx - x0) / len;
	const ez = (bz - z0) / len;
	// across the riser: along the face, turned to the same side as across the ground way
	let tx = -FACE[b][1];
	let tz = FACE[b][0];
	if (tx * -ez + tz * ex < 0) {
		tx = -tx;
		tz = -tz;
	}
	return { x0, z0, ex, ez, len, tx, tz };
});
/** a branch's whole length, riser and ground */
export const PATH_LEN = GROUND.map((g) => RISE + g.len);
/** over how much of the ground way the lanes turn from across the riser to across the way, m */
export const TURN = 1.5;
export const RING_LEN = 2 * (RING.x1 - RING.x0 + RING.z1 - RING.z0);
/** where a point of the ring lies along it, m from its back left corner, going east along the back first */
const ringAt = (x: number, z: number) => {
	const wx = RING.x1 - RING.x0;
	const wz = RING.z1 - RING.z0;
	if (z <= RING.z0 + 0.01) return x - RING.x0;
	if (x >= RING.x1 - 0.01) return wx + (z - RING.z0);
	if (z >= RING.z1 - 0.01) return wx + wz + (RING.x1 - x);
	return 2 * wx + wz + (RING.z1 - z);
};
/** the buildings in the order their branches join the ring, and the ring's sections between those joins */
const JOIN_ORDER = BRANCH.map(([, , bx, bz], b) => [ringAt(bx, bz), b] as const).sort((a, c) => a[0] - c[0]);
export const SECTIONS = JOIN_ORDER.map(([from], k) => {
	const to = k + 1 < JOIN_ORDER.length ? JOIN_ORDER[k + 1][0] : JOIN_ORDER[0][0] + RING_LEN;
	return { from, len: to - from };
});
export const NSEC = SECTIONS.length;
/** how far into the lawn the store's grains go from its edge, m */
export const REACH = 5;

/** a year, s, and its season: +1 summer, −1 winter, each held a while */
export const CYCLE = 24;
const season = (t: number) => Math.tanh(2.2 * Math.sin((2 * Math.PI * t) / CYCLE)) / Math.tanh(2.2);
const sunOf = (t: number) => 0.55 + 0.45 * Math.sin((2 * Math.PI * t) / CYCLE);
/** the drift's pace, m/s, at a flow's height */
const PACE = 2.6;

// ---- the year, integrated once ---------------------------------------------------------------------------
const NT = 480;
const DT = CYCLE / NT;
/** each building's flow through its branch at each moment of the year: + out to the network, − in; and the lawn's (+ in) */
export const FLOW: Float32Array[] = Array.from({ length: N + 1 }, () => new Float32Array(NT));
/** how far the grains of each branch (and of the lawn's edge) have drifted since the year began, m; and in a whole year */
const DRIFT: Float32Array[] = Array.from({ length: N + 1 }, () => new Float32Array(NT));
const YEAR = new Float32Array(N + 1);
/** the heat carried along each section of the ring (+ the way the ring is measured), its drift, and a whole year's drift */
export const SEC_FLOW: Float32Array[] = Array.from({ length: NSEC }, () => new Float32Array(NT));
export const SEC_DRIFT: Float32Array[] = Array.from({ length: NSEC }, () => new Float32Array(NT));
export const SEC_YEAR = new Float32Array(NSEC);
export const LAWN_I = N;
/** the year is worked out the first time this version is drawn, not when the landing loads */
let worked = false;
export const workOut = () => {
	if (worked) return;
	worked = true;
	const fill = (q: number) => q / (q + 0.12);
	let q = 0.5;
	const SUB = 8;
	const h = DT / SUB;
	for (let pass = 0; pass < 5; pass++)
		for (let n = 0; n < NT; n++) {
			const t = n * DT;
			const s = season(t);
			const cool = 0.3 + 0.7 * Math.max(0, s);
			const heat = 0.12 + 0.88 * Math.max(0, -s);
			const reuse = Math.min(cool, heat);
			const solar = sunOf(t) * Math.max(0, s) ** 0.7 * 0.9;
			const draw = (heat - reuse) * fill(q);
			// a full store takes no more: the surplus and the collectors' heat go to the lawn only while there is room
			const room = clamp((1 - q) / 0.12);
			const toStore = (cool - reuse) * room;
			const toSolar = solar * room;
			if (pass === 4) {
				// what the buildings exchange with the network: what the store cannot take is let go at the
				// buildings themselves, and the heat it cannot give is made at the homes, so what goes in and out
				// of the network is always the store's own
				const coolOut = reuse + toStore;
				const heatIn = reuse + draw;
				FLOW[OFFICE][n] = 0.62 * coolOut;
				FLOW[STUDIO][n] = 0.38 * coolOut;
				// each home takes its third of the heat; the two with collectors give their sun back while it is more
				FLOW[2][n] = toSolar * 0.5 - heatIn / 3;
				FLOW[3][n] = -heatIn / 3;
				FLOW[4][n] = toSolar * 0.5 - heatIn / 3;
				FLOW[LAWN_I][n] = toStore + toSolar - draw;
			}
			for (let k = 0; k < SUB; k++) q = clamp(q + h * (0.055 * (toStore + toSolar) - 0.12 * draw - 0.004 * q));
		}
	// the ring: what each building puts in at its join, less what the lawn takes all along its inner edge, carried
	// round; with no flow round the whole ring (the least circulation), what each section carries is fixed
	for (let n = 0; n < NT; n++) {
		const sink = FLOW[LAWN_I][n] / RING_LEN;
		let acc = 0;
		let mean = 0;
		const mid = new Float32Array(NSEC);
		for (let k = 0; k < NSEC; k++) {
			acc += FLOW[JOIN_ORDER[k][1]][n];
			const sec = SECTIONS[k];
			mid[k] = acc - sink * (sec.from + sec.len / 2);
			mean += (mid[k] * sec.len) / RING_LEN;
		}
		for (let k = 0; k < NSEC; k++) SEC_FLOW[k][n] = mid[k] - mean;
	}
	// the drift: a pace that follows the flow's way and eases to rest as the flow does
	const integrate = (F: Float32Array, D: Float32Array) => {
		let x = 0;
		for (let n = 0; n < NT; n++) {
			D[n] = x;
			x += PACE * Math.tanh(F[n] / 0.1) * DT;
		}
		return x;
	};
	for (let b = 0; b <= N; b++) YEAR[b] = integrate(FLOW[b], DRIFT[b]);
	for (let k = 0; k < NSEC; k++) SEC_YEAR[k] = integrate(SEC_FLOW[k], SEC_DRIFT[k]);
};
/** a table's value at a moment of the year, between its samples */
export const at = (F: Float32Array, t: number) => {
	const x = (((t / DT) % NT) + NT) % NT;
	const i = x | 0;
	const k = x - i;
	return F[i] + (F[(i + 1) % NT] - F[i]) * k;
};
/** how far a branch's grains have drifted by a moment, m: whole years and the part of this one */
export const driftOf = (F: Float32Array, year: number, t: number) => {
	const y = Math.floor(t / CYCLE);
	const x = (t - y * CYCLE) / DT;
	const i = x | 0;
	const k = x - i;
	const next = i + 1 < NT ? F[i + 1] : year;
	return y * year + F[i] + (next - F[i]) * k;
};
export const driftAt = (b: number, t: number) => driftOf(DRIFT[b], YEAR[b], t);

/** the moment the still shows: autumn turning to winter, the store still full and giving, the office's heat going to the homes */
export const STILL_T = 13.2;


/** the lanes' grains on each metre: the warm lane's, the cool lane's (ring and branches alike) */
const WARM_PER_M = 6;
const COOL_PER_M = 3.4;
/** the lanes' middles, m across the way (+ toward the lawn, or to a branch's left), and their spread */
const WARM_OFF = 0.5;
const COOL_OFF = -0.5;
const SPREAD = 0.14;
/** a dash's length, m: its grains brighten toward its head, the way it goes */
const DASH = 3.2;
/** the store's ways in from the ring, evenly round it */
const SPOKES = 14;

/** heat: one muted warm, never a saturated orange */
const WARM = 'rgb(178,140,124)';
/** the network and the cold: a blue-grey ink */
const INK = 'rgb(92,114,140)';

/** the soft layer's scale: it is drawn at a quarter of the box and laid under the fine grains smoothed */
const SOFT = 4;

/** the year's clock, kept when the stage makes this version anew (the phone turned, the language changed) */
let kept = STILL_T;

/** a lane of grains along one path: each grain's place along it (0–1) and across it, m */
type Lane = { s: Float32Array; off: Float32Array };

export const makeRenewNetR: MakePainter = ({ front }) => {
	workOut();
	let view: View | undefined;
	let soft: CanvasRenderingContext2D | null = null;
	/** the soft grains' half size (soft px) and strength, from the photograph's scale in this box */
	let sr = 0.9;
	let sa = 1;
	/** where the buildings are small (the phone), the drawing is a little stronger, so it still reads */
	let boost = 1;
	/** the smallest grain, px: a little larger where the buildings are small */
	let lo = 1;
	let lens: Lens | undefined;
	let clock = kept;
	const q = [0, 0, 0];
	const P = [0, 0, 0];
	/** each block's box on the screen, for the cheap first test of what may hide a point */
	const bx0 = new Float32Array(N);
	const bx1 = new Float32Array(N);
	const by0 = new Float32Array(N);
	const by1 = new Float32Array(N);

	const ringLen = RING_LEN;
	/** each side's way toward the lawn: back, right, front, left */
	const NX = [0, -1, 0, 1];
	const NZ = [1, 0, -1, 0];
	// the grains' fixed draws, made once
	let r = 2031;
	const rnd = () => ((r = (r * 16807) % 2147483647), r / 2147483647);
	const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
	const lane = (len: number, perM: number, mid: number): Lane => {
		const n = Math.max(1, Math.round(len * perM));
		const s = new Float32Array(n);
		const off = new Float32Array(n);
		for (let i = 0; i < n; i++) {
			// evenly along, a little shaken, so the lane is a line and not a scatter
			s[i] = (i + 0.5 + (rnd() - 0.5) * 0.8) / n;
			off[i] = mid + clamp(gauss(), -1, 1) * SPREAD;
		}
		return { s, off };
	};
	const secWarm = SECTIONS.map((sec) => lane(sec.len, WARM_PER_M, WARM_OFF));
	const secCool = SECTIONS.map((sec) => lane(sec.len, COOL_PER_M, COOL_OFF));
	const brWarm = PATH_LEN.map((len) => lane(len, WARM_PER_M, WARM_OFF * 0.7));
	const brCool = PATH_LEN.map((len) => lane(len, COOL_PER_M, COOL_OFF * 0.7));
	/** the dashes on each path: a whole number of them, about DASH long */
	const secDash = SECTIONS.map((sec) => Math.max(1, Math.round(sec.len / DASH)));
	const brDash = PATH_LEN.map((len) => Math.max(1, Math.round(len / DASH)));
	// the store's spokes: one warm lane each, in from the ring's inner edge
	const spokes = Array.from({ length: SPOKES }, () => lane(REACH, WARM_PER_M, 0));
	const spokeDash = Math.max(1, Math.round(REACH / (DASH * 0.6)));

	/** whether a scene point is hidden from the camera by one of the buildings */
	const hidden = (x: number, y: number, z: number, sx: number, sy: number) => {
		const ox = CAM.pos[0];
		const oy = CAM.pos[1];
		const oz = CAM.pos[2];
		const dx = x - ox;
		const dy = y - oy;
		const dz = z - oz;
		for (let b = 0; b < N; b++) {
			if (sx < bx0[b] || sx > bx1[b] || sy < by0[b] || sy > by1[b]) continue;
			const B = BUILDINGS[b];
			// the segment camera → point against the block (slabs), stopping just short of the point
			let t0 = 0;
			let t1 = 0.999;
			let a = (B.x0 - ox) / dx;
			let c = (B.x1 - ox) / dx;
			if (a > c) {
				const w = a;
				a = c;
				c = w;
			}
			t0 = Math.max(t0, a);
			t1 = Math.min(t1, c);
			if (t0 > t1) continue;
			a = (0 - oy) / dy;
			c = (B.h - oy) / dy;
			if (a > c) {
				const w = a;
				a = c;
				c = w;
			}
			t0 = Math.max(t0, a);
			t1 = Math.min(t1, c);
			if (t0 > t1) continue;
			a = (B.z0 - oz) / dz;
			c = (B.z1 - oz) / dz;
			if (a > c) {
				const w = a;
				a = c;
				c = w;
			}
			t0 = Math.max(t0, a);
			t1 = Math.min(t1, c);
			if (t0 <= t1) return true;
		}
		return false;
	};

	/** grain size in px for a size in metres at a depth, held between lo and hi */
	const sizeAt = (ln: Lens, depth: number, m: number, lo: number, hi: number) => clamp(m * ln.scale(depth), lo, hi);
	const inBox = (v: View, x: number, y: number) => x > -4 && y > -4 && x < v.W + 4 && y < v.H + 4;

	/**
	 * a point of the ring at s (0–1 round it), `off` m across it (+ toward the lawn): out into `out`; returns the
	 * side it is on (0 back, 1 right, 2 front, 3 left), for the way into the lawn
	 */
	const onRing = (s: number, off: number, out: number[]) => {
		const wx = RING.x1 - RING.x0;
		const wz = RING.z1 - RING.z0;
		let d = (((s % 1) + 1) % 1) * ringLen;
		let side = 3;
		let len = wz;
		if (d < wx) {
			side = 0;
			len = wx;
			out[0] = RING.x0 + d;
			out[2] = RING.z0;
		} else if ((d -= wx) < wz) {
			side = 1;
			len = wz;
			out[0] = RING.x1;
			out[2] = RING.z0 + d;
		} else if ((d -= wz) < wx) {
			side = 2;
			len = wx;
			out[0] = RING.x1 - d;
			out[2] = RING.z1;
		} else {
			d -= wx;
			out[0] = RING.x0;
			out[2] = RING.z1 - d;
		}
		out[1] = 0.1;
		// across the ring toward the lawn; turned half way round each corner within a metre of it, so a lane off
		// the middle line goes round the corner without a jump
		let nx = NX[side];
		let nz = NZ[side];
		const near = Math.min(d, len - d);
		if (near < 1) {
			const adj = d < len - d ? (side + 3) % 4 : (side + 1) % 4;
			const w = 0.5 + 0.5 * near;
			nx = nx * w + NX[adj] * (1 - w);
			nz = nz * w + NZ[adj] * (1 - w);
			const k = 1 / Math.hypot(nx, nz);
			nx *= k;
			nz *= k;
		}
		out[0] += nx * off;
		out[2] += nz * off;
		return side;
	};

	const layout = (v: View, ln: Lens) => {
		for (let b = 0; b < N; b++) {
			const B = BUILDINGS[b];
			let x0 = Infinity;
			let x1 = -Infinity;
			let y0 = Infinity;
			let y1 = -Infinity;
			for (let k = 0; k < 8; k++) {
				q[0] = k & 1 ? B.x1 : B.x0;
				q[1] = k & 2 ? B.h : 0;
				q[2] = k & 4 ? B.z1 : B.z0;
				ln.at(q, q);
				x0 = Math.min(x0, q[0]);
				x1 = Math.max(x1, q[0]);
				y0 = Math.min(y0, q[1]);
				y1 = Math.max(y1, q[1]);
			}
			bx0[b] = x0;
			bx1[b] = x1;
			by0[b] = y0;
			by1[b] = y1;
		}
	};

	/** one grain: fine on the box, and a faint soft one under it */
	const dot = (ctx: CanvasRenderingContext2D, g: CanvasRenderingContext2D | null, x: number, y: number, s: number, a: number, soft: number) => {
		if (g && soft > 0) {
			g.globalAlpha = Math.min(1, a * soft * sa);
			g.fillRect(x / SOFT - sr, y / SOFT - sr, sr * 2, sr * 2);
		}
		ctx.globalAlpha = Math.min(1, a * boost);
		ctx.fillRect(x - s / 2, y - s / 2, s, s);
	};

	/**
	 * a grain's brightness in its dash, from its own place in the lane (so the dashes travel with the grains): dim
	 * at the tail, full at the head, the head toward the way it goes
	 */
	const inDash = (u: number, dashes: number, way: number) => {
		const ph = (((u * dashes) % 1) + 1) % 1;
		const h = way >= 0 ? ph : 1 - ph;
		// the warm lane is a faint line throughout; along the last two thirds of each dash it brightens to the head
		const k = (h - 0.34) / 0.66;
		return k <= 0 ? 0 : k * k;
	};

	/** a path's grain at u (0–1 along it), `off` across it: into P */
	type Path = (u: number, off: number) => void;
	const ringPath =
		(k: number): Path =>
		(u, off) => {
			onRing((SECTIONS[k].from + u * SECTIONS[k].len) / ringLen, off, P);
		};
	const branchPath =
		(b: number): Path =>
		(u, off) => {
			const G = GROUND[b];
			// down the riser on the face, then along the ground to the ring; the lanes, side by side along the
			// face on the riser, turn to lie across the way over its first metres, so neither goes into the wall
			const m = u * PATH_LEN[b] - RISE;
			const w = Math.max(0, m);
			const k = clamp(w / TURN);
			let cx = G.tx * (1 - k) - G.ez * k;
			let cz = G.tz * (1 - k) + G.ex * k;
			const n = 1 / Math.hypot(cx, cz);
			cx *= n;
			cz *= n;
			P[0] = G.x0 + G.ex * w + cx * off;
			P[1] = 0.1 + Math.max(0, -m);
			P[2] = G.z0 + G.ez * w + cz * off;
		};

	const ringPaths = SECTIONS.map((_, k) => ringPath(k));
	const branchPaths = BRANCH.map((_, b) => branchPath(b));

	/**
	 * one path's two lanes at a moment: the warm lane's dashes going the way its heat goes (`flow` + along the
	 * path), as strongly as `strength`; the cool lane always faintly there, its grains going back the other way
	 */
	const lanes = (
		ctx: CanvasRenderingContext2D,
		g: CanvasRenderingContext2D | null,
		ln: Lens,
		v: View,
		path: Path,
		warm: Lane,
		cool: Lane,
		dashes: number,
		drift: number,
		flow: number,
		strength: number,
		ends: number
	) => {
		const way = Math.sign(flow);
		ctx.fillStyle = INK;
		if (g) g.fillStyle = INK;
		for (let i = 0; i < cool.s.length; i++) {
			const u = (((cool.s[i] - drift * 0.6) % 1) + 1) % 1;
			path(u, cool.off[i]);
			ln.at(P, q);
			if (!inBox(v, q[0], q[1]) || hidden(P[0], P[1], P[2], q[0], q[1])) continue;
			const a = (0.24 + 0.14 * strength * (0.4 + 0.6 * inDash(cool.s[i], dashes, -way))) * clamp(u / 0.03) * clamp((1 - u) / 0.03);
			dot(ctx, g, q[0], q[1], sizeAt(ln, q[2], 0.14, lo, 2), a, 0);
		}
		if (strength < 0.01) return;
		ctx.fillStyle = WARM;
		if (g) g.fillStyle = WARM;
		for (let i = 0; i < warm.s.length; i++) {
			const u = (((warm.s[i] + drift) % 1) + 1) % 1;
			path(u, warm.off[i]);
			ln.at(P, q);
			if (!inBox(v, q[0], q[1]) || hidden(P[0], P[1], P[2], q[0], q[1])) continue;
			const h = inDash(warm.s[i], dashes, way);
			// faded toward the path's ends, where the grains go on into the next path
			const a = strength * (0.2 + 0.8 * h) * clamp(u / ends) * clamp((1 - u) / ends);
			if (a < 0.015) continue;
			dot(ctx, g, q[0], q[1], sizeAt(ln, q[2], 0.14 + 0.12 * h, lo, 3), a, 0.22);
		}
	};

	/** how strongly a flow shows: nothing below a trickle, then growing with it */
	const shown = (f: number, full: number, floor: number) => (0.5 + 0.45 * clamp(f / full)) * clamp((f - floor) / (floor * 2.5));

	/** the network: the ring's sections between two joins, then each building's branch */
	const network = (ctx: CanvasRenderingContext2D, g: CanvasRenderingContext2D | null, ln: Lens, t: number, v: View) => {
		for (let k = 0; k < NSEC; k++) {
			const F = at(SEC_FLOW[k], t);
			const d = driftOf(SEC_DRIFT[k], SEC_YEAR[k], t) / SECTIONS[k].len;
			lanes(ctx, g, ln, v, ringPaths[k], secWarm[k], secCool[k], secDash[k], d, F, shown(Math.abs(F), 0.5, 0.03), 0.05);
		}
		for (let b = 0; b < N; b++) {
			// a building's flow is + out to the network: along its branch, from its face to the ring
			const F = at(FLOW[b], t);
			const d = driftAt(b, t) / PATH_LEN[b];
			lanes(ctx, g, ln, v, branchPaths[b], brWarm[b], brCool[b], brDash[b], d, F, shown(Math.abs(F), 0.35, 0.02), 0.1);
		}
	};

	/** the store: warm dashes crossing from the ring into the lawn as it fills, and back out as it is drawn down */
	const store = (ctx: CanvasRenderingContext2D, g: CanvasRenderingContext2D | null, ln: Lens, t: number, v: View) => {
		const F = at(FLOW[LAWN_I], t);
		const f = Math.abs(F);
		if (f <= 0.02) return;
		ctx.fillStyle = WARM;
		if (g) g.fillStyle = WARM;
		const strength = shown(f, 0.4, 0.02) * 0.85;
		const d = driftAt(LAWN_I, t) / REACH;
		const way = Math.sign(F);
		for (let k = 0; k < SPOKES; k++) {
			const sp = spokes[k];
			for (let i = 0; i < sp.s.length; i++) {
				// in from the ring's inner edge, REACH metres across the lawn
				const u = (((sp.s[i] + d) % 1) + 1) % 1;
				const side = onRing((k + 0.5) / SPOKES, 1 + u * REACH, P);
				if (side === 0 || side === 2) P[0] += sp.off[i];
				else P[2] += sp.off[i];
				ln.at(P, q);
				if (!inBox(v, q[0], q[1]) || hidden(P[0], P[1], P[2], q[0], q[1])) continue;
				const h = inDash(sp.s[i], spokeDash, way);
				const a = strength * (0.2 + 0.8 * h) * clamp(u / 0.1) * clamp((1 - u) / 0.3);
				if (a < 0.015) continue;
				dot(ctx, g, q[0], q[1], sizeAt(ln, q[2], 0.13 + 0.1 * h, lo, 2.6), a, 0.2);
			}
		}
	};

	const draw = (t: number) => {
		front.save();
		front.setTransform(1, 0, 0, 1, 0, 0);
		front.clearRect(0, 0, front.canvas.width, front.canvas.height);
		front.restore();
		if (!view || !lens || view.W < 2 || view.H < 2) return;
		const g = soft;
		if (g) {
			g.save();
			g.setTransform(1, 0, 0, 1, 0, 0);
			g.globalAlpha = 1;
			g.clearRect(0, 0, g.canvas.width, g.canvas.height);
			g.restore();
		}
		front.save();
		store(front, g, lens, t, view);
		network(front, g, lens, t, view);
		// the soft layer under the fine grains: drawn into, then laid under them smoothed
		if (g) {
			front.globalCompositeOperation = 'destination-over';
			front.globalAlpha = 1;
			front.imageSmoothingEnabled = true;
			front.imageSmoothingQuality = 'high';
			front.drawImage(g.canvas, 0, 0, g.canvas.width * SOFT, g.canvas.height * SOFT);
			front.globalCompositeOperation = 'source-over';
		}
		front.restore();
	};

	return {
		resize(v) {
			view = v;
			lens = lensOf(CAM, CROP, v);
			if (!soft && typeof document !== 'undefined') soft = document.createElement('canvas').getContext('2d');
			if (soft) {
				soft.canvas.width = Math.max(1, Math.ceil(v.W / SOFT));
				soft.canvas.height = Math.max(1, Math.ceil(v.H / SOFT));
			}
			// the soft warmth is a couple of metres wide whatever the box: thinner where the buildings are small,
			// where the fine grains are made a little stronger instead
			const k = lens.scale(140);
			sr = clamp(0.5 * k, 3, 7) / SOFT / 2;
			sa = clamp(k / 12, 0.65, 1);
			boost = 1 + 1.2 * clamp((1 - sa) / 0.35);
			lo = 1 + 0.5 * clamp((1 - sa) / 0.35);
			// the year goes on where it was: a new box does not start it again
			layout(v, lens);
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			kept = clock;
			draw(clock);
		},
		still() {
			// autumn turning to winter: the store still full and giving, the office's heat reused. The next such
			// moment, never an earlier one, and the year goes on from it when the motion comes back
			const k = Math.floor(clock / CYCLE);
			const mark = k * CYCLE + STILL_T;
			clock = clock <= mark ? mark : mark + CYCLE;
			kept = clock;
			draw(clock);
		}
	};
};
