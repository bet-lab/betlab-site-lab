// d: the room's air as a field of fine traces that keep flowing. Specks of air stand in the room's
// volume, in metres, and the computed flow (env-room.ts) carries them; each frame every speck draws
// the short way it has just gone, seen through the photograph's camera, into a layer that fades a
// little every frame — so behind each speck runs the trace of where it has been, long where the air
// is quick, a dot where it is still. Nearer specks draw wider and clearer, farther ones finer and
// fainter (the room's depth, as the camera has it). The layer keeps where each trace's air stands on
// the temperature scale; the frame's shader (env-trial.ts) gives it its colour against the
// photograph's own light.
//
// Nothing is drawn over the person, the desk or the lamp, at any depth; what passes behind the
// curtain is veiled. With motion reduced, the traces are run once for a few seconds and held.
import { clamp, noGL, rng } from '../types.js';
import { BEHIND_CURTAIN, Masks } from './env-draw.js';
import { CAM, DESK, G, GAP, LAMP, PERSON, ROOM, project } from './env-cam.js';
import { DX, DY, DZ, type Air } from './env-room.js';
import { UNIT_LAYER, UNIT_MASK, UNIT_NEAR } from './env-trial.js';

const NX = G.nx;
const NY = G.ny;
const NZ = G.nz;

/** Where the air the traces read comes from: the last two answers of the model and how far between,
 *  and the air's mean over the model's first seconds (or that it could not be had). */
export type AirNow = { air: Air; prev: Air; snaps: number; blend: number; mean: Float32Array | null; meanLost: boolean };

// ---------------------------------------------------------------- the air the traces read

/** How long the air the traces follow takes to come round to the model's latest answer (s). */
const SETTLE = 2.5;

/**
 * The air the traces follow, at the model's cells' centres, four numbers each (vx, vy, vz in m/s, T in
 * °C), read in one look. Not the moment's air, whose eddies the coarse grid makes a hand wide and
 * restless, but its running mean: it starts from the mean of the model's first seconds and follows
 * the latest answers over a couple of seconds — so it still breathes with the gusts, and the traces
 * draw the motion that carries the air (in at the door and over the floor, up over the person, out
 * under the door's head) rather than scratches. Held still, it is that first mean.
 */
class Field {
	private a = new Float32Array(NX * NY * NZ * 4);
	private b = new Float32Array(NX * NY * NZ * 4);
	f: Float32Array | null = null;
	private seen = -1;

	/** Whether there is air to follow yet. */
	update(now: AirNow, dt: number, calm: boolean) {
		if (!this.f) {
			if (now.mean) this.f = now.mean.slice();
			else if (now.meanLost) this.f = now.air.centres(new Float32Array(NX * NY * NZ * 4));
			else return false;
		}
		if (calm || dt <= 0) return true;
		if (now.snaps !== this.seen) {
			if (this.seen < 0) now.prev.centres(this.a);
			else [this.a, this.b] = [this.b, this.a];
			now.air.centres(this.b);
			this.seen = now.snaps;
		}
		const t = now.blend;
		const k = 1 - Math.exp(-dt / SETTLE);
		const { a, b, f } = this;
		for (let i = 0; i < f.length; i++) f[i] += (a[i] + (b[i] - a[i]) * t - f[i]) * k;
		return true;
	}

	/** The air at a room point: velocity into out[0..2], temperature into out[3]. */
	at(x: number, y: number, z: number, out: Float32Array | number[]) {
		const gx = Math.min(NX - 1.001, Math.max(0, (x - G.x0) / DX - 0.5));
		const gy = Math.min(NY - 1.001, Math.max(0, y / DY - 0.5));
		const gz = Math.min(NZ - 1.001, Math.max(0, (z - G.z0) / DZ - 0.5));
		const i = gx | 0;
		const j = gy | 0;
		const k = gz | 0;
		const fx = gx - i;
		const fy = gy - j;
		const fz = gz - k;
		const f = this.f!;
		const sx = 4;
		const sy = NX * 4;
		const sz = NX * NY * 4;
		const o = i * sx + j * sy + k * sz;
		for (let c = 0; c < 4; c++) {
			const p = o + c;
			const c00 = f[p] + (f[p + sx] - f[p]) * fx;
			const c10 = f[p + sy] + (f[p + sy + sx] - f[p + sy]) * fx;
			const c01 = f[p + sz] + (f[p + sz + sx] - f[p + sz]) * fx;
			const c11 = f[p + sz + sy] + (f[p + sz + sy + sx] - f[p + sz + sy]) * fx;
			const c0 = c00 + (c10 - c00) * fy;
			const c1 = c01 + (c11 - c01) * fy;
			out[c] = c0 + (c1 - c0) * fz;
		}
		return out;
	}
}

