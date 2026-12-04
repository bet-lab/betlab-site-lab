// Small WebGL2 renderer: one program for the clouds, one for the bands, both drawing point sprites.
import type { Cloud } from './cloud.js';
import { bandVert, cloudVert, dotFrag } from './shaders.js';

export type Globals = {
	cam: [number, number, number];
	yaw: number;
	f: number;
	w: number;
	h: number;
	shift: number;
	shiftY: number;
	dpr: number;
	focus: number;
	aperture: number;
	time: number;
	add: number;
	text: [number, number, number, number];
	textA: number;
	nav: number;
};

export type CloudDraw = {
	origin: [number, number, number];
	dot: number;
	cell: number;
	morph: number;
	light: [number, number, number, number];
	dormant: number;
	gain: number;
};

export type BandDraw = {
	p: [number, number, number][];
	flow: number;
	width: number;
	alpha: number;
	size: number;
};

export type BandData = {
	count: number;
	lane: Float32Array;
	src: Float32Array;
	dst: Float32Array;
	colA: Uint8Array;
	colB: Uint8Array;
};

type GPU = { vao: WebGLVertexArrayObject; bufs: WebGLBuffer[]; count: number };
export type CloudGPU = GPU & { zRange: [number, number]; aspect: number };
export type BandGPU = GPU;

type Prog = { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> };

/** Background of the stage: the darkest sky of the plates (see notes). */
export const BG: [number, number, number] = [2 / 255, 9 / 255, 27 / 255];

function compile(gl: WebGL2RenderingContext, vs: string, fs: string): Prog {
	const mk = (type: number, src: string) => {
		const s = gl.createShader(type);
		if (!s) throw new Error('shader');
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
			throw new Error(gl.getShaderInfoLog(s) ?? 'compile');
		}
		return s;
	};
	const p = gl.createProgram();
	if (!p) throw new Error('program');
	const v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
	gl.attachShader(p, v);
	gl.attachShader(p, f);
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
		throw new Error(gl.getProgramInfoLog(p) ?? 'link');
	}
	gl.deleteShader(v);
	gl.deleteShader(f);
	return { p, u: new Map() };
}

