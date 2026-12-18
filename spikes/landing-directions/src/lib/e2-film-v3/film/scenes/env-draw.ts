// Drawing the room's air as vector graphics: strokes and arrows built in the room, in metres, put on
// the photograph through the room's camera, and drawn into a layer of their own that the frame's
// shader lays over the plate. What stands in front of the air (the person at the desk, the desk,
// the curtain) hides what passes behind it: each stroke knows how deep it is, and the photograph's
// own mask says where those things are.
import { media } from '../../context.js';
import { noGL } from '../types.js';
import { project } from './env-room.js';

// ---------------------------------------------------------------- colour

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
const LUT = (() => {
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
	return out;
})();
/** The colour of air at T °C. */
export function heat(T: number, out: number[] = [0, 0, 0]) {
	const x = Math.min(1, Math.max(0, (T - LUT_LO) / (LUT_HI - LUT_LO))) * 96;
	const i = Math.min(95, x | 0);
	const f = x - i;
	for (let c = 0; c < 3; c++) out[c] = LUT[i * 3 + c] + (LUT[i * 3 + 3 + c] - LUT[i * 3 + c]) * f;
	return out;
}
/** The same scale as a GLSL function (for fields drawn in the frame's shader). */
export const HEAT_GLSL = (() => {
	const pts = [17, 18.5, 20, 21.5, 22.5, 23.4, 24.2, 25, 26, 27];
	const cols = pts.map((t) => heat(t));
	let s = 'vec3 heatOf(float t) {\n';
	for (let i = 0; i < pts.length - 1; i++) {
		const a = cols[i].map((x) => x.toFixed(4)).join(', ');
		const b = cols[i + 1].map((x) => x.toFixed(4)).join(', ');
		s += `\tif (t < ${pts[i + 1].toFixed(2)}) return mix(vec3(${a}), vec3(${b}), clamp((t - ${pts[i].toFixed(2)}) / ${(pts[i + 1] - pts[i]).toFixed(2)}, 0.0, 1.0));\n`;
	}
	const z = cols[cols.length - 1].map((x) => x.toFixed(4)).join(', ');
	return s + `\treturn vec3(${z});\n}`;
})();

// ---------------------------------------------------------------- the layer

/** Room depth (Z) beyond which the person and the desk hide a stroke, and the curtain veils it. */
const BEHIND_PERSON = 7.8;
const BEHIND_CURTAIN = 8.85;

const VS = `#version 300 es
in vec2 aPx;      // position in the layer, pixels
in float aAcross; // -1 … 1 across the stroke
in vec4 aCol;     // colour and opacity
in float aZ;      // room depth of the point
uniform vec2 uSize;
uniform vec4 uMapL;
out float vAcross;
out vec4 vCol;
out float vZ;
out vec2 vWide;
void main() {
	vec2 p = aPx / uSize;
	vWide = uMapL.xy + p * uMapL.zw;
	vAcross = aAcross;
	vCol = aCol;
	vZ = aZ;
	gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
}`;
const FS = `#version 300 es
precision highp float;
in float vAcross;
in vec4 vCol;
in float vZ;
in vec2 vWide;
uniform sampler2D uMask; // the wide photograph's mask: blue 1 the person and desk, 0.5 the curtain
out vec4 o;
void main() {
	float edge = clamp((1.0 - abs(vAcross)) / max(fwidth(vAcross), 1e-4) + 0.5, 0.0, 1.0);
	float a = vCol.a * edge;
	float m = texture(uMask, vWide).b;
	float solid = smoothstep(0.7, 0.85, m);
	float veil = smoothstep(0.3, 0.42, m) * (1.0 - smoothstep(0.58, 0.7, m));
	a *= 1.0 - solid * step(${BEHIND_PERSON.toFixed(2)}, vZ);
	a *= 1.0 - 0.6 * veil * step(${BEHIND_CURTAIN.toFixed(2)}, vZ);
	o = vec4(vCol.rgb * a, a);
}`;

const STRIDE = 8; // px x, px y, across, r, g, b, a, z

