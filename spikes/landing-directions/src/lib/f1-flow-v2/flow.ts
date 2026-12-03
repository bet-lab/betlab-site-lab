// Flow-line engine. Each of L lines has a head position u (0..1 along its path) that advances
// at its own speed; every frame the line is drawn as N samples from u - tail to u, bright at the
// head and fading to nothing at the tail. Scene changes either morph (same-order scenes) or
// cross-fade line by line (scenes with unrelated shapes), so a change never reads as a tangle.
// Rendering: WebGL2 instanced quads (one per tail segment, additive). Fallback: Canvas 2D.
import type { Scene } from './types.js';

export type FrameState = {
	a: number;
	b: number;
	t: number; // 0..1 blend a -> b
	pa: number; // local progress of scene a
	pb: number;
	offA: [number, number];
	offB: [number, number];
	gain: number;
};

const N = 16; // samples per line
const FLOATS = 8; // x0 y0 x1 y1 a0 a1 c0 c1

const VS = `#version 300 es
layout(location=0) in vec4 aSeg;
layout(location=1) in vec4 aAC;
uniform vec2 uView;
uniform float uDpr;
uniform float uHalf;
out float vA;
out float vC;
out float vD;
const vec2 Q[6] = vec2[6](vec2(0.,-1.), vec2(1.,-1.), vec2(0.,1.), vec2(0.,1.), vec2(1.,-1.), vec2(1.,1.));
void main(){
  vec2 q = Q[gl_VertexID];
  vec2 p0 = aSeg.xy; vec2 p1 = aSeg.zw;
  vec2 d = p1 - p0; float l = length(d);
  vec2 t = l > 1e-4 ? d / l : vec2(1.,0.);
  vec2 n = vec2(-t.y, t.x);
  float ext = (uHalf * uDpr + 1.0) / uDpr; // CSS px, half width + 1 device px feather
  vec2 p = mix(p0, p1, q.x) + n * q.y * ext;
  vA = mix(aAC.x, aAC.y, q.x);
  vC = mix(aAC.z, aAC.w, q.x);
  vD = q.y * (uHalf * uDpr + 1.0);
  gl_Position = vec4(p.x / uView.x * 2. - 1., 1. - p.y / uView.y * 2., 0., 1.);
}`;

const FS = `#version 300 es
precision highp float;
in float vA; in float vC; in float vD;
uniform float uHalf; uniform float uDpr; uniform float uGain;
out vec4 o;
vec3 pal(float c){
  vec3 cool = vec3(0.47, 0.64, 0.86);
  vec3 sil = vec3(0.80, 0.82, 0.84);
  vec3 emb = vec3(1.0, 0.60, 0.36);
  return c < 0.5 ? mix(cool, sil, c * 2.) : mix(sil, emb, (c - .5) * 2.);
}
void main(){
  float cov = clamp(uHalf * uDpr + 0.5 - abs(vD), 0., 1.);
  float a = vA * cov * uGain;
  // Write coverage into alpha so the canvas holds valid premultiplied colour. With alpha left at
  // zero Chrome still composites the lines additively, but Safari treats the pixel as transparent
  // and the lines never appear.
  o = vec4(pal(vC) * a, a);
}`;

export class FlowEngine {
	L = 0;
	scenes: Scene[] = [];
	private u: Float32Array = new Float32Array(0);
	private r: Float32Array = new Float32Array(0);
	private data: Float32Array = new Float32Array(0);
	private gl: WebGL2RenderingContext | null = null;
	private g2: CanvasRenderingContext2D | null = null;
	private prog: WebGLProgram | null = null;
	private buf: WebGLBuffer | null = null;
	private vao: WebGLVertexArrayObject | null = null;
	private loc: Record<string, WebGLUniformLocation | null> = {};
	private W = 1;
	private H = 1;
	private dpr = 1;
	readonly mode: 'gl' | '2d' | 'none';
	width = 1.1;
	why = '';
	private canvas: HTMLCanvasElement;

