// A place in the round, seen from above at a slant and without perspective, in metres: faces in the colour of the night, which
// hide what is behind them; fine lines on their edges; threads along which light runs; and dots that stand at a place (people,
// leaves). The graphics card sorts out what hides what. The lines and dots of the picture itself (stipple.ts) are drawn over
// it, and find their places through the same view.
import { clamp, mix, smooth } from './math.js';
import type { RGB } from './stipple.js';

/** How the place is looked at. */
export class View {
	/** the place in the middle of the look, m, and where in the picture it stands, px */
	cx = 0;
	cy = 0;
	cz = 0;
	x = 0;
	y = 0;
	/** px for a metre */
	scale = 4;
	/** which way on the map runs to the right (rad from its x), and how steeply it is looked down at */
	turn = Math.PI / 4;
	tilt = 0.7;
	/** where a place stands in the picture, px, and how far away it is, m */
	at(x: number, y: number, z = 0): [x: number, y: number, far: number] {
		const { turn, tilt, scale } = this, c = Math.cos(turn), s = Math.sin(turn), dx = x - this.cx, dy = y - this.cy, dz = z - this.cz, d = dy * c - dx * s;
		return [this.x + scale * (dx * c + dy * s), this.y - scale * (d * Math.sin(tilt) + dz * Math.cos(tilt)), d * Math.cos(tilt) - dz * Math.sin(tilt)];
	}
	/** the place on the ground that stands there in the picture */
	ground(x: number, y: number): [x: number, y: number] {
		const { turn, tilt, scale } = this, c = Math.cos(turn), s = Math.sin(turn), a = (x - this.x) / scale, d = ((this.y - y) / scale + this.cz * Math.cos(tilt)) / Math.sin(tilt);
		return [this.cx + a * c - d * s, this.cy + a * s + d * c];
	}
}

/** a part of the model: what the card has of it is made anew when it is stale */
abstract class Part {
	stale = true;
	/** how strongly it shows (0…1) */
	on = 1;
	/** how far it has sunk into the ground, m: what is lower than that lies in it and is not seen */
	drop = 0;
	n = 0;
	protected f = new Float32Array(0);
	protected b = new Uint8Array(0);
	/** numbers for each, and bytes for each after them */
	protected constructor(
		readonly floats: number,
		readonly bytes: number
	) {}
	get size() {
		return 4 * this.floats + this.bytes;
	}
	get data() {
		return this.b.subarray(0, this.n * this.size);
	}
	protected room() {
		const need = (this.n + 1) * this.size;
		if (this.b.length >= need) return;
		const more = new ArrayBuffer(Math.ceil(Math.max(256 * this.size, need * 1.7) / 4) * 4), b = new Uint8Array(more);
		b.set(this.b);
		this.b = b;
		this.f = new Float32Array(more);
	}
	clear() {
		this.n = 0;
		this.stale = true;
	}
}

/** faces: triangles, each with how much light it catches (0…1) */
export class Faces extends Part {
	/** the light they catch */
	light: RGB = [58, 84, 118];
	/** how much of them is there: where it is less than all, what is behind them is seen between ever smaller dots of them; at 0
	 *  they are clear */
	solid = 1;
	constructor() {
		super(3, 4);
	}
	private corner(p: readonly number[], a: number) {
		this.room();
		this.f.set([p[0], p[1], p[2]], this.n * 4);
		this.b[this.n * 16 + 12] = clamp(a) * 255;
		this.n++;
		this.stale = true;
	}
	/** a flat face through places in turn, which bulges nowhere inwards at its first */
	face(p: readonly (readonly number[])[], a: number, low = a) {
		const z = Math.min(...p.map((q) => q[2])), h = Math.max(...p.map((q) => q[2])) - z || 1;
		for (let i = 1; i < p.length - 1; i++) for (const q of [p[0], p[i], p[i + 1]]) this.corner(q, low + ((a - low) * (q[2] - z)) / h);
	}
	/** whether one of them stands at a place, or before it, for the one who looks: what is so high hides the ground so far
	 *  behind it. The place is on the ground, or `up` m over it */
	hides(view: View, x: number, y: number, up = 0) {
		const { f, drop } = this, far = 1 / Math.tan(view.tilt), u = -Math.sin(view.turn) * far, v = Math.cos(view.turn) * far, p = [0, 0, 0, 0, 0, 0], h = [0, 0, 0];
		if (this.on <= 0.003 || this.solid < 0.5) return false;
		for (let t = 0; t + 2 < this.n; t += 3) {
			let high = 0;
			for (let k = 0; k < 3; k++) {
				const i = 4 * (t + k), z = (h[k] = Math.max(0, f[i + 2] - drop));
				high = Math.max(high, z);
				p[2 * k] = f[i] + u * (z - up) - x;
				p[2 * k + 1] = f[i + 1] + v * (z - up) - y;
			}
			if (high < up) continue;
			const a = p[0] * p[3] - p[1] * p[2], b = p[2] * p[5] - p[3] * p[4], c = p[4] * p[1] - p[5] * p[0], all = a + b + c;
			if (!high || Math.abs(all) <= 1e-6 || !((a >= -1e-6 && b >= -1e-6 && c >= -1e-6) || (a <= 1e-6 && b <= 1e-6 && c <= 1e-6))) continue;
			// (where it is in the way it has to be the higher of the two: what is lower there stands behind)
			if (!up || (b * h[0] + c * h[1] + a * h[2]) / all > up) return true;
		}
		return false;
	}
}

