// The dots of a scene on an area page: the same kind the places at the head of the page are made of, soft
// discs of light on the night's ground, each with a place, a size and a colour to go to. The scene sets where
// they go; here they glide there and are drawn, all in one call (WebGL2; a plain canvas where there is none).
// A dot larger than GLOW_FROM is a glow: it fades out from its middle. The fine lines of ink.ts lie under them, and
// between the two the dots of a photograph, which have a way of their own (plate.ts).
import type { Ink } from './ink.js';
import { clamp, mix } from './math.js';
import { ModelPrint, type Model } from './model.js';
import { Print, type Plate } from './plate.js';

/** the size from which a dot is a glow, px */
export const GLOW_FROM = 12;

export type RGB = readonly [number, number, number];
export const tint = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** the colour of a thread that lies among many: a richer one, since together they go to white */
export const rich = ([r, g, b]: RGB, k = 1.5): RGB => [255 * (r / 255) ** k, 255 * (g / 255) ** k, 255 * (b / 255) ** k];

const FIELDS = ['x', 'y', 'r', 'cr', 'cg', 'cb', 'a', 'tx', 'ty', 'tr', 'tcr', 'tcg', 'tcb', 'ta', 'pace', 'k', 'dx', 'dy'] as const;

export class Stipple {
	n = 0;
	private cap = 0;
	/** where each dot is (px), its size (px), its colour (0…255) and strength (0…1); the same with a t: where it is going */
	x!: Float32Array;
	y!: Float32Array;
	r!: Float32Array;
	cr!: Float32Array;
	cg!: Float32Array;
	cb!: Float32Array;
	a!: Float32Array;
	tx!: Float32Array;
	ty!: Float32Array;
	tr!: Float32Array;
	tcr!: Float32Array;
	tcg!: Float32Array;
	tcb!: Float32Array;
	ta!: Float32Array;
	/** how fast it goes (1/s), a number of its own (0…1), a drift around its place (px) */
	pace!: Float32Array;
	k!: Float32Array;
	dx!: Float32Array;
	dy!: Float32Array;
	/** 1 where something else leads the dot to its place (ink.ts) */
	led = new Uint8Array(0);

	private room(cap: number) {
		if (cap <= this.cap) return;
		const to = Math.max(cap, this.cap * 2, 4096);
		for (const f of FIELDS) {
			const b = new Float32Array(to);
			if (this.cap) b.set(this[f]);
			this[f] = b;
		}
		const led = new Uint8Array(to);
		led.set(this.led);
		this.led = led;
		this.cap = to;
	}
	clear() {
		this.n = 0;
	}
	/** a new dot, already at its place */
	put(x: number, y: number, r: number, c: RGB, a: number, k = 0.5, pace = 5): number {
		this.room(this.n + 1);
		const i = this.n++;
		this.x[i] = this.tx[i] = x;
		this.y[i] = this.ty[i] = y;
		this.r[i] = this.tr[i] = r;
		this.cr[i] = this.tcr[i] = c[0];
		this.cg[i] = this.tcg[i] = c[1];
		this.cb[i] = this.tcb[i] = c[2];
		this.a[i] = this.ta[i] = a;
		this.k[i] = k;
		this.pace[i] = pace;
		this.dx[i] = this.dy[i] = this.led[i] = 0;
		return i;
	}
	/** the colour and strength a dot goes to */
	ink(i: number, c: RGB, a: number) {
		this.tcr[i] = c[0];
		this.tcg[i] = c[1];
		this.tcb[i] = c[2];
		this.ta[i] = a;
	}
	/** a dot at a place at once: one that travels on a clock */
	set(i: number, x: number, y: number, a: number) {
		this.x[i] = this.tx[i] = x;
		this.y[i] = this.ty[i] = y;
		this.a[i] = this.ta[i] = a;
	}
	arrive() {
		if (!this.n) return;
		for (const [f, t] of [['x', 'tx'], ['y', 'ty'], ['r', 'tr'], ['cr', 'tcr'], ['cg', 'tcg'], ['cb', 'tcb'], ['a', 'ta']] as const) this[f].set(this[t]);
	}
	/** every dot on its way for `dt` s; whether any still has some way to go */
	go(dt: number): boolean {
		const { x, y, r, cr, cg, cb, a, tx, ty, tr, tcr, tcg, tcb, ta, pace, led, n } = this;
		let far = false, was = -1, k = 0;
		for (let i = 0; i < n; i++) {
			if (pace[i] !== was) k = 1 - Math.exp(-dt * (was = pace[i]));
			const ex = tx[i] - x[i], ey = ty[i] - y[i], ea = ta[i] - a[i], ec = tcr[i] - cr[i];
			if (!led[i]) {
				x[i] += ex * k;
				y[i] += ey * k;
			}
			r[i] += (tr[i] - r[i]) * k;
			cr[i] += ec * k;
			cg[i] += (tcg[i] - cg[i]) * k;
			cb[i] += (tcb[i] - cb[i]) * k;
			a[i] += ea * k;
			if (!far && (ex > 0.1 || ex < -0.1 || ey > 0.1 || ey < -0.1 || ea > 0.01 || ea < -0.01 || ec > 2 || ec < -2)) far = true;
		}
		return far;
	}
}

const VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aDot;
layout(location = 1) in vec4 aCol;
uniform vec2 uRes;
uniform float uUp;
uniform float uDpr;
out vec4 vCol;
out float vPx;
out float vSoft;
void main() {
	vPx = 2.0 * aDot.z * uDpr + 1.0;
	vSoft = aDot.z > ${GLOW_FROM.toFixed(1)} ? 1.0 : 0.0;
	gl_Position = aCol.a < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(aDot.x / uRes.x * 2.0 - 1.0, 1.0 - (aDot.y + uUp) / uRes.y * 2.0, 0.0, 1.0);
	gl_PointSize = vPx;
	vCol = aCol;
}`;
const FRAG = `#version 300 es
precision highp float;
in vec4 vCol;
in float vPx;
in float vSoft;
out vec4 o;
void main() {
	float d = length(gl_PointCoord - 0.5) * vPx;
	float fall = clamp(1.0 - 2.0 * d / vPx, 0.0, 1.0);
	float a = vCol.a * mix(clamp((vPx * 0.5 - d) / 1.6, 0.0, 1.0), fall * fall, vSoft);
	// laid on like light, for the most part: dots that meet are brighter together
	o = vec4(vCol.rgb * a, a * mix(0.45, 0.0, vSoft));
}`;
/** the half width from which a line is a glow and fades out from its middle, px */
const WIDE_FROM = 3;
// the lines and fields: strips of triangles; how far a point is from the middle of its line fades the edge
const VERT_INK = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aAt;
layout(location = 1) in vec4 aCol;
uniform vec2 uRes;
uniform float uUp;
uniform float uDpr;
out vec4 vCol;
out vec2 vEdge;
out float vSoft;
void main() {
	gl_Position = vec4(aAt.x / uRes.x * 2.0 - 1.0, 1.0 - (aAt.y + uUp) / uRes.y * 2.0, 0.0, 1.0);
	vEdge = aAt.zw * uDpr;
	vSoft = aAt.w > ${WIDE_FROM.toFixed(1)} ? 1.0 : 0.0;
	vCol = aCol;
}`;
const FRAG_INK = `#version 300 es
precision highp float;
in vec4 vCol;
in vec2 vEdge;
in float vSoft;
out vec4 o;
void main() {
	float far = clamp(1.0 - abs(vEdge.x) / vEdge.y, 0.0, 1.0);
	float a = vCol.a * mix(clamp(vEdge.y + 0.5 - abs(vEdge.x), 0.0, 1.0), far * far * (3.0 - 2.0 * far), vSoft);
	o = vec4(vCol.rgb * a, a);
}`;

