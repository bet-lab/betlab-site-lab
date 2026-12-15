// Small WebGL2 renderer: one program for the dots of a place, one for the dots that work in it,
// one for dots that follow computed ways, all drawing point sprites. A frame can hold several views (the row of doors draws five places
// side by side); each view has its own lens.
import type { PathData } from './air.js';
import type { Cloud } from './cloud.js';
import { cloudVert, dotFrag, flowVert, pathVert } from './shaders.js';

export type Rect = { x: number; y: number; w: number; h: number };

export type Lens = {
	cam: [number, number, number];
	/** focal length (CSS px) */
	f: number;
	/** where the lens axis meets the view, from its centre (CSS px) */
	shift: [number, number];
	focus: number;
	aperture: number;
};

export type CloudDraw = {
	dot: number;
	cell: number;
	morph: number;
	gain: number;
	alpha: number;
	edge: number;
	mode: number;
	work: number;
	workA: number;
	zone: [number, number, number];
	/** mid-tones between the two brightnesses fade toward the third number (busy plates) */
	cut: [number, number, number];
	add: number;
	/** share of the dots drawn (the buffer is shuffled) */
	share: number;
	/** near dots this much larger, far ones this much smaller */
	depth: number;
	/** width of a dot's soft rim (device px) */
	rim: number;
	/** a film whose frame colours the dots, and how far it does */
	film?: WebGLTexture | null;
	filmA?: number;
};

export type FlowDraw = { work: number; alpha: number; sizeK: number; rim: number };

export type PathDraw = {
	work: number;
	alpha: number;
	/** diameter of a head (CSS px) */
	dot: number;
	rim: number;
	/** aspect, horizon, plate height ÷ distance */
	plate: [number, number, number];
	/** distance of the near building and of the far one, and the u between which one gives way to the other */
	near: [number, number, number, number];
	/** the most ways drawn (the rows are in random order, so fewer of them is a thinner crowd) */
	ways: number;
};

export type FlowData = {
	count: number;
	/** p0 p1 p2 p3 (3 each), t (4), k (4) */
	f: Float32Array;
	/** colA, colB */
	c: Uint8Array;
	/** how far off (world units, along the view) the part that has to stay whole in view lies — the chart of a place
	 *  that holds one — so that a camera moved by the pointer can be held where that part stays in */
	depth?: number;
};

type GPU = { vao: WebGLVertexArrayObject; bufs: WebGLBuffer[]; count: number };
export type CloudGPU = GPU & { zRange: [number, number] };
export type FlowGPU = GPU;
export type PathGPU = GPU & { tex: WebGLTexture; steps: number; trail: number; period: number; gap: number; all: number };

type Prog = { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> };

/** Background of the stage: the darkest sky of the plates (see the notes). */
export const BG: [number, number, number] = [6 / 255, 13 / 255, 22 / 255];

function compile(gl: WebGL2RenderingContext, vs: string, fs: string): Prog {
	const mk = (type: number, src: string) => {
		const s = gl.createShader(type);
		if (!s) throw new Error('shader');
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'compile');
		return s;
	};
	const p = gl.createProgram();
	if (!p) throw new Error('program');
	const v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
	gl.attachShader(p, v);
	gl.attachShader(p, f);
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
	gl.deleteShader(v);
	gl.deleteShader(f);
	return { p, u: new Map() };
}

export class DotsGL {
	readonly gl: WebGL2RenderingContext;
	readonly maxPt: number;
	/** the most rows a texture can hold */
	readonly maxTex: number;
	private films = new Set<WebGLTexture>();
	private cloudP: Prog;
	private flowP: Prog;
	private pathP: Prog;
	private owned = new Set<GPU>();
	/** the browser has taken the context away at least once: what was made before is gone with it */
	private taken = false;
	private dpr = 1;
	private time = 0;

