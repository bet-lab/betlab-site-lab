// Point layouts for the K5 stage. The SAME N points take seven shapes; each layout is a
// Float32Array of N × (x, y, z, w). World units: the camera sits at z = 4 looking down -z, so at
// z = 0 the screen spans y ∈ [-1, 1] and x ∈ [-W, W] with W = width / height.
// `w` packs a type in its integer part and a 0..1 parameter in its fraction; the shader (and the
// 2D fallback) read it to colour the point. All values are illustrative shapes, not lab data.

export const CAM_Z = 4;
/** Number of position layouts. Stage steps map onto them through `STEP_LAYOUT`. */
export const LAYOUT_COUNT = 7;
/** Stage step → layout index (step 6, exergy, reuses the network positions with new colours). */
export const STEP_LAYOUT = [0, 1, 2, 3, 4, 5, 5, 6] as const;
export const STEP_COUNT = STEP_LAYOUT.length;

export type Frame = { W: number; mobile: boolean };
/** A small mono annotation pinned to a world point, shown while its step is on screen. */
export type Note = { step: number; x: number; y: number; z: number; text: string; side: 'r' | 'l' | 'a' | 'b'; mark?: boolean };
export type LayoutSet = { layouts: Float32Array[]; notes: Note[]; N: number; frame: Frame };

let NOTES: Note[] = [];
const note = (step: number, x: number, y: number, z: number, text: string, side: Note['side'] = 'r', mark = true) =>
	NOTES.push({ step, x, y, z, text, side, mark });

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

type Rng = () => number;
type V3 = [number, number, number];
const gauss = (r: Rng) => {
	const u = Math.max(1e-6, r());
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
};
const P = (t: number, p: number) => t + Math.min(0.999, Math.max(0, p)) * 0.999;

class Out {
	a: Float32Array;
	i = 0;
	constructor(public N: number) {
		this.a = new Float32Array(N * 4);
	}
	push(x: number, y: number, z: number, w: number) {
		if (this.i >= this.N) return false;
		const o = this.i * 4;
		this.a[o] = x;
		this.a[o + 1] = y;
		this.a[o + 2] = z;
		this.a[o + 3] = w;
		this.i++;
		return true;
	}
	get left() {
		return this.N - this.i;
	}
}

/** Shuffle point order so that each layout's sub-shapes draw from all over the previous one. */
function shuffleInto(src: Float32Array, N: number, r: Rng) {
	const idx = Array.from({ length: N }, (_, i) => i);
	for (let i = N - 1; i > 0; i--) {
		const j = Math.floor(r() * (i + 1));
		[idx[i], idx[j]] = [idx[j], idx[i]];
	}
	const out = new Float32Array(N * 4);
	idx.forEach((s, d) => out.set(src.subarray(s * 4, s * 4 + 4), d * 4));
	return out;
}

/** Sample n points evenly along a polyline; calls emit(x, y, t) with t = 0..1 along its length. */
function alongPolyline(pts: [number, number][], n: number, emit: (x: number, y: number, t: number) => void) {
	const seg: number[] = [];
	let total = 0;
	for (let i = 1; i < pts.length; i++) {
		const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
		seg.push(d);
		total += d;
	}
	for (let k = 0; k < n; k++) {
		let s = ((k + 0.5) / n) * total;
		let i = 0;
		while (i < seg.length - 1 && s > seg[i]) {
			s -= seg[i];
			i++;
		}
		const f = seg[i] ? s / seg[i] : 0;
		const [x0, y0] = pts[i];
		const [x1, y1] = pts[i + 1];
		emit(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, ((k + 0.5) / n) as number);
	}
}