// ---------------------------------------------------------------- the temperature scale

/** Where a temperature stands on the scale the frame's shader colours (0 the outdoor air's blue … 1
 *  the warm air's amber). The room's own air (about 23.5–24 °C) sits in the middle, a pale light near
 *  grey; the scale gives the rest of its length to the cold air coming in and the warm air rising. */
const STOPS: [number, number][] = [
	[17, 0],
	[20.5, 0.28],
	[23.8, 0.5],
	[24.6, 0.78],
	[25.3, 1]
];
function onScale(T: number) {
	if (T <= STOPS[0][0]) return 0;
	for (let i = 1; i < STOPS.length; i++) {
		const [t1, s1] = STOPS[i];
		if (T <= t1) {
			const [t0, s0] = STOPS[i - 1];
			return s0 + ((s1 - s0) * (T - t0)) / (t1 - t0);
		}
	}
	return 1;
}

// ---------------------------------------------------------------- shaders

const sy = Math.sin(CAM.yaw);
const cyw = Math.cos(CAM.yaw);
const cr = Math.cos(CAM.roll);
const sr = Math.sin(CAM.roll);
/** The depth (along the view) at which a trace has its reference width. */
const ZREF = 8.5;

const SEG_VS = `#version 300 es
in vec2 aCorner;  // along the step (0 … 1), across it (-1 … 1)
in vec3 aFrom;    // the speck a frame ago, room metres
in vec3 aTo;      // the speck now
in vec3 aSA;      // its air on the temperature scale (0 … 1), its opacity, how long its trace lasts (0 … 1)
uniform vec4 uMapL; // the part of the wide photograph the layer covers
uniform vec2 uSize; // the layer, pixels
uniform float uPx;  // a trace's width at the reference depth, layer pixels
out vec2 vPx;
out vec2 vWide;
flat out vec2 vA;
flat out vec2 vB;
flat out float vW;
flat out float vAl;
flat out float vS;
flat out float vFog;
flat out float vZ;
flat out float vLong;
// The photograph's camera (env-cam.ts): a room point to the wide photograph, and its depth.
vec3 proj(vec3 q) {
	float dy = q.y - ${CAM.h.toFixed(5)};
	float xc = q.x * ${cyw.toFixed(6)} - q.z * ${sy.toFixed(6)};
	float zc = q.x * ${sy.toFixed(6)} + q.z * ${cyw.toFixed(6)};
	float u = ${CAM.f.toFixed(5)} * xc / zc, v = -${CAM.f.toFixed(5)} * dy / zc;
	return vec3(0.5 + u * ${cr.toFixed(6)} - v * ${sr.toFixed(6)}, ${CAM.cy.toFixed(5)} + (u * ${sr.toFixed(6)} + v * ${cr.toFixed(6)}) / 0.5625, zc);
}
void main() {
	vec3 a = proj(aFrom), b = proj(aTo);
	vec2 A = (a.xy - uMapL.xy) / uMapL.zw * uSize;
	vec2 B = (b.xy - uMapL.xy) / uMapL.zw * uSize;
	float z = b.z;
	// Farther: finer and fainter, and (the shader's part) less of its colour: the room's depth.
	float w = uPx * pow(${ZREF.toFixed(2)} / z, 1.3);
	float fog = 0.8 * smoothstep(8.0, 11.5, z);
	float al = aSA.y * (1.0 - 0.4 * fog);
	// Too near the camera a speck would be large and under the page's words: it gives way there.
	al *= smoothstep(5.6, 6.3, z);
	// A trace finer than a pixel is drawn a pixel wide and fainter, so it does not shimmer.
	if (w < 1.0) { al *= w; w = 1.0; }
	vec2 d = B - A;
	float l = length(d);
	vec2 t = l > 1e-3 ? d / l : vec2(1.0, 0.0);
	vec2 n = vec2(-t.y, t.x);
	float h = w * 0.5 + 1.0;
	vec2 P = mix(A, B, aCorner.x) + t * (aCorner.x * 2.0 - 1.0) * h + n * aCorner.y * h;
	vPx = P;
	vWide = uMapL.xy + P / uSize * uMapL.zw;
	vA = A;
	vB = B;
	vW = w;
	vAl = al;
	vS = aSA.x;
	vFog = fog;
	vZ = aTo.z;
	vLong = aSA.z;
	gl_Position = vec4(P.x / uSize.x * 2.0 - 1.0, 1.0 - P.y / uSize.y * 2.0, 0.0, 1.0);
}`;

