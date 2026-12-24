// The room of exergy-room.ts, mixed anew for every moment: as one sees it, by its light, and by what its energy is still good
// for. Both are one picture taken many times over. By light, each time with one thing alone shining: the day, the evening
// outside, the lamp, the two gas flames, the toaster. By use, each time with one kind of thing alone glowing, as strongly as
// the energy in it is useful: the wires, the gas, the flames, the warm water, the floor. Either adds up, so any moment of the
// room is a sum of these pictures.
//
// The files hold light as v^(1/2.4) and use as √v, so that the dark parts keep their steps; `TOP` and `MOST` are what their
// white stands for. `way` holds how far along its wire or pipe a place is, m, for what runs through them to come to it; a place
// that is only lit by them, how far along they are on the whole where its light comes from, the nearer the more.
import { ownMedia, type FrameId, type View } from '../scenes.js';

const TOP = { day: 3, dusk: 3, lamp: 4.5, small: 6 };
const MOST = { u0: [1.4, 1.3, 1.0, 0.6], u1: [0.6, 0.25, 0.16], back: 0.6 };

/** What there is of each light at a moment, and of each use. */
export type Moment = {
	/** the light of an overcast day in the room; and of the sky outside the window, 1 in the evening: `noon`, as it is by day,
	 *  brighter and less blue */
	day: number;
	dusk: number;
	noon: number;
	lamp: number;
	flame: number;
	boiler: number;
	toaster: number;
	/** how far the picture has gone over from the light in the room to the use of its energy */
	red: number;
	/** how far they have come, m: electricity in the house, and outside it; gas; the boiler's water down to the floor, and back */
	lead: [house: number, outside: number, gas: number, water: number, back: number];
	/** what glows by then: the boiler's flames, the hob's, the toaster's wire, the lamp's globe; its light on the room; the
	 *  kettle, and what is warm besides */
	hot: [boiler: number, hob: number, wire: number, globe: number];
	shine: number;
	things: number;
	/** the floor: how far the water has run, in lanes of its loop, from the window's side or (`pump` 0) from the boiler's */
	run: number;
	pump: number;
	/** what is left of the wires and the gas; of the flames and the light; of what is warm; of the floor */
	left: [lines: number, hot: number, warm: number, floor: number];
	/** what has left them, by how far it has gone out into the room */
	out: [number, number, number, number];
	/** what the whole room glows with, at 20 °C */
	even: number;
	/** where the fan outside stands, in steps of 6° (20 of them bring a blade to the next one's place) */
	fan: number;
	/** how strongly its air blows */
	blow: number;
	/** the kettle's steam, by light; and by use */
	steam: number;
	vapour: number;
	snow: number;
	/** s, for the snow, the steam and what runs in the wires and pipes, which go on by themselves */
	t: number;
};

/** where things are in the two photographs, 0–1: the fan's box; the kettle's steam; between which places across the four that
 *  are hot stand, left to right; the floor as a plane (the photograph's focal length, its horizon and the middle of its width,
 *  in its own px), and the lane the boiler's water comes into it by */
const PLACES = {
	L: { size: [2336, 1752], fan: [0.682333, 0.425333, 0.762667, 0.541778], steam: [0.299578, 0.32813, 0.361363, 0.456722], hot: [0.21, 0.42, 0.64], focal: 2004, cx: 1168, hy: 525.6, lane: 24 },
	V: { size: [1817, 2272], fan: [0.687362, 0.375704, 0.803611, 0.479577], steam: [0.343514, 0.288006, 0.435957, 0.403396], hot: [0.235, 0.46, 0.68], focal: 2332, cx: 908.5, hy: 597, lane: 21 }
} as const;

/** one hue, from the dark up: what is less useful is less bright, never another colour */
const RAMP: [at: number, colour: [number, number, number]][] = [
	[0, [0, 0, 0]],
	[0.03, [9, 5, 5]],
	[0.1, [43, 14, 9]],
	[0.22, [77, 21, 12]],
	[0.36, [114, 29, 15]],
	[0.52, [156, 40, 18]],
	[0.7, [204, 54, 22]],
	[0.88, [240, 72, 31]],
	[1, [255, 90, 48]]
];