// ---------------------------------------------------------------- L0: the name, made of dots
function wordLayout(N: number, f: Frame, r: Rng): Float32Array {
	const out = new Out(N);
	const lines = ['betlab'];
	let pix: { x: number; y: number }[] = [];
	let cw = 1,
		ch = 1;
	if (typeof document !== 'undefined') {
		const size = 260;
		const c = document.createElement('canvas');
		const g = c.getContext('2d', { willReadFrequently: true });
		if (g) {
			const font = `500 ${size}px "Hanken Grotesk Variable", "Helvetica Neue", Arial, sans-serif`;
			g.font = font;
			const widths = lines.map((l) => g.measureText(l).width);
			cw = Math.ceil(Math.max(...widths) + 8);
			const lh = size * 0.86;
			ch = Math.ceil(lh * lines.length + size * 0.12);
			c.width = cw;
			c.height = ch;
			g.font = font;
			g.fillStyle = '#fff';
			g.textBaseline = 'alphabetic';
			lines.forEach((l, i) => g.fillText(l, 4, lh * (i + 1) - size * 0.06));
			const data = g.getImageData(0, 0, cw, ch).data;
			for (let y = 0; y < ch; y += 1)
				for (let x = 0; x < cw; x += 1) if (data[(y * cw + x) * 4 + 3] > 140) pix.push({ x, y });
		}
	}
	if (!pix.length) {
		// No canvas (server) — a plain band keeps the shape valid; the client regenerates it.
		cw = 600;
		ch = 160;
		pix = Array.from({ length: 2000 }, () => ({ x: r() * cw, y: r() * ch }));
	}
	const boxW = f.mobile ? f.W * 1.62 : Math.min(f.W * 1.18, 1.9);
	const scale = boxW / cw;
	const cy = f.mobile ? 0.3 : 0.2;
	const hw = boxW / 2,
		hh = (ch * scale) / 2;
	note(0, hw, cy - hh * 0.78, 0, f.mobile ? `${N.toLocaleString('en')} points` : `${N.toLocaleString('en')} points · one per reading`, 'b', false);
	note(0, -hw, cy + hh * 0.9, 0, 'Fig. 0 — the name, measured', 'a', false);
	for (let k = 0; k < N; k++) {
		const p = pix[Math.floor(r() * pix.length)];
		const x = (p.x + r() - cw / 2) * scale;
		const y = -(p.y + r() - ch / 2) * scale + cy;
		out.push(x, y, (r() - 0.5) * 0.08, P(0, r()));
	}
	return out.a;
}

// ---------------------------------------------------------------- L1: scattered measurements
function scatterLayout(N: number, f: Frame, r: Rng): Float32Array {
	const out = new Out(N);
	const clusters = Array.from({ length: 9 }, () => ({
		x: (r() * 2 - 1) * 0.9,
		y: (r() * 2 - 1) * 0.85,
		s: 0.05 + r() * 0.2
	}));
	while (out.left) {
		const z = -2.6 + r() * 3.4;
		const k = (CAM_Z - z) / CAM_Z;
		let x: number, y: number;
		if (r() < 0.62) {
			const c = clusters[Math.floor(r() * clusters.length)];
			x = c.x + gauss(r) * c.s;
			y = c.y + gauss(r) * c.s * 0.8;
		} else {
			x = r() * 2 - 1;
			y = r() * 2 - 1;
		}
		out.push(x * f.W * 1.08 * k, y * 1.05 * k, z, P(0, r()));
	}
	// Six readout points pinned at z = 0, where the overlay can label them exactly.
	const spots: [number, number, string][] = f.mobile
		? [
				[-0.55, 0.72, 'T 22.4 °C'],
				[0.5, 0.55, 'Q 3.1 kW'],
				[-0.35, 0.3, 'RH 41 %'],
				[0.6, 0.12, 'COP 3.8']
			]
		: [
				[0.52, 0.66, 'T 22.4 °C'],
				[0.8, 0.22, 'Q 3.1 kW'],
				[-0.78, 0.7, 'RH 41 %'],
				[0.62, -0.55, 'COP 3.8'],
				[-0.12, -0.72, 'ΔT 5.6 K'],
				[0.18, 0.78, 'CO₂ 612 ppm']
			];
	spots.forEach(([sx, sy, label], j) => {
		const index = 7 + j * 131;
		const o = index * 4;
		out.a[o] = sx * f.W;
		out.a[o + 1] = sy;
		out.a[o + 2] = 0;
		out.a[o + 3] = P(1, 0.5);
		note(1, sx * f.W, sy, 0, label, sx > 0.5 ? 'l' : 'r');
	});
	return out.a;
}

