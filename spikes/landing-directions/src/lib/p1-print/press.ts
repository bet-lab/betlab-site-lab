// The press: one opaque WebGL2 canvas that draws the paper, the printed sheets (multiplied onto
// the paper), the window with the rooftop film, the paper panel that rises over it, and the
// small swatches on the doors. Everything is given in CSS px; the press scales by its DPR (≤ 2).

import { PAPER, PLATE, VERT, WINDOW } from './shaders.js';
import { coverCrop, type Rect } from './score.js';
import type { Rgb } from './media.js';

export type PlateCmd = {
	tex: string | null;
	rect: Rect;
	ink: Rgb;
	cell: number;
	angle: number; // degrees
	wave?: [number, number, number];
	focal?: [number, number];
	alpha?: number;
	solid?: boolean;
	floor?: number;
	max?: number;
	gamma?: number;
};

export type WindowCmd = {
	cx: number;
	cy: number;
	r: number;
	ring: number;
	reveal: number;
	cell: number;
	angle: number;
	ink: Rgb;
	ringInk: Rgb;
	video: Rect;
};

export type PressFrame = {
	time: number;
	paper: Rgb;
	plates: PlateCmd[];
	win: WindowCmd | null;
	/** top of the paper panel that rises over everything (CSS px), or null */
	panelTop: number | null;
	over: PlateCmd[];
};

type Tex = { tex: WebGLTexture; w: number; h: number; mips: boolean };
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

export class Press {
	readonly gl: WebGL2RenderingContext;
	private quad: WebGLVertexArrayObject;
	private buf: WebGLBuffer;
	private paper: Prog;
	private plate: Prog;
	private win: Prog;
	private tex = new Map<string, Tex>();
	private film: { el: HTMLVideoElement; tex: Tex; t: number } | null = null;
	private W = 1;
	private H = 1;
	private dpr = 1;

	static create(canvas: HTMLCanvasElement): Press | null {
		try {
			const gl = canvas.getContext('webgl2', {
				alpha: false,
				antialias: false,
				depth: false,
				stencil: false,
				premultipliedAlpha: false,
				preserveDrawingBuffer: false,
				powerPreference: 'high-performance'
			});
			if (!gl) return null;
			return new Press(gl);
		} catch {
			return null;
		}
	}

	private constructor(gl: WebGL2RenderingContext) {
		this.gl = gl;
		const names = {
			paper: ['uRect', 'uRes', 'uPaper', 'uDpr'],
			plate: ['uRect', 'uRes', 'uTex', 'uCrop', 'uTexSize', 'uInk', 'uCell', 'uAngle', 'uTime', 'uWave', 'uSolid', 'uAlpha', 'uFloor', 'uMax', 'uGamma', 'uDpr'],
			win: ['uRect', 'uRes', 'uTex', 'uVRect', 'uTexSize', 'uCircle', 'uInk', 'uPaper', 'uRingInk', 'uCell', 'uAngle', 'uReveal', 'uRing', 'uDpr', 'uTime']
		};
		this.paper = this.program(PAPER, names.paper);
		this.plate = this.program(PLATE, names.plate);
		this.win = this.program(WINDOW, names.win);
		this.quad = gl.createVertexArray()!;
		this.buf = gl.createBuffer()!;
		gl.bindVertexArray(this.quad);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
		gl.bindVertexArray(null);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
	}

	private program(frag: string, uniforms: string[]): Prog {
		const gl = this.gl;
		const sh = (type: number, src: string) => {
			const s = gl.createShader(type)!;
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
			return s;
		};
		const p = gl.createProgram()!;
		const v = sh(gl.VERTEX_SHADER, VERT);
		const f = sh(gl.FRAGMENT_SHADER, frag);
		gl.attachShader(p, v);
		gl.attachShader(p, f);
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
		gl.deleteShader(v);
		gl.deleteShader(f);
		const u: Prog['u'] = {};
		for (const n of uniforms) u[n] = gl.getUniformLocation(p, n);
		return { p, u };
	}

	/** Upload a decoded image as a mipmapped texture (luminance in the red channel). */
	addImage(id: string, img: HTMLImageElement) {
		const gl = this.gl;
		const tex = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
		gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		const old = this.tex.get(id);
		if (old) gl.deleteTexture(old.tex);
		this.tex.set(id, { tex, w: img.naturalWidth, h: img.naturalHeight, mips: true });
	}

