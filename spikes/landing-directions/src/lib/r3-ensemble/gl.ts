// Draws the bundle: every strand is a thin ribbon whose points are read from textures, one layer
// for each shape. Between two shapes a strand's points move in the vertex shader, and the change
// can travel along the strand from its start to its end. The canvas is opaque (the colour of the
// sheet) and the strands are ink: plain alpha blending, nothing additive, so both engines agree.
import { PAPER } from './strands.js';

export type Layer = {
	/** The two shapes (texture layers) and how far from the first to the second, 0…1. */
	a: number;
	b: number;
	mix: number;
	/** 0: every point changes together. More: the change runs along the strand. */
	sweep: number;
	/** How far the strands draw together into one stem on the way from one shape to the other, 0…1. */
	gather: number;
	/** Added to y: lets a shape scroll with the page. */
	dy: number;
	/** How much of each strand is drawn, from its start (≥ 1.1: all of it). */
	reveal: number;
	/** The points' depth holds the order they are drawn in, instead of a distance from the eye. */
	ordered: boolean;
	alpha: number;
	/** The area (0…4) whose strands stand out, or −1. */
	hot: number;
};

const VERT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
layout(location = 0) in vec2 aVert;
layout(location = 1) in vec4 aStrand;
uniform sampler2DArray uPos;
uniform sampler2DArray uCol;
uniform sampler2D uMean;
uniform vec2 uRes;
uniform vec2 uTurn;
uniform float uN, uMix, uSweep, uGather, uDy, uTime, uPx, uReveal, uHead, uAlpha, uHot, uLife, uOrdered;
uniform int uA, uB;
out vec4 vCol;
out float vAcross;
out float vHalf;

// how far point p has changed from the first shape to the second
float changed(int p) {
	float m = clamp(uMix * (1.0 + uSweep) - float(p) / (uN - 1.0) * uSweep, 0.0, 1.0);
	return m * m * (3.0 - 2.0 * m);
}

// point p of strand s: between its two shapes, and on the way drawn in to the bundle's middle line
vec4 point(int p, int s, float keep) {
	float m = changed(p);
	vec4 c = mix(texelFetch(uPos, ivec3(p, s, uA), 0), texelFetch(uPos, ivec3(p, s, uB), 0), m);
	if (uGather > 0.0) {
		vec2 mid = mix(texelFetch(uMean, ivec2(p, uA), 0).xy, texelFetch(uMean, ivec2(p, uB), 0).xy, m);
		float e = 2.0 * m - 1.0;
		float g = uGather * (1.0 - e * e * e * e);
		c.xy = mix(c.xy, mid + (c.xy - mid) * keep, g);
		c.w *= 1.0 - 0.7 * g;
	}
	return c;
}

