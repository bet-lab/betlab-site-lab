// Exergy on the steam itself — a WebGL stage that draws the steam clip's frame and colours the steam
// in it. Because the picture and its colour come from the same texture in the same draw, the colour
// can never be a frame ahead of or behind the steam it is on.
//
// How dense the steam is, per pixel: the picture is steam over a background, I = a·S + (1 − a)·B, so
// a = (I − B) / (S − B) with B from a plate of the scene without steam (media/steam-plate.webp, moved
// with the camera; during the loop's dissolve the two layers' plates are blended the same way the
// picture is) and S the steam's own white. A soft reach mask (media/steam-reach.png, where steam ever
// is over the loop) keeps the roof, the railings and the stack out.
//
// Colour: exergy falls with height above the stack's mouth and with mixing — the dense core of the
// plume keeps it longest, thin steam at the edge has already mixed with air and cooled. The picture's
// own lightness is kept (so the steam's grain stays) and only its hue and chroma move along an amber →
// copper → grey ladder. Particles (optional) are born in the stack's bore and ride the measured motion
// of the steam (steamFlow.ts); they show only where there is steam under them.
import { bodyShift, headShift, FADE_FROM, FADE_LEN } from './steamLayers.js';
import { rim } from './steamRim.js';
import { CELL, KEYS, NX, NY, STEP, X0, Y0, field } from './steamFlow.js';

export const CW = 1280;
export const CH = 720;
export const LOOP = 153;
export type MapMode = 'field' | 'points' | 'both';

/** Height (clip px above the rim) over which exergy falls to the air's. */
export const TOP = 520;

const VS = `#version 300 es
in vec2 aXY;
void main() { gl_Position = vec4(aXY, 0.0, 1.0); }`;

// Shared: steam density at a clip-px point (texture origin at the top: images uploaded unflipped).
const DENS = `
uniform sampler2D uV;
uniform sampler2D uP;
uniform sampler2D uE;
uniform vec2 uS0;
uniform vec2 uS1;
uniform float uFade;
const vec2 CLIP = vec2(${CW}.0, ${CH}.0);
float plateAt(vec2 px) {
	float b0 = texture(uP, (px - uS0) / CLIP).r;
	float b1 = texture(uP, (px - uS1) / CLIP).r;
	return mix(b0, b1, uFade);
}
float reachAt(vec2 px) {
	float e0 = texture(uE, (px - uS0) / CLIP).r;
	float e1 = texture(uE, (px - uS1) / CLIP).r;
	return mix(e0, e1, uFade);
}
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float densAt(vec2 px, vec3 c) {
	float b = plateAt(px);
	return clamp((lum(c) - b) / max(0.84 - b, 0.04), 0.0, 1.0);
}`;

// Pass A — density at half resolution (r: density, g: reach), sampled blurred by the later passes.
// Its rows are stored top first (like the images), so it is sampled with the same coordinates.
const FS_DENS = `#version 300 es
precision highp float;
${DENS}
uniform vec2 uSizeA;
out vec4 o;
void main() {
	vec2 px = gl_FragCoord.xy / uSizeA * CLIP;
	vec3 c = texture(uV, px / CLIP).rgb;
	o = vec4(densAt(px, c), reachAt(px), 0.0, 1.0);
}`;

