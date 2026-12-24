// The room of exergy-room.ts, its light and its warmth mixed anew for every moment. The room is one picture taken many
// times over, each time with one thing alone giving light: the day, the evening outside, the lamp, the two gas flames, the toaster;
// and each time with one kind of warm thing alone glowing, as strongly as it is warm. Light adds up, so any moment of the
// room is a sum of these pictures.
//
// The files hold light as v^(1/2.4) and warmth as √v, so that the dark parts keep their steps; `TOP` and `MOST` are what
// their white stands for (1 of light: what the scene's first moment has; 1 of warmth: 100 °C).
import { ownMedia, type FrameId, type View } from '../scenes.js';

const TOP = { day: 3, dusk: 3, lamp: 4.5, small: 6 };
const MOST = { a: [0.6, 1.45, 0.75, 1.05], b: [0.18, 0.12, 0.1] };

/** What there is of each light and each warmth at a moment. */
export type Moment = {
	/** the light of an overcast day in the room; and of the sky outside the window, 1 in the evening: `noon`, as it is by day,
	 *  brighter and less blue; `shade`, how much of it is held back inside the room */
	day: number;
	dusk: number;
	noon: number;
	shade: number;
	lamp: number;
	flame: number;
	boiler: number;
	toaster: number;
	/** the light of the lamp that the room has taken in, as warmth */
	taken: number;
	/** warm things, by how fast they cool: what was touched, the hob and the toaster and the lamp's globe, the boiler and
	 *  the cup, the kettle */
	things: [fast: number, mid: number, slow: number, long: number];
	/** the floor: the loops of water, the warmth between them, the floor itself */
	floor: [pipe: number, wide: number, base: number];
	/** the glow round the warm things; and the warmth that has left them, by how far it has gone out into the room */
	glow: number;
	out: [number, number, number, number];
	/** what the whole room glows with, at 20 °C */
	even: number;
	/** only what is warmer than this is seen yet (an eye growing used to the dark) */
	least: number;
	/** how far the warm water has run, in lanes of the floor's loop counted from the window; 40, all the way */
	run: number;
	/** where the fan outside stands, in steps of 6° (20 of them bring a blade to the next one's place) */
	fan: number;
	/** how strongly its air blows */
	blow: number;
	steam: number;
	snow: number;
	/** s, for the snow and the steam, which go on by themselves */
	t: number;
};

/** where things are in the two photographs, 0–1: the fan's box; the kettle's steam; the floor as a plane (the photograph's
 *  focal length, its horizon and the middle of its width, in its own px) */
const PLACES = {
	L: { size: [2336, 1752], fan: [0.681935, 0.424658, 0.763271, 0.542237], steam: [0.3031, 0.3339, 0.3652, 0.4623], focal: 2004, cx: 1168, hy: 525.6 },
	V: { size: [1817, 2272], fan: [0.686846, 0.375, 0.804073, 0.480194], steam: [0.3119, 0.2932, 0.4047, 0.4085], focal: 2332, cx: 908.5, hy: 597 }
} as const;

