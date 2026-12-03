// Plain WebGL2 renderer for the nested zoom: one full-screen triangle, two textures (the scene we
// are leaving and the scene it sits inside). Magnified texels are drawn as dots, the scene we are
// leaving breaks into dots inside its rectangle, and a thin heat-orange frame marks where it was.
// Renders on demand only. Browser-only: construct inside an effect.
import type { Frame } from './camera.js';
import { anchorRect, cropRect } from './camera.js';

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uOuter;
uniform sampler2D uInner;
uniform vec2 uRes;        // drawing-buffer px
uniform vec2 uOuterSize;  // texture px
uniform vec4 uView;       // outer uv rect shown on screen
uniform vec4 uAnchor;     // outer uv rect holding the inner scene
uniform vec4 uCrop;       // inner uv rect shown inside the anchor
uniform float uHasInner;
uniform float uF;         // transition progress
uniform vec4 uMark;       // outer uv rect of the marker
uniform float uMarkA;
uniform float uAssemble;  // intro 0..1
uniform float uDpr;
uniform vec3 uInk;
uniform vec3 uHeat;
out vec4 outColor;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec3 dotted(sampler2D tex, vec2 q, vec2 size, float pxPerTex, vec3 bg) {
  vec3 smoothC = texture(tex, q).rgb;
  float k = smoothstep(2.2, 5.5, pxPerTex);
  if (k <= 0.0) return smoothC;
  vec2 t = q * size;
  vec2 cell = floor(t);
  vec3 c = textureLod(tex, (cell + 0.5) / size, 0.0).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float r = 0.5 * mix(0.66, 1.02, l) * (0.92 + 0.12 * hash(cell));
  float d = length(fract(t) - 0.5);
  float aa = 1.2 / pxPerTex;
  float a = 1.0 - smoothstep(r - aa, r + aa, d);
  vec3 dots = mix(mix(bg, c, 0.28), c, a);
  return mix(smoothC, dots, k);
}

