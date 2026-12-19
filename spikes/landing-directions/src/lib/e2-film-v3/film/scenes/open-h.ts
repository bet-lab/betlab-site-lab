// The opening frame as the wind through a city (`?open=h`): a few blocks of a Korean city at golden
// hour, apartment slabs and three office towers, seen from a drone a little above them. The wind is
// drawn as thousands of fine trails of air: it runs along the streets, speeds round the towers'
// corners and turns in eddies behind them. The trails follow a flow computed over the buildings that
// stand in the photograph (their footprints and heights read off it), at several heights from the
// pavement to above the towers, and are laid back into the photograph's own perspective. Only the low
// air is drawn (the streets and squares, up to the lower roofs): air that passes behind a building is
// hidden by it, and air seen against a wall taller than it fades, so no trail crosses a tower's face.
// One cool pale colour, brighter where the air is faster.
//
// Files (own/open-h…, MEDIA.md): the photograph and its plate; `-d.png` empty (the frame draws its
// own); `-z.png` how far from the camera the photograph's surface is at each pixel (metres × 10, red
// the high byte, green the low), for hiding the trails behind buildings; `-wind-ped|mid|high.png` the
// flow at 4, 30 and 80 m above the ground, frames of one loop side by side (red and green the two
// components of the velocity, 128 + 40 × it over the wind upstream; blue in `-wind-ped` the height of
// the buildings, m / 2); `.mp4` two panels, the change the cars and trees make to the picture (left,
// 0.5 + half of it) and a matte of where they are (right).
import type { Lang } from '#lib/site/topics.js';
import { media } from '../../context.js';
import { HEAD } from '../glsl.js';
import { UPRIGHT } from '../index.js';
import { U, clamp, gauss, rng, type Reading, type Run } from '../types.js';
import { real } from './open-own.js';

/** The camera the photograph was taken with (2720 × 1530 pixels), fitted to the towers' vanishing
 *  points: focal length, principal point, and its axes in the world's (rows: east, north, up), the
 *  camera 387 m above the ground (the red tower's top, read off the photograph's depth, 120 m). */
const CAM = {
	f: 2555,
	c: [1360, 765],
	R: [
		[0.688094085093915, 0.4498019976413479, -0.56938975489257],
		[-0.7256194991336516, 0.42470532956392965, -0.5413887009506408],
		[-0.0016948556860784455, 0.7856866716177937, 0.6186223254186326]
	],
	h: 387,
	W: 2720,
	H: 1530
} as const;
/** The flow's grid: its first axis along the wind, cells of 4 m (the wind comes from the left of the
 *  frame and leaves to its right, a little toward the camera). */
const GRID = { w: [0.6222441255753677, -0.7828232547561077], b: [0.7828232547561077, 0.6222441255753677], A0: -782.4649218779912, B0: 190.14213848129782, NA: 322, NB: 222, cell: 4 } as const;
/** The flow's three heights (m) and its frames in one loop (the two lower ones every second frame). */
const LAYERS = [
	{ end: 'wind-ped.png', z: 4, frames: 32 },
	{ end: 'wind-mid.png', z: 30, frames: 32 },
	{ end: 'wind-high.png', z: 80, frames: 64 }
] as const;
const COLS = 8;
/** Grid cells a trail moves in a second at the speed of the wind upstream, and the loop's frames in a
 *  second, kept to it: the flow was computed with the wind crossing 2.1 cells between frames, so the
 *  eddies turn at the pace the trails move. */
const SPEED = 8;
const FPS = SPEED / 2.1;