// ---------------------------------------------------------------- L2: aligned sensor signals
function seriesLayout(N: number, f: Frame, r: Rng): Float32Array {
	const out = new Out(N);
	const R = f.mobile ? 8 : 12;
	const [y0, y1] = f.mobile ? [0.1, 0.84] : [-0.02, 0.78];
	const [x0, x1] = [-f.W * (f.mobile ? 0.92 : 0.84), f.W * (f.mobile ? 0.92 : 0.9)];
	const gap = (y1 - y0) / (R - 1);
	const highlight = new Set(f.mobile ? [2, 5] : [3, 8]);
	const per = Math.floor(N / R);
	for (let row = 0; row < R; row++) {
		const n = row === R - 1 ? N - per * (R - 1) : per;
		const f1 = 2 + r() * 5,
			f2 = 9 + r() * 14,
			ph = r() * 6,
			ph2 = r() * 6;
		const spikeAt = r();
		let walk = 0;
		const yr = y1 - row * gap;
		if (!f.mobile) note(2, x0 - 0.02, yr, 0, `CH ${String(row + 1).padStart(2, '0')}`, 'l', false);
		else if (row === 0 || row === R - 1) note(2, x0, yr + gap * 0.42, 0, row === 0 ? 'CH 01' : `CH ${String(R).padStart(2, '0')}`, 'a', false);
		for (let j = 0; j < n; j++) {
			const t = j / (n - 1);
			walk = walk * 0.96 + gauss(r) * 0.08;
			const spike = Math.exp(-(((t - spikeAt) / 0.012) ** 2)) * (r() < 0.5 ? 1 : 0.6);
			const s = 0.55 * Math.sin(t * f1 + ph) + 0.25 * Math.sin(t * f2 + ph2) + walk + spike * 1.4;
			out.push(x0 + (x1 - x0) * t, yr + s * gap * 0.32, 0, P(highlight.has(row) ? 1 : 0, row / R));
		}
	}
	return out.a;
}

// ---------------------------------------------------------------- L3: a forecast distribution
function mix(z: number) {
	const n = (m: number, s: number) => Math.exp(-0.5 * ((z - m) / s) ** 2) / s;
	return 0.72 * n(0, 1) + 0.28 * n(1.25, 0.65);
}
function distLayout(N: number, f: Frame, r: Rng): Float32Array {
	const out = new Out(N);
	const [x0, x1, yb, yt] = f.mobile ? [-f.W * 0.92, f.W * 0.92, 0.02, 0.82] : [f.W * 0.02, f.W * 0.94, -0.72, 0.62];
	const w = x1 - x0,
		h = yt - yb;
	const zLo = -3.2,
		zHi = 3.6;
	const nMain = Math.floor(N * 0.66);
	// Pitch from area: the bell fills roughly 38 % of its box.
	const pitch = Math.sqrt((0.38 * w * h) / nMain);
	const B = Math.floor(w / pitch);
	const dens = Array.from({ length: B }, (_, b) => mix(zLo + ((b + 0.5) / B) * (zHi - zLo)));
	const dmax = Math.max(...dens);
	let counts = dens.map((d) => Math.floor((h / pitch) * (d / dmax)));
	const total = counts.reduce((a, b) => a + b, 0);
	const k = nMain / total;
	counts = counts.map((c) => Math.round(c * k));
	// CDF for the tail parameter.
	const cdf: number[] = [];
	let acc = 0;
	const sum = dens.reduce((a, b) => a + b, 0);
	dens.forEach((d) => {
		acc += d;
		cdf.push((acc - d / 2) / sum);
	});
	const pitchY = Math.min(pitch, h / Math.max(...counts));
	for (let b = 0; b < B; b++) {
		const x = x0 + (b + 0.5) * pitch;
		const tail = Math.abs(cdf[b] - 0.5) * 2;
		for (let c = 0; c < counts[b]; c++) out.push(x, yb + (c + 0.5) * pitchY, 0, P(0, tail));
	}
	// The observed value: a thin vertical marker.
	const obs = Math.floor(B * 0.62);
	const mk = Math.min(70, out.left);
	for (let i = 0; i < mk; i++) out.push(x0 + (obs + 0.5) * pitch, yb + (i / mk) * h * 1.04, 0.01, P(2, 0));
	note(3, x0 + (obs + 0.5) * pitch, yb + h * 1.04, 0, 'Observed', 'r');
	const peak = counts.indexOf(Math.max(...counts));
	note(3, x0 + (peak + 0.5) * pitch, yb + counts[peak] * pitchY, 0, 'Median', 'l');
	note(3, x0 + w * 0.06, yb + 0.02, 0, 'Tail · 5 %', 'a', false);
	// Fainter distributions behind (other buildings), as dotted outlines.
	let ridge = 0;
	while (out.left) {
		const layer = ridge % 4;
		const z = -0.7 - layer * 0.7;
		const kk = (CAM_Z - z) / CAM_Z;
		const shift = (layer - 1.5) * 0.6;
		const t = r();
		const zz = zLo + t * (zHi - zLo);
		const d = mix(zz - shift) / dmax;
		const fill = r() < 0.35 ? r() : 1;
		const x = (x0 + t * w) * kk + (f.mobile ? 0 : f.W * 0.06 * layer);
		const y = (yb + 0.05 * layer + d * h * 0.8 * fill) * kk + 0.08 * layer;
		out.push(x, y, z, P(3, layer / 4));
		ridge++;
	}
	return out.a;
}

