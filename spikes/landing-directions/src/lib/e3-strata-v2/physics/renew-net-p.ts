// The landing's ground as a neighbourhood that shares its heat (`?geo=p`, scenes.ts `trialPhoto`): a
// Korean town seen whole from high above, its buildings joined under the streets by one low-temperature
// heat network, as fifth-generation district heating and cooling has it. Every building has its own heat
// pump in its plant room and takes heat from the network or puts heat into it; the network itself runs
// at about ground temperature, so heat moves both ways along it.
//
// The photograph was made from a grey render of the scene's blocks, taken by this camera, and keeps their
// edges (static/…/e3-strata-v2/MEDIA.md); so everything drawn here stands in the photograph's own space,
// recedes with it and passes behind its buildings (each grain is tested against the blocks it might lie
// behind). What is drawn:
//
// - heat moving between buildings, as grains that leave one building, spread out in the air and gather on
//   another: the office and the shops, which cool all year, give their heat to the homes that need it at
//   the same time (hot water in summer, heating in winter); what is left over goes into the ground under
//   the school's playing field, a borehole field that stores it from summer to winter; the solar thermal
//   collectors on the villas' roofs send their summer heat there too; and in winter the stored heat comes
//   back out of the field to the homes and the school;
// - the network under the streets, as a broad, faint warmth or coolness in the road's surface where the
//   water under it runs warmer or cooler than the ground: warm by the buildings that put heat in, cool by
//   those that take it out, warmer overall in summer than in winter;
// - the storage, as the field warming from its middle as it fills over the summer and cooling as the winter
//   draws it down, later than the season;
// - the sun on the roofs: the solar thermal collectors warming, and the photovoltaic roofs giving off small,
//   sharp white glints, the electricity their heat pumps run on, more in summer than in winter.
//
// All of it follows one year of CYCLE seconds; the store and the network are integrated over the year once,
// as the periodic answer of their equations, so a moment of the year is the same whenever it is drawn.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { clamp, lensOf, type Cam3, type Crop, type Lens } from './depth-cam.js';

const CAM: Cam3 = { pos: [165, 245, 228], target: [4, 0, -2], fov: 36 };
const CROP: Record<FrameId, Crop> = { L: [0, 0.125, 1, 0.875], V: [0.1, 0, 0.9, 1] };

/** a block of the scene, m: its footprint and height (y up, x east, z south) */
type Block = { x0: number; x1: number; z0: number; z1: number; h: number };
const blk = (x0: number, x1: number, z0: number, z1: number, h: number): Block => ({ x0, x1, z0, z1, h });
/** the scene's buildings, as the render had them (the photograph's buildings stand on these footprints) */
const BUILDINGS: readonly Block[] = [
	// 0–2 apartments, solar panels on their roofs
	blk(-78, -26, -32, -20, 15.5),
	blk(-78, -26, -60, -48, 15.5),
	blk(-78, -26, -88, -76, 15.5),
	// 3–4 the school, solar panels; 5 the small building by the field
	blk(18, 92, -100, -86, 16),
	blk(86, 100, -86, -40, 12),
	blk(84, 100, -34, -20, 7),
	// 6–13 villas, solar thermal collectors on their roofs
	blk(-80, -62, 18, 33, 12),
	blk(-56, -38, 18, 33, 12),
	blk(-32, -16, 18, 33, 12),
	blk(-80, -62, 42, 57, 12),
	blk(-56, -38, 42, 57, 12),
	blk(-32, -16, 42, 57, 12),
	blk(-80, -62, 66, 80, 12),
	blk(-56, -38, 66, 80, 12),
	// 14 the office (solar panels), 15 the shops
	blk(20, 58, 20, 48, 30),
	blk(66, 96, 20, 42, 11)
];
/** the rest of the town round the scene, as the render placed it (only for what it hides) */
const FILLER: Block[] = (() => {
	const out: Block[] = [];
	let r = 11;
	const rnd = () => ((r = (r * 16807) % 2147483647), r / 2147483647);
	for (let gx = -6; gx <= 6; gx++)
		for (let gz = -6; gz <= 6; gz++) {
			const x = gx * 38;
			const z = gz * 38;
			if (Math.abs(x) < 106 && Math.abs(z) < 106) continue;
			if (Math.abs(z) < 12 || Math.abs(x) < 12) continue;
			const w = 16 + rnd() * 14;
			const d = 12 + rnd() * 12;
			const h = rnd() < 0.25 && x + z < 0 ? 30 + rnd() * 25 : 9 + rnd() * 8;
			out.push(blk(x - w / 2, x + w / 2, z - d / 2, z + d / 2, h));
		}
	return out;
})();
const BLOCKS: readonly Block[] = [...BUILDINGS, ...FILLER];
const PV = [0, 1, 2, 3, 4, 14];
const VILLAS = [6, 7, 8, 9, 10, 11, 12, 13];
const HOMES = [0, 1, 2, ...VILLAS];
const OFFICE = 14;
const SHOPS = 15;
/** the playing field over the borehole field */
const FIELD = { x0: 20, x1: 80, z0: -74, z1: -22 };
/** the streets: the main one along x (z −7…7), the cross one along z (x −6…6); their pipes lie under them */
const ROAD = { half: 6.5, from: -132, to: 132 };