void main() {
	int p = int(aVert.x);
	int s = int(aStrand.x);
	int last = int(uN) - 1;
	float t = aVert.x / (uN - 1.0);
	float seed = aStrand.y;
	float m = changed(p);
	int pa = max(p - 1, 0);
	int pb = min(p + 1, last);
	// gathered, the strands keep a little of their spread: the stem has a thickness
	float keep = 0.012 + 0.03 * fract(seed * 3.7);
	vec4 c = point(p, s, keep);
	vec2 before = point(pa, s, keep).xy;
	vec2 after = point(pb, s, keep).xy;
	vec2 d1 = c.xy - before;
	vec2 d2 = after - c.xy;
	float l1 = length(d1);
	float l2 = length(d2);
	vec2 t1 = l1 > 1e-4 ? d1 / l1 : (l2 > 1e-4 ? d2 / l2 : vec2(1.0, 0.0));
	vec2 t2 = l2 > 1e-4 ? d2 / l2 : t1;
	vec2 tn = t1 + t2;
	float ln = length(tn);
	tn = ln > 1e-3 ? tn / ln : t1;
	vec2 nor = vec2(-tn.y, tn.x);
	float mitre = 1.0 / max(dot(nor, vec2(-t1.y, t1.x)), 0.6);

	// the strand is never quite still: slow waves run along it, as far as the shape lets it move
	float wave = sin(t * 13.0 + uTime * 0.55 + seed * 6.283) * 0.6 + sin(t * 29.0 - uTime * 0.8 + seed * 17.0) * 0.4;
	vec2 pos = c.xy + nor * wave * c.w * uLife + uTurn * c.z * (1.0 - uOrdered);
	pos.y += uDy;

	float w = aStrand.z;
	float halfW = 0.5 * w + uPx;
	pos += nor * aVert.y * halfW * mitre;
	vAcross = aVert.y * halfW;
	vHalf = 0.5 * w;

	vec4 col = mix(texelFetch(uCol, ivec3(p, s, uA), 0), texelFetch(uCol, ivec3(p, s, uB), 0), m);
	float a = col.a * uAlpha;
	a *= 0.84 + 0.16 * sin(t * 37.0 - uTime * 1.25 + seed * 40.0);
	a *= smoothstep(uHead - 8.0, uHead + 44.0, pos.y);
	a *= 1.0 - smoothstep(uReveal - 0.05, uReveal, mix(t, c.z, uOrdered) + (fract(seed * 7.31) - 0.5) * 0.04);
	if (uHot >= 0.0) a *= abs(aStrand.w - uHot) < 0.5 ? 1.35 : 0.55;
	vCol = vec4(col.rgb, a);
	gl_Position = vec4(pos.x / uRes.x * 2.0 - 1.0, 1.0 - pos.y / uRes.y * 2.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform float uPx;
in vec4 vCol;
in float vAcross;
in float vHalf;
out vec4 o;
void main() {
	float cover = clamp((vHalf + 0.5 * uPx - abs(vAcross)) / uPx, 0.0, 1.0);
	o = vec4(vCol.rgb, vCol.a * cover);
}`;

export class Bundle {
	private gl: WebGL2RenderingContext;
	private program: WebGLProgram;
	private vao: WebGLVertexArrayObject;
	private buffers: WebGLBuffer[] = [];
	private pos: WebGLTexture | null = null;
	private col: WebGLTexture | null = null;
	private mean: WebGLTexture | null = null;
	private u: Record<string, WebGLUniformLocation | null> = {};
	private n = 0;
	private count = 0;
	private layers = 0;
	lost = false;

	constructor(private canvas: HTMLCanvasElement) {
		const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
		if (!gl) throw new Error('no webgl2');
		this.gl = gl;
		const shaders: WebGLShader[] = [];
		const compile = (type: number, src: string) => {
			const sh = gl.createShader(type)!;
			shaders.push(sh);
			gl.shaderSource(sh, src);
			gl.compileShader(sh);
			if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
			return sh;
		};
		const program = gl.createProgram()!;
		try {
			gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
			gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
			gl.linkProgram(program);
			if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'link');
		} catch (err) {
			// the bundle cannot be set up: nothing made so far is left behind
			for (const sh of shaders) gl.deleteShader(sh);
			gl.deleteProgram(program);
			throw err;
		}
		// a linked program keeps what it needs of its shaders
		for (const sh of shaders) gl.deleteShader(sh);
		this.program = program;
		for (const name of ['uPos', 'uCol', 'uRes', 'uTurn', 'uN', 'uMix', 'uSweep', 'uGather', 'uMean', 'uDy', 'uTime', 'uPx', 'uReveal', 'uHead', 'uAlpha', 'uHot', 'uLife', 'uOrdered', 'uA', 'uB'])
			this.u[name] = gl.getUniformLocation(program, name);
		this.vao = gl.createVertexArray()!;
		canvas.addEventListener('webglcontextlost', this.onLost);
	}

	private onLost = (e: Event) => {
		e.preventDefault();
		this.lost = true;
	};

	/** Forgets an error left by an earlier call, so the next check reads only what follows. */
	private clear() {
		const gl = this.gl;
		for (let i = 0; i < 8 && gl.getError() !== gl.NO_ERROR; i++);
	}

	/** The strands did not fit in the graphics memory: the bundle counts as lost. */
	private check() {
		if (this.gl.getError() !== this.gl.NO_ERROR) this.lost = true;
	}

	/**
	 * The strands (`count` of them, `n` points each) in every shape: `pos` holds x, y, depth and
	 * looseness, `col` holds r, g, b, alpha, shape after shape. `strands` holds index, seed, width
	 * and area for each strand.
	 */
	load(n: number, count: number, shapes: number, pos: Float32Array, col: Uint8Array, strands: Float32Array) {
		const gl = this.gl;
		this.clear();
		gl.bindVertexArray(this.vao);
		if (n !== this.n || count !== this.count) {
			for (const b of this.buffers) gl.deleteBuffer(b);
			const verts = new Float32Array(n * 4);
			for (let i = 0; i < n; i++) verts.set([i, -1, i, 1], i * 4);
			const vb = gl.createBuffer()!;
			gl.bindBuffer(gl.ARRAY_BUFFER, vb);
			gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
			gl.enableVertexAttribArray(0);
			gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
			const sb = gl.createBuffer()!;
			gl.bindBuffer(gl.ARRAY_BUFFER, sb);
			gl.bufferData(gl.ARRAY_BUFFER, strands, gl.STATIC_DRAW);
			gl.enableVertexAttribArray(1);
			gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
			gl.vertexAttribDivisor(1, 1);
			this.buffers = [vb, sb];
		}
		if (n !== this.n || count !== this.count || shapes !== this.layers) {
			if (this.pos) gl.deleteTexture(this.pos);
			if (this.col) gl.deleteTexture(this.col);
			const make = (unit: number, format: number) => {
				const tex = gl.createTexture()!;
				gl.activeTexture(gl.TEXTURE0 + unit);
				gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
				gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, format, n, count, shapes);
				gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
				gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
				gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
				gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
				return tex;
			};
			this.pos = make(0, gl.RGBA32F);
			this.col = make(1, gl.RGBA8);
			if (this.mean) gl.deleteTexture(this.mean);
			this.mean = gl.createTexture()!;
			gl.activeTexture(gl.TEXTURE2);
			gl.bindTexture(gl.TEXTURE_2D, this.mean);
			gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, n, shapes);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		}
		this.n = n;
		this.count = count;
		this.layers = shapes;
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.pos);
		gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, n, count, shapes, gl.RGBA, gl.FLOAT, pos);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.col);
		gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, n, count, shapes, gl.RGBA, gl.UNSIGNED_BYTE, col);
		this.middle(0, shapes, pos);
		this.check();
	}

	/** The bundle's middle line in each shape: where its strands are on average, smoothed along. */
	private middle(first: number, shapes: number, pos: Float32Array) {
		const gl = this.gl;
		const { n, count } = this;
		const out = new Float32Array(n * shapes * 4);
		const raw = new Float64Array(n * 2);
		const reach = 5;
		for (let l = 0; l < shapes; l++) {
			raw.fill(0);
			for (let s = 0; s < count; s++) {
				const o = (l * count + s) * n * 4;
				for (let j = 0; j < n; j++) {
					raw[j * 2] += pos[o + j * 4];
					raw[j * 2 + 1] += pos[o + j * 4 + 1];
				}
			}
			for (let j = 0; j < n; j++) {
				let x = 0;
				let y = 0;
				let w = 0;
				for (let k = Math.max(0, j - reach); k <= Math.min(n - 1, j + reach); k++) {
					x += raw[k * 2];
					y += raw[k * 2 + 1];
					w += count;
				}
				out[(l * n + j) * 4] = x / w;
				out[(l * n + j) * 4 + 1] = y / w;
			}
		}
		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, this.mean);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, first, n, shapes, gl.RGBA, gl.FLOAT, out);
	}

	/** Replaces some shapes (from layer `first`) without touching the rest. */
	patch(first: number, shapes: number, pos: Float32Array, col: Uint8Array) {
		const gl = this.gl;
		this.clear();
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.pos);
		gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, first, this.n, this.count, shapes, gl.RGBA, gl.FLOAT, pos);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.col);
		gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, first, this.n, this.count, shapes, gl.RGBA, gl.UNSIGNED_BYTE, col);
		this.middle(first, shapes, pos);
		this.check();
	}

	/** `w`, `h`: the canvas in CSS pixels. `head`: nothing is drawn above this line (the header). */
	draw(layers: readonly Layer[], w: number, h: number, dpr: number, time: number, turn: readonly [number, number], head: number, life: number) {
		const gl = this.gl;
		const pw = Math.round(w * dpr);
		const ph = Math.round(h * dpr);
		if (this.canvas.width !== pw || this.canvas.height !== ph) {
			this.canvas.width = pw;
			this.canvas.height = ph;
		}
		gl.viewport(0, 0, pw, ph);
		gl.clearColor(PAPER[0], PAPER[1], PAPER[2], 1);
		gl.clear(gl.COLOR_BUFFER_BIT);
		if (!this.count) return;
		gl.useProgram(this.program);
		gl.bindVertexArray(this.vao);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.pos);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.col);
		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, this.mean);
		const u = this.u;
		gl.uniform1i(u.uPos, 0);
		gl.uniform1i(u.uCol, 1);
		gl.uniform1i(u.uMean, 2);
		gl.uniform2f(u.uRes, w, h);
		gl.uniform2f(u.uTurn, turn[0], turn[1]);
		gl.uniform1f(u.uN, this.n);
		gl.uniform1f(u.uTime, time);
		gl.uniform1f(u.uPx, 1 / dpr);
		gl.uniform1f(u.uHead, head);
		gl.uniform1f(u.uLife, life);
		for (const l of layers) {
			gl.uniform1i(u.uA, l.a);
			gl.uniform1i(u.uB, l.b);
			gl.uniform1f(u.uMix, l.mix);
			gl.uniform1f(u.uSweep, l.sweep);
			gl.uniform1f(u.uGather, l.gather);
			gl.uniform1f(u.uDy, l.dy);
			gl.uniform1f(u.uReveal, l.reveal);
			gl.uniform1f(u.uAlpha, l.alpha);
			gl.uniform1f(u.uHot, l.hot);
			gl.uniform1f(u.uOrdered, l.ordered ? 1 : 0);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, this.n * 2, this.count);
		}
	}

	dispose() {
		const gl = this.gl;
		this.canvas.removeEventListener('webglcontextlost', this.onLost);
		for (const b of this.buffers) gl.deleteBuffer(b);
		if (this.pos) gl.deleteTexture(this.pos);
		if (this.col) gl.deleteTexture(this.col);
		if (this.mean) gl.deleteTexture(this.mean);
		gl.deleteVertexArray(this.vao);
		gl.deleteProgram(this.program);
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}
