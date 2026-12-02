// A synthetic district masterplan (plan units, about −1.7…1.7 on each axis): a street grid with
// avenues, a river, blocks parcelled into building footprints (towers, perimeter blocks, apartment
// slabs, houses, schools, a hospital), parks, a solar field and an energy centre whose network runs
// along the avenues. Everything here is ILLUSTRATIVE and deterministic (seeded). Building "types"
// only choose the shape of the daily load curve drawn in the forecast glyphs.

export const HOURS = 24;

export function mulberry32(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function gauss(rand: () => number): number {
	const u = Math.max(rand(), 1e-9);
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

export type Pt = [number, number];
export type BType = 'office' | 'housing' | 'school' | 'hospital' | 'retail' | 'lab' | 'plant';

export type Building = {
	/** footprint polygon (plan units); `hole` makes a courtyard ring */
	poly: Pt[];
	hole?: Pt[];
	type: BType;
	pv: boolean;
	/** hatch direction for PV rows: 0 along x, 1 along y */
	pvDir: 0 | 1;
	c: Pt;
	/** size in plan units (sqrt of area) */
	size: number;
	seed: number;
};

export type Tree = { c: Pt; r: number };
export type Line = Pt[];

export type District = {
	half: number;
	blocks: { x0: number; y0: number; x1: number; y1: number; kind: string }[];
	buildings: Building[];
	trees: Tree[];
	/** dashed centre lines of avenues */
	avenues: Line[];
	/** network polylines from the energy centre outward */
	network: Line[];
	/** solar field panel rows and playing-field outlines */
	panels: Line[];
	/** river banks and water lines */
	water: Line[];
	plant: Pt;
};

function rect(x0: number, y0: number, x1: number, y1: number): Pt[] {
	return [
		[x0, y0],
		[x1, y0],
		[x1, y1],
		[x0, y1]
	];
}

/** Street positions: irregular blocks, a wider avenue every fourth street. */
function streets(rand: () => number, half: number) {
	const cuts: { a: number; b: number; avenue: boolean }[] = [];
	let p = -half;
	let k = 0;
	while (p < half) {
		const avenue = k % 4 === 0;
		const w = avenue ? 0.03 : 0.014;
		cuts.push({ a: p, b: p + w, avenue });
		p += w + 0.11 + rand() * 0.09;
		k++;
	}
	return cuts;
}

/** The river: centreline y(x) in plan units, its slope and half width. */
const river = (x: number) => 0.42 * Math.sin(1.25 * x + 0.5) - 0.2;
const riverSlope = (x: number) => 0.525 * Math.cos(1.25 * x + 0.5);
const RIVER_HALF = 0.075;
const riverDist = (x: number, y: number) => Math.abs(y - river(x)) / Math.sqrt(1 + riverSlope(x) ** 2);

/** Centre of the dense core (towers). */
const CORE: Pt = [0.3, 0.45];

export function makeDistrict(seed = 20261203): District {
	const rand = mulberry32(seed);
	const half = 1.7;
	const xs = streets(rand, half);
	const ys = streets(rand, half);
	const blocks: District['blocks'] = [];
	const buildings: Building[] = [];
	const trees: Tree[] = [];
	const panels: Line[] = [];
	const avenues: Line[] = [];
	const water: Line[] = [];
	let bseed = 1;

	for (const s of xs) if (s.avenue) avenues.push([[(s.a + s.b) / 2, -half], [(s.a + s.b) / 2, half]]);
	for (const s of ys) if (s.avenue) avenues.push([[-half, (s.a + s.b) / 2], [half, (s.a + s.b) / 2]]);

	// banks first, then water lines (drafting convention for water)
	const waterOffsets = [-RIVER_HALF, RIVER_HALF];
	for (let k = 1; k < 9; k++) waterOffsets.push(-RIVER_HALF + (k / 9) * 2 * RIVER_HALF);
	for (const off of waterOffsets) {
		const line: Line = [];
		for (let x = -half; x <= half + 1e-6; x += 0.02) {
			const m = riverSlope(x);
			const n = Math.sqrt(1 + m * m);
			line.push([x - (off * m) / n, river(x) + off / n]);
		}
		water.push(line);
	}

	// the energy centre: a block near the plan origin, away from the river
	let plantBlock = { i: 0, j: 0, d: 1e9 };
	for (let i = 0; i < xs.length - 1; i++)
		for (let j = 0; j < ys.length - 1; j++) {
			const cx = (xs[i].b + xs[i + 1].a) / 2;
			const cy = (ys[j].b + ys[j + 1].a) / 2;
			if (riverDist(cx, cy) < 0.22) continue;
			const d = Math.hypot(cx + 0.1, cy - 0.1);
			if (d < plantBlock.d) plantBlock = { i, j, d };
		}

	const areaOf = (poly: Pt[]) => {
		let a = 0;
		for (let i = 0; i < poly.length; i++) {
			const [x1, y1] = poly[i];
			const [x2, y2] = poly[(i + 1) % poly.length];
			a += x1 * y2 - x2 * y1;
		}
		return Math.abs(a) / 2;
	};
	const add = (poly: Pt[], type: BType, hole?: Pt[], pvChance = 0.3) => {
		let cx = 0;
		let cy = 0;
		for (const [x, y] of poly) {
			cx += x;
			cy += y;
		}
		const a = areaOf(poly) - (hole ? areaOf(hole) : 0);
		buildings.push({
			poly,
			hole,
			type,
			pv: rand() < pvChance,
			pvDir: rand() < 0.5 ? 0 : 1,
			c: [cx / poly.length, cy / poly.length],
			size: Math.sqrt(Math.max(a, 1e-6)),
			seed: bseed++
		});
	};
	const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

	for (let i = 0; i < xs.length - 1; i++) {
		for (let j = 0; j < ys.length - 1; j++) {
			const x0 = xs[i].b;
			const x1 = xs[i + 1].a;
			const y0 = ys[j].b;
			const y1 = ys[j + 1].a;
			const mx = (x0 + x1) / 2;
			const my = (y0 + y1) / 2;
			const rd = Math.min(
				riverDist(x0, y0),
				riverDist(x1, y0),
				riverDist(x1, y1),
				riverDist(x0, y1),
				riverDist(mx, my)
			);
			if (rd < RIVER_HALF + 0.012) continue; // under water
			const core = Math.hypot(mx - CORE[0], my - CORE[1]);
			const roll = rand();
			let kind: string;
			if (i === plantBlock.i && j === plantBlock.j) kind = 'plant';
			else if (rd < RIVER_HALF + 0.07) kind = 'park';
			else if (roll < 0.035) kind = 'park';
			else if (roll < 0.06) kind = 'solar';
			else if (roll < 0.09) kind = 'school';
			else if (roll < 0.105) kind = 'hospital';
			else if (core < 0.45) kind = rand() < 0.75 ? 'towers' : 'perimeter';
			else if (core < 1.0) kind = pick(['perimeter', 'perimeter', 'mixed', 'towers', 'slabs']);
			else kind = pick(['slabs', 'slabs', 'villas', 'villas', 'perimeter', 'mixed']);
			blocks.push({ x0, y0, x1, y1, kind });
			const sb = 0.006; // setback from the curb
			const bx0 = x0 + sb;
			const by0 = y0 + sb;
			const bx1 = x1 - sb;
			const by1 = y1 - sb;
			const w = bx1 - bx0;
			const h = by1 - by0;

			if (kind === 'plant') {
				add(rect(bx0, by0, bx0 + w * 0.58, by0 + h * 0.4), 'plant', undefined, 0);
				add(rect(bx0 + w * 0.66, by0, bx1, by0 + h * 0.26), 'plant', undefined, 0);
				trees.push({ c: [bx0 + w * 0.28, by0 + h * 0.72], r: Math.min(w, h) * 0.2 });
				trees.push({ c: [bx0 + w * 0.74, by0 + h * 0.68], r: Math.min(w, h) * 0.15 });
			} else if (kind === 'park') {
				const n = Math.floor(w * h * 2600);
				for (let k = 0; k < n; k++)
					trees.push({ c: [bx0 + rand() * w, by0 + rand() * h], r: 0.0035 + rand() * 0.0045 });
			} else if (kind === 'solar') {
				for (let y = by0 + 0.006; y < by1 - 0.004; y += 0.0085)
					panels.push([[bx0 + 0.006, y], [bx1 - 0.006, y]]);
			} else if (kind === 'school') {
				add(
					[
						[bx0, by0],
						[bx0 + w * 0.66, by0],
						[bx0 + w * 0.66, by0 + h * 0.2],
						[bx0 + w * 0.2, by0 + h * 0.2],
						[bx0 + w * 0.2, by0 + h * 0.8],
						[bx0, by0 + h * 0.8]
					],
					'school',
					undefined,
					0.6
				);
				const fx0 = bx0 + w * 0.34;
				const fy0 = by0 + h * 0.34;
				const fx1 = bx1 - w * 0.04;
				const fy1 = by1 - h * 0.05;
				panels.push([[fx0, fy0], [fx1, fy0], [fx1, fy1], [fx0, fy1], [fx0, fy0]]);
			} else if (kind === 'hospital') {
				const cx = (bx0 + bx1) / 2;
				const cy = (by0 + by1) / 2;
				const a = w * 0.15;
				const b = h * 0.15;
				add(
					[
						[cx - a, by0 + h * 0.06],
						[cx + a, by0 + h * 0.06],
						[cx + a, cy - b],
						[bx1 - w * 0.06, cy - b],
						[bx1 - w * 0.06, cy + b],
						[cx + a, cy + b],
						[cx + a, by1 - h * 0.06],
						[cx - a, by1 - h * 0.06],
						[cx - a, cy + b],
						[bx0 + w * 0.06, cy + b],
						[bx0 + w * 0.06, cy - b],
						[cx - a, cy - b]
					],
					'hospital',
					undefined,
					0.5
				);
			} else if (kind === 'perimeter') {
				// buildings along the block edge, broken into segments, a courtyard inside
				const t = Math.min(w, h) * (0.16 + rand() * 0.06);
				const edges: [Pt, Pt, number][] = [
					[[bx0, by0], [bx1, by0 + t], 0],
					[[bx1 - t, by0 + t], [bx1, by1 - t], 1],
					[[bx0, by1 - t], [bx1, by1], 0],
					[[bx0, by0 + t], [bx0 + t, by1 - t], 1]
				];
				for (const [a, b, dir] of edges) {
					const len = dir === 0 ? b[0] - a[0] : b[1] - a[1];
					const n = 1 + Math.floor(rand() * 3);
					let p = 0;
					for (let k = 0; k < n; k++) {
						const seg = (len / n) * (0.75 + rand() * 0.2);
						const gap = len / n - seg;
						if (rand() >= 0.12) {
							const type: BType = rand() < 0.75 ? 'housing' : 'retail';
							if (dir === 0) add(rect(a[0] + p, a[1], a[0] + p + seg, b[1]), type);
							else add(rect(a[0], a[1] + p, b[0], a[1] + p + seg), type);
						}
						p += seg + gap;
					}
				}
			} else if (kind === 'slabs') {
				// apartment complex: long parallel slabs, one orientation per block
				const along = rand() < 0.5;
				const n = 2 + Math.floor(rand() * 3);
				const depth = 0.012 + rand() * 0.004;
				for (let k = 0; k < n; k++) {
					const f = (k + 0.5) / n;
					const shrink = rand() * 0.25;
					if (along) {
						const y = by0 + f * h;
						add(rect(bx0 + w * 0.04, y - depth / 2, bx1 - w * (0.04 + shrink), y + depth / 2), 'housing', undefined, 0.35);
					} else {
						const x = bx0 + f * w;
						add(rect(x - depth / 2, by0 + h * 0.04, x + depth / 2, by1 - h * (0.04 + shrink)), 'housing', undefined, 0.35);
					}
				}
			} else if (kind === 'villas') {
				const nx = Math.max(2, Math.round(w / 0.035));
				const ny = Math.max(2, Math.round(h / 0.035));
				for (let a = 0; a < nx; a++)
					for (let b = 0; b < ny; b++) {
						if (rand() < 0.15) continue;
						const cx = bx0 + ((a + 0.5) / nx) * w;
						const cy = by0 + ((b + 0.5) / ny) * h;
						const sx = (w / nx) * (0.25 + rand() * 0.2);
						const sy = (h / ny) * (0.25 + rand() * 0.2);
						add(rect(cx - sx, cy - sy, cx + sx, cy + sy), 'housing', undefined, 0.2);
					}
			} else if (kind === 'towers') {
				// an optional podium along one edge, then towers
				const podium = rand() < 0.5;
				if (podium) add(rect(bx0, by0, bx1, by0 + h * 0.28), rand() < 0.5 ? 'retail' : 'office', undefined, 0.4);
				const nx = Math.max(1, Math.round(w / 0.06));
				const ny = Math.max(1, Math.round(h / 0.06));
				for (let a = 0; a < nx; a++)
					for (let b = 0; b < ny; b++) {
						const cx = bx0 + ((a + 0.5) / nx) * w;
						const cy = by0 + ((b + 0.5) / ny) * h;
						if (podium && cy < by0 + h * 0.36) continue;
						if (rand() < 0.15) continue;
						const s = 0.009 + rand() * 0.012;
						add(rect(cx - s, cy - s, cx + s, cy + s), rand() < 0.75 ? 'office' : 'lab', undefined, 0.25);
					}
			} else {
				// mixed: parcels along the long side, each with an inset footprint
				const n = 2 + Math.floor(rand() * 4);
				const along = w > h;
				for (let k = 0; k < n; k++) {
					const a0 = k / n;
					const a1 = (k + 1) / n;
					const ins = 0.003 + rand() * 0.005;
					const deep = 0.35 + rand() * 0.55;
					const type: BType = rand() < 0.45 ? 'retail' : rand() < 0.5 ? 'office' : 'housing';
					const back = rand() < 0.5;
					if (along) {
						const ya = back ? by1 - h * deep : by0;
						add(rect(bx0 + a0 * w + ins, ya, bx0 + a1 * w - ins, ya + h * deep), type);
					} else {
						const xa = back ? bx1 - w * deep : bx0;
						add(rect(xa, by0 + a0 * h + ins, xa + w * deep, by0 + a1 * h - ins), type);
					}
				}
			}
		}
	}

	// network: trunk lines along the avenues through the plant, then branches along avenues
	const plant: Pt = [
		(xs[plantBlock.i].b + xs[plantBlock.i + 1].a) / 2,
		(ys[plantBlock.j].b + ys[plantBlock.j + 1].a) / 2
	];
	const network: Line[] = [];
	const nearestAvenue = (cuts: typeof xs, v: number) => {
		let best = cuts[0];
		for (const c of cuts)
			if (c.avenue && Math.abs((c.a + c.b) / 2 - v) < Math.abs((best.a + best.b) / 2 - v)) best = c;
		return (best.a + best.b) / 2;
	};
	const ax = nearestAvenue(xs, plant[0]);
	const ay = nearestAvenue(ys, plant[1]);
	const hub: Pt = [ax, ay];
	network.push([plant, [plant[0], ay], hub]);
	const reach = 1.25;
	network.push([hub, [Math.min(half, ax + reach), ay]]);
	network.push([hub, [Math.max(-half, ax - reach), ay]]);
	network.push([hub, [ax, Math.min(half, ay + reach)]]);
	network.push([hub, [ax, Math.max(-half, ay - reach)]]);
	for (const c of xs) {
		if (!c.avenue) continue;
		const x = (c.a + c.b) / 2;
		if (Math.abs(x - ax) < 1e-6 || Math.abs(x - ax) > reach) continue;
		const l = reach - Math.abs(x - ax);
		network.push([[x, ay], [x, ay + l * (0.5 + rand() * 0.5)]]);
		network.push([[x, ay], [x, ay - l * (0.5 + rand() * 0.5)]]);
	}
	for (const c of ys) {
		if (!c.avenue) continue;
		const y = (c.a + c.b) / 2;
		if (Math.abs(y - ay) < 1e-6 || Math.abs(y - ay) > reach) continue;
		const l = reach - Math.abs(y - ay);
		network.push([[ax, y], [ax + l * (0.5 + rand() * 0.5), y]]);
		network.push([[ax, y], [ax - l * (0.5 + rand() * 0.5), y]]);
	}

	return { half, blocks, buildings, trees, avenues, network, panels, water, plant };
}

/** Typical daily load shape (0..1) for a building type, with per-building variation. */
export function loadShape(type: BType, seed: number): Float32Array {
	const rand = mulberry32(seed * 7919 + 17);
	const shift = (rand() - 0.5) * 1.6;
	const out = new Float32Array(HOURS + 1);
	const bump = (h: number, mu: number, sd: number) => Math.exp(-0.5 * ((h - mu) / sd) ** 2);
	const step = (h: number, a: number, b: number, k = 0.8) =>
		1 / (1 + Math.exp(-(h - a) / k)) - 1 / (1 + Math.exp(-(h - b) / k));
	let ar = 0;
	for (let h = 0; h <= HOURS; h++) {
		const x = h - shift;
		let v: number;
		switch (type) {
			case 'office':
				v = 0.16 + 0.62 * step(x, 8, 19) + 0.2 * bump(x, 9, 1.1);
				break;
			case 'school':
				v = 0.1 + 0.75 * step(x, 8, 15.5, 0.5) + 0.12 * bump(x, 8.5, 0.8);
				break;
			case 'hospital':
				v = 0.58 + 0.22 * step(x, 7, 20, 1.4);
				break;
			case 'housing':
				v = 0.18 + 0.32 * bump(x, 7.5, 1.2) + 0.62 * bump(x, 20, 2.2);
				break;
			case 'retail':
				v = 0.14 + 0.7 * step(x, 10, 22) + 0.12 * bump(x, 18, 2);
				break;
			case 'lab':
				v = 0.3 + 0.5 * step(x, 9, 22, 1.4);
				break;
			default:
				v = 0.55 + 0.3 * bump(x, 7, 2) + 0.2 * bump(x, 19, 2);
		}
		ar = 0.6 * ar + gauss(rand) * 0.02;
		out[h] = Math.max(0.03, Math.min(1, v + ar));
	}
	return out;
}

/**
 * Tie a forecast to the observation at its issue time: every quantile starts at the observed value
 * and the spread opens over `rampSamples` samples.
 */
export function anchorBand(q: Float32Array[], observedNow: number, nowIndex: number, rampSamples: number) {
	const mid = q[2];
	const offset = observedNow - mid[nowIndex];
	const end = Math.min(mid.length - 1, nowIndex + rampSamples);
	for (let i = nowIndex; i <= end; i++) {
		const t = Math.min(1, (i - nowIndex) / rampSamples);
		const r = t * t * (3 - 2 * t);
		const m = mid[i];
		for (let k = 0; k < q.length; k++) {
			if (k !== 2) q[k][i] = m + offset * (1 - r) + (q[k][i] - m) * r;
		}
		mid[i] = m + offset * (1 - r);
	}
}

/** Posterior predictive quantiles (p10, p25, p50, p75, p90) around a shape; spread is illustrative. */
export function posterior(shape: Float32Array, issue: number, seed: number): Float32Array[] {
	const rand = mulberry32(seed * 104729 + issue * 1299709 + 3);
	const Z = [-1.2816, -0.6745, 0, 0.6745, 1.2816];
	const q = Z.map(() => new Float32Array(HOURS + 1));
	let ar = 0;
	const level = 0.85 + rand() * 0.3;
	for (let h = 0; h <= HOURS; h++) {
		ar = 0.7 * ar + gauss(rand) * 0.03;
		const med = Math.max(0.03, shape[h] * level + ar);
		const sigma = (0.035 + 0.16 * shape[h]) * (0.8 + 0.4 * rand());
		for (let k = 0; k < 5; k++) q[k][h] = Math.max(0, med + Z[k] * sigma * (Z[k] > 0 ? 1.2 : 1));
	}
	return q;
}