// The reading. Where people walk between the two left towers (the cell the flow puts at 1.35 times the
// wind upstream, averaged over its loop), how often the wind there is over 5 m/s. The flow is a model
// in layers, not a wind tunnel: its ratio is taken as uncertain by a factor (log-normal, σ 0.25). The
// wind upstream is the weather station's, a Weibull distribution whose scale and shape are known from
// years of records only so far (3.0 ± 0.15 m/s, 1.7 ± 0.07). Over that uncertainty, how much of the
// time the walk is over 5 m/s, and how likely it is that this is more than the comfort criterion
// allows (5 % of the hours).
const PED = { K: 1.35, sK: 0.25, c: 3.0, sc: 0.15, k: 1.7, sk: 0.07, over: 5, allow: 0.05 };
const bayes = (() => {
	const r = rng(91011);
	const n = 4000;
	const e: number[] = [];
	for (let i = 0; i < n; i++) {
		const K = PED.K * Math.exp(PED.sK * gauss(r));
		const c = PED.c + PED.sc * gauss(r);
		const k = PED.k + PED.sk * gauss(r);
		e.push(Math.exp(-Math.pow(PED.over / (K * c), k)));
	}
	e.sort((a, b) => a - b);
	const q = (p: number) => e[Math.floor(p * (n - 1))];
	const fail = e.filter((v) => v > PED.allow).length / n;
	// the panel: seventy of those worlds, from the calmest; a world where the walk is over 5 m/s more
	// often than the criterion allows is deep, the deeper the more often; one within it, faint
	const cells = Array.from({ length: 70 }, (_, i) => {
		const v = q((i + 0.5) / 70);
		return v > PED.allow ? 0.45 + 0.55 * clamp(v / 0.3) : 0.04;
	});
	return { mid: q(0.5), lo: q(0.05), hi: q(0.95), fail, cells };
})();

/** The colour of the trails (OKLCH): a pale cool blue against the evening's gold. */
export const OPEN_H_INK = { l: 0.86, c: 0.07, h: 222 };
/** The trails' colour as linear-ish RGB: at full speed, and the grey of still air. */
const FAST = [0.78, 0.92, 1.0];
const SLOW = [0.62, 0.66, 0.7];

let shader = '';
const frag = () =>
	(shader ||= `${HEAD}
uniform sampler2D uStroke; // the trails, drawn on the wide photograph
float haloGate(vec2 q) { return 0.0; }
void main() {
	vec2 p = photo();
	vec3 c = grade(texture(uBase, p).rgb);
	// the cars and trees: what they add to the picture where the film's matte says they are
	if (uHasVideo > 0.5) {
		vec2 q = filmAt(p);
		float a = clamp((texture(uVideo, vec2(0.5 + 0.5 * q.x, q.y)).r - 0.02) / 0.1, 0.0, 1.0);
		if (a > 0.0) c = clamp(c + (texture(uVideo, vec2(0.5 * q.x, q.y)).rgb - 0.5) * 2.0 * a, 0.0, 1.0);
	}
	// the evening a touch lower, so the air's light reads on the lit walls too
	c *= 1.0 - 0.2 * uRead;
	vec4 s = texture(uStroke, wide(p)) * uRead;
	c = c * (1.0 - s.a) + s.rgb;
	o = vec4(finish(under(c, p), p), 1.0);
}`);

const LINE_VS = `#version 300 es
in vec2 aXY;
in vec4 aC;
in float aA;
in float aD;
out vec4 vC;
out float vA;
out float vD;
void main() { vC = aC; vA = aA; vD = aD; gl_Position = vec4(aXY * 2.0 - 1.0, 0.0, 1.0); }`;
// A trail is hidden where the photograph's surface is nearer the camera than the air on it.
const LINE_FS = `#version 300 es
precision highp float;
uniform sampler2D uZ;
uniform vec2 uSize;
in vec4 vC;
in float vA;
in float vD;
out vec4 o;
void main() {
	vec4 z = texture(uZ, gl_FragCoord.xy / uSize);
	float dz = (z.r * 65280.0 + z.g * 255.0) / 10.0;
	float seen = 1.0 - smoothstep(-4.0, 8.0, vD - dz * 1.01);
	float w = fwidth(vA);
	o = vC * seen * (1.0 - smoothstep(1.0 - 1.5 * w, 1.0, abs(vA)));
}`;
const FADE_VS = `#version 300 es
void main() { vec2 p = vec2(float((gl_VertexID & 1) << 2) - 1.0, float((gl_VertexID & 2) << 1) - 1.0); gl_Position = vec4(p, 0.0, 1.0); }`;
const FADE_FS = `#version 300 es
precision highp float;
uniform vec4 uK;
out vec4 o;
void main() { o = uK; }`;