// The colour ladder over "heat" T (0 = the air's, 1 = just out of the bore), as OKLCH: lightness
// ratio applied to the picture's own lightness, chroma, hue (degrees). `fall` is how fast the heat
// falls with height (the exponent on 1 − height): a smaller one carries the colour further up.
export type Heat = 'a' | 'b' | 'c' | 'd';
type Ladder = { t: number[]; l: number[]; c: number[]; h: number[]; fall: number; fallPts: number; ease: boolean };
const LADDERS: Record<Heat, Ladder> = {
	// Amber to copper to the steam's grey; the colour stays near the mouth.
	a: {
		t: [0, 0.16, 0.36, 0.58, 0.8, 1],
		l: [1, 0.99, 0.965, 0.92, 0.865, 0.82],
		c: [0, 0.014, 0.044, 0.084, 0.122, 0.15],
		h: [64, 60, 54, 58, 64, 69],
		fall: 2.1,
		fallPts: 1.8,
		// Eased between its stops, as it was first drawn.
		ease: true
	},
	// A wider run inside the ambers: golden and bright just out of the bore, amber, a burnt orange, the
	// steam's grey. It reaches further up the plume.
	b: {
		t: [0, 0.1, 0.26, 0.46, 0.66, 0.84, 1],
		l: [1, 0.99, 0.955, 0.9, 0.875, 0.895, 0.93],
		c: [0, 0.016, 0.05, 0.1, 0.145, 0.165, 0.168],
		h: [58, 54, 48, 47, 56, 67, 77],
		fall: 1.6,
		fallPts: 1.5,
		ease: false
	},
	// The widest warm run: golden, amber, orange, a deep copper red, then the steam's grey.
	c: {
		t: [0, 0.1, 0.24, 0.42, 0.62, 0.82, 1],
		l: [1, 0.985, 0.93, 0.84, 0.83, 0.875, 0.93],
		c: [0, 0.022, 0.07, 0.13, 0.172, 0.182, 0.178],
		h: [50, 46, 41, 41, 51, 65, 78],
		fall: 1.35,
		fallPts: 1.3,
		ease: false
	},
	// The same run, and steam that has cooled turns a blue grey. Chroma passes through zero where the
	// hue changes side, so no colour in between is ever drawn.
	d: {
		t: [0, 0.07, 0.15, 0.151, 0.26, 0.42, 0.62, 0.82, 1],
		l: [0.985, 0.99, 1, 1, 0.94, 0.84, 0.83, 0.875, 0.93],
		c: [0.028, 0.02, 0, 0, 0.06, 0.13, 0.172, 0.182, 0.178],
		h: [236, 236, 236, 44, 41, 41, 51, 65, 78],
		fall: 1.35,
		fallPts: 1.3,
		ease: false
	}
};
const fl = (v: number[]) => v.map((x) => x.toFixed(3)).join(', ');
const ladderSrc = (k: Heat) => {
	const L = LADDERS[k];
	return `
const int NL = ${L.t.length};
const float LT[NL] = float[NL](${fl(L.t)});
const float LL[NL] = float[NL](${fl(L.l)});
const float LC[NL] = float[NL](${fl(L.c)});
const float LH[NL] = float[NL](${fl(L.h)});
const float FALL = ${L.fall.toFixed(3)};
const float FALL_PTS = ${L.fallPts.toFixed(3)};
// A wide ladder is read straight between its stops: easing each step would draw contours in the steam.
const float EASE = ${L.ease ? '1.0' : '0.0'};
${LADDER}`;
};
const LADDER = `
vec3 ladder(float t) {
	t = clamp(t, 0.0, 1.0);
	for (int i = 0; i < NL - 1; i++) {
		if (t <= LT[i + 1]) {
			float k = (t - LT[i]) / (LT[i + 1] - LT[i]);
			k = mix(k, k * k * (3.0 - 2.0 * k), EASE);
			return vec3(mix(LL[i], LL[i + 1], k), mix(LC[i], LC[i + 1], k), mix(LH[i], LH[i + 1], k));
		}
	}
	return vec3(LL[NL - 1], LC[NL - 1], LH[NL - 1]);
}
vec3 toLin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSrgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 toLab(vec3 c) {
	vec3 l = toLin(c);
	vec3 lms = vec3(
		0.4122214708 * l.r + 0.5363325363 * l.g + 0.0514459929 * l.b,
		0.2119034982 * l.r + 0.6806995451 * l.g + 0.1073969566 * l.b,
		0.0883024619 * l.r + 0.2817188376 * l.g + 0.6299787005 * l.b);
	lms = pow(max(lms, 0.0), vec3(1.0 / 3.0));
	return vec3(
		0.2104542553 * lms.x + 0.7936177850 * lms.y - 0.0040720468 * lms.z,
		1.9779984951 * lms.x - 2.4285922050 * lms.y + 0.4505937099 * lms.z,
		0.0259040371 * lms.x + 0.7827717662 * lms.y - 0.8086757660 * lms.z);
}
vec3 labToLin(vec3 lab) {
	vec3 lms = vec3(
		lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z,
		lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z,
		lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z);
	lms = lms * lms * lms;
	return vec3(
		4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z,
		-1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z,
		-0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.7076147010 * lms.z);
}
// OKLCH → sRGB, chroma reduced (not clipped per channel) until it fits, so the hue holds.
vec3 lch(float L, float C, float hdeg) {
	float h = radians(hdeg);
	vec2 ab = vec2(cos(h), sin(h));
	vec3 lin = labToLin(vec3(L, C * ab));
	for (int i = 0; i < 4; i++) {
		if (all(greaterThanEqual(lin, vec3(-0.0005))) && all(lessThanEqual(lin, vec3(1.0005)))) break;
		C *= 0.86;
		lin = labToLin(vec3(L, C * ab));
	}
	return toSrgb(clamp(lin, 0.0, 1.0));
}`;