/** what draws the dots on a canvas; the ground under them is the page's night */
export interface Painter {
	/** the canvas it draws on: another than the one it was given where that could not be had for the plain way */
	readonly canvas: HTMLCanvasElement;
	/** whether it can show a place in the round now: only a graphics card tells what is in front of what, and that can be taken away */
	readonly round: boolean;
	/** gives its canvas another size, px of the screen */
	size(w: number, h: number): void;
	/** `up`: how far the canvas reaches over the picture's upper edge, px (a part of `h`) */
	draw(s: Stipple, w: number, h: number, dpr: number, ink?: Ink, up?: number, plate?: Plate | null, models?: readonly Model[]): void;
	dispose(): void;
}
const NIGHT = [6 / 255, 13 / 255, 22 / 255] as const;

/** `depth`: whether there are places in the round in the picture, whose parts hide one another */
export function painter(canvas: HTMLCanvasElement, again: () => void, depth = false): Painter {
	const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth, stencil: false, powerPreference: 'high-performance' });
	if (gl) {
		try {
			return new Light(canvas, gl, again, depth);
		} catch {
			// a graphics card that does not take the programs. A canvas stays of the kind it was first asked for, so another
			// takes its place
			const other = canvas.cloneNode() as HTMLCanvasElement;
			canvas.replaceWith(other);
			canvas = other;
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	}
	return plain(canvas);
}