/** a year, s, and its season: +1 summer, −1 winter, each held a while */
const CYCLE = 24;
const season = (t: number) => Math.tanh(2.2 * Math.sin((2 * Math.PI * t) / CYCLE)) / Math.tanh(2.2);
const sunOf = (t: number) => 0.55 + 0.45 * Math.sin((2 * Math.PI * t) / CYCLE);

// ---- the year, integrated once: the loads, the store, the network -------------------------------------
const NT = 480;
const DT = CYCLE / NT;
/** the share of each flow's grains under way at each moment of the year */
const W_REUSE = new Float32Array(NT); // coolers → homes: heat used at once
const W_STORE = new Float32Array(NT); // coolers → field: the surplus, stored
const W_SOLAR = new Float32Array(NT); // collectors → field
const W_DRAW = new Float32Array(NT); // field → homes and school
const CHARGE = new Float32Array(NT); // how full the store is, 0–1
/** the network's temperature along the two streets (above or below the ground's), per moment */
const NX = 67;
let NET = new Float32Array(0);
const cellOf = (s: number) => clamp((s - ROAD.from) / (ROAD.to - ROAD.from)) * (NX - 1);
/** the year is worked out the first time this version is drawn, not when the landing loads */
let worked = false;
const workOut = () => {
	if (worked) return;
	worked = true;
	NET = new Float32Array(NT * 2 * NX);
	const coolLoad = (t: number) => 0.3 + 0.7 * Math.max(0, season(t));
	const heatLoad = (t: number) => 0.12 + 0.88 * Math.max(0, -season(t));
	const fill = (q: number) => q / (q + 0.12);
	// the store: filled by the surplus and the collectors, drawn down by the heating it is left with
	let q = 0.5;
	const SUB = 8;
	const h = DT / SUB;
	// where each building joins the network: [street (0 main, 1 cross), position along it]
	const JOIN: readonly (readonly [number, number])[] = [
		[0, -52],
		[1, -54],
		[1, -82],
		[1, -93],
		[0, 93],
		[0, 92],
		[0, -71],
		[0, -47],
		[0, -24],
		[1, 50],
		[1, 50],
		[1, 50],
		[1, 73],
		[1, 73],
		[0, 39],
		[0, 81]
	];
	const FIELD_JOIN: readonly (readonly [number, number])[] = [
		[0, 50],
		[1, -48]
	];
	const T = new Float32Array(2 * NX);
	const S = new Float32Array(2 * NX);
	const put = (road: number, at: number, v: number) => {
		const c = cellOf(at);
		for (let k = -2; k <= 2; k++) {
			const i = Math.round(c) + k;
			if (i < 0 || i >= NX) continue;
			S[road * NX + i] += v * Math.exp(-(k * k) / 2) * 0.4;
		}
	};
	const MID = Math.round(cellOf(0));
	for (let pass = 0; pass < 5; pass++)
		for (let n = 0; n < NT; n++) {
			const t = n * DT;
			const s = season(t);
			const cool = coolLoad(t);
			const heat = heatLoad(t);
			const reuse = Math.min(cool, heat);
			const surplus = cool - reuse;
			const solar = sunOf(t) * Math.max(0, s) ** 0.7 * 0.9;
			const left = heat - reuse;
			const draw = left * fill(q);
			// a full store takes no more: the surplus and the collectors' heat go to the field only while there is room
			const room = clamp((1 - q) / 0.12);
			const toStore = surplus * room;
			const toSolar = solar * room;
			if (pass === 4) {
				W_REUSE[n] = reuse;
				W_STORE[n] = toStore;
				W_SOLAR[n] = toSolar;
				W_DRAW[n] = clamp(draw);
				CHARGE[n] = q;
			}
			// the network's sources: + heat in, − heat out
			S.fill(0);
			put(0, 39, 0.75 * cool);
			put(0, 81, 0.25 * cool);
			for (const b of HOMES) put(JOIN[b][0], JOIN[b][1], -heat / HOMES.length * 1.6);
			put(JOIN[3][0], JOIN[3][1], -0.4 * Math.max(0, -s));
			put(JOIN[4][0], JOIN[4][1], -0.3 * Math.max(0, -s));
			for (const b of VILLAS) put(JOIN[b][0], JOIN[b][1], (solar / VILLAS.length) * 1.4);
			for (const [r, a] of FIELD_JOIN) put(r, a, 0.5 * (draw - toStore - toSolar));
			for (let k = 0; k < SUB; k++) {
				q = clamp(q + h * (0.055 * (toStore + toSolar) - 0.12 * draw - 0.004 * q));
				// diffusion and mixing along each street, the two joined where they cross; the ground holds
				// the water near its own temperature, which follows the season late
				const base = 0.35 * Math.sin((2 * Math.PI * (t + k * h)) / CYCLE - 0.9);
				for (let road = 0; road < 2; road++)
					for (let i = 0; i < NX; i++) {
						const j = road * NX + i;
						const l = i > 0 ? T[j - 1] : T[j];
						const r = i < NX - 1 ? T[j + 1] : T[j];
						T[j] += h * (8 * (l + r - 2 * T[j]) + S[j] - 0.55 * (T[j] - base));
					}
				const m = (T[MID] + T[NX + MID]) / 2;
				T[MID] = m;
				T[NX + MID] = m;
			}
			if (pass === 4) NET.set(T, n * 2 * NX);
		}
	// each flow's share at its height is all of its grains
	for (const F of [W_REUSE, W_STORE, W_SOLAR, W_DRAW]) {
		let most = 0;
		for (let i = 0; i < NT; i++) most = Math.max(most, F[i]);
		if (most > 0) for (let i = 0; i < NT; i++) F[i] /= most;
	}
};
/** a table's value at a moment of the year, between its samples */
const at = (F: Float32Array, t: number) => {
	const x = (((t / DT) % NT) + NT) % NT;
	const i = x | 0;
	const k = x - i;
	return F[i] + (F[(i + 1) % NT] - F[i]) * k;
};

