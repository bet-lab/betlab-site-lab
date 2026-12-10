// The stage: one WebGL2 pass over the photograph plate. Every symptom is drawn from the photographs
// themselves — nothing is coloured in:
//
//   melt   the frosted wall gives way to the same wall without frost where the melt map says the heat
//          leaks first (distance from the slab edges and the window openings, measured on the photo);
//          the melting front holds a film of water and thin runs of water go down the frost
//   dew    the dry window gives way to the fogged one from the glass's lower edge and frame inward, the
//          mould spreads from the cold corners; beads and running drops refract the street behind
//   steam  white vapour leaves each boiler flue along the pipe, slows, rises and tears into wisps; the
//          air in front of the outdoor units shimmers (a small refraction)
//   sun    three photographs of the same roofs (morning, noon, late afternoon) follow one another as the
//          sun crosses; the roofs brighten at noon and the air over them shimmers a little
//   haze   the air over the far paving trembles (refraction strongest where the eye grazes the paving)
//          and keeps trembling as the evening falls
//   clear  the neighbourhood on a clear morning
//
// Between two scenes the medium of the first carries over: melt water runs over the glass in front of
// the eye and the room appears behind it; the dew grows into a fog that lifts off the steaming wall;
// the steam brightens into the light over the roofs; that light shimmers into the haze of the alley;
// the haze settles and the clear morning comes up sharp.
import { media } from './media.js';
import { ALLEY, FLUES, PICS, UNITS_ALLEY, UNITS_PLANT, file, type Cut, type Pic } from './scenes.js';
import type { Frame } from './timeline.js';

const f3 = (n: number) => n.toFixed(4);
const vecs3 = (a: [number, number, number][]) => a.map((u) => `vec3(${f3(u[0])}, ${f3(u[1])}, ${f3(u[2])})`).join(', ');
const vecs4 = (a: [number, number, number, number, number][]) =>
	a.map((u) => `vec4(${f3(u[0])}, ${f3(u[1])}, ${f3(u[2])}, ${f3(u[3])})`).join(', ');

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec4 uPlate; // the plate in device pixels: left, top, right, bottom (from the top left)
uniform vec3 uPaper;
uniform float uTime, uPA, uPB, uK;
uniform int uA, uB, uHasB;
uniform vec4 uFitA, uFitB; // picture aspect, focus x, focus y, zoom
uniform sampler2D uA0, uA1, uA2, uB0, uB1, uB2;
out vec4 o;

const float PI = 3.14159265;
const vec3 FL_S[${FLUES.length}] = vec3[](${FLUES.map((u) => `vec3(${f3(u[0])}, ${f3(u[1])}, ${f3(u[4])})`).join(', ')});
const vec4 FL_D[${FLUES.length}] = vec4[](${vecs4(FLUES.map((u) => [u[2], u[3], 0, 0, 0]) as [number, number, number, number, number][])});
const vec3 UN_P[${UNITS_PLANT.length}] = vec3[](${vecs3(UNITS_PLANT)});
const vec3 UN_A[${UNITS_ALLEY.length}] = vec3[](${vecs3(UNITS_ALLEY)});
const vec2 VP = vec2(${f3(ALLEY.vp[0])}, ${f3(ALLEY.vp[1])});

float h21(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
float vn(vec2 p) {
	vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
	return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
	float a = .5, s = 0.;
	for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; }
	return s;
}
// cover-fit a frame of aspect ca onto a picture: frame uv -> picture uv, then the zoom about the focus
vec2 fit(vec2 uv, vec4 f, float ca) {
	vec2 fr = ca > f.x ? vec2(1., f.x / ca) : vec2(ca / f.x, 1.);
	vec2 q = (1. - fr) * f.yz + uv * fr;
	return (q - f.yz) / f.w + f.yz;
}