// ---------------------------------------------------------------- L4: forecast fan + model lattice
function mlLayout(N: number, f: Frame, r: Rng): { a: Float32Array; xfer: [number, number, number] } {
	const out = new Out(N);
	// Fan box.
	const [fx0, fx1, fy0, fy1] = f.mobile ? [-f.W * 0.92, f.W * 0.92, 0.42, 0.86] : [-f.W * 0.94, f.W * 0.18, -0.86, -0.02];
	const fnow = fx0 + (fx1 - fx0) * 0.46;
	const fh = fy1 - fy0;
	const yMid = fy0 + fh * 0.5;
	let walk = 0;
	const hist = Math.floor(N * 0.1);
	let yNow = yMid;
	for (let i = 0; i < hist; i++) {
		const t = i / (hist - 1);
		walk = walk * 0.97 + gauss(r) * 0.012;
		const y = yMid + fh * (0.16 * Math.sin(t * 9) + 0.1 * Math.sin(t * 23 + 1)) + walk * fh;
		if (i === hist - 1) yNow = y;
		out.push(fx0 + (fnow - fx0) * t, y, 0, P(0, 0));
	}
	note(4, fnow, yNow, 0, 'Now', 'a');
	const mu = (t: number) => yNow + fh * (0.12 * Math.sin(t * 4.2 + 0.4) - 0.04 * t);
	const sig = (t: number) => fh * (0.015 + 0.2 * t);
	const median = Math.floor(N * 0.04);
	for (let i = 0; i < median; i++) {
		const t = i / median;
		out.push(fnow + (fx1 - fnow) * t, mu(t), 0, P(0, 0));
	}
	// Lattice: three tilted square planes stacked along their normal, like layers of a model seen
	// from the side. Back = source building (A), front = target building (B), next to the fan.
	const yaw = f.mobile ? -0.5 : -0.58,
		pitch = f.mobile ? 0.5 : 0.32;
	const cyw = Math.cos(yaw),
		syw = Math.sin(yaw),
		cp = Math.cos(pitch),
		sp = Math.sin(pitch);
	// R = Ry(yaw) · Rx(pitch)
	const u: V3 = [cyw, 0, -syw];
	const v: V3 = [syw * sp, cp, cyw * sp];
	const nrm: V3 = [syw * cp, -sp, cyw * cp];
	const side = f.mobile ? 0.36 : 0.86;
	const gap = f.mobile ? 0.26 : 0.5;
	const C: V3 = f.mobile ? [-0.06, 0.16, -0.2] : [f.W * 0.44, -0.16, 0.1];
	const G = f.mobile ? 6 : 7;
	const center = (j: number): V3 => [C[0] - nrm[0] * j * gap, C[1] - nrm[1] * j * gap, C[2] - nrm[2] * j * gap];
	const onPlane = (j: number, a: number, b: number): V3 => {
		const c = center(j);
		return [c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b, c[2] + u[2] * a + v[2] * b];
	};
	const node = (gx: number, gy: number) => [((gx + 0.5) / G - 0.5) * side, ((gy + 0.5) / G - 0.5) * side] as const;
	const latticeN = Math.floor(N * 0.4);
	const travN = Math.floor(N * 0.035);
	const fanN = N - out.i - latticeN - travN;
	for (let i = 0; i < fanN; i++) {
		const t = Math.pow(r(), 0.8);
		const g = gauss(r);
		out.push(fnow + (fx1 - fnow) * t, mu(t) + sig(t) * g, 0, P(1, Math.min(1, Math.abs(g) / 2.4)));
	}
	const types = [2, 2, 3];
	const perPlane = Math.floor((latticeN * 0.82) / 3);
	const nodeN = Math.max(3, Math.floor((perPlane * 0.62) / (G * G)));
	for (let j = 0; j < 3; j++) {
		for (let gx = 0; gx < G; gx++)
			for (let gy = 0; gy < G; gy++) {
				const act = r();
				const [a, b] = node(gx, gy);
				for (let q = 0; q < nodeN; q++) out.push(...onPlane(j, a + gauss(r) * 0.005, b + gauss(r) * 0.005), P(types[j], act));
			}
		const h = side / 2;
		alongPolyline(
			[
				[-h, -h],
				[h, -h],
				[h, h],
				[-h, h],
				[-h, -h]
			],
			perPlane - nodeN * G * G,
			(a, b) => out.push(...onPlane(j, a, b), P(types[j], 0.1))
		);
	}
	// Sparse links between neighbouring planes (weights), as faint dotted lines.
	const linkBudget = latticeN - perPlane * 3;
	const links = 26;
	for (let l = 0; l < links; l++) {
		const j = l % 2;
		const [a0, b0] = node(Math.floor(r() * G), Math.floor(r() * G));
		const [a1, b1] = node(Math.floor(r() * G), Math.floor(r() * G));
		const p0 = onPlane(j, a0, b0),
			p1 = onPlane(j + 1, a1, b1);
		const n = Math.floor(linkBudget / links);
		for (let k = 0; k < n; k++) {
			const t = (k + 0.5) / n;
			out.push(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t, P(2, 0.2));
		}
	}
	{
		const h = side / 2;
		const fa = onPlane(0, -h, h),
			ba = onPlane(2, 0, h);
		note(4, fa[0], fa[1], fa[2], f.mobile ? 'B · target' : 'Building B · target model', 'a');
		note(4, ba[0], ba[1], ba[2], f.mobile ? 'A · source' : 'Building A · source model', 'a');
		note(4, fx1, mu(1), 0, f.mobile ? 'P10–P90' : 'Forecast · P10–P90', f.mobile ? 'l' : 'r');
		if (!f.mobile) {
			const mid = onPlane(1, 0, -h);
			note(4, mid[0], mid[1], mid[2], 'Transfer A → B', 'b', false);
		}
	}
	// Travellers sit on the back (source) plane; the shader carries them to the front plane.
	const xfer: [number, number, number] = [nrm[0] * 2 * gap, nrm[1] * 2 * gap, nrm[2] * 2 * gap];
	while (out.left) {
		const [a, b] = node(Math.floor(r() * G), Math.floor(r() * G));
		out.push(...onPlane(2, a, b), P(4, r()));
	}
	return { a: out.a, xfer };
}