// The film as the page shows it is lighter in the mid-tones than its frames read into a texture (the
// browser converts the video's colour for display; both engines alike, measured: up to +8 levels near
// 100–190 of 255). The canvas applies the same curve to what it draws, so outside the steam it matches
// the film pixel for pixel; the density is read on the texture's own values, which match the plate.
const TONE = `
const float TN[17] = float[17](0.5, 15.0, 34.0, 53.5, 71.0, 87.5, 104.5, 120.5, 136.0, 152.0, 168.5, 183.5, 198.5, 212.5, 227.0, 242.0, 256.0);
float toneCh(float v) {
	float x = clamp(v, 0.0, 1.0) * 16.0;
	int i = min(int(floor(x)), 15);
	return mix(TN[i], TN[i + 1], x - float(i)) / 255.0;
}
vec3 tone(vec3 c) { return vec3(toneCh(c.r), toneCh(c.g), toneCh(c.b)); }`;

// Pass B — the frame, with the steam coloured.
const fsMain = (lad: string) => `#version 300 es
precision highp float;
${DENS}
${lad}
${TONE}
uniform sampler2D uD;
uniform vec2 uSize;
uniform vec2 uRim;
uniform float uFront;
uniform float uTint;
out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
	vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uSize * CLIP;
	vec2 uv = px / CLIP;
	vec3 c = texture(uV, uv).rgb;
	if (uTint <= 0.0) { o = vec4(tone(c), 1.0); return; }
	float h = uRim.y - px.y;
	// The stack's own body (below its rim, within its walls) is never steam. Beside it, steam that has
	// drifted below the rim's height is coloured like the rest (it counts as higher: it has mixed).
	float above = 1.0 - (1.0 - smoothstep(20.5, 23.5, abs(px.x - uRim.x))) * smoothstep(-1.0, 1.5, -h);
	float hh = h >= 0.0 ? h : -h * 2.5;
	float dm = distance(px, uRim);
	vec4 d0 = texture(uD, uv);
	float reach = d0.g;
	if (above * reach <= 0.0 || dm * 0.85 > uFront) { o = vec4(tone(c), 1.0); return; }
	// Near: a light blur (keeps the steam's grain). Wide: how dense the steam is around here.
	vec2 t = 1.0 / vec2(${CW / 2}.0, ${CH / 2}.0);
	float near = d0.r * 0.4;
	near += 0.15 * (texture(uD, uv + vec2(t.x, 0.0)).r + texture(uD, uv - vec2(t.x, 0.0)).r
		+ texture(uD, uv + vec2(0.0, t.y)).r + texture(uD, uv - vec2(0.0, t.y)).r);
	// Taps below the rim's height weigh nothing (smoothly): beside the stack that is the air under the
	// jet as it leaves the bore, not air it has mixed with.
	float wsum = 0.0;
	float wide = 0.0;
	for (int i = 0; i < 8; i++) {
		float an = float(i) * 0.785398 + 0.39;
		vec2 dir = vec2(cos(an), sin(an));
		for (int j = 0; j < 2; j++) {
			float r = j == 0 ? 6.0 : 14.0;
			float wy = smoothstep(-4.0, 4.0, uRim.y - (px.y + dir.y * r * 2.0));
			wide += texture(uD, uv + dir * t * r).r * wy;
			wsum += wy;
		}
	}
	wide = (wide + near * 4.0) / (wsum + 4.0);
	float fine = densAt(px, c);
	// Growth: the colour blooms out of the mouth, quicker through the dense core than at the edges.
	float front = 1.0 - smoothstep(uFront - 120.0, uFront, dm * mix(1.2, 0.85, smoothstep(0.4, 0.95, wide)));
	float amount = smoothstep(0.05, 0.42, mix(near, fine, 0.3)) * reach * above * front * uTint;
	// Heat: height first, then mixing (thin steam at the edge has cooled).
	float hn = clamp(hh / ${TOP}.0, 0.0, 1.0);
	float eh = pow(1.0 - hn, FALL);
	float core = smoothstep(0.38, 0.9, wide);
	float heat = eh * (0.1 + 0.9 * core * sqrt(core));
	vec3 lad = ladder(heat);
	vec3 cd = tone(c);
	vec3 lab = toLab(cd);
	// Bright steam takes the ladder's depth; shadowed steam keeps its lightness (else it turns muddy).
	float lr = mix(1.0, lad.x, smoothstep(0.5, 0.86, lab.x));
	vec3 tinted = lch(lab.x * lr, lad.y * smoothstep(0.0, 0.35, lab.x), lad.z);
	vec3 outc = mix(cd, tinted, amount);
	outc += (hash(gl_FragCoord.xy) - 0.5) / 255.0 * amount;
	o = vec4(outc, 1.0);
}`;

