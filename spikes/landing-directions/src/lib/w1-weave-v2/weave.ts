// The fabric, drawn procedurally: every pixel finds its cell (one warp × one pick), decides whether
// the weft passes over or under the warp there, and shades both threads as small cylinders with a
// twist, crossing shadows and selvedge turns at the edges. Resolution independent, so the same
// cloth stays sharp when it grows to fill the screen. WebGL 1; a flat Canvas 2D fallback below.

import type { Rect } from './layout.js';

export type WeaveSpec = {
	cols: number;
	rows: number;
	ppb: number;
	bands: number;
	/** Band series, row-major (band, column), values 0..1. */
	data: Float32Array;
	colors: number[][];
	warp: number[];
};

export type WeaveFrame = {
	/** Fabric rect in CSS px. */
	fabric: Rect;
	wovenA: number;
	wovenB: number;
	/** First row of the second group (bands woven later). */
	split: number;
	/** Warp length beyond the fabric, in cells (to the loom bars). */
	ext: number;
	alpha: number;
};

export interface WeaveRenderer {
	resize(w: number, h: number, dpr: number): void;
	setSpec(spec: WeaveSpec): void;
	render(f: WeaveFrame): void;
	dispose(): void;
}

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform vec4 uFab;
uniform vec2 uGrid;
uniform float uPpb;
uniform float uBands;
uniform float uSplit;
uniform float uWovenA;
uniform float uWovenB;
uniform float uExt;
uniform float uAlpha;
uniform vec3 uWarp;
uniform sampler2D uData;
uniform sampler2D uColors;

const vec3 LIGHT = vec3(-0.36, -0.56, 0.75);

float rowProg(float r) {
	float w = r < uSplit ? (uWovenA - r) : (uWovenB - (r - uSplit));
	return clamp(w, 0.0, 1.0);
}
// Picks run left to right on a band's even rows and back on its odd rows (one continuous weft per
// band, entering at the left edge). v2: counted within the band, since phones weave 5 picks a band.
bool ltr(float r) { return mod(r - floor(r / uPpb) * uPpb, 2.0) < 0.5; }
float headOf(float r, float p) { return ltr(r) ? p * uGrid.x : (1.0 - p) * uGrid.x; }
bool woven(float c, float r) {
	if (r < 0.0 || r >= uGrid.y || c < 0.0 || c >= uGrid.x) return false;
	float p = rowProg(r);
	if (p >= 1.0) return true;
	if (p <= 0.0) return false;
	float h = headOf(r, p);
	return ltr(r) ? (c + 0.5 < h) : (c + 0.5 > h);
}
float band(float r) { return floor(r / uPpb); }
float value(float c, float b) {
	return texture2D(uData, vec2((c + 0.5) / uGrid.x, (b + 0.5) / uBands)).r;
}
// 1.0 where the weft passes over the warp. Under the band's curve a weft-faced satin (the weft
// floats over four warps, tied down by one, ties scattered): dense colour. At the curve plain
// weave. Above it a warp-faced satin: greige with a fleck of colour. Each band is one woven ridge.
float depth(float c, float r) {
	float b = band(r);
	float k = r - b * uPpb;
	float t = (uPpb - 1.0 - k + 0.5) / uPpb;
	return value(c, b) - t;
}
float weftOver(float c, float r) {
	float d = depth(c, r);
	if (d > 0.06) return mod(c + 2.0 * r, 5.0) < 0.5 ? 0.0 : 1.0;
	if (d > -0.06) return mod(c + r, 2.0) < 0.5 ? 1.0 : 0.0;
	return mod(c + 3.0 * r, 5.0) < 0.5 ? 1.0 : 0.0;
}
vec3 bandColor(float b) { return texture2D(uColors, vec2((b + 0.5) / uBands, 0.5)).rgb; }

float cover(float dist, float hw, float aa) { return clamp((hw - dist) / aa + 0.5, 0.0, 1.0); }

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