class Light implements Painter {
	get round() {
		return !this.flat;
	}
	private prog: WebGLProgram | null = null;
	private buf: WebGLBuffer | null = null;
	private vao: WebGLVertexArrayObject | null = null;
	private res: WebGLUniformLocation | null = null;
	private up: WebGLUniformLocation | null = null;
	private dpr: WebGLUniformLocation | null = null;
	private data = new ArrayBuffer(0);
	private f = new Float32Array(0);
	private b = new Uint8Array(0);
	private ink: { prog: WebGLProgram; buf: WebGLBuffer; vao: WebGLVertexArrayObject; res: WebGLUniformLocation | null; up: WebGLUniformLocation | null; dpr: WebGLUniformLocation | null } | null = null;
	private strip = new Strip();
	private print: Print | null = null;
	private solid: ModelPrint | null = null;
	/** stands in while the graphics card has been taken away, which can be for good, and where it does not take a
	 *  photograph; hands still find the canvas over it */
	private flat: Painter | null = null;
	private readonly lost = (e: Event) => {
		e.preventDefault();
		this.stand();
	};
	private stand() {
		if (this.flat) return;
		const other = this.canvas.cloneNode() as HTMLCanvasElement;
		this.canvas.before(other);
		this.canvas.style.opacity = '0';
		this.flat = plain(other);
		this.again();
	}
	private readonly back = () => {
		try {
			this.make();
		} catch {
			return;
		}
		this.flat?.canvas.remove();
		this.flat = null;
		this.canvas.style.opacity = '';
		this.again();
	};
	constructor(
		readonly canvas: HTMLCanvasElement,
		private readonly gl: WebGL2RenderingContext,
		private readonly again: () => void,
		private readonly depth: boolean
	) {
		canvas.addEventListener('webglcontextlost', this.lost);
		canvas.addEventListener('webglcontextrestored', this.back);
		this.make();
	}
	private program(vert: string, frag: string) {
		const gl = this.gl, p = gl.createProgram()!;
		for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
			const s = gl.createShader(type)!;
			gl.shaderSource(s, src);
			gl.compileShader(s);
			gl.attachShader(p, s);
		}
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
		return p;
	}
	private make() {
		const gl = this.gl;
		this.print = this.solid = null;
		// (made at once: a card that does not take it is told before there is a picture)
		if (this.depth) this.solid = new ModelPrint(gl, (v, f) => this.program(v, f));
		{
			const prog = this.program(VERT_INK, FRAG_INK), vao = gl.createVertexArray()!, buf = gl.createBuffer()!;
			gl.bindVertexArray(vao);
			gl.bindBuffer(gl.ARRAY_BUFFER, buf);
			gl.enableVertexAttribArray(0);
			gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
			gl.enableVertexAttribArray(1);
			gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 20, 16);
			this.ink = { prog, vao, buf, res: gl.getUniformLocation(prog, 'uRes'), up: gl.getUniformLocation(prog, 'uUp'), dpr: gl.getUniformLocation(prog, 'uDpr') };
		}
		const p = this.program(VERT, FRAG);
		this.prog = p;
		this.res = gl.getUniformLocation(p, 'uRes');
		this.up = gl.getUniformLocation(p, 'uUp');
		this.dpr = gl.getUniformLocation(p, 'uDpr');
		this.vao = gl.createVertexArray();
		gl.bindVertexArray(this.vao);
		this.buf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
		gl.enableVertexAttribArray(1);
		gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 16, 12);
	}
	size(width: number, height: number) {
		Object.assign(this.canvas, { width, height });
		this.flat?.size(width, height);
	}
	draw(s: Stipple, w: number, h: number, dpr: number, ink?: Ink, up = 0, plate?: Plate | null, models: readonly Model[] = []) {
		const { gl, flat } = this, n = s.n;
		if (flat) return flat.draw(s, w, h, dpr, ink, up, plate, models);
		if (gl.isContextLost()) return;
		if (plate && !this.print)
			try {
				this.print = new Print(gl, (v, f) => this.program(v, f));
			} catch {
				this.stand();
				return;
			}
		if (this.data.byteLength < n * 16) {
			this.data = new ArrayBuffer(Math.ceil(n * 1.2) * 16);
			this.f = new Float32Array(this.data);
			this.b = new Uint8Array(this.data);
		}
		const { f, b } = this, { x, y, r, cr, cg, cb, a, dx, dy } = s;
		for (let i = 0, j = 0, q = 12; i < n; i++, j += 4, q += 16) {
			f[j] = x[i] + dx[i];
			f[j + 1] = y[i] + dy[i];
			f[j + 2] = r[i];
			b[q] = cr[i];
			b[q + 1] = cg[i];
			b[q + 2] = cb[i];
			b[q + 3] = clamp(a[i]) * 255;
		}
		gl.viewport(0, 0, this.canvas.width, this.canvas.height);
		gl.clearColor(NIGHT[0], NIGHT[1], NIGHT[2], 1);
		gl.clear(gl.COLOR_BUFFER_BIT);
		this.solid?.show(models, w, h, dpr, up);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		if (ink && this.ink) {
			const { strip } = this, m = strip.build(ink);
			if (m) {
				gl.useProgram(this.ink.prog);
				gl.uniform2f(this.ink.res, w, h);
				gl.uniform1f(this.ink.up, up);
				gl.uniform1f(this.ink.dpr, dpr);
				gl.bindVertexArray(this.ink.vao);
				gl.bindBuffer(gl.ARRAY_BUFFER, this.ink.buf);
				gl.bufferData(gl.ARRAY_BUFFER, strip.b.subarray(0, m * 20), gl.DYNAMIC_DRAW);
				// each lights what is left dark: many on one another go to white by way of their own colour
				gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
				gl.drawArrays(gl.TRIANGLE_STRIP, 0, m);
				gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
			}
		}
		if (plate) this.print?.draw(plate, w, h, dpr, up);
		gl.useProgram(this.prog);
		gl.uniform2f(this.res, w, h);
		gl.uniform1f(this.up, up);
		gl.uniform1f(this.dpr, dpr);
		gl.bindVertexArray(this.vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
		gl.bufferData(gl.ARRAY_BUFFER, b.subarray(0, n * 16), gl.DYNAMIC_DRAW);
		gl.drawArrays(gl.POINTS, 0, n);
	}
	dispose() {
		this.canvas.removeEventListener('webglcontextlost', this.lost);
		this.canvas.removeEventListener('webglcontextrestored', this.back);
		this.flat?.canvas.remove();
		this.gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

/** The lines and fields of a scene as one strip of triangles: for every corner its place, its way from the middle
 *  of its line and the line's half width (px), and its colour. */
class Strip {
	private data = new ArrayBuffer(0);
	private f = new Float32Array(0);
	b = new Uint8Array(0);
	private room(n: number) {
		if (this.data.byteLength >= n * 20) return;
		this.data = new ArrayBuffer(Math.ceil(n * 1.2) * 20);
		this.f = new Float32Array(this.data);
		this.b = new Uint8Array(this.data);
	}
	/** how many corners there are */
	build(ink: Ink): number {
		let most = 0;
		for (const s of ink.strokes) if (s.on > 0.003) most += 2 * s.n + 2 * (s.cut ? Math.ceil(s.n / s.cut) : 1);
		for (const s of ink.fields) if (s.on > 0.003) most += 2 * s.n + 2;
		this.room(most);
		const { f, b } = this;
		let m = 0;
		const put = (x: number, y: number, e: number, hw: number, c: RGB, a: number) => {
			const j = m * 5, q = m * 20 + 16;
			f[j] = x;
			f[j + 1] = y;
			f[j + 2] = e;
			f[j + 3] = hw;
			b[q] = c[0];
			b[q + 1] = c[1];
			b[q + 2] = c[2];
			b[q + 3] = clamp(a) * 255;
			m++;
		};
		for (const s of ink.fields) {
			if (s.on <= 0.003) continue;
			for (let i = 0; i < s.n; i++) {
				if (!i) put(s.x[0], s.top[0], 0, 99, s.c, 0);
				put(s.x[i], s.top[i], 0, 99, s.c, s.atop * s.on);
				put(s.xlow[i], s.low[i], 0, 99, s.clow, s.alow * s.on);
				if (i === s.n - 1) put(s.xlow[i], s.low[i], 0, 99, s.clow, 0);
			}
		}
		for (const s of ink.strokes) {
			if (s.on <= 0.003 || s.upto <= 0.002) continue;
			const { x, y, a, c } = s, hw = s.w / 2, out = hw + 1, end = s.upto * (s.n - 1), n = Math.min(s.n, Math.floor(end) + 2);
			for (let i = 0; i < n; i++) {
				const at = s.cut ? i % s.cut : i, first = !at, last = at === (s.cut || s.n) - 1;
				// the last point stands where the drawn share ends
				let px = x[i], py = y[i];
				const part = i > end ? end - (i - 1) : 1;
				if (part < 1 && i) {
					px = x[i - 1] + (px - x[i - 1]) * part;
					py = y[i - 1] + (py - y[i - 1]) * part;
				}
				let ux = 0, uy = 0, vx = 0, vy = 0;
				if (!first) {
					ux = x[i] - x[i - 1];
					uy = y[i] - y[i - 1];
					const l = Math.hypot(ux, uy) || 1;
					ux /= l;
					uy /= l;
				}
				if (!last) {
					vx = x[i + 1] - x[i];
					vy = y[i + 1] - y[i];
					const l = Math.hypot(vx, vy) || 1;
					vx /= l;
					vy /= l;
				}
				let nx = -(uy + vy), ny = ux + vx;
				const l = Math.hypot(nx, ny) || 1;
				nx /= l;
				ny /= l;
				// at a corner the line keeps its width
				const cos = first || last ? 1 : Math.max(0.5, Math.abs(-uy * nx + ux * ny)), d = out / cos, k = a[i] * s.on;
				if (first) put(px + nx * d, py + ny * d, out, hw, c, 0);
				put(px + nx * d, py + ny * d, out, hw, c, k);
				put(px - nx * d, py - ny * d, -out, hw, c, k);
				if (last || i === n - 1) put(px - nx * d, py - ny * d, -out, hw, c, 0);
			}
		}
		return m;
	}
}

function plain(canvas: HTMLCanvasElement): Painter {
	const c = canvas.getContext('2d');
	// where not even that can be had, the words and the control do without
	const size = (width: number, height: number) => void Object.assign(canvas, { width, height });
	if (!c) return { canvas, round: false, size, draw() {}, dispose() {} };
	return {
		canvas,
		round: false,
		size,
		draw(s, w, h, dpr, ink, up = 0, plate) {
			c.setTransform(dpr, 0, 0, dpr, 0, 0);
			c.lineJoin = 'round';
			c.globalAlpha = 1;
			c.fillStyle = '#060d16';
			c.fillRect(0, 0, w, h);
			c.translate(0, up);
			for (const f of ink?.fields ?? []) {
				if (f.on < 0.01) continue;
				const lay = c.createLinearGradient(0, Math.min(...f.top), 0, Math.max(...f.low));
				lay.addColorStop(0, `rgba(${f.c.join()},${f.atop * f.on})`);
				lay.addColorStop(1, `rgba(${f.clow.join()},${f.alow * f.on})`);
				c.fillStyle = lay;
				c.beginPath();
				for (let i = 0; i < f.n; i++) c.lineTo(f.x[i], f.top[i]);
				for (let i = f.n - 1; i >= 0; i--) c.lineTo(f.xlow[i], f.low[i]);
				c.fill();
			}
			for (const l of ink?.strokes ?? []) {
				if (l.on < 0.01) continue;
				// a wide one is a glow: it adds to what is there, and as it has no soft edge here, more weakly; any other lies over
				// it as it does there
				const glow = l.w > 2 * WIDE_FROM, k = glow ? 0.4 : 1;
				c.globalCompositeOperation = glow ? 'lighter' : 'screen';
				c.strokeStyle = `rgb(${l.c.join()})`;
				c.lineWidth = l.w;
				// a run of the line for every strength it has: between two points it has what is between theirs
				const end = Math.floor(l.upto * (l.n - 1)), has = (i: number) => (l.a[i - 1] + l.a[i]) / 2;
				for (let i = 1, from = 0; i <= end; i++) {
					if (l.cut && i % l.cut === 0) {
						from = i;
						continue;
					}
					if (i < end && !(l.cut && (i + 1) % l.cut === 0) && Math.abs(has(i + 1) - has(from + 1)) < 0.06) continue;
					const on = k * l.on * has(from + 1);
					if (on > (glow ? 0.002 : 0.01)) {
						c.globalAlpha = clamp(on);
						c.beginPath();
						for (let j = from; j <= i; j++) c.lineTo(l.x[j], l.y[j]);
						c.stroke();
					}
					from = i;
				}
			}
			c.globalCompositeOperation = 'source-over';
			// a photograph's dots, group after group, in as much of the other light as each of them stands in
			let of = -1;
			plate?.each((x, y, g, tone) => {
				const r = mix(plate.least, plate.most, tone) * plate.put[4 * g + 3], a = plate.by[4 * g] * (0.24 + 0.76 * tone) * plate.shown(x, y);
				if (a <= 0.01) return;
				if (g !== of) c.fillStyle = `rgb(${tint([223, 230, 242], plate.other, plate.by[4 * (of = g) + 3]).map(Math.round).join()})`;
				c.globalAlpha = a;
				c.fillRect(x - r, y - r, 2 * r, 2 * r);
			}, plate.upto);
			for (let i = 0; i < s.n; i++) {
				if (s.a[i] < 0.02 || s.r[i] > GLOW_FROM) continue;
				c.globalAlpha = clamp(s.a[i]);
				c.fillStyle = `rgb(${s.cr[i] | 0},${s.cg[i] | 0},${s.cb[i] | 0})`;
				c.beginPath();
				c.arc(s.x[i] + s.dx[i], s.y[i] + s.dy[i], s.r[i], 0, 6.2832);
				c.fill();
			}
		},
		dispose() {}
	};
}