	constructor(readonly canvas: HTMLCanvasElement) {
		const gl = canvas.getContext('webgl2', {
			alpha: false,
			antialias: false,
			depth: false,
			stencil: false,
			premultipliedAlpha: true,
			powerPreference: 'high-performance'
		});
		if (!gl) throw new Error('no webgl2');
		this.gl = gl;
		// nothing made on a taken context may be deleted on the one given back
		canvas.addEventListener(
			'webglcontextlost',
			() => {
				this.taken = true;
				this.owned.clear();
			},
			{ once: true }
		);
		const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array | null;
		this.maxPt = range ? range[1] : 64;
		this.maxTex = (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 4096;
		this.cloudP = compile(gl, cloudVert, dotFrag);
		this.flowP = compile(gl, flowVert, dotFrag);
		this.pathP = compile(gl, pathVert, dotFrag);
	}

	private loc(pr: Prog, name: string) {
		if (!pr.u.has(name)) pr.u.set(name, this.gl.getUniformLocation(pr.p, name));
		return pr.u.get(name) ?? null;
	}

	setSize(w: number, h: number, dpr: number) {
		this.dpr = dpr;
		const cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
		if (this.canvas.width !== cw || this.canvas.height !== ch) {
			this.canvas.width = cw;
			this.canvas.height = ch;
		}
	}

	private attr(data: ArrayBufferView, usage: number) {
		const gl = this.gl;
		const b = gl.createBuffer();
		if (!b) throw new Error('buffer');
		gl.bindBuffer(gl.ARRAY_BUFFER, b);
		gl.bufferData(gl.ARRAY_BUFFER, data, usage);
		return b;
	}

	uploadCloud(c: Cloud): CloudGPU {
		const gl = this.gl;
		const vao = gl.createVertexArray();
		if (!vao) throw new Error('vao');
		gl.bindVertexArray(vao);
		const bufs: WebGLBuffer[] = [];
		const put = (data: ArrayBufferView, loc: number, type: number, norm: boolean) => {
			bufs.push(this.attr(data, gl.STATIC_DRAW));
			gl.enableVertexAttribArray(loc);
			gl.vertexAttribPointer(loc, 4, type, norm, 0, 0);
		};
		put(c.pos, 0, gl.FLOAT, false);
		put(c.uvr, 1, gl.FLOAT, false);
		put(c.col, 2, gl.UNSIGNED_BYTE, true);
		put(c.aux, 3, gl.FLOAT, false);
		gl.bindVertexArray(null);
		const g: CloudGPU = { vao, bufs, count: c.count, zRange: c.zRange };
		this.owned.add(g);
		return g;
	}

	uploadFlow(d: FlowData): FlowGPU {
		const gl = this.gl;
		const vao = gl.createVertexArray();
		if (!vao) throw new Error('vao');
		gl.bindVertexArray(vao);
		const fb = this.attr(d.f, gl.STATIC_DRAW);
		const stride = 20 * 4;
		[3, 3, 3, 3, 4, 4].reduce((off, size, loc) => {
			gl.enableVertexAttribArray(loc);
			gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off * 4);
			return off + size;
		}, 0);
		const cb = this.attr(d.c, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(6);
		gl.vertexAttribPointer(6, 4, gl.UNSIGNED_BYTE, true, 8, 0);
		gl.enableVertexAttribArray(7);
		gl.vertexAttribPointer(7, 4, gl.UNSIGNED_BYTE, true, 8, 4);
		gl.bindVertexArray(null);
		const g: FlowGPU = { vao, bufs: [fb, cb], count: d.count };
		this.owned.add(g);
		return g;
	}

	/** The ways of the air: a texture with one row for each way, and one vertex for each dot drawn. */
	uploadPaths(d: PathData, trail: number): PathGPU {
		const gl = this.gl;
		const tex = gl.createTexture();
		if (!tex) throw new Error('texture');
		gl.bindTexture(gl.TEXTURE_2D, tex);
		// read texel by texel: float textures need no extension for that
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, d.steps, d.rows, 0, gl.RGBA, gl.FLOAT, d.tex);
		gl.bindTexture(gl.TEXTURE_2D, null);
		const vao = gl.createVertexArray();
		if (!vao) throw new Error('vao');
		gl.bindVertexArray(vao);
		const bufs = [d.a, d.b].map((data, loc) => {
			const buf = this.attr(data, gl.STATIC_DRAW);
			gl.enableVertexAttribArray(loc);
			gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
			return buf;
		});
		gl.bindVertexArray(null);
		const g: PathGPU = { vao, bufs, count: d.count, tex, steps: d.steps, trail, period: d.period, gap: d.gap, all: d.all };
		this.owned.add(g);
		return g;
	}