/** lines: straight pieces, each with a strength at either end, a colour and a width */
export class Lines extends Part {
	constructor() {
		super(6, 8);
	}
	line(p: readonly number[], q: readonly number[], c: RGB, a: number, w = 1, b = a) {
		this.room();
		const at = this.n * 32;
		this.f.set([p[0], p[1], p[2], q[0], q[1], q[2]], at / 4);
		this.b.set([c[0], c[1], c[2], clamp(w / 8) * 255, clamp(a) * 255, clamp(b) * 255], at + 24);
		this.n++;
		this.stale = true;
	}
	/** a line through places in turn */
	way(p: readonly (readonly number[])[], c: RGB, a: number, w = 1, close = false) {
		for (let i = 1; i < p.length + (close ? 1 : 0); i++) this.line(p[i - 1], p[i % p.length], c, a, w);
	}
}

/** Threads: ways through places in turn, with the time at which what goes along them gets to each (s). Light runs along
 *  them, as fast as that. */
export class Threads extends Part {
	/** how much of them always shows, and how bright what runs along them is */
	rest = 0.2;
	run = 0.8;
	/** how many s there are between one light and the next, and how much of that its tail takes */
	every = 7;
	tail = 0.4;
	width = 1.1;
	/** how much wider they are for each step of their tone, px */
	swell = 0;
	/** their colour, that of what is fast, and that of what is too fast */
	pale: RGB = [150, 178, 214];
	warm: RGB = [240, 184, 119];
	red: RGB = [255, 122, 92];
	constructor() {
		super(8, 8);
	}
	/** room for so many pieces, all at once */
	have(n: number) {
		const b = new Uint8Array(n * this.size);
		b.set(this.data.subarray(0, b.length));
		this.b = b;
		this.f = new Float32Array(b.buffer);
	}
	/** one straight piece of a way, from (x, y, z), where what goes along it is at `t`, to (u, v, w) at `s`; its strength at either
	 *  end, and its tone there (0…2: pale, warm, red) */
	piece(x: number, y: number, z: number, t: number, u: number, v: number, w: number, s: number, a: number, b: number, c: number, d: number) {
		this.room();
		const { f, b: bytes } = this, at = this.n * 40, k = at / 4;
		f[k] = x;
		f[k + 1] = y;
		f[k + 2] = z;
		f[k + 3] = u;
		f[k + 4] = v;
		f[k + 5] = w;
		f[k + 6] = t;
		f[k + 7] = s;
		bytes[at + 33] = a * 255;
		bytes[at + 34] = b * 255;
		bytes[at + 36] = c * 127;
		bytes[at + 37] = d * 127;
		this.n++;
		this.stale = true;
	}
}

/** Dots that stand at a place, or by one: so many metres to its right and over it as it is seen. */
export class Motes extends Part {
	/** how many times larger than life what stands by a place is */
	life = 1;
	/** how far the wind sways what is over the ground, m for each metre over it */
	sway = 0;
	constructor() {
		super(5, 8);
	}
	mote(x: number, y: number, z: number, r: number, c: RGB, a: number, right = 0, up = 0) {
		this.room();
		const at = this.n * 28;
		this.f.set([x, y, z, right, up], at / 4);
		this.b.set([c[0], c[1], c[2], clamp(a) * 255, clamp(r / 8) * 255, (this.n * 157) % 256], at + 20);
		this.n++;
		this.stale = true;
	}
}