	constructor(
		canvas: HTMLCanvasElement,
		Lgl: number,
		L2d: number
	) {
		this.canvas = canvas;
		const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
		if (gl && this.initGL(gl)) {
			this.mode = 'gl';
		} else {
			// a canvas that already holds a (failed) WebGL context cannot give a 2D one: swap it
			if (gl) {
				const fresh = document.createElement('canvas');
				fresh.className = canvas.className;
				canvas.replaceWith(fresh);
				this.canvas = fresh;
			}
			this.g2 = this.canvas.getContext('2d');
			this.mode = this.g2 ? '2d' : 'none';
		}
		const L = this.mode === 'gl' ? Lgl : L2d;
		this.L = L;
		this.u = new Float32Array(L);
		this.r = new Float32Array(L);
		for (let i = 0; i < L; i++) {
			this.u[i] = Math.random();
			this.r[i] = Math.random();
		}
		this.data = new Float32Array(L * (N - 1) * FLOATS * 2);
		if (this.gl) {
			this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buf);
			this.gl.bufferData(this.gl.ARRAY_BUFFER, this.data.byteLength, this.gl.DYNAMIC_DRAW);
		}
	}

	private initGL(gl: WebGL2RenderingContext): boolean {
		const sh = (type: number, src: string) => {
			const s = gl.createShader(type);
			if (!s) return null;
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
			this.why = gl.getShaderInfoLog(s) ?? 'shader';
			return null;
		};
		const vs = sh(gl.VERTEX_SHADER, VS);
		const fs = sh(gl.FRAGMENT_SHADER, FS);
		if (!vs || !fs) return false;
		const p = gl.createProgram();
		if (!p) return false;
		gl.attachShader(p, vs);
		gl.attachShader(p, fs);
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
			this.why = gl.getProgramInfoLog(p) ?? 'link';
			return false;
		}
		this.gl = gl;
		this.prog = p;
		for (const n of ['uView', 'uDpr', 'uHalf', 'uGain']) this.loc[n] = gl.getUniformLocation(p, n);
		this.vao = gl.createVertexArray();
		gl.bindVertexArray(this.vao);
		this.buf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 4, gl.FLOAT, false, FLOATS * 4, 0);
		gl.vertexAttribDivisor(0, 1);
		gl.enableVertexAttribArray(1);
		gl.vertexAttribPointer(1, 4, gl.FLOAT, false, FLOATS * 4, 16);
		gl.vertexAttribDivisor(1, 1);
		gl.bindVertexArray(null);
		return true;
	}

	resize(W: number, H: number, dpr: number) {
		this.W = W;
		this.H = H;
		this.dpr = dpr;
		this.canvas.width = Math.round(W * dpr);
		this.canvas.height = Math.round(H * dpr);
	}

	/** Samples line i of scene S at head u (tail tu) into out[k*3..]: x, y, colour. */
	private sample(S: Scene, i: number, hu: number, tu: number, xg: number, off: [number, number], out: Float32Array) {
		const M = S.M;
		const base = i * M;
		const alt = xg > 0 && S.alt && S.altCol ? S.alt : null;
		const altCol = S.altCol;
		for (let k = 0; k < N; k++) {
			const uk = hu - tu * (1 - k / (N - 1));
			const uc = uk < 0 ? 0 : uk > 1 ? 1 : uk;
			let f = uc * (M - 1);
			let j = Math.floor(f);
			if (j >= M - 1) j = M - 2;
			f -= j;
			const a0 = (base + j) * 2;
			let x = S.pts[a0] * (1 - f) + S.pts[a0 + 2] * f;
			let y = S.pts[a0 + 1] * (1 - f) + S.pts[a0 + 3] * f;
			let c = S.col[base + j] * (1 - f) + S.col[base + j + 1] * f;
			if (alt && altCol) {
				const x2 = alt[a0] * (1 - f) + alt[a0 + 2] * f;
				const y2 = alt[a0 + 1] * (1 - f) + alt[a0 + 3] * f;
				const c2 = altCol[base + j] * (1 - f) + altCol[base + j + 1] * f;
				x += (x2 - x) * xg;
				y += (y2 - y) * xg;
				c += (c2 - c) * xg;
			}
			out[k * 3] = x + off[0];
			out[k * 3 + 1] = y + off[1];
			out[k * 3 + 2] = c;
		}
	}

	/** Writes one line's tail as segments; returns the new segment count. */
	private emit(n: number, P: Float32Array, hu: number, tu: number, alpha: number): number {
		const data = this.data;
		let pa = 0;
		for (let k = 0; k < N; k++) {
			const f = k / (N - 1);
			const uk = hu - tu * (1 - f);
			const ok = uk >= 0 && uk <= 1;
			const uc = uk < 0 ? 0 : uk > 1 ? 1 : uk;
			const life = Math.min(1, uc * 14) * Math.min(1, (1 - uc) * 14);
			const a = ok ? alpha * Math.pow(f, 1.6) * life : 0;
			if (k > 0 && (a > 0.002 || pa > 0.002)) {
				const o = n * FLOATS;
				data[o] = P[(k - 1) * 3];
				data[o + 1] = P[(k - 1) * 3 + 1];
				data[o + 2] = P[k * 3];
				data[o + 3] = P[k * 3 + 1];
				data[o + 4] = pa;
				data[o + 5] = a;
				data[o + 6] = P[(k - 1) * 3 + 2];
				data[o + 7] = P[k * 3 + 2];
				n++;
			}
			pa = a;
		}
		return n;
	}

	private PA = new Float32Array(N * 3);
	private PB = new Float32Array(N * 3);

	/**
	 * Advance heads by dt seconds and draw. A scene marked `fade` is entered by a per-line
	 * cross-fade (each line swaps path at its own moment, nothing is interpolated between two
	 * unrelated shapes); otherwise lines morph, which stays untangled because those scenes keep
	 * the same top-to-bottom order of lines.
	 */
	frame(dt: number, s: FrameState) {
		const A = this.scenes[s.a];
		const B = this.scenes[s.b];
		if (!A || !B) return;
		const blend = s.a !== s.b && s.t > 0;
		const fade = blend && !!B.fade;
		const { u, r, PA, PB } = this;
		let n = 0;
		for (let i = 0; i < this.L; i++) {
			let ti = 0;
			if (blend) {
				const x = fade
					? Math.min(1, Math.max(0, (s.t * 1.35 - r[i] * 0.35 - 0.0) / 1))
					: Math.min(1, Math.max(0, s.t * 1.5 - r[i] * 0.5));
				ti = x * x * (3 - 2 * x);
			}
			const ga = A.gate ? A.gate(A.group[i], s.pa) : 1;
			const gb = blend && B.gate ? B.gate(B.group[i], s.pb) : 1;
			const xa = A.alt && A.altGate ? A.altGate(A.group[i], s.pa) : 0;
			const xb = blend && B.alt && B.altGate ? B.altGate(B.group[i], s.pb) : 0;
			const lenA = A.altLen && xa > 0 ? A.len[i] + (A.altLen[i] - A.len[i]) * xa : A.len[i];
			const lenB = B.altLen && xb > 0 ? B.len[i] + (B.altLen[i] - B.len[i]) * xb : B.len[i];
			const vA = A.spd[i] / Math.max(1, lenA);
			const vB = B.spd[i] / Math.max(1, lenB);
			const tuA = A.tail / Math.max(1, lenA);
			const tuB = B.tail / Math.max(1, lenB);
			const v = blend ? vA + (vB - vA) * ti : vA;
			const tu = blend ? tuA + (tuB - tuA) * ti : tuA;
			let hu = u[i] + v * dt;
			if (hu > 1 + tu) hu = -Math.random() * 0.25;
			u[i] = hu;
			const aA = A.alpha[i] * ga * s.gain;
			const aB = B.alpha[i] * gb * s.gain;
			if (fade) {
				if (aA * (1 - ti) > 0.004) {
					this.sample(A, i, hu, tuA, xa, s.offA, PA);
					n = this.emit(n, PA, hu, tuA, aA * (1 - ti));
				}
				if (aB * ti > 0.004) {
					this.sample(B, i, hu, tuB, xb, s.offB, PB);
					n = this.emit(n, PB, hu, tuB, aB * ti);
				}
				continue;
			}
			const alpha = blend ? aA * (1 - ti) + aB * ti : aA;
			if (alpha < 0.004) continue;
			this.sample(A, i, hu, tu, xa, s.offA, PA);
			if (blend && ti > 0) {
				this.sample(B, i, hu, tu, xb, s.offB, PB);
				for (let k = 0; k < N * 3; k++) PA[k] += (PB[k] - PA[k]) * ti;
			}
			n = this.emit(n, PA, hu, tu, alpha);
		}
		this.draw(n);
	}

	private draw(n: number) {
		const gl = this.gl;
		if (gl && this.prog) {
			gl.viewport(0, 0, this.canvas.width, this.canvas.height);
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT);
			if (!n) return;
			gl.useProgram(this.prog);
			gl.uniform2f(this.loc.uView, this.W, this.H);
			gl.uniform1f(this.loc.uDpr, this.dpr);
			gl.uniform1f(this.loc.uHalf, this.width / 2);
			gl.uniform1f(this.loc.uGain, 1);
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.ONE, gl.ONE);
			gl.bindVertexArray(this.vao);
			gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
			gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, n * FLOATS);
			gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
			gl.bindVertexArray(null);
			return;
		}
		const g = this.g2;
		if (!g) return;
		g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
		g.clearRect(0, 0, this.W, this.H);
		g.globalCompositeOperation = 'lighter';
		g.lineWidth = this.width;
		g.lineCap = 'butt';
		const d = this.data;
		for (let i = 0; i < n; i++) {
			const o = i * FLOATS;
			const a = (d[o + 4] + d[o + 5]) * 0.5;
			if (a < 0.01) continue;
			const c = d[o + 7];
			const [cr, cg, cb] =
				c < 0.5
					? [120 + (204 - 120) * c * 2, 163 + (209 - 163) * c * 2, 219 + (214 - 219) * c * 2]
					: [204 + 51 * (c - 0.5) * 2, 209 - 56 * (c - 0.5) * 2, 214 - 122 * (c - 0.5) * 2];
			g.strokeStyle = `rgba(${cr | 0},${cg | 0},${cb | 0},${Math.min(1, a).toFixed(3)})`;
			g.beginPath();
			g.moveTo(d[o], d[o + 1]);
			g.lineTo(d[o + 2], d[o + 3]);
			g.stroke();
		}
	}

	dispose() {
		const gl = this.gl;
		if (gl) {
			gl.deleteBuffer(this.buf);
			gl.deleteVertexArray(this.vao);
			gl.deleteProgram(this.prog);
			gl.getExtension('WEBGL_lose_context')?.loseContext();
			this.gl = null;
		}
		this.scenes = [];
	}
}
