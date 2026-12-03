// L1 WebGL2 renderer: one canvas, one or more panes (rectangles in canvas css px), each pane a
// photo placed like CSS `object-fit: cover` with an adjustable focus, plus up to MAX_LENSES
// lenses that show the pane's reading. Browser-only.
import { MAX_LENSES, MODES, frag, vert, type Mode } from './shader.js';
import type { Cover } from './geom.js';

export type LensIn = { x: number; y: number; r: number; open: number };

export type PaneFrame = {
	/** pane rect in canvas css px */
	x: number;
	y: number;
	w: number;
	h: number;
	cover: Cover;
	mode: Mode;
	lenses: LensIn[];
	dim?: number;
	shade?: number;
	full?: boolean;
	/** second photo opening as an iris from the pane centre (papers window) */
	second?: { tex: number; cover: Cover; mode: Mode; iris: number } | null;
	tex: number;
};

const textures = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(url: string): Promise<HTMLImageElement> {
	let p = textures.get(url);
	if (!p) {
		p = new Promise((resolve, reject) => {
			const img = new Image();
			img.decoding = 'async';
			img.onload = () => resolve(img);
			img.onerror = () => reject(new Error(`image ${url}`));
			img.src = url;
		});
		textures.set(url, p);
	}
	return p;
}

let available: boolean | null = null;
export function webglAvailable(): boolean {
	if (available === null) {
		try {
			available = !!sharedGL();
		} catch {
			available = false;
		}
	}
	return available;
}

export class LensGL {
	private gl: WebGL2RenderingContext;
	private prog: WebGLProgram;
	private vao: WebGLVertexArrayObject;
	private buf: WebGLBuffer;
	private texs: WebGLTexture[] = [];
	private u: Record<string, WebGLUniformLocation | null> = {};
	private lensData = new Float32Array(MAX_LENSES * 4);
	dpr = 1;
	lost = false;