// Particles — soft points in clip px; their visibility follows the steam under them.
const VS_PTS = `#version 300 es
in vec4 aP;
uniform float uPx;
out float vSize;
out vec2 vPx;
out float vLife;
out float vHeart;
void main() {
	vPx = aP.xy;
	vHeart = aP.w;
	vLife = aP.z;
	gl_Position = vec4(aP.x / ${CW}.0 * 2.0 - 1.0, 1.0 - aP.y / ${CH}.0 * 2.0, 0.0, 1.0);
	vSize = uPx * mix(0.55, 1.25, aP.w);
	gl_PointSize = vSize;
}`;
const fsPts = (lad: string) => `#version 300 es
precision highp float;
${lad}
uniform sampler2D uD;
uniform vec2 uRim;
uniform float uFront;
uniform float uBright;
uniform float uAmt;
uniform float uHalo;
uniform float uHeart;
uniform float uHeartK;
in float vSize;
in vec2 vPx;
in float vLife;
in float vHeart;
out vec4 o;
void main() {
	vec2 q = gl_PointCoord * 2.0 - 1.0;
	float r2 = dot(q, q);
	if (r2 > 1.0) discard;
	float h = uRim.y - vPx.y;
	float body = (1.0 - smoothstep(19.0, 23.0, abs(vPx.x - uRim.x))) * smoothstep(-1.0, 2.0, -h);
	h = h >= 0.0 ? h : -h * 2.5;
	vec2 uv = vPx / vec2(${CW}.0, ${CH}.0);
	vec4 d0 = texture(uD, uv);
	float steam = smoothstep(0.14, 0.5, d0.r) * d0.g;
	float hn = clamp(h / ${TOP}.0, 0.0, 1.0);
	float heat = pow(1.0 - hn, FALL_PTS) * (0.4 + 0.6 * smoothstep(0.3, 0.9, d0.r));
	float a = steam * vLife * (1.0 - body) * (1.0 - smoothstep(uFront - 120.0, uFront, distance(vPx, uRim)));
	a *= smoothstep(0.04, 0.3, heat) * uAmt * mix(0.55, 1.0, heat);
	vec3 lad = ladder(heat);
	// A spark is always warm: where the ladder has turned to its cool side (or is passing through grey
	// on the way), the spark keeps the warm hue — its own chroma is added below and must not pick up
	// a hue in between.
	float ph = lad.z > 90.0 ? 44.0 : lad.z;
	vec3 col = lch(mix(0.8, 0.95, uBright) - 0.08 * heat, lad.y * 1.05 + 0.025, ph);
	// A soft warm parcel (uHalo: its weight) with, for some, a small brighter heart.
	// Small ones are crisper and stronger, large ones soft and faint (like out-of-focus motes).
	float soft = mix(5.5, 2.4, vHeart);
	float halo = exp(-r2 * soft) * uHalo * (1.0 - r2) * mix(1.0, 0.5, vHeart);
	float heart = exp(-r2 * uHeartK) * (uHalo > 0.0 ? 1.0 - vHeart : 1.0);
	vec3 hc = lch(mix(0.84, 0.975, uBright), lad.y * mix(0.95, 0.55, uBright) + 0.03, ph + 2.0);
	float aa = a * (halo + heart * uHeart);
	vec3 cc = col * a * halo + hc * a * heart * uHeart;
	o = vec4(cc, aa);
}`;

