// Draws the field. The grid of values goes to the GPU as one small float texture; the fragment
// shader reads it smoothly, colours it (warm above zero, cool below, the page's own dark at zero)
// and gives it a grain that runs along the field's level lines, or along the flow where there is
// one, so the picture reads as a material in motion.

import type { Glyph, Layout } from './types.js';
import { mulberry32 } from './types.js';

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uField;
uniform sampler2D uNoise;
uniform vec2 uRes;      // CSS px
uniform vec2 uGrid;     // cells
uniform float uH;       // CSS px per cell
uniform float uDpr;
uniform float uTime;
uniform float uGain;
uniform float uHaze;
uniform float uRidges;
uniform vec4 uOpen;     // where the field shows: landscape x0,x1 (fractions of width), portrait y0,y1
uniform float uPortrait;
uniform float uFoot;    // portrait: px kept clear at the bottom
uniform float uHead;    // px kept clear under the header
uniform vec3 uFocus;    // centre (px) and half-size of the open part
out vec4 o;

const vec3 GROUND = vec3(0.039, 0.047, 0.066);

vec4 cubic(float v) {
	vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
	vec4 s = n * n * n;
	float x = s.x;
	float y = s.y - 4.0 * s.x;
	float z = s.z - 4.0 * s.y + 6.0 * s.x;
	float w = 6.0 - x - y - z;
	return vec4(x, y, z, w) / 6.0;
}

// Bicubic B-spline read of the grid (g in cells).
vec4 smoothRead(vec2 g) {
	vec2 tc = g - 0.5;
	vec2 f = fract(tc);
	tc -= f;
	vec4 xc = cubic(f.x);
	vec4 yc = cubic(f.y);
	vec4 c = tc.xxyy + vec2(-0.5, 1.5).xyxy;
	vec4 s = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
	vec4 off = (c + vec4(xc.yw, yc.yw) / s) / uGrid.xxyy;
	vec4 s0 = texture(uField, off.xz);
	vec4 s1 = texture(uField, off.yz);
	vec4 s2 = texture(uField, off.xw);
	vec4 s3 = texture(uField, off.yw);
	float sx = s.x / (s.x + s.y);
	float sy = s.z / (s.z + s.w);
	return mix(mix(s3, s2, sx), mix(s1, s0, sx), sy);
}

// Body colours stay deep; the light is carried by the strands of the grain.
vec3 warm(float a) {
	vec3 c = mix(GROUND, vec3(0.150, 0.058, 0.098), smoothstep(0.0, 0.16, a));
	c = mix(c, vec3(0.370, 0.075, 0.125), smoothstep(0.12, 0.38, a));
	c = mix(c, vec3(0.640, 0.150, 0.110), smoothstep(0.32, 0.62, a));
	c = mix(c, vec3(0.830, 0.330, 0.110), smoothstep(0.56, 0.90, a));
	c = mix(c, vec3(0.930, 0.520, 0.180), smoothstep(0.86, 1.15, a));
	return c;
}

vec3 cool(float a) {
	vec3 c = mix(GROUND, vec3(0.050, 0.085, 0.185), smoothstep(0.0, 0.16, a));
	c = mix(c, vec3(0.065, 0.170, 0.420), smoothstep(0.12, 0.38, a));
	c = mix(c, vec3(0.095, 0.300, 0.680), smoothstep(0.32, 0.62, a));
	c = mix(c, vec3(0.180, 0.470, 0.860), smoothstep(0.56, 0.90, a));
	c = mix(c, vec3(0.340, 0.640, 0.940), smoothstep(0.86, 1.15, a));
	return c;
}

const int TAPS = 9;
// Grain smeared along a direction, slid along it by ph.
float grain(vec2 p, vec2 dir, vec2 slide, float ph) {
	float acc = 0.0;
	float ws = 0.0;
	vec2 base = p - slide * ph;
	for (int k = -TAPS; k <= TAPS; k++) {
		float fk = float(k) / float(TAPS);
		float w = 1.0 - fk * fk;
		acc += w * texture(uNoise, (base + dir * (float(k) * 2.3)) / 270.0).r;
		ws += w;
	}
	return acc / ws;
}

