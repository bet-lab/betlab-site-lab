// A picture drawn in the site's own dots, for the pages inside. A page says in GLSL what light there is at a place of
// its picture; this lays a dot on every cell of a grid and gives it that light. Cells, dots and glow are the landing's
// (engine/grain.ts, engine/post.ts), so what a page draws here looks as if it were cut from the same night.
//
// The page's GLSL (`ink`) has to hold
//     vec4 ink(inout vec2 p, vec2 cell, vec3 r)
// p: where the dot is, in CSS px from the picture's top left. It may be moved.
// cell: the dot's column and row (with `count`: its number, as remainder and quotient of 256)
// r: three numbers of the dot's own, 0…1, the same in every frame
// It answers the dot's light (sRGB; brighter than 1 glows) and its size (1 the usual dot, 0 none).
//
// Under the dots a page may draw the same picture whole (`back`), a photograph that comes apart into dots:
//     vec3 back(vec2 p)
//
// At hand in both: uRes (the picture's size, CSS px), uTime (s), uCell (a cell's side, CSS px), hash(vec2), noise(vec2).
import { GRAIN } from '../engine/grain.js';
import { Post } from '../engine/post.js';
import { beat, fineness } from '../engine/ratio.js';

/** one to four numbers: float … vec4; more: an array of floats */
export type Value = number | readonly number[] | Float32Array;
/** numbers for a texture, one to four a texel, 0…255 or floats; read with texelFetch */
export type Numbers = { w: number; h: number; data: Uint8Array | Float32Array; per: 1 | 2 | 4 };
export type Picture = ImageBitmap | HTMLImageElement | HTMLCanvasElement | HTMLVideoElement;

export type FieldSpec = {
	ink: string;
	/** the smooth picture under the dots; without it, the ground alone */
	back?: string;
	/** what the GLSL reads by name (it declares them itself: `uniform float uLit;`), asked for before every drawing */
	values?: () => Record<string, Value>;
	/** what it reads as `uniform sampler2D <name>;` */
	pictures?: Record<string, Picture | Numbers>;
	/** this many dots without a grid, in place of one a cell; a function is asked for before every drawing */
	count?: number | (() => number);
	/** side of a cell on a wide and on a phone window (CSS px) */
	cell?: [number, number];
	/** how far a dot may stand from the middle of its cell (share of the cell); asked for before every drawing */
	loose?: number | (() => number);
	/** dots add their light where they lie over one another (1), or cover (0) */
	add?: number;
	glow?: number;
	/** how bright a light has to be to glow */
	knee?: number;
	/** the ground */
	ground?: [number, number, number];
};

/** the night the places stand in */
export const NIGHT: [number, number, number] = [6 / 255, 13 / 255, 22 / 255];

