// How a thread of smoke is drawn (`?env=a`). A thread is a ribbon a few px wide whose darkness across it is that of smoke: a
// fine core, a pale body round it and a very faint spread; wider, paler and without its core as it grows old.
//
// All threads are one strip of triangles, drawn by the GPU on a canvas of its own and copied from there onto the stage's.
// Without WebGL they are strokes.

/** a corner of the strip: where it is (px of the box), how far off the thread's middle (px), how wide the smoke is there (1,
 *  as it is let go) and how dense it is (0–1) */
const BYTES = 12;
/** px of a half ribbon to a width of 1 */
export const HALF_WIDTH = 6.4;
const FAR = 24;
const MOST_WIDE = 4;

export class Strip {
	count = 0;
	/** from which to which height there is any of it, px */
	top = Infinity;
	foot = -Infinity;
	bytes: ArrayBuffer;
	f: Float32Array;
	b: Uint8Array;
	i: Int8Array;
	constructor(size = 9000) {
		this.bytes = new ArrayBuffer(size * BYTES);
		this.f = new Float32Array(this.bytes);
		this.b = new Uint8Array(this.bytes);
		this.i = new Int8Array(this.bytes);
	}
	clear() {
		this.count = 0;
		this.top = Infinity;
		this.foot = -Infinity;
	}
	private grow() {
		const next = new ArrayBuffer(this.bytes.byteLength * 2);
		new Uint8Array(next).set(this.b);
		this.bytes = next;
		this.f = new Float32Array(next);
		this.b = new Uint8Array(next);
		this.i = new Int8Array(next);
	}
	corner(x: number, y: number, off: number, wide: number, dense: number) {
		if ((this.count + 1) * BYTES > this.bytes.byteLength) this.grow();
		const at = this.count++;
		this.f[at * 3] = x;
		this.f[at * 3 + 1] = y;
		if (y < this.top) this.top = y;
		if (y > this.foot) this.foot = y;
		const o = at * BYTES + 8;
		this.i[o] = Math.max(-127, Math.min(127, Math.round((off / FAR) * 127)));
		this.b[o + 1] = Math.min(255, (wide / MOST_WIDE) * 255 + 0.5);
		this.b[o + 2] = Math.min(255, dense * 255 + 0.5);
	}
	/** the last corner once more, with nothing there: a strip ends in two of them, and the next one begins in two */
	again() {
		if (!this.count) return;
		if ((this.count + 1) * BYTES > this.bytes.byteLength) this.grow();
		const at = this.count++;
		this.b.copyWithin(at * BYTES, (at - 1) * BYTES, at * BYTES);
		this.b[at * BYTES + 10] = 0;
	}
}

/** what the smoke looks like: its colour, 0–255, and how dark its three parts are */
const LOOK = { ink: [62, 96, 112], core: 0.68, body: 0.17, spread: 0.045 };

const VERT = `#version 300 es
layout(location=0) in vec2 at; layout(location=1) in float off; layout(location=2) in vec2 look;
uniform vec2 box; out float d; out vec2 k;
void main(){ d = off * ${FAR.toFixed(1)}; k = vec2(look.x * ${MOST_WIDE.toFixed(1)}, look.y);
 gl_Position = vec4(at.x / box.x * 2. - 1., 1. - at.y / box.y * 2., 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
in float d; in vec2 k; out vec4 ink;
uniform vec3 tone; uniform vec3 much; uniform float px;
float bell(float s){ return exp(-.5 * d * d / (s * s)); }
void main(){
 float w = max(k.x, .3); float old = clamp((w - 1.) / 1.6, 0., 1.);
 float fine = max(.4, .52 * px);
 float a = much.x * (1. - .62 * old) * bell(fine * mix(1., 1.5, old)) * (.4 / fine) + much.y * bell(1.05 * w) / mix(1., 1.35, old) + much.z * bell(2.7 * w);
 a = min(.92, a * k.y);
 ink = vec4(tone * a, a);
}`;

/** a canvas with nothing on it */
export const wipe = (to: CanvasRenderingContext2D) => {
	to.setTransform(1, 0, 0, 1, 0, 0);
	to.globalAlpha = 1;
	to.globalCompositeOperation = 'source-over';
	to.clearRect(0, 0, to.canvas.width, to.canvas.height);
};

