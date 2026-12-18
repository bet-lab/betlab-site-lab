// The temperature scale the trial versions of the environment frame draw the air in (OKLCH stops,
// by °C), as colours for strokes and as a GLSL function for fields. Nothing is worked out until a
// colour is first asked for.

const toSrgb = (c: number) => {
	c = Math.min(1, Math.max(0, c));
	return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
};
/** OKLCH to sRGB (0..1); chroma that does not fit is brought down until it does. */
export function oklch(L: number, C: number, h: number): [number, number, number] {
	const a0 = Math.cos((h * Math.PI) / 180);
	const b0 = Math.sin((h * Math.PI) / 180);
	const lin = (c: number) => {
		const a = c * a0;
		const b = c * b0;
		const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
		const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
		const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
		return [
			4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
			-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
			-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
		];
	};
	let c = C;
	let v = lin(c);
	for (let i = 0; i < 8 && v.some((x) => x < -0.0005 || x > 1.0005); i++) v = lin((c *= 0.85));
	return [toSrgb(v[0]), toSrgb(v[1]), toSrgb(v[2])];
}

/** The temperature scale every candidate uses: outdoor air blue, room air near white, the warm air
 *  over the person and the lamp amber. Stops in OKLCH, by °C. */
const STOPS: [number, number, number, number][] = [
	[17, 0.7, 0.14, 238],
	[19.5, 0.8, 0.11, 222],
	[21.8, 0.89, 0.045, 205],
	[23.4, 0.93, 0.025, 85],
	[24.8, 0.86, 0.11, 68],
	[26.5, 0.78, 0.16, 50]
];
const LUT_LO = 16;
const LUT_HI = 28;
let lut: Float32Array | null = null;
/** The scale sampled every eighth of a degree, made the first time a colour is asked for. */
const table = () => {
	if (lut) return lut;
	const n = 97;
	const out = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) {
		const t = LUT_LO + ((LUT_HI - LUT_LO) * i) / (n - 1);
		let k = 0;
		while (k < STOPS.length - 2 && t > STOPS[k + 1][0]) k++;
		const [t0, l0, c0, h0] = STOPS[k];
		const [t1, l1, c1, h1] = STOPS[k + 1];
		const f = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
		let dh = h1 - h0;
		if (dh > 180) dh -= 360;
		if (dh < -180) dh += 360;
		const rgb = oklch(l0 + (l1 - l0) * f, c0 + (c1 - c0) * f, h0 + dh * f);
		out.set(rgb, i * 3);
	}
	return (lut = out);
};
/** The colour of air at T °C. */
export function heat(T: number, out: number[] = [0, 0, 0]) {
	const LUT = table();
	const x = Math.min(1, Math.max(0, (T - LUT_LO) / (LUT_HI - LUT_LO))) * 96;
	const i = Math.min(95, x | 0);
	const f = x - i;
	for (let c = 0; c < 3; c++) out[c] = LUT[i * 3 + c] + (LUT[i * 3 + 3 + c] - LUT[i * 3 + c]) * f;
	return out;
}
let glsl = '';
/** The same scale as a GLSL function (for fields drawn in the frame's shader). */
export const heatGLSL = () => {
	if (glsl) return glsl;
	const pts = [17, 18.5, 20, 21.5, 22.5, 23.4, 24.2, 25, 26, 27];
	const cols = pts.map((t) => heat(t));
	let s = 'vec3 heatOf(float t) {\n';
	for (let i = 0; i < pts.length - 1; i++) {
		const a = cols[i].map((x) => x.toFixed(4)).join(', ');
		const b = cols[i + 1].map((x) => x.toFixed(4)).join(', ');
		s += `\tif (t < ${pts[i + 1].toFixed(2)}) return mix(vec3(${a}), vec3(${b}), clamp((t - ${pts[i].toFixed(2)}) / ${(pts[i + 1] - pts[i]).toFixed(2)}, 0.0, 1.0));\n`;
	}
	const z = cols[cols.length - 1].map((x) => x.toFixed(4)).join(', ');
	return (glsl = s + `\treturn vec3(${z});\n}`);
};