	release(g: GPU) {
		if (!this.owned.has(g)) return;
		this.owned.delete(g);
		const gl = this.gl;
		gl.deleteVertexArray(g.vao);
		g.bufs.forEach((b) => gl.deleteBuffer(b));
		if ('tex' in g) gl.deleteTexture((g as PathGPU).tex);
	}

	begin(time: number) {
		const gl = this.gl;
		this.time = time;
		gl.disable(gl.SCISSOR_TEST);
		gl.viewport(0, 0, this.canvas.width, this.canvas.height);
		gl.clearColor(BG[0], BG[1], BG[2], 1);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
	}

	/** Everything drawn after this lands inside `r` (CSS px from the canvas's top-left corner). */
	view(r: Rect, lens: Lens, text: [number, number, number, number], textA: number, nav: number) {
		const gl = this.gl, d = this.dpr;
		const x = Math.round(r.x * d), w = Math.round(r.w * d), h = Math.round(r.h * d);
		const y = this.canvas.height - Math.round(r.y * d) - h;
		gl.enable(gl.SCISSOR_TEST);
		gl.viewport(x, y, w, h);
		gl.scissor(x, y, w, h);
		for (const pr of [this.cloudP, this.flowP, this.pathP]) {
			gl.useProgram(pr.p);
			gl.uniform3fv(this.loc(pr, 'uCam'), lens.cam);
			gl.uniform1f(this.loc(pr, 'uF'), lens.f);
			gl.uniform2f(this.loc(pr, 'uRes'), r.w, r.h);
			gl.uniform2fv(this.loc(pr, 'uShift'), lens.shift);
			gl.uniform1f(this.loc(pr, 'uDpr'), d);
			gl.uniform1f(this.loc(pr, 'uFocus'), lens.focus);
			gl.uniform1f(this.loc(pr, 'uAperture'), lens.aperture);
			gl.uniform1f(this.loc(pr, 'uMaxPt'), this.maxPt);
			gl.uniform1f(this.loc(pr, 'uTime'), this.time);
			gl.uniform4fv(this.loc(pr, 'uText'), text);
			gl.uniform1f(this.loc(pr, 'uTextA'), textA);
			gl.uniform1f(this.loc(pr, 'uNav'), nav);
		}
	}