// A thread seen as a cylinder: n is the position across it (-1..1), axis tells which way it runs.
vec3 shade(vec3 base, float n, bool vertical, float along, float twAmp, float mul) {
	n = clamp(n, -0.999, 0.999);
	float z = sqrt(1.0 - n * n);
	vec3 N = vertical ? vec3(n, 0.0, z) : vec3(0.0, n, z);
	vec3 L = normalize(LIGHT);
	float diff = max(dot(N, L), 0.0);
	float spec = pow(max(dot(N, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 22.0);
	float tw = 1.0 + twAmp * sin(6.28318 * (along * 2.3 + n * 0.45));
	return base * (0.4 + 0.74 * diff) * tw * mul + vec3(spec * 0.13 * mul);
}

void over(inout vec4 acc, vec3 c, float a) { acc = vec4(c * a, a) + acc * (1.0 - a); }

void main() {
	vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
	float pitch = uFab.z / uGrid.x;
	vec2 q = (px - uFab.xy) / pitch;
	float aa = 1.0 / pitch;
	float u = q.x;
	float v = q.y;
	if (u < -1.0 || u > uGrid.x + 1.0 || v < -uExt || v > uGrid.y + uExt) discard;
	float c = floor(u);
	float r = floor(v);
	float fx = u - c;
	float fy = v - r;
	const float WW = 0.33;
	const float HH = 0.37;
	float twAmp = 0.075 * smoothstep(4.0, 12.0, pitch);
	float grain = (hash(floor(px)) - 0.5) * 0.05;
	vec4 acc = vec4(0.0);

	if (u >= 0.0 && u < uGrid.x) {
		float nx = (fx - 0.5) / WW;
		float wcov = cover(abs(fx - 0.5), WW, aa);
		if (!woven(c, r)) {
			// Bare warp under tension, with its shadow on the wall behind the loom.
			float sh = cover(abs(fx - 0.5 - 0.24), WW * 1.05, aa * 3.0);
			over(acc, vec3(0.2, 0.14, 0.08), sh * 0.2);
			vec3 wc = shade(uWarp * 1.03, nx, true, v, twAmp, 1.0 + grain);
			over(acc, wc, wcov);
		} else {
			float b = band(r);
			vec3 col = bandColor(b);
			float wo = weftOver(c, r);
			// Beaten tight under the curve (the weft hides the warp), open above it (the warp shows).
			float dd = depth(c, r);
			float dense = smoothstep(0.0, 0.16, dd);
			float sparse = smoothstep(0.0, 0.16, -dd);
			// v2: thinner above the curve, so the ground reads greige and each band's ridge stands out.
			float HHc = HH + 0.13 * dense - 0.12 * sparse;
			float WWc = WW + 0.1 * sparse - 0.06 * dense;
			nx = (fx - 0.5) / WWc;
			wcov = cover(abs(fx - 0.5), WWc, aa);
			float ny = (fy - 0.5) / HHc;
			float hcov = cover(abs(fy - 0.5), HHc, aa);
			// The pick being thrown only reaches its head.
			float p = rowProg(r);
			if (p < 1.0) {
				float h = headOf(r, p);
				hcov *= ltr(r) ? clamp((h - u) / aa + 0.5, 0.0, 1.0) : clamp((u - h) / aa + 0.5, 0.0, 1.0);
			}
			// Dark depth between threads.
			over(acc, vec3(0.2, 0.15, 0.11), 0.86);
			if (wo > 0.5) {
				// Warp underneath, visible above and below the pick, darker towards it.
				float ao = smoothstep(HHc - 0.02, HHc + 0.2, abs(fy - 0.5));
				over(acc, shade(uWarp, nx, true, v, twAmp, (0.62 + 0.3 * ao) * (1.0 + grain)), wcov);
				// Weft on top, dipping where it goes under the neighbouring warps.
				float dipL = (woven(c - 1.0, r) && weftOver(c - 1.0, r) < 0.5) ? 1.0 - smoothstep(0.0, 0.42, fx) : 0.0;
				float dipR = (woven(c + 1.0, r) && weftOver(c + 1.0, r) < 0.5) ? 1.0 - smoothstep(0.0, 0.42, 1.0 - fx) : 0.0;
				float dip = max(dipL, dipR);
				over(acc, shade(col, ny, false, u, twAmp, (1.0 - 0.42 * dip) * (1.0 + grain)), hcov);
			} else {
				float ao = smoothstep(WWc - 0.02, WWc + 0.2, abs(fx - 0.5));
				over(acc, shade(col, ny, false, u, twAmp, (0.6 + 0.32 * ao) * (1.0 + grain)), hcov);
				float dipT = (woven(c, r - 1.0) && weftOver(c, r - 1.0) > 0.5) ? 1.0 - smoothstep(0.0, 0.42, fy) : 0.0;
				float dipB = (woven(c, r + 1.0) && weftOver(c, r + 1.0) > 0.5) ? 1.0 - smoothstep(0.0, 0.42, 1.0 - fy) : 0.0;
				float dip = max(dipT, dipB);
				over(acc, shade(uWarp, nx, true, v, twAmp, (1.0 - 0.4 * dip) * (1.0 + grain)), wcov);
			}
		}
	} else if (v >= 0.0 && v < uGrid.y) {
		// Selvedge: where a pick turns back at the edge, a small loop of weft.
		bool right = u >= uGrid.x;
		float b0 = band(floor(v));
		float kb = v - b0 * uPpb;
		float k = right ? floor(kb / 2.0) : floor((kb - 1.0) / 2.0);
		float rowL = right ? 2.0 * k : 2.0 * k + 1.0;
		float rowA = b0 * uPpb + rowL;
		float cy = rowA + 1.0;
		bool sameBand = rowL >= 0.0 && rowL + 1.0 < uPpb;
		if (rowA + 1.0 < uGrid.y && sameBand && rowProg(rowA) >= 1.0 && rowProg(rowA + 1.0) > 0.0) {
			vec2 d = vec2(u - (right ? uGrid.x : 0.0), v - cy);
			float dist = length(d);
			float hw = HH * 0.92;
			float cov = cover(abs(dist - 0.5), hw, aa);
			float n = (dist - 0.5) / hw;
			vec3 col = bandColor(band(rowA));
			float z = sqrt(max(0.0, 1.0 - n * n));
			vec2 dir = d / max(dist, 1e-4);
			vec3 N = vec3(dir * n, z);
			vec3 L = normalize(LIGHT);
			vec3 lc = col * (0.4 + 0.74 * max(dot(N, L), 0.0)) * (1.0 + grain);
			over(acc, lc, cov);
		}
	}
	gl_FragColor = acc * uAlpha;
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
	const sh = gl.createShader(type);
	if (!sh) throw new Error('shader');
	gl.shaderSource(sh, src);
	gl.compileShader(sh);
	if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
		const log = gl.getShaderInfoLog(sh);
		gl.deleteShader(sh);
		throw new Error('shader compile: ' + log);
	}
	return sh;
}

class GLWeave implements WeaveRenderer {
	private gl: WebGLRenderingContext;
	private prog: WebGLProgram;
	private buf: WebGLBuffer;
	private dataTex: WebGLTexture;
	private colorTex: WebGLTexture;
	private u: Record<string, WebGLUniformLocation | null> = {};
	private spec: WeaveSpec | null = null;
	private dpr = 1;
	private w = 0;
	private h = 0;

	constructor(private canvas: HTMLCanvasElement, gl: WebGLRenderingContext) {
		this.gl = gl;
		const vs = compile(gl, gl.VERTEX_SHADER, VERT);
		const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
		const prog = gl.createProgram();
		if (!prog) throw new Error('program');
		gl.attachShader(prog, vs);
		gl.attachShader(prog, fs);
		gl.linkProgram(prog);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(prog));
		gl.deleteShader(vs);
		gl.deleteShader(fs);
		this.prog = prog;
		const buf = gl.createBuffer();
		if (!buf) throw new Error('buffer');
		this.buf = buf;
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
		const dt = gl.createTexture();
		const ct = gl.createTexture();
		if (!dt || !ct) throw new Error('texture');
		this.dataTex = dt;
		this.colorTex = ct;
		for (const n of ['uRes', 'uFab', 'uGrid', 'uPpb', 'uBands', 'uSplit', 'uWovenA', 'uWovenB', 'uExt', 'uAlpha', 'uWarp', 'uData', 'uColors']) {
			this.u[n] = gl.getUniformLocation(prog, n);
		}
	}

	resize(w: number, h: number, dpr: number) {
		this.dpr = dpr;
		this.w = w;
		this.h = h;
		this.canvas.width = Math.max(1, Math.round(w * dpr));
		this.canvas.height = Math.max(1, Math.round(h * dpr));
	}

	setSpec(spec: WeaveSpec) {
		const gl = this.gl;
		this.spec = spec;
		const bytes = new Uint8Array(spec.cols * spec.bands);
		for (let i = 0; i < bytes.length; i++) bytes[i] = Math.round(spec.data[i] * 255);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.bindTexture(gl.TEXTURE_2D, this.dataTex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, spec.cols, spec.bands, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
		this.params();
		const cols = new Uint8Array(spec.bands * 3);
		spec.colors.forEach((c, i) => c.forEach((v, j) => (cols[i * 3 + j] = Math.round(v * 255))));
		gl.bindTexture(gl.TEXTURE_2D, this.colorTex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, spec.bands, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, cols);
		this.params();
	}

	private params() {
		const gl = this.gl;
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	}

	render(f: WeaveFrame) {
		const gl = this.gl;
		const s = this.spec;
		if (!s) return;
		const d = this.dpr;
		const cw = this.canvas.width;
		const ch = this.canvas.height;
		gl.viewport(0, 0, cw, ch);
		gl.disable(gl.SCISSOR_TEST);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		if (f.alpha <= 0.001) return;
		const fx = f.fabric.x * d;
		const fy = f.fabric.y * d;
		const fw = f.fabric.w * d;
		const fh = f.fabric.h * d;
		const pitch = fw / s.cols;
		// Only shade the fabric's own box (plus the selvedge loops and the warp ends).
		const x0 = Math.max(0, Math.floor(fx - pitch * 1.2));
		const x1 = Math.min(cw, Math.ceil(fx + fw + pitch * 1.2));
		const y0 = Math.max(0, Math.floor(fy - pitch * f.ext));
		const y1 = Math.min(ch, Math.ceil(fy + fh + pitch * f.ext));
		if (x1 <= x0 || y1 <= y0) return;
		gl.enable(gl.SCISSOR_TEST);
		gl.scissor(x0, ch - y1, x1 - x0, y1 - y0);
		gl.useProgram(this.prog);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
		const loc = gl.getAttribLocation(this.prog, 'aPos');
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, this.dataTex);
		gl.uniform1i(this.u.uData, 0);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, this.colorTex);
		gl.uniform1i(this.u.uColors, 1);
		gl.uniform2f(this.u.uRes, cw, ch);
		gl.uniform4f(this.u.uFab, fx, fy, fw, fh);
		gl.uniform2f(this.u.uGrid, s.cols, s.rows);
		gl.uniform1f(this.u.uPpb, s.ppb);
		gl.uniform1f(this.u.uBands, s.bands);
		gl.uniform1f(this.u.uSplit, f.split);
		gl.uniform1f(this.u.uWovenA, f.wovenA);
		gl.uniform1f(this.u.uWovenB, f.wovenB);
		gl.uniform1f(this.u.uExt, f.ext);
		gl.uniform1f(this.u.uAlpha, f.alpha);
		gl.uniform3f(this.u.uWarp, s.warp[0], s.warp[1], s.warp[2]);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}

	dispose() {
		const gl = this.gl;
		gl.deleteTexture(this.dataTex);
		gl.deleteTexture(this.colorTex);
		gl.deleteBuffer(this.buf);
		gl.deleteProgram(this.prog);
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

/** Flat fallback when WebGL is missing: one coloured square per visible thread crossing. */
class FlatWeave implements WeaveRenderer {
	private ctx: CanvasRenderingContext2D | null;
	private spec: WeaveSpec | null = null;
	private dpr = 1;
	constructor(private canvas: HTMLCanvasElement) {
		this.ctx = canvas.getContext('2d');
	}
	resize(w: number, h: number, dpr: number) {
		this.dpr = dpr;
		this.canvas.width = Math.max(1, Math.round(w * dpr));
		this.canvas.height = Math.max(1, Math.round(h * dpr));
	}
	setSpec(spec: WeaveSpec) {
		this.spec = spec;
	}
	render(f: WeaveFrame) {
		const ctx = this.ctx;
		const s = this.spec;
		if (!ctx || !s) return;
		ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
		ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
		if (f.alpha <= 0.001) return;
		ctx.globalAlpha = f.alpha;
		const p = f.fabric.w / s.cols;
		const rgb = (c: number[]) => `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`;
		const warp = rgb(s.warp);
		for (let r = 0; r < s.rows; r++) {
			const pr = r < f.split ? f.wovenA - r : f.wovenB - (r - f.split);
			const b = Math.floor(r / s.ppb);
			const k = r - b * s.ppb;
			const t = (s.ppb - 1 - k + 0.5) / s.ppb;
			for (let c = 0; c < s.cols; c++) {
				const x = f.fabric.x + c * p;
				const y = f.fabric.y + r * p;
				const done = pr >= 1 || (pr > 0 && (k % 2 === 0 ? c + 0.5 < pr * s.cols : c + 0.5 > (1 - pr) * s.cols));
				if (!done) {
					ctx.fillStyle = warp;
					ctx.fillRect(x + p * 0.2, y, p * 0.6, p);
					continue;
				}
				const d = s.data[b * s.cols + c] - t;
				const wo = d > 0.06 ? (c + 2 * r) % 5 !== 0 : d > -0.06 ? (c + r) % 2 === 0 : (c + 3 * r) % 5 === 0;
				ctx.fillStyle = wo ? rgb(s.colors[b]) : warp;
				ctx.fillRect(x, y, p, p);
			}
		}
		ctx.globalAlpha = 1;
	}
	dispose() {}
}

export function createWeave(canvas: HTMLCanvasElement): WeaveRenderer {
	let gl: WebGLRenderingContext | null = null;
	try {
		gl = (canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true }) ||
			canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
		if (gl) return new GLWeave(canvas, gl);
	} catch {
		// fall through to the flat cloth
	}
	if (gl) {
		// WebGL was there but its set-up failed (a shader that would not compile, say). A canvas that
		// has handed out a WebGL context never gives a 2D one, so the flat cloth is drawn on a twin
		// put in its place.
		gl.getExtension('WEBGL_lose_context')?.loseContext();
		const twin = canvas.cloneNode(false) as HTMLCanvasElement;
		canvas.replaceWith(twin);
		canvas = twin;
	}
	return new FlatWeave(canvas);
}
