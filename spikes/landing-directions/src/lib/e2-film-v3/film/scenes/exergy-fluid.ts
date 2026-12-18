// Exergy analysis, the steam made by a model of it (?ex=b). The photograph is shown without its steam;
// a plume of saturated exhaust (50 °C) leaves the mouth of the stack and is computed as a fluid in the
// air round it: carried by its own motion and a wind that freshens with height, lifted by its own
// buoyancy (the virtual temperature of the mixture), its eddies kept by vorticity confinement, held
// incompressible by a pressure solve, the stack a solid. Two quantities ride on the flow: how much of
// the fluid came out of the stack (`c`) and how far it has come since (`s`, in heights of the picture);
// the share of exhaust in the mixture is c / (1 + 7 s) (physics.ts `share`). From that share alone,
// by the psychrometric mixing of physics.ts, come the droplets that make the steam visible (so it
// appears just above the mouth and evaporates as it mixes) and the exergy left in it, which is the
// colour. The light of an overcast sky comes from above: the steam shades itself downward.
import { HEAD } from '../glsl.js';
import { plume, psat } from '../physics.js';
import { type Run, type Scene } from '../types.js';
import { reading } from './exergy-film.js';

/** Where the model runs, in the wide photograph (x, y, width, height; y down). */
const DOM = [-0.15, -0.3, 0.87, 0.92] as const;
/** The stack: the centre of its mouth (the top of its rim) and its half widths outside and inside. */
const MOUTH = [1141 / 1920, 589 / 1080] as const;
const STACK = 41 / 1920;
const BORE = 31 / 1920;
/** Cells of the velocity grid; the steam is carried on a grid three times finer. */
const NX = 264;
const NY = 158;
const FINE = 3;
const DX = NX * FINE;
const DY = NY * FINE;
/** A cell of the velocity grid, in heights of the picture. */
const CELL = (DOM[2] * 1920) / NX / 1080;
const STEP = 1 / 60;

/** The mixture at each share of exhaust (0 … 1): its droplets, the exergy left per kg of exhaust dry
 *  air, and its buoyancy, each over its largest value. */
const table = (n = 256) => {
	const P = 101.325;
	const ws = (t: number) => (0.622 * psat(t)) / (P - psat(t));
	const pl = plume();
	const w1 = ws(50);
	const w0 = (0.622 * 0.6 * psat(20)) / (P - 0.6 * psat(20));
	const tv0 = (20 + 273.15) * (1 + 0.608 * w0);
	const rows = Array.from({ length: n }, (_, i) => {
		const f = Math.max(i / (n - 1), 1e-3);
		const { t, exergy } = pl.at(f);
		const w = f * w1 + (1 - f) * w0;
		const wv = Math.min(w, ws(t));
		const wl = w - wv;
		const tv = (t + 273.15) * (1 + 0.608 * wv - wl);
		return { wl, ex: exergy, b: (tv - tv0) / tv0 };
	});
	const top = (k: 'wl' | 'ex' | 'b') => Math.max(...rows.map((r) => r[k]));
	const [wl, ex, b] = [top('wl'), pl.at(1).exergy, top('b')];
	const data = new Uint8Array(n * 4);
	rows.forEach((r, i) => {
		data.set([Math.round((255 * r.wl) / wl), Math.round((255 * Math.min(r.ex / ex, 1)) / 1), Math.round((255 * Math.max(r.b, 0)) / b), 255], i * 4);
	});
	return data;
};

