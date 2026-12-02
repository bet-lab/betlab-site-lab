// Ground-source heat exchanger field for direction A: one slab of ground under a building with nine
// boreholes (U-tubes). The same model feeds the WebGL shader, the 2D fallback and the reticle readouts,
// so every number on screen comes from one place. All values are ILLUSTRATIVE, not lab measurements.
import { illustrative } from '#lib/content.js';

export const DEPTH_M = illustrative.boreholeDepthM; // 150 m
export const T_MEAN = illustrative.undisturbedGroundC; // 16.2 °C, mean of the undisturbed profile

/** Model constants (illustrative). Mirrored into GLSL by `glslModel()`. */
export const MODEL = {
	tTop: 15.0, // undisturbed ground at the surface, °C
	grad: 0.016, // °C per metre, so the 0–150 m mean is T_MEAN
	surfAmp: 7.0, // seasonal swing at the surface, °C
	damp: 12.0, // damping depth of the seasonal wave, m
	surfPeak: 0.6, // year phase of the warmest surface (early August)
	ampCool: 8.0, // ground warming at the pipe wall at peak cooling, °C
	ampHeat: 6.5, // ground cooling at the pipe wall at peak heating, °C
	loadPeak: 0.04, // year phase of peak heating demand (mid January)
	lag: 0.04 // ground lags the load by about half a month
} as const;

export const KIND = { top: 0, face: 1, edge: 2, shell: 3, pipe: 4, fringe: 5, mark: 6 } as const;
/** Glyph atlas slots (4×4). Negative values are resolved in the shader. */
export const GLYPH = {
	dot: 0,
	plus: 1,
	cross: 2,
	ring: 3,
	digit0: 4,
	minus: 14,
	fine: 15,
	heat: -1, // pick by local temperature anomaly
	digit: -2 // ones digit of the local temperature
} as const;

export type Layout = {
	name: 'desktop' | 'phone';
	W: number; // slab width (x)
	D: number; // slab depth (z)
	H: number; // slab height (y, downward), equals DEPTH_M
	bx: number; // borehole spacing along x
	bz: number; // borehole spacing along z
	footprint: [number, number]; // building footprint (x, z)
	buildingH: number; // ghost wall height above ground
	az: number; // camera azimuth (rad)
	el: number; // camera elevation (rad)
	fit: [number, number]; // fraction of the canvas the slab may fill (w, h)
	centerY: number; // where the slab centre sits in the canvas, 0 top .. 1 bottom
	glyphPx: number; // CSS px of one glyph sprite
	gapPx: number; // CSS px between lattice glyphs
	fringe: [number, number]; // how far the ground trail runs past the slab (x, z)
	shells: number; // nested glyph shells per thermal column
	shellGain: number; // column brightness; lower where columns overlap more on screen
};

// Azimuth: at tan(az) = bx / (3·bz) the nine columns land evenly spaced on screen but the block
// looks flat; at ~0.6 two pairs of columns fuse. 0.47 keeps all nine distinct with axonometric depth.
export const DESKTOP: Layout = {
	name: 'desktop',
	W: 15,
	D: 8,
	H: 5,
	bx: 2.9,
	bz: 2.4,
	footprint: [10.6, 6.6],
	buildingH: 1.25,
	az: 0.47,
	el: 0.36,
	fit: [0.62, 0.8],
	centerY: 0.45,
	glyphPx: 11,
	gapPx: 8.5,
	fringe: [6.5, 3.4],
	shells: 4,
	shellGain: 1
};

export const PHONE: Layout = {
	name: 'phone',
	W: 10,
	D: 7.2,
	H: 5.4,
	bx: 2.7,
	bz: 2.2,
	footprint: [7.8, 5.9],
	buildingH: 1.05,
	az: 0.47,
	el: 0.42,
	fit: [0.9, 0.84],
	centerY: 0.43,
	glyphPx: 8.5,
	gapPx: 6.6,
	fringe: [3.2, 2.2],
	shells: 3,
	shellGain: 0.62
};

export type Borehole = { id: string; x: number; z: number };

export function boreholes(l: Layout): Borehole[] {
	const out: Borehole[] = [];
	let n = 1;
	for (let j = -1; j <= 1; j++)
		for (let i = -1; i <= 1; i++)
			out.push({ id: `BH-${String(n++).padStart(2, '0')}`, x: i * l.bx, z: j * l.bz });
	return out;
}

const TAU = Math.PI * 2;
const fract = (v: number) => v - Math.floor(v);