const head = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec2 uRes;
uniform float uTime;
uniform float uCell;
uniform float uDpr;
float hash(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

const dotVert = (ink: string) => /* glsl */ `${head}
uniform float uLoose;
uniform float uMaxPt;
uniform int uCols;
uniform bool uGrid;
out vec3 vCol;
out float vPx;
${ink}
void main() {
	int n = gl_VertexID, wide = uGrid ? uCols : 256;
	vec2 cell = vec2(float(n % wide), float(n / wide));
	vec3 r = vec3(hash(cell + 0.5), hash(cell + 71.5), hash(cell + 193.5));
	vec2 p = uGrid ? (cell + 0.5 + (r.xy - 0.5) * uLoose) * uCell : vec2(0.0);
	vec4 k = ink(p, cell, r);
	float size = uCell * ${GRAIN.fill.toFixed(2)} * k.a;
	vPx = min(size * uDpr + 1.0, uMaxPt);
	vCol = max(k.rgb, 0.0);
	bool none = k.a <= 0.0 || max(vCol.r, max(vCol.g, vCol.b)) < 0.004;
	gl_Position = none ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
	gl_PointSize = none ? 0.0 : vPx;
}
`;

const dotFrag = /* glsl */ `#version 300 es
precision highp float;
in vec3 vCol;
in float vPx;
uniform float uAdd;
out vec4 o;
void main() {
	float r = length(gl_PointCoord * 2.0 - 1.0);
	float a = 1.0 - smoothstep(1.0 - ${GRAIN.rim.toFixed(1)} / vPx, 1.0, r);
	if (a <= 0.002) discard;
	o = vec4(vCol * a, a * (1.0 - uAdd));
}
`;

const backVert = /* glsl */ `#version 300 es
void main() {
	gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0);
}
`;

const backFrag = (back: string) => /* glsl */ `${head}
out vec4 o;
${back}
void main() {
	o = vec4(max(back(vec2(gl_FragCoord.x / uDpr, uRes.y - gl_FragCoord.y / uDpr)), 0.0), 1.0);
}
`;

const program = (gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram => {
	const p = gl.createProgram();
	if (!p) throw new Error('program');
	for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
		const s = gl.createShader(type);
		if (!s) throw new Error('shader');
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'compile');
		gl.attachShader(p, s);
		gl.deleteShader(s);
	}
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
	return p;
};

const isNumbers = (x: Picture | Numbers): x is Numbers => 'data' in x && 'per' in x;

/** a program, with where its numbers go */
type Drawn = { p: WebGLProgram; at: Map<string, WebGLUniformLocation | null> };

/** Throws where there is no WebGL2: the page then shows what it has without the picture. */
export class Field {
	private gl: WebGL2RenderingContext;
	private dots: Drawn;
	private back: Drawn | null;
	private vao: WebGLVertexArrayObject;
	private post: Post | null;
	private tex = new Map<string, WebGLTexture>();
	private w = 0;
	private h = 0;
	private dpr = 1;
	private side = 3.3;
	private maxPt: number;

	constructor(
		private canvas: HTMLCanvasElement,
		private spec: FieldSpec
	) {
		const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
		if (!gl) throw new Error('webgl2');
		this.gl = gl;
		this.maxPt = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
		this.dots = { p: program(gl, dotVert(spec.ink), dotFrag), at: new Map() };
		this.back = spec.back ? { p: program(gl, backVert, backFrag(spec.back)), at: new Map() } : null;
		const vao = gl.createVertexArray();
		if (!vao) throw new Error('vao');
		this.vao = vao;
		this.post = Post.make(gl, (v, f) => program(gl, v, f));
		for (const [name, x] of Object.entries(spec.pictures ?? {})) this.picture(name, x);
	}

	private loc(d: Drawn, name: string) {
		if (!d.at.has(name)) d.at.set(name, this.gl.getUniformLocation(d.p, name));
		return d.at.get(name) ?? null;
	}