const SEG_FS = `#version 300 es
precision highp float;
in vec2 vPx;
in vec2 vWide;
flat in vec2 vA;
flat in vec2 vB;
flat in float vW;
flat in float vAl;
flat in float vS;
flat in float vFog;
flat in float vZ;
flat in float vLong;
uniform sampler2D uMask; // the wide photograph's mask: blue 1 the person and desk, 0.5 the curtain
uniform sampler2D uNear; // the person's, the desk's and the lamp's part of it, widened
out vec4 o;
void main() {
	// The step as a capsule: full inside its width, a pixel's soft edge.
	vec2 pa = vPx - vA, ba = vB - vA;
	float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
	float d = length(pa - ba * h);
	float a = vAl * clamp(vW * 0.5 + 0.5 - d, 0.0, 1.0);
	// Nothing over the person, the desk or the lamp, at any depth (the widened mask, and the mask's
	// own part for them should the widened one be missing); behind the curtain, veiled.
	float m = texture(uMask, vWide).b;
	a *= 1.0 - max(smoothstep(0.3, 0.6, texture(uNear, vWide).r), smoothstep(0.6, 0.85, m));
	float veil = smoothstep(0.3, 0.42, m) * (1.0 - smoothstep(0.58, 0.7, m));
	a *= 1.0 - 0.65 * veil * step(${BEHIND_CURTAIN.toFixed(2)}, vZ);
	if (a < 0.002) discard;
	o = vec4(vS * a, vFog * a, vLong * a, a);
}`;