// ---- water on glass: still beads and running drops (sizes in picture heights)
// one layer of still beads: xy = refraction offset, z = how much of the place is water
vec3 beads(vec2 g, float scale, float dens, float seed) {
	vec2 s = g * scale; vec2 id = floor(s); vec2 f = fract(s) - .5;
	float h = h21(id + seed);
	if (h > dens) return vec3(0.);
	vec2 c = (vec2(h21(id + seed + 1.7), h21(id + seed + 4.3)) - .5) * .42;
	float rad = mix(.12, .34, h21(id + seed + 9.1));
	vec2 d = (f - c) / rad;
	d.y *= d.y > 0. ? .82 : 1.04; // gravity: the bead sags
	float l = dot(d, d);
	float cov = smoothstep(1., .82, l);
	return vec3(-d * (rad / scale) * 1.6 * cov, cov);
}
// drops sliding down narrow columns: xy offset, z water, w the cleared path behind them
vec4 runs(vec2 g, float t, float scale, float seed, float rad0, float live) {
	float col = floor(g.x * scale);
	float h = h21(vec2(col, seed));
	if (h > live) return vec4(0.);
	float speed = mix(.05, .13, h21(vec2(col, seed + 2.)));
	float y = fract(t * speed + h21(vec2(col, seed + 5.))) * 1.3 - .15;
	float x0 = (col + .5 + (h21(vec2(col, seed + 7.)) - .5) * .5) / scale + sin(g.y * 31. + col) * .0012;
	float rad = rad0 * mix(.7, 1.25, h21(vec2(col, seed + 3.)));
	vec2 d = vec2(g.x - x0, (g.y - y) * .82) / rad;
	float l = dot(d, d);
	float cov = smoothstep(1., .72, l);
	float above = y - g.y;
	float tw = rad * .55 * (1. - smoothstep(0., .22, above));
	float trail = step(0., above) * smoothstep(tw, tw * .3, abs(g.x - x0)) * (1. - smoothstep(.02, .26, above));
	return vec4(-d * rad * .9 * cov, cov, trail);
}

// ---- 0 melt
vec3 sMelt(vec2 q, float p, sampler2D T0, sampler2D T1, sampler2D T2, float bias) {
	vec3 a = texture(T0, q, bias).rgb;
	vec3 b = texture(T1, q, bias).rgb;
	vec3 m3 = texture(T2, q).rgb; // r: when it melts, g: when a run passes, b: the wall
	float live = m3.b * step(m3.r, .995);
	float m = smoothstep(m3.r - .06, m3.r + .02, p) * live;
	vec3 wet = b * vec3(.86, .85, .86);
	float front = exp(-pow((p - m3.r + .02) / .035, 2.)) * live * step(.004, p);
	vec3 col = mix(a, wet, m);
	col += vec3(.045, .055, .07) * front * (1. - .5 * m);
	float run = smoothstep(m3.g - .02, m3.g + .01, p) * (1. - m) * m3.b * step(m3.g, .995);
	col = mix(col, b * .72, run * .8);
	return col;
}

// ---- 1 dew
vec3 sDew(vec2 q, float p, sampler2D T0, sampler2D T1, sampler2D T2, float bias, float ratio, float t) {
	vec3 m3 = texture(T2, q).rgb; // r: when, g: glass, b: where the photographs differ
	float r = smoothstep(m3.r - .07, m3.r + .02, p) * m3.b;
	vec3 c = texture(T0, q, bias).rgb;
	vec3 w = texture(T1, q, bias).rgb;
	vec3 col = mix(c, w, r);
	float gl = m3.g;
	// the mould reads a little stronger than the photograph's faint stain
	col = mix(col, clamp(c + (w - c) * 1.8, 0., 1.), r * (1. - gl));
	if (gl > .01) {
		float wet = smoothstep(.12, .85, p);
		vec2 g = q * vec2(ratio, 1.);
		vec3 b1 = beads(g, 120., .42 * wet, 3.1);
		vec3 b2 = beads(g + .37, 62., .26 * wet, 8.7);
		vec4 rn = runs(g, t, 46., 1.3, .009, .34 * wet);
		vec2 off = (b1.xy + b2.xy + rn.xy) / vec2(ratio, 1.);
		float cov = clamp(b1.z + b2.z + rn.z, 0., 1.);
		// a path wiped clear by a run: the street shows, then the fog closes again
		vec3 wiped = mix(col, c * .97, rn.w * .85 * r);
		// a drop is a small lens: it shows the street behind, upside down and sharp, darker at the rim
		vec3 through = texture(T0, q - off * 3., bias).rgb;
		float rim = smoothstep(.2, .95, length(off) / .004);
		vec3 bead = mix(through * 1.04, through * .62, rim * .6);
		col = mix(wiped, bead, cov * gl * smoothstep(.0, .3, r + wet * .5));
	}
	return col;
}