	/** Gives the GLSL a picture or a sheet of numbers, or a new one in its place. */
	picture(name: string, x: Picture | Numbers) {
		const gl = this.gl;
		const tex = this.tex.get(name) ?? gl.createTexture();
		if (!tex) throw new Error('texture');
		this.tex.set(name, tex);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		const numbers = isNumbers(x);
		if (numbers) {
			const i = x.per === 1 ? 0 : x.per === 2 ? 1 : 2, float = x.data instanceof Float32Array;
			const inside = float ? [gl.R32F, gl.RG32F, gl.RGBA32F][i] : [gl.R8, gl.RG8, gl.RGBA8][i];
			gl.texImage2D(gl.TEXTURE_2D, 0, inside, x.w, x.h, 0, [gl.RED, gl.RG, gl.RGBA][i], float ? gl.FLOAT : gl.UNSIGNED_BYTE, x.data);
		} else {
			gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, x);
			gl.generateMipmap(gl.TEXTURE_2D);
		}
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, numbers ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, numbers ? gl.NEAREST : gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.bindTexture(gl.TEXTURE_2D, null);
	}

	/** (the dots of a phone are finer than its pixels at 2: it draws at up to 2.5) */
	private fine(w: number, h: number) {
		return fineness(w, h, window.innerWidth < 600 ? 2.5 : 2);
	}

	/** The picture's size (CSS px). The canvas itself is sized by the page's styles. */
	size(w: number, h: number) {
		if (w < 1 || h < 1) return;
		const dpr = this.fine(w, h);
		this.w = w;
		this.h = h;
		this.dpr = dpr;
		const [wide, phone] = this.spec.cell ?? GRAIN.cell;
		this.side = window.innerWidth < 600 ? phone : wide;
		const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
		if (this.canvas.width !== W || this.canvas.height !== H) {
			this.canvas.width = W;
			this.canvas.height = H;
		}
		if (this.post && !this.post.size(W, H)) {
			this.post.dispose();
			this.post = null;
		}
	}

	/** Hands a program the picture's size, the clock, and what the page gives. */
	private use(d: Drawn, time: number, given: [string, Value][]) {
		const gl = this.gl;
		gl.useProgram(d.p);
		gl.uniform2f(this.loc(d, 'uRes'), this.w, this.h);
		gl.uniform1f(this.loc(d, 'uTime'), time);
		gl.uniform1f(this.loc(d, 'uCell'), this.side);
		gl.uniform1f(this.loc(d, 'uDpr'), this.dpr);
		for (const [name, x] of given) {
			const at = this.loc(d, name);
			if (!at) continue;
			if (typeof x === 'number') gl.uniform1f(at, x);
			else if (x.length === 2) gl.uniform2f(at, x[0], x[1]);
			else if (x.length === 3) gl.uniform3f(at, x[0], x[1], x[2]);
			else if (x.length === 4) gl.uniform4f(at, x[0], x[1], x[2], x[3]);
			else gl.uniform1fv(at, x);
		}
		let unit = 0;
		for (const [name, tex] of this.tex) {
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.uniform1i(this.loc(d, name), unit++);
		}
	}

	draw(time: number) {
		const { gl, spec, w, h, side } = this;
		if (!w || gl.isContextLost()) return;
		beat();
		if (this.fine(w, h) !== this.dpr) this.size(w, h);
		const given = Object.entries(spec.values?.() ?? {});
		const [r, g, b] = spec.ground ?? NIGHT;
		this.post?.begin();
		if (!this.post) gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.viewport(0, 0, this.canvas.width, this.canvas.height);
		gl.clearColor(r, g, b, 1);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.bindVertexArray(this.vao);
		if (this.back) {
			gl.disable(gl.BLEND);
			this.use(this.back, time, given);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		}
		this.use(this.dots, time, given);
		const cols = Math.ceil(w / side), rows = Math.ceil(h / side), at = (name: string) => this.loc(this.dots, name);
		gl.uniform1f(at('uLoose'), typeof spec.loose === 'function' ? spec.loose() : (spec.loose ?? 0.72));
		gl.uniform1f(at('uMaxPt'), this.maxPt);
		gl.uniform1i(at('uCols'), cols);
		gl.uniform1i(at('uGrid'), spec.count ? 0 : 1);
		gl.uniform1f(at('uAdd'), spec.add ?? 0);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.drawArrays(gl.POINTS, 0, (typeof spec.count === 'function' ? spec.count() : spec.count) ?? cols * rows);
		gl.bindVertexArray(null);
		this.post?.end(spec.glow ?? 0.3, spec.knee ?? 0.75);
	}

	dispose() {
		const gl = this.gl;
		this.post?.dispose();
		for (const t of this.tex.values()) gl.deleteTexture(t);
		gl.deleteVertexArray(this.vao);
		gl.deleteProgram(this.dots.p);
		if (this.back) gl.deleteProgram(this.back.p);
		// (a browser keeps only so many of these alive, and lets go of one that is not used only when it likes)
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}