const VSQ = `#version 300 es
out vec2 v;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const SIM = `#version 300 es
precision highp float;
in vec2 v;
out vec4 o;
uniform sampler2D uA;
uniform sampler2D uB;
uniform sampler2D uC;
uniform sampler2D uD;
uniform sampler2D uLut;
uniform vec2 uN;
uniform float uDt;
uniform float uT;
uniform vec4 uDom;
uniform vec4 uStack;
uniform float uCell;
// the domain point (wide photograph) of a texture point
vec2 at(vec2 q) { return uDom.xy + q * uDom.zw; }
// the wind, cells per second: from the right, freshening with height above the mouth
vec2 wind(vec2 q) { float h = clamp((uStack.y - at(q).y) / 0.5, 0.0, 1.0); return vec2(-5.5 * (0.55 + 0.45 * h), 0.0); }
float inStack(vec2 q) { vec2 w = at(q); return step(abs(w.x - uStack.x), uStack.z) * step(uStack.y, w.y); }
float inJet(vec2 q, float below) { vec2 w = at(q); return step(abs(w.x - uStack.x), uStack.w) * step(uStack.y - below, w.y) * step(w.y, uStack.y + 0.004); }
vec3 lut(float f) { return texture(uLut, vec2(clamp(f, 0.0, 1.0) * (255.0 / 256.0) + 0.5 / 256.0, 0.5)).rgb; }
// the share of exhaust where the carried fields are d: the plume's own dilution along the way it has
// come (physics.ts share), falling off at its edge where little of the fluid came from the stack
float shareOf(vec4 d) { return smoothstep(0.0, 0.3, d.r) / (1.0 + 7.0 * d.g); }
// how much light the steam there takes out of a ray through the plume: its droplets, over a path
// through the (round) plume that widens as the plume does
float depthOf(vec4 d) { return lut(shareOf(d)).r * smoothstep(0.01, 0.14, d.r) * (1.0 + 5.0 * d.g); }
`;
const ADVECT_V = `${SIM}
void main() {
	vec2 u = texture(uA, v).xy;
	vec2 back = v - uDt * (u + wind(v)) / uN;
	vec2 n = texture(uA, back).xy * 0.998;
	// the walls of the domain hold still
	vec2 e = min(v, 1.0 - v) * uN;
	n *= smoothstep(0.0, 1.5, min(e.x, e.y));
	o = vec4(n, 0.0, 1.0);
}`;
const FORCE = `${SIM}
void main() {
	vec2 u = texture(uA, v).xy;
	vec4 d = texture(uB, v);
	float f = shareOf(d);
	// buoyancy of the mixture (up is toward the top of the picture)
	u.y -= uDt * 18.0 * lut(f).b * smoothstep(0.0, 0.05, d.r);
	// the exhaust leaves the mouth as a jet, unsteady as a real one is
	float puff = 1.0 + 0.06 * sin(uT * 2.1) + 0.04 * sin(uT * 5.3 + 1.0) + 0.03 * sin(uT * 11.7 + 2.0);
	float side = 1.2 * sin(uT * 3.7) + 0.9 * sin(uT * 8.9 + 2.0) + 0.7 * sin(uT * 17.3 + 0.5) + 0.5 * sin(uT * 29.1 + 1.3);
	vec2 jet = vec2(side, -13.0 * puff) - wind(v);
	float j = inJet(v, 2.5 * uCell);
	u = mix(u, jet, j);
	// the stack is solid
	u = mix(u, -wind(v), inStack(v) * (1.0 - j));
	o = vec4(u, 0.0, 1.0);
}`;
const CURL = `${SIM}
void main() {
	vec2 t = 1.0 / uN;
	float w = texture(uA, v + vec2(t.x, 0.0)).y - texture(uA, v - vec2(t.x, 0.0)).y - texture(uA, v + vec2(0.0, t.y)).x + texture(uA, v - vec2(0.0, t.y)).x;
	o = vec4(0.5 * w, 0.0, 0.0, 1.0);
}`;
const CONFINE = `${SIM}
void main() {
	vec2 t = 1.0 / uN;
	float l = abs(texture(uB, v - vec2(t.x, 0.0)).r), r = abs(texture(uB, v + vec2(t.x, 0.0)).r);
	float b = abs(texture(uB, v - vec2(0.0, t.y)).r), u = abs(texture(uB, v + vec2(0.0, t.y)).r);
	float w = texture(uB, v).r;
	vec2 g = 0.5 * vec2(r - l, u - b);
	g /= length(g) + 1e-5;
	vec2 f = 0.45 * vec2(g.y, -g.x) * w;
	o = vec4(texture(uA, v).xy + uDt * f, 0.0, 1.0);
}`;
const DIV = `${SIM}
void main() {
	vec2 t = 1.0 / uN;
	float d = texture(uA, v + vec2(t.x, 0.0)).x - texture(uA, v - vec2(t.x, 0.0)).x + texture(uA, v + vec2(0.0, t.y)).y - texture(uA, v - vec2(0.0, t.y)).y;
	o = vec4(0.5 * d, 0.0, 0.0, 1.0);
}`;
const JACOBI = `${SIM}
void main() {
	vec2 t = 1.0 / uN;
	float p = texture(uA, v + vec2(t.x, 0.0)).r + texture(uA, v - vec2(t.x, 0.0)).r + texture(uA, v + vec2(0.0, t.y)).r + texture(uA, v - vec2(0.0, t.y)).r;
	o = vec4(0.25 * (p - texture(uB, v).r), 0.0, 0.0, 1.0);
}`;
const PROJECT = `${SIM}
void main() {
	vec2 t = 1.0 / uN;
	vec2 g = 0.5 * vec2(texture(uB, v + vec2(t.x, 0.0)).r - texture(uB, v - vec2(t.x, 0.0)).r, texture(uB, v + vec2(0.0, t.y)).r - texture(uB, v - vec2(0.0, t.y)).r);
	o = vec4(texture(uA, v).xy - g, 0.0, 1.0);
}`;
// The steam on the fine grid: carried back along the flow (uDt > 0) or forward (uDt < 0, the second
// half of a MacCormack step); r how much came from the stack, g the way it has come (picture heights).
const ADVECT_D = `${SIM}
void main() {
	vec2 u = texture(uB, v).xy + wind(v);
	vec2 back = v - uDt * u / uN;
	vec4 d = texture(uA, back);
	if (uDt > 0.0) d.g += uDt * length(u) * uCell;
	o = d;
}`;
// MacCormack: the carried field corrected by half the error of going there and back, held inside the
// values round where it came from (so nothing new is made).
const CORRECT = `${SIM}
uniform vec2 uFine;
void main() {
	vec2 u = texture(uC, v).xy + wind(v);
	vec2 back = v - uDt * u / uN;
	vec4 fwd = texture(uA, v);
	vec4 bwd = texture(uB, v);
	vec2 t = 1.0 / uFine;
	vec2 base = (floor(back * uFine - 0.5) + 0.5) * t;
	vec4 s0 = texture(uD, base), s1 = texture(uD, base + vec2(t.x, 0.0)), s2 = texture(uD, base + vec2(0.0, t.y)), s3 = texture(uD, base + t);
	vec4 lo = min(min(s0, s1), min(s2, s3)), hi = max(max(s0, s1), max(s2, s3));
	vec4 d = clamp(fwd + 0.5 * (texture(uD, v) - bwd), lo, hi);
	d.g = fwd.g;
	// eddies smaller than the grid mix the plume's edge into the air round it, more as it widens
	float rr = 1.0 + 4.0 * d.g;
	vec4 nb = 0.25 * (texture(uA, v + vec2(rr * t.x, 0.0)) + texture(uA, v - vec2(rr * t.x, 0.0)) + texture(uA, v + vec2(0.0, rr * t.y)) + texture(uA, v - vec2(0.0, rr * t.y)));
	d.r = mix(d.r, nb.r, 0.08);
	// the stack gives fresh exhaust at its mouth; its walls hold none
	float j = inJet(v, 0.006);
	d = mix(d, vec4(1.0, 0.0, 0.0, 1.0), j);
	d.r *= 1.0 - inStack(v) * (1.0 - j);
	vec2 e = min(v, 1.0 - v) * uFine;
	d.r *= smoothstep(0.0, 3.0, min(e.x, e.y));
	o = d;
}`;
// What the eye sees: how opaque the steam is (its droplets), how light (the overcast sky above it,
// through the steam over it), and the exergy left in it.
const SHADE = `${SIM}
uniform vec2 uFine;
void main() {
	vec4 d = texture(uA, v);
	// the plume is round: a ray through it crosses a width of the plane the model computes, which
	// grows as the plume does — the depth seen is the plane's depth over a disc of that width
	float r = (0.6 + 2.0 * d.g) / uFine.x;
	float tau = depthOf(d);
	for (int i = 0; i < 10; i++) {
		float an = float(i) * 0.6283185 + 0.3;
		tau += depthOf(texture(uA, v + r * vec2(cos(an), sin(an) * uFine.x / uFine.y)));
		tau += depthOf(texture(uA, v + 0.5 * r * vec2(cos(an + 0.31), sin(an + 0.31) * uFine.x / uFine.y)));
	}
	tau = 2.6 * tau / 21.0;
	// the light of the overcast sky, from above and a little in front: through the steam over this
	// point (its own shadow), and on the turned surface of a billow (the slope of its depth)
	float over = 0.0;
	for (int i = 1; i <= 28; i++) over += 0.5 * depthOf(texture(uA, v + vec2(0.12, -1.0) * (float(i) + 0.5 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))) * 1.6 / uN));
	vec2 t = max(vec2(2.0) / uFine, 0.8 * r * vec2(1.0, uFine.x / uFine.y));
	vec2 g = 0.5 * vec2(depthOf(texture(uA, v + vec2(t.x, 0.0))) - depthOf(texture(uA, v - vec2(t.x, 0.0))),
		depthOf(texture(uA, v + vec2(0.0, t.y))) - depthOf(texture(uA, v - vec2(0.0, t.y))));
	vec3 n = normalize(vec3(-g * 2.4, 1.0));
	float face = clamp(dot(n, normalize(vec3(-0.2, -0.75, 0.62))), 0.0, 1.0);
	float light = exp(-0.22 * over) * (0.55 + 0.45 * face);
	float a = 1.0 - exp(-tau);
	o = vec4(mix(0.46, 0.9, light), a, lut(shareOf(d)).g, 1.0);
}`;

const frag = `${HEAD}
uniform sampler2D uSim;
uniform vec4 uDom;
uniform float uSimOn;
float haloGate(vec2 q) { return 1.0; }
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = texture(uBase, p).rgb;
	vec2 s = (wide(p) - uDom.xy) / uDom.zw;
	vec4 st = vec4(0.0);
	if (uSimOn > 0.5 && all(greaterThan(s, vec2(0.0))) && all(lessThan(s, vec2(1.0)))) st = texture(uSim, s);
	// the steam's own grey, a little cool as the overcast steam of the photograph is
	c = mix(c, st.r * vec3(0.985, 0.995, 1.015), st.g);
	c = grade(c);
	float amt = st.g * come(d.g);
	if (amt > 0.002) {
		float deep = pow(st.b, 1.3);
		if (uTone > 0.5) c = tint(c, amt, 0.25 * deep, 28.0, deep);
		else {
			vec3 lab = toLab(c);
			vec3 t = lch(lab.x * mix(1.0, 0.7, deep * smoothstep(0.3, 0.7, lab.x)), 0.25 * deep * smoothstep(0.0, 0.3, lab.x), 28.0);
			c = mix(c, t, amt);
		}
		c += brink(d.g) * st.g * vec3(0.16, 0.05, 0.03);
	}
	o = vec4(finish(grain(under(c, p), amt), p), 1.0);
}`;

/** The texture units the model uses, past every unit the frame itself binds. */
const UNIT = 8;
const SHOW = 12;
const LUT = 13;

const run = (gl: WebGL2RenderingContext, prog: WebGLProgram) => {
	// A context that cannot render to half floats (or no context: the panel's own run) has no model.
	if (!gl.getExtension('EXT_color_buffer_float')) return null;
	const made: { t: WebGLTexture[]; f: WebGLFramebuffer[]; p: WebGLProgram[] } = { t: [], f: [], p: [] };
	const vao = gl.createVertexArray();
	const compile = (src: string) => {
		const p = gl.createProgram()!;
		for (const [type, s] of [
			[gl.VERTEX_SHADER, VSQ],
			[gl.FRAGMENT_SHADER, src]
		] as const) {
			const sh = gl.createShader(type)!;
			gl.shaderSource(sh, s);
			gl.compileShader(sh);
			if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
			gl.attachShader(p, sh);
			gl.deleteShader(sh);
		}
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
		made.p.push(p);
		const loc = new Map<string, WebGLUniformLocation | null>();
		const u = (n: string) => {
			if (!loc.has(n)) loc.set(n, gl.getUniformLocation(p, n));
			return loc.get(n)!;
		};
		gl.useProgram(p);
		gl.uniform1i(u('uA'), UNIT);
		gl.uniform1i(u('uB'), UNIT + 1);
		gl.uniform1i(u('uC'), UNIT + 2);
		gl.uniform1i(u('uD'), UNIT + 3);
		gl.uniform1i(u('uLut'), LUT);
		gl.uniform4f(u('uDom'), DOM[0], DOM[1], DOM[2], DOM[3]);
		gl.uniform4f(u('uStack'), MOUTH[0], MOUTH[1], STACK, BORE);
		gl.uniform1f(u('uCell'), CELL);
		gl.uniform2f(u('uFine'), DX, DY);
		return { p, u };
	};
	const target = (w: number, h: number, fmt: 'f' | 'u' = 'f') => {
		const t = gl.createTexture()!;
		gl.activeTexture(gl.TEXTURE0 + UNIT);
		gl.bindTexture(gl.TEXTURE_2D, t);
		if (fmt === 'f') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
		else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		const f = gl.createFramebuffer()!;
		gl.bindFramebuffer(gl.FRAMEBUFFER, f);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		made.t.push(t);
		made.f.push(f);
		return { t, f, w, h };
	};
	type T = ReturnType<typeof target>;
	const savedVao = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
	gl.bindVertexArray(vao);
	const P = {
		advV: compile(ADVECT_V),
		force: compile(FORCE),
		curl: compile(CURL),
		confine: compile(CONFINE),
		div: compile(DIV),
		jacobi: compile(JACOBI),
		project: compile(PROJECT),
		advD: compile(ADVECT_D),
		correct: compile(CORRECT),
		shade: compile(SHADE)
	};
	let vel = [target(NX, NY), target(NX, NY)];
	const curl = target(NX, NY);
	const div = target(NX, NY);
	let pre = [target(NX, NY), target(NX, NY)];
	let dye = [target(DX, DY), target(DX, DY)];
	const fwd = target(DX, DY);
	const bwd = target(DX, DY);
	const show = target(DX, DY, 'u');
	const lut = gl.createTexture()!;
	made.t.push(lut);
	gl.activeTexture(gl.TEXTURE0 + LUT);
	gl.bindTexture(gl.TEXTURE_2D, lut);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, table());
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

	const pass = (pr: { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }, out: T, ins: (T | null)[], set?: (u: (n: string) => WebGLUniformLocation | null) => void) => {
		gl.useProgram(pr.p);
		ins.forEach((x, i) => {
			gl.activeTexture(gl.TEXTURE0 + UNIT + i);
			gl.bindTexture(gl.TEXTURE_2D, x ? x.t : null);
		});
		gl.uniform2f(pr.u('uN'), out.w, out.h);
		set?.(pr.u);
		gl.bindFramebuffer(gl.FRAMEBUFFER, out.f);
		gl.viewport(0, 0, out.w, out.h);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};
	let clock = 0;
	const step = (dt: number, iters: number) => {
		const t = (u: (n: string) => WebGLUniformLocation | null) => {
			gl.uniform1f(u('uDt'), dt);
			gl.uniform1f(u('uT'), clock);
		};
		pass(P.advV, vel[1], [vel[0]], t);
		vel = [vel[1], vel[0]];
		pass(P.force, vel[1], [vel[0], dye[0]], t);
		vel = [vel[1], vel[0]];
		pass(P.curl, curl, [vel[0]]);
		pass(P.confine, vel[1], [vel[0], curl], t);
		vel = [vel[1], vel[0]];
		pass(P.div, div, [vel[0]]);
		for (let i = 0; i < iters; i++) {
			pass(P.jacobi, pre[1], [pre[0], div]);
			pre = [pre[1], pre[0]];
		}
		pass(P.project, vel[1], [vel[0], pre[0]]);
		vel = [vel[1], vel[0]];
		// the steam: forward, back, corrected (the velocity read on the fine grid's own scale)
		const fine = (u: (n: string) => WebGLUniformLocation | null) => {
			gl.uniform2f(u('uN'), NX, NY);
			t(u);
		};
		pass(P.advD, fwd, [dye[0], vel[0]], fine);
		pass(P.advD, bwd, [fwd, vel[0]], (u) => {
			gl.uniform2f(u('uN'), NX, NY);
			gl.uniform1f(u('uDt'), -dt);
		});
		pass(P.correct, dye[1], [fwd, bwd, vel[0], dye[0]], fine);
		dye = [dye[1], dye[0]];
		clock += dt;
	};
	const shade = () => {
		pass(P.shade, show, [dye[0]], (u) => gl.uniform2f(u('uN'), NX, NY));
		gl.activeTexture(gl.TEXTURE0 + SHOW);
		gl.bindTexture(gl.TEXTURE_2D, show.t);
	};
	// The plume is grown before it is first seen (eight seconds of it).
	for (let i = 0; i < 160; i++) step(1 / 20, 14);
	shade();
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	gl.bindVertexArray(savedVao);
	gl.useProgram(prog);
	gl.uniform1i(gl.getUniformLocation(prog, 'uSim'), SHOW);
	let owed = 0;
	return {
		advance(dt: number) {
			if (dt <= 0) return;
			owed = Math.min(owed + dt, STEP * 3);
			if (owed < STEP) return;
			const vp = gl.getParameter(gl.VIEWPORT) as Int32Array;
			const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
			gl.bindVertexArray(vao);
			while (owed >= STEP) {
				step(STEP, 22);
				owed -= STEP;
			}
			shade();
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.bindVertexArray(was);
			gl.viewport(vp[0], vp[1], vp[2], vp[3]);
			gl.useProgram(prog);
		},
		dispose() {
			made.t.forEach((t) => gl.deleteTexture(t));
			made.f.forEach((f) => gl.deleteFramebuffer(f));
			made.p.forEach((p) => gl.deleteProgram(p));
			gl.deleteVertexArray(vao);
		}
	};
};

export const exergyB: Scene = {
	stem: 'own/exergy-b',
	more: {},
	frag,
	focus: [0.56, 0.3],
	upright: [0.31, 0, 0.5, 1],
	ink: { l: 0.6, c: 0.2, h: 28 },
	create(gl, prog): Run {
		let sim: ReturnType<typeof run> = null;
		try {
			sim = run(gl, prog);
		} catch {
			sim = null;
		}
		gl.useProgram(prog);
		gl.uniform4f(gl.getUniformLocation(prog, 'uDom'), DOM[0], DOM[1], DOM[2], DOM[3]);
		gl.uniform1f(gl.getUniformLocation(prog, 'uSimOn'), sim ? 1 : 0);
		const read = reading();
		return {
			frame(_t, dt) {
				sim?.advance(dt);
			},
			reading: (lang) => read(lang),
			dispose() {
				sim?.dispose();
			}
		};
	}
};