	has(id: string) {
		return this.tex.has(id);
	}

	/** The rooftop film. Frames are uploaded only when the video has moved on. */
	setFilm(el: HTMLVideoElement) {
		const gl = this.gl;
		const tex = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([200, 200, 200, 255]));
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		if (this.film) gl.deleteTexture(this.film.tex.tex);
		this.film = { el, tex: { tex, w: 1, h: 1, mips: false }, t: -1 };
	}

	clearFilm() {
		if (this.film) this.gl.deleteTexture(this.film.tex.tex);
		this.film = null;
	}

	private filmTex(needMips: boolean): Tex | null {
		const f = this.film;
		const poster = this.tex.get('poster') ?? null;
		if (!f) return poster;
		const el = f.el;
		if (el.readyState < 2 || !el.videoWidth) return poster;
		const gl = this.gl;
		gl.bindTexture(gl.TEXTURE_2D, f.tex.tex);
		if (el.currentTime !== f.t || f.tex.w !== el.videoWidth) {
			try {
				if (f.tex.w !== el.videoWidth || f.tex.h !== el.videoHeight) {
					gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
					f.tex.w = el.videoWidth;
					f.tex.h = el.videoHeight;
				} else {
					gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, el);
				}
				f.t = el.currentTime;
				f.tex.mips = false;
			} catch {
				return poster;
			}
		}
		if (needMips && !f.tex.mips) {
			gl.generateMipmap(gl.TEXTURE_2D);
			f.tex.mips = true;
		}
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f.tex.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
		return f.tex;
	}

	resize(w: number, h: number, dpr: number) {
		const canvas = this.gl.canvas as HTMLCanvasElement;
		this.W = w;
		this.H = h;
		this.dpr = dpr;
		const cw = Math.max(1, Math.round(w * dpr));
		const ch = Math.max(1, Math.round(h * dpr));
		if (canvas.width !== cw || canvas.height !== ch) {
			canvas.width = cw;
			canvas.height = ch;
		}
	}

	private rect(prog: Prog, r: Rect) {
		const d = this.dpr;
		this.gl.uniform4f(prog.u.uRect!, r.x * d, r.y * d, r.w * d, r.h * d);
	}

	private visible(r: Rect) {
		return r.w > 0.5 && r.h > 0.5 && r.x < this.W && r.y < this.H && r.x + r.w > 0 && r.y + r.h > 0;
	}

	draw(f: PressFrame) {
		const gl = this.gl;
		const d = this.dpr;
		const cw = gl.drawingBufferWidth;
		const ch = gl.drawingBufferHeight;
		gl.viewport(0, 0, cw, ch);
		gl.bindVertexArray(this.quad);

		// paper
		gl.disable(gl.BLEND);
		this.drawPaper({ x: 0, y: 0, w: this.W, h: this.H }, f.paper);

		// sheets, multiplied
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.DST_COLOR, gl.ZERO);
		for (const p of f.plates) this.drawPlate(p, f.time);

		// window
		if (f.win && f.win.r > 0.5) {
			const w = f.win;
			const tex = this.filmTex(w.reveal < 0.999);
			if (tex) {
				const pr = this.win;
				gl.useProgram(pr.p);
				gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
				const pad = 3;
				const x0 = Math.max(0, w.cx - w.r - pad);
				const y0 = Math.max(0, w.cy - w.r - pad);
				const x1 = Math.min(this.W, w.cx + w.r + pad);
				const y1 = Math.min(this.H, w.cy + w.r + pad);
				if (x1 > x0 && y1 > y0) {
					this.rect(pr, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
					gl.uniform2f(pr.u.uRes!, cw, ch);
					gl.activeTexture(gl.TEXTURE0);
					gl.bindTexture(gl.TEXTURE_2D, tex.tex);
					if (!tex.mips) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
					gl.uniform1i(pr.u.uTex!, 0);
					gl.uniform4f(pr.u.uVRect!, w.video.x * d, w.video.y * d, w.video.w * d, w.video.h * d);
					gl.uniform2f(pr.u.uTexSize!, tex.w, tex.h);
					gl.uniform3f(pr.u.uCircle!, w.cx * d, w.cy * d, w.r * d);
					gl.uniform3f(pr.u.uInk!, w.ink[0], w.ink[1], w.ink[2]);
					gl.uniform3f(pr.u.uPaper!, f.paper[0], f.paper[1], f.paper[2]);
					gl.uniform3f(pr.u.uRingInk!, w.ringInk[0], w.ringInk[1], w.ringInk[2]);
					gl.uniform1f(pr.u.uCell!, Math.max(1, w.cell * d));
					gl.uniform1f(pr.u.uAngle!, (w.angle * Math.PI) / 180);
					gl.uniform1f(pr.u.uReveal!, w.reveal);
					gl.uniform1f(pr.u.uRing!, w.ring);
					gl.uniform1f(pr.u.uDpr!, d);
					gl.uniform1f(pr.u.uTime!, f.time);
					gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
				}
			}
		}

		// paper panel rising over everything, then the swatches printed on it
		if (f.panelTop !== null && f.panelTop < this.H) {
			gl.disable(gl.BLEND);
			// the quad starts at the panel's top edge, so the paper's grain travels with the panel
			const top = f.panelTop;
			this.drawPaper({ x: 0, y: top, w: this.W, h: this.H - top + 4 }, f.paper);
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.DST_COLOR, gl.ZERO);
			for (const p of f.over) this.drawPlate(p, f.time);
		}
		gl.bindVertexArray(null);
	}

	private drawPaper(r: Rect, paper: Rgb) {
		const gl = this.gl;
		const pr = this.paper;
		gl.useProgram(pr.p);
		const d = this.dpr;
		gl.uniform4f(pr.u.uRect!, r.x * d, r.y * d, r.w * d, r.h * d);
		gl.uniform2f(pr.u.uRes!, gl.drawingBufferWidth, gl.drawingBufferHeight);
		gl.uniform3f(pr.u.uPaper!, paper[0], paper[1], paper[2]);
		gl.uniform1f(pr.u.uDpr!, d);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}

	private drawPlate(p: PlateCmd, time: number) {
		if (!this.visible(p.rect)) return;
		const gl = this.gl;
		const pr = this.plate;
		const d = this.dpr;
		const t = p.tex ? this.tex.get(p.tex) : null;
		if (p.tex && !t) return;
		gl.useProgram(pr.p);
		this.rect(pr, p.rect);
		gl.uniform2f(pr.u.uRes!, gl.drawingBufferWidth, gl.drawingBufferHeight);
		gl.activeTexture(gl.TEXTURE0);
		if (t) {
			gl.bindTexture(gl.TEXTURE_2D, t.tex);
			const [fx, fy] = p.focal ?? [0.5, 0.5];
			const c = coverCrop(p.rect.w, p.rect.h, t.w, t.h, fx, fy);
			gl.uniform4f(pr.u.uCrop!, c.u, c.v, c.uw, c.vh);
			gl.uniform2f(pr.u.uTexSize!, t.w, t.h);
		} else {
			gl.uniform4f(pr.u.uCrop!, 0, 0, 1, 1);
			gl.uniform2f(pr.u.uTexSize!, 1, 1);
		}
		gl.uniform1i(pr.u.uTex!, 0);
		gl.uniform3f(pr.u.uInk!, p.ink[0], p.ink[1], p.ink[2]);
		gl.uniform1f(pr.u.uCell!, Math.max(1.2, p.cell * d));
		gl.uniform1f(pr.u.uAngle!, (p.angle * Math.PI) / 180);
		gl.uniform1f(pr.u.uTime!, time);
		const w = p.wave ?? [0, 1, 0];
		gl.uniform3f(pr.u.uWave!, w[0], w[1], w[2]);
		gl.uniform1f(pr.u.uSolid!, p.solid ? 1 : 0);
		gl.uniform1f(pr.u.uAlpha!, p.alpha ?? 1);
		gl.uniform1f(pr.u.uFloor!, p.floor ?? 0.07);
		gl.uniform1f(pr.u.uMax!, p.max ?? 0.9);
		gl.uniform1f(pr.u.uGamma!, p.gamma ?? 1);
		gl.uniform1f(pr.u.uDpr!, d);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}

	dispose() {
		const gl = this.gl;
		for (const t of this.tex.values()) gl.deleteTexture(t.tex);
		this.tex.clear();
		this.clearFilm();
		gl.deleteBuffer(this.buf);
		gl.deleteVertexArray(this.quad);
		for (const pr of [this.paper, this.plate, this.win]) gl.deleteProgram(pr.p);
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}