/** Triangles of strokes, built in the layer's pixels. */
export class Ink {
	data = new Float32Array(STRIDE * 6 * 4096);
	n = 0;
	/** Layer pixels per unit of the wide photograph's width, and the part of it the layer covers. */
	sx = 1;
	sy = 1;
	map: readonly number[] = [0, 0, 1, 1];
	/** A pixel width in the layer for a stroke of `px` at the screen's scale (3000 px across the picture). */
	unit = 1;
	clear() {
		this.n = 0;
	}
	private grow(k: number) {
		if ((this.n + k) * STRIDE <= this.data.length) return;
		const d = new Float32Array(Math.max(this.data.length * 2, (this.n + k) * STRIDE));
		d.set(this.data);
		this.data = d;
	}
	private vert(x: number, y: number, ac: number, c: number[], a: number, z: number) {
		const o = this.n++ * STRIDE;
		const d = this.data;
		d[o] = x;
		d[o + 1] = y;
		d[o + 2] = ac;
		d[o + 3] = c[0];
		d[o + 4] = c[1];
		d[o + 5] = c[2];
		d[o + 6] = a;
		d[o + 7] = z;
	}
	/** A room point to layer pixels (and its depth along the view). */
	at(x: number, y: number, z: number, out: number[]) {
		project(x, y, z, out);
		out[0] = ((out[0] - this.map[0]) / this.map[2]) * this.sx;
		out[1] = ((out[1] - this.map[1]) / this.map[3]) * this.sy;
		return out;
	}
	/**
	 * A polyline already in layer pixels: `pts` x, y pairs; `w` its width in pixels at each point,
	 * `col` its colour (r, g, b per point), `al` its opacity per point, `zs` its room depth per point.
	 */
	line(pts: Float32Array | number[], n: number, w: Float32Array | number[], col: Float32Array | number[], al: Float32Array | number[], zs: Float32Array | number[]) {
		if (n < 2) return;
		this.grow((n - 1) * 6);
		const ca = [0, 0, 0];
		const cb = [0, 0, 0];
		let pnx = 0;
		let pny = 0;
		for (let i = 0; i < n - 1; i++) {
			const x0 = pts[i * 2];
			const y0 = pts[i * 2 + 1];
			const x1 = pts[i * 2 + 2];
			const y1 = pts[i * 2 + 3];
			let dx = x1 - x0;
			let dy = y1 - y0;
			const l = Math.hypot(dx, dy) || 1e-6;
			dx /= l;
			dy /= l;
			// The normal at a joint is the mean of the segments' (so joints do not open).
			let nx0 = -dy;
			let ny0 = dx;
			if (i > 0) {
				nx0 = (nx0 + pnx) * 0.5;
				ny0 = (ny0 + pny) * 0.5;
				const m = Math.hypot(nx0, ny0) || 1;
				nx0 /= m;
				ny0 /= m;
			}
			let nx1 = -dy;
			let ny1 = dx;
			if (i < n - 2) {
				let ex = pts[i * 2 + 4] - x1;
				let ey = pts[i * 2 + 5] - y1;
				const m = Math.hypot(ex, ey) || 1e-6;
				ex /= m;
				ey /= m;
				nx1 = (nx1 - ey) * 0.5;
				ny1 = (ny1 + ex) * 0.5;
				const q = Math.hypot(nx1, ny1) || 1;
				nx1 /= q;
				ny1 /= q;
			}
			pnx = -dy;
			pny = dx;
			// Half the width and half a pixel more, for the edge that fades.
			const h0 = w[i] * 0.5 + 0.75;
			const h1 = w[i + 1] * 0.5 + 0.75;
			const k0 = h0 / Math.max(w[i] * 0.5, 0.35);
			const k1 = h1 / Math.max(w[i + 1] * 0.5, 0.35);
			ca[0] = col[i * 3];
			ca[1] = col[i * 3 + 1];
			ca[2] = col[i * 3 + 2];
			cb[0] = col[i * 3 + 3];
			cb[1] = col[i * 3 + 4];
			cb[2] = col[i * 3 + 5];
			// A stroke thinner than a pixel is drawn a pixel wide and fainter, so it does not shimmer.
			const a0 = al[i] * Math.min(1, w[i]);
			const a1 = al[i + 1] * Math.min(1, w[i + 1]);
			const ax = x0 + nx0 * h0;
			const ay = y0 + ny0 * h0;
			const bx = x0 - nx0 * h0;
			const by = y0 - ny0 * h0;
			const cx = x1 + nx1 * h1;
			const cy = y1 + ny1 * h1;
			const ex = x1 - nx1 * h1;
			const ey = y1 - ny1 * h1;
			this.vert(ax, ay, k0, ca, a0, zs[i]);
			this.vert(bx, by, -k0, ca, a0, zs[i]);
			this.vert(cx, cy, k1, cb, a1, zs[i + 1]);
			this.vert(bx, by, -k0, ca, a0, zs[i]);
			this.vert(ex, ey, -k1, cb, a1, zs[i + 1]);
			this.vert(cx, cy, k1, cb, a1, zs[i + 1]);
		}
	}
}