const VERT = `#version 300 es
in vec2 at; uniform vec4 lay; out vec2 p;
void main(){ vec2 u = at * .5 + .5; p = (vec2(u.x, 1. - u.y) - lay.xy) * lay.zw; gl_Position = vec4(at, 0., 1.); }`;

/** one gray file into one channel of a picture of four */
const FILL = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform sampler2D from; void main(){ o = texture(from, vec2(p.x, 1. - p.y)).rrrr; }`;

const floats = (v: readonly number[]) => v.map((x) => x.toFixed(2)).join(', ');
/** The use at a place: `now`; and `ever`, with nothing of it gone out into the room yet. (`face`: how a thing takes the light,
 *  by which one makes out what it is where all glow alike.) What comes together at a place is added so that it tells on what is
 *  dark, and hardly on what glows itself: a thing is as bright as it is useful, whatever stands beside it. */
const USE = `
uniform sampler2D u0; uniform sampler2D u1; uniform sampler2D back; uniform sampler2D way; uniform sampler2D lamp; uniform sampler2D small;
uniform vec4 lead; uniform vec4 hot; uniform vec4 left_; uniform vec4 floor_;   // run, pump, the lane it begins by, the water's way back
uniform vec4 rest_;     // the lamp's light, the warm things, the room's own, t
uniform vec3 stand;     // where the hot things stand apart
uniform vec4 plane;     // focal, cx, hy, height over width
uniform vec2 size;
vec3 light(vec3 v, float top){ return pow(v, vec3(2.4)) * top; }
// How far along its wire or pipe a place is, m. The picture holds two, one above the other: electricity in the house, gas, water
// on its way down; and electricity outside, whether the place is there, and water on its way back.
void ways(vec2 p, out vec3 a, out vec3 b){
 float one = .5 / float(textureSize(way, 0).y), y = clamp(p.y * .5, one, .5 - one);
 a = texture(way, vec2(p.x, y)).rgb * vec3(6., 4., 4.5); b = texture(way, vec2(p.x, y + .5)).rgb * vec3(2.5, 1., 3.);
}
// What runs is there up to \`d\` m behind its front, which is so long, \`s\`, and a little brighter at its head. Where there is
// little of its light (\`a\`, of \`full\` on the pipe itself) it comes from more of the pipe, and so more slowly.
float runs(float d, float s, float a, float full){
 float on = smoothstep(.1 * full, .5 * full, a), l = mix(.8, s, on);
 return smoothstep(-.5 * l, .5 * l, d - .5 * s) * (1. + .35 * on * exp(-max(d - s, 0.) * 4.));
}
float stir(float at, float each, float pace, float much){ return 1. + much * sin(6.2832 * (at / each - rest_.w * pace)); }
void useful(vec2 p, vec3 by, float room, float face, out float now, out float ever){
 vec4 a = texture(u0, p), b = texture(u1, p); vec3 w, v; ways(p, w, v); float c = texture(back, p).r; c *= c * ${MOST.back.toFixed(2)};
 a = a * a * vec4(${floats(MOST.u0)}); b.rgb = b.rgb * b.rgb * vec3(${floats(MOST.u1)});
 float wires = mix(runs(lead.x - w.r, .18, a.x, 1.) * stir(w.r, .9, .8, .05) * left_.x, runs(lead.y - v.r, .18, a.x, 1.) * stir(v.r, .9, .8, .05), v.g);
 float gas = runs(lead.z - w.g, .14, a.y, 1.) * stir(w.g, .7, .45, .05) * left_.x;
 float full = a.x * step(w.r, lead.x) * (1. - v.g) + a.y * step(w.g, lead.z);
 vec3 s = smoothstep(stand - .02, stand + .02, vec3(p.x)); float fire = a.z * mix(mix(mix(hot.x, hot.y, s.x), hot.z, s.y), hot.w, s.z);
 float lit = .962 * (1. - exp(-.34 * dot(by, vec3(.25, .6, .15)))) * room * rest_.x;
 // the warm water: down to the floor, and back
 float pipe = a.w * runs(lead.w - w.b, .12, a.w, .3) * stir(w.b, .5, .55, .08) + c * runs(floor_.w - v.b, .12, c, .3) * stir(v.b, .5, .55, .08);
 // and its way through it, along the lanes: from the window's side, or from the pipes under the boiler to both sides
 float y = min(plane.x * 1.62 / max(p.y * size.y - plane.z, 1.), 4.3), x = (p.x * size.x - plane.y) * y / plane.x, lane = (2.9 - x) / .2;
 float n = floor(lane + .5); n = mix(abs(n - floor_.z), n, floor_.y); lane = mix(abs(lane - floor_.z), lane, floor_.y);
 float along = clamp((y - 2.2) / 1.9, 0., 1.); along = mix(1. - along, along, floor_.y); float at = n + mix(along, 1. - along, mod(n, 2.)), gone = floor_.x - at;
 float wet = smoothstep(0., .8, gone), head = wet * exp(-max(gone - .8, 0.) * .55), after = smoothstep(1., 7., floor_.x - lane);
 // (what the loops light up round them comes with the water too, but shows no lane's edge)
 float under = b.g * mix(after, (wet + .55 * head) * stir(at, 1.6, .5, .07), smoothstep(.02, .06, b.g)) + b.b * after;
 float own = rest_.z * room * face * (.72 + .28 * b.a);
 vec4 full_ = vec4(a.x * wires, a.y * gas, (fire + lit) * left_.y, b.r * rest_.y * left_.z); vec3 low = vec3(pipe * left_.z, under * left_.w, own);
 now = sqrt(dot(full_, full_) + dot(low, low));
 ever = full + fire + lit + b.r * rest_.y + pipe + under;
}`;

/** what the glow is made from, small: what is bright now, and all that there was */
const FROM = `#version 300 es
precision highp float; in vec2 p; out vec4 o;
${USE}
void main(){ vec2 q = vec2(p.x, 1. - p.y); float now, ever; useful(q, light(texture(lamp, q).rgb, ${TOP.lamp.toFixed(1)}), texture(small, q).a, 1., now, ever);
 o = vec4(sqrt(clamp(vec2(max(now - .42, 0.), ever) / 1.5, 0., 1.)), 0., 1.); }`;

/** both blurred along one axis */
const BLUR = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform sampler2D from; uniform vec2 step_; uniform float s;
void main(){ vec2 sum = vec2(0.); float n = 0.;
 for (int i = -9; i <= 9; i++){ float k = float(i) / s; float w = exp(-.5 * k * k); vec2 v = texture(from, vec2(p.x, 1. - p.y) + step_ * float(i)).rg; sum += w * v * v; n += w; }
 o = vec4(sqrt(sum / n), 0., 1.); }`;