/** Building load, -1 = peak heating (ground gives heat), +1 = peak cooling (ground takes heat). */
export function loadSignal(phase: number): number {
	return -Math.cos(TAU * (phase - MODEL.loadPeak));
}
/** What the ground feels: the load, half a month late. */
export function groundLoad(phase: number): number {
	return loadSignal(phase - MODEL.lag);
}
/** Width of the thermal column around each borehole; it spreads while the load lasts. */
export function columnSigma(L: number): number {
	return 0.4 + 0.42 * Math.abs(L);
}

export function groundT(r: number, dn: number, phase: number, L: number, sigma: number): number {
	const dm = dn * DEPTH_M;
	const base = MODEL.tTop + MODEL.grad * dm;
	const surf =
		MODEL.surfAmp * Math.exp(-dm / MODEL.damp) * Math.cos(TAU * (phase - MODEL.surfPeak) - dm / MODEL.damp);
	const amp = L > 0 ? MODEL.ampCool : MODEL.ampHeat;
	const g = (0.35 + 0.65 * smooth(0, 0.08, dn)) * (1 - 0.15 * dn);
	return base + surf + amp * L * Math.exp(-(r * r) / (sigma * sigma)) * g;
}

export function fluidT(leg: number, dn: number, L: number): number {
	const base = MODEL.tTop + MODEL.grad * dn * DEPTH_M;
	const amp = L > 0 ? MODEL.ampCool : MODEL.ampHeat;
	return base + L * amp * (1.25 + 0.15 * leg * (1 - dn));
}

function smooth(a: number, b: number, x: number) {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
}

/** Temperature anomaly → colour, the data colour map (cold → neutral → warm → hot). */
export const COLORS = {
	cold: [0x6f / 255, 0x9b / 255, 0xff / 255],
	neutral: [0.54, 0.59, 0.64],
	warm: [0xff / 255, 0xb5 / 255, 0x47 / 255],
	hot: [0xff / 255, 0x6a / 255, 0x3d / 255],
	mark: [0xe2 / 255, 0xe6 / 255, 0xe9 / 255]
} as const;

