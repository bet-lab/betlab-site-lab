// Drawing the room's air as vector graphics: strokes and arrows built in the room, in metres, put on
// the photograph through the room's camera, and drawn into a layer of their own that the frame's
// shader lays over the plate. Nothing is drawn over the person at the desk, the desk or the lamp,
// however near the stroke is: the photograph's own mask, widened a little, says where they are. The
// curtain veils what passes behind it: each stroke knows how deep it is.
import { media } from '../../context.js';
import { clamp, noGL } from '../types.js';
import { project } from './env-cam.js';
import { UNIT_LAYER, UNIT_MASK, UNIT_NEAR } from './env-trial.js';

// ---------------------------------------------------------------- the masks

/** Room depth (Z) beyond which the curtain veils a stroke. */
export const BEHIND_CURTAIN = 8.85;

/**
 * The wide photograph's mask (blue: 1 the person, the desk and the lamp, 0.5 the curtain) on its
 * unit, and the person's, the desk's and the lamp's part of it widened by a few pixels and softened
 * (`near`, 0 … 1) on another — and in hand, for what is laid out before it is drawn. Until it has come
 * (`ready`) nothing should be drawn: there is nothing yet to keep off them. (Should the widening find
 * no canvas to read the picture with, `near` stays empty and the shaders keep strokes off the mask's
 * own part for them, unwidened.)
 */
export class Masks {
	ready = false;
	/** The widened part, at NW × NH over the wide photograph. */
	near: Float32Array | null = null;
	static readonly NW = 480;
	static readonly NH = 270;
	private gl: WebGL2RenderingContext;
	private tex: WebGLTexture | null = null;
	private ntex: WebGLTexture | null = null;

	/** `again`: asks the page for one more frame once the mask is in. */
	constructor(gl: WebGL2RenderingContext, again?: () => void) {
		this.gl = gl;
		if (gl === noGL) return;
		const keep = gl.getParameter(gl.ACTIVE_TEXTURE);
		const make = (unit: number, r8: boolean) => {
			const t = gl.createTexture()!;
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_2D, t);
			if (r8) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(1));
			else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			return t;
		};
		this.tex = make(UNIT_MASK, false);
		this.ntex = make(UNIT_NEAR, true);
		gl.activeTexture(keep);
		const img = new Image();
		img.decoding = 'async';
		img.onload = () => {
			if (!this.tex || gl.isContextLost()) return;
			const near = Masks.widen(img);
			const a = gl.getParameter(gl.ACTIVE_TEXTURE);
			gl.activeTexture(gl.TEXTURE0 + UNIT_MASK);
			gl.bindTexture(gl.TEXTURE_2D, this.tex);
			gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
			if (near) {
				const b = new Uint8Array(near.length);
				for (let i = 0; i < near.length; i++) b[i] = Math.round(near[i] * 255);
				gl.activeTexture(gl.TEXTURE0 + UNIT_NEAR);
				gl.bindTexture(gl.TEXTURE_2D, this.ntex);
				const al = gl.getParameter(gl.UNPACK_ALIGNMENT);
				gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, Masks.NW, Masks.NH, 0, gl.RED, gl.UNSIGNED_BYTE, b);
				gl.pixelStorei(gl.UNPACK_ALIGNMENT, al);
				this.near = near;
			}
			gl.activeTexture(a);
			img.src = '';
			this.ready = true;
			again?.();
		};
		img.src = media('env-e.png');
	}

	/** The person's, the desk's and the lamp's part of the mask (blue well over the curtain's half),
	 *  at NW × NH, widened by a cell each way and softened by another. */
	private static widen(img: HTMLImageElement): Float32Array | null {
		const W = Masks.NW;
		const H = Masks.NH;
		const cv = document.createElement('canvas');
		cv.width = W;
		cv.height = H;
		const ctx = cv.getContext('2d', { willReadFrequently: true });
		if (!ctx) return null;
		ctx.drawImage(img, 0, 0, W, H);
		const px = ctx.getImageData(0, 0, W, H).data;
		const s = new Float32Array(W * H);
		for (let i = 0; i < W * H; i++) s[i] = clamp((px[i * 4 + 2] / 255 - 0.6) / 0.25);
		const pass = (from: Float32Array, wide: boolean) => {
			const to = new Float32Array(W * H);
			for (let y = 0; y < H; y++)
				for (let x = 0; x < W; x++) {
					let m = 0;
					let sum = 0;
					for (let dy = -1; dy <= 1; dy++)
						for (let dx = -1; dx <= 1; dx++) {
							const v = from[Math.min(W - 1, Math.max(0, x + dx)) + W * Math.min(H - 1, Math.max(0, y + dy))];
							if (v > m) m = v;
							sum += v;
						}
					to[x + W * y] = wide ? m : sum / 9;
				}
			return to;
		};
		return pass(pass(s, true), false);
	}

	/** How near a point of the wide photograph (x, y in 0..1) is to the person, the desk or the lamp. */
	nearAt(x: number, y: number) {
		const n = this.near;
		if (!n) return 0;
		const W = Masks.NW;
		const H = Masks.NH;
		const fx = Math.min(W - 1.001, Math.max(0, x * W - 0.5));
		const fy = Math.min(H - 1.001, Math.max(0, y * H - 0.5));
		const i = fx | 0;
		const j = fy | 0;
		const u = fx - i;
		const v = fy - j;
		const o = i + W * j;
		return (n[o] * (1 - u) + n[o + 1] * u) * (1 - v) + (n[o + W] * (1 - u) + n[o + W + 1] * u) * v;
	}

	dispose() {
		if (this.gl === noGL) return;
		this.gl.deleteTexture(this.tex);
		this.gl.deleteTexture(this.ntex);
		// a mask that arrives after this has nothing to go into (and no frame to ask for)
		this.tex = null;
		this.ntex = null;
	}
}

