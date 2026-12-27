// The paper of ?ai=d, drawn over the photograph of its street: thin printed strips, each a surface of points (ai-tape-way.ts)
// that the graphics card spans. What is printed on them is worked out where it is seen, from the record itself (a texture of
// one byte an hour): the line of the load and the tone under it, the weeks and the months, the holes along the edges. So it is
// as sharp up close as it is far away, and it is never a picture of a chart.
import { CAM, EDGE, ENDS, MOUTH, NEW, OLD, POINTS, SHAPE, STRIDE, type Gap } from './ai-tape-way.js';

/** Points across a strip: it is a little hollow, as paper off a roll is. */
const ACROSS = 7;
/** Hours to a row of the record's texture: a record goes on in the row under it. */
const ROW = 2016;
const f = (x: number) => x.toFixed(4);

const VERTEX = `#version 300 es
precision highp float;
in vec4 aP0, aU0, aN0, aP1, aU1, aN1;
uniform vec4 uCrop;
uniform vec2 uRes;
uniform float uFlat; // 0: the paper itself; 1, 2: its shade on the old fronts, on the new one; 3: on the paper behind it
uniform float uDay;   // how long a day is (m)
uniform float uEnd;   // the day its roll lies on
out vec3 vAt;
out vec3 vFace;
out float vOff; // how far off the wall it shades it is
out vec2 vOn;   // the day, and how far across (0 at the foot … 1)
out float vIn;  // how far it is wound about its roll (turns), or that it is of the roll's end
flat out float vHalf;
const vec3 EYE = vec3(${f(CAM.x)}, 0.0, ${f(CAM.z)});
const float F = ${f(CAM.f)};
void main() {
	bool next = (gl_VertexID & 1) == 1;
	vec4 P = next ? aP1 : aP0, U = next ? aU1 : aU0, N = next ? aN1 : aN0;
	// (nothing between the paper and its roll's end)
	bool ends = N.w > ${f(ENDS - 1)};
	if ((aN0.w > ${f(ENDS - 1)}) != (aN1.w > ${f(ENDS - 1)})) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
	float v = float(gl_VertexID >> 1) / ${f(ACROSS - 1)};
	// (its two edges stand out by a pixel or so, for the smoothing of them; but not the roll's end toward the viewer, where the paper
	// about it lies over it)
	float px = max(P.y, 1.0) * uCrop.z / (F * uRes.x);
	float out_ = uFlat > 2.5 ? 0.4 / (2.0 * U.w) : uFlat > 0.5 ? 0.75 : ends && dot(U.xyz, EYE - P.xyz) > 0.0 ? 0.0 : 1.8 * px / (2.0 * U.w);
	v += v < 0.01 ? -out_ : v > 0.99 ? out_ : 0.0;
	float w = 2.0 * v - 1.0;
	// (its shade goes on a little before its beginning)
	if (uFlat > 2.5 && gl_InstanceID == 0 && !next) P += vec4(normalize(P.xyz - aP1.xyz), -1.0 / uDay) * 0.4;
	// (hollow across, but for where it lies on its roll)
	vec3 q = P.xyz + U.xyz * (w * U.w) - N.xyz * (0.09 * U.w * (min(w * w, 1.0) - 0.33) * smoothstep(0.0, 0.7, (uEnd - P.w) * uDay));
	vOff = 0.0;
	if (uFlat > 2.5) q.z -= 0.05;
	else if (uFlat > 1.5) { vOff = ${f(NEW)} - q.y; q.y = ${f(NEW)} - 0.02; q.z -= 0.35 * vOff; }
	else if (uFlat > 0.5) { vOff = q.x - (${f(OLD)}); q.x = ${f(OLD)} + 0.02; q.z -= 0.35 * vOff; }
	vAt = q;
	vFace = N.xyz + (ends ? vec3(0.0) : U.xyz * (0.42 * clamp(w, -1.0, 1.0)));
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
uniform sampler2D uMonths;
uniform float uFlat;
uniform vec3 uRow;    // the row its record starts in, the row of what goes on from its joint, the joint's day
uniform vec2 uSpan;   // the days there are of it: from, to
uniform float uDay;
uniform float uYear;  // which day of the year its first one is
uniform float uWrit;  // how far the line on the later paper is written (days)
uniform float uTongue; // which row of the months' names
uniform float uRoll;   // its roll's radius (m)
uniform float uEnd;
uniform vec4 uGap;     // the window it comes out of: along the street (from, to) and up it
uniform vec4 uCrop;
uniform vec2 uRes;
out vec4 o;
const vec3 EYE = vec3(${f(CAM.x)}, 0.0, ${f(CAM.z)});
const int MONTH[13] = int[13](0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365);
vec3 toLin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSrgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float hourOf(int row, int h) { h = max(h, 0); return texelFetch(uHours, ivec2(h % ${ROW}, row + h / ${ROW}), 0).r * 1.3 - 0.1; }
void main() {
	float day = vOn.x, v = vOn.y;
	vec2 m = vec2(day * uDay, (v - 0.5) * 2.0 * vHalf);
	// how many pixels one metre of the print is, each way (the inverse of what a pixel is in metres). Before anything is left out:
	// what is beside a point that is not drawn still has to be known
	vec2 dx = dFdx(m), dy = dFdy(m);
	// into a window or the terrace: only what its opening shows; behind the new building's front, only what is beside it
	if (vAt.x < ${f(OLD)}) {
		vec2 g = vec2(0.0, EYE.z) + (vAt.yz - vec2(0.0, EYE.z)) * (${f(OLD)} - EYE.x) / (vAt.x - EYE.x);
		if (g.x < uGap.x || g.x > uGap.y || g.y < uGap.z || g.y > uGap.w) discard;
	}
	float deep = 0.0;     // (how far into the terrace, m)
	vec2 at = EYE.xz + (vAt.xz - EYE.xz) * ${f(NEW)} / max(vAt.y, 0.05);
	bool open = at.x > ${f(MOUTH[0])} && at.x < ${f(MOUTH[1])} && at.y > ${f(MOUTH[2])} && at.y < ${f(MOUTH[3])};
	if (vAt.y > ${f(NEW)} && at.x > ${f(EDGE)}) {
		if (!open) discard;
		deep = vAt.y - ${f(NEW)};
	}
	if (uFlat > 2.5) {
		// what a strip keeps of the light from the paper close behind it
		if (vIn > 0.25) discard;
		vec2 off = vec2(max(uSpan.x - day, 0.0) * uDay, max(abs(2.0 * v - 1.0) - 1.0, 0.0) * vHalf);
		o = vec4(0.0, 0.0, 0.0, 0.5 * exp(-length(off) / 0.11) * exp(-0.3 * deep));
		if (o.a < 0.004) discard;
		return;
	}
	if (uFlat > 0.5) {
		// what the paper keeps of the sky's light from the wall behind it: soft, dark where it is close, and gone some metres off
		if (vOff < 0.0 || vIn > 0.25 || (uFlat > 1.5 && open)) discard;
		float e = (1.0 - smoothstep(0.35, 1.0 + 0.5 * min(vOff, 1.0), abs(2.0 * v - 1.0))) * (1.0 - smoothstep(0.0, 0.25, vIn));
		o = vec4(0.0, 0.0, 0.0, e * (0.62 * exp(-vOff / 0.7) + 0.14 * exp(-vOff / 2.4)));
		if (o.a < 0.004) discard;
		return;
	}
	float det = dx.x * dy.y - dx.y * dy.x;
	mat2 px = abs(det) > 1e-12 ? mat2(dy.y, -dx.y, -dy.x, dx.x) / det : mat2(0.0);
	// (the nearest way out of the strip is square to its edge as it is seen: pixels to a metre, square to its length and to its
	// width)
	vec2 along = px[0], across = px[1];
	float area = abs(along.x * across.y - along.y * across.x);
	float sq = area / max(length(along), 1e-6), sl = area / max(length(across), 1e-6);
	// (as soft at its edge as the photograph is)
	float a = smoothstep(0.0, 1.0, clamp((vHalf - abs(m.y)) * sq / 1.7 + 0.5, 0.0, 1.0));
	vec3 view = normalize(EYE - vAt);
	bool ends = vIn > ${f(ENDS - 1)};
	bool front = dot(vFace, view) > 0.0;
	vec3 n = normalize(front ? vFace : -vFace);
	// (the roll's end is whole as far as the edge of the print over it, and soft beyond)
	float scale = ${f(CAM.f)} * uRes.x / (uCrop.z * max(vAt.y, 1.0)); // pixels to a metre square to the view
	if (ends) a = smoothstep(0.0, 1.0, clamp((1.0 - v) * 2.0 * vHalf * sq / 1.7 + 1.1, 0.0, 1.0)) * smoothstep(0.7, 2.2, 4.0 * vHalf * dot(n, view) * scale);
	else a *= clamp(min(day - uSpan.x, uSpan.y - day) * uDay * sl / 1.4 + 0.5, 0.0, 1.0);
	// (nor does it look out from behind its roll)
	if (front && vIn == 0.0) a *= clamp((uEnd - day) * uDay * sl / 1.4, 0.0, 1.0);
	// (and at the outline of its roll; the print is wound inside, and never seen)
	if (vIn > 0.0 && !ends) {
		if (front) discard;
		float c = dot(n, view);
		a *= smoothstep(0.0, 1.0, 0.5 * uRoll * c * c * scale / 1.4);
	}
	// the holes along both edges a recorder feeds its paper by, where they are large enough to be seen as such
	const float HOLE = 0.017, APART = 0.1;
	vec2 hole = vec2(mod(m.x, APART) - 0.5 * APART, vHalf - 0.045 - abs(m.y));
	float fine = min(sq, sl);
	a *= 1.0 - (1.0 - smoothstep(-0.7, 0.7, (length(hole) - HOLE) * fine)) * smoothstep(1.1, 2.4, HOLE * fine) * step(vIn, 0.0);
	if (a < 0.004 && vIn == 0.0) discard;

	bool later = day >= uRow.z;
	int row = int(later ? uRow.y : uRow.x);
	float d = later ? day - uRow.z : day;

	// the paper, and what is on it: what was measured in black ink, what the model writes in blue (all in light, not in the
	// screen's numbers)
	const vec3 SHEET = vec3(0.800, 0.792, 0.755), RULE = vec3(0.27, 0.42, 0.44), BLACK = vec3(0.018, 0.024, 0.038), BLUE = vec3(0.012, 0.070, 0.340), TONE = vec3(0.095, 0.260, 0.720);
	vec3 ink = later ? BLUE : BLACK;
	vec3 c = SHEET;
	float day_px = length(along) * uDay;
	float wide_px = 2.0 * vHalf * sq;
	const float FOOT = 0.32, TOP = 0.90;
	float print = step(0.0, day);
	// (the later paper is ruled, and what is written on it comes with the writing: the months too)
	float there = (later ? 1.0 - smoothstep(uWrit - 0.6, uWrit + 0.6, d) : 1.0) * print;
	// the ruling: along it four lines, across it one to a week (every record begins with a Monday)
	float level = (v - FOOT) / (TOP - FOOT) * 3.0;
	float lay = abs(level - floor(level + 0.5)) * (TOP - FOOT) / 3.0 * 2.0 * vHalf * sq;
	float zone = step(FOOT - 0.01, v) * step(v, TOP + 0.01);
	c = mix(c, RULE, 0.42 * (1.0 - smoothstep(0.3, 1.1, lay)) * zone * smoothstep(16.0, 44.0, wide_px));
	float week = abs(day / 7.0 - floor(day / 7.0 + 0.5)) * 7.0 * uDay * sl;
	c = mix(c, RULE, 0.42 * (1.0 - smoothstep(0.3, 1.1, week)) * zone * smoothstep(14.0, 40.0, 7.0 * uDay * sl) * print);
	// the month: a mark in the margin where it begins, and its name after it
	float year = mod(day + uYear, 365.0);
	int month = 0;
	for (int i = 1; i < 12; i++) if (year >= float(MONTH[i])) month = i;
	float since = year - float(MONTH[month]), till = float(MONTH[month + 1]) - year;
	float turn = min(since, till) * uDay * sl;
	c = mix(c, ink, 0.75 * (1.0 - smoothstep(0.35, 1.2, turn)) * there * step(0.07, v) * step(v, FOOT - 0.01) * smoothstep(8.0, 22.0, wide_px));

	// the load: its line, hour by hour, and a tone under it
	float hp = max(day_px / 24.0, 1e-4);              // pixels to an hour
	float h = d * 24.0 - 0.5;
	int i0 = int(floor(h));
	float over = clamp(0.5 / hp, 0.5, 9.0);            // hours a pixel takes in, to either side
	float under = 0.0, low = 9.0, high = -9.0;
	for (int k = 0; k < 10; k++) {
		float x = h + (float(k) - 4.5) / 5.0 * over;
		int i = int(floor(x));
		float y = mix(hourOf(row, i), hourOf(row, i + 1), x - floor(x));
		low = min(low, y); high = max(high, y);
		under += smoothstep(-0.5, 0.5, (FOOT + y * (TOP - FOOT) - v) * 2.0 * vHalf * sq) / 10.0;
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
	float thick = clamp(min(wide_px * 0.0105, day_px * 0.06) * (later ? 1.25 : 1.0), 0.42, 1.5);
	float line = 1.0 - smoothstep(thick - 0.5, thick + 0.5, near);
	// (where an hour is far less than a pixel its line is a band between the lowest and the highest of them)
	float band = smoothstep(low - 0.02, low + 0.02, (v - FOOT) / (TOP - FOOT)) * (1.0 - smoothstep(high - 0.02, high + 0.02, (v - FOOT) / (TOP - FOOT)));
	line = mix(0.5 * band, line, smoothstep(0.12, 0.35, hp));
	c = mix(c, later ? TONE : ink, under * (later ? 0.85 : 0.20) * there);

	// the month's name, where there is room to read it. (Its letters are kept as distances from their edge.)
	float tall_ = 0.44 * vHalf;                        // the cell's height (m), twice as wide
	float from_ = min(since, day) * uDay - 0.02;
	vec2 l = vec2(from_ / (2.0 * tall_), 0.5 - (v - 0.185) * 2.0 * vHalf / tall_);
	if (l.x > 0.0 && l.x < 1.0 && l.y > 0.0 && l.y < 1.0 && (since + till) * uDay > 2.6 * tall_) {
		float s = textureLod(uMonths, vec2((float(month) + clamp(l.x, 0.01, 0.99)) / 12.0, (uTongue + clamp(l.y, 0.02, 0.98)) * 0.5), 0.0).r - 0.5;
		// (twelve pixels of the 48 a cell is high are from none to all of it)
		float soft = 48.0 / 12.0 / max(tall_ * fine, 1.0);
		c = mix(c, ink, clamp(s / soft + 0.5, 0.0, 1.0) * 0.86 * there * smoothstep(6.0, 10.0, tall_ * fine));
	}
	c = mix(c, ink, line * there);

	// its back: plain, with the print just showing through
	if (!front) c = mix(c, SHEET * 0.94, vIn > 0.0 ? 1.0 : 0.82);
	// (what its roll keeps from it of the light)
	if (front && vIn == 0.0) c *= 1.0 - 0.5 * exp(-max((uEnd - day) * uDay - uRoll, 0.0) / (0.9 * uRoll));
	// the end of its roll: the paper's edges, wound close about a hollow core
	if (ends) {
		float r = v * 2.0 * vHalf;
		c = SHEET * (0.62 + 0.10 * sin(r * 420.0) * smoothstep(2.0, 6.0, 0.015 * sq));
		c *= mix(1.0, 0.08, 1.0 - smoothstep(-0.5, 0.5, (r - 0.06) * sq));
	}

	// light: a clouded sky over the street, more of it from above and from the viewer's side; some comes through
	const vec3 KEY = vec3(-0.45, -0.50, 0.74);
	float high_ = 0.5 + 0.5 * n.z;
	float lit = 0.16 + 0.34 * pow(high_, 1.5) + 0.22 * max(dot(n, KEY), 0.0);
	lit *= exp(-0.55 * deep);
	// (at a window it comes out of a dark room)
	lit *= mix(0.05, 1.0, smoothstep(${f(OLD - 0.75)}, ${f(OLD + 0.5)}, vAt.x));
	c *= lit;
	// (it is smooth, and takes a little of the sky where it is seen at a slant)
	if (vIn == 0.0) c += vec3(0.060, 0.074, 0.090) * pow(1.0 - abs(dot(n, view)), 3.0) * exp(-0.55 * deep);
	o = vec4(toSrgb(c) * a, a);
}`;

