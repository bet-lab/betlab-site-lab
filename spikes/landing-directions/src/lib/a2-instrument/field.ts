// City district for direction A2: a few hundred buildings built from glyphs on a 24-hour dial.
// One idea: a day of energy sweeps across the district. A beam turns once per day; the buildings it
// has just passed glow with their (synthetic) load and fade like phosphor behind it.
// The same model feeds the WebGL shader, the 2D fallback and the reticle readout. All ILLUSTRATIVE.

export const KIND = { ground: 0, facade: 1, edge: 2, roof: 3, pv: 4, beam: 5, ring: 6 } as const;

/** Glyph atlas slots (4×4): 0 dot · 1 plus · 2 cross · 3 ring · 4–13 digits · 14 minus · 15 fine dot. */
export const GLYPH = { dot: 0, plus: 1, cross: 2, ring: 3, minus: 14, fine: 15 } as const;

/** Building use; each has its own daily load shape. */
export const USES = ['office', 'residential', 'school', 'hospital', 'retail'] as const;

/** Part of the day behind the beam that still glows (afterglow). */
export const TRAIL = 0.5;

export type Layout = {
	name: 'desktop' | 'phone';
	R: number; // district radius
	block: number;
	street: number;
	maxH: number; // tallest tower
	az: number; // camera azimuth (rad)
	el: number; // camera elevation (rad)
	fit: [number, number]; // fraction of the canvas the district may fill (w, h)
	centerY: number; // where the district centre sits, 0 top .. 1 bottom
	glyphPx: number;
	gapPx: number;
	dialK: number; // dial radius as a multiple of R
};

export const DESKTOP: Layout = {
	name: 'desktop',
	R: 9.8,
	block: 1.5,
	street: 0.4,
	maxH: 4.6,
	az: 0.72,
	el: 0.54,
	fit: [0.66, 0.82],
	centerY: 0.44,
	glyphPx: 9.5,
	gapPx: 7,
	dialK: 1.13
};

export const PHONE: Layout = {
	name: 'phone',
	R: 6.4,
	block: 1.6,
	street: 0.42,
	maxH: 4.8,
	az: 0.72,
	el: 0.66,
	fit: [1.14, 0.94], // the dial may run past the phone edges; the canvas mask fades it
	centerY: 0.45,
	glyphPx: 7.5,
	gapPx: 6,
	dialK: 1.08
};

export type Building = {
	id: string;
	x: number;
	z: number;
	w: number;
	d: number;
	h: number;
	use: number;
	peakKW: number;
	u: number; // dial position 0..1 (hour / 24)
	pv: boolean;
};

const TAU = Math.PI * 2;
const fract = (v: number) => v - Math.floor(v);
const smooth = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};
const bumpH = (h: number, c: number, w: number) => {
	let d = Math.abs(h - c);
	d = Math.min(d, 24 - d);
	return Math.exp(-(d * d) / (w * w));
};
const win = (h: number, on0: number, on1: number, off0: number, off1: number) =>
	smooth(on0, on1, h) * (1 - smooth(off0, off1, h));

/** Normalised daily load shape (0..1) of a building use at hour h. Illustrative. */
export function loadProfile(use: number, hour: number): number {
	const h = ((hour % 24) + 24) % 24;
	let v: number;
	if (use === 0) v = 0.14 + 0.86 * win(h, 6.5, 9, 17.5, 20);
	else if (use === 1) v = 0.22 + 0.38 * bumpH(h, 7.5, 1.3) + 0.7 * bumpH(h, 20, 2.3);
	else if (use === 2) v = 0.1 + 0.9 * win(h, 7.5, 9, 15, 17);
	else if (use === 3) v = 0.62 + 0.28 * bumpH(h, 11, 4);
	else v = 0.14 + 0.82 * win(h, 9.5, 11, 20.5, 22);
	return Math.min(1, v);
}

export function solar(hour: number): number {
	const h = ((hour % 24) + 24) % 24;
	return Math.max(0, Math.sin((Math.PI * (h - 6)) / 13));
}

/** Dial angle of a ground point; 00 h sits at the far side of the district (top of the screen). */
export function dialU(x: number, z: number, az: number): number {
	return fract((Math.atan2(x, -z) + az) / TAU);
}