/** The trails' texture: the wide photograph at this many pixels. */
const TW = 2560;
const TH = 1440;
/** How long a trail's light lasts (s): moving, and in the frame held still (longer, so the still shows
 *  the lines the air takes). */
const TAU = 0.5;
const TAU_STILL = 0.8;

/** How far in front of a surface the air drawn is (m): the air among the buildings and over them. */
const GAP = 70;

/** A layer of the flow: its atlas's bytes (RGBA, frames side by side, COLS to a row), its frames, its width. */
type Field = { data: Uint8Array; frames: number; W: number };
/** An image's own bytes, read back through a texture (nothing converts them on the way). */
const bytesOf = (gl: WebGL2RenderingContext, img: HTMLImageElement) => {
	const t = gl.createTexture()!;
	const fb = gl.createFramebuffer()!;
	const was = gl.getParameter(gl.ACTIVE_TEXTURE) as number;
	const keepT = gl.getParameter(gl.TEXTURE_BINDING_2D);
	const keepF = gl.getParameter(gl.FRAMEBUFFER_BINDING);
	gl.activeTexture(gl.TEXTURE10);
	gl.bindTexture(gl.TEXTURE_2D, t);
	gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
	gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
	const out = new Uint8Array(img.naturalWidth * img.naturalHeight * 4);
	gl.readPixels(0, 0, img.naturalWidth, img.naturalHeight, gl.RGBA, gl.UNSIGNED_BYTE, out);
	gl.bindFramebuffer(gl.FRAMEBUFFER, keepF);
	gl.deleteFramebuffer(fb);
	gl.bindTexture(gl.TEXTURE_2D, keepT);
	gl.deleteTexture(t);
	gl.activeTexture(was);
	return out;
};
const loadImage = (src: string) =>
	new Promise<HTMLImageElement>((ok, no) => {
		const im = new Image();
		im.decoding = 'async';
		im.onload = () => ok(im);
		im.onerror = () => no(new Error(src));
		im.src = src;
	});