/** the same threads as strokes, for a browser that has no WebGL to give: a pale one under a fine one, in stretches */
export const stroke = (to: CanvasRenderingContext2D, s: Strip, W: number) => {
	wipe(to);
	const k = to.canvas.width / W;
	to.setTransform(k, 0, 0, k, 0, 0);
	to.lineCap = 'butt';
	to.lineJoin = 'round';
	to.strokeStyle = `rgb(${LOOK.ink.join(', ')})`;
	const at = (i: number) => [(s.f[i * 3] + s.f[i * 3 + 3]) / 2, (s.f[i * 3 + 1] + s.f[i * 3 + 4]) / 2] as const;
	const dense = (i: number) => s.b[i * BYTES + 10] / 255;
	for (let i = 0; i < s.count - 2; i += 2) {
		if (dense(i) <= 0) continue;
		const from = i;
		const path = new Path2D();
		path.moveTo(...at(i));
		let much = dense(i);
		while (i + 2 < s.count && i - from < 16 && dense(i + 2) > 0) {
			i += 2;
			path.lineTo(...at(i));
			much += dense(i);
		}
		if (i === from) continue;
		much /= (i - from) / 2 + 1;
		for (const [wide, a] of [[2.8, LOOK.body], [0.9, LOOK.core]] as const) {
			to.globalAlpha = Math.min(1, a * much);
			to.lineWidth = wide;
			to.stroke(path);
		}
		i -= 2;
	}
	to.globalAlpha = 1;
};

export type Pen = {
	/** the threads onto a canvas (cleared first), whose box is so large, px */
	draw(to: CanvasRenderingContext2D, s: Strip, W: number, H: number): boolean;
	drop(): void;
};

export const makePen = (): Pen | undefined => {
	if (typeof document === 'undefined') return;
	const c = document.createElement('canvas');
	const gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
	if (!gl) return;
	let lost = false;
	c.addEventListener('webglcontextlost', () => (lost = true), { once: true });
	const make = (type: number, src: string) => {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		return s;
	};
	const p = gl.createProgram();
	gl.attachShader(p, make(gl.VERTEX_SHADER, VERT));
	gl.attachShader(p, make(gl.FRAGMENT_SHADER, FRAG));
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
		console.warn(gl.getProgramInfoLog(p));
		gl.getExtension('WEBGL_lose_context')?.loseContext();
		return;
	}
	gl.useProgram(p);
	const u = (name: string) => gl.getUniformLocation(p, name);
	const [uBox, uPx] = [u('box'), u('px')];
	gl.uniform3fv(u('tone'), LOOK.ink.map((v) => v / 255));
	gl.uniform3f(u('much'), LOOK.core, LOOK.body, LOOK.spread);
	const buf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buf);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, BYTES, 0);
	gl.enableVertexAttribArray(1);
	gl.vertexAttribPointer(1, 1, gl.BYTE, true, BYTES, 8);
	gl.enableVertexAttribArray(2);
	gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, true, BYTES, 9);
	gl.enable(gl.BLEND);
	gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
	gl.clearColor(0, 0, 0, 0);
	let size = 0;
	return {
		draw(to, s, W, H) {
			if (lost || gl.isContextLost()) return false;
			const { width: w, height: h } = to.canvas;
			if (c.width !== w || c.height !== h) [c.width, c.height] = [w, h];
			gl.viewport(0, 0, w, h);
			gl.clear(gl.COLOR_BUFFER_BIT);
			wipe(to);
			if (!s.count) return true;
			const need = s.count * BYTES;
			if (need > size) gl.bufferData(gl.ARRAY_BUFFER, (size = Math.ceil(need * 1.5)), gl.DYNAMIC_DRAW);
			gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.b, 0, need);
			gl.uniform2f(uBox, W, H);
			gl.uniform1f(uPx, W / w);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, s.count);
			// only as much of the height as there is smoke in
			const from = Math.max(0, Math.floor(((s.top - 2) * h) / H));
			const high = Math.min(h, Math.ceil(((s.foot + 2) * h) / H)) - from;
			if (high > 0) to.drawImage(c, 0, from, w, high, 0, from, w, high);
			return true;
		},
		drop() {
			gl.getExtension('WEBGL_lose_context')?.loseContext();
			c.width = c.height = 1;
		}
	};
};