void main() {
	vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
	vec2 g = p / uH;
	vec4 s = smoothRead(g);

	// Where the field shows. Text keeps its side of the screen dark.
	float open = uPortrait > 0.5
		? smoothstep(uOpen.x, uOpen.y, p.y / uRes.y) * (1.0 - smoothstep(uRes.y - uFoot - 60.0, uRes.y - uFoot, p.y))
		: smoothstep(uOpen.x, uOpen.y, p.x / uRes.x);
	open *= smoothstep(uHead * 0.8, uHead * 2.3, p.y);
	// The field is a body with an edge: it thins out away from the open part of the screen.
	vec2 q = (p - uFocus.xy) / (uFocus.z * vec2(uPortrait > 0.5 ? 1.12 : 1.5, 1.18));
	open *= 1.0 - smoothstep(0.62, 1.0, dot(q, q));
	float v = s.r * open * uGain;
	// Past 0.8 the value is eased towards a ceiling instead of being cut off, so the lines keep going.
	float mag = abs(v);
	float a = mag < 0.8 ? mag : 0.8 + 0.5 * (1.0 - exp(-(mag - 0.8) / 0.5));

	// Slope of the field, from reads one cell apart.
	vec2 e = vec2(0.75, 0.0);
	float gx = texture(uField, (g + e.xy) / uGrid).r - texture(uField, (g - e.xy) / uGrid).r;
	float gy = texture(uField, (g + e.yx) / uGrid).r - texture(uField, (g - e.yx) / uGrid).r;
	vec2 slope = vec2(gx, gy) / 1.5;
	vec2 along = vec2(-slope.y, slope.x);
	float steep = length(along);
	vec2 unit = steep > 1e-5 ? along / steep : vec2(1.0, 0.0);
	vec2 vel = s.gb;
	vec2 run = unit * min(1.0, steep * 40.0) + vel * 5.0;
	float rl = length(run);
	vec2 dir = rl > 1e-4 ? run / rl : vec2(1.0, 0.0);
	vec2 slide = dir * (18.0 + 26.0 * min(1.0, length(vel)));

	float ph = fract(uTime * 0.16);
	float w1 = 1.0 - abs(2.0 * ph - 1.0);
	float g1 = grain(p, dir, slide, ph);
	float g2 = grain(p + 91.7, dir, slide, fract(ph + 0.5));
	float fib = ((g1 - 0.5) * w1 + (g2 - 0.5) * (1.0 - w1)) / sqrt(w1 * w1 + (1.0 - w1) * (1.0 - w1));
	fib *= 6.0;

	vec3 col = v >= 0.0 ? warm(a) : cool(a);
	float body = smoothstep(0.02, 0.3, a);
	// Fine ridges along the level lines, moving outward from the peaks: the field is engraved,
	// not filled. Where they would crowd closer than the screen can draw, they fade into the body.
	float lv = a * uRidges + uTime * 0.42;
	float fw = max(fwidth(a * uRidges) * uDpr, 1e-4);
	float d = abs(fract(lv) - 0.5) * 2.0;
	// A line of nearly constant width on screen: thin on the plateaus, merging where levels crowd.
	float half_ = min(fw * 1.5 + 0.035, 0.24);
	float ridge = 1.0 - smoothstep(half_, half_ + fw * 1.6 + 0.02, d);
	float fine = 1.0 - smoothstep(0.22, 0.6, fw);
	// On a plateau a level line would only trace the noise, so there are none.
	fine *= smoothstep(0.004, 0.022, fw);
	ridge *= fine;
	// Each groove is lit from one side, so it has a wall as well as a crest.
	float wall = (fract(lv) - 0.5) * fine;
	col *= 0.78 + 0.5 * wall + fib * body * (0.10 + 0.25 * uHaze);
	vec3 light = v >= 0.0 ? vec3(1.0, 0.84, 0.62) : vec3(0.78, 0.92, 1.0);
	col += light * ridge * body * (0.16 + 0.5 * min(1.0, a));
	// Cores glow a little past the body colour.
	col += light * smoothstep(0.92, 1.25, a) * 0.2;

	col = mix(GROUND, col, smoothstep(0.0, 0.05, a));
	// Break up banding in the dark steps.
	float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
	col += (n - 0.5) / 255.0;
	o = vec4(col, 1.0);
}`;

export type Look = {
	time: number;
	gain: number;
	haze: number;
	/** Where the field fades in: fractions of the width (landscape) or height (portrait). */
	open: [number, number];
	foot: number;
	head: number;
};

export class Renderer {
	private gl: WebGL2RenderingContext;
	private program: WebGLProgram;
	private field: WebGLTexture;
	private noise: WebGLTexture;
	private uniforms: Record<string, WebGLUniformLocation | null> = {};
	private ctx: CanvasRenderingContext2D;
	private L!: Layout;
	private dpr = 1;
	lost = false;

	constructor(
		private canvas: HTMLCanvasElement,
		private marks: HTMLCanvasElement
	) {
		const gl = canvas.getContext('webgl2', {
			alpha: false,
			antialias: false,
			depth: false,
			stencil: false,
			powerPreference: 'high-performance'
		});
		const ctx = marks.getContext('2d');
		if (!gl || !ctx) throw new Error('no context');
		this.gl = gl;
		this.ctx = ctx;
		const compile = (type: number, src: string) => {
			const sh = gl.createShader(type)!;
			gl.shaderSource(sh, src);
			gl.compileShader(sh);
			if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
			return sh;
		};
		const program = (this.program = gl.createProgram()!);
		gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
		gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
		gl.bindAttribLocation(program, 0, 'aPos');
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'link');
		gl.useProgram(program);
		for (const name of ['uField', 'uNoise', 'uRes', 'uGrid', 'uH', 'uDpr', 'uTime', 'uGain', 'uHaze', 'uOpen', 'uPortrait', 'uFoot', 'uHead', 'uFocus', 'uRidges']) {
			this.uniforms[name] = gl.getUniformLocation(program, name);
		}
		const quad = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, quad);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

		this.field = gl.createTexture()!;
		this.noise = gl.createTexture()!;
		const rand = mulberry32(5);
		const size = 256;
		const px = new Uint8Array(size * size);
		for (let i = 0; i < px.length; i++) px[i] = Math.floor(rand() * 256);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, this.noise);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, size, size, 0, gl.RED, gl.UNSIGNED_BYTE, px);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
		gl.uniform1i(this.uniforms.uField, 0);
		gl.uniform1i(this.uniforms.uNoise, 1);
		canvas.addEventListener('webglcontextlost', (event) => {
			event.preventDefault();
			this.lost = true;
		});
	}

	resize(L: Layout, dpr: number) {
		const { gl, canvas, marks } = this;
		this.L = L;
		this.dpr = dpr;
		for (const c of [canvas, marks]) {
			c.width = Math.round(L.W * dpr);
			c.height = Math.round(L.H * dpr);
		}
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, this.field);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, L.nx, L.ny, 0, gl.RGBA, gl.FLOAT, null);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	}

	draw(data: Float32Array, glyphs: Glyph[], look: Look) {
		const { gl, L, dpr, uniforms: u } = this;
		if (this.lost) return;
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, this.field);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, L.nx, L.ny, gl.RGBA, gl.FLOAT, data);
		gl.uniform2f(u.uRes, L.W, L.H);
		gl.uniform2f(u.uGrid, L.nx, L.ny);
		gl.uniform1f(u.uH, L.h);
		gl.uniform1f(u.uDpr, dpr);
		gl.uniform1f(u.uTime, look.time);
		gl.uniform1f(u.uGain, look.gain);
		gl.uniform1f(u.uHaze, look.haze);
		gl.uniform4f(u.uOpen, look.open[0], look.open[1], 0, 0);
		gl.uniform1f(u.uPortrait, L.portrait ? 1 : 0);
		gl.uniform1f(u.uFoot, look.foot);
		gl.uniform1f(u.uHead, look.head);
		gl.uniform1f(u.uRidges, L.portrait ? 18 : 24);
		gl.uniform3f(u.uFocus, L.cx * L.h, L.cy * L.h, L.R * L.h);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		this.drawMarks(glyphs, look);
	}

	private drawMarks(glyphs: Glyph[], look: Look) {
		const { ctx, L, dpr } = this;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, L.W, L.H);
		const h = L.h;
		for (const m of glyphs) {
			const x = m.x * h;
			const y = m.y * h;
			// Marks fade with the field where the text keeps the screen dark.
			const t = L.portrait ? y / L.H : x / L.W;
			const open = Math.min(1, Math.max(0, (t - look.open[0]) / (look.open[1] - look.open[0])));
			const a = m.a * open * Math.min(1, look.gain * 1.2);
			if (a <= 0.01) continue;
			ctx.globalAlpha = a;
			if (m.kind === 'tube') {
				ctx.beginPath();
				ctx.arc(x, y, m.r * h, 0, Math.PI * 2);
				ctx.fillStyle = '#0a0c11';
				ctx.fill();
				ctx.lineWidth = 1;
				ctx.strokeStyle = m.s > 0 ? 'rgba(255, 226, 180, 0.55)' : 'rgba(196, 228, 255, 0.5)';
				ctx.stroke();
			} else if (m.kind === 'clue') {
				ctx.beginPath();
				ctx.arc(x, y, 6.5, 0, Math.PI * 2);
				ctx.lineWidth = 1;
				ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
				ctx.stroke();
				ctx.beginPath();
				ctx.arc(x, y, 1.9, 0, Math.PI * 2);
				ctx.fillStyle = '#ffffff';
				ctx.fill();
			} else {
				ctx.beginPath();
				ctx.arc(x, y, 2.6, 0, Math.PI * 2);
				ctx.fillStyle = m.s > 0 ? '#ffe9c4' : '#d3ecff';
				ctx.fill();
				ctx.lineWidth = 1.25;
				ctx.strokeStyle = 'rgba(10, 12, 17, 0.7)';
				ctx.stroke();
			}
		}
		ctx.globalAlpha = 1;
	}

	dispose() {
		const { gl } = this;
		gl.deleteTexture(this.field);
		gl.deleteTexture(this.noise);
		gl.deleteProgram(this.program);
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}
