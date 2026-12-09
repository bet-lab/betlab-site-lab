// The stage: one WebGL2 pass that draws a photograph and, behind the front line, the same
// photograph read as a physical quantity. Each scene is three textures of the same picture:
//   photo  the photograph
//   mask   how much of each pixel is the thing the quantity belongs to (glass, steam, sunlit stone)
//   aux    R = the quantity there (0–1), G = a coordinate along which it moves
// The mask and the quantity are worked out from the photograph's own pixels, and all three are
// sampled at one coordinate, so the colour cannot slip off the thing it belongs to.
//
// Two scenes can be on screen at once. From the left: the coming scene read, front B, the coming
// scene as the eye sees it, front A, the scene that is leaving (read).
import { media } from './media.js';
import type { Scene } from './scenes.js';

export type Frame = {
	/** the scene that is leaving and the scene that is coming (indices) */
	s0: number;
	s1: number;
	/** where front A and front B stand, in widths of the frame; beyond 0–1 is off screen */
	a: number;
	b: number;
	/** how far the scene that is leaving is still read (it is read left of this) */
	c: number;
	/** how far the camera has pushed in on each (1 = not at all) */
	z0: number;
	z1: number;
	/** how far each scene's quantity has come up (0–1): it deepens while the scene stands */
	g0: number;
	g1: number;
	/** how much the lower left is darkened for the words that stand there (0–1) */
	scrim: number;
	/** seconds */
	time: number;
};

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uA, uB, uC, uScrim, uWave, uPx, uG0, uG1;
uniform sampler2D uP0, uM0, uX0, uP1, uM1, uX1;
uniform int uK0, uK1;
uniform vec4 uFit0, uFit1;   // aspect of the picture, focus x, focus y, push
uniform vec4 uLook0, uLook1; // hue (rad), chroma at full, deepen, lift
out vec4 o;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) {
	vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 s2l(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 l2s(vec3 c) { c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 lin2ok(vec3 c) {
	vec3 lms = pow(max(mat3(.4122214708, .2119034982, .0883024619, .5363325363, .6806995451, .2817188376, .0514459929, .1073969566, .6299787005) * c, 0.), vec3(1. / 3.));
	return mat3(.2104542553, 1.9779984951, .0259040371, .7936177850, -2.4285922050, .7827717662, -.0040720468, .4505937099, -.8086757660) * lms;
}
vec3 ok2lin(vec3 c) {
	vec3 lms = mat3(1., 1., 1., .3963377774, -.1055613458, -.0894841775, .2158037573, -.0638541728, -1.2914855480) * c;
	lms = lms * lms * lms;
	return mat3(4.0767416621, -1.2684380046, -.0041960863, -3.3077115913, 2.6097574011, -.7034186147, .2309699292, -.3413193965, 1.7076147010) * lms;
}

// object-fit: cover, with the focus as object-position, then the push about the focus
vec2 fit(vec2 uv, vec4 f) {
	float ca = uRes.x / uRes.y;
	vec2 fr = ca > f.x ? vec2(1., f.x / ca) : vec2(ca / f.x, 1.);
	vec2 q = (1. - fr) * f.yz + uv * fr;
	return (q - f.yz) / f.w + f.yz;
}

// the bend of a front line at this height
float bend(float y, float seed) {
	return uWave * ((vn(vec2(y * 2.1 + seed, uTime * .07 + seed)) - .5) * 2. + (vn(vec2(y * 5.7 - seed, uTime * .12)) - .5) * .55);
}

vec3 look(int k, sampler2D P, sampler2D M, sampler2D X, vec2 uv, vec4 lk, float read, float wake, float g) {
	vec3 rgb; float A; vec2 vs;
	if (k == 2) {
		// steam: the photograph is pushed along the plume and back, two phases crossed, and the
		// mask and the quantity are pushed with it
		vec2 here = texture(X, uv).rg;
		float w = smoothstep(.03, .3, textureLod(M, uv, 5.).r) * smoothstep(.02, .14, here.g);
		vec2 dir = vec2(.28, -.5) + .55 * vec2(vn(uv * 5. + 3.) - .5, vn(uv * 5. + 11.) - .5);
		float ph = fract(uTime * .14), ph2 = fract(ph + .5);
		float w1 = 1. - abs(2. * ph - 1.), w2 = 1. - w1;
		vec2 d1 = dir * (ph - .5) * .024 * w, d2 = dir * (ph2 - .5) * .024 * w;
		rgb = texture(P, uv - d1).rgb * w1 + texture(P, uv - d2).rgb * w2;
		A = texture(M, uv - d1).r * w1 + texture(M, uv - d2).r * w2;
		vs = texture(X, uv - d1).rg * w1 + texture(X, uv - d2).rg * w2;
	} else {
		rgb = texture(P, uv).rgb; A = texture(M, uv).r; vs = texture(X, uv).rg;
	}
	vec3 lin = s2l(rgb);
	if (read <= 0.) return lin;
	float V = vs.x, S = vs.y, T;
	if (k == 0) {
		// windows: every room keeps its own odds and redraws them at its own pace
		T = clamp(V + (.05 + .17 * V) * sin(uTime * (.22 + .5 * S) + S * 50.), .02, 1.);
	} else if (k == 1) {
		if (V > .45) {
			// tank: the charged part stands above a level that rises and falls
			float h = (V - .5) * 2.;
			float lv = .66 - .34 * g + .05 * sin(uTime * .21) + .012 * sin(uv.x * 9. + uTime * .5);
			T = .1 + .9 * smoothstep(lv - .16, lv + .16, h);
		} else {
			// pipes: bands travel along them
			float c = .5 + .5 * cos(6.2832 * (S * 2. - uTime * .07));
			T = .16 + .5 * c * c * c;
		}
	} else if (k == 2) {
		T = V * (.93 + .07 * sin(uTime * .9 - S * 10.));
	} else if (k == 3) {
		// sunlight: a thin veil of cloud crosses it
		T = V * (.8 + .2 * vn(uv * vec2(2.2, 1.2) + vec2(uTime * .05, 0.)));
	} else {
		// cold air: streaks run down the glass, slower over the floor
		float n = S < .4 ? vn(vec2(uv.x * 70., S * 26. - uTime * .55)) : vn(vec2(uv.x * 16., S * 9. - uTime * .22));
		T = clamp(V * (.74 + .42 * n), 0., 1.);
	}
	if (k != 1) T = pow(T, mix(1.5, .8, g));
	T = mix(T, sqrt(T), wake * .6);
	vec3 lab = lin2ok(lin);
	vec3 ground = vec3(lab.x * .84, lab.yz * .22 - vec2(0., .006));
	float L = lab.x * (1. - lk.z * T) + lk.w * T * (1. - lab.x);
	vec2 ab = lk.y * pow(T, .85) * vec2(cos(lk.x), sin(lk.x));
	vec3 obj = ok2lin(vec3(L, ab));
	if (any(lessThan(obj, vec3(-.001))) || any(greaterThan(obj, vec3(1.001)))) {
		// outside what the screen can show: keep the lightness and the hue, give up chroma
		float lo = 0., hi = 1.;
		for (int i = 0; i < 8; i++) {
			float m = (lo + hi) * .5;
			vec3 c = ok2lin(vec3(L, ab * m));
			if (any(lessThan(c, vec3(-.001))) || any(greaterThan(c, vec3(1.001)))) hi = m; else lo = m;
		}
		obj = ok2lin(vec3(L, ab * lo));
	}
	return mix(lin, mix(ok2lin(ground), obj, A), read);
}

void main() {
	vec2 uv = vec2(gl_FragCoord.x / uRes.x, 1. - gl_FragCoord.y / uRes.y);
	float px = 1. / uRes.x;
	float dA = uA + bend(uv.y, 3.7) - uv.x;
	float dB = uB + bend(uv.y, 11.3) - uv.x;
	float inNew = smoothstep(-px, px, dA);
	float read = smoothstep(-2. * px, 6. * px, dB);
	float wake = dB > 0. ? exp(-dB / .07) : 0.;
	vec3 col = vec3(0.);
	if (uA > -.3) col += inNew * look(uK1, uP1, uM1, uX1, fit(uv, uFit1), uLook1, read, wake, uG1);
	float dC = uC + bend(uv.y, 19.1) - uv.x;
	if (uA < 1.3) col += (1. - inNew) * look(uK0, uP0, uM0, uX0, fit(uv, uFit0), uLook0, smoothstep(-2. * px, 6. * px, dC), dC > 0. ? exp(-dC / .07) : 0., uG0);
	float sc = uScrim * smoothstep(.64, .28, uv.x) * smoothstep(.3, .74, uv.y);
	col *= 1. - .6 * sc;
	float near = min(abs(dA), min(dA > 0. ? abs(dB) : 9., dA > 0. ? 9. : abs(dC)));
	float line = 1. - smoothstep(.45 * uPx, 1.3 * uPx, near * uRes.x);
	col = mix(col, vec3(.82, .87, .93), line * .9);
	o = vec4(l2s(col) + (hash(gl_FragCoord.xy + fract(uTime)) - .5) / 255., 1.);
}`;

type Tex = { photo: WebGLTexture; mask: WebGLTexture; aux: WebGLTexture; aspect: number };

const WIDE = 16 / 9;
const TALL = 3 / 4;

async function picture(url: string): Promise<ImageBitmap | HTMLImageElement> {
	try {
		const blob = await (await fetch(url)).blob();
		return await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
	} catch {
		const im = new Image();
		im.src = url;
		await im.decode();
		return im;
	}
}

/** Sets the stage up on a canvas. `null` if the browser cannot draw it. */
export function createStage(canvas: HTMLCanvasElement, scenes: Scene[], lost: () => void) {
	const made = canvas.getContext('webgl2', {
		alpha: false,
		antialias: false,
		premultipliedAlpha: false,
		powerPreference: 'high-performance'
	});
	if (!made) return null;
	const gl: WebGL2RenderingContext = made;

	const shader = (type: number, src: string) => {
		const s = gl.createShader(type);
		if (!s) return null;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
		gl.deleteShader(s);
		return null;
	};
	const vs = shader(gl.VERTEX_SHADER, VERT);
	const fs = shader(gl.FRAGMENT_SHADER, FRAG);
	const prog = gl.createProgram();
	/** The stage cannot be set up: nothing made so far is left behind. */
	const giveUp = () => {
		gl.deleteShader(vs);
		gl.deleteShader(fs);
		gl.deleteProgram(prog);
		return null;
	};
	if (!vs || !fs || !prog) return giveUp();
	gl.attachShader(prog, vs);
	gl.attachShader(prog, fs);
	gl.linkProgram(prog);
	if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return giveUp();
	gl.useProgram(prog);

	const quad = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, quad);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	const at = gl.getAttribLocation(prog, 'p');
	gl.enableVertexAttribArray(at);
	gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);

	const u = (name: string) => gl.getUniformLocation(prog, name);
	const loc = {
		res: u('uRes'),
		time: u('uTime'),
		a: u('uA'),
		b: u('uB'),
		c: u('uC'),
		g: [u('uG0'), u('uG1')],
		scrim: u('uScrim'),
		wave: u('uWave'),
		px: u('uPx'),
		k: [u('uK0'), u('uK1')],
		fit: [u('uFit0'), u('uFit1')],
		look: [u('uLook0'), u('uLook1')]
	};
	['uP0', 'uM0', 'uX0', 'uP1', 'uM1', 'uX1'].forEach((n, i) => gl.uniform1i(u(n), i));
	gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

	const ready = new Map<string, Tex>();
	const asked = new Set<string>();
	let dead = false;
	let tall = false;

	/** Uploads one picture. `null` when the graphics memory will not take it. */
	const texture = (src: TexImageSource, mips: boolean) => {
		const t = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, t);
		// an error left by an earlier call is not this upload's
		for (let i = 0; i < 8 && gl.getError() !== gl.NO_ERROR; i++);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, src);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
		if (mips) gl.generateMipmap(gl.TEXTURE_2D);
		if (t && gl.getError() === gl.NO_ERROR) return t;
		gl.deleteTexture(t);
		return null;
	};

	const key = (i: number, t: boolean) => `${i}${t ? 'p' : ''}`;

	/** Fetches a scene's three pictures, once, for the frame as it stands (wide or tall). */
	const need = (i: number) => {
		if (i < 0 || i >= scenes.length) return;
		const k = key(i, tall);
		if (asked.has(k)) return;
		asked.add(k);
		const base = scenes[i].id + (tall ? '-p' : '');
		const aspect = tall ? TALL : WIDE;
		Promise.all([picture(media(`${base}.webp`)), picture(media(`${base}-a.webp`)), picture(media(`${base}-v.png`))])
			.then(([p, m, x]) => {
				if (dead) return;
				gl.activeTexture(gl.TEXTURE7);
				const photo = texture(p, true);
				const mask = texture(m, true);
				const aux = texture(x, false);
				for (const b of [p, m, x]) if ('close' in b) b.close();
				if (photo && mask && aux) {
					ready.set(k, { photo, mask, aux, aspect });
					return;
				}
				// the pictures did not fit in the graphics memory: the still composition takes over
				for (const t of [photo, mask, aux]) gl.deleteTexture(t);
				dead = true;
				lost();
			})
			.catch(() => asked.delete(k));
	};

	const bind = (slot: number, t: Tex) => {
		gl.activeTexture(gl.TEXTURE0 + slot * 3);
		gl.bindTexture(gl.TEXTURE_2D, t.photo);
		gl.activeTexture(gl.TEXTURE1 + slot * 3);
		gl.bindTexture(gl.TEXTURE_2D, t.mask);
		gl.activeTexture(gl.TEXTURE2 + slot * 3);
		gl.bindTexture(gl.TEXTURE_2D, t.aux);
	};

	const set = (slot: number, i: number, t: Tex, push: number) => {
		const s = scenes[i];
		// a wide photograph in a frame that is nearly square is cropped hard: look further right
		const narrow = !tall && canvas.width / canvas.height < 1.5;
		const f = tall ? [0.5, 0.5] : narrow ? s.focusNarrow : s.focus;
		gl.uniform1i(loc.k[slot], s.kind);
		gl.uniform4f(loc.fit[slot], t.aspect, f[0], f[1], push);
		gl.uniform4f(loc.look[slot], (s.hue * Math.PI) / 180, s.cmax, s.dk, s.lift);
	};

	const onLost = (e: Event) => {
		e.preventDefault();
		dead = true;
		lost();
	};
	canvas.addEventListener('webglcontextlost', onLost);

	return {
		need,
		/** The frame has become tall (a phone held upright) or wide: the pictures change with it. */
		shape(isTall: boolean) {
			tall = isTall;
		},
		/** Draws one frame. `false` while the pictures it needs have not arrived. */
		draw(f: Frame): boolean {
			if (dead) return false;
			const t1 = ready.get(key(f.s1, tall));
			const t0 = ready.get(key(f.s0, tall));
			let a = f.a;
			let one = t1;
			let zero = t0;
			if (!one) {
				// the coming scene is still on its way: stay on the one that is here
				if (!zero || f.s0 === f.s1) return false;
				one = zero;
				a = -1;
			}
			if (!zero) {
				// nothing behind front A to show: let the coming scene have the whole frame
				zero = one;
				a = 2;
			}
			gl.viewport(0, 0, canvas.width, canvas.height);
			bind(0, zero);
			bind(1, one);
			set(0, t0 ? f.s0 : f.s1, zero, f.z0);
			set(1, t1 ? f.s1 : f.s0, one, f.z1);
			gl.uniform2f(loc.res, canvas.width, canvas.height);
			gl.uniform1f(loc.time, f.time);
			gl.uniform1f(loc.a, a);
			gl.uniform1f(loc.b, f.b);
			gl.uniform1f(loc.c, f.c);
			gl.uniform1f(loc.g[0], t0 ? f.g0 : f.g1);
			gl.uniform1f(loc.g[1], t1 ? f.g1 : f.g0);
			gl.uniform1f(loc.scrim, f.scrim);
			gl.uniform1f(loc.wave, canvas.width < canvas.height ? 0.04 : 0.026);
			gl.uniform1f(loc.px, Math.max(1, canvas.width / Math.max(1, canvas.clientWidth)));
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			return true;
		},
		destroy() {
			dead = true;
			canvas.removeEventListener('webglcontextlost', onLost);
			for (const t of ready.values()) {
				gl.deleteTexture(t.photo);
				gl.deleteTexture(t.mask);
				gl.deleteTexture(t.aux);
			}
			ready.clear();
			gl.deleteBuffer(quad);
			gl.deleteProgram(prog);
			gl.deleteShader(vs);
			gl.deleteShader(fs);
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}

export type Stage = NonNullable<ReturnType<typeof createStage>>;