function shader(gl: WebGL2RenderingContext, type: number, src: string) {
	const s = gl.createShader(type)!;
	gl.shaderSource(s, src);
	gl.compileShader(s);
	if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
	return s;
}
function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
	const p = gl.createProgram()!;
	gl.attachShader(p, shader(gl, gl.VERTEX_SHADER, vs));
	gl.attachShader(p, shader(gl, gl.FRAGMENT_SHADER, fs));
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
	return p;
}

/** Per-frame inputs. `k` is the loop frame on screen. */
export type DrawIn = {
	src: TexImageSource;
	k: number;
	/** Growth: how high the colour has risen above the rim (clip px); Infinity when complete. */
	front: number;
	/** 0..1 overall fade-in of the colour. */
	tint: number;
	/** 0..1 particles' presence. */
	pts: number;
};

export type Stage = {
	draw(d: DrawIn, newFrame: boolean): void;
	dispose(): void;
};

/** Camera layers of loop frame k: body shift, head shift, head weight. */
function layers(k: number): [readonly [number, number], readonly [number, number], number] {
	const b = bodyShift[k];
	if (k < FADE_FROM) return [b, b, 0];
	const j = k - FADE_FROM;
	return [b, headShift[j], j / FADE_LEN];
}

export function createStage(
	canvas: HTMLCanvasElement,
	plate: HTMLImageElement,
	reach: HTMLImageElement,
	mode: MapMode,
	scale: number,
	particles: Particles | null,
	heat: Heat = 'b'
): Stage | null {
	const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
	if (!gl) return null;
	const W = Math.round(CW * scale);
	const H = Math.round(CH * scale);
	canvas.width = W;
	canvas.height = H;

	const pDens = program(gl, VS, FS_DENS);
	const lad = ladderSrc(heat);
	const pMain = program(gl, VS, fsMain(lad));
	const pPts = particles ? program(gl, VS_PTS, fsPts(lad)) : null;

	const quad = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, quad);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
	const vaoQuad = gl.createVertexArray();
	gl.bindVertexArray(vaoQuad);
	for (const p of [pDens, pMain]) {
		const loc = gl.getAttribLocation(p, 'aXY');
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
	}

	const tex = (img: TexImageSource | null, w = 1, h = 1) => {
		const t = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
		else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		return t;
	};
	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
	gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
	const tV = tex(null);
	const tP = tex(plate);
	const tE = tex(reach);
	const AW = CW / 2;
	const AH = CH / 2;
	const tD = tex(null, AW, AH);
	const fbo = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tD, 0);
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);

	const U = (p: WebGLProgram) => {
		const cache = new Map<string, WebGLUniformLocation | null>();
		return (n: string) => {
			if (!cache.has(n)) cache.set(n, gl.getUniformLocation(p, n));
			return cache.get(n)!;
		};
	};
	const uD = U(pDens);
	const uM = U(pMain);
	const uQ = pPts ? U(pPts) : null;

	let ptsBuf: WebGLBuffer | null = null;
	let vaoPts: WebGLVertexArrayObject | null = null;
	if (pPts && particles) {
		ptsBuf = gl.createBuffer();
		vaoPts = gl.createVertexArray();
		gl.bindVertexArray(vaoPts);
		gl.bindBuffer(gl.ARRAY_BUFFER, ptsBuf);
		gl.bufferData(gl.ARRAY_BUFFER, particles.data.byteLength, gl.DYNAMIC_DRAW);
		const loc = gl.getAttribLocation(pPts, 'aP');
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
	}
	gl.bindVertexArray(null);

	const bindDens = (u: (n: string) => WebGLUniformLocation | null, k: number) => {
		const [s0, s1, f] = layers(k);
		gl.uniform1i(u('uV'), 0);
		gl.uniform1i(u('uP'), 1);
		gl.uniform1i(u('uE'), 2);
		gl.uniform2f(u('uS0'), s0[0], s0[1]);
		gl.uniform2f(u('uS1'), s1[0], s1[1]);
		gl.uniform1f(u('uFade'), f);
	};

	let lastK = -1;
	const field = mode !== 'points';
	return {
		draw(d, newFrame) {
			if (gl.isContextLost()) return;
			const k = ((d.k % LOOP) + LOOP) % LOOP;
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, tV);
			if (newFrame || lastK < 0) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d.src);
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, tP);
			gl.activeTexture(gl.TEXTURE2);
			gl.bindTexture(gl.TEXTURE_2D, tE);
			gl.bindVertexArray(vaoQuad);
			gl.disable(gl.BLEND);
			// Density (only when the frame changed).
			if (newFrame || k !== lastK) {
				gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
				gl.viewport(0, 0, AW, AH);
				gl.useProgram(pDens);
				bindDens(uD, k);
				gl.uniform2f(uD('uSizeA'), AW, AH);
				gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
				gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			}
			lastK = k;
			gl.viewport(0, 0, W, H);
			gl.useProgram(pMain);
			bindDens(uM, k);
			gl.activeTexture(gl.TEXTURE3);
			gl.bindTexture(gl.TEXTURE_2D, tD);
			gl.uniform1i(uM('uD'), 3);
			gl.uniform2f(uM('uSize'), W, H);
			gl.uniform2f(uM('uRim'), rim[k][0], rim[k][1]);
			gl.uniform1f(uM('uFront'), Math.min(1e5, d.front));
			gl.uniform1f(uM('uTint'), field ? d.tint : 0);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

			if (pPts && particles && uQ && vaoPts && d.pts > 0) {
				gl.useProgram(pPts);
				gl.bindVertexArray(vaoPts);
				gl.bindBuffer(gl.ARRAY_BUFFER, ptsBuf);
				gl.bufferSubData(gl.ARRAY_BUFFER, 0, particles.data);
				gl.uniform1i(uQ('uD'), 3);
				gl.uniform2f(uQ('uRim'), rim[k][0], rim[k][1]);
				gl.uniform1f(uQ('uFront'), Math.min(1e5, d.front));
				gl.uniform1f(uQ('uPx'), particles.size * scale);
				gl.uniform1f(uQ('uBright'), field ? 1 : 0);
				gl.uniform1f(uQ('uAmt'), d.pts);
				gl.uniform1f(uQ('uHalo'), field ? 0 : 0.85);
				gl.uniform1f(uQ('uHeart'), field ? 1.0 : 0.35);
				gl.uniform1f(uQ('uHeartK'), field ? 9.0 : 22.0);
				gl.enable(gl.BLEND);
				gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
				gl.drawArrays(gl.POINTS, 0, particles.count);
				gl.disable(gl.BLEND);
			}
			gl.bindVertexArray(null);
		},
		dispose() {
			for (const t of [tV, tP, tE, tD]) gl.deleteTexture(t);
			gl.deleteFramebuffer(fbo);
			gl.deleteBuffer(quad);
			if (ptsBuf) gl.deleteBuffer(ptsBuf);
			gl.deleteProgram(pDens);
			gl.deleteProgram(pMain);
			if (pPts) gl.deleteProgram(pPts);
		}
	};
}