	drawCloud(c: CloudGPU, d: CloudDraw) {
		if (d.alpha <= 0.002) return;
		const gl = this.gl, pr = this.cloudP;
		gl.useProgram(pr.p);
		gl.uniform2f(this.loc(pr, 'uZ'), c.zRange[0], c.zRange[1]);
		gl.uniform1f(this.loc(pr, 'uDot'), d.dot);
		gl.uniform1f(this.loc(pr, 'uCell'), d.cell);
		gl.uniform1f(this.loc(pr, 'uMorph'), d.morph);
		gl.uniform1f(this.loc(pr, 'uGain'), d.gain);
		gl.uniform1f(this.loc(pr, 'uAlpha'), d.alpha);
		gl.uniform1f(this.loc(pr, 'uEdge'), d.edge);
		gl.uniform1i(this.loc(pr, 'uMode'), d.mode);
		gl.uniform1f(this.loc(pr, 'uWork'), d.work);
		gl.uniform1f(this.loc(pr, 'uWorkA'), d.workA);
		gl.uniform3fv(this.loc(pr, 'uZone'), d.zone);
		gl.uniform3fv(this.loc(pr, 'uCut'), d.cut);
		gl.uniform1f(this.loc(pr, 'uAdd'), d.add);
		gl.uniform1f(this.loc(pr, 'uDepth'), d.depth);
		gl.uniform1f(this.loc(pr, 'uRim'), d.rim);
		const film = d.film && (d.filmA ?? 0) > 0 ? d.film : null;
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, film);
		gl.uniform1i(this.loc(pr, 'uFilm'), 1);
		gl.uniform1f(this.loc(pr, 'uFilmA'), film ? (d.filmA ?? 0) : 0);
		gl.bindVertexArray(c.vao);
		gl.drawArrays(gl.POINTS, 0, Math.max(1, Math.floor(c.count * Math.min(1, d.share))));
		gl.bindVertexArray(null);
		gl.bindTexture(gl.TEXTURE_2D, null);
		gl.activeTexture(gl.TEXTURE0);
	}

	/** A texture for the frames of a film. */
	makeFilm(): WebGLTexture {
		const gl = this.gl;
		const tex = gl.createTexture();
		if (!tex) throw new Error('texture');
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
		gl.bindTexture(gl.TEXTURE_2D, null);
		this.films.add(tex);
		return tex;
	}

	/** The film's current frame into its texture. */
	frame(tex: WebGLTexture, video: HTMLVideoElement) {
		const gl = this.gl;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
		gl.bindTexture(gl.TEXTURE_2D, null);
	}

	drawFlow(f: FlowGPU, d: FlowDraw) {
		if (d.alpha <= 0.002 || !f.count) return;
		const gl = this.gl, pr = this.flowP;
		gl.useProgram(pr.p);
		gl.uniform1f(this.loc(pr, 'uWork'), d.work);
		gl.uniform1f(this.loc(pr, 'uFlowA'), d.alpha);
		gl.uniform1f(this.loc(pr, 'uSizeK'), d.sizeK);
		gl.uniform1f(this.loc(pr, 'uAdd'), 1);
		gl.uniform1f(this.loc(pr, 'uRim'), d.rim);
		gl.bindVertexArray(f.vao);
		gl.drawArrays(gl.POINTS, 0, f.count);
		gl.bindVertexArray(null);
	}

	drawPaths(f: PathGPU, d: PathDraw) {
		if (d.alpha <= 0.002 || !f.count) return;
		const gl = this.gl, pr = this.pathP;
		gl.useProgram(pr.p);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, f.tex);
		gl.uniform1i(this.loc(pr, 'uPaths'), 0);
		gl.uniform1f(this.loc(pr, 'uSteps'), f.steps);
		gl.uniform1f(this.loc(pr, 'uTrail'), f.trail);
		gl.uniform1f(this.loc(pr, 'uWork'), d.work);
		gl.uniform1f(this.loc(pr, 'uPeriod'), f.period);
		gl.uniform1f(this.loc(pr, 'uGap'), f.gap);
		gl.uniform1f(this.loc(pr, 'uFlowA'), d.alpha);
		gl.uniform1f(this.loc(pr, 'uDotPx'), d.dot);
		gl.uniform3fv(this.loc(pr, 'uPlate'), d.plate);
		gl.uniform4fv(this.loc(pr, 'uNear'), d.near);
		gl.uniform1f(this.loc(pr, 'uAdd'), 1);
		gl.uniform1f(this.loc(pr, 'uRim'), d.rim);
		gl.bindVertexArray(f.vao);
		gl.drawArrays(gl.POINTS, 0, Math.min(f.count, Math.max(0, Math.round(d.ways)) * f.trail));
		gl.bindVertexArray(null);
		gl.bindTexture(gl.TEXTURE_2D, null);
	}

	dispose() {
		for (const g of [...this.owned]) this.release(g);
		const gl = this.gl;
		for (const t of this.films) gl.deleteTexture(t);
		this.films.clear();
		if (gl.isContextLost()) return;
		if (!this.taken) {
			gl.deleteProgram(this.cloudP.p);
			gl.deleteProgram(this.flowP.p);
			gl.deleteProgram(this.pathP.p);
		}
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}