	constructor(private canvas: HTMLCanvasElement) {
		const gl = canvas.getContext('webgl2', {
			antialias: false,
			alpha: false,
			depth: false,
			stencil: false,
			premultipliedAlpha: false,
			preserveDrawingBuffer: true,
			powerPreference: 'high-performance'
		});
		if (!gl) throw new Error('webgl2 unavailable');
		this.gl = gl;
		canvas.addEventListener('webglcontextlost', this.onLost);
		const sh = (type: number, src: string) => {
			const s = gl.createShader(type)!;
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
			return s;
		};
		const prog = gl.createProgram()!;
		gl.attachShader(prog, sh(gl.VERTEX_SHADER, vert));
		gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag));
		gl.linkProgram(prog);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
		this.prog = prog;
		for (const n of [
			'uImg',
			'uImg2',
			'uRes',
			'uCover',
			'uCover2',
			'uIris',
			'uMode',
			'uMode2',
			'uLens',
			'uCount',
			'uDpr',
			'uDim',
			'uShade',
			'uFull'
		])
			this.u[n] = gl.getUniformLocation(prog, n);
		this.vao = gl.createVertexArray()!;
		gl.bindVertexArray(this.vao);
		this.buf = gl.createBuffer()!;
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
		const loc = gl.getAttribLocation(prog, 'aPos');
		gl.enableVertexAttribArray(loc);
		gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
	}

	private onLost = (e: Event) => {
		e.preventDefault();
		this.lost = true;
	};

	get source(): HTMLCanvasElement {
		return this.canvas;
	}

	/** upload an image, returns its texture index */
	addTexture(img: HTMLImageElement): number {
		const gl = this.gl;
		const t = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
		gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		this.texs.push(t);
		return this.texs.length - 1;
	}

	/** grow the drawing buffer to at least W×H device px (never shrinks: several scenes share it) */
	ensure(W: number, H: number) {
		W = Math.ceil(W);
		H = Math.ceil(H);
		if (this.canvas.width < W || this.canvas.height < H) {
			this.canvas.width = Math.max(this.canvas.width, W);
			this.canvas.height = Math.max(this.canvas.height, H);
		}
	}

	/** draw panes into the top-left w×h (css px) region at device ratio dpr */
	render(panes: PaneFrame[], w: number, h: number, dpr: number, clear = [0.043, 0.047, 0.051]) {
		if (this.lost) return;
		const gl = this.gl;
		const d = (this.dpr = Math.min(2, Math.max(1, dpr)));
		this.ensure(w * d, h * d);
		gl.useProgram(this.prog);
		gl.bindVertexArray(this.vao);
		const rh = Math.round(h * d);
		gl.enable(gl.SCISSOR_TEST);
		gl.scissor(0, this.canvas.height - rh, Math.round(w * d), rh);
		gl.viewport(0, 0, this.canvas.width, this.canvas.height);
		gl.clearColor(clear[0], clear[1], clear[2], 1);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.disable(gl.SCISSOR_TEST);
		for (const p of panes) {
			const tex = this.texs[p.tex];
			if (!tex) continue;
			const px = Math.round(p.x * d);
			const pw = Math.round(p.w * d);
			const ph = Math.round(p.h * d);
			const py = this.canvas.height - Math.round(p.y * d) - ph;
			if (pw <= 0 || ph <= 0) continue;
			gl.viewport(px, py, pw, ph);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.uniform1i(this.u.uImg, 0);
			const sec = p.second;
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, sec ? this.texs[sec.tex] : tex);
			gl.uniform1i(this.u.uImg2, 1);
			gl.uniform2f(this.u.uRes, pw, ph);
			const c = p.cover;
			gl.uniform4f(this.u.uCover, c.x * d, c.y * d, c.w * d, c.h * d);
			const c2 = sec ? sec.cover : c;
			gl.uniform4f(this.u.uCover2, c2.x * d, c2.y * d, c2.w * d, c2.h * d);
			gl.uniform1f(this.u.uIris, sec ? sec.iris * d : -1);
			gl.uniform1i(this.u.uMode, MODES[p.mode]);
			gl.uniform1i(this.u.uMode2, MODES[sec ? sec.mode : p.mode]);
			const n = Math.min(MAX_LENSES, p.lenses.length);
			this.lensData.fill(0);
			for (let i = 0; i < n; i++) {
				const l = p.lenses[i];
				this.lensData[i * 4] = l.x * d;
				this.lensData[i * 4 + 1] = l.y * d;
				this.lensData[i * 4 + 2] = l.r * d;
				this.lensData[i * 4 + 3] = l.open;
			}
			gl.uniform4fv(this.u.uLens, this.lensData);
			gl.uniform1i(this.u.uCount, n);
			gl.uniform1f(this.u.uDpr, d);
			gl.uniform1f(this.u.uDim, p.dim ?? 1);
			gl.uniform1f(this.u.uShade, p.shade ?? 0.35);
			gl.uniform1f(this.u.uFull, p.full ? 1 : 0);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		}
	}

	dispose() {
		const gl = this.gl;
		this.canvas.removeEventListener('webglcontextlost', this.onLost);
		for (const t of this.texs) gl.deleteTexture(t);
		gl.deleteBuffer(this.buf);
		gl.deleteVertexArray(this.vao);
		gl.deleteProgram(this.prog);
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

// ---------- one shared context for every scene ----------
// Each scene draws into its own 2D canvas by rendering here and copying the region over in the same
// task, so the page holds a single WebGL context however many scenes it has.

let shared: LensGL | null = null;
const texIndex = new Map<string, Promise<number>>();

export function sharedGL(): LensGL {
	if (!shared || shared.lost) {
		shared = new LensGL(document.createElement('canvas'));
		texIndex.clear();
	}
	return shared;
}

export function sharedTexture(url: string): Promise<number> {
	const r = sharedGL();
	let p = texIndex.get(url);
	if (!p) {
		p = loadImage(url).then((img) => r.addTexture(img));
		texIndex.set(url, p);
	}
	return p;
}

/** render panes for a w×h (css px) scene and copy them into the scene's 2D canvas */
export function drawScene(ctx: CanvasRenderingContext2D, panes: PaneFrame[], w: number, h: number, dpr: number) {
	const r = sharedGL();
	if (r.lost) return;
	r.render(panes, w, h, dpr);
	const d = r.dpr;
	const W = Math.round(w * d);
	const H = Math.round(h * d);
	if (ctx.canvas.width !== W || ctx.canvas.height !== H) {
		ctx.canvas.width = W;
		ctx.canvas.height = H;
	}
	ctx.drawImage(r.source, 0, 0, W, H, 0, 0, W, H);
}