// ---------------------------------------------------------------------------------------------
// Particles: born in the bore, carried by the measured motion of the steam. Deterministic in the
// frame counter: particle i is (re)born every LIFE frames at its own phase, so the state at any frame
// can be rebuilt by integrating from its last birth (done whenever the film jumps).

const hash = (n: number) => {
	const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};

let flowCache: Int8Array | null = null;
const flowOut: [number, number] = [0, 0];
/** Measured steam velocity (clip px per frame) at a point, loop frame k (fractional). Reuses its result. */
function flowAt(x: number, y: number, k: number): [number, number] {
	const f = (flowCache ??= field());
	const kk = (((k % LOOP) + LOOP) % LOOP) / STEP;
	const k0 = Math.floor(kk) % KEYS;
	const k1 = (k0 + 1) % KEYS;
	const tk = kk - Math.floor(kk);
	const gx = Math.min(NX - 1.001, Math.max(0, (x - X0) / CELL));
	const gy = Math.min(NY - 1.001, Math.max(0, (y - Y0) / CELL));
	const i0 = gx | 0;
	const j0 = gy | 0;
	const tx = gx - i0;
	const ty = gy - j0;
	const w00 = (1 - tx) * (1 - ty);
	const w10 = tx * (1 - ty);
	const w01 = (1 - tx) * ty;
	const w11 = tx * ty;
	const a = ((k0 * NY + j0) * NX + i0) * 2;
	const b = ((k1 * NY + j0) * NX + i0) * 2;
	const R = NX * 2;
	const vx0 = f[a] * w00 + f[a + 2] * w10 + f[a + R] * w01 + f[a + R + 2] * w11;
	const vy0 = f[a + 1] * w00 + f[a + 3] * w10 + f[a + R + 1] * w01 + f[a + R + 3] * w11;
	const vx1 = f[b] * w00 + f[b + 2] * w10 + f[b + R] * w01 + f[b + R + 2] * w11;
	const vy1 = f[b + 1] * w00 + f[b + 3] * w10 + f[b + R + 1] * w01 + f[b + R + 3] * w11;
	flowOut[0] = (vx0 + (vx1 - vx0) * tk) / 16;
	flowOut[1] = (vy0 + (vy1 - vy0) * tk) / 16;
	return flowOut;
}