export class DotsGL {
	readonly gl: WebGL2RenderingContext;
	readonly maxPt: number;
	private cloudP: Prog;
	private bandP: Prog;
	private owned = new Set<GPU>();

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
		const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array | null;
		this.maxPt = range ? range[1] : 64;
		this.cloudP = compile(gl, cloudVert, dotFrag);
		this.bandP = compile(gl, bandVert, dotFrag);
	}

	private loc(pr: Prog, name: string) {
		if (!pr.u.has(name)) pr.u.set(name, this.gl.getUniformLocation(pr.p, name));
		return pr.u.get(name) ?? null;
	}

	setSize(w: number, h: number, dpr: number) {
		const cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
		if (this.canvas.width !== cw || this.canvas.height !== ch) {
			this.canvas.width = cw;
			this.canvas.height = ch;
		}
	}

	private buffer(data: ArrayBufferView, loc: number, size: number, type: number, normalized: boolean) {
		const gl = this.gl;
		const b = gl.createBuffer();
		if (!b) throw new Error('buffer');
		gl.bindBuffer(gl.ARRAY_BUFFER, b);
		gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, size, type, normalized, 0, 0);
		return b;
	}

	uploadCloud(c: Cloud): CloudGPU {
		const gl = this.gl;
		const vao = gl.createVertexArray();
		if (!vao) throw new Error('vao');
		gl.bindVertexArray(vao);
		const bufs = [
			this.buffer(c.pos, 0, 4, gl.FLOAT, false),
			this.buffer(c.uvr, 1, 4, gl.FLOAT, false),
			this.buffer(c.col, 2, 4, gl.UNSIGNED_BYTE, true)
		];
		gl.bindVertexArray(null);
		const g: CloudGPU = { vao, bufs, count: c.count, zRange: c.zRange, aspect: c.aspect };
		this.owned.add(g);
		return g;
	}

	uploadBand(b: BandData): BandGPU {
		const gl = this.gl;
		const vao = gl.createVertexArray();
		if (!vao) throw new Error('vao');
		gl.bindVertexArray(vao);
		const bufs = [
			this.buffer(b.lane, 0, 4, gl.FLOAT, false),
			this.buffer(b.src, 1, 3, gl.FLOAT, false),
			this.buffer(b.dst, 2, 3, gl.FLOAT, false),
			this.buffer(b.colA, 3, 4, gl.UNSIGNED_BYTE, true),
			this.buffer(b.colB, 4, 4, gl.UNSIGNED_BYTE, true)
		];
		gl.bindVertexArray(null);
		const g: BandGPU = { vao, bufs, count: b.count };
		this.owned.add(g);
		return g;
	}

	release(g: GPU) {
		if (!this.owned.has(g)) return;
		this.owned.delete(g);
		const gl = this.gl;
		gl.deleteVertexArray(g.vao);
		g.bufs.forEach((b) => gl.deleteBuffer(b));
	}

	private common(pr: Prog, g: Globals) {
		const gl = this.gl;
		gl.useProgram(pr.p);
		gl.uniform3fv(this.loc(pr, 'uCam'), g.cam);
		gl.uniform1f(this.loc(pr, 'uYaw'), g.yaw);
		gl.uniform1f(this.loc(pr, 'uF'), g.f);
		gl.uniform2f(this.loc(pr, 'uRes'), g.w, g.h);
		gl.uniform1f(this.loc(pr, 'uShift'), g.shift);
		gl.uniform1f(this.loc(pr, 'uShiftY'), g.shiftY);
		gl.uniform1f(this.loc(pr, 'uDpr'), g.dpr);
		gl.uniform1f(this.loc(pr, 'uFocus'), g.focus);
		gl.uniform1f(this.loc(pr, 'uAperture'), g.aperture);
		gl.uniform1f(this.loc(pr, 'uMaxPt'), this.maxPt);
		gl.uniform1f(this.loc(pr, 'uTime'), g.time);
		gl.uniform4fv(this.loc(pr, 'uText'), g.text);
		gl.uniform1f(this.loc(pr, 'uTextA'), g.textA);
		gl.uniform1f(this.loc(pr, 'uNav'), g.nav);
		gl.uniform1f(this.loc(pr, 'uAdd'), g.add);
	}

	begin(g: Globals) {
		const gl = this.gl;
		gl.viewport(0, 0, this.canvas.width, this.canvas.height);
		gl.clearColor(BG[0], BG[1], BG[2], 1);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		this.common(this.cloudP, g);
		this.common(this.bandP, g);
	}

	drawCloud(c: CloudGPU, d: CloudDraw) {
		const gl = this.gl, pr = this.cloudP;
		gl.useProgram(pr.p);
		gl.uniform3fv(this.loc(pr, 'uOrigin'), d.origin);
		gl.uniform2f(this.loc(pr, 'uZ'), c.zRange[0], c.zRange[1]);
		gl.uniform1f(this.loc(pr, 'uAspect'), c.aspect);
		gl.uniform1f(this.loc(pr, 'uDot'), d.dot);
		gl.uniform1f(this.loc(pr, 'uCell'), d.cell);
		gl.uniform1f(this.loc(pr, 'uMorph'), d.morph);
		gl.uniform4fv(this.loc(pr, 'uLight'), d.light);
		gl.uniform1f(this.loc(pr, 'uDormant'), d.dormant);
		gl.uniform1f(this.loc(pr, 'uGain'), d.gain);
		gl.bindVertexArray(c.vao);
		gl.drawArrays(gl.POINTS, 0, c.count);
		gl.bindVertexArray(null);
	}

	drawBand(b: BandGPU, d: BandDraw) {
		const gl = this.gl, pr = this.bandP;
		gl.useProgram(pr.p);
		gl.uniform3fv(this.loc(pr, 'uP'), d.p.flat());
		gl.uniform1f(this.loc(pr, 'uFlow'), d.flow);
		gl.uniform1f(this.loc(pr, 'uWidth'), d.width);
		gl.uniform1f(this.loc(pr, 'uBandA'), d.alpha);
		gl.uniform1f(this.loc(pr, 'uSize'), d.size);
		gl.bindVertexArray(b.vao);
		gl.drawArrays(gl.POINTS, 0, b.count);
		gl.bindVertexArray(null);
	}

	dispose() {
		for (const g of [...this.owned]) this.release(g);
		const gl = this.gl;
		if (gl.isContextLost()) return;
		gl.deleteProgram(this.cloudP.p);
		gl.deleteProgram(this.bandP.p);
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}