/** a place in the picture where less of the model shows: its corners, px, how soft its edge is, and how much shows in it */
export type Veil = [x0: number, y0: number, x1: number, y1: number, soft: number, on: number];

export class Model {
	readonly view = new View();
	faces: Faces[] = [];
	lines: Lines[] = [];
	threads: Threads[] = [];
	motes: Motes[] = [];
	/** the time, s, by which what moves by itself does so */
	clock = 0;
	/** how far around a place it shows: x, y, and the way from where it begins to fade to where it is gone, m */
	reach: [x: number, y: number, r0: number, r1: number] = [0, 0, 1e5, 2e5];
	veils: Veil[] = [];
	/** the parts that are drawn, whatever they are */
	get parts(): Part[] {
		return [...this.faces, ...this.lines, ...this.threads, ...this.motes];
	}
	/** the place on the ground that is seen at a place of the picture, m; none where something stands there or before it */
	seen(px: number, py: number): readonly [x: number, y: number] | null {
		const at = this.view.ground(px, py);
		return this.faces.some((f) => f.hides(this.view, ...at)) ? null : at;
	}
	/** how much is left of what is at a place of the picture and stands on that place of the ground, 0…1: the town ends where
	 *  its reach does, and its veils lie over the picture */
	shows(px: number, py: number, [x, y]: readonly [x: number, y: number]) {
		const { reach: [u, v, near, far] } = this;
		return (1 - smooth((Math.hypot(x - u, y - v) - near) / (far - near))) * this.veils.reduce((a, [x0, y0, x1, y1, soft, on]) => a * mix(on, 1, smooth(Math.hypot(Math.max(x0 - px, px - x1, 0), Math.max(y0 - py, py - y1, 0)) / soft)), 1);
	}
}