/** A whole-layer pass (three corners made from their index, no buffer). */
const FULL_VS = `#version 300 es
void main() {
	vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
	gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
/** The layer of a frame ago, faded: by `uKeep` (a trace of slow warm air by `uKeepLong`, its share
 *  of each kept in blue), and by `uLess` more, so the faintest goes to nought instead of lingering.
 *  What a trace holds besides its opacity is scaled with it, so its colour does not drift as it fades.
 *  An eight-bit layer (`uSteps` 255) is faded a whole step at the least each frame, so it goes to
 *  nought at any frame rate (at 120 Hz the fall in a frame is less than half a step, and rounding
 *  would hold it). `uCopy`: carry the layer over to one of another size, unfaded. */
const FADE_FS = `#version 300 es
precision highp float;
uniform sampler2D uPrev;
uniform float uKeep;
uniform float uKeepLong;
uniform float uLess;
uniform float uSteps;
uniform float uCopy;
uniform vec2 uOut;
out vec4 o;
void main() {
	if (uCopy > 0.5) {
		o = texture(uPrev, gl_FragCoord.xy / uOut);
		return;
	}
	vec4 c = texelFetch(uPrev, ivec2(gl_FragCoord.xy), 0);
	if (c.a <= 0.0) {
		o = vec4(0.0);
		return;
	}
	float lasting = clamp(c.b / c.a, 0.0, 1.0);
	float a = max(c.a * mix(uKeep, uKeepLong, lasting) - uLess * mix(1.0, 0.3, lasting), 0.0);
	if (uSteps > 0.0) {
		float n = floor(c.a * uSteps + 0.5);
		a = max(min(floor(a * uSteps + 0.5), n - 1.0), 0.0) / uSteps;
	}
	o = vec4(c.rgb * (a / c.a), a);
}`;

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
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
	const prog = gl.createProgram()!;
	let v: WebGLShader | null = null;
	let f: WebGLShader | null = null;
	try {
		v = sh(gl.VERTEX_SHADER, vs);
		f = sh(gl.FRAGMENT_SHADER, fs);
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
	return prog;
}

// ---------------------------------------------------------------- the traces

/** How long a trace lasts behind its speck (s): its opacity falls by e in this time. The slow warm
 *  air over the person keeps its trace longer, so its rise reads as a strand rather than a dot. */
const TAU = 1.6;
const TAU_LONG = 4.2;
/** Per speck: where it was, where it is (m), its air on the scale, its opacity, how long it lasts. */
const STRIDE = 9;

/** The specks, the field they read, and the two layers the traces pass between. */
export class Flow {
	private gl: WebGL2RenderingContext;
	private main: WebGLProgram;
	private seg: WebGLProgram | null = null;
	private fade: WebGLProgram | null = null;
	private vao: WebGLVertexArrayObject | null = null;
	private empty: WebGLVertexArrayObject | null = null;
	private corner: WebGLBuffer | null = null;
	private inst: WebGLBuffer | null = null;
	private tex: (WebGLTexture | null)[] = [null, null];
	private fbo: (WebGLFramebuffer | null)[] = [null, null];
	private cur = 0;
	private w = 0;
	private h = 0;
	/** Layer pixels per canvas pixel (1 unless the layer was held within its budget). */
	private k = 1;
	private loc: Record<string, WebGLUniformLocation | null> = {};
	private masks: Masks;
	private field = new Field();
	private map: readonly number[];
	private upright: boolean;
	private calm: boolean;
	/** The layers' format: half floats where the context can draw into them, else eight bits (faded
	 *  knowing their steps: FADE_FS). */
	private half = false;
	/** The traces stand already run (motion reduced: once, then held; moving: the first frames are
	 *  run ahead, so the room is seen already flowing). */
	private run = false;
	/** With motion reduced, the traces as they stood when first run: a new size is resampled from
	 *  this, not from the last resample, so the still does not soften as the window is resized. */
	private still: WebGLTexture | null = null;
	/** A size the layers could not be made at, and when to try it again. */
	private failed = '';
	private retry = 0;
	private retryTimer: ReturnType<typeof setTimeout> | undefined;
	/** Ask for one more frame (a frame held still draws only when asked). */
	private again: () => void;

	private n: number;
	private pos: Float32Array;
	private life: Float32Array;
	private age: Float32Array;
	private data: Float32Array;
	private rand = rng(71);
	private s = new Float32Array(4);
	private s2 = new Float32Array(4);
	private p3 = [0, 0, 0];

	constructor(gl: WebGL2RenderingContext, main: WebGLProgram, upright: readonly number[] | null, calm: boolean, again: () => void) {
		this.gl = gl;
		this.main = main;
		this.map = upright ?? [0, 0, 1, 1];
		this.upright = !!upright;
		this.calm = calm;
		this.again = again;
		// A phone held upright sees half the photograph's width: half the specks.
		this.n = upright ? 1700 : 3200;
		this.pos = new Float32Array(this.n * 3);
		this.life = new Float32Array(this.n);
		this.age = new Float32Array(this.n);
		this.data = new Float32Array(this.n * STRIDE);
		for (let i = 0; i < this.n; i++) this.spawn(i, true);
		this.masks = new Masks(gl, again);
		if (gl === noGL) return;
		try {
			this.seg = program(gl, SEG_VS, SEG_FS);
			this.fade = program(gl, FULL_VS, FADE_FS);
		} catch (e) {
			gl.deleteProgram(this.seg);
			this.masks.dispose();
			throw e;
		}
		for (const n of ['uMapL', 'uSize', 'uPx', 'uMask', 'uNear']) this.loc[n] = gl.getUniformLocation(this.seg, n);
		for (const n of ['uPrev', 'uKeep', 'uKeepLong', 'uLess', 'uSteps', 'uCopy', 'uOut']) this.loc['f' + n] = gl.getUniformLocation(this.fade, n);
		// Drawing into half floats (and blending there) comes with either extension.
		this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
		const keepVao = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
		const keepBuf = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
		this.empty = gl.createVertexArray();
		this.vao = gl.createVertexArray();
		gl.bindVertexArray(this.vao);
		this.corner = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.corner);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 0, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
		const at = (name: string) => gl.getAttribLocation(this.seg!, name);
		const c = at('aCorner');
		gl.enableVertexAttribArray(c);
		gl.vertexAttribPointer(c, 2, gl.FLOAT, false, 0, 0);
		this.inst = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
		gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
		for (const [name, size, off] of [
			['aFrom', 3, 0],
			['aTo', 3, 3],
			['aSA', 3, 6]
		] as const) {
			const l = at(name);
			if (l < 0) continue;
			gl.enableVertexAttribArray(l);
			gl.vertexAttribPointer(l, size, gl.FLOAT, false, STRIDE * 4, off * 4);
			gl.vertexAttribDivisor(l, 1);
		}
		gl.bindVertexArray(keepVao);
		gl.bindBuffer(gl.ARRAY_BUFFER, keepBuf);
		const keepActive = gl.getParameter(gl.ACTIVE_TEXTURE);
		const keepFb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
		// Two empty pixels' worth until the canvas's size is known (fit): eight bits, which every context
		// samples (as nothing, until a layer is drawn) whether or not it would draw into them.
		[this.tex, this.fbo] = this.alloc(2, 2, false);
		gl.bindFramebuffer(gl.FRAMEBUFFER, keepFb);
		gl.activeTexture(keepActive);
		gl.uniform1i(gl.getUniformLocation(main, 'uLayer'), UNIT_LAYER);
	}

	// -------------------------------------------------------------- the specks

	/** Whether a room point is seen in the frame (and not too near the camera, nor under the page's
	 *  words at the frame's lower left, where a trace gives way: a speck is set where it will show). */
	private seen(x: number, y: number, z: number) {
		const p = project(x, y, z, this.p3);
		const m = this.map;
		if (!this.upright && p[1] > 0.79 && p[0] < 0.5) return false;
		return p[2] > 5.9 && p[0] > m[0] + 0.004 && p[0] < m[0] + m[2] - 0.004 && p[1] > 0.06 && p[1] < 0.97;
	}

	/** A room point on the ray through a point of the wide photograph, `t` metres deep along the view
	 *  (the inverse of the camera's projection), into `out`; and how deep the ray runs inside the room. */
	private ray(u: number, v: number, out: number[]) {
		const dx = u - 0.5;
		const dy = (v - CAM.cy) * 0.5625;
		const uu = dx * cr + dy * sr;
		const vv = -dx * sr + dy * cr;
		// forward (sin yaw, 0, cos yaw) + right (cos yaw, 0, -sin yaw) * u/f - up * v/f: depth 1 along the view
		out[0] = sy + cyw * (uu / CAM.f);
		out[1] = -vv / CAM.f;
		out[2] = cyw - sy * (uu / CAM.f);
		let t = ROOM.D / out[2];
		if (out[1] < 0) t = Math.min(t, -CAM.h / out[1]);
		if (out[1] > 0) t = Math.min(t, (ROOM.H - CAM.h) / out[1]);
		if (out[0] > 0) t = Math.min(t, ROOM.R / out[0]);
		if (out[0] < 0) t = Math.min(t, G.x0 / out[0]);
		return t;
	}

	/**
	 * A speck set somewhere new. A part of them anywhere the frame sees — evenly over the picture, at
	 * any depth along the view, so the room's depth shows and the back wall is not papered over; the
	 * rest where the room's air is doing something — at the foot of the open door, in the layer over
	 * the floor, over the person and the lamp, under the ceiling and at the head of the door — so those
	 * read. Where they go then is the air's doing. `fresh`: at the start, partway through its life.
	 */
	private spawn(i: number, fresh: boolean) {
		const r = this.rand;
		const m = this.map;
		const d3 = this.p3;
		let x = 0;
		let y = 0;
		let z = 0;
		for (let tries = 0; tries < 24; tries++) {
			const k = r();
			if (k < 0.22) {
				const far = this.ray(m[0] + m[2] * r(), 0.08 + 0.87 * r(), d3);
				if (far < 6.4) continue;
				const t = 6.2 + (far - 6.2) * r();
				x = d3[0] * t;
				y = CAM.h + d3[1] * t;
				z = d3[2] * t;
			} else if (k < 0.52) {
				x = 0.1 + (ROOM.R - 0.15) * r();
				y = 0.02 + 0.28 * r();
				z = 6.2 + (ROOM.D - 0.1 - 6.2) * r();
			} else if (k < 0.63) {
				x = ROOM.R - 0.05 - 0.55 * r();
				y = 0.03 + 1.22 * r();
				z = GAP.z0 + (GAP.z1 - GAP.z0) * r();
			} else if (k < 0.86) {
				// most from just over the head, so the rise is seen to start at the person
				x = PERSON[0] - 0.08 + (PERSON[1] - PERSON[0] + 0.16) * r();
				y = PERSON[3] + 0.02 + 1.25 * r() ** 1.6;
				z = PERSON[4] - 0.08 + (PERSON[5] - PERSON[4] + 0.16) * r();
			} else if (k < 0.91) {
				x = LAMP[0] - 0.1 + 0.2 * r();
				y = LAMP[1] + 0.1 + 1.35 * r();
				z = LAMP[2] - 0.1 + 0.2 * r();
			} else {
				x = 0.3 + (ROOM.R - 0.35) * r();
				y = 1.7 + 0.75 * r();
				z = 6.8 + (ROOM.D - 0.1 - 6.8) * r();
			}
			if (!this.inside(x, y, z) || !this.seen(x, y, z)) continue;
			break;
		}
		const o = i * 3;
		this.pos[o] = x;
		this.pos[o + 1] = y;
		this.pos[o + 2] = z;
		const life = 3.2 + 3.6 * r();
		this.life[i] = life;
		this.age[i] = fresh ? life * r() : 0;
		// No step to draw yet: where it was is where it is.
		const d = i * STRIDE;
		this.data[d] = this.data[d + 3] = x;
		this.data[d + 1] = this.data[d + 4] = y;
		this.data[d + 2] = this.data[d + 5] = z;
		this.data[d + 7] = 0;
		this.data[d + 8] = 0;
	}

	/** Inside the room's air (not in a wall, the person or the desk). */
	private inside(x: number, y: number, z: number) {
		if (x < G.x0 + 0.02 || x > ROOM.R - 0.01 || y < 0.01 || y > ROOM.H - 0.01 || z > ROOM.D - 0.01 || z < 5.6) return false;
		const P = PERSON;
		const D = DESK;
		if (x > P[0] && x < P[1] && y > P[2] && y < P[3] && z > P[4] && z < P[5]) return false;
		if (x > D[0] && x < D[1] && y > D[2] && y < D[3] && z > D[4] && z < D[5]) return false;
		return true;
	}

	/** Move every speck by dt along the air (the midpoint rule), and write the step it took. */
	private advance(dt: number) {
		const { pos, data, field, s, s2 } = this;
		for (let i = 0; i < this.n; i++) {
			this.age[i] += dt;
			if (this.age[i] >= this.life[i]) {
				this.spawn(i, false);
				continue;
			}
			const o = i * 3;
			const x = pos[o];
			const y = pos[o + 1];
			const z = pos[o + 2];
			field.at(x, y, z, s);
			field.at(x + 0.5 * dt * s[0], y + 0.5 * dt * s[1], z + 0.5 * dt * s[2], s2);
			let nx = x + dt * s2[0];
			const ny = Math.min(ROOM.H - 0.012, Math.max(0.012, y + dt * s2[1]));
			const nz = Math.min(ROOM.D - 0.012, z + dt * s2[2]);
			// The floor, the ceiling, the back wall and the window wall (but for the door's opening) are
			// closed: the air runs along them, not through. (The cells' centres stand a hand off them, so
			// the air read there leans into them a little; a speck that sank into the floor would be lost
			// to the cold air's run over it.)
			const opening = nz > GAP.z0 && nz < GAP.z1 && ny < GAP.top;
			if (!opening) nx = Math.min(ROOM.R - 0.012, nx);
			nx = Math.max(G.x0 + 0.025, nx);
			if (!this.inside(nx, ny, nz)) {
				this.spawn(i, false);
				continue;
			}
			pos[o] = nx;
			pos[o + 1] = ny;
			pos[o + 2] = nz;
			const sp = Math.hypot(s2[0], s2[1], s2[2]);
			// It comes and goes softly over its life. Quick air draws clearly, and so does air well off the
			// room's own temperature (the warm column over the person is slow); the room's slow stirring
			// barely.
			const a = this.age[i];
			const env = clamp(a / 0.5) * clamp((this.life[i] - a) / 0.8);
			const quick = Math.max(clamp((sp - 0.05) / 0.25), 0.8 * clamp((Math.abs(s2[3] - 23.8) - 0.2) / 1.0));
			// Slow warm air (the rise over the person and the lamp) keeps its trace longer.
			const lasting = clamp((s2[3] - 24.0) / 0.6) * (1 - clamp((sp - 0.12) / 0.15));
			const d = i * STRIDE;
			data[d] = x;
			data[d + 1] = y;
			data[d + 2] = z;
			data[d + 3] = nx;
			data[d + 4] = ny;
			data[d + 5] = nz;
			data[d + 6] = onScale(s2[3]);
			data[d + 7] = env * (0.03 + 0.62 * quick);
			data[d + 8] = lasting;
		}
	}

	// -------------------------------------------------------------- the layers

	/** The two layers at w × h, empty, in the format the context draws into (half floats; eight bits
	 *  if it will not after all), on the layer's unit and their framebuffers bound in turn; whether the
	 *  context could draw into them at all; and whether they are half floats. */
	private alloc(w: number, h: number, half = this.half): [(WebGLTexture | null)[], (WebGLFramebuffer | null)[], boolean, boolean] {
		const gl = this.gl;
		const tex: (WebGLTexture | null)[] = [];
		const fbo: (WebGLFramebuffer | null)[] = [];
		let whole = true;
		for (let i = 0; i < 2; i++) {
			const t = gl.createTexture();
			const f = gl.createFramebuffer();
			tex.push(t);
			fbo.push(f);
			// (A lost context makes nothing; what it gives back is built again when it is restored.)
			if (gl.isContextLost()) continue;
			// No handle, no layer: a null framebuffer would bind the canvas's own, which may pass.
			if (!t || !f) {
				whole = false;
				continue;
			}
			gl.activeTexture(gl.TEXTURE0 + UNIT_LAYER);
			gl.bindTexture(gl.TEXTURE_2D, t);
			if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
			else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.bindFramebuffer(gl.FRAMEBUFFER, f);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
			if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
				whole = false;
				continue;
			}
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT);
		}
		if (!whole && half) {
			for (let i = 0; i < 2; i++) {
				gl.deleteTexture(tex[i]);
				gl.deleteFramebuffer(fbo[i]);
			}
			return this.alloc(w, h, false);
		}
		return [tex, fbo, whole, half];
	}

	/** The layer pair's own textures and framebuffers let go (the kept still, if one of them, kept). */
	private drop(tex: (WebGLTexture | null)[], fbo: (WebGLFramebuffer | null)[]) {
		const gl = this.gl;
		for (let i = 0; i < 2; i++) {
			if (tex[i] !== this.still) gl.deleteTexture(tex[i]);
			gl.deleteFramebuffer(fbo[i]);
		}
	}

	/** Size the layers to the picture as the canvas shows it (a layer pixel per canvas pixel, within
	 *  a budget). What they hold is carried over to the new size: a new size neither runs the specks
	 *  on nor starts the traces again (a still stays the still it was). */
	private fit() {
		const gl = this.gl;
		const W = gl.drawingBufferWidth;
		const H = gl.drawingBufferHeight;
		const m = this.map;
		const ai = (16 / 9) * (m[2] / m[3]);
		const ac = W / H;
		const zw = ac > ai ? [1, ai / ac] : [ac / ai, 1];
		let w = Math.round(W / zw[0]);
		let h = Math.round(H / zw[1]);
		const lim = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
		const k = Math.min(1, lim / Math.max(w, h), Math.sqrt(7e6 / (w * h)));
		w = Math.max(2, Math.round(w * k));
		h = Math.max(2, Math.round(h * k));
		if (w === this.w && h === this.h) {
			this.k = k;
			return;
		}
		// A size the context would not draw into is tried again now and then, not every frame.
		const size = `${w}x${h}`;
		if (size === this.failed && performance.now() < this.retry) return;
		const a = gl.getParameter(gl.ACTIVE_TEXTURE);
		const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
		const [tex, fbo, whole, half] = this.alloc(w, h);
		if (!whole) {
			// Keep the layers there are (and the size they are), and try again in a second — asking for
			// the frame then, as a frame held still is not drawn again by itself.
			for (let i = 0; i < 2; i++) {
				gl.deleteTexture(tex[i]);
				gl.deleteFramebuffer(fbo[i]);
			}
			this.failed = size;
			this.retry = performance.now() + 1000;
			clearTimeout(this.retryTimer);
			this.retryTimer = setTimeout(() => this.again(), 1000);
			gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
			gl.activeTexture(gl.TEXTURE0 + UNIT_LAYER);
			gl.bindTexture(gl.TEXTURE_2D, this.tex[this.cur]);
			gl.activeTexture(a);
			return;
		}
		this.failed = '';
		clearTimeout(this.retryTimer);
		this.half = half;
		this.k = k;
		if (this.w > 0) {
			gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[this.cur]);
			gl.viewport(0, 0, w, h);
			gl.disable(gl.BLEND);
			gl.useProgram(this.fade);
			gl.activeTexture(gl.TEXTURE0 + UNIT_LAYER);
			gl.bindTexture(gl.TEXTURE_2D, this.still ?? this.tex[this.cur]);
			gl.uniform1i(this.loc.fuPrev, UNIT_LAYER);
			gl.uniform1f(this.loc.fuCopy, 1);
			gl.uniform2f(this.loc.fuOut, w, h);
			gl.bindVertexArray(this.empty);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.uniform1f(this.loc.fuCopy, 0);
		}
		this.drop(this.tex, this.fbo);
		this.tex = tex;
		this.fbo = fbo;
		this.w = w;
		this.h = h;
		gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
		gl.activeTexture(gl.TEXTURE0 + UNIT_LAYER);
		gl.bindTexture(gl.TEXTURE_2D, this.tex[this.cur]);
		gl.activeTexture(a);
	}

	/** One frame of the traces: the last layer faded into the other, this frame's steps drawn on it. */
	private paint(dt: number) {
		const gl = this.gl;
		const next = 1 - this.cur;
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo[next]);
		gl.viewport(0, 0, this.w, this.h);
		gl.disable(gl.BLEND);
		gl.useProgram(this.fade);
		gl.activeTexture(gl.TEXTURE0 + UNIT_LAYER);
		gl.bindTexture(gl.TEXTURE_2D, this.tex[this.cur]);
		gl.uniform1i(this.loc.fuPrev, UNIT_LAYER);
		gl.uniform1f(this.loc.fuKeep, Math.exp(-dt / TAU));
		gl.uniform1f(this.loc.fuKeepLong, Math.exp(-dt / TAU_LONG));
		gl.uniform1f(this.loc.fuLess, (0.7 / 255) * (dt * 60));
		gl.uniform1f(this.loc.fuSteps, this.half ? 0 : 255);
		gl.uniform1f(this.loc.fuCopy, 0);
		gl.bindVertexArray(this.empty);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		gl.useProgram(this.seg);
		const m = this.map;
		gl.uniform4f(this.loc.uMapL, m[0], m[1], m[2], m[3]);
		gl.uniform2f(this.loc.uSize, this.w, this.h);
		// A trace's width at the reference depth: about a CSS pixel (canvas pixels per CSS pixel, as
		// the page sized the canvas) where the photograph stands a screen tall, finer where it is shown
		// smaller (a phone shows it half as tall: the threads keep to the room's scale, down to six
		// tenths); finer farther, wider nearer.
		const cssW = (gl.canvas as HTMLCanvasElement).clientWidth;
		const perCss = cssW > 0 ? gl.drawingBufferWidth / cssW : 1;
		const shown = clamp(this.h / this.k / perCss / 900, 0.6, 1);
		gl.uniform1f(this.loc.uPx, 1.05 * perCss * this.k * shown);
		gl.uniform1i(this.loc.uMask, UNIT_MASK);
		gl.uniform1i(this.loc.uNear, UNIT_NEAR);
		gl.bindVertexArray(this.vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
		gl.disable(gl.BLEND);
		this.cur = next;
		gl.bindTexture(gl.TEXTURE_2D, this.tex[this.cur]);
	}

	/** The frame: the field, the specks and the layers moved on (the frame's program in use, and put
	 *  back with everything else its own draw relies on). */
	frame(dt: number, now: AirNow) {
		const gl = this.gl;
		if (gl === noGL) return;
		const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
		const vp = gl.getParameter(gl.VIEWPORT) as Int32Array;
		const vao = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
		const buf = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
		const act = gl.getParameter(gl.ACTIVE_TEXTURE);
		this.fit();
		const flowing = this.field.update(now, dt, this.calm);
		// Nothing is drawn before the layers have a size of their own (a still run into none would be held).
		if (this.masks.ready && flowing && this.w > 0) {
			if (!this.run) {
				// Run ahead: with motion reduced, long enough for the traces to stand whole; moving, a
				// little, so the room is already flowing when it is first seen.
				const steps = this.calm ? 84 : 36;
				for (let i = 0; i < steps; i++) {
					this.advance(1 / 30);
					this.paint(1 / 30);
				}
				this.run = true;
				// Held from here on: kept as it stands, the source of any new size.
				if (this.calm) this.still = this.tex[this.cur];
			} else if (!this.calm && dt > 0) {
				this.advance(dt);
				this.paint(dt);
			}
		} else if (flowing && !this.calm && dt > 0) {
			// Until the masks are in nothing is drawn (it could not be kept off the person), but the
			// air keeps carrying the specks.
			this.advance(dt);
		}
		gl.activeTexture(gl.TEXTURE0 + UNIT_LAYER);
		gl.bindTexture(gl.TEXTURE_2D, this.tex[this.cur]);
		gl.activeTexture(act);
		gl.useProgram(this.main);
		gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
		gl.viewport(vp[0], vp[1], vp[2], vp[3]);
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
	}

	dispose() {
		const gl = this.gl;
		clearTimeout(this.retryTimer);
		this.masks.dispose();
		if (gl === noGL) return;
		gl.deleteProgram(this.seg);
		gl.deleteProgram(this.fade);
		gl.deleteVertexArray(this.vao);
		gl.deleteVertexArray(this.empty);
		gl.deleteBuffer(this.corner);
		gl.deleteBuffer(this.inst);
		this.drop(this.tex, this.fbo);
		gl.deleteTexture(this.still);
		this.still = null;
	}
}