/** one hue, from the dark up: what is less warm is less bright, never another colour */
const RAMP: [at: number, colour: [number, number, number]][] = [
	[0, [0, 0, 0]],
	[0.03, [9, 5, 5]],
	[0.1, [35, 12, 8]],
	[0.22, [67, 19, 11]],
	[0.36, [110, 28, 15]],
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

/** the warm things blurred along one axis, their glow */
const BLUR = `#version 300 es
precision highp float; in vec2 p; out vec4 o;
uniform sampler2D from; uniform vec2 step_; uniform float s; uniform vec4 most; uniform float least; uniform float top;
void main(){ vec4 sum = vec4(0.); float n = 0.;
 for (int i = -12; i <= 12; i++){ float k = float(i) / s; float w = exp(-.5 * k * k); vec4 v = texture(from, vec2(p.x, 1. - p.y) + step_ * float(i)); sum += w * max(v * v * most - least, 0.); n += w; }
 o = sqrt(sum / n / top); }`;

const MIX = `#version 300 es
precision highp float;
in vec2 p; out vec4 o;
uniform sampler2D day; uniform sampler2D dusk; uniform sampler2D lamp; uniform sampler2D small; uniform sampler2D a0; uniform sampler2D b0;
uniform sampler2D a1; uniform sampler2D a2; uniform sampler2D a3; uniform sampler2D a4; uniform sampler2D fan; uniform sampler2D steam; uniform sampler2D ramp;
uniform vec4 lights;   // dusk, shade, lamp, taken
uniform vec3 sky;      // day, noon, snow
uniform vec3 fires;    // flame, boiler, toaster
uniform vec4 things; uniform vec4 floor_; uniform vec3 heat;   // glow, least, run
uniform vec4 far_;
uniform vec4 fanAt; uniform vec4 steamAt; uniform vec4 more;   // fan's step, its wind, steam, t
uniform vec4 plane;    // focal, cx, hy, height over width
uniform vec2 size;
float hash(vec2 q){ vec3 v = fract(vec3(q.xyx) * .1031); v += dot(v, v.yzx + 33.33); return fract((v.x + v.y) * v.z); }
vec3 light(vec3 v, float top){ return pow(v, vec3(2.4)) * top; }
vec3 tone(vec3 x){ x = max(x, 0.); x = clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.);
 return mix(12.92 * x, 1.055 * pow(x, vec3(1. / 2.4)) - .055, step(.0031308, x)); }
// (one: a px of the canvas)
float flakes(vec2 q, float n, float r, float fall, float t, float seed, float one){
 q.y -= t * fall; vec2 c = floor(q * n), f = fract(q * n); float h = hash(c + seed); if (h > .34) return 0.;
 vec2 d = f - vec2(.5 + .26 * sin(t * (.5 + h * 2.) + h * 40.), .3 + .4 * hash(c + seed + 9.)); d /= n; float w = max(r, one * .9);
 return (1. - smoothstep(w * .35, w, length(d))) * (.45 + .55 * hash(c + seed + 3.)) * min(1., r / w * r / w * 1.6); }
void main(){
 vec4 s = texture(small, p); float room = s.a, t = more.w, one = fwidth(p.x);
 vec3 out_ = light(texture(dusk, p).rgb, ${TOP.dusk.toFixed(1)});
 vec2 q = (p - fanAt.xy) / (fanAt.zw - fanAt.xy);
 if (more.x > 0. && q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1. && room < .5) {
  float k = floor(more.x), m = more.x - k; vec2 in_ = clamp(q, .012, .988);
  vec3 one = texture(fan, (in_ + vec2(mod(k, 5.), floor(mod(k, 20.) / 5.))) / vec2(5., 4.)).rgb; k += 1.;
  vec3 two = texture(fan, (in_ + vec2(mod(k, 5.), floor(mod(k, 20.) / 5.))) / vec2(5., 4.)).rgb;
  float d = length((q - .5) * 2.); out_ = mix(out_, light(mix(one, two, m), ${TOP.dusk.toFixed(1)}), 1. - smoothstep(.93, .99, d));
 }
 // snow, blown away from the fan while it turns
 if (room < .99 && sky.z > 0.) { vec2 w = vec2(p.x, p.y * plane.w); vec2 c = vec2((fanAt.x + fanAt.z) * .5, (fanAt.y + fanAt.w) * .5 * plane.w) - w; float near = exp(-dot(c, c) * 260.);
  w += c * near * more.y * .55; w.x += .004 * sin(t * .4 + w.y * 30.);
  float f = flakes(w, 46., .00125, .040, t, 1., one) * .55 + flakes(w + .37, 30., .0019, .058, t, 5., one) * .8 + flakes(w + .71, 19., .0028, .082, t, 8., one);
  out_ += sky.z * (1. - room) * f * vec3(.30, .42, .62) * (1. - .7 * near * more.y); }
 out_ *= lights.x * (1. - lights.y * room) * mix(vec3(1.), vec3(1.32, 1.18, 1.07), sky.y);
 if (sky.x > 0.) out_ += light(texture(day, p).rgb, ${TOP.day.toFixed(1)}) * sky.x;
 vec3 by = light(texture(lamp, p).rgb, ${TOP.lamp.toFixed(1)}); s.rgb = pow(s.rgb, vec3(2.4)) * ${TOP.small.toFixed(1)};
 out_ += by * lights.z + s.r * fires.x * vec3(.24, .69, 2.07) + s.g * fires.y * vec3(.28, .70, 2.02)
  + s.b * fires.z * mix(vec3(2.75, .22, .03), vec3(2.30, .60, .10), clamp(fires.z, 0., 1.));
 vec2 v = (p - steamAt.xy) / (steamAt.zw - steamAt.xy);
 if (more.z > 0. && v.x > 0. && v.y > 0. && v.x < 1. && v.y < 1.) {
  float k = t * 12., m = fract(k); k = mod(floor(k), 48.); float n = mod(k + 1., 48.); vec2 g = vec2(8., 6.);
  float d = mix(texture(steam, (clamp(v, .01, .99) + vec2(mod(k, 8.), floor(k / 8.))) / g).r, texture(steam, (clamp(v, .01, .99) + vec2(mod(n, 8.), floor(n / 8.))) / g).r, m);
  out_ = mix(out_, vec3(1.05, .86, .64) * lights.z + vec3(.22, .30, .42) * lights.x + vec3(.05, .14, .4) * fires.x, d * more.z);
 }
 // the warm water's way through the floor: along the lanes from the window's side, there and back
 float y = min(plane.x * 1.62 / max(p.y * size.y - plane.z, 1.), 4.3), x = (p.x * size.x - plane.y) * y / plane.x, lane = (2.9 - x) / .2;
 float n = floor(lane + .5), far = (y - 2.2) / 1.9, way = n + (mod(n, 2.) < .5 ? far : 1. - far), left = heat.z - way;
 float wet = smoothstep(0., .8, left), head = wet * exp(-max(left - .8, 0.) * .55), after = smoothstep(1., 7., heat.z - lane);
 vec4 a = texture(a0, p), b = texture(b0, p); a = a * a * vec4(${MOST.a.join(', ')}); b.rgb = b.rgb * b.rgb * vec3(${MOST.b.join(', ')});
 vec4 g1 = texture(a1, p), g2 = texture(a2, p), g3 = texture(a3, p), g4 = texture(a4, p), gone = 1. - things; g1 *= g1; g2 *= g2 * .6; g3 *= g3 * .2; g4 *= g4 * .1;
 // (what the loops light up round them comes with the water too, but shows no lane's edge)
 float h = dot(a, things) + b.r * floor_.x * mix(after, wet + .55 * head, smoothstep(.02, .06, b.r)) + b.g * floor_.y * after + b.b * floor_.z * after
  + floor_.w * room * (.70 + .30 * b.a) + lights.w * room * (dot(by, vec3(.25, .6, .15)) / (1. + dot(by, vec3(.25, .6, .15))));
 h += room * dot(g1 * far_.x + g2 * far_.y + g3 * far_.z + g4 * far_.w, gone);
 h *= 1. / (1. + pow(heat.y / max(h, 1e-4), 3.));
 h += heat.x * (.16 * dot(g1, things) + .12 * dot(g2, things) + .08 * dot(g3, things)) / (1. + pow(heat.y, 2.) * 30.);
 vec3 warm = texture(ramp, vec2((pow(clamp(h, 0., 1.3), .62) / 1.05) * ${(255 / 256).toFixed(6)} + ${(0.5 / 256).toFixed(6)}, .5)).rgb;
 o = vec4(1. - (1. - warm) * (1. - tone(out_)), 1.);
 o.rgb += (hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 17.) - 1.) / 255.;
}`;

const LIGHTS = ['day', 'dusk', 'lamp'] as const;
/** the gray files, four to a picture */
const FOURS = { small: ['flame', 'boiler', 'toaster', 'room'], a0: ['fast', 'mid', 'slow', 'long'], b0: ['pipe', 'wide', 'base', 'ao'] } as const;
const FILES = [...LIGHTS, ...FOURS.small, ...FOURS.a0, ...FOURS.b0, 'fan'] as const;
type File = (typeof FILES)[number];

export type Room = {
	/** ask for the files this box needs; the larger ones if it grows */
	want(view: View, dpr: number): void;
	/** all of them are in; or they are not to be had, or the browser has taken the drawing away (`gone`) */
	ready(): boolean;
	lost(): boolean;
	gone(): boolean;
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
	const [fill, blur, mix] = [FILL, BLUR, MIX].map(program);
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
	const into = gl.createFramebuffer();
	const target = (x: WebGLTexture, w: number, h: number) => {
		gl.bindFramebuffer(gl.FRAMEBUFFER, into);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0);
		gl.viewport(0, 0, w, h);
	};
	const whole = (it: ReturnType<typeof program>) => {
		gl.useProgram(it.p);
		gl.uniform4f(it.at('lay'), 0, 0, 1, 1);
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

	return {
		taken: () => taken || gl.isContextLost(),
		/** throws where the programs could not be built */
		sound() {
			for (const it of [fill, blur, mix]) it.sound();
		},
		unload(p?: Pack) {
			for (const x of Object.values(p ?? {})) gl.deleteTexture(x);
		},
		/** a file into its place; the gray ones into their channel of the picture they share */
		put(p: Pack, name: File, im: Picture) {
			const four = Object.entries(FOURS).find(([, names]) => (names as readonly string[]).includes(name));
			if (!four) {
				p[name] = texture();
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im);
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
		},
		steam(im: Picture) {
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, steam);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im);
		},
		/** the glow of the warm things, near, wider and widest, one at a time; each is made from the one before */
		*glow(p: Pack, w: number, h: number) {
			let from = p.a0;
			let most: readonly number[] = MOST.a;
			let least = 0.25;
			let had = 0;
			for (const [name, s, down, top] of [
				['a1', 5, 4, 1],
				['a2', 18, 8, 0.6],
				['a3', 60, 16, 0.2],
				['a4', 200, 32, 0.1]
			] as const) {
				const [tw, th] = [Math.round(w / down), Math.round(h / down)];
				const sigma = (Math.sqrt(s * s - had * had) * tw) / (frame === 'V' ? 960 : 1200);
				had = s;
				const half = blank(tw, th);
				p[name] = blank(tw, th);
				whole(blur);
				for (const [x, to, across] of [
					[from, half, true],
					[half, p[name], false]
				] as const) {
					target(to, tw, th);
					gl.activeTexture(gl.TEXTURE0);
					gl.bindTexture(gl.TEXTURE_2D, x);
					gl.uniform2f(blur.at('step_'), across ? 1 / tw : 0, across ? 0 : 1 / th);
					gl.uniform1f(blur.at('s'), sigma);
					gl.uniform4fv(blur.at('most'), across ? most : [top, top, top, top]);
					gl.uniform1f(blur.at('least'), across ? least : 0);
					gl.uniform1f(blur.at('top'), top);
					gl.drawArrays(gl.TRIANGLES, 0, 3);
				}
				gl.deleteTexture(half);
				[from, most, least] = [p[name], [top, top, top, top], 0];
				yield;
			}
		},
		/** the room at a moment, for a canvas of cw by ch, from pictures `wide` px wide */
		paint(p: Pack, wide: number, view: View, cw: number, ch: number, m: Moment) {
			// no finer than the pictures are
			const k = Math.min(1, (wide * 1.05 * view.W) / (view.dw * cw));
			const [w, h] = [Math.round(cw * k), Math.round(ch * k)];
			if (c.width !== w || c.height !== h) [c.width, c.height] = [w, h];
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.viewport(0, 0, w, h);
			gl.useProgram(mix.p);
			const u = mix.at;
			gl.uniform4f(u('lay'), view.ox / view.W, view.oy / view.H, view.W / view.dw, view.H / view.dh);
			for (const [i, name] of (['day', 'dusk', 'lamp', 'small', 'a0', 'b0', 'a1', 'a2', 'a3', 'a4', 'fan', 'steam', 'ramp'] as const).entries()) {
				gl.activeTexture(gl.TEXTURE0 + i);
				gl.bindTexture(gl.TEXTURE_2D, name === 'steam' ? steam : name === 'ramp' ? ramp : p[name]);
				gl.uniform1i(u(name), i);
			}
			gl.uniform4f(u('lights'), m.dusk, m.shade, m.lamp, m.taken);
			gl.uniform3f(u('sky'), m.day, m.noon, m.snow);
			gl.uniform3f(u('fires'), m.flame, m.boiler, m.toaster);
			gl.uniform4fv(u('things'), m.things);
			gl.uniform4f(u('floor_'), ...m.floor, m.even);
			gl.uniform3f(u('heat'), m.glow, m.least, m.run);
			gl.uniform4fv(u('far_'), m.out);
			gl.uniform4fv(u('fanAt'), at.fan);
			gl.uniform4fv(u('steamAt'), at.steam);
			gl.uniform4f(u('more'), m.fan, m.blow, m.steam, m.t);
			gl.uniform4f(u('plane'), at.focal, at.cx, at.hy, at.size[1] / at.size[0]);
			gl.uniform2fv(u('size'), at.size);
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

/** `first`: the moment it begins with */
export const makeRoom = (frame: FrameId, stem: string, first: Moment): Room | undefined => {
	if (typeof WebGL2RenderingContext === 'undefined') return;
	let board: ReturnType<typeof makeBoard>;
	let have: Pack | undefined;
	let wide = 0;
	let asked = 0;
	let failed = false;
	let over = false;
	let stop: AbortController | undefined;
	let box: { view: View; dpr: number } | undefined;
	let steams = false;
	const left = new AbortController();

	let scrolled = performance.now();
	const scroll = () => (scrolled = performance.now());
	addEventListener('scroll', scroll, { passive: true });

	const file = (name: string) => ownMedia(`${stem}${name}.webp`);
	const steaming = async () => {
		steams = true;
		try {
			const im = await bitmap(await bytes(file('-steam'), left.signal));
			if (!over && !board?.taken()) board?.steam(im);
			if ('close' in im) im.close();
		} catch {
			// (the kettle boils without it)
		}
	};

	/** The files come together, but the page is never held up for long: they are decoded and sent to the GPU one at a time, a
	 *  frame apart, and none of it is begun while the page is being scrolled. */
	const load = async (px: number) => {
		asked = px;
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
			const coming = FILES.map((name) => bytes(file(`${frame === 'V' ? '-v' : ''}-${name}-${px}`), mine.signal));
			// one failing ends them all; the others' failures are no news
			for (const it of coming) it.catch(() => {});
			if (!(await turn())) return false;
			board ??= makeBoard(frame);
			if (!board) throw new Error('no WebGL 2');
			if (!steams) void steaming();
			let [w, h] = [0, 0];
			for (const [i, name] of FILES.entries()) {
				const im = await bitmap(await coming[i]);
				try {
					if (!(await turn())) return false;
					// (asked only now: the browser builds the programs aside meanwhile, and would have made the page wait)
					if (!i) board.sound();
					board.put(p, name, im);
					if (name === 'fast') [w, h] = [im.width, im.height];
				} finally {
					if ('close' in im) im.close();
				}
				if (!(await turn())) return false;
			}
			for (const _ of board.glow(p, w, h)) if (!(await turn())) return false;
			// drawn once unseen: only then does the browser build all that it draws with
			if (!have && box) {
				board.paint(p, w, box.view, Math.round(box.view.W * box.dpr), Math.round(box.view.H * box.dpr), first);
				if (!(await turn())) return false;
			}
			board.unload(have);
			[have, wide] = [p, w];
			return true;
		};
		try {
			if (!(await work())) board?.unload(p);
		} catch (e) {
			board?.unload(p);
			if (off()) return;
			// (a room that has the smaller ones goes on with them)
			failed = !have;
			stop.abort();
			console.warn(e);
		}
	};

	return {
		want(view, dpr) {
			box = { view, dpr };
			const need = frame === 'V' ? 1080 : view.dw * dpr > 1320 ? 2336 : 1200;
			if (need > asked && !failed) void load(need);
		},
		ready: () => !!have,
		lost: () => failed || !!board?.taken(),
		gone: () => !!board?.taken(),
		draw(to, view, m) {
			if (!board || !have || board.taken()) return false;
			const { width, height } = to.canvas;
			const from = board.paint(have, wide, view, width, height, m);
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