const VEILS = 4;
/** how much of a place shows: that of the ground it is over, and that of where it stands in the picture, px */
const SEEN = `uniform vec4 uAt;
uniform float uDpr;
uniform vec4 uReach;
uniform vec4 uVeil[${VEILS}];
uniform vec2 uSoft[${VEILS}];
float seen(vec2 p, vec2 s) {
	float a = 1.0 - smoothstep(uReach.z, uReach.w, distance(p, uReach.xy));
	for (int i = 0; i < ${VEILS}; i++) {
		vec2 off = max(max(uVeil[i].xy - s, s - uVeil[i].zw), 0.0);
		a *= mix(uSoft[i].y, 1.0, smoothstep(0.0, 1.0, length(off) / uSoft[i].x));
	}
	return a;
}
`;
const LOOK = `#version 300 es
precision highp float;
uniform vec4 uLook;
uniform vec4 uWay;
uniform float uOn;
uniform float uDrop;
uniform float uClock;
${SEEN}// a place, in px, and how far away it is, in m
vec3 put(vec3 p) {
	vec3 d = vec3(p.xy, max(p.z - uDrop, 0.0)) - uLook.xyz;
	float f = d.y * uWay.x - d.x * uWay.y;
	return vec3(uAt.x + uLook.w * (d.x * uWay.x + d.y * uWay.y), uAt.y - uLook.w * (f * uWay.z + d.z * uWay.w), f * uWay.w - d.z * uWay.z);
}
vec4 clip(vec3 s) { return vec4(s.x / uAt.z * 2.0 - 1.0, 1.0 - s.y / uAt.w * 2.0, s.z / 900.0, 1.0); }
`;
const NIGHT = '6.0 / 255.0, 13.0 / 255.0, 22.0 / 255.0';
const LIT = `#version 300 es
precision highp float;
`;
/** the same for what is long: it fades from one of its dots to the next, not from end to end */
const FADE = `${LIT}${SEEN}in vec2 vG;
float shown() { return seen(vG, vec2(gl_FragCoord.x, uAt.w * uDpr - gl_FragCoord.y) / uDpr); }
`;
const PROGRAMS = {
	faces: [
		`${LOOK}
layout(location = 0) in vec3 aP;
layout(location = 1) in vec4 aB;
uniform vec3 uLight;
out vec3 vC;
out vec2 vG;
void main() {
	gl_Position = clip(put(aP));
	vC = uLight * aB.x * uOn;
	vG = aP.xy;
}`,
		`${FADE}in vec3 vC;
uniform float uSolid;
out vec4 o;
void main() {
	if (uSolid < 1.0 && length(fract(gl_FragCoord.xy / (3.0 * uDpr)) - 0.5) * 1.42 > uSolid) discard;
	o = vec4(vec3(${NIGHT}) + vC * shown(), 1.0);
}`
	],
	lines: [
		`${LOOK}
layout(location = 0) in vec3 aP;
layout(location = 1) in vec3 aQ;
layout(location = 2) in vec4 aC;
layout(location = 3) in vec4 aA;
out vec4 vC;
out vec2 vE;
out vec2 vG;
void main() {
	vec3 a = put(aP), b = put(aQ);
	vec2 d = b.xy - a.xy, t = length(d) > 0.01 ? normalize(d) : vec2(1.0, 0.0);
	float e = float(gl_VertexID & 1), side = float(gl_VertexID >> 1) * 2.0 - 1.0, hw = aC.w * 4.0;
	vec3 p = mix(aP, aQ, e), s = mix(a, b, e);
	s.xy += vec2(-t.y, t.x) * side * (hw + 1.0);
	s.z -= 0.35;
	gl_Position = clip(s);
	vC = vec4(aC.rgb, mix(aA.x, aA.y, e) * uOn * step(uDrop, p.z + 0.01));
	vE = vec2(side * (hw + 1.0), hw) * uDpr;
	vG = p.xy;
}`,
		`${FADE}in vec4 vC;
in vec2 vE;
out vec4 o;
void main() {
	float a = vC.a * shown() * clamp(vE.y + 0.5 - abs(vE.x), 0.0, 1.0);
	o = vec4(vC.rgb * a, a);
}`
	],
	threads: [
		`${LOOK}
layout(location = 0) in vec3 aP;
layout(location = 1) in vec3 aQ;
layout(location = 2) in vec2 aT;
layout(location = 3) in vec4 aM;
layout(location = 4) in vec4 aN;
uniform vec2 uWide;
uniform vec4 uRun;
out vec2 vE;
out float vT;
out float vA;
out float vTone;
flat out float vPhase;
out vec2 vG;
void main() {
	vec3 a = put(aP), b = put(aQ);
	vec2 d = b.xy - a.xy, t = length(d) > 0.01 ? normalize(d) : vec2(1.0, 0.0);
	float e = float(gl_VertexID & 1), side = float(gl_VertexID >> 1) * 2.0 - 1.0, tone = mix(aN.x, aN.y, e) * 2.008, hw = (uWide.x + uWide.y * tone) * 0.5;
	vec3 p = mix(aP, aQ, e), s = mix(a, b, e);
	s.xy += vec2(-t.y, t.x) * side * (hw + 1.0);
	s.z -= 0.5;
	// where nothing shows but the light that runs along them, a piece without any is left out
	vec2 back = fract((uClock - aT) / uRun.z + aM.x);
	gl_Position = uRun.x <= 0.0 && min(back.x, back.y) > uRun.w ? vec4(2.0, 2.0, 2.0, 1.0) : clip(s);
	vE = vec2(side * (hw + 1.0), hw) * uDpr;
	vT = mix(aT.x, aT.y, e);
	vA = mix(aM.y, aM.z, e) * uOn;
	vTone = tone;
	vPhase = aM.x;
	vG = p.xy;
}`,
		`${FADE}in vec2 vE;
in float vT;
in float vA;
in float vTone;
flat in float vPhase;
uniform float uClock;
uniform vec4 uRun;
uniform vec3 uPale;
uniform vec3 uWarm;
uniform vec3 uRed;
out vec4 o;
void main() {
	// how far behind the last light this place is, in parts of the way to the next one
	float back = fract((uClock - vT) / uRun.z + vPhase), light = back < uRun.w ? pow(1.0 - back / uRun.w, 2.2) : 0.0;
	light *= smoothstep(0.0, 0.034 * uRun.w, back);
	float a = vA * shown() * (uRun.x + uRun.y * light) * clamp(vE.y + 0.5 - abs(vE.x), 0.0, 1.0);
	vec3 c = mix(mix(uPale, uWarm, clamp(vTone, 0.0, 1.0)), uRed, clamp(vTone - 1.0, 0.0, 1.0));
	o = vec4(mix(c, vec3(1.0), 0.45 * light * light) * a, a);
}`
	],
	motes: [
		`${LOOK}
layout(location = 0) in vec3 aP;
layout(location = 1) in vec2 aBy;
layout(location = 2) in vec4 aC;
layout(location = 3) in vec4 aB;
uniform vec2 uLife;
out vec4 vC;
out float vPx;
void main() {
	vec3 s = put(aP);
	float swing = uLife.y * (aBy.y + aP.z) * sin(uClock * 1.7 + aB.y * 6.283 + aP.x * 0.13);
	s.xy += uLook.w * vec2(aBy.x * uLife.x + swing, -aBy.y * uLife.x);
	s.z -= 0.7 + aBy.y * uLife.x * 0.6;
	float a = aC.a * uOn * seen(aP.xy, s.xy);
	vPx = 2.0 * aB.x * 8.0 * uDpr + 1.0;
	gl_Position = a < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : clip(s);
	gl_PointSize = vPx;
	vC = vec4(aC.rgb, a);
}`,
		`${LIT}in vec4 vC;
in float vPx;
out vec4 o;
void main() {
	float a = vC.a * clamp((vPx * 0.5 - length(gl_PointCoord - 0.5) * vPx) / 1.6, 0.0, 1.0);
	o = vec4(vC.rgb * a, a * 0.6);
}`
	]
} as const;
type Kind = keyof typeof PROGRAMS;
/** by kind: numbers and bytes as the programs take them (how many, from which byte on), and whether each is a piece of line of four corners */
const TAKES: Record<Kind, { of: [n: number, at: number, byte: boolean][]; piece: boolean }> = {
	faces: { of: [[3, 0, false], [4, 12, true]], piece: false },
	lines: { of: [[3, 0, false], [3, 12, false], [4, 24, true], [4, 28, true]], piece: true },
	threads: { of: [[3, 0, false], [3, 12, false], [2, 24, false], [4, 32, true], [4, 36, true]], piece: true },
	motes: { of: [[3, 0, false], [2, 12, false], [4, 20, true], [4, 24, true]], piece: false }
};
const rgb = (c: RGB) => [c[0] / 255, c[1] / 255, c[2] / 255] as const;

