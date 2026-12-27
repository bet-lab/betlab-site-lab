// The paper of ?ai=d, drawn over the photograph of its street: thin printed strips, each a surface of points (ai-tape-way.ts)
// that the graphics card spans. What is printed on them is worked out where it is seen, from the record itself (a texture of
// one byte an hour): the line of the load and the tone under it, the days, the weekdays' letters. So it is as sharp up close
// as it is far away, and it is never a picture of a chart.
import { CAM, EDGE, MOUTH, NEW, OLD, POINTS, SHAPE, STRIDE } from './ai-tape-way.js';

/** Points across a strip: it is a little hollow, as paper off a roll is. */
const ACROSS = 7;
const f = (x: number) => x.toFixed(4);

const VERTEX = `#version 300 es
precision highp float;
in vec4 aP0, aU0, aN0, aP1, aU1, aN1;
uniform vec4 uCrop;
uniform vec2 uRes;
uniform float uFlat; // 0: the paper itself; 1, 2: its shade on the old fronts, on the new one; 3: on the paper behind it
out vec3 vAt;
out vec3 vFace;
out float vOff; // how far off the wall it shades it is
out vec2 vOn;   // the day, and how far across (0 at the foot … 1)
out float vIn;  // how far inside its roll
flat out float vHalf;
const vec3 EYE = vec3(${f(CAM.x)}, 0.0, ${f(CAM.z)});
const float F = ${f(CAM.f)};
void main() {
	bool next = (gl_VertexID & 1) == 1;
	vec4 P = next ? aP1 : aP0, U = next ? aU1 : aU0, N = next ? aN1 : aN0;
	float v = float(gl_VertexID >> 1) / ${f(ACROSS - 1)};
	// (its two edges stand out by a pixel or so, for the smoothing of them)
	float px = max(P.y, 1.0) * uCrop.z / (F * uRes.x);
	float out_ = uFlat > 2.5 ? 0.4 / (2.0 * U.w) : uFlat > 0.5 ? 0.55 : 1.5 * px / (2.0 * U.w);
	v += v < 0.01 ? -out_ : v > 0.99 ? out_ : 0.0;
	float w = 2.0 * v - 1.0;
	vec3 q = P.xyz + U.xyz * (w * U.w) - N.xyz * (0.07 * U.w * (min(w * w, 1.0) - 0.33));
	vOff = 0.0;
	if (uFlat > 2.5) q.z -= 0.05;
	else if (uFlat > 1.5) { vOff = ${f(NEW)} - q.y; q.y = ${f(NEW)} - 0.02; q.z -= 0.35 * vOff; }
	else if (uFlat > 0.5) { vOff = q.x - (${f(OLD)}); q.x = ${f(OLD)} + 0.02; q.z -= 0.35 * vOff; }
	vAt = q;
	vFace = N.xyz;
	vOn = vec2(P.w, v);
	vIn = N.w;
	vHalf = U.w;
	vec3 d = q - EYE;
	float Y = max(d.y, 0.05);
	float x = ((0.5 - uCrop.x) * Y + F * d.x) / uCrop.z * 2.0 - Y;
	float y = Y - 2.0 * ((${f(CAM.horizon)} - uCrop.y) * Y - F * d.z * ${f(SHAPE)}) / uCrop.w;
	gl_Position = vec4(x, y, (Y - 3.0) / 60.0 * Y - Y, Y);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
in vec3 vAt;
in vec3 vFace;
in float vOff;
in vec2 vOn;
in float vIn;
flat in float vHalf;
uniform sampler2D uHours;
uniform sampler2D uLetters;
uniform float uFlat;
uniform vec3 uRow;    // the row it shows, the row from its joint on, the joint's day
uniform vec2 uSpan;   // the days there are of it: from, to
uniform float uDay;   // how long a day is (m)
uniform float uWrit;  // how far the line on the later paper is written (days)
uniform float uTongue; // which row of the letters
out vec4 o;
const vec3 EYE = vec3(${f(CAM.x)}, 0.0, ${f(CAM.z)});
vec3 toLin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSrgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float hourOf(int row, int h) { return texelFetch(uHours, ivec2(clamp(h, 0, 2303), row), 0).r * 1.3 - 0.1; }
void main() {
	// into a window or the terrace: only what its opening shows; behind the new building's front, only what is beside it
	if (vAt.x < ${f(OLD - 0.02)}) discard;
	float deep = 0.0;     // (0 … 1: how far into the terrace's dark)
	vec2 at = EYE.xz + (vAt.xz - EYE.xz) * ${f(NEW)} / max(vAt.y, 0.05);
	if (vAt.y > ${f(NEW)} && at.x > ${f(EDGE)}) {
		if (at.x < ${f(MOUTH[0])} || at.x > ${f(MOUTH[1])} || at.y < ${f(MOUTH[2])} || at.y > ${f(MOUTH[3])}) discard;
		deep = clamp((vAt.y - ${f(NEW)}) / 2.6, 0.0, 1.0);
	}
	float day = vOn.x, v = vOn.y;
	if (uFlat > 2.5) {
		// what a strip keeps of the light from the paper close behind it
		o = vec4(0.0, 0.0, 0.0, 0.5 * exp(-max(abs(2.0 * v - 1.0) - 1.0, 0.0) * vHalf / 0.11) * (1.0 - deep) * (1.0 - vIn));
		if (o.a < 0.004) discard;
		return;
	}
	if (uFlat > 0.5) {
		// what the paper keeps of the sky's light from the wall behind it: soft, and gone a couple of metres off
		if (vOff < 0.0) discard;
		float e = 1.0 - smoothstep(0.5, 1.5, abs(2.0 * v - 1.0));
		o = vec4(0.0, 0.0, 0.0, 0.46 * e * exp(-vOff / 0.9));
		if (o.a < 0.004) discard;
		return;
	}
	vec2 m = vec2(day * uDay, (v - 0.5) * 2.0 * vHalf);
	// how many pixels one metre of the print is, each way (the inverse of what a pixel is in metres)
	vec2 dx = dFdx(m), dy = dFdy(m);
	float det = dx.x * dy.y - dx.y * dy.x;
	mat2 px = abs(det) > 1e-12 ? mat2(dy.y, -dx.y, -dy.x, dx.x) / det : mat2(0.0);
	// (the nearest way out of the strip is square to its edge as it is seen: pixels to a metre, square to its length and to its
	// width)
	vec2 along = px[0], across = px[1];
	float area = abs(along.x * across.y - along.y * across.x);
	float sq = area / max(length(along), 1e-6), sl = area / max(length(across), 1e-6);
	float a = clamp((vHalf - abs(m.y)) * sq + 0.5, 0.0, 1.0);
	a *= clamp(min(day - uSpan.x, uSpan.y - day) * uDay * sl + 0.5, 0.0, 1.0);
	// (its end lies in the dark: it is lost there, not cut)
	a *= 1.0 - smoothstep(0.5, 0.95, deep);
	if (a < 0.004) discard;

	bool later = day >= uRow.z;
	int row = int(later ? uRow.y : uRow.x);
	float d = later ? day - uRow.z : day;
	vec3 view = normalize(EYE - vAt);
	bool front = dot(vFace, view) > 0.0;
	vec3 n = normalize(front ? vFace : -vFace);

	// the paper, and what is on it (all in light, not in the screen's numbers)
	vec3 sheet = later ? vec3(0.030, 0.150, 0.565) : vec3(0.870, 0.872, 0.850);
	vec3 ink = later ? vec3(0.96, 0.975, 1.0) : vec3(0.022, 0.028, 0.040);
	vec3 c = sheet;
	float day_px = length(along) * uDay;
	float wide_px = 2.0 * vHalf * sq;
	// lines at midnight, and a Monday's a little stronger (every record begins with one)
	float mid = abs(day - floor(day + 0.5)) * uDay * sl;
	float monday = step(mod(floor(day + 0.5), 7.0), 0.5);
	float grid = (1.0 - smoothstep(0.35, 1.15, mid)) * smoothstep(3.0, 14.0, day_px) * mix(0.16, 0.34, monday);
	const float FOOT = 0.23, TOP = 0.86;
	float inside = step(FOOT - 0.02, v) * step(v, TOP + 0.06);
	c = mix(c, ink, grid * inside);
	float base = abs(v - FOOT) * 2.0 * vHalf * sq;
	c = mix(c, ink, 0.30 * (1.0 - smoothstep(0.3, 1.1, base)));

	// the load: its line, hour by hour, and a tone under it
	float hp = max(day_px / 24.0, 1e-4);              // pixels to an hour
	float h = d * 24.0 - 0.5;
	int i0 = int(floor(h));
	float over = clamp(0.5 / hp, 0.5, 6.0);            // hours a pixel takes in, to either side
	float under = 0.0, low = 9.0, high = -9.0;
	for (int k = 0; k < 8; k++) {
		float x = h + (float(k) - 3.5) / 4.0 * over;
		int i = int(floor(x));
		float y = mix(hourOf(row, i), hourOf(row, i + 1), x - floor(x));
		low = min(low, y); high = max(high, y);
		under += smoothstep(-0.5, 0.5, (FOOT + y * (TOP - FOOT) - v) * 2.0 * vHalf * sq) / 8.0;
	}
	under *= step(FOOT, v);
	float near = 1e3;
	vec2 s0 = vec2(0.0);
	for (int k = -5; k <= 6; k++) {
		int i = i0 + k;
		vec2 s1 = px * vec2((float(i) - h) * uDay / 24.0, (FOOT + hourOf(row, i) * (TOP - FOOT) - v) * 2.0 * vHalf), r = s1 - s0;
		if (k > -5) near = min(near, length(s0 + r * clamp(-dot(s0, r) / max(dot(r, r), 1e-9), 0.0, 1.0)));
		s0 = s1;
	}
	// (never so thick that a day's rise and fall run together)
	float thick = clamp(min(wide_px * 0.013, day_px * 0.045) * (later ? 1.25 : 1.0), 0.5, 2.1);
	float line = 1.0 - smoothstep(thick - 0.5, thick + 0.5, near);
	// (where an hour is far less than a pixel its line is a band between the lowest and the highest of them)
	float band = smoothstep(low - 0.02, low + 0.02, (v - FOOT) / (TOP - FOOT)) * (1.0 - smoothstep(high - 0.02, high + 0.02, (v - FOOT) / (TOP - FOOT)));
	line = mix(0.55 * band, line, smoothstep(0.12, 0.35, hp));
	float there = later ? 1.0 - smoothstep(uWrit - 0.02, uWrit + 0.02, d) : 1.0;
	c = later ? mix(c, vec3(0.085, 0.290, 0.850), under * 0.62 * there) : mix(c, ink, under * 0.15);

	// the weekday under each day, where there is room to read it
	float big = 0.145 * vHalf;                         // half a letter's cell (m)
	vec2 l = clamp(vec2((fract(day) - 0.5) * uDay, (v - 0.118) * 2.0 * vHalf) / big, -1.0, 1.0) * 0.5;
	float s = textureLod(uLetters, vec2((mod(floor(day), 7.0) + 0.5 + l.x) / 7.0, (uTongue + 0.5 - l.y) * 0.5), 0.0).r - 0.5;
	// (the letters are kept as distances from their edge: how fast that changes from pixel to pixel here says how soft it is)
	float soft = max(length(vec2(dFdx(s), dFdy(s))), 1e-4);
	c = mix(c, ink, clamp(s / soft + 0.5, 0.0, 1.0) * 0.74 * smoothstep(6.0, 10.0, 2.0 * big * min(sq, sl)));
	c = mix(c, ink, line * there);

	// its back: plain, with the print just showing through
	if (!front) c = mix(c, sheet * 0.92, 0.80);

	// light: a bright clouded sky over the street, more of it from above and from the viewer's side; some comes through
	const vec3 KEY = vec3(-0.45, -0.50, 0.74);
	float lit = 0.40 + 0.34 * (0.5 + 0.5 * n.z) + 0.34 * max(dot(n, KEY), 0.0) + 0.10 * max(-dot(n, KEY), 0.0);
	lit *= mix(1.0, 0.045, smoothstep(0.0, 0.8, deep));
	lit *= mix(1.0, 0.62, vIn);
	// (at its edges the sheet turns away a little)
	lit *= 1.0 - 0.10 * smoothstep(0.75, 1.0, abs(2.0 * v - 1.0));
	c *= lit;
	// (the coated later paper takes a little of the sky where it is seen at a slant)
	if (later) c += vec3(0.075, 0.095, 0.120) * pow(1.0 - abs(dot(n, view)), 3.0) * (1.0 - deep);
	o = vec4(toSrgb(c) * a, a);
}`;