export function loadKW(b: Building, hour: number): number {
	return b.peakKW * loadProfile(b.use, hour);
}

export function formatHour(hour: number): string {
	const h = ((hour % 24) + 24) % 24;
	const hh = Math.floor(h);
	const mm = Math.floor((h - hh) * 6) * 10;
	return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatReading(b: Building, hour: number, compact: boolean): string {
	const kw = `${Math.round(loadKW(b, hour))} KW`;
	return compact ? `BLDG ${b.id} · ${kw}` : `BLDG ${b.id} · ${USES[b.use].toUpperCase()} · ${kw}`;
}

// ---------------------------------------------------------------------------------------------
// Point cloud

export type Field = {
	count: number;
	position: Float32Array; // xyz
	bldg: Float32Array; // u, use, peak, seed
	look: Float32Array; // kind, glyph, base alpha, param
	order: Float32Array; // entry order 0..1
	halo: { count: number; position: Float32Array; bldg: Float32Array; look: Float32Array; order: Float32Array };
	buildings: Building[];
	/** Point range of each building, for painter's order in the 2D fallback. */
	ranges: [number, number][];
	dialR: number;
	beamR: number;
	/** Points before this index are ground layers (drawn first in the 2D fallback). */
	groundEnd: number;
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

export function buildField(l: Layout, s: number): Field {
	const rnd = mulberry32(20261203);
	const P: number[] = [];
	const B: number[] = [];
	const K: number[] = [];
	const O: number[] = [];
	const HP: number[] = [];
	const HB: number[] = [];
	const HK: number[] = [];
	const HO: number[] = [];
	const push = (
		x: number,
		y: number,
		z: number,
		u: number,
		use: number,
		peak: number,
		kind: number,
		glyph: number,
		alpha: number,
		param: number,
		order: number,
		halo = false
	) => {
		const seed = rnd();
		const ord = Math.min(1, Math.max(0, order));
		P.push(x, y, z);
		B.push(u, use, peak, seed);
		K.push(kind, glyph, alpha, param);
		O.push(ord);
		if (halo) {
			HP.push(x, y, z);
			HB.push(u, use, peak, seed);
			HK.push(kind, glyph, alpha, param);
			HO.push(ord);
		}
	};
	const U = (x: number, z: number) => dialU(x, z, l.az);
	const cell = l.block + l.street;
	const R = l.R;
	const dialR = R * l.dialK;
	const beamR = dialR + 0.4;

	// --- Blocks and lots.
	type Lot = { x: number; z: number; w: number; d: number; dist: number };
	const lots: Lot[] = [];
	const n = Math.ceil((R * 1.3) / cell);
	for (let i = -n; i <= n; i++)
		for (let j = -n; j <= n; j++) {
			const cx = i * cell;
			const cz = j * cell;
			const ang = Math.atan2(cz, cx);
			const rim = R * (1 + 0.12 * Math.sin(ang * 3 + 1.3) + 0.06 * Math.sin(ang * 7));
			const dist = Math.hypot(cx, cz) / rim;
			if (dist > 1.18) continue;
			if (dist > 0.92 && rnd() > Math.exp(-(dist - 0.92) * 9)) continue; // the edge thins out
			if (dist > 0.18 && rnd() < 0.07) continue; // a park
			const r = rnd();
			let parts: [number, number][];
			if (dist < 0.3) parts = r < 0.55 ? [[0, 0]] : [[-1, 0], [1, 0]];
			else if (r < 0.15) parts = [[0, 0]];
			else if (r < 0.45) parts = [[0, -1], [0, 1]];
			else parts = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
			const nx = parts.some(([a]) => a !== 0) ? 2 : 1;
			const nz = parts.some(([, b]) => b !== 0) ? 2 : 1;
			const lw = l.block / nx;
			const ld = l.block / nz;
			for (const [a, b] of parts) lots.push({ x: cx + (a * lw) / 2, z: cz + (b * ld) / 2, w: lw, d: ld, dist });
		}

	const pick = (p: number, table: [number, number][]) => {
		let acc = 0;
		for (const [use, w] of table) if (p < (acc += w)) return use;
		return table[table.length - 1][0];
	};
	const buildings: Building[] = [];
	for (const lot of lots) {
		const setback = 0.11 + rnd() * 0.05;
		let w = lot.w - setback * 2;
		let d = lot.d - setback * 2;
		const core = Math.exp(-((lot.dist / 0.4) ** 2));
		let h = 0.22 + l.maxH * core * (0.4 + 0.6 * rnd() ** 1.4) + 0.5 * rnd() * (1 - Math.min(1, lot.dist));
		if (core > 0.5 && rnd() < 0.5) {
			w *= 0.72; // slim towers in the core
			d *= 0.72;
			h *= 1.12;
		}
		if (lot.dist > 1) h = Math.min(h, 0.45);
		const p = rnd();
		const use =
			lot.dist < 0.3
				? pick(p, [[0, 0.6], [4, 0.25], [3, 0.08], [1, 0.07]])
				: lot.dist < 0.65
					? pick(p, [[1, 0.5], [0, 0.2], [4, 0.15], [2, 0.1], [3, 0.05]])
					: pick(p, [[1, 0.8], [2, 0.15], [4, 0.05]]);
		if (use === 2) h = Math.min(h, 0.7);
		const peak = Math.min(1, (w * d * h) / 6);
		buildings.push({
			id: '',
			x: lot.x,
			z: lot.z,
			w,
			d,
			h,
			use,
			peakKW: Math.round(60 + 1500 * Math.sqrt(peak)),
			u: U(lot.x, lot.z),
			pv: h < 1.6 && w * d > 0.35 && rnd() < 0.45
		});
	}
	// Stable four-digit ids in reading order (back to front, left to right).
	buildings
		.slice()
		.sort((a, b) => a.z - b.z || a.x - b.x)
		.forEach((b, i) => (b.id = String(i + 1).padStart(4, '0')));

	// --- 1. Ground lattice, fading past the rim.
	const gs = s * 1.6;
	for (let x = -R * 1.35; x <= R * 1.35; x += gs)
		for (let z = -R * 1.35; z <= R * 1.35; z += gs) {
			const r = Math.hypot(x, z);
			if (r > dialR * 1.04) continue;
			const fade = r < R ? 1 : Math.exp(-(((r - R) / (R * 0.2)) ** 2));
			if (rnd() > 0.35 + 0.65 * fade) continue;
			push(x, 0, z, U(x, z), 0, 0, KIND.ground, GLYPH.fine, 0.15 * fade + 0.035, 0, (r / dialR) * 0.3);
		}

	// --- 2. Dial: a dotted ring and 24 small hour ticks (every sixth a plus).
	const ringN = Math.round((TAU * dialR) / (s * 0.9));
	for (let i = 0; i < ringN; i++) {
		const th = (i / ringN) * TAU - l.az;
		push(Math.sin(th) * dialR, 0, -Math.cos(th) * dialR, i / ringN, 0, 0, KIND.ring, GLYPH.dot, 0.26, 0, 0.75);
	}
	for (let hh = 0; hh < 24; hh++) {
		const th = (hh / 24) * TAU - l.az;
		const major = hh % 6 === 0;
		const len = major ? 0.6 : 0.28;
		for (let r = dialR + 0.14; r <= dialR + len; r += s * 0.6)
			push(Math.sin(th) * r, 0, -Math.cos(th) * r, hh / 24, 0, 0, KIND.ring, major ? GLYPH.plus : GLYPH.dot, major ? 0.62 : 0.36, 0, 0.8);
	}

	// --- 3. Beam: one radial line; its angle is set in the shader from the hour.
	let bi = 0;
	for (let r = 0.3; r <= beamR; r += s * 0.42, bi++)
		push(0, 0.03, 0, 0, 0, 0, KIND.beam, GLYPH.dot, 0.9 * (0.4 + 0.6 * (1 - r / beamR)), r, 0.9, bi % 4 === 0);
	const groundEnd = P.length / 3;

	// --- 4. Buildings: window lattice on the two faces toward the camera, edges, roof, rooftop PV.
	const camX = Math.sin(l.az) >= 0 ? 1 : -1;
	const camZ = Math.cos(l.az) >= 0 ? 1 : -1;
	const ranges: [number, number][] = [];
	for (const b of buildings) {
		const start = P.length / 3;
		const hw = b.w / 2;
		const hd = b.d / 2;
		const ny = Math.max(1, Math.round(b.h / s));
		const dist = Math.hypot(b.x, b.z) / R;
		const fadeA = dist > 1 ? Math.exp(-(dist - 1) * 6) : 1;
		const peak = Math.min(1, (b.w * b.d * b.h) / 6);
		const o = (y: number) => 0.15 + 0.55 * (y / l.maxH) + 0.15 * Math.min(1, dist) + 0.08 * rnd();
		const pt = (x: number, y: number, z: number, kind: number, glyph: number, alpha: number, halo = false) =>
			push(x, y, z, b.u, b.use, peak, kind, glyph, alpha * fadeA, y / l.maxH, o(y), halo);
		const face = (len: number, at: (t: number) => [number, number]) => {
			const nx = Math.max(1, Math.round(len / s));
			for (let i = 0; i < nx; i++)
				for (let k = 1; k <= ny; k++) {
					const [x, z] = at((i + 0.5) / nx);
					const y = (k - 0.35) * (b.h / ny);
					pt(x, y, z, KIND.facade, rnd() < 0.14 ? GLYPH.plus : GLYPH.dot, 0.5, b.h > 1.6 && (i + k) % 3 === 0);
				}
		};
		face(b.w, (t) => [b.x - hw + t * b.w, b.z + camZ * (hd + 0.012)]);
		face(b.d, (t) => [b.x + camX * (hw + 0.012), b.z - hd + t * b.d]);
		for (const [ex, ez] of [
			[camX, camZ],
			[-camX, camZ],
			[camX, -camZ]
		]) {
			const m = Math.max(1, Math.round(b.h / (s * 0.5)));
			const near = ex === camX && ez === camZ;
			for (let k = 0; k <= m; k++)
				pt(b.x + ex * (hw + 0.012), (k / m) * b.h, b.z + ez * (hd + 0.012), KIND.edge, GLYPH.dot, near ? 0.85 : 0.55);
		}
		const roofY = b.h + 0.01;
		const per = 2 * (b.w + b.d);
		const m = Math.max(4, Math.round(per / (s * 0.5)));
		for (let k = 0; k < m; k++) {
			let t = (k / m) * per;
			let x: number;
			let z: number;
			if (t < b.w) [x, z] = [b.x - hw + t, b.z - hd];
			else if ((t -= b.w) < b.d) [x, z] = [b.x + hw, b.z - hd + t];
			else if ((t -= b.d) < b.w) [x, z] = [b.x + hw - t, b.z + hd];
			else [x, z] = [b.x - hw, b.z + hd - (t - b.w)];
			pt(x, roofY, z, KIND.edge, GLYPH.dot, 0.7);
		}
		const rs = b.pv ? s * 0.95 : s * 1.9;
		for (let x = b.x - hw + rs * 0.7; x < b.x + hw - rs * 0.4; x += rs)
			for (let z = b.z - hd + rs * 0.7; z < b.z + hd - rs * 0.4; z += rs)
				pt(x, roofY, z, b.pv ? KIND.pv : KIND.roof, b.pv ? GLYPH.cross : GLYPH.fine, b.pv ? 0.7 : 0.35);
		ranges.push([start, P.length / 3]);
	}

	return {
		count: P.length / 3,
		position: new Float32Array(P),
		bldg: new Float32Array(B),
		look: new Float32Array(K),
		order: new Float32Array(O),
		halo: {
			count: HP.length / 3,
			position: new Float32Array(HP),
			bldg: new Float32Array(HB),
			look: new Float32Array(HK),
			order: new Float32Array(HO)
		},
		buildings,
		ranges,
		dialR,
		beamR,
		groundEnd
	};
}

// ---------------------------------------------------------------------------------------------
// Colours and the per-point look, shared by GLSL (glslModel) and the 2D fallback (lookAt).

export const COLORS = {
	neutral: [0.5, 0.56, 0.62],
	warm: [0xff / 255, 0xb5 / 255, 0x47 / 255],
	hot: [0xff / 255, 0x6a / 255, 0x3d / 255],
	mark: [0xe2 / 255, 0xe6 / 255, 0xe9 / 255],
	pv: [0.95, 0.88, 0.72]
} as const;

type RGB = [number, number, number];
const mix3 = (a: readonly number[], b: readonly number[], t: number): RGB =>
	[0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;

export function loadColor(v: number): RGB {
	return v < 0.6
		? mix3(COLORS.neutral, COLORS.warm, smooth(0.08, 0.6, v))
		: mix3(COLORS.warm, COLORS.hot, 0.55 * smooth(0.6, 1, v));
}

/** How lit a point is: afterglow behind the beam and a short flash where the beam is. */
export function sweep(u: number, hour: number): { glow: number; flash: number } {
	const since = fract(hour / 24 - u);
	return {
		glow: since < TRAIL ? Math.pow(1 - since / TRAIL, 1.15) : 0,
		flash: 1 - smooth(0, 0.022, since)
	};
}

export type Look = { color: RGB; alpha: number };

/** CPU twin of the vertex shader, used by the 2D fallback. */
export function lookAt(u: number, use: number, kind: number, base: number, hour: number): Look {
	const { glow, flash } = sweep(u, hour);
	if (kind === KIND.facade || kind === KIND.edge || kind === KIND.roof) {
		const load = loadProfile(use, hour);
		return {
			color: mix3(COLORS.neutral, loadColor(load), 0.3 + 0.7 * Math.min(1, glow * 1.2 + flash)),
			alpha: base * (0.22 + 0.32 * load + glow * (0.2 + 1.15 * load) + flash * 1.0)
		};
	}
	if (kind === KIND.pv) {
		const sun = solar(hour);
		return { color: mix3(COLORS.neutral, COLORS.pv, sun), alpha: base * (0.25 + (0.4 + 0.6 * glow) * sun) };
	}
	if (kind === KIND.ground) return { color: [...COLORS.neutral] as RGB, alpha: base * (1 + 0.8 * glow + 2.4 * flash) };
	if (kind === KIND.ring) return { color: mix3(COLORS.neutral, COLORS.mark, 0.5), alpha: base * (1 + 1.8 * flash) };
	return { color: [...COLORS.mark] as RGB, alpha: base };
}

export function glslModel(): string {
	const f = (v: number) => (Number.isInteger(v) ? `${v}.0` : `${v}`);
	const v3 = (c: readonly number[]) => `vec3(${c.map(f).join(', ')})`;
	return `
const float TAU = 6.28318530718;
const float TRAIL = ${f(TRAIL)};
const vec3 C_NEU = ${v3(COLORS.neutral)};
const vec3 C_WARM = ${v3(COLORS.warm)};
const vec3 C_HOT = ${v3(COLORS.hot)};
const vec3 C_MARK = ${v3(COLORS.mark)};
const vec3 C_PV = ${v3(COLORS.pv)};
float bumpH(float h, float c, float w) { float d = abs(h - c); d = min(d, 24.0 - d); return exp(-(d * d) / (w * w)); }
float winH(float h, float a0, float a1, float b0, float b1) { return smoothstep(a0, a1, h) * (1.0 - smoothstep(b0, b1, h)); }
float loadProfile(float use, float hour) {
  float h = mod(hour, 24.0);
  float v;
  if (use < 0.5) v = 0.14 + 0.86 * winH(h, 6.5, 9.0, 17.5, 20.0);
  else if (use < 1.5) v = 0.22 + 0.38 * bumpH(h, 7.5, 1.3) + 0.7 * bumpH(h, 20.0, 2.3);
  else if (use < 2.5) v = 0.1 + 0.9 * winH(h, 7.5, 9.0, 15.0, 17.0);
  else if (use < 3.5) v = 0.62 + 0.28 * bumpH(h, 11.0, 4.0);
  else v = 0.14 + 0.82 * winH(h, 9.5, 11.0, 20.5, 22.0);
  return min(1.0, v);
}
float solar(float hour) { float h = mod(hour, 24.0); return max(0.0, sin(3.14159265 * (h - 6.0) / 13.0)); }
vec3 loadColor(float v) {
  return v < 0.6 ? mix(C_NEU, C_WARM, smoothstep(0.08, 0.6, v)) : mix(C_WARM, C_HOT, 0.55 * smoothstep(0.6, 1.0, v));
}
`;
}