// ---------------------------------------------------------------- L5: buildings and network
function networkLayout(N: number, f: Frame, r: Rng): Float32Array {
	const out = new Out(N);
	const W = f.W;
	const yb = f.mobile ? 0.34 : -0.4; // ground line
	const top = f.mobile ? 0.76 : -0.02;
	const xL = -W * 0.92,
		xR = W * (f.mobile ? 0.92 : 0.8);
	const hMax = top - yb;
	const specs = f.mobile
		? [
				[-0.72, 0.28, 0.55],
				[-0.34, 0.3, 0.95],
				[0.04, 0.26, 0.7],
				[0.4, 0.3, 0.82]
			]
		: [
				[-0.56, 0.15, 0.62],
				[-0.33, 0.18, 0.95],
				[-0.08, 0.13, 0.5],
				[0.18, 0.2, 0.82],
				[0.5, 0.17, 0.68]
			];
	const bld = specs.map(([c, w, h]) => ({ x0: (c - w / 2) * W, x1: (c + w / 2) * W, h: h * hMax }));
	const plant = { x: f.mobile ? 0.74 * W : -0.86 * W, y: f.mobile ? yb - 0.16 : yb - 0.24, r: f.mobile ? 0.07 : 0.085 };
	const header = f.mobile ? yb - 0.1 : yb - 0.14;
	const bhTop = f.mobile ? yb - 0.28 : yb - 0.36,
		bhBot = f.mobile ? 0.0 : -0.95;
	const counts = {
		outline: Math.floor(N * 0.27),
		window: Math.floor(N * 0.13),
		pv: Math.floor(N * 0.06),
		pipe: Math.floor(N * 0.3),
		plant: Math.floor(N * 0.07)
	};
	// Outlines (type 1).
	const per = Math.floor(counts.outline / bld.length);
	bld.forEach((b) =>
		alongPolyline(
			[
				[b.x0, yb],
				[b.x0, yb + b.h],
				[b.x1, yb + b.h],
				[b.x1, yb]
			],
			per,
			(x, y) => out.push(x, y, 0, P(1, 0.9))
		)
	);
	// Ground line, part of the outline set.
	alongPolyline(
		[
			[xL * 1.04, yb],
			[xR * 1.04, yb]
		],
		counts.outline - per * bld.length,
		(x, y) => out.push(x, y, 0, P(1, 0.95))
	);
	// Windows (type 5): small dots on a floor grid.
	const wper = Math.floor(counts.window / bld.length);
	bld.forEach((b) => {
		const floors = Math.max(3, Math.round(b.h / 0.06));
		const bays = Math.max(2, Math.round((b.x1 - b.x0) / 0.05));
		for (let i = 0; i < wper; i++) {
			const fl = Math.floor(r() * floors),
				bay = Math.floor(r() * bays);
			out.push(
				b.x0 + ((bay + 0.5) / bays) * (b.x1 - b.x0) + (r() - 0.5) * 0.01,
				yb + ((fl + 0.5) / floors) * b.h + (r() - 0.5) * 0.008,
				-0.02,
				P(5, r())
			);
		}
	});
	// Roof PV (type 3, a source): tilted strips on two roofs.
	[1, 3].forEach((bi, j) => {
		const b = bld[Math.min(bi, bld.length - 1)];
		const n = Math.floor(counts.pv / 2) + (j ? counts.pv % 2 : 0);
		for (let i = 0; i < n; i++) {
			const t = r();
			const row = Math.floor(r() * 3);
			const x0 = b.x0 + (b.x1 - b.x0) * (0.12 + row * 0.28);
			out.push(x0 + t * (b.x1 - b.x0) * 0.22, yb + b.h + 0.012 + t * 0.035, 0, P(3, 0.2));
		}
	});
	// Pipes (type 0): header + risers; parameter = distance from the plant, normalised.
	const paths: [number, number][][] = [];
	const hx0 = plant.x;
	bld.forEach((b) => {
		const xm = (b.x0 + b.x1) / 2;
		paths.push([
			[hx0, header],
			[xm, header],
			[xm, yb]
		]);
	});
	const lens = paths.map((p) => Math.abs(p[1][0] - p[0][0]) + Math.abs(p[2][1] - p[1][1]));
	const maxLen = Math.max(...lens);
	const totalLen = lens.reduce((a, b) => a + b, 0);
	paths.forEach((p, i) => {
		const n = Math.floor((counts.pipe * lens[i]) / totalLen);
		alongPolyline(p, n, (x, y, t) => out.push(x, y + (r() - 0.5) * 0.004, 0, P(0, (t * lens[i]) / maxLen)));
	});
	// Plant (type 3): a ring with a dense core.
	for (let i = 0; i < counts.plant; i++) {
		const a = r() * Math.PI * 2;
		const rr = r() < 0.7 ? plant.r : plant.r * Math.sqrt(r()) * 0.6;
		out.push(plant.x + Math.cos(a) * rr, plant.y + Math.sin(a) * rr, 0, P(3, 0));
	}
	note(5, plant.x, plant.y + plant.r, 0, 'Plant · heat pump', f.mobile ? 'l' : 'r');
	note(5, bld[1].x0 + (bld[1].x1 - bld[1].x0) * 0.4, yb + bld[1].h + 0.05, 0, 'PV', 'a', false);
	note(6, plant.x, plant.y + plant.r, 0, 'High exergy', f.mobile ? 'a' : 'r');
	const last = bld[bld.length - 1];
	note(6, (last.x0 + last.x1) / 2, header, 0, 'Low · end use', 'b');
	// Ground loop and boreholes (type 2) take the rest.
	const holes = f.mobile ? 6 : 9;
	const hxs = Array.from({ length: holes }, (_, i) =>
		f.mobile ? -W * 0.8 + (i / (holes - 1)) * W * 1.3 : -W * 0.9 + (i / (holes - 1)) * W * 0.62
	);
	const loopN = Math.floor(out.left * 0.22);
	alongPolyline(
		[
			[plant.x, plant.y - plant.r],
			[plant.x, bhTop],
			[hxs[0], bhTop],
			[hxs[holes - 1], bhTop]
		],
		loopN,
		(x, y, t) => out.push(x, y, 0, P(2, t * 0.3))
	);
	note(5, hxs[holes - 1], bhBot + 0.04, 0, 'Borehole field', f.mobile ? 'l' : 'r');
	let h = 0;
	while (out.left) {
		const x = hxs[h % holes];
		const t = r();
		out.push(x + (r() - 0.5) * 0.006, bhTop - t * (bhTop - bhBot), 0, P(2, 0.3 + t * 0.7));
		h++;
	}
	return out.a;
}