/** the four of them, near to far, in one: the glow of what is there, and what has gone out into the room */
const GATHER = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform sampler2D g1; uniform sampler2D g2; uniform sampler2D g3; uniform sampler2D g4; uniform vec4 out_;
void main(){ vec2 q = vec2(p.x, 1. - p.y); vec2 a = texture(g1, q).rg, b = texture(g2, q).rg, c = texture(g3, q).rg, d = texture(g4, q).rg; a *= a; b *= b; c *= c; d *= d;
 o = vec4(sqrt(clamp(vec2(a.x * .22 + b.x * .20 + c.x * .12, dot(vec4(a.y, b.y, c.y, d.y), out_)), 0., 1.)), 0., 1.); }`;

const MIX = `#version 300 es
precision highp float;
in vec2 p; out vec4 o;
uniform sampler2D day; uniform sampler2D dusk; uniform sampler2D fan; uniform sampler2D steam; uniform sampler2D ramp; uniform sampler2D glow;
${USE}
uniform vec4 sky;      // day, dusk, noon, snow
uniform vec4 lights;   // lamp, flame, boiler, toaster
uniform vec4 fanAt; uniform vec4 steamAt; uniform vec4 more;   // fan's step, its wind, steam, the steam's use
uniform float red;
float hash(vec2 q){ vec3 v = fract(vec3(q.xyx) * .1031); v += dot(v, v.yzx + 33.33); return fract((v.x + v.y) * v.z); }
vec3 tone(vec3 x){ x = max(x, 0.); x = clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.);
 return mix(12.92 * x, 1.055 * pow(x, vec3(1. / 2.4)) - .055, step(.0031308, x)); }