export type Particles = {
	count: number;
	size: number;
	data: Float32Array;
	/** Bring the particles to frame counter F (integer frames). */
	to(F: number): void;
};

export function createParticles(count: number, size: number): Particles {
	const LIFE = 330;
	const data = new Float32Array(count * 4);
	const px = new Float32Array(count);
	const py = new Float32Array(count);
	const vx = new Float32Array(count);
	const vy = new Float32Array(count);
	const seed = Array.from({ length: count }, (_, i) => [hash(i + 1), hash(i * 3.7 + 9), hash(i * 7.3 + 2), hash(i * 1.9 + 5)]);
	const phase = Array.from({ length: count }, (_, i) => Math.floor((i * LIFE) / count));
	let at = Number.NaN;

	const born = (i: number, F: number) => {
		const r = rim[((F % LOOP) + LOOP) % LOOP];
		const [a, b, c] = seed[i];
		px[i] = r[0] + (a * 2 - 1) * 15;
		py[i] = r[1] + 2 + b * 5;
		vx[i] = (a * 2 - 1) * 0.75 + (c - 0.5) * 0.4;
		vy[i] = -(1.5 + c * 0.9);
	};
	const step = (i: number, F: number, age: number) => {
		const [a, , c, d] = seed[i];
		const [fx, fy] = flowAt(px[i], py[i], F);
		// The jet out of the bore hands over to the steam's own motion within about a second; a small
		// drift of its own (each particle a little different) spreads them through the plume.
		const jet = Math.exp(-age / 28);
		const dr = (1 - jet) * 0.22;
		const wob = 0.16 * Math.sin(F * (0.04 + c * 0.05) + d * 6.283);
		const tx = fx * (1 - jet) + vx[i] * jet + wob + dr * (a * 2 - 1);
		let ty = fy * (1 - jet) + vy[i] * jet - dr * (0.3 + d * 0.7);
		// The smoothed field averages a puff's swelling (up and down) to almost nothing near the bore,
		// but the steam as a whole leaves it upward: at least the rise measured on the steam's moving
		// edges (median 0.55 px per frame between 120 and 240 px above the rim, 0.3 higher up).
		const r = rim[((F % LOOP) + LOOP) % LOOP];
		const hh = r[1] - py[i];
		const floor = (0.5 + 0.12 * d) * (hh < 260 ? 1 : Math.max(0.55, 1 - (hh - 260) / 240));
		ty = Math.min(ty, -floor);
		px[i] += tx;
		py[i] += ty;
	};
	const ageOf = (i: number, F: number) => ((F - phase[i]) % LIFE + LIFE) % LIFE;
	const write = (F: number) => {
		for (let i = 0; i < count; i++) {
			const age = ageOf(i, F);
			data[i * 4] = px[i];
			data[i * 4 + 1] = py[i];
			// Fade in over the first frames, out over the last third of a life; sizes vary.
			data[i * 4 + 2] = Math.min(1, age / 4) * Math.min(1, (LIFE - age) / (LIFE * 0.33)) * (0.55 + 0.45 * seed[i][3]);
			data[i * 4 + 3] = seed[i][1] * seed[i][1];
		}
	};
	const rebuild = (F: number) => {
		for (let i = 0; i < count; i++) {
			const age = ageOf(i, F);
			const F0 = F - age;
			born(i, F0);
			for (let a = 1; a <= age; a++) step(i, F0 + a, a);
		}
	};
	return {
		count,
		size,
		data,
		to(F) {
			if (F === at) return;
			if (Number.isNaN(at) || F < at || F - at > 6) rebuild(F);
			else
				for (let G = at + 1; G <= F; G++)
					for (let i = 0; i < count; i++) {
						const age = ageOf(i, G);
						if (age === 0) born(i, G);
						else step(i, G, age);
					}
			at = F;
			write(F);
		}
	};
}
