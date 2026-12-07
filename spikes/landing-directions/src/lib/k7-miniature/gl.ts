/** One full-screen pass that shows the model through a moving camera and decides, pixel by pixel,
 *  whether the light there is on. Both photographs lie on each other exactly, so the picture
 *  never shifts when a light comes on; only the light changes. */
import { PAPER, type Plate } from './plate.js';
import type { Cam } from './script.js';

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform sampler2D uLit;
uniform sampler2D uUnlit;
uniform vec2 uRes;    // drawing buffer, px
uniform vec2 uPlate;  // plate, plate px
uniform vec3 uCam;    // centre (plate px), buffer px per plate px
uniform vec3 uAxis;   // normal of the light line, its softness
uniform vec4 uSurf;   // top edge of the cut ground
uniform vec3 uBg;
uniform float uFront;
uniform float uTime;
uniform vec3 uVeil;   // paper drawn over the top of the screen: from, to (fractions of its height), strength

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}
float vnoise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
	           mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
	vec2 frag = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
	vec2 p = (frag - 0.5 * uRes) / uCam.z + uCam.xy;
	vec2 uv = p / uPlate;
	vec3 lit = texture2D(uLit, uv).rgb;
	vec3 unlit = texture2D(uUnlit, uv).rgb;
	vec3 glow = max(lit - unlit, 0.0);
	float g = max(glow.r, max(glow.g, glow.b));

	// the line the lights come on along: straight, with a little give so it does not read as a wipe
	float c = dot(p, uAxis.xy) + (vnoise(p / 120.0) - 0.5) * uAxis.z;
	float on = 1.0 - smoothstep(uFront - uAxis.z, uFront + uAxis.z, c);
	vec3 col = mix(unlit, lit, on);

	// a light that has just come on burns a little brighter
	float fresh = exp(-pow((c - uFront) / (uAxis.z * 1.7), 2.0));
	col += glow * fresh * 0.5;

	// below ground: heat moving along the tubes
	float ys = uSurf.y + (p.x < uSurf.x ? uSurf.z : uSurf.w) * (p.x - uSurf.x);
	float below = smoothstep(0.0, 30.0, p.y - ys);
	float tube = smoothstep(0.22, 0.55, g) * below;
	float ph = p.y / 250.0 - uTime * 0.4 + p.x * 0.0127;
	float pulse = pow(0.5 + 0.5 * sin(6.2831853 * ph), 10.0);
	col += vec3(1.0, 0.78, 0.46) * tube * pulse * 0.4 * on;

	// above ground: rooms breathe, barely
	col += glow * (1.0 - below) * on * 0.04 * sin(uTime * 0.9 + p.x * 0.0031);

	// beyond the photograph there is only paper
	vec2 m = min(uv, 1.0 - uv) * uPlate;
	float inside = smoothstep(0.0, 24.0, min(m.x, m.y));
	col = mix(uBg, col, inside);

	// on a tall screen the words stand on clear paper: the picture dissolves into it above them
	col = mix(col, uBg, uVeil.z * (1.0 - smoothstep(uVeil.x, uVeil.y, frag.y / uRes.y)));
	gl_FragColor = vec4(col, 1.0);
}
`;

export interface Renderer {
	/** hand over both photographs of a plate */
	setPlate(plate: Plate, lit: TexImageSource, unlit: TexImageSource): void;
	/** size of the canvas in CSS px, and device px per CSS px */
	resize(w: number, h: number, dpr: number): void;
	/** the colour of the paper as this browser decodes it from the photograph */
	setPaper(r: number, g: number, b: number): void;
	draw(cam: Cam, front: number, time: number, veil: number): void;
	dispose(): void;
}

/** `null` when the browser gives no WebGL context; the page then shows its still composition. */
export function createRenderer(canvas: HTMLCanvasElement): Renderer | null {
	const opts: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
	const gl2 = canvas.getContext('webgl2', opts) as WebGL2RenderingContext | null;
	const gl = (gl2 ?? canvas.getContext('webgl', opts)) as WebGLRenderingContext | null;
	if (!gl) return null;

	const compile = (type: number, src: string) => {
		const sh = gl.createShader(type)!;
		gl.shaderSource(sh, src);
		gl.compileShader(sh);
		return sh;
	};
	const vs = compile(gl.VERTEX_SHADER, VERT);
	const fs = compile(gl.FRAGMENT_SHADER, FRAG);
	const prog = gl.createProgram()!;
	gl.attachShader(prog, vs);
	gl.attachShader(prog, fs);
	gl.linkProgram(prog);
	if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
	gl.useProgram(prog);

	const quad = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, quad);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	const aPos = gl.getAttribLocation(prog, 'aPos');
	gl.enableVertexAttribArray(aPos);
	gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

	const u = (name: string) => gl.getUniformLocation(prog, name);
	const loc = {
		lit: u('uLit'),
		unlit: u('uUnlit'),
		res: u('uRes'),
		plate: u('uPlate'),
		cam: u('uCam'),
		axis: u('uAxis'),
		surf: u('uSurf'),
		bg: u('uBg'),
		front: u('uFront'),
		time: u('uTime'),
		veil: u('uVeil')
	};
	gl.uniform1i(loc.lit, 0);
	gl.uniform1i(loc.unlit, 1);
	gl.uniform3f(loc.bg, PAPER[0] / 255, PAPER[1] / 255, PAPER[2] / 255);

	const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
	const textures: WebGLTexture[] = [];
	const upload = (unit: number, img: TexImageSource) => {
		const tex = textures[unit] ?? (textures[unit] = gl.createTexture()!);
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		if (gl2) {
			// the model is drawn smaller than the photograph on arrival: mip levels keep its fine
			// railings and mullions from shimmering while the camera moves
			gl.generateMipmap(gl.TEXTURE_2D);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
			if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
		} else {
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		}
	};

	let ratio = 1;
	return {
		setPlate(plate, lit, unlit) {
			upload(0, lit);
			upload(1, unlit);
			gl.uniform2f(loc.plate, plate.w, plate.h);
			gl.uniform3f(loc.axis, plate.axis[0], plate.axis[1], plate.soft);
			gl.uniform4f(loc.surf, plate.surface[0], plate.surface[1], plate.surface[2], plate.surface[3]);
		},
		resize(w, h, dpr) {
			ratio = dpr;
			const bw = Math.max(1, Math.round(w * dpr));
			const bh = Math.max(1, Math.round(h * dpr));
			if (canvas.width !== bw || canvas.height !== bh) {
				canvas.width = bw;
				canvas.height = bh;
			}
			gl.viewport(0, 0, bw, bh);
			gl.uniform2f(loc.res, bw, bh);
		},
		setPaper(r, g, b) {
			gl.uniform3f(loc.bg, r / 255, g / 255, b / 255);
		},
		draw(cam, front, time, veil) {
			gl.uniform3f(loc.veil, 0.26, 0.44, veil);
			gl.uniform3f(loc.cam, cam.cx, cam.cy, cam.s * ratio);
			gl.uniform1f(loc.front, front);
			gl.uniform1f(loc.time, time);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		dispose() {
			for (const t of textures) gl.deleteTexture(t);
			gl.deleteBuffer(quad);
			gl.deleteProgram(prog);
			gl.deleteShader(vs);
			gl.deleteShader(fs);
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}