/** a repeatable number in [0, 1) for a slot and a turn */
const hash = (i: number, c: number) => {
	let x = Math.imul(i, 374761393) ^ Math.imul(c, 668265263);
	x = Math.imul(x ^ (x >>> 13), 1274126177);
	return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};

// ---- what flies: heat leaving one place and gathering on another --------------------------------------
const FLOW = { REUSE: 0, STORE: 1, SOLAR: 2, DRAW: 3 } as const;
const SLOTS: readonly [number, number][] = [
	[FLOW.REUSE, 460],
	[FLOW.STORE, 420],
	[FLOW.SOLAR, 360],
	[FLOW.DRAW, 600]
];
const NFLY = SLOTS.reduce((a, [, n]) => a + n, 0);
const FLOW_W = [W_REUSE, W_STORE, W_SOLAR, W_DRAW];
/** the waves of each flow under way at once */
const WAVES = 4;

/** the moment the still shows: autumn turning to winter, the store still full, the office's heat going to the homes */
const STILL_T = 13.2;

const NROAD = 2000;
const NFIELD = 800;
const NSUN = 900;
const NCOLL = 900;
/** the buildings whose roofs show heat arriving or leaving (and the villas' collectors warming) */
const ROOFED = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

const WARM = 'rgb(218,146,104)';
const COOL = 'rgb(104,150,200)';
const SPARK = 'rgb(255,255,252)';