/** what draws a model on a canvas of the card's; the canvas has to have a depth of its own */
export class ModelPrint {
	private readonly prog = {} as Record<Kind, WebGLProgram>;
	private readonly set = new Map<string, WebGLUniformLocation | null>();
	private readonly has = new Map<Part, { vao: WebGLVertexArrayObject; buf: WebGLBuffer; size: number }>();
	/** whether the card has been given a part it did not have */
	private more = false;
	constructor(
		private readonly gl: WebGL2RenderingContext,
		program: (vert: string, frag: string) => WebGLProgram
	) {
		for (const k of Object.keys(PROGRAMS) as Kind[]) this.prog[k] = program(...(PROGRAMS[k] as unknown as [string, string]));
	}
	private at(kind: Kind, name: string) {
		const key = `${kind} ${name}`;
		if (!this.set.has(key)) this.set.set(key, this.gl.getUniformLocation(this.prog[kind], name));
		return this.set.get(key)!;
	}
	private bind(kind: Kind, p: Part) {
		const { gl } = this, { of, piece } = TAKES[kind];
		let had = this.has.get(p);
		if (!had) {
			had = { vao: gl.createVertexArray()!, buf: gl.createBuffer()!, size: 0 };
			this.has.set(p, had);
			this.more = true;
			gl.bindVertexArray(had.vao);
			gl.bindBuffer(gl.ARRAY_BUFFER, had.buf);
			of.forEach(([n, at, byte], i) => {
				gl.enableVertexAttribArray(i);
				gl.vertexAttribPointer(i, n, byte ? gl.UNSIGNED_BYTE : gl.FLOAT, byte, p.size, at);
				if (piece) gl.vertexAttribDivisor(i, 1);
			});
			p.stale = true;
		}
		gl.bindVertexArray(had.vao);
		if (p.stale) {
			const data = p.data;
			gl.bindBuffer(gl.ARRAY_BUFFER, had.buf);
			if (data.length > had.size) gl.bufferData(gl.ARRAY_BUFFER, (had.size = Math.ceil(data.length * 1.2)), gl.DYNAMIC_DRAW);
			gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
			p.stale = false;
		}
	}
	/** draws them, and lets go of what the card has of others: a picture that is set out anew is made of other parts */
	show(models: readonly Model[], w: number, h: number, dpr: number, up: number) {
		for (const m of models) this.draw(m, w, h, dpr, up);
		if (!this.more) return;
		this.more = false;
		const now = new Set(models.flatMap((m) => m.parts));
		for (const [p, { vao, buf }] of this.has) {
			if (now.has(p)) continue;
			this.gl.deleteVertexArray(vao);
			this.gl.deleteBuffer(buf);
			this.has.delete(p);
		}
	}
	private draw(m: Model, w: number, h: number, dpr: number, up: number) {
		const { gl } = this, { view: v } = m, veil = new Float32Array(4 * VEILS), soft = new Float32Array(2 * VEILS);
		for (let i = 0; i < VEILS; i++) {
			const [x0, y0, x1, y1, s, on] = m.veils[i] ?? [-9e4, -9e4, -9e4, -9e4, 1, 1];
			veil.set([x0, y0 + up, x1, y1 + up], 4 * i);
			soft.set([s, on], 2 * i);
		}
		const use = (kind: Kind) => {
			gl.useProgram(this.prog[kind]);
			gl.uniform4f(this.at(kind, 'uLook'), v.cx, v.cy, v.cz, v.scale);
			gl.uniform4f(this.at(kind, 'uWay'), Math.cos(v.turn), Math.sin(v.turn), Math.sin(v.tilt), Math.cos(v.tilt));
			gl.uniform4f(this.at(kind, 'uAt'), v.x, v.y + up, w, h);
			gl.uniform4f(this.at(kind, 'uReach'), ...m.reach);
			gl.uniform4fv(this.at(kind, 'uVeil'), veil);
			gl.uniform2fv(this.at(kind, 'uSoft'), soft);
			gl.uniform1f(this.at(kind, 'uDpr'), dpr);
			gl.uniform1f(this.at(kind, 'uClock'), m.clock);
		};
		const each = <P extends Part>(kind: Kind, list: P[], how: (p: P) => void) => {
			const shown = list.filter((p) => p.n && p.on > 0.003);
			if (!shown.length) return;
			use(kind);
			for (const p of shown) {
				gl.uniform1f(this.at(kind, 'uOn'), p.on);
				gl.uniform1f(this.at(kind, 'uDrop'), p.drop);
				how(p);
				this.bind(kind, p);
				if (TAKES[kind].piece) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, p.n);
				else gl.drawArrays(kind === 'faces' ? gl.TRIANGLES : gl.POINTS, 0, p.n);
			}
		};
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		gl.depthMask(true);
		gl.clearDepth(1);
		gl.clear(gl.DEPTH_BUFFER_BIT);
		gl.disable(gl.BLEND);
		each('faces', m.faces.filter((p) => p.solid > 0), (p) => {
			gl.uniform3f(this.at('faces', 'uLight'), ...rgb(p.light));
			gl.uniform1f(this.at('faces', 'uSolid'), p.solid);
		});
		gl.depthMask(false);
		gl.enable(gl.BLEND);
		// each lights what is left dark, as the lines of the picture do
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
		each('lines', m.lines, () => {});
		each('threads', m.threads, (p) => {
			gl.uniform2f(this.at('threads', 'uWide'), p.width, p.swell);
			gl.uniform4f(this.at('threads', 'uRun'), p.rest, p.run, p.every, p.tail);
			gl.uniform3f(this.at('threads', 'uPale'), ...rgb(p.pale));
			gl.uniform3f(this.at('threads', 'uWarm'), ...rgb(p.warm));
			gl.uniform3f(this.at('threads', 'uRed'), ...rgb(p.red));
		});
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		each('motes', m.motes, (p) => {
			gl.uniform2f(this.at('motes', 'uLife'), p.life, p.sway);
		});
		gl.disable(gl.DEPTH_TEST);
		gl.depthMask(true);
	}
}