// ---- 2 steam
float plume(vec2 Q, vec2 C, vec2 D, float t) {
	float acc = 0.;
	for (int i = 0; i < 14; i++) {
		float s = pow(float(i) / 13., 1.6);
		// the jet leaves the pipe, slows, and the warm vapour rises and drifts with the air
		vec2 P = C + D * .06 * (1. - exp(-s * 4.)) + vec2(.035 * s + .016 * sin(t * .4 + s * 3.), -.55 * s * s - .06 * s);
		float w = .005 + .09 * s;
		vec2 d = Q - P;
		// thin and clear at the pipe (the vapour is still hot and invisible), whitest where it has cooled
		acc += exp(-dot(d, d) / (w * w)) * pow(1. - s, 1.3) * smoothstep(.0, .25, s) * 1.6;
	}
	return acc;
}
vec3 sSteam(vec2 q, float p, sampler2D T0, float bias, float ratio, float t) {
	vec2 Q = q * vec2(ratio, 1.);
	// the air in front of the outdoor units trembles
	vec2 off = vec2(0.);
	for (int i = 0; i < ${UNITS_PLANT.length}; i++) {
		vec3 u = UN_P[i];
		vec2 d = (Q - vec2(u.x * ratio, u.y - u.z * .7)) / vec2(u.z * 1.5, u.z * 2.1);
		float wgt = exp(-dot(d, d));
		off += wgt * vec2(vn(Q * vec2(90., 50.) + vec2(0., t * 2.4)) - .5, vn(Q * vec2(50., 120.) + vec2(7., t * 3.2)) - .5);
	}
	float haze = smoothstep(.15, .7, p);
	vec3 col = texture(T0, q + off * .006 * haze / vec2(ratio, 1.), bias).rgb;
	float strength = .38 + .62 * smoothstep(0., .6, p);
	float dens = 0.;
	for (int i = 0; i < ${FLUES.length}; i++) {
		vec3 fs = FL_S[i];
		vec2 C = vec2(fs.x * ratio, fs.y);
		vec2 D = normalize(FL_D[i].xy * vec2(ratio, 1.));
		float pl = plume(Q, C, D, t + float(i) * 3.7);
		// it tears into wisps that ride up with the vapour
		vec2 nq = (Q - C) * vec2(11., 7.) + vec2(float(i) * 5.3, t * .9);
		float n = fbm(nq);
		float n2 = fbm(nq * 2.3 + vec2(3.1, t * .6));
		float wisp = smoothstep(.18, .8, n * .7 + n2 * .45);
		dens += pl * wisp * fs.z;
	}
	dens = 1. - exp(-dens * 3.4 * strength);
	vec3 steam = vec3(.935, .94, .945);
	return mix(col, steam, dens * .9);
}