// (one: a px of the canvas)
float flakes(vec2 q, float n, float r, float fall, float t, float seed, float one){
 q.y -= t * fall; vec2 c = floor(q * n), f = fract(q * n); float h = hash(c + seed); if (h > .34) return 0.;
 vec2 d = f - vec2(.5 + .26 * sin(t * (.5 + h * 2.) + h * 40.), .3 + .4 * hash(c + seed + 9.)); d /= n; float w = max(r, one * .9);
 return (1. - smoothstep(w * .35, w, length(d))) * (.45 + .55 * hash(c + seed + 3.)) * min(1., r / w * r / w * 1.6); }
void main(){
 vec4 s = texture(small, p); float room = s.a, t = rest_.w, one = fwidth(p.x);
 vec3 out_ = light(texture(dusk, p).rgb, ${TOP.dusk.toFixed(1)});
 vec2 q = (p - fanAt.xy) / (fanAt.zw - fanAt.xy);
 if (more.x > 0. && q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1. && room < .5) {
  float k = floor(more.x), m = more.x - k; vec2 in_ = clamp(q, .012, .988);
  vec3 one = texture(fan, (in_ + vec2(mod(k, 5.), floor(mod(k, 20.) / 5.))) / vec2(5., 4.)).rgb; k += 1.;
  vec3 two = texture(fan, (in_ + vec2(mod(k, 5.), floor(mod(k, 20.) / 5.))) / vec2(5., 4.)).rgb;
  float d = length((q - .5) * 2.); out_ = mix(out_, light(mix(one, two, m), ${TOP.dusk.toFixed(1)}), 1. - smoothstep(.93, .99, d));
 }
 // snow, blown away from the fan while it turns
 if (room < .99 && sky.w > 0.) { vec2 w = vec2(p.x, p.y * plane.w); vec2 c = vec2((fanAt.x + fanAt.z) * .5, (fanAt.y + fanAt.w) * .5 * plane.w) - w; float near = exp(-dot(c, c) * 260.);
  w += c * near * more.y * .55; w.x += .004 * sin(t * .4 + w.y * 30.);
  float f = flakes(w, 46., .00125, .040, t, 1., one) * .55 + flakes(w + .37, 30., .0019, .058, t, 5., one) * .8 + flakes(w + .71, 19., .0028, .082, t, 8., one);
  out_ += sky.w * (1. - room) * f * vec3(.30, .42, .62) * (1. - .7 * near * more.y); }
 out_ *= sky.y * mix(vec3(1.), vec3(1.32, 1.18, 1.07), sky.z);
 vec3 bright = light(texture(day, p).rgb, ${TOP.day.toFixed(1)}); out_ += bright * sky.x;
 vec3 by = light(texture(lamp, p).rgb, ${TOP.lamp.toFixed(1)}); s.rgb = pow(s.rgb, vec3(2.4)) * ${TOP.small.toFixed(1)};
 out_ += by * lights.x + s.r * lights.y * vec3(.24, .69, 2.07) + s.g * lights.z * vec3(.28, .70, 2.02) + s.b * lights.w * vec3(2.30, .60, .10);
 float puff = 0.; vec2 v = (p - steamAt.xy) / (steamAt.zw - steamAt.xy);
 if (max(more.z, more.w) > 0. && v.x > 0. && v.y > 0. && v.x < 1. && v.y < 1.) {
  float k = t * 12., m = fract(k); k = mod(floor(k), 48.); float n = mod(k + 1., 48.); vec2 g = vec2(8., 6.); v = clamp(v, .01, .99);
  puff = mix(texture(steam, (v + vec2(mod(k, 8.), floor(k / 8.))) / g).r, texture(steam, (v + vec2(mod(n, 8.), floor(n / 8.))) / g).r, m);
  out_ = mix(out_, vec3(1.05, .86, .64) * lights.x + vec3(.22, .30, .42) * sky.y + vec3(.05, .14, .4) * lights.y, puff * more.z);
 }
 vec3 warm = vec3(0.);
 if (red > 0.) {
  out_ *= 1. - .985 * red * room;
  float h, ever; useful(p, by, room, .42 + .95 * sqrt(min(1., dot(bright, vec3(.25, .6, .15)))), h, ever); vec2 g = texture(glow, p).rg;
  float round_ = (g.x * g.x + g.y * g.y * mix(.25, 1., room)) * 1.5 * (1. - smoothstep(.5, 1., h)); h = sqrt(h * h + round_ * round_);
  h = mix(h, max(h, .58), (1. - exp(-6. * puff)) * more.w);
  warm = texture(ramp, vec2((pow(clamp(h, 0., 1.3), .62) / 1.05) * ${(255 / 256).toFixed(6)} + ${(0.5 / 256).toFixed(6)}, .5)).rgb * red;
 }
 o = vec4(1. - (1. - warm) * (1. - tone(out_)), 1.);
 o.rgb += (hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 17.) - 1.) / 255.;
}`;

const LIGHTS = ['day', 'dusk', 'lamp'] as const;
/** the gray files, four to a picture */
const FOURS = { small: ['flame', 'boiler', 'toaster', 'room'], u0: ['elec', 'gas', 'hot', 'down'], u1: ['things', 'pipe', 'warm', 'ao'] } as const;
const FILES = [...LIGHTS, ...FOURS.small, 'fan', ...FOURS.u0, ...FOURS.u1, 'back', 'way'] as const;
type File = (typeof FILES)[number];
/** The widths they come in, for a smaller box and a larger one: the light's, and the use's, which is looked at from nearer.
 *  And the way's. */
const SIZES = { L: { small: [1200, 1600], big: [2336, 3000], way: 750 }, V: { small: [1080, 1440], big: [1817, 2270], way: 600 } } as const;
type Size = 'small' | 'big';
const byUse = (name: File) => name === 'back' || (FOURS.u0 as readonly string[]).includes(name) || (FOURS.u1 as readonly string[]).includes(name);

export type Room = {
	/** ask for the files this box needs; the larger ones if it grows */
	want(view: View, dpr: number): void;
	/** all of them are in; or they are not to be had, or the browser has taken the drawing away (`gone`) */
	ready(): boolean;
	lost(): boolean;
	gone(): boolean;
	/** the kettle's steam is in, too: the room does not wait for it */
	steams(): boolean;
	/** the room at a moment over the whole of a canvas; nothing, if there is no drawing it now */
	draw(to: CanvasRenderingContext2D, view: View, m: Moment): boolean;
	drop(): void;
};

type Picture = ImageBitmap | HTMLImageElement;
/** the pictures the room is drawn from, on the GPU */
type Pack = Record<string, WebGLTexture>;

const bytes = async (src: string, signal?: AbortSignal) => {
	const came = await fetch(src, { signal });
	if (!came.ok) throw new Error(`${came.status} ${src}`);
	return came.blob();
};
/** a file as the GPU takes it, decoded off the page's own thread where the browser can */
const bitmap = async (blob: Blob): Promise<Picture> => {
	try {
		return await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
	} catch {
		const im = new Image();
		im.src = URL.createObjectURL(blob);
		try {
			await im.decode();
		} finally {
			URL.revokeObjectURL(im.src);
		}
		return im;
	}
};

/** no more px than this are mixed for one picture: a very large box gets it a little softer */
const MOST_PX = 4.8e6;

/** what the room is drawn on: a canvas of its own, the programs, and what is done with them */
const makeBoard = (frame: FrameId) => {
	const c = document.createElement('canvas');
	const gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
	if (!gl) return;
	let taken = false;
	c.addEventListener('webglcontextlost', () => (taken = true), { once: true });

	const shader = (type: number, src: string) => {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		return s;
	};
	const program = (frag: string) => {
		const p = gl.createProgram();
		const parts = [shader(gl.VERTEX_SHADER, VERT), shader(gl.FRAGMENT_SHADER, frag)];
		for (const s of parts) gl.attachShader(p, s);
		gl.bindAttribLocation(p, 0, 'at');
		gl.linkProgram(p);
		const known = new Map<string, WebGLUniformLocation | null>();
		return {
			p,
			at: (name: string) => known.get(name) ?? (known.set(name, gl.getUniformLocation(p, name)), known.get(name)!),
			sound() {
				if (gl.getProgramParameter(p, gl.LINK_STATUS)) return;
				throw new Error(gl.getProgramInfoLog(p) || parts.map((s) => gl.getShaderInfoLog(s)).join('\n') || 'no program');
			}
		};
	};
	type Program = ReturnType<typeof program>;
	const [fill, from, blur, gather, mix] = [FILL, FROM, BLUR, GATHER, MIX].map(program);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
	gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

	const texture = (linear = true) => {
		const x = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, x);
		const f = linear ? gl.LINEAR : gl.NEAREST;
		for (const [k, v] of [
			[gl.TEXTURE_MIN_FILTER, f],
			[gl.TEXTURE_MAG_FILTER, f],
			[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
			[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
		] as const)
			gl.texParameteri(gl.TEXTURE_2D, k, v);
		return x;
	};
	const blank = (w: number, h: number) => {
		const x = texture();
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		return x;
	};
	/** (thin bright lines, seen from far and from near: they would glitter without the smaller pictures of them) */
	const finer = () => {
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.generateMipmap(gl.TEXTURE_2D);
	};
	const into = gl.createFramebuffer();
	const target = (x: WebGLTexture, w: number, h: number) => {
		gl.bindFramebuffer(gl.FRAMEBUFFER, into);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0);
		gl.viewport(0, 0, w, h);
	};
	const whole = (it: Program) => {
		gl.useProgram(it.p);
		gl.uniform4f(it.at('lay'), 0, 0, 1, 1);
	};
	/** the pictures a program reads, by its names for them */
	const reads = (it: Program, all: Record<string, WebGLTexture>) => {
		for (const [i, [name, x]] of Object.entries(all).entries()) {
			gl.activeTexture(gl.TEXTURE0 + i);
			gl.bindTexture(gl.TEXTURE_2D, x);
			gl.uniform1i(it.at(name), i);
		}
	};

	const steam = texture();
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0]));
	const ramp = texture();
	{
		const lut = new Uint8Array(256 * 4);
		for (let i = 0; i < 256; i++) {
			const v = i / 255;
			const k = Math.max(1, RAMP.findIndex(([s]) => s >= v));
			const [[s0, c0], [s1, c1]] = [RAMP[k - 1], RAMP[k]];
			for (let j = 0; j < 3; j++) lut[i * 4 + j] = Math.round(c0[j] + ((c1[j] - c0[j]) * (v - s0)) / (s1 - s0));
			lut[i * 4 + 3] = 255;
		}
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, lut);
	}
	const at = PLACES[frame];

	// the glow, made anew for every picture of the room's use: each wider one from the one before, on a smaller canvas
	const [gw, gh] = frame === 'V' ? [480, 600] : [600, 450];
	const first = blank(gw, gh);
	const sum = blank(gw, gh);
	let had = 0;
	const steps = (
		[
			[4, 1],
			[14, 2],
			[46, 4],
			[130, 8]
		] as const
	).map(([s, down]) => {
		const [w, h] = [Math.round(gw / down), Math.round(gh / down)];
		// (its width, in px of a photograph 1200 across)
		const sigma = (Math.sqrt(s * s - had * had) * w) / (frame === 'V' ? 960 : 1200);
		had = s;
		return { w, h, sigma, half: blank(w, h), to: blank(w, h) };
	});

	/** what both the glow and the picture need to know of the room's use */
	const uses = (it: Program, m: Moment) => {
		const u = it.at;
		gl.uniform4f(u('lead'), m.lead[0], m.lead[1], m.lead[2], m.lead[3]);
		gl.uniform4fv(u('hot'), m.hot);
		gl.uniform4fv(u('left_'), m.left);
		gl.uniform4f(u('floor_'), m.run, m.pump, at.lane, m.lead[4]);
		gl.uniform4f(u('rest_'), m.shine, m.things, m.even, m.t);
		gl.uniform3fv(u('stand'), at.hot);
		gl.uniform4f(u('plane'), at.focal, at.cx, at.hy, at.size[1] / at.size[0]);
		gl.uniform2fv(u('size'), at.size);
	};
	const glow = (p: Pack, m: Moment) => {
		target(first, gw, gh);
		whole(from);
		reads(from, { u0: p.u0, u1: p.u1, back: p.back, way: p.way, lamp: p.lamp, small: p.small });
		uses(from, m);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		whole(blur);
		let last = first;
		// (the widest is seen only where something has gone out that far)
		for (const { w, h, sigma, half, to } of m.out[3] > 0 ? steps : steps.slice(0, 3)) {
			gl.uniform1f(blur.at('s'), sigma);
			for (const [x, y, across] of [
				[last, half, true],
				[half, to, false]
			] as const) {
				target(y, w, h);
				reads(blur, { from: x });
				gl.uniform2f(blur.at('step_'), across ? 1 / w : 0, across ? 0 : 1 / h);
				gl.drawArrays(gl.TRIANGLES, 0, 3);
			}
			last = to;
		}
		target(sum, gw, gh);
		whole(gather);
		reads(gather, { g1: steps[0].to, g2: steps[1].to, g3: steps[2].to, g4: steps[3].to });
		gl.uniform4fv(gather.at('out_'), m.out);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};

	return {
		taken: () => taken || gl.isContextLost(),
		/** throws where the programs could not be built */
		sound() {
			for (const it of [fill, from, blur, gather, mix]) it.sound();
		},
		/** what the GPU could not hold or draw of what it was given since it was last asked, 0 for nothing: it says so only then,
		 *  and one thing at a time */
		wrong() {
			let first = 0;
			for (let n = 0, e = gl.getError(); e && n < 9; n++, e = gl.getError()) first ||= e;
			return gl.isContextLost() ? 0 : first;
		},
		unload(p?: Pack) {
			for (const x of Object.values(p ?? {})) gl.deleteTexture(x);
		},
		/** a file into its place; the gray ones into their channel of the picture they share */
		put(p: Pack, name: File, im: Picture) {
			const four = Object.entries(FOURS).find(([, names]) => (names as readonly string[]).includes(name));
			if (!four) {
				p[name] = texture();
				if (name === 'back') {
					gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im);
					finer();
				} else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im);
				return;
			}
			const [to, names] = four;
			const [w, h] = [im.width, im.height];
			p[to] ??= blank(w, h);
			const x = texture(false);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im);
			target(p[to], w, h);
			const k = (names as readonly string[]).indexOf(name);
			gl.colorMask(k === 0, k === 1, k === 2, k === 3);
			whole(fill);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.colorMask(true, true, true, true);
			gl.deleteTexture(x);
			if (k === 3 && to !== 'small') {
				gl.bindTexture(gl.TEXTURE_2D, p[to]);
				finer();
			}
		},
		steam(im: Picture) {
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, steam);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im);
		},
		/** the room at a moment, for a canvas of cw by ch */
		paint(p: Pack, view: View, cw: number, ch: number, m: Moment) {
			if (m.red > 0) glow(p, m);
			const k = Math.min(1, Math.sqrt(MOST_PX / (cw * ch)));
			const [w, h] = [Math.round(cw * k), Math.round(ch * k)];
			if (c.width !== w || c.height !== h) [c.width, c.height] = [w, h];
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.viewport(0, 0, w, h);
			gl.useProgram(mix.p);
			const u = mix.at;
			gl.uniform4f(u('lay'), view.ox / view.W, view.oy / view.H, view.W / view.dw, view.H / view.dh);
			reads(mix, { day: p.day, dusk: p.dusk, lamp: p.lamp, small: p.small, fan: p.fan, u0: p.u0, u1: p.u1, back: p.back, way: p.way, glow: sum, steam, ramp });
			uses(mix, m);
			gl.uniform1f(u('red'), m.red);
			gl.uniform4f(u('sky'), m.day, m.dusk, m.noon, m.snow);
			gl.uniform4f(u('lights'), m.lamp, m.flame, m.boiler, m.toaster);
			gl.uniform4fv(u('fanAt'), at.fan);
			gl.uniform4fv(u('steamAt'), at.steam);
			gl.uniform4f(u('more'), m.fan, m.blow, m.steam, m.vapour);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			return c;
		},
		drop() {
			gl.getExtension('WEBGL_lose_context')?.loseContext();
			c.width = c.height = 1;
		}
	};
};

/** the page has rested when it was not scrolled for this long; the work on the pictures waits for that, up to `PATIENCE` */
const RESTS = 120;
const PATIENCE = 2500;

/** `tried`: the moments it is drawn at once, unseen, before it is; `coarse`: with the smaller pictures only (they have to do,
 *  too, where the larger ones could not be had) */
export const makeRoom = (frame: FrameId, stem: string, tried: Moment[], coarse = false): Room | undefined => {
	if (typeof WebGL2RenderingContext === 'undefined') return;
	let board: ReturnType<typeof makeBoard>;
	let have: Pack | undefined;
	let asked: Size | undefined;
	let failed = false;
	let over = false;
	let stop: AbortController | undefined;
	let box: { view: View; dpr: number } | undefined;
	let steams = false;
	let steamed = false;
	const left = new AbortController();

	let scrolled = performance.now();
	const scroll = () => (scrolled = performance.now());
	addEventListener('scroll', scroll, { passive: true });

	const file = (name: string) => ownMedia(`${stem}${name}.webp`);
	const steaming = async () => {
		steams = true;
		try {
			const im = await bitmap(await bytes(file('-steam'), left.signal));
			if (!over && board && !board.taken()) {
				board.steam(im);
				steamed = true;
			}
			if ('close' in im) im.close();
		} catch {
			// (the kettle boils without it)
		}
	};

	/** The files come together, but the page is never held up for long: they are decoded and sent to the GPU one at a time, a
	 *  frame apart, and none of it is begun while the page is being scrolled. */
	const load = async (size: Size) => {
		asked = size;
		stop?.abort();
		const mine = (stop = new AbortController());
		const off = () => over || mine.signal.aborted || !!board?.taken();
		const late = performance.now() + PATIENCE;
		const turn = async () => {
			do await new Promise((r) => setTimeout(r, 17));
			while (performance.now() - scrolled < RESTS && performance.now() < late);
			return !off();
		};
		const p: Pack = {};
		const work = async (): Promise<boolean> => {
			const { way } = SIZES[frame];
			const [byLight, near] = SIZES[frame][size];
			const coming = FILES.map((name) => bytes(file(`${frame === 'V' ? '-v' : ''}-${name}-${name === 'way' ? way : byUse(name) ? near : byLight}`), mine.signal));
			// one failing ends them all; the others' failures are no news
			for (const it of coming) it.catch(() => {});
			if (!(await turn())) return false;
			board ??= makeBoard(frame);
			if (!board) {
				failed = true;
				throw new Error('no WebGL 2');
			}
			if (!steams) void steaming();
			for (const [i, name] of FILES.entries()) {
				const im = await bitmap(await coming[i]);
				try {
					if (!(await turn())) return false;
					// (asked only now: the browser builds the programs aside meanwhile, and would have made the page wait)
					if (!i) {
						board.sound();
						// (what went wrong with others is no news of these)
						board.wrong();
					}
					board.put(p, name, im);
				} finally {
					if ('close' in im) im.close();
				}
				if (!(await turn())) return false;
			}
			// drawn unseen: only then does the browser build all that it draws with
			if (!have && box)
				for (const m of tried) {
					board.paint(p, box.view, Math.round(box.view.W * box.dpr), Math.round(box.view.H * box.dpr), m);
					if (!(await turn())) return false;
				}
			const wrong = board.wrong();
			if (wrong) throw new Error(`the GPU: ${wrong}`);
			board.unload(have);
			have = p;
			return true;
		};
		try {
			if (!(await work())) board?.unload(p);
		} catch (e) {
			board?.unload(p);
			if (off()) return;
			stop.abort();
			console.warn(e);
			// (a room that has the smaller ones goes on with them; one that has none yet asks for those)
			if (have || failed) return;
			if (size === 'big') {
				coarse = true;
				void load('small');
			} else failed = true;
		}
	};

	return {
		want(view, dpr) {
			box = { view, dpr };
			const need: Size = !coarse && view.dw * dpr > (frame === 'V' ? 1250 : 1320) ? 'big' : 'small';
			if (!failed && (!asked || (need === 'big' && asked === 'small'))) void load(need);
		},
		ready: () => !!have,
		lost: () => failed || !!board?.taken(),
		gone: () => !!board?.taken(),
		steams: () => steamed,
		draw(to, view, m) {
			if (!board || !have || board.taken()) return false;
			const { width, height } = to.canvas;
			const from = board.paint(have, view, width, height, m);
			to.save();
			to.setTransform(1, 0, 0, 1, 0, 0);
			to.globalAlpha = 1;
			to.globalCompositeOperation = 'copy';
			to.drawImage(from, 0, 0, width, height);
			to.restore();
			return true;
		},
		drop() {
			over = true;
			removeEventListener('scroll', scroll);
			left.abort();
			stop?.abort();
			board?.drop();
		}
	};
};