export const openH = {
	get frag() {
		return frag();
	},
	more: {} as Record<string, string>,
	own: {
		stem: 'own/open-h',
		focus: [0.5, 0.45] as [number, number],
		upright: [0.25, 0, 0.5, 1] as [number, number, number, number],
		ink: OPEN_H_INK,
		film: { box: [0, 0, 1, 1], matte: 1 }
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean, again?: () => void): Run {
		const reading = (lang: Lang): Reading => ({
			title: say.title[lang],
			rows: [
				[say.over[lang], `${pc(bayes.mid)} (${pc(bayes.lo, false)}–${pc(bayes.hi)})`],
				[say.fail[lang], pc(bayes.fail)]
			],
			chart: { kind: 'odds', cells: bayes.cells, cols: 14, cut: bayes.fail }
		});
		if (!real(gl)) return { frame() {}, reading };
		const u = U(gl, prog);
		const phone = matchMedia(UPRIGHT);
		const up = phone.matches;
		// what part of the wide photograph is on the screen
		const X0 = up ? 0.25 : 0;
		const X1 = up ? 0.75 : 1;
		const N = up ? 3000 : 10000;

		// the trails' texture, on a unit of its own
		const keepUnit = gl.getParameter(gl.ACTIVE_TEXTURE) as number;
		const tex = gl.createTexture()!;
		gl.activeTexture(gl.TEXTURE8);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		for (const [k, v] of [
			[gl.TEXTURE_MIN_FILTER, gl.LINEAR],
			[gl.TEXTURE_MAG_FILTER, gl.LINEAR],
			[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
			[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
		])
			gl.texParameteri(gl.TEXTURE_2D, k, v);
		// how far the photograph's surface is, on the next unit (filled once it has loaded)
		const ztex = gl.createTexture()!;
		gl.activeTexture(gl.TEXTURE9);
		gl.bindTexture(gl.TEXTURE_2D, ztex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 0, 255]));
		for (const [k, v] of [
			[gl.TEXTURE_MIN_FILTER, gl.NEAREST],
			[gl.TEXTURE_MAG_FILTER, gl.NEAREST],
			[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
			[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
		])
			gl.texParameteri(gl.TEXTURE_2D, k, v);
		gl.activeTexture(keepUnit);
		gl.uniform1i(u('uStroke'), 8);
		const fbo = gl.createFramebuffer()!;
		const keepFb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
		gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.bindFramebuffer(gl.FRAMEBUFFER, keepFb);

		// the programs that draw them, and fade them
		const sh = (type: number, src: string) => {
			const s = gl.createShader(type)!;
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'wind shader');
			return s;
		};
		const program = (vsrc: string, fsrc: string) => {
			const p = gl.createProgram()!;
			const vs = sh(gl.VERTEX_SHADER, vsrc);
			const fs = sh(gl.FRAGMENT_SHADER, fsrc);
			gl.attachShader(p, vs);
			gl.attachShader(p, fs);
			gl.linkProgram(p);
			gl.deleteShader(vs);
			gl.deleteShader(fs);
			return p;
		};
		const lp = program(LINE_VS, LINE_FS);
		const fp = program(FADE_VS, FADE_FS);
		gl.useProgram(lp);
		gl.uniform1i(gl.getUniformLocation(lp, 'uZ'), 9);
		gl.uniform2f(gl.getUniformLocation(lp, 'uSize'), TW, TH);
		gl.useProgram(fp);
		const uK = gl.getUniformLocation(fp, 'uK');
		gl.useProgram(prog);
		const outerVao = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
		const outerBuf = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
		const vao = gl.createVertexArray()!;
		const buf = gl.createBuffer()!;
		const emptyVao = gl.createVertexArray()!;
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
		const F = 8;
		const at = (name: string, size: number, off: number) => {
			const l = gl.getAttribLocation(lp, name);
			gl.enableVertexAttribArray(l);
			gl.vertexAttribPointer(l, size, gl.FLOAT, false, F * 4, off * 4);
		};
		at('aXY', 2, 0);
		at('aC', 4, 2);
		at('aA', 1, 6);
		at('aD', 1, 7);
		gl.bindVertexArray(outerVao);
		gl.bindBuffer(gl.ARRAY_BUFFER, outerBuf);

		// The flow, once its files have come.
		const fields: Field[] = [];
		/** How far the photograph's surface is (m), at 1280 × 720. */
		let near: Float32Array | null = null;
		/** How high the photograph's surface is there (m): the ground, a roof, a tower's face. */
		let high: Float32Array | null = null;
		let ready = false;
		let gone = false;
		Promise.all([media('own/open-h-z.png'), ...LAYERS.map((l) => media(`own/open-h-${l.end}`))].map(loadImage))
			.then(([z, ...ws]) => {
				if (gone || gl.isContextLost()) return;
				const was = gl.getParameter(gl.ACTIVE_TEXTURE) as number;
				gl.activeTexture(gl.TEXTURE9);
				gl.bindTexture(gl.TEXTURE_2D, ztex);
				gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
				gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, z);
				gl.activeTexture(was);
				const zb = bytesOf(gl, z);
				near = new Float32Array(1280 * 720);
				for (let i = 0; i < near.length; i++) near[i] = (zb[i * 4] * 256 + zb[i * 4 + 1]) / 10;
				high = new Float32Array(1280 * 720);
				for (let j = 0, i = 0; j < 720; j++) {
					const ry = -(((j + 0.5) / 720) * CAM.H - CAM.c[1]) / CAM.f;
					for (let k = 0; k < 1280; k++, i++) {
						const rx = (((k + 0.5) / 1280) * CAM.W - CAM.c[0]) / CAM.f;
						const dz = rx * CAM.R[2][0] + ry * CAM.R[2][1] - CAM.R[2][2];
						high[i] = CAM.h + (near[i] * dz) / Math.sqrt(rx * rx + ry * ry + 1);
					}
				}
				// each layer read back as it stands (its frames side by side), one at a time, so the page
				// paints between them
				const next = (li: number) => {
					if (gone || gl.isContextLost()) return;
					if (li === ws.length) {
						z.src = '';
						ready = true;
						again?.();
						return;
					}
					const img = ws[li];
					fields[li] = { data: bytesOf(gl, img), frames: LAYERS[li].frames, W: img.naturalWidth };
					img.src = '';
					setTimeout(() => next(li + 1), 0);
				};
				setTimeout(() => next(0), 0);
			})
			.catch(() => {});

		// The wind at a point of the grid (cells), a height (m) and a time (s): cells per second.
		const vel = [0, 0];
		const sample = (f: Field, ft: number, x: number, y: number, out: number[], w: number) => {
			const { NA, NB } = GRID;
			const n = f.frames;
			const tt = ((ft % n) + n) % n;
			const k0 = Math.floor(tt);
			const k1 = (k0 + 1) % n;
			const a = tt - k0;
			const i0 = Math.max(0, Math.min(NA - 2, Math.floor(x)));
			const j0 = Math.max(0, Math.min(NB - 2, Math.floor(y)));
			const fx = clamp(x - i0);
			const fy = clamp(y - j0);
			const d = f.data;
			const W4 = f.W * 4;
			const b0 = ((Math.floor(k0 / COLS) * NB + j0) * f.W + (k0 % COLS) * NA + i0) * 4;
			const b1 = ((Math.floor(k1 / COLS) * NB + j0) * f.W + (k1 % COLS) * NA + i0) * 4;
			const r = W4;
			const w00 = (1 - fx) * (1 - fy);
			const w10 = fx * (1 - fy);
			const w01 = (1 - fx) * fy;
			const w11 = fx * fy;
			for (let c = 0; c < 2; c++) {
				const v0 = d[b0 + c] * w00 + d[b0 + c + 4] * w10 + d[b0 + c + r] * w01 + d[b0 + c + r + 4] * w11;
				const v1 = d[b1 + c] * w00 + d[b1 + c + 4] * w10 + d[b1 + c + r] * w01 + d[b1 + c + r + 4] * w11;
				out[c] += w * ((v0 + (v1 - v0) * a - 128) / 40);
			}
		};
		const wind = (x: number, y: number, z: number, t: number) => {
			vel[0] = vel[1] = 0;
			const ft = t * FPS;
			// between the two heights it lies between
			const L = LAYERS;
			let a = 2;
			let b = 2;
			let w = 0;
			if (z <= L[0].z) a = b = 0;
			else if (z <= L[1].z) (a = 0), (b = 1), (w = (z - L[0].z) / (L[1].z - L[0].z));
			else if (z <= L[2].z) (a = 1), (b = 2), (w = (z - L[1].z) / (L[2].z - L[1].z));
			const fa = fields[a];
			const fb = fields[b];
			sample(fa, (ft * fa.frames) / 64, x, y, vel, 1 - w);
			if (w > 0) sample(fb, (ft * fb.frames) / 64, x, y, vel, w);
			vel[0] *= SPEED;
			vel[1] *= SPEED;
		};
		const solid = (x: number, y: number, z: number) => {
			const i = Math.round(x);
			const j = Math.round(y);
			if (i < 0 || j < 0 || i >= GRID.NA || j >= GRID.NB) return true;
			// the buildings' heights: the blue of the lowest layer's first frame (m / 2)
			const f = fields[0];
			return f !== undefined && f.data[(j * f.W + i) * 4 + 2] * 2 > z;
		};
		// A point of the grid and a height to the photograph (0..1) and its distance from the camera (m).
		const pt = [0, 0, 0];
		const { R } = CAM;
		const project = (x: number, y: number, z: number) => {
			const A = GRID.A0 + (x + 0.5) * GRID.cell;
			const B = GRID.B0 + (y + 0.5) * GRID.cell;
			const X = A * GRID.w[0] + B * GRID.b[0];
			const Y = A * GRID.w[1] + B * GRID.b[1];
			const Z = z - CAM.h;
			const cx = X * R[0][0] + Y * R[1][0] + Z * R[2][0];
			const cy = X * R[0][1] + Y * R[1][1] + Z * R[2][1];
			const cz = X * R[0][2] + Y * R[1][2] + Z * R[2][2];
			pt[0] = (CAM.c[0] + (CAM.f * cx) / -cz) / CAM.W;
			pt[1] = (CAM.c[1] - (CAM.f * cy) / -cz) / CAM.H;
			pt[2] = Math.sqrt(cx * cx + cy * cy + cz * cz);
		};

		/** How far in front of the photograph's surface a point of it this far away is (m; below 0, behind). */
		const gap = (u: number, v: number, dist: number) => {
			if (!near || u < 0 || v < 0 || u >= 1 || v >= 1) return -1e9;
			const z = near[Math.floor(v * 720) * 1280 + Math.floor(u * 1280)];
			return z * 1.01 - dist;
		};
		/** How far the surface behind a point of the photograph stands above air this high (m; below 0, under it). */
		const over = (u: number, v: number, z: number) => {
			if (!high || u < 0 || v < 0 || u >= 1 || v >= 1) return 0;
			return high[Math.floor(v * 720) * 1280 + Math.floor(u * 1280)] - z;
		};
		// A point of the photograph and a height to the grid (the ray through it, where it is that high).
		const hit = [0, 0, 0];
		const unproject = (u: number, v: number, z: number) => {
			const rx = (u * CAM.W - CAM.c[0]) / CAM.f;
			const ry = -(v * CAM.H - CAM.c[1]) / CAM.f;
			const dx = rx * R[0][0] + ry * R[0][1] - R[0][2];
			const dy = rx * R[1][0] + ry * R[1][1] - R[1][2];
			const dz = rx * R[2][0] + ry * R[2][1] - R[2][2];
			const s = (z - CAM.h) / dz;
			const X = s * dx;
			const Y = s * dy;
			hit[0] = (X * GRID.w[0] + Y * GRID.w[1] - GRID.A0) / GRID.cell - 0.5;
			hit[1] = (X * GRID.b[0] + Y * GRID.b[1] - GRID.B0) / GRID.cell - 0.5;
			hit[2] = s * Math.sqrt(dx * dx + dy * dy + dz * dz);
		};

		// The air: each bit of it at a point of the grid and a height, for a life.
		let r = rng(52027);
		const px = new Float32Array(N);
		const py = new Float32Array(N);
		const pz = new Float32Array(N);
		const age = new Float32Array(N);
		const life = new Float32Array(N);
		// where it was on the photograph a step ago, and how far
		const sx = new Float32Array(N);
		const sy = new Float32Array(N);
		const sd = new Float32Array(N);
		// how long it has been out of sight behind a building (s)
		const hid = new Float32Array(N);
		const born = (i: number) => {
			for (let tries = 0; tries < 24; tries++) {
				// anywhere on the screen alike, low: most where people walk, the rest up to the lower roofs;
				// only where the photograph shows it (not inside or behind a building)
				const u = X0 + r() * (X1 - X0);
				const v = r();
				const z = r() < 0.7 ? 2 + 10 * r() : 12 + 14 * r();
				unproject(u, v, z);
				const x = hit[0];
				const y = hit[1];
				if (x < 2 || y < 2 || x > GRID.NA - 3 || y > GRID.NB - 3 || solid(x, y, z)) continue;
				project(x, y, z);
				// the air near the city's surfaces (streets, roofs, walls), not the open air in front of the camera
				const g = gap(pt[0], pt[1], pt[2]);
				if (g < -2 || g > GAP) continue;
				// seen against the ground or a lower roof, never against a wall that stands above it
				if (over(pt[0], pt[1], z) > 2) continue;
				px[i] = x;
				py[i] = y;
				pz[i] = z;
				sx[i] = pt[0];
				sy[i] = pt[1];
				sd[i] = pt[2];
				age[i] = 0;
				hid[i] = 0;
				life[i] = 2.2 + 3.5 * r();
				return;
			}
			life[i] = 0;
			age[i] = 1;
		};

		let data = new Float32Array(N * 6 * F);
		/** One step of the air, writing a short segment for each bit of it: from where it was to where it is. */
		const step = (t: number, h: number, width: number) => {
			let m = 0;
			const d = data;
			for (let i = 0; i < N; i++) {
				if (age[i] >= life[i]) {
					born(i);
					continue;
				}
				age[i] += h;
				wind(px[i], py[i], pz[i], t);
				const vx = vel[0];
				const vy = vel[1];
				// midpoint: the eddies' curves are kept
				wind(px[i] + 0.5 * h * vx, py[i] + 0.5 * h * vy, pz[i], t + 0.5 * h);
				const nx = px[i] + h * vel[0];
				const ny = py[i] + h * vel[1];
				if (solid(nx, ny, pz[i])) {
					age[i] = life[i];
					continue;
				}
				px[i] = nx;
				py[i] = ny;
				project(nx, ny, pz[i]);
				const x1 = pt[0];
				const y1 = pt[1];
				const dist = pt[2];
				const x0 = sx[i];
				const y0 = sy[i];
				sx[i] = x1;
				sy[i] = y1;
				sd[i] = dist;
				if (x1 < X0 - 0.03 || x1 > X1 + 0.03 || y1 < -0.03 || y1 > 1.03) {
					age[i] = life[i];
					continue;
				}
				// gone behind a building for a while: it is spent there, and starts again where it shows
				const g = gap(x1, y1, dist);
				hid[i] = g >= -2 ? 0 : hid[i] + h;
				if (hid[i] > 0.4 || g > GAP * 1.6) {
					age[i] = life[i];
					continue;
				}
				// its brightness: how fast it goes against the wind upstream; it comes and goes with its life
				const s = clamp(Math.hypot(vel[0], vel[1]) / SPEED / 1.4);
				const life01 = age[i] / life[i];
				const fade = Math.min(1, life01 * 6, (1 - life01) * 4);
				// passing in front of a wall higher than it is, it goes, so no trail is drawn over a face
				const wall = 1 - clamp((over(x1, y1, pz[i]) - 2) / 8);
				const a = wall * fade * (0.15 + 0.85 * Math.pow(s, 1.3));
				if (a < 0.01) continue;
				let dx = (x1 - x0) * TW;
				let dy = (y1 - y0) * TH;
				const len = Math.hypot(dx, dy);
				if (len < 1e-3) continue;
				dx /= len;
				dy /= len;
				// nearer, wider; never under a pixel and a half of the texture
				const hw = Math.max(1.5, width * Math.min(1.25, 560 / dist)) / 2 + 0.75;
				const ox = (-dy * hw) / TW;
				const oy = (dx * hw) / TH;
				const cr = (SLOW[0] + (FAST[0] - SLOW[0]) * s) * a;
				const cg = (SLOW[1] + (FAST[1] - SLOW[1]) * s) * a;
				const cb = (SLOW[2] + (FAST[2] - SLOW[2]) * s) * a;
				const put = (x: number, y: number, side: number) => {
					d[m] = x;
					d[m + 1] = y;
					d[m + 2] = cr;
					d[m + 3] = cg;
					d[m + 4] = cb;
					d[m + 5] = a;
					d[m + 6] = side;
					d[m + 7] = dist;
					m += F;
				};
				put(x0 - ox, y0 - oy, -1);
				put(x0 + ox, y0 + oy, 1);
				put(x1 - ox, y1 - oy, -1);
				put(x0 + ox, y0 + oy, 1);
				put(x1 + ox, y1 + oy, 1);
				put(x1 - ox, y1 - oy, -1);
			}
			return m / F;
		};

		/** Draw a step's segments over the trails, after fading what is there by `keep`. */
		const paint = (count: number, keep: number) => {
			gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
			gl.viewport(0, 0, TW, TH);
			gl.enable(gl.BLEND);
			// fade: multiply what is there, then take off a last step so nothing lingers at a trace
			gl.useProgram(fp);
			gl.bindVertexArray(emptyVao);
			gl.blendFunc(gl.ZERO, gl.SRC_ALPHA);
			gl.uniform4f(uK, 0, 0, 0, keep);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT);
			gl.blendFunc(gl.ONE, gl.ONE);
			const e = 1.01 / 255;
			gl.uniform4f(uK, e, e, e, e);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.blendEquation(gl.FUNC_ADD);
			if (count > 0) {
				gl.useProgram(lp);
				gl.bindVertexArray(vao);
				gl.bindBuffer(gl.ARRAY_BUFFER, buf);
				gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW, 0, count * F);
				gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
				gl.drawArrays(gl.TRIANGLES, 0, count);
			}
			gl.disable(gl.BLEND);
		};

		/** Line width at a distance of 560 m (the nearest towers), in the texture's pixels: about 1.1 CSS
		 *  pixels at the size the photograph is shown (on a phone held upright, 1.6). */
		const widthNow = () => {
			const cv = gl.canvas as HTMLCanvasElement;
			const cssW = cv.clientWidth || cv.width;
			const mw = up ? 0.5 : 1;
			const ac = cv.width / cv.height;
			const ai = (16 / 9) * mw;
			const zw = ac > ai ? 1 : ac / ai;
			return (up ? 0.9 : 1.15) * ((TW * zw * mw) / cssW);
		};

		let clock = -1;
		let stillDone = false;
		const STEP = 1 / 60;
		/** Start the air over (the same every time) and run it `secs`, laying its trails as it goes. */
		const from = (t: number, secs: number, tau: number, width: number) => {
			r = rng(52027);
			for (let i = 0; i < N; i++) {
				born(i);
				// spread their ages, so they do not all come and go together
				age[i] = r() * life[i];
			}
			gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
			gl.clearColor(0, 0, 0, 0);
			gl.clear(gl.COLOR_BUFFER_BIT);
			const keep = Math.exp(-STEP / tau);
			for (let s = 0; s < secs; s += STEP) paint(step(t - secs + s, STEP, width), keep);
		};

		const HELD = 6;
		return {
			frame(t, dt) {
				if (!ready) return;
				const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
				const ov = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
				const ob = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
				const width = widthNow();
				if (dt === 0) {
					// held still: the lines the air takes, as they stand
					if (!stillDone) {
						from(HELD, 2.6, TAU_STILL, width);
						stillDone = true;
						clock = -1;
					}
				} else {
					stillDone = false;
					if (clock < 0) {
						// begin with the trails already laid (none come in from nothing)
						clock = shown ? HELD : 0;
						from(clock, 1.2, TAU, width);
					}
					const h = Math.min(dt, 1 / 20);
					const n = Math.max(1, Math.round(h / STEP));
					for (let k = 0; k < n; k++) {
						clock += h / n;
						paint(step(clock, h / n, width), Math.exp(-h / n / TAU));
					}
				}
				const cv = gl.canvas as HTMLCanvasElement;
				gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
				gl.viewport(0, 0, cv.width, cv.height);
				gl.useProgram(prog);
				gl.bindVertexArray(ov);
				gl.bindBuffer(gl.ARRAY_BUFFER, ob);
			},
			reading,
			dispose() {
				gone = true;
				gl.deleteTexture(tex);
				gl.deleteTexture(ztex);
				gl.deleteFramebuffer(fbo);
				gl.deleteProgram(lp);
				gl.deleteProgram(fp);
				gl.deleteBuffer(buf);
				gl.deleteVertexArray(vao);
				gl.deleteVertexArray(emptyVao);
			}
		};
	}
};

const say = {
	title: { en: 'Wind on the walk between the towers', ko: '탑 사이 보행로의 바람' },
	over: { en: 'Hours over 5 m/s', ko: '5 m/s를 넘는 시간' },
	fail: { en: 'Chance it fails the comfort criterion', ko: '쾌적 기준을 넘을 확률' }
};
const pc = (v: number, unit = true) => `${Math.round(v * 100)}${unit ? '%' : ''}`;

/** What the frame shows, for those who cannot see it. */
export const openHAlt = {
	en: 'A few blocks of a city at golden hour seen from a little above: apartment slabs, low buildings and office towers, with streets and trees between them. Thousands of fine pale trails of air run between the buildings, brighter where the wind is faster, quickening round the towers and turning in eddies behind them, and passing out of sight behind the buildings.',
	ko: '해 질 녘 황금빛 속에 조금 위에서 내려다본 도시의 몇 블록 — 아파트 동, 낮은 건물, 업무용 탑과 그 사이의 길과 나무. 수천 개의 옅고 고운 공기의 결이 건물 사이를 흐르며, 바람이 빠른 곳일수록 밝고, 탑 둘레에서 빨라지고 탑 뒤에서 소용돌이치며, 건물 뒤로 지나갈 때는 가려진다.'
};