// ---------------------------------------------------------------- the layer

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
uniform sampler2D uNear; // the person's, the desk's and the lamp's part of it, widened (Masks)
out vec4 o;
void main() {
	float edge = clamp((1.0 - abs(vAcross)) / max(fwidth(vAcross), 1e-4) + 0.5, 0.0, 1.0);
	float a = vCol.a * edge;
	float m = texture(uMask, vWide).b;
	float veil = smoothstep(0.3, 0.42, m) * (1.0 - smoothstep(0.58, 0.7, m));
	// Nothing over the person, the desk or the lamp, at any depth (a stroke there would sit on them):
	// the widened mask, and the mask's own part for them should the widened one be missing.
	a *= 1.0 - max(smoothstep(0.3, 0.6, texture(uNear, vWide).r), smoothstep(0.6, 0.85, m));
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

/** The layer: a texture the size of the picture on screen, the program that draws strokes into it,
 *  and the masks that keep them off things. Everything a frame's own draw relies on is put back as
 *  it was after the layer is drawn. */
export class Layer {
	ink = new Ink();
	private gl: WebGL2RenderingContext;
	private prog: WebGLProgram | null = null;
	private fbo: WebGLFramebuffer | null = null;
	private tex: WebGLTexture | null = null;
	masks: Masks | null = null;
	private buf: WebGLBuffer | null = null;
	private vao: WebGLVertexArrayObject | null = null;
	private loc: Record<string, WebGLUniformLocation | null> = {};
	private w = 0;
	private h = 0;
	/** The masks have arrived (until then nothing could be kept off: the strokes wait for them). */
	get ready() {
		return this.masks?.ready ?? false;
	}
	readonly real: boolean;

	/** `again`: asks the page for one more frame (the mask arrives after the first, and a frame held
	 *  still would otherwise never show the strokes it hides). */
	constructor(gl: WebGL2RenderingContext, main: WebGLProgram, upright: readonly number[] | null, again?: () => void) {
		this.gl = gl;
		this.real = gl !== noGL;
		this.ink.map = upright ?? [0, 0, 1, 1];
		if (!this.real) return;
		const sh = (type: number, src: string) => {
			const s = gl.createShader(type)!;
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
				const why = gl.getShaderInfoLog(s) ?? 'shader';
				gl.deleteShader(s);
				throw new Error(why);
			}
			return s;
		};
		// A shader refused leaves nothing behind it.
		const prog = gl.createProgram()!;
		let v: WebGLShader | null = null;
		let f: WebGLShader | null = null;
		try {
			v = sh(gl.VERTEX_SHADER, VS);
			f = sh(gl.FRAGMENT_SHADER, FS);
			gl.attachShader(prog, v);
			gl.attachShader(prog, f);
			gl.linkProgram(prog);
			if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
		} catch (e) {
			gl.deleteProgram(prog);
			throw e;
		} finally {
			gl.deleteShader(v);
			gl.deleteShader(f);
		}
		this.prog = prog;
		for (const n of ['uSize', 'uMapL', 'uMask', 'uNear']) this.loc[n] = gl.getUniformLocation(prog, n);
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
		gl.activeTexture(keepActive);
		gl.uniform1i(gl.getUniformLocation(main, 'uLayer'), UNIT_LAYER);
		// (the frame's own shader may read the widened mask too: c keeps its bands off the person)
		gl.uniform1i(gl.getUniformLocation(main, 'uNear'), UNIT_NEAR);
		this.masks = new Masks(gl, again);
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
			gl.uniform1i(this.loc.uNear, UNIT_NEAR);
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
		this.masks?.dispose();
		gl.deleteBuffer(this.buf);
		gl.deleteVertexArray(this.vao);
	}
}