export type Drawn = {
	/** Each strip's points, one after the other, to be written before `draw`. */
	points: Float32Array;
	/** Draw the strips over what is on the canvas. `sheets`: from the back of the street to its front. */
	draw(view: { crop: readonly number[]; res: readonly [number, number]; hours: number; letters: number; ko: boolean }, sheets: readonly Sheet[]): void;
	dispose(): void;
};
/** One strip as it is now: which of the points are its, its rows and joint, how long its day is, the days there are of it, how
 *  far the later line is written, and which walls it shades (1: the old fronts, 2: the new one). */
export type Sheet = { k: number; rows: [number, number]; joint: number; day: number; span: [number, number]; writ: number; on: readonly (1 | 2)[] };

export const paperOn = (gl: WebGL2RenderingContext, strips: number): Drawn => {
	const make = (type: number, src: string) => {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'paper');
		return s;
	};
	const was = { prog: gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram, vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject };
	const prog = gl.createProgram()!;
	const [v, g] = [make(gl.VERTEX_SHADER, VERTEX), make(gl.FRAGMENT_SHADER, FRAGMENT)];
	gl.attachShader(prog, v);
	gl.attachShader(prog, g);
	const NAMES = ['aP0', 'aU0', 'aN0', 'aP1', 'aU1', 'aN1'];
	NAMES.forEach((n, i) => gl.bindAttribLocation(prog, i, n));
	gl.linkProgram(prog);
	gl.deleteShader(v);
	gl.deleteShader(g);
	if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(prog) ?? 'paper');
	const loc = new Map<string, WebGLUniformLocation | null>();
	const u = (n: string) => {
		if (!loc.has(n)) loc.set(n, gl.getUniformLocation(prog, n));
		return loc.get(n)!;
	};
	const points = new Float32Array(strips * POINTS * STRIDE);
	const buf = gl.createBuffer();
	const vao = gl.createVertexArray();
	gl.bindVertexArray(vao);
	gl.bindBuffer(gl.ARRAY_BUFFER, buf);
	gl.bufferData(gl.ARRAY_BUFFER, points.byteLength, gl.DYNAMIC_DRAW);
	for (let i = 0; i < NAMES.length; i++) {
		gl.enableVertexAttribArray(i);
		gl.vertexAttribDivisor(i, 1);
	}
	gl.bindVertexArray(was.vao);
	/** The strip `k`'s points: each piece reads its own and the next one's. */
	const from = (k: number) => {
		for (let i = 0; i < NAMES.length; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, (k * POINTS + (i > 2 ? 1 : 0)) * STRIDE * 4 + (i % 3) * 16);
	};
	return {
		points,
		draw(view, sheets) {
			const prev = { prog: gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram, vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject };
			gl.useProgram(prog);
			gl.bindVertexArray(vao);
			gl.bindBuffer(gl.ARRAY_BUFFER, buf);
			gl.bufferSubData(gl.ARRAY_BUFFER, 0, points);
			gl.uniform4f(u('uCrop'), view.crop[0], view.crop[1], view.crop[2], view.crop[3]);
			gl.uniform2f(u('uRes'), ...view.res);
			gl.uniform1i(u('uHours'), view.hours);
			gl.uniform1i(u('uLetters'), view.letters);
			gl.uniform1f(u('uTongue'), view.ko ? 1 : 0);
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
			const put = (s: Sheet, flat: number) => {
				from(s.k);
				gl.uniform1f(u('uFlat'), flat);
				gl.uniform3f(u('uRow'), s.rows[0], s.rows[1], s.joint);
				gl.uniform2f(u('uSpan'), ...s.span);
				gl.uniform1f(u('uDay'), s.day);
				gl.uniform1f(u('uWrit'), s.writ);
				gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, ACROSS * 2, POINTS - 1);
			};
			for (const s of sheets) for (const wall of s.on) put(s, wall);
			// From the back to the front, each over what is there: so its edge is soft against the paper behind it as well. (The
			// depths sort a strip and its roll; every strip has a slice of them to itself, nearer than all before it. Where no
			// paper is yet they are 1, which tells a strip's shade on the paper behind it from one on the street.)
			gl.enable(gl.DEPTH_TEST);
			gl.clearDepth(1);
			gl.clear(gl.DEPTH_BUFFER_BIT);
			for (const [i, s] of sheets.entries()) {
				if (i) {
					gl.depthMask(false);
					gl.depthFunc(gl.GREATER);
					gl.depthRange(0.995, 0.995);
					put(s, 3);
					gl.depthMask(true);
				}
				gl.depthFunc(gl.LEQUAL);
				gl.depthRange(0.99 * (1 - (i + 1) / sheets.length), 0.99 * (1 - i / sheets.length));
				put(s, 0);
			}
			gl.depthRange(0, 1);
			gl.depthFunc(gl.LESS);
			gl.disable(gl.DEPTH_TEST);
			gl.disable(gl.BLEND);
			gl.bindVertexArray(prev.vao);
			gl.useProgram(prev.prog);
		},
		dispose() {
			gl.deleteProgram(prog);
			gl.deleteBuffer(buf);
			gl.deleteVertexArray(vao);
		}
	};
};