// ---------------------------------------------------------------- L6: the calm operating curve
function calmLayout(N: number, f: Frame, r: Rng): Float32Array {
	const out = new Out(N);
	const yc = f.mobile ? 0.34 : -0.42;
	const amp = f.mobile ? 0.09 : 0.11;
	const x0 = -f.W * 1.06,
		x1 = f.W * 1.06;
	const calm = (x: number) => yc + amp * (0.55 * Math.sin(x * 1.25 / Math.max(f.W, 0.6) + 0.3) + 0.25 * Math.sin(x * 3.1 + 1));
	const nCalm = Math.floor(N * 0.68);
	for (let i = 0; i < nCalm; i++) {
		const x = x0 + r() * (x1 - x0);
		out.push(x, calm(x) + gauss(r) * 0.006, 0, P(0, r()));
	}
	note(7, f.W * (f.mobile ? 0.3 : 0.55), calm(f.W * (f.mobile ? 0.3 : 0.55)), 0, 'Optimised', 'a');
	// The original, unruly operation behind it: one ragged line around the calm one.
	const nJ = out.left;
	const S = 260;
	const jag: number[] = [];
	let walk = 0;
	for (let i = 0; i < S; i++) {
		walk = walk * 0.82 + gauss(r) * 0.55;
		jag.push(walk + (i % 23 < 3 ? 1.6 : 0) * (r() < 0.6 ? 1 : -1));
	}
	for (let i = 0; i < nJ; i++) {
		const t = r();
		const x = x0 + t * (x1 - x0);
		const fi = t * (S - 1);
		const i0 = Math.floor(fi);
		const j = jag[i0] + (jag[Math.min(S - 1, i0 + 1)] - jag[i0]) * (fi - i0);
		out.push(x, calm(x) + j * amp * 1.1 + gauss(r) * 0.003, -0.2, P(1, r()));
	}
	{
		const x = -f.W * (f.mobile ? 0.5 : 0.62);
		note(7, x, calm(x) - amp * 1.6, 0, 'As operated', 'b', false);
	}
	return out.a;
}