export function tempColor(dT: number): [number, number, number] {
	const mix = (a: readonly number[], b: readonly number[], t: number) =>
		[0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as [number, number, number];
	if (dT < 0) return mix(COLORS.neutral, COLORS.cold, smooth(0, 6, -dT));
	if (dT < 6) return mix(COLORS.neutral, COLORS.warm, smooth(0, 6, dT));
	return mix(COLORS.warm, COLORS.hot, smooth(6, 11, dT));
}

export type Regime = 'heating' | 'cooling' | 'shoulder';
export type SeasonState = { month: number; regime: Regime };

export function seasonAt(phase: number): SeasonState {
	const L = loadSignal(phase);
	return {
		month: Math.floor(fract(phase) * 12) % 12,
		regime: L < -0.3 ? 'heating' : L > 0.3 ? 'cooling' : 'shoulder'
	};
}

/** Where a reticle's label sits: side (+1 right, -1 left), vertical offset and leader length, px. */
export type TagPlacement = { side: 1 | -1; dy: number; len: number };

/** Reticles that drift over the field and read the model (Hume-style instrument marks). */
export type ReticleSpec = {
	id: string;
	wideOnly: boolean;
	/** Where the reticle sits at time `s` (seconds): a point near a borehole or in open ground. */
	at: (s: number, l: Layout) => { x: number; z: number; r: number; dn: number };
	label: string;
	tag: Record<Layout['name'], TagPlacement>;
};

const wave = (s: number, period: number, offset = 0) => 0.5 - 0.5 * Math.cos(TAU * (s / period + offset));

export const RETICLES: ReticleSpec[] = [
	{
		id: 'BH-05',
		wideOnly: false,
		label: 'BH-05',
		at: (s) => {
			const r = 0.14;
			const dn = 0.26 + 0.52 * wave(s, 15, 0.5);
			return { x: r * 0.7, z: r * 0.7, r, dn };
		},
		tag: { desktop: { side: 1, dy: 40, len: 64 }, phone: { side: -1, dy: 30, len: 38 } }
	},
	{
		id: 'BH-03',
		wideOnly: false,
		label: 'BH-03',
		at: (s, l) => {
			const r = 0.18 + 0.75 * wave(s, 11, 0.15);
			const a = -0.5;
			return { x: l.bx + r * Math.cos(a), z: -l.bz + r * Math.sin(a), r, dn: 0.4 };
		},
		tag: { desktop: { side: 1, dy: -34, len: 60 }, phone: { side: -1, dy: -42, len: 52 } }
	},
	{
		id: 'FAR',
		wideOnly: true,
		label: 'FAR FIELD',
		at: (s, l) => {
			const dn = 0.04 + 0.5 * wave(s, 19, 0.3);
			return { x: -l.W / 2 + 1.0, z: l.D / 2 - 0.2, r: 9, dn };
		},
		tag: { desktop: { side: -1, dy: 0, len: 48 }, phone: { side: -1, dy: 0, len: 40 } }
	}
];

export function formatReading(label: string, dn: number, T: number, compact = false): string {
	const dm = Math.round((dn * DEPTH_M) / 5) * 5;
	return compact
		? `${label} −${dm} M ${T.toFixed(1)} °C`
		: `${label} · −${dm} M · ${T.toFixed(1)} °C`;
}

// ---------------------------------------------------------------------------------------------
// Point cloud

export type Field = {
	count: number;
	position: Float32Array; // xyz
	info: Float32Array; // r (or pipe leg), dn, kind, seed
	glyph: Float32Array; // glyph slot, base alpha
	halo: { count: number; position: Float32Array; info: Float32Array; glyph: Float32Array };
	lines: Float32Array; // building outline segments (xyz pairs)
	ghost: Float32Array; // ghost building walls (xyz pairs)
};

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

/**
 * Build the glyph lattice. `s` is the lattice step in scene units, chosen so glyphs sit about
 * `gapPx` apart on screen. `right` is the camera's right vector (x, z) so the two legs of each
 * U-tube separate on screen.
 */
export function buildField(l: Layout, s: number, right: [number, number]): Field {
	const rnd = mulberry32(20261203);
	const P: number[] = [];
	const I: number[] = [];
	const G: number[] = [];
	const HP: number[] = [];
	const HI: number[] = [];
	const HG: number[] = [];
	const bores = boreholes(l);
	const { W, D, H } = l;
	const nearest = (x: number, z: number) => {
		let m = Infinity;
		for (const b of bores) m = Math.min(m, Math.hypot(x - b.x, z - b.z));
		return m;
	};
	const push = (x: number, y: number, z: number, r: number, kind: number, glyph: number, alpha: number) => {
		P.push(x, y, z);
		I.push(r, Math.min(1, Math.max(0, -y / H)), kind, rnd());
		G.push(glyph, alpha);
	};
	const halo = (x: number, y: number, z: number, r: number, kind: number, gain: number) => {
		HP.push(x, y, z);
		HI.push(r, Math.min(1, Math.max(0, -y / H)), kind, rnd());
		HG.push(GLYPH.dot, gain);
	};
	const steps = (len: number, step: number) => Math.max(1, Math.round(len / step));

	// 1. Ground surface (top face): a survey lattice, a plus every fifth crossing.
	const nx = steps(W, s);
	const nz = steps(D, s);
	for (let i = 0; i <= nx; i++)
		for (let j = 0; j <= nz; j++) {
			if (i === 0 || j === 0 || i === nx || j === nz) continue; // edges drawn separately
			const x = -W / 2 + (i * W) / nx;
			const z = -D / 2 + (j * D) / nz;
			const survey = i % 5 === 0 && j % 5 === 0;
			push(x, 0, z, nearest(x, z), KIND.top, survey ? GLYPH.plus : GLYPH.dot, survey ? 0.4 : 0.22);
		}

	// 2. Trail: the ground keeps going past the slab and fades into the dark, longer along x.
	const [ex, ez] = l.fringe;
	const fs = s * 1.3;
	for (let x = -W / 2 - ex; x <= W / 2 + ex; x += fs)
		for (let z = -D / 2 - ez; z <= D / 2 + ez; z += fs) {
			const ox = Math.max(0, Math.abs(x) - W / 2);
			const oz = Math.max(0, Math.abs(z) - D / 2);
			if (ox === 0 && oz === 0) continue;
			const d = Math.hypot(ox / ex, oz / ez); // 0 at the slab edge, 1 at the trail end
			if (rnd() > Math.exp(-d * 2.6)) continue;
			push(x, 0, z, 99, KIND.fringe, GLYPH.fine, 0.2 * Math.exp(-d * 2.2));
		}

	// 3. Cut faces. Front (+z) and right (+x) face the camera; back and left are sparse ghosts.
	const ny = steps(H, s);
	const face = (
		count: number,
		at: (u: number) => [number, number],
		near: boolean
	) => {
		for (let u = 1; u < count; u++)
			for (let k = 1; k <= ny; k++) {
				if (!near && (u % 2 === 1 || k % 2 === 1)) continue;
				const [x, z] = at(u / count);
				const y = -(k * H) / ny;
				const survey = near && u % 5 === 0 && k % 5 === 0;
				const dn = k / ny;
				const alpha = (near ? (survey ? 0.42 : 0.26) : 0.08) * (1 - 0.3 * dn);
				push(x, y, z, nearest(x, z), KIND.face, survey ? GLYPH.plus : GLYPH.dot, alpha);
			}
	};
	face(nx, (u) => [-W / 2 + u * W, D / 2], true);
	face(nz, (u) => [W / 2, -D / 2 + u * D], true);
	face(nx, (u) => [-W / 2 + u * W, -D / 2], false);
	face(nz, (u) => [-W / 2, -D / 2 + u * D], false);

	// 4. Edges: lit near edges, dim far ones. The near vertical edge carries a depth ruler.
	const edge = (a: [number, number, number], b: [number, number, number], alpha: number, ruler = false) => {
		const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
		const n = steps(len, s * 0.5);
		for (let i = 0; i <= n; i++) {
			const t = i / n;
			const x = a[0] + (b[0] - a[0]) * t;
			const y = a[1] + (b[1] - a[1]) * t;
			const z = a[2] + (b[2] - a[2]) * t;
			const tick = ruler && i % Math.max(1, Math.round(n / 5)) === 0;
			push(x, y, z, nearest(x, z), KIND.edge, tick ? GLYPH.plus : GLYPH.dot, tick ? 1 : alpha);
		}
	};
	const w = W / 2;
	const d = D / 2;
	edge([-w, 0, d], [w, 0, d], 0.78);
	edge([w, 0, -d], [w, 0, d], 0.78);
	edge([-w, 0, -d], [w, 0, -d], 0.36);
	edge([-w, 0, -d], [-w, 0, d], 0.42);
	edge([w, 0, d], [w, -H, d], 0.62, true);
	edge([-w, 0, d], [-w, -H, d], 0.4);
	edge([w, 0, -d], [w, -H, -d], 0.36);
	edge([-w, 0, -d], [-w, -H, -d], 0.14);
	edge([-w, -H, d], [w, -H, d], 0.32);
	edge([w, -H, -d], [w, -H, d], 0.3);
	edge([-w, -H, -d], [w, -H, -d], 0.1);
	edge([-w, -H, -d], [-w, -H, d], 0.12);

	// 5. Thermal columns: nested shells around each borehole, alpha follows the local anomaly.
	const radii = [0.2, 0.42, 0.66, 0.92].slice(0, l.shells);
	const shellAlpha = [0.82, 0.62, 0.45, 0.3];
	const sy = s * 0.85;
	const layers = steps(H * 0.95, sy);
	bores.forEach((b, bi) => {
		for (let k = 0; k <= layers; k++) {
			const y = -H * 0.03 - (k * H * 0.95) / layers;
			radii.forEach((rr, ri) => {
				const n = Math.max(6, Math.round((TAU * rr) / (s * 1.05)));
				const off = ((k % 2) * 0.5 * TAU) / n + bi * 0.37;
				for (let m = 0; m < n; m++) {
					const th = off + (m * TAU) / n;
					const x = b.x + rr * Math.cos(th);
					const z = b.z + rr * Math.sin(th);
					const glyph = ri < 2 && rnd() < 0.05 ? GLYPH.digit : GLYPH.heat;
					push(x, y, z, rr, KIND.shell, glyph, shellAlpha[ri] * l.shellGain);
					if (ri === 0 && (k + m) % 2 === 0) halo(x, y, z, rr, KIND.shell, l.shellGain);
				}
			});
		}
	});

	// 6. U-tubes: two legs per borehole, split along the camera's right vector, joined at the toe.
	const leg = 0.085;
	const py = s * 0.34;
	const pn = steps(H * 0.97, py);
	for (const b of bores) {
		for (const sign of [-1, 1]) {
			for (let k = 0; k <= pn; k++) {
				const y = -H * 0.005 - (k * H * 0.97) / pn;
				const x = b.x + sign * leg * right[0];
				const z = b.z + sign * leg * right[1];
				push(x, y, z, sign, KIND.pipe, GLYPH.dot, 0.82);
				if (k % 3 === 0) halo(x, y, z, sign, KIND.pipe, l.shellGain);
			}
		}
		for (let a = 1; a < 6; a++) {
			const th = Math.PI * (a / 6);
			const x = b.x - Math.cos(th) * leg * right[0];
			const z = b.z - Math.cos(th) * leg * right[1];
			push(x, -H * 0.975 - Math.sin(th) * leg, z, 0, KIND.pipe, GLYPH.dot, 0.82);
		}
		// Borehole head at the surface.
		push(b.x, 0, b.z, 0, KIND.mark, GLYPH.ring, 0.95);
	}

	// Building outline on the ground and a faint ghost of its walls.
	const [fx, fz] = l.footprint.map((v) => v / 2);
	const rect = (y: number) => [
		-fx, y, -fz, fx, y, -fz,
		fx, y, -fz, fx, y, fz,
		fx, y, fz, -fx, y, fz,
		-fx, y, fz, -fx, y, -fz
	];
	const lines = rect(0.001);
	const hB = l.buildingH;
	const ghost = [
		...rect(hB),
		-fx, 0, -fz, -fx, hB, -fz,
		fx, 0, -fz, fx, hB, -fz,
		fx, 0, fz, fx, hB, fz,
		-fx, 0, fz, -fx, hB, fz
	];
	for (const [x, z] of [
		[-fx, -fz],
		[fx, -fz],
		[fx, fz],
		[-fx, fz]
	])
		push(x, 0, z, 99, KIND.mark, GLYPH.plus, 0.9);

	return {
		count: P.length / 3,
		position: new Float32Array(P),
		info: new Float32Array(I),
		glyph: new Float32Array(G),
		halo: {
			count: HP.length / 3,
			position: new Float32Array(HP),
			info: new Float32Array(HI),
			glyph: new Float32Array(HG)
		},
		lines: new Float32Array(lines),
		ghost: new Float32Array(ghost)
	};
}

/** The model as GLSL, so the shader and the readouts cannot drift apart. */
export function glslModel(): string {
	const f = (v: number) => (Number.isInteger(v) ? `${v}.0` : `${v}`);
	return `
const float TAU = 6.28318530718;
const float DEPTH_M = ${f(DEPTH_M)};
const float T_MEAN = ${f(T_MEAN)};
const float T_TOP = ${f(MODEL.tTop)};
const float GRAD = ${f(MODEL.grad)};
const float SURF_AMP = ${f(MODEL.surfAmp)};
const float DAMP = ${f(MODEL.damp)};
const float SURF_PEAK = ${f(MODEL.surfPeak)};
const float AMP_COOL = ${f(MODEL.ampCool)};
const float AMP_HEAT = ${f(MODEL.ampHeat)};
const vec3 C_COLD = vec3(${COLORS.cold.map(f).join(', ')});
const vec3 C_NEU = vec3(${COLORS.neutral.map(f).join(', ')});
const vec3 C_WARM = vec3(${COLORS.warm.map(f).join(', ')});
const vec3 C_HOT = vec3(${COLORS.hot.map(f).join(', ')});
const vec3 C_MARK = vec3(${COLORS.mark.map(f).join(', ')});
float groundT(float r, float dn, float phase, float L, float sigma) {
  float dm = dn * DEPTH_M;
  float base = T_TOP + GRAD * dm;
  float surf = SURF_AMP * exp(-dm / DAMP) * cos(TAU * (phase - SURF_PEAK) - dm / DAMP);
  float amp = L > 0.0 ? AMP_COOL : AMP_HEAT;
  float g = (0.35 + 0.65 * smoothstep(0.0, 0.08, dn)) * (1.0 - 0.15 * dn);
  return base + surf + amp * L * exp(-(r * r) / (sigma * sigma)) * g;
}
float fluidT(float leg, float dn, float L) {
  float base = T_TOP + GRAD * dn * DEPTH_M;
  float amp = L > 0.0 ? AMP_COOL : AMP_HEAT;
  return base + L * amp * (1.25 + 0.15 * leg * (1.0 - dn));
}
vec3 tempColor(float d) {
  if (d < 0.0) return mix(C_NEU, C_COLD, smoothstep(0.0, 6.0, -d));
  if (d < 6.0) return mix(C_NEU, C_WARM, smoothstep(0.0, 6.0, d));
  return mix(C_WARM, C_HOT, smoothstep(6.0, 11.0, d));
}
`;
}