export type Drawn = {
	/** Each strip's points, one after the other, to be written before `draw`. */
	points: Float32Array;
	/** Draw the strips over what is on the canvas. `sheets`: from the back of the street to its front. */
	draw(view: { crop: readonly number[]; res: readonly [number, number]; hours: number; letters: number; ko: boolean }, sheets: readonly Sheet[]): void;
	dispose(): void;
};
/** One strip as it is now: which of the points are its, its rows and joint, how long its day is and which day of the year its
 *  first is, its roll's radius (m) and the day that lies on, the window it comes out of, the days there are of it, how far the later line is written, and which walls it shades
 *  (1: the old fronts, 2: the new one). */
export type Sheet = { k: number; rows: [number, number]; joint: number; day: number; year: number; roll: number; end: number; gap: Gap; span: [number, number]; writ: number; on: readonly (1 | 2)[] };

export const paperOn = (gl: WebGL2RenderingContext, strips: number): Drawn => {
	const make = (type: number, src: string) => {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'paper');
		return s;
	};
	/** Do something, and leave of what the frame's own drawing goes by what there was. */
	const aside = (what: () => void) => {
		const prog = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
		const vao = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject;
		const buf = gl.getParameter(gl.ARRAY_BUFFER_BINDING) as WebGLBuffer;
		what();
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
		gl.useProgram(prog);
	};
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
	aside(() => {
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
		gl.bufferData(gl.ARRAY_BUFFER, points.byteLength, gl.DYNAMIC_DRAW);
		for (let i = 0; i < NAMES.length; i++) {
			gl.enableVertexAttribArray(i);
			gl.vertexAttribDivisor(i, 1);
		}
	});
	/** The strip `k`'s points: each piece reads its own and the next one's. */
	const from = (k: number) => {
		for (let i = 0; i < NAMES.length; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, (k * POINTS + (i > 2 ? 1 : 0)) * STRIDE * 4 + (i % 3) * 16);
	};
	return {
		points,
		draw: (view, sheets) =>
			aside(() => {
				gl.useProgram(prog);
				gl.bindVertexArray(vao);
				gl.bindBuffer(gl.ARRAY_BUFFER, buf);
				gl.bufferSubData(gl.ARRAY_BUFFER, 0, points);
				gl.uniform4f(u('uCrop'), view.crop[0], view.crop[1], view.crop[2], view.crop[3]);
				gl.uniform2f(u('uRes'), ...view.res);
				gl.uniform1i(u('uHours'), view.hours);
				gl.uniform1i(u('uMonths'), view.letters);
				gl.uniform1f(u('uTongue'), view.ko ? 1 : 0);
				gl.enable(gl.BLEND);
				gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
				const put = (s: Sheet, flat: number) => {
					from(s.k);
					gl.uniform1f(u('uFlat'), flat);
					gl.uniform3f(u('uRow'), s.rows[0], s.rows[1], s.joint);
					gl.uniform2f(u('uSpan'), ...s.span);
					gl.uniform4f(u('uGap'), ...s.gap);
					gl.uniform1f(u('uRoll'), s.roll);
					gl.uniform1f(u('uEnd'), s.end);
					gl.uniform1f(u('uDay'), s.day);
					gl.uniform1f(u('uYear'), s.year);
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
				gl.blendFunc(gl.ONE, gl.ZERO);
				gl.disable(gl.BLEND);
			}),
		dispose() {
			gl.deleteProgram(prog);
			gl.deleteBuffer(buf);
			gl.deleteVertexArray(vao);
		}
	};
};