/** Build all layouts for a viewport. `mobile` switches to portrait compositions. */
export function buildLayouts(N: number, W: number, mobile: boolean, seed = 7): LayoutSet & { xfer: [number, number, number] } {
	const frame: Frame = { W, mobile };
	NOTES = [];
	const r = mulberry32(seed);
	const ml = mlLayout(N, frame, r);
	const layouts = [
		wordLayout(N, frame, r),
		scatterLayout(N, frame, r),
		seriesLayout(N, frame, r),
		distLayout(N, frame, r),
		ml.a,
		networkLayout(N, frame, r),
		calmLayout(N, frame, r)
	];
	// Shuffle every layout except L1 (readout indices are fixed there) so points travel far.
	for (const i of [0, 2, 3, 4, 5, 6]) layouts[i] = shuffleInto(layouts[i], N, mulberry32(seed + i * 17));
	const notes = NOTES;
	NOTES = [];
	return { layouts, notes, N, frame, xfer: ml.xfer };
}

/** Project a world point to CSS pixels (camera at z = CAM_Z, half-height 1 at z = 0). */
export function project(x: number, y: number, z: number, vw: number, vh: number) {
	const k = CAM_Z / (CAM_Z - z);
	const W = vw / vh;
	return { sx: ((x * k) / W + 1) * 0.5 * vw, sy: (1 - y * k) * 0.5 * vh, k };
}