// ---- 3 sun
vec3 sSun(vec2 q, float p, sampler2D T0, sampler2D T1, sampler2D T2, float bias, float ratio, float t) {
	float d = clamp(p, 0., 1.);
	float sI = sin(PI * d);
	vec3 n0 = texture(T1, q, bias).rgb;
	float roof = smoothstep(.015, .07, n0.g - max(n0.r, n0.b)) * smoothstep(.25, .45, n0.g);
	vec2 Q = q * vec2(ratio, 1.);
	vec2 sh = vec2(vn(Q * vec2(60., 140.) + vec2(0., -t * 2.)) - .5, vn(Q * vec2(40., 160.) + vec2(5., -t * 2.6)) - .5);
	vec2 qq = q + sh * roof * sI * .0016;
	// the sun crosses from left to right: the west of the frame changes a moment before the east
	float w = clamp(d * 2. + (.5 - q.x) * .3 - .15 + .15, 0., 2.);
	vec3 a = texture(T0, qq, bias).rgb, b = texture(T1, qq, bias).rgb, c = texture(T2, qq, bias).rgb;
	vec3 col = w < 1. ? mix(a, b, smoothstep(0., 1., w)) : mix(b, c, smoothstep(0., 1., w - 1.));
	// light pours onto the empty roofs at noon
	col *= 1. + .05 * sI;
	col += roof * sI * .07 * vec3(1., .97, .88);
	col += texture(T1, q, 5.5).rgb * .1 * sI;
	return col;
}

// ---- 4 haze
vec3 sHaze(vec2 q, float p, sampler2D T0, sampler2D T1, float bias, float ratio, float t) {
	float e = smoothstep(.45, .95, p);
	float amp = smoothstep(.0, .35, p) * mix(1., .75, e);
	float dy = q.y - VP.y;
	float spread = abs(q.x - VP.x);
	float wedge = 1. - smoothstep(max(dy, 0.) * 1.25 + .02, max(dy, 0.) * 1.25 + .08, spread);
	float band = exp(-max(dy, 0.) / .085) * smoothstep(-.07, .0, dy) * wedge;
	float near = smoothstep(.0, .3, dy) * (1. - smoothstep(.3, .55, dy)) * wedge * .3;
	vec2 Q = q * vec2(ratio, 1.);
	vec2 n = vec2(vn(Q * vec2(16., 150.) + vec2(t * .5, -t * 2.6)) - .5, vn(Q * vec2(22., 210.) + vec2(3.1, -t * 3.4)) - .5);
	vec2 off = n * vec2(.0022, .005) * (band + near);
	for (int i = 0; i < ${UNITS_ALLEY.length}; i++) {
		vec3 u = UN_A[i];
		vec2 d = (Q - vec2(u.x * ratio, u.y - u.z * .5)) / vec2(u.z * 1.6, u.z * 2.);
		off += exp(-dot(d, d)) * .0035 * vec2(vn(Q * vec2(80., 50.) + vec2(0., t * 2.2)) - .5, vn(Q * vec2(50., 110.) + vec2(4., t * 3.)) - .5);
	}
	vec2 qq = q + off * amp / vec2(ratio, 1.);
	return mix(texture(T0, qq, bias).rgb, texture(T1, qq, bias).rgb, e);
}

vec3 scene(int id, vec2 uv, vec4 fr, float p, sampler2D T0, sampler2D T1, sampler2D T2, float bias, float ca) {
	vec2 q = fit(uv, fr, ca);
	float t = uTime;
	if (id == 0) return sMelt(q, p, T0, T1, T2, bias);
	if (id == 1) return sDew(q, p, T0, T1, T2, bias, fr.x, t);
	if (id == 2) return sSteam(q, p, T0, bias, fr.x, t);
	if (id == 3) return sSun(q, p, T0, T1, T2, bias, fr.x, t);
	if (id == 4) return sHaze(q, p, T0, T1, bias, fr.x, t);
	return texture(T0, q, bias).rgb;
}

