// A photograph in dots. They stay where they are, so they go to the graphics card once, however many there are; what
// changes is told by the group a dot belongs to: where it stands and how large it is, how much of it is there, where
// what leaves it goes, how far a breath lifts it, and how much of another light falls on it. The dots that move
// (stipple.ts) are drawn over it.
import type { RGB } from './stipple.js';

/** How the dots are written. `runs`: for each level of detail and each group how many dots there are; then of every dot
 *  how far it is across and down from the one before it, and its tone, a letter each (three where it is far). */
export type Photo = { runs: readonly (readonly number[])[]; x: string; y: string; tone: string };

/** the most groups there can be, and by what each of them is told */
export const GROUPS = 64;
const ONE = 4096, MIDDLE = 44, FAR = 89;
/** the letters are those one can type, from ! on, but for ' and \ */
const letter = (c: number) => c - 33 - (c > 39 ? 1 : 0) - (c > 92 ? 1 : 0);
function read(s: string, n: number): Float32Array {
	const out = new Float32Array(n);
	for (let i = 0, j = 0, at = 0; i < n; i++) {
		let v = letter(s.charCodeAt(j++));
		if (v === FAR) {
			v = letter(s.charCodeAt(j)) * 91 + letter(s.charCodeAt(j + 1)) - ONE;
			j += 2;
		} else v -= MIDDLE;
		out[i] = (at += v) / ONE;
	}
	return out;
}

export class Plate {
	readonly n: number;
	/** the first of them, which are spread as evenly as the whole: enough for a small picture */
	readonly few: number;
	/** where each is, in widths of the photograph; its tone, its group, a number of its own and how far up in its group it is (0…255) */
	readonly at: Float32Array;
	readonly of: Uint8Array;
	/** By group, px: the photograph's upper left corner and its width, and how much larger its dots are than others. */
	readonly put = new Float32Array(4 * GROUPS);
	/** px: the size of its darkest and of its lightest dots */
	least = 0.44;
	most = 0.84;
	/** how many dots are drawn */
	upto: number;
	/** px: where it comes out of the dark at its left side, and where it goes into it at its foot */
	edge: [x0: number, x1: number, y0: number, y1: number] = [-2, -1, 1e6, 2e6];
	/** the light of its dark and of its light dots, and the other light a group can stand in */
	dark: RGB = [212, 224, 242];
	light: RGB = [246, 245, 243];
	other: RGB = [255, 150, 110];
	/** By group: how much of it is there (0…1); how far to the side what is not there has gone, px; how far its upper
	 *  end is lifted, px; how much of the other light it has (0…1). */
	readonly by = new Float32Array(4 * GROUPS);
	constructor({ runs, x, y, tone }: Photo) {
		const n = (this.n = runs.reduce((a, r) => a + r[2], 0)), xs = read(x, n), ys = read(y, n), high = new Map<number, [number, number]>();
		this.few = runs.reduce((a, r) => a + (r[0] ? 0 : r[2]), 0);
		this.upto = n;
		this.at = new Float32Array(2 * n);
		this.of = new Uint8Array(4 * n);
		const group = new Uint8Array(n);
		let i = 0;
		for (const [, g, count] of runs)
			for (let k = 0; k < count; k++, i++) {
				group[i] = g;
				const h = high.get(g) ?? [Infinity, -Infinity];
				high.set(g, [Math.min(h[0], ys[i]), Math.max(h[1], ys[i])]);
			}
		for (i = 0; i < n; i++) {
			const [a, b] = high.get(group[i])!;
			this.at.set([xs[i], ys[i]], 2 * i);
			// one after another along a way they are numbered so that any part of them lies evenly
			this.of.set([(tone.charCodeAt(i) - 97) * 17, group[i], 255 * ((i * 0.618034) % 1), 255 * (1 - (ys[i] - a) / (b - a || 1))], 4 * i);
		}
		for (let g = 0; g < GROUPS; g++) this.by[4 * g] = 1;
	}
	/** lays all of the photograph, or one group of it, out: its upper left corner and its width, px */
	lie(left: number, top: number, wide: number, size = 1, group?: number) {
		for (let g = group ?? 0; g < (group === undefined ? GROUPS : group + 1); g++) this.put.set([left, top, wide, size], 4 * g);
	}
	/** every dot of the photograph as it lies in the picture: its place, px, and its group */
	each(use: (x: number, y: number, group: number, tone: number) => void, n = this.n) {
		const { at, of, put } = this;
		for (let i = 0; i < n; i++) {
			const g = 4 * of[4 * i + 1];
			use(put[g] + at[2 * i] * put[g + 2], put[g + 1] + at[2 * i + 1] * put[g + 2], of[4 * i + 1], of[4 * i] / 255);
		}
	}
	/** how much of the picture comes out of the dark at a place */
	shown(x: number, y: number) {
		const [x0, x1, y0, y1] = this.edge, s = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
		return s((x - x0) / (x1 - x0)) * (1 - s((y - y0) / (y1 - y0)));
	}
}

const VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aAt;
layout(location = 1) in vec4 aOf;
uniform vec2 uRes;
uniform float uUp;
uniform float uDpr;
uniform vec4 uPut[${GROUPS}];
uniform vec2 uSize;
uniform vec4 uEdge;
uniform vec3 uDark;
uniform vec3 uLight;
uniform vec3 uOther;
uniform vec4 uBy[${GROUPS}];
out vec4 vCol;
out float vPx;
void main() {
	int g = int(aOf.y * 255.0 + 0.5);
	vec4 by = uBy[g], put = uPut[g];
	// they go in turn, each in its own time, and drift to the side as they do
	float gone = 1.0 - smoothstep(0.6 * aOf.z, 0.6 * aOf.z + 0.4, by.x);
	vec2 at = put.xy + aAt * put.z;
	at += gone * by.y * vec2(0.5 + aOf.z, -0.35 * aOf.w);
	at.y -= by.z * smoothstep(0.3, 0.8, aOf.w);
	float a = mix(0.24, 1.0, aOf.x) * (1.0 - gone) * smoothstep(uEdge.x, uEdge.y, at.x) * (1.0 - smoothstep(uEdge.z, uEdge.w, at.y));
	vPx = 2.0 * mix(uSize.x, uSize.y, aOf.x) * put.w * uDpr + 1.0;
	gl_Position = a < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(at.x / uRes.x * 2.0 - 1.0, 1.0 - (at.y + uUp) / uRes.y * 2.0, 0.0, 1.0);
	gl_PointSize = vPx;
	vCol = vec4(mix(mix(uDark, uLight, aOf.x), uOther, by.w), a);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec4 vCol;
in float vPx;
out vec4 o;
void main() {
	float d = length(gl_PointCoord - 0.5) * vPx, a = vCol.a * clamp((vPx * 0.5 - d) / 1.6, 0.0, 1.0);
	o = vec4(vCol.rgb * a, a * 0.45);
}`;

/** What prints a photograph's dots on a canvas of the card's. */
export class Print {
	private readonly prog: WebGLProgram;
	private readonly vao: WebGLVertexArrayObject;
	private readonly at: WebGLBuffer;
	private readonly of: WebGLBuffer;
	private readonly set: Record<string, WebGLUniformLocation | null> = {};
	private had: Plate | null = null;
	constructor(
		private readonly gl: WebGL2RenderingContext,
		program: (vert: string, frag: string) => WebGLProgram
	) {
		this.prog = program(VERT, FRAG);
		for (const name of ['uRes', 'uUp', 'uDpr', 'uPut', 'uSize', 'uEdge', 'uDark', 'uLight', 'uOther', 'uBy']) this.set[name] = gl.getUniformLocation(this.prog, name);
		this.vao = gl.createVertexArray()!;
		gl.bindVertexArray(this.vao);
		this.at = gl.createBuffer()!;
		gl.bindBuffer(gl.ARRAY_BUFFER, this.at);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
		this.of = gl.createBuffer()!;
		gl.bindBuffer(gl.ARRAY_BUFFER, this.of);
		gl.enableVertexAttribArray(1);
		gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0);
	}
	draw(p: Plate, w: number, h: number, dpr: number, up: number) {
		const { gl, set } = this, rgb = ([r, g, b]: RGB) => [r / 255, g / 255, b / 255] as const;
		if (this.had !== p) {
			for (const [buf, data] of [[this.at, p.at], [this.of, p.of]] as const) {
				gl.bindBuffer(gl.ARRAY_BUFFER, buf);
				gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
			}
			this.had = p;
		}
		gl.useProgram(this.prog);
		gl.uniform2f(set.uRes, w, h);
		gl.uniform1f(set.uUp, up);
		gl.uniform1f(set.uDpr, dpr);
		gl.uniform4fv(set.uPut, p.put);
		gl.uniform2f(set.uSize, p.least, p.most);
		gl.uniform4f(set.uEdge, ...p.edge);
		gl.uniform3f(set.uDark, ...rgb(p.dark));
		gl.uniform3f(set.uLight, ...rgb(p.light));
		gl.uniform3f(set.uOther, ...rgb(p.other));
		gl.uniform4fv(set.uBy, p.by);
		gl.bindVertexArray(this.vao);
		gl.drawArrays(gl.POINTS, 0, p.upto);
	}
}
