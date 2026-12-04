// Synthetic series woven into the fabric: one curve per band (each window's "record").
// Illustrative only — shown with an `illustrative` tag next to the loom.
// v2: every band gets its own silhouette (one hump, two humps, a rise, a dip, a plateau, a wave …)
// over most of the band's height, so neighbouring ridges read as different curves before the cloth
// is enlarged. W1 gave every band the same slow wave of about a third of its height.

function mulberry32(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

type Shape = (u: number) => number;

const bump = (u: number, c: number, w: number) => Math.exp(-((u - c) * (u - c)) / (2 * w * w));
const step = (u: number, a: number, b: number) => {
	const t = Math.min(1, Math.max(0, (u - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** Shape makers, each returning values in about 0..1 over the band's width. */
const kinds: ((r: () => number) => Shape)[] = [
	// One broad peak.
	(r) => {
		const c = 0.3 + r() * 0.4;
		const w = 0.1 + r() * 0.06;
		return (u) => bump(u, c, w);
	},
	// Two peaks (a morning and an evening).
	(r) => {
		const c1 = 0.2 + r() * 0.12;
		const c2 = 0.62 + r() * 0.16;
		const h2 = 0.65 + r() * 0.35;
		return (u) => Math.max(bump(u, c1, 0.065), h2 * bump(u, c2, 0.08));
	},
	// A rise that holds.
	(r) => {
		const a = 0.2 + r() * 0.2;
		return (u) => step(u, a, a + 0.3) * (0.85 + 0.15 * Math.sin(u * 9));
	},
	// A dip in a high line.
	(r) => {
		const c = 0.35 + r() * 0.3;
		return (u) => 1 - 0.95 * bump(u, c, 0.11);
	},
	// A plateau.
	(r) => {
		const a = 0.12 + r() * 0.15;
		const b = 0.62 + r() * 0.2;
		return (u) => step(u, a, a + 0.12) * (1 - step(u, b, b + 0.12));
	},
	// A slow wave.
	(r) => {
		const f = 1.3 + r() * 0.8;
		const p = r();
		return (u) => 0.5 + 0.5 * Math.sin(2 * Math.PI * (u * f + p));
	},
	// A fall that settles.
	(r) => {
		const a = 0.25 + r() * 0.25;
		return (u) => 1 - step(u, a, a + 0.35) * 0.9;
	}
];

/** Which silhouette each band takes: neighbours always differ. */
const ORDER = [0, 5, 1, 3, 2, 4, 6, 1, 5, 0, 3, 2, 4, 1, 6, 0];

/** Values in [0, 1] for `bands` curves sampled at `cols` columns (row-major: band, column). */
export function makeSeries(bands: number, cols: number, seed = 20261204): Float32Array {
	const rnd = mulberry32(seed);
	const out = new Float32Array(bands * cols);
	for (let b = 0; b < bands; b++) {
		const shape = kinds[ORDER[b % ORDER.length]](rnd);
		const lo = 0.1 + rnd() * 0.06;
		const hi = 0.88 + rnd() * 0.06;
		// A little wobble so neighbouring columns differ slightly (cloth and data, not a plot).
		const k = Array.from({ length: 4 }, () => rnd() * 2 - 1);
		for (let c = 0; c < cols; c++) {
			const u = c / Math.max(1, cols - 1);
			let v = lo + (hi - lo) * shape(u);
			for (let i = 0; i < k.length; i++) v += 0.018 * k[i] * Math.sin((i + 6) * 2.7 * u + i * 1.3);
			out[b * cols + c] = Math.min(0.95, Math.max(0.06, v));
		}
	}
	return out;
}
