// Synthetic series woven into the fabric: one smooth curve per band (each window's "record").
// Illustrative only — shown with an `illustrative` tag next to the loom.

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

/** Values in [0, 1] for `bands` curves sampled at `cols` columns (row-major: band, column). */
export function makeSeries(bands: number, cols: number, seed = 20261204): Float32Array {
	const rnd = mulberry32(seed);
	const out = new Float32Array(bands * cols);
	for (let b = 0; b < bands; b++) {
		const f1 = 0.7 + rnd() * 0.9;
		const f2 = 2.2 + rnd() * 2.2;
		const p1 = rnd();
		const p2 = rnd();
		const base = 0.42 + rnd() * 0.16;
		const a1 = 0.2 + rnd() * 0.1;
		const a2 = 0.07 + rnd() * 0.06;
		// A little low-frequency wobble so neighbouring columns differ slightly (cloth, not a plot).
		const k = Array.from({ length: 6 }, () => rnd() * 2 - 1);
		for (let c = 0; c < cols; c++) {
			const u = c / Math.max(1, cols - 1);
			let v =
				base +
				a1 * Math.sin(2 * Math.PI * (u * f1 + p1)) +
				a2 * Math.sin(2 * Math.PI * (u * f2 + p2));
			for (let i = 0; i < k.length; i++) v += 0.012 * k[i] * Math.sin((i + 5) * 2.3 * u + i);
			out[b * cols + c] = Math.min(0.95, Math.max(0.08, v));
		}
	}
	return out;
}