export const UNIT_LAYER = 9;
const UNIT_MASK = 10;
/** Units free for a candidate's own data textures. */
export const UNIT_FREE = 11;

/** The layer: a texture the size of the picture on screen, the program that draws strokes into it,
 *  and the mask that hides them behind things. Everything a frame's own draw relies on is put back
 *  as it was after the layer is drawn. */
export class Layer {
	ink = new Ink();
	private gl: WebGL2RenderingContext;
	private prog: WebGLProgram | null = null;
	private fbo: WebGLFramebuffer | null = null;
	private tex: WebGLTexture | null = null;
	private mask: WebGLTexture | null = null;
	private buf: WebGLBuffer | null = null;
	private vao: WebGLVertexArrayObject | null = null;
	private loc: Record<string, WebGLUniformLocation | null> = {};
	private w = 0;
	private h = 0;
	/** The mask has arrived (until then nothing is hidden: the strokes wait for it). */
	ready = false;
	readonly real: boolean;

	constructor(gl: WebGL2RenderingContext, main: WebGLProgram, upright: readonly number[] | null) {
		this.gl = gl;
		this.real = gl !== noGL;
		this.ink.map = upright ?? [0, 0, 1, 1];
		if (!this.real) return;
		const sh = (type: number, src: string) => {
			const s = gl.createShader(type)!;
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
			return s;
		};
		const prog = gl.createProgram()!;
		const v = sh(gl.VERTEX_SHADER, VS);
		const f = sh(gl.FRAGMENT_SHADER, FS);
		gl.attachShader(prog, v);
		gl.attachShader(prog, f);
		gl.linkProgram(prog);
		gl.deleteShader(v);
		gl.deleteShader(f);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
		this.prog = prog;
		for (const n of ['uSize', 'uMapL', 'uMask']) this.loc[n] = gl.getUniformLocation(prog, n);
		const keepVao = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
		const keepBuf = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
		this.vao = gl.createVertexArray();
		gl.bindVertexArray(this.vao);
		this.buf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
		const attr = (name: string, size: number, off: number) => {
			const at = gl.getAttribLocation(prog, name);
			if (at < 0) return;
			gl.enableVertexAttribArray(at);
			gl.vertexAttribPointer(at, size, gl.FLOAT, false, STRIDE * 4, off * 4);
		};
		attr('aPx', 2, 0);
		attr('aAcross', 1, 2);
		attr('aCol', 4, 3);
		attr('aZ', 1, 7);
		gl.bindVertexArray(keepVao);
		gl.bindBuffer(gl.ARRAY_BUFFER, keepBuf);
		const keepActive = gl.getParameter(gl.ACTIVE_TEXTURE);
		this.tex = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0 + UNIT_LAYER);
		gl.bindTexture(gl.TEXTURE_2D, this.tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 2, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		for (const [k, val] of [
			[gl.TEXTURE_MIN_FILTER, gl.LINEAR],
			[gl.TEXTURE_MAG_FILTER, gl.LINEAR],
			[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
			[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
		])
			gl.texParameteri(gl.TEXTURE_2D, k, val);
		this.fbo = gl.createFramebuffer();
		this.mask = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0 + UNIT_MASK);
		gl.bindTexture(gl.TEXTURE_2D, this.mask);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.activeTexture(keepActive);
		gl.uniform1i(gl.getUniformLocation(main, 'uLayer'), UNIT_LAYER);
		const img = new Image();
		img.decoding = 'async';
		img.onload = () => {
			if (!this.mask || gl.isContextLost()) return;
			const a = gl.getParameter(gl.ACTIVE_TEXTURE);
			gl.activeTexture(gl.TEXTURE0 + UNIT_MASK);
			gl.bindTexture(gl.TEXTURE_2D, this.mask);
			gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
			gl.activeTexture(a);
			img.src = '';
			this.ready = true;
		};
		img.src = media('env-e.png');
	}

	/** Size the layer to the picture as the canvas shows it (one layer pixel per screen pixel). */
	fit() {
		const gl = this.gl;
		const W = gl.drawingBufferWidth;
		const H = gl.drawingBufferHeight;
		const map = this.ink.map;
		const ai = (16 / 9) * (map[2] / map[3]);
		const ac = W / H;
		const zw = ac > ai ? [1, ai / ac] : [ac / ai, 1];
		const lim = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
		let w = Math.round(W / zw[0]);
		let h = Math.round(H / zw[1]);
		const k = Math.min(1, lim / Math.max(w, h));
		w = Math.max(2, Math.round(w * k));
		h = Math.max(2, Math.round(h * k));
		this.ink.sx = w;
		this.ink.sy = h;
		this.ink.unit = w / 3000;
		if (w === this.w && h === this.h) return;
		this.w = w;
		this.h = h;
		const a = gl.getParameter(gl.ACTIVE_TEXTURE);
		gl.activeTexture(gl.TEXTURE0 + UNIT_LAYER);
		gl.bindTexture(gl.TEXTURE_2D, this.tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		gl.activeTexture(a);
		const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
		gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
	}

	/** Draw what the ink holds into the layer, then put back what the frame's draw expects. */
	draw(main: WebGLProgram) {
		if (!this.real) return;
		const gl = this.gl;
		const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
		const vp = gl.getParameter(gl.VIEWPORT) as Int32Array;
		const vao = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
		const buf = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
		gl.viewport(0, 0, this.w, this.h);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		const n = this.ready ? this.ink.n : 0;
		if (n) {
			gl.useProgram(this.prog);
			gl.uniform2f(this.loc.uSize, this.w, this.h);
			const m = this.ink.map;
			gl.uniform4f(this.loc.uMapL, m[0], m[1], m[2], m[3]);
			gl.uniform1i(this.loc.uMask, UNIT_MASK);
			gl.bindVertexArray(this.vao);
			gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
			gl.bufferData(gl.ARRAY_BUFFER, this.ink.data.subarray(0, n * STRIDE), gl.STREAM_DRAW);
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
			gl.drawArrays(gl.TRIANGLES, 0, n);
			gl.disable(gl.BLEND);
			gl.useProgram(main);
		}
		gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
		gl.viewport(vp[0], vp[1], vp[2], vp[3]);
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
	}

	dispose() {
		if (!this.real) return;
		const gl = this.gl;
		gl.deleteProgram(this.prog);
		gl.deleteFramebuffer(this.fbo);
		gl.deleteTexture(this.tex);
		gl.deleteTexture(this.mask);
		gl.deleteBuffer(this.buf);
		gl.deleteVertexArray(this.vao);
	}
}

/** Whether the frame is drawn for a phone held upright (as FilmScene decides). */
export const uprightNow = () => typeof matchMedia !== 'undefined' && matchMedia('(max-width: 900px) and (orientation: portrait)').matches;
export const stillNow = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