/** the soft layer's scale: it is drawn at a quarter of the box and laid over it smoothed, so its grains become a broad, soft warmth */
const SOFT = 4;

/** the year's clock, kept when the stage makes this version anew (the phone turned, the language changed) */
let kept = STILL_T;

export const makeRenewNetP: MakePainter = ({ front }) => {
	workOut();
	let view: View | undefined;
	let soft: CanvasRenderingContext2D | null = null;
	/** the soft grains' half size (soft px) and strength, from the photograph's scale in this box */
	let sr = 0.9;
	let sa = 1;
	/** the glints' size and number: smaller and fewer where the town is small, so they stay glints, not marks */
	let gs = 1;
	let lens: Lens | undefined;
	let clock = kept;
	const q = [0, 0, 0];
	/** each block's box on the screen, for the cheap first test of what may hide a point */
	const bx0 = new Float32Array(BLOCKS.length);
	const bx1 = new Float32Array(BLOCKS.length);
	const by0 = new Float32Array(BLOCKS.length);
	const by1 = new Float32Array(BLOCKS.length);

	// the still grains on the ground and the roofs: their place in the scene (made once), on the screen (per box)
	const roadW = new Float32Array(NROAD * 3);
	const roadCell = new Float32Array(NROAD);
	const roadOf = new Uint8Array(NROAD);
	const roadPh = new Float32Array(NROAD);
	const fieldW = new Float32Array(NFIELD * 3);
	const fieldR = new Float32Array(NFIELD);
	const sunW = new Float32Array(NSUN * 3);
	const collW = new Float32Array(NCOLL * 3);
	const collPh = new Float32Array(NCOLL);
	const collOf = new Uint8Array(NCOLL);
	/** how much heat is arriving at or leaving each building now, 0–1 */
	const level = new Float32Array(BUILDINGS.length);
	{
		let r = 2024;
		const rnd = () => ((r = (r * 16807) % 2147483647), r / 2147483647);
		const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
		for (let i = 0; i < NROAD; i++) {
			const road = i % 2;
			const s = ROAD.from + rnd() * (ROAD.to - ROAD.from);
			// the two pipes under the road's middle: the grains lie over them, thinning to the kerbs
			const off = clamp(gauss() * 0.85, -1, 1) * ROAD.half;
			roadW[i * 3] = road === 0 ? s : off;
			roadW[i * 3 + 1] = 0.1;
			roadW[i * 3 + 2] = road === 0 ? off : s;
			roadCell[i] = road * NX + cellOf(s);
			roadOf[i] = road;
			roadPh[i] = rnd() * Math.PI * 2;
		}
		const cx = (FIELD.x0 + FIELD.x1) / 2;
		const cz = (FIELD.z0 + FIELD.z1) / 2;
		const ax = (FIELD.x1 - FIELD.x0) / 2 - 2;
		const az = (FIELD.z1 - FIELD.z0) / 2 - 2;
		for (let i = 0; i < NFIELD; i++) {
			const u = rnd() * 2 - 1;
			const v = rnd() * 2 - 1;
			fieldW[i * 3] = cx + u * ax;
			fieldW[i * 3 + 1] = 0.3;
			fieldW[i * 3 + 2] = cz + v * az;
			// the store fills from its middle: a squared distance, rounded off at the corners
			fieldR[i] = Math.sqrt((u ** 4 + v ** 4) ** 0.5);
		}
		for (let i = 0; i < NSUN; i++) {
			const b = BUILDINGS[PV[i % PV.length]];
			sunW[i * 3] = b.x0 + 2 + rnd() * (b.x1 - b.x0 - 4);
			sunW[i * 3 + 1] = b.h + 0.7;
			sunW[i * 3 + 2] = b.z0 + 2 + rnd() * (b.z1 - b.z0 - 4);
		}
		for (let i = 0; i < NCOLL; i++) {
			const k = ROOFED[i % ROOFED.length];
			const b = BUILDINGS[k];
			collOf[i] = k;
			collW[i * 3] = b.x0 + 2 + rnd() * (b.x1 - b.x0 - 4);
			collW[i * 3 + 1] = b.h + 1;
			collW[i * 3 + 2] = b.z0 + 2 + rnd() * (b.z1 - b.z0 - 4);
			collPh[i] = rnd() * Math.PI * 2;
		}
	}
	const roadX = new Float32Array(NROAD);
	const roadY = new Float32Array(NROAD);
	const roadS = new Float32Array(NROAD);
	const roadSeen = new Uint8Array(NROAD);
	const fieldX = new Float32Array(NFIELD);
	const fieldY = new Float32Array(NFIELD);
	const fieldS = new Float32Array(NFIELD);
	const fieldSeen = new Uint8Array(NFIELD);
	const sunX = new Float32Array(NSUN);
	const sunY = new Float32Array(NSUN);
	const sunSeen = new Uint8Array(NSUN);
	const collX = new Float32Array(NCOLL);
	const collY = new Float32Array(NCOLL);
	const collS = new Float32Array(NCOLL);
	const collSeen = new Uint8Array(NCOLL);

	// the flying grains' fixed draws: their flow, their pace, their offsets in time
	// a flow leaves in waves: the grains of one wave set off together from one building, spread out on the
	// way and gather together on one other; a few waves of each flow are under way at once
	const flyFlow = new Uint8Array(NFLY);
	const flyLife = new Float32Array(NFLY);
	const flyOff = new Float32Array(NFLY);
	const flyWave = new Uint16Array(NFLY);
	{
		let k = 0;
		let r = 77;
		const rnd = () => ((r = (r * 16807) % 2147483647), r / 2147483647);
		for (const [f, n] of SLOTS) {
			const life = f === FLOW.REUSE ? 3.6 : 4.4;
			for (let j = 0; j < n; j++, k++) {
				const w = j % WAVES;
				flyFlow[k] = f;
				flyLife[k] = life;
				flyOff[k] = (w * life) / WAVES + f * 0.37 + rnd() * 0.45;
				flyWave[k] = f * WAVES + w;
			}
		}
	}

	/** whether a scene point is hidden from the camera by one of the blocks */
	const hidden = (x: number, y: number, z: number, sx: number, sy: number) => {
		const ox = CAM.pos[0];
		const oy = CAM.pos[1];
		const oz = CAM.pos[2];
		const dx = x - ox;
		const dy = y - oy;
		const dz = z - oz;
		for (let b = 0; b < BLOCKS.length; b++) {
			if (sx < bx0[b] || sx > bx1[b] || sy < by0[b] || sy > by1[b]) continue;
			const B = BLOCKS[b];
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

	const sizeAt = (ln: Lens, depth: number, m: number, lo: number, hi: number) => clamp(m * ln.scale(depth), lo, hi);

	const layout = (v: View, ln: Lens) => {
		for (let b = 0; b < BLOCKS.length; b++) {
			const B = BLOCKS[b];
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
		const inBox = (x: number, y: number) => x > -4 && y > -4 && x < v.W + 4 && y < v.H + 4;
		const place = (W: Float32Array, n: number, X: Float32Array, Y: Float32Array, seen: Uint8Array, S: Float32Array | null, m: number, lo: number, hi: number) => {
			for (let i = 0; i < n; i++) {
				q[0] = W[i * 3];
				q[1] = W[i * 3 + 1];
				q[2] = W[i * 3 + 2];
				ln.at(q, q);
				X[i] = q[0];
				Y[i] = q[1];
				if (S) S[i] = sizeAt(ln, q[2], m, lo, hi);
				seen[i] = inBox(q[0], q[1]) && !hidden(W[i * 3], W[i * 3 + 1], W[i * 3 + 2], q[0], q[1]) ? 1 : 0;
			}
		};
		place(roadW, NROAD, roadX, roadY, roadSeen, roadS, 0.42, 1.1, 2.6);
		place(fieldW, NFIELD, fieldX, fieldY, fieldSeen, fieldS, 0.4, 1.1, 2.4);
		place(sunW, NSUN, sunX, sunY, sunSeen, null, 1, 1, 1);
		place(collW, NCOLL, collX, collY, collSeen, collS, 0.55, 1.4, 2.8);
	};

	/** the network under the streets: a broad warmth or coolness in the road's surface */
	const network = (ctx: CanvasRenderingContext2D, g: CanvasRenderingContext2D | null, t: number) => {
		const x = (((t / DT) % NT) + NT) % NT;
		const n0 = x | 0;
		const n1 = (n0 + 1) % NT;
		const k = x - n0;
		const o0 = n0 * 2 * NX;
		const o1 = n1 * 2 * NX;
		for (let pass = 0; pass < 2; pass++) {
			ctx.fillStyle = pass === 0 ? WARM : COOL;
			if (g) g.fillStyle = pass === 0 ? WARM : COOL;
			for (let i = 0; i < NROAD; i++) {
				if (!roadSeen[i]) continue;
				const c = roadCell[i];
				const j = c | 0;
				const f = c - j;
				const jj = Math.min(j + 1, (roadOf[i] + 1) * NX - 1);
				const v0 = NET[o0 + j] + (NET[o0 + jj] - NET[o0 + j]) * f;
				const v1 = NET[o1 + j] + (NET[o1 + jj] - NET[o1 + j]) * f;
				const v = v0 + (v1 - v0) * k;
				if (pass === 0 ? v <= 0.02 : v >= -0.02) continue;
				// the surface breathes: each grain's own slow swell over the value under it
				const a = clamp(Math.abs(v) * 1.15 - 0.03) * (0.72 + 0.28 * Math.sin(roadPh[i] + t * 0.9)) * (pass === 0 ? 0.62 : 0.85);
				if (a < 0.02) continue;
				if (g) {
					g.globalAlpha = Math.min(1, a * 0.75 * sa);
					g.fillRect(roadX[i] / SOFT - sr, roadY[i] / SOFT - sr, sr * 2, sr * 2);
				}
				if (i % 3) continue;
				ctx.globalAlpha = Math.min(1, a * 1.3 * (0.5 + 0.5 * sa));
				const s = roadS[i];
				ctx.fillRect(roadX[i] - s / 2, roadY[i] - s / 2, s, s);
			}
		}
	};

	/** the store under the field: warm from the middle as it fills, cool as it is drawn down */
	const store = (ctx: CanvasRenderingContext2D, g: CanvasRenderingContext2D | null, t: number) => {
		const charge = at(CHARGE, t);
		const warmR = 0.15 + 0.95 * charge;
		const warmA = clamp((charge - 0.12) / 0.6);
		const coolA = clamp((0.35 - charge) / 0.3);
		if (warmA > 0.01) {
			ctx.fillStyle = WARM;
			if (g) g.fillStyle = WARM;
			for (let i = 0; i < NFIELD; i++) {
				if (!fieldSeen[i]) continue;
				const e = clamp((warmR - fieldR[i]) / 0.25);
				if (e <= 0) continue;
				if (g) {
					g.globalAlpha = e * warmA * 0.22 * sa;
					g.fillRect(fieldX[i] / SOFT - sr, fieldY[i] / SOFT - sr, sr * 2, sr * 2);
				}
				ctx.globalAlpha = e * warmA * 0.5 * (0.6 + 0.4 * sa);
				const s = fieldS[i];
				ctx.fillRect(fieldX[i] - s / 2, fieldY[i] - s / 2, s, s);
			}
		}
		if (coolA > 0.01) {
			ctx.fillStyle = COOL;
			if (g) g.fillStyle = COOL;
			for (let i = 0; i < NFIELD; i++) {
				if (!fieldSeen[i]) continue;
				const e = clamp((0.9 - fieldR[i]) / 0.3);
				if (e <= 0) continue;
				if (g) {
					g.globalAlpha = e * coolA * 0.45 * sa;
					g.fillRect(fieldX[i] / SOFT - sr, fieldY[i] / SOFT - sr, sr * 2, sr * 2);
				}
				ctx.globalAlpha = e * coolA * 0.75;
				const s = fieldS[i];
				ctx.fillRect(fieldX[i] - s / 2, fieldY[i] - s / 2, s, s);
			}
		}
	};

	/** the sun on the roofs: the collectors warming, the solar panels' white glints */
	const sun = (ctx: CanvasRenderingContext2D, t: number) => {
		const light = sunOf(t);
		const s = season(t);
		// heat gathering on the roofs that take it, and on the collectors in the sun; leaving the ones that give it
		const reuse = at(W_REUSE, t);
		const stored = at(W_STORE, t);
		const solar = at(W_SOLAR, t);
		const drawn = at(W_DRAW, t);
		const collect = light * clamp(0.25 + s);
		for (const b of HOMES) level[b] = clamp(0.55 * reuse + 0.6 * drawn);
		for (const b of VILLAS) level[b] = clamp(level[b] + 0.7 * Math.max(collect, solar));
		level[3] = level[4] = 0.5 * drawn;
		level[OFFICE] = clamp(0.5 * (reuse + stored) + 0.15);
		level[SHOPS] = 0.7 * level[OFFICE];
		ctx.fillStyle = WARM;
		for (let i = 0; i < NCOLL; i++) {
			if (!collSeen[i]) continue;
			const l = level[collOf[i]];
			if (l < 0.03) continue;
			ctx.globalAlpha = l * (0.5 + 0.5 * Math.sin(collPh[i] + t * 1.3));
			const z = collS[i];
			ctx.fillRect(collX[i] - z / 2, collY[i] - z / 2, z, z);
		}
		// each glint lives a fraction of a second; how many there are follows the light
		const rate = light * light * 0.45 * gs;
		ctx.fillStyle = SPARK;
		const LIFE = 0.7;
		for (let i = 0; i < NSUN; i++) {
			if (!sunSeen[i]) continue;
			const off = hash(i, 1) * LIFE * 3;
			const c = Math.floor((t - off) / (LIFE * 3));
			if (hash(i, c + 7) >= rate) continue;
			const u = (t - off - c * LIFE * 3) / LIFE;
			if (u >= 1) continue;
			const a = Math.sin(Math.PI * u);
			const arm = (1.2 + 1.6 * a) * gs;
			ctx.globalAlpha = a;
			ctx.fillRect(sunX[i] - arm, sunY[i] - 0.6, arm * 2, 1.2);
			ctx.fillRect(sunX[i] - 0.6, sunY[i] - arm, 1.2, arm * 2);
			ctx.globalAlpha = 0.35 * a;
			ctx.fillRect(sunX[i] - 1.6 * gs, sunY[i] - 1.6 * gs, 3.2 * gs, 3.2 * gs);
		}
	};

	/** a point on a building's roof, for a draw of numbers */
	const onRoof = (b: number, u: number, v: number, out: number[]) => {
		const B = BUILDINGS[b];
		out[0] = B.x0 + 2 + u * (B.x1 - B.x0 - 4);
		out[1] = B.h + 1.5;
		out[2] = B.z0 + 2 + v * (B.z1 - B.z0 - 4);
	};
	const onField = (u: number, v: number, out: number[]) => {
		out[0] = FIELD.x0 + 4 + u * (FIELD.x1 - FIELD.x0 - 8);
		out[1] = 0.4;
		out[2] = FIELD.z0 + 4 + v * (FIELD.z1 - FIELD.z0 - 8);
	};
	const A = [0, 0, 0];
	const B = [0, 0, 0];
	const P = [0, 0, 0];

	/** where a grain is at u of its flight from A to B (set beforehand): out into P; false for a flight with no length */
	const along = (u: number, side: number, h2: number, out: number[]) => {
		const dx = B[0] - A[0];
		const dz = B[2] - A[2];
		const dist = Math.hypot(dx, dz);
		if (!(dist > 0)) return false;
		const e = u * u * (3 - 2 * u);
		const lift = Math.sin(Math.PI * u);
		// spread across the way, widest in the middle of the flight: it leaves scattered and gathers again
		const spread = lift ** 1.3 * (2.5 + dist * 0.06);
		const nx = -dz / dist;
		const nz = dx / dist;
		out[0] = A[0] + dx * e + nx * side * spread;
		out[1] = A[1] + (B[1] - A[1]) * e + lift * (12 + dist * 0.24) + (h2 - 0.5) * spread;
		out[2] = A[2] + dz * e + nz * side * spread;
		return true;
	};

	/** heat moving: grains leaving one place, spreading out over the street, gathering on another */
	const fly = (ctx: CanvasRenderingContext2D, g: CanvasRenderingContext2D | null, ln: Lens, t: number, v: View) => {
		ctx.fillStyle = WARM;
		if (g) g.fillStyle = WARM;
		for (let i = 0; i < NFLY; i++) {
			const life = flyLife[i];
			const off = flyOff[i];
			const c = Math.floor((t - off) / life);
			const born = c * life + off;
			const f = flyFlow[i];
			if (hash(i, c) >= at(FLOW_W[f], born)) continue;
			const u = (t - born) / life;
			// the wave's own draw (which buildings), and the grain's (where on them)
			const wave = flyWave[i] + 9000;
			const wc = Math.floor((born - (flyWave[i] % WAVES) * (life / WAVES) - flyFlow[i] * 0.37) / life);
			const g1 = hash(wave, wc + 11);
			const g6 = hash(wave, wc + 66);
			const h1 = hash(i, c + 101);
			const h2 = hash(i, c + 202);
			const h3 = hash(i, c + 303);
			const h4 = hash(i, c + 404);
			const h5 = hash(i, c + 505);
			if (f === FLOW.REUSE || f === FLOW.STORE) onRoof(g1 < 0.72 ? OFFICE : SHOPS, h2, h3, A);
			else if (f === FLOW.SOLAR) onRoof(VILLAS[(g1 * VILLAS.length) | 0], h2, h3, A);
			else onField(h2, h3, A);
			if (f === FLOW.STORE || f === FLOW.SOLAR) onField(h4, h5, B);
			else if (f === FLOW.REUSE) onRoof(HOMES[(g6 * HOMES.length) | 0], h4, h5, B);
			else {
				// the field's heat goes to the homes, and some to the school beside it
				const k = (g6 * (HOMES.length + 2)) | 0;
				onRoof(k < HOMES.length ? HOMES[k] : k === HOMES.length ? 3 : 4, h4, h5, B);
			}
			const side = (h1 + h4 - 1) * 2;
			if (!along(u, side, h2, P)) continue;
			ln.at(P, q);
			const sx = q[0];
			const sy = q[1];
			if (sx < -4 || sy < -4 || sx > v.W + 4 || sy > v.H + 4) continue;
			if (hidden(P[0], P[1], P[2], sx, sy)) continue;
			const a = clamp(u / 0.14) * clamp((1 - u) / 0.16) * clamp(1.3 - q[2] / 900);
			if (a < 0.02) continue;
			if (g) {
				g.globalAlpha = a * 0.42 * sa;
				g.fillRect(sx / SOFT - sr, sy / SOFT - sr, sr * 2, sr * 2);
			}
			ctx.globalAlpha = a * 0.92 * (0.6 + 0.4 * sa);
			// nearer grains are bigger: the size follows the photo's own depth
			const s = sizeAt(ln, q[2], 0.6, 1.2, 3.2);
			ctx.fillRect(sx - s / 2, sy - s / 2, s, s);
			// a short fading wake behind each grain, so the way it goes can be read; hidden where a wall is in front
			for (let k = 1; k <= 2; k++) {
				const uk = u - k * 0.035;
				if (uk <= 0 || !along(uk, side, h2, P)) break;
				ln.at(P, q);
				if (hidden(P[0], P[1], P[2], q[0], q[1])) break;
				const sk = s * (1 - k * 0.22);
				ctx.globalAlpha = a * (k === 1 ? 0.5 : 0.22) * (0.6 + 0.4 * sa);
				ctx.fillRect(q[0] - sk / 2, q[1] - sk / 2, sk, sk);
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
		network(front, g, t);
		store(front, g, t);
		fly(front, g, lens, t, view);
		// the soft layer first under the fine grains: drawn into, then laid over the box smoothed
		if (g) {
			front.globalCompositeOperation = 'destination-over';
			front.globalAlpha = 1;
			front.imageSmoothingEnabled = true;
			front.imageSmoothingQuality = 'high';
			front.drawImage(g.canvas, 0, 0, g.canvas.width * SOFT, g.canvas.height * SOFT);
			front.globalCompositeOperation = 'source-over';
		}
		sun(front, t);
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
			// the soft warmth is a few metres wide whatever the box: thinner and fainter where the town is small
			const k = lens.scale(400);
			sr = clamp(1.25 * k, 3.2, 7.2) / SOFT / 2;
			sa = clamp(k / 4.5, 0.65, 1);
			gs = clamp(k / 4.5, 0.55, 1);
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