void main() {
	vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
	if (px.x < uPlate.x || px.y < uPlate.y || px.x > uPlate.z || px.y > uPlate.w) { o = vec4(uPaper, 1.); return; }
	vec2 size = uPlate.zw - uPlate.xy;
	vec2 uv = (px - uPlate.xy) / size;
	float ca = size.x / size.y;
	float k = uK;
	vec3 col;
	if (uHasB == 0) {
		col = scene(uA, uv, uFitA, uPA, uA0, uA1, uA2, 0., ca);
	} else if (uA == 0) {
		// melt water runs over the glass in front of the eye; the room comes up behind it
		float cov = smoothstep(.0, .3, k) * (1. - smoothstep(.62, .96, k));
		vec2 g = uv * vec2(ca, 1.);
		vec3 b1 = beads(g, 34., .5 * cov, 2.3);
		vec3 b2 = beads(g + .51, 19., .3 * cov, 6.1);
		vec4 r1 = runs(g, uTime * 1.6 + k * 2., 16., 4.4, .016, .55 * cov);
		vec2 off = (b1.xy + b2.xy + r1.xy) / vec2(ca, 1.) * 1.4;
		float water = clamp(b1.z + b2.z + r1.z, 0., 1.);
		float bias = 3. * cov * (1. - water) * (1. - r1.w);
		float m = smoothstep(.34, .7, k);
		vec2 u2 = uv + off;
		vec3 ca0 = scene(uA, u2, uFitA, uPA, uA0, uA1, uA2, bias, ca);
		vec3 cb0 = scene(uB, u2, uFitB, uPB, uB0, uB1, uB2, bias, ca);
		col = mix(ca0, cb0, m);
		col = mix(col, col * .9 + .06, water * .5);
	} else if (uA == 1) {
		// the dew grows into a fog over everything, and lifts off the steaming wall
		float F = pow(sin(PI * k), .8);
		float bias = F * 5.;
		float m = smoothstep(.42, .58, k);
		vec3 ca0 = scene(uA, uv, uFitA, uPA, uA0, uA1, uA2, bias, ca);
		vec3 cb0 = scene(uB, uv, uFitB, uPB, uB0, uB1, uB2, bias, ca);
		col = mix(ca0, cb0, m);
		float n = fbm(uv * vec2(ca, 1.) * 2.4 + vec2(0., -uTime * .05 - k * 1.5));
		// it lifts from the bottom first, as a fog on cold glass clears
		float lift = smoothstep(uv.y - .35, uv.y + .1, 1.35 - k * 1.6);
		float fog = F * (.72 + .28 * n) * mix(1., lift, step(.5, k));
		col = mix(col, vec3(.9, .91, .915), clamp(fog * .9, 0., 1.));
	} else if (uA == 2) {
		// the steam thickens and brightens into the light over the roofs
		float E = smoothstep(.05, .5, k) * (1. - smoothstep(.5, .95, k));
		float m = smoothstep(.44, .56, k);
		float bias = E * 3.5;
		vec3 ca0 = scene(uA, uv, uFitA, uPA + k * .6, uA0, uA1, uA2, bias, ca);
		vec3 cb0 = scene(uB, uv, uFitB, uPB, uB0, uB1, uB2, bias, ca);
		col = mix(ca0, cb0, m);
		float rise = smoothstep(1.2 - k * 1.6, .2 - k * 1.6 + .9, 1. - uv.y);
		col = mix(col, vec3(1., .988, .955), clamp(pow(E, 1.15) * (.82 + .18 * rise), 0., .95));
	} else if (uA == 3) {
		// the light of the roofs trembles into the haze of the alley
		float H = sin(PI * k);
		vec2 g = uv * vec2(ca, 1.);
		vec2 n = vec2(vn(g * vec2(9., 70.) + vec2(uTime * .4, -uTime * 2.)) - .5, vn(g * vec2(14., 95.) + vec2(2.7, -uTime * 2.7)) - .5);
		vec2 u2 = uv + n * vec2(.007, .018) * H;
		float m = smoothstep(.44, .56, k + (n.x - .0) * .12 * H);
		vec3 ca0 = scene(uA, u2, uFitA, uPA, uA0, uA1, uA2, H * 2.6, ca);
		vec3 cb0 = scene(uB, u2, uFitB, uPB, uB0, uB1, uB2, H * 2.6, ca);
		col = mix(ca0, cb0, m);
		col = mix(col, vec3(1., .975, .93), H * .22);
	} else {
		// the haze settles and the clear morning comes up sharp
		// the alley blurs into a pale air first; the town comes up through it and sharpens
		float m = smoothstep(.3, .5, k);
		vec3 ca0 = scene(uA, uv, uFitA, uPA, uA0, uA1, uA2, smoothstep(0., .4, k) * 5., ca);
		vec3 cb0 = scene(uB, uv, uFitB, uPB, uB0, uB1, uB2, (1. - smoothstep(.35, .95, k)) * 5., ca);
		col = mix(ca0, cb0, m);
		col = mix(col, vec3(.93, .93, .925), sin(PI * clamp(k * 1.25, 0., 1.)) * .35);
	}
	o = vec4(clamp(col, 0., 1.), 1.);
}`;

type Tex = { tex: WebGLTexture; w: number; h: number };

export type Stage = {
	/** draws the frame into the plate (CSS pixels from the canvas's top left: left, top, right, bottom) */
	draw(f: Frame, pics: Pic[], plate: [number, number, number, number]): void;
	resize(): void;
	/** loads the pictures of these scenes (and lets go of the others) */
	want(ids: number[]): void;
	/** whether every texture of this scene is on the GPU */
	ready(id: number): boolean;
	dispose(): void;
};

export function createStage(
	canvas: HTMLCanvasElement,
	opts: { maxDpr: number; cut: () => Cut; paper: [number, number, number]; onFail: () => void }
): Stage | null {
	const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: false, alpha: false, powerPreference: 'high-performance' });
	if (!gl) return null;
	const sh = (type: number, src: string) => {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
		return s;
	};
	let prog: WebGLProgram;
	try {
		prog = gl.createProgram()!;
		gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
		gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
		gl.bindAttribLocation(prog, 0, 'p');
		gl.linkProgram(prog);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
	} catch (e) {
		console.warn(e);
		return null;
	}
	gl.useProgram(prog);
	const buf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
	const U = (n: string) => gl.getUniformLocation(prog, n);
	const u = {
		res: U('uRes'), time: U('uTime'), pa: U('uPA'), pb: U('uPB'), k: U('uK'),
		a: U('uA'), b: U('uB'), hasB: U('uHasB'), fa: U('uFitA'), fb: U('uFitB'), plate: U('uPlate'), paper: U('uPaper')
	};
	['uA0', 'uA1', 'uA2', 'uB0', 'uB1', 'uB2'].forEach((n, i) => gl.uniform1i(U(n), i));

	let lost = false;
	const onLost = (e: Event) => {
		e.preventDefault();
		lost = true;
		opts.onFail();
	};
	canvas.addEventListener('webglcontextlost', onLost);

	const blank = gl.createTexture()!;
	gl.bindTexture(gl.TEXTURE_2D, blank);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([238, 235, 229, 255]));

	const cache = new Map<string, Tex | 'loading'>();
	const misses = new Map<string, number>();
	let wanted = new Set<string>();
	const upload = (img: HTMLImageElement, isMap: boolean): Tex | null => {
		const tex = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		// a map holds numbers, not colours: no colour management on the way in
		gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, isMap ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL);
		// an upload the GPU refused (out of memory) would sample black: report it instead of keeping it
		while (gl.getError() !== gl.NO_ERROR && !gl.isContextLost());
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img);
		if (!isMap) gl.generateMipmap(gl.TEXTURE_2D);
		if (gl.getError() !== gl.NO_ERROR) {
			gl.deleteTexture(tex);
			return null;
		}
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, isMap ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		return { tex, w: img.naturalWidth, h: img.naturalHeight };
	};
	// the request in flight for each name: an older request that settles late (the screen turned and
	// back) must neither fill nor clear the entry of the newer one
	const inflight = new Map<string, HTMLImageElement>();
	// set once the stage is torn down: a request that settles after that touches nothing
	let gone = false;
	const load = (path: string) => {
		if (cache.has(path)) return;
		cache.set(path, 'loading');
		const img = new Image();
		inflight.set(path, img);
		img.decoding = 'async';
		img.src = media(path);
		img.decode().then(
			() => {
				if (inflight.get(path) !== img) return;
				inflight.delete(path);
				if (gone || lost || cache.get(path) !== 'loading') return;
				const t = upload(img, path.startsWith('map/'));
				if (t) {
					cache.set(path, t);
					misses.delete(path);
				}
				else {
					cache.delete(path);
					opts.onFail();
				}
			},
			() => {
				if (inflight.get(path) !== img) return;
				inflight.delete(path);
				// one more try, then the still layout: a picture that never comes would leave the stage empty
				// (a picture no longer wanted is only dropped)
				cache.delete(path);
				if (gone || !wanted.has(path)) return;
				const n = (misses.get(path) ?? 0) + 1;
				misses.set(path, n);
				if (n >= 2) {
					if (!lost) opts.onFail();
					return;
				}
				// ask again on its own: the frame loop only asks when the wanted set changes
				setTimeout(() => {
					if (!gone && !lost && wanted.has(path)) load(path);
				}, 600);
			}
		);
	};
	const paths = (id: number) => (PICS[id] ? PICS[id].tex.map((t) => file(t, opts.cut())) : []);
	const has = (path?: string) => {
		const t = path ? cache.get(path) : undefined;
		return !!t && t !== 'loading';
	};
	const get = (path?: string) => {
		const t = path ? cache.get(path) : undefined;
		return t && t !== 'loading' ? t.tex : blank;
	};
	const ready = (id: number) => id >= 0 && paths(id).every(has);

	let dpr = 1;
	const resize = () => {
		dpr = Math.min(devicePixelRatio || 1, opts.maxDpr);
		const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
		const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
	};
	resize();

	const fitOf = (p: Pic | undefined, z: number): [number, number, number, number] => {
		if (!p) return [1, 0.5, 0.5, 1];
		const fc = p.focus[opts.cut()];
		return [p.ratio, fc[0], fc[1], z];
	};
	const bind = (unit: number, id: number) => {
		const ps = paths(id);
		for (let i = 0; i < 3; i++) {
			gl.activeTexture(gl.TEXTURE0 + unit + i);
			gl.bindTexture(gl.TEXTURE_2D, get(ps[i]));
		}
	};

	return {
		resize,
		want(ids) {
			const keep = new Set<string>();
			for (const id of ids) for (const p of paths(id)) keep.add(p);
			wanted = keep;
			for (const p of keep) load(p);
			for (const [name, t] of cache) {
				if (keep.has(name)) continue;
				if (t !== 'loading') gl.deleteTexture(t.tex);
				cache.delete(name);
			}
		},
		ready,
		draw(f, pics, plate) {
			if (lost || !ready(f.a)) return;
			gl.uniform4f(u.plate, plate[0] * dpr, plate[1] * dpr, plate[2] * dpr, plate[3] * dpr);
			gl.uniform3f(u.paper, ...opts.paper);
			const hasB = f.b >= 0 && f.k > 0 && ready(f.b);
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.uniform2f(u.res, canvas.width, canvas.height);
			gl.uniform1f(u.time, f.time);
			gl.uniform1f(u.pa, f.pa);
			gl.uniform1f(u.pb, f.pb);
			gl.uniform1f(u.k, f.k);
			gl.uniform1i(u.a, f.a);
			gl.uniform1i(u.b, hasB ? f.b : 0);
			gl.uniform1i(u.hasB, hasB ? 1 : 0);
			// the reveal draws in from a little closer and settles
			const zb = f.b === 5 ? 1.06 - 0.06 * f.pb : 1;
			gl.uniform4f(u.fa, ...fitOf(pics[f.a], 1));
			gl.uniform4f(u.fb, ...fitOf(hasB ? pics[f.b] : undefined, zb));
			bind(0, f.a);
			bind(3, hasB ? f.b : -1);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		dispose() {
			gone = true;
			inflight.clear();
			canvas.removeEventListener('webglcontextlost', onLost);
			for (const [, t] of cache) if (t !== 'loading') gl.deleteTexture(t.tex);
			cache.clear();
			gl.deleteTexture(blank);
			gl.deleteBuffer(buf);
			gl.deleteProgram(prog);
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}