void main() {
  vec2 fc = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = fc / uRes;
  vec2 q = uView.xy + uv * uView.zw;
  float pxPerTex = uRes.x / (uView.z * uOuterSize.x);
  bool inOuter = all(greaterThanEqual(q, vec2(0.0))) && all(lessThanEqual(q, vec2(1.0)));
  vec3 oc = dotted(uOuter, q, uOuterSize, pxPerTex, uInk);
  vec3 col = inOuter ? oc : uInk;

  if (uAssemble < 1.0) {
    // intro: the opening scene gathers from scattered dots
    float e = uAssemble;
    float s = mix(30.0, 6.0, e) * uDpr;
    vec2 cell = floor(fc / s);
    float rnd = hash(cell);
    vec2 jitter = (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * s * 2.2 * (1.0 - e) * (1.0 - e);
    vec2 cc = (cell + 0.5) * s;
    vec2 qc = uView.xy + (cc / uRes) * uView.zw;
    vec3 c = textureLod(uOuter, qc, max(0.0, log2(1.0 / pxPerTex))).rgb;
    float appear = smoothstep(rnd * 0.55, rnd * 0.55 + 0.35, e);
    float r = 0.5 * appear * (0.75 + 0.35 * dot(c, vec3(0.3333)));
    float d = length((fc - cc - jitter) / s);
    float a = 1.0 - smoothstep(r - 0.06, r + 0.06, d);
    vec3 dots = mix(uInk, c, a);
    col = mix(dots, col, smoothstep(0.72, 1.0, e));
  }

  if (uHasInner > 0.5) {
    vec2 p = (q - uAnchor.xy) / uAnchor.zw;
    vec2 pc = uCrop.xy + p * uCrop.zw;
    bool inA = all(greaterThanEqual(p, vec2(0.0))) && all(lessThanEqual(p, vec2(1.0)));
    bool inImg = all(greaterThanEqual(pc, vec2(0.0))) && all(lessThanEqual(pc, vec2(1.0)));
    // feather the rectangle's edge as it settles, so the old scene reads as part of the new one
    float fe = 0.14 * smoothstep(0.15, 0.6, uF);
    vec2 ed = min(p, 1.0 - p);
    float edge = fe > 0.0 ? smoothstep(0.0, fe, min(ed.x, ed.y)) : 1.0;
    float mask = inA ? edge : (inImg ? 1.0 - smoothstep(0.0, 0.28, uF) : 0.0);
    vec3 ic = texture(uInner, clamp(pc, 0.0, 1.0)).rgb;
    if (mask > 0.0) {
      // break into dots late in the move (screen-space cells, so the dots stay crisp)
      float diss = clamp((uF - 0.42) / 0.48, 0.0, 1.0);
      float a = 1.0;
      if (diss > 0.0) {
        float s = 7.0 * uDpr;
        vec2 cell = floor(fc / s);
        float rnd = hash(cell);
        float r = 0.74 * (1.0 - smoothstep(rnd * 0.6, rnd * 0.6 + 0.4, diss));
        float d = length(fract(fc / s) - 0.5);
        a = 1.0 - smoothstep(r - 0.07, r + 0.07, d);
      }
      col = mix(col, ic, mask * a);
    }
  }

  if (uMarkA > 0.0) {
    vec2 m0 = (uMark.xy - uView.xy) / uView.zw * uRes;
    vec2 m1 = (uMark.xy + uMark.zw - uView.xy) / uView.zw * uRes;
    float lw = 1.25 * uDpr;
    float pad = 4.0 * uDpr;
    m0 -= pad; m1 += pad;
    vec2 dIn = min(fc - m0, m1 - fc);
    float inside = step(0.0, min(dIn.x, dIn.y));
    float edge = inside * (1.0 - step(lw, min(dIn.x, dIn.y)));
    // only the four corners, like a viewfinder
    vec2 sz = m1 - m0;
    float cl = min(sz.x, sz.y) * 0.28 + 6.0 * uDpr;
    vec2 fromC = min(fc - m0, m1 - fc);
    float corner = step(fromC.x, cl) * step(fromC.y, cl);
    col = mix(col, uHeat, edge * corner * uMarkA);
  }

  // fine grain so the stills read as one printed set
  float g = hash(fc + fract(uView.x * 911.0)) - 0.5;
  col += g * 0.035;
  // gentle vignette
  vec2 v = uv - 0.5;
  col *= 1.0 - dot(v, v) * 0.38;
  outColor = vec4(col, 1.0);
}`;

export type Images = (HTMLImageElement | null)[];

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
	const sh = gl.createShader(type)!;
	gl.shaderSource(sh, src);
	gl.compileShader(sh);
	if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
		const log = gl.getShaderInfoLog(sh);
		gl.deleteShader(sh);
		throw new Error('shader: ' + log);
	}
	return sh;
}

const hex = (h: string): [number, number, number] => {
	const n = parseInt(h.slice(1), 16);
	return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export class ZoomRenderer {
	private gl: WebGL2RenderingContext;
	private prog: WebGLProgram;
	private buf: WebGLBuffer;
	private vao: WebGLVertexArrayObject;
	private tex: (WebGLTexture | null)[] = [];
	private sizes: [number, number][] = [];
	private u: Record<string, WebGLUniformLocation | null> = {};
	dpr = 1;

	constructor(private canvas: HTMLCanvasElement, count: number) {
		const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
		if (!gl) throw new Error('no webgl2');
		this.gl = gl;
		const p = gl.createProgram()!;
		gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERT));
		gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, FRAG));
		gl.bindAttribLocation(p, 0, 'aPos');
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
		this.prog = p;
		this.vao = gl.createVertexArray()!;
		gl.bindVertexArray(this.vao);
		this.buf = gl.createBuffer()!;
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
		for (const name of [
			'uOuter', 'uInner', 'uRes', 'uOuterSize', 'uView', 'uAnchor', 'uCrop', 'uHasInner', 'uF',
			'uMark', 'uMarkA', 'uAssemble', 'uDpr', 'uInk', 'uHeat'
		])
			this.u[name] = gl.getUniformLocation(p, name);
		this.tex = new Array(count).fill(null);
		this.sizes = new Array(count).fill([1, 1]);
	}

	setImage(i: number, img: HTMLImageElement) {
		const gl = this.gl;
		const t = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
		gl.generateMipmap(gl.TEXTURE_2D);
		if (this.tex[i]) gl.deleteTexture(this.tex[i]);
		this.tex[i] = t;
		this.sizes[i] = [img.naturalWidth, img.naturalHeight];
	}

	has(i: number) {
		return !!this.tex[i];
	}

	resize(w: number, h: number, dpr: number) {
		this.dpr = dpr;
		const W = Math.max(1, Math.round(w * dpr));
		const H = Math.max(1, Math.round(h * dpr));
		if (this.canvas.width !== W || this.canvas.height !== H) {
			this.canvas.width = W;
			this.canvas.height = H;
		}
	}

	render(fr: Frame, assemble: number) {
		const gl = this.gl;
		const outerT = this.tex[fr.outer];
		if (!outerT) return false;
		const innerT = fr.inner >= 0 ? this.tex[fr.inner] : null;
		gl.viewport(0, 0, this.canvas.width, this.canvas.height);
		gl.useProgram(this.prog);
		gl.bindVertexArray(this.vao);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, outerT);
		gl.uniform1i(this.u.uOuter, 0);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, innerT ?? outerT);
		gl.uniform1i(this.u.uInner, 1);
		gl.uniform2f(this.u.uRes, this.canvas.width, this.canvas.height);
		const [ow, oh] = this.sizes[fr.outer];
		gl.uniform2f(this.u.uOuterSize, ow, oh);
		const v = fr.view;
		gl.uniform4f(this.u.uView, v.x, v.y, v.w, v.h);
		if (innerT) {
			const A = anchorRect(fr.outer);
			const C = cropRect(fr.outer);
			gl.uniform4f(this.u.uAnchor, A.x, A.y, A.w, A.h);
			gl.uniform4f(this.u.uCrop, C.x, C.y, C.w, C.h);
		}
		gl.uniform1f(this.u.uHasInner, innerT ? 1 : 0);
		gl.uniform1f(this.u.uF, fr.f);
		const m = fr.mark;
		gl.uniform4f(this.u.uMark, m.x, m.y, m.w, m.h);
		gl.uniform1f(this.u.uMarkA, fr.markA);
		gl.uniform1f(this.u.uAssemble, assemble);
		gl.uniform1f(this.u.uDpr, this.dpr);
		gl.uniform3f(this.u.uInk, ...hex('#0d1417'));
		gl.uniform3f(this.u.uHeat, ...hex('#ff6a2b'));
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		return true;
	}

	dispose() {
		const gl = this.gl;
		for (const t of this.tex) if (t) gl.deleteTexture(t);
		gl.deleteBuffer(this.buf);
		gl.deleteVertexArray(this.vao);
		gl.deleteProgram(this.prog);
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}
