// Draws the field as a material, not as a chart. The grid of values goes to the GPU as one small
// float texture. The fragment shader reads it smoothly and treats the value as the height of a
// glossy, faintly glowing body lit from the upper left: the height is cut into fine terraces, so
// what would be level lines on a chart are grooves that catch the light on one wall and fall into
// shade on the other. A grain runs along the grooves (or along the flow where there is one), the
// body spills a little of its colour onto the ground around it, and where a solution is unsure
// the cut and the gloss give way to a drifting haze.

import type { Glyph, Layout, Stage } from './types.js';
import { mulberry32 } from './types.js';
import type { Front, Look } from './scenes.js';

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uField;   // value, flow x, flow y, haze
uniform sampler2D uNoise;
uniform vec2 uRes;          // CSS px
uniform vec2 uGrid;         // cells
uniform float uH;           // CSS px per cell
uniform float uDpr;
uniform float uTime;
uniform float uPortrait;
uniform float uFoot;        // px kept clear at the bottom
uniform float uHead;        // px kept clear under the header
uniform vec4 uBody[2];      // outgoing, incoming: centre and radii, px
uniform vec4 uSide[2];      // t0, t1, dim, gain
uniform vec3 uPos[6];       // body colours above zero: three outgoing, three incoming
uniform vec3 uNeg[6];
uniform vec3 uLit[4];       // groove light: outgoing above/below, incoming above/below
uniform vec4 uCut[2];       // grooves, depth, gloss, glow
uniform vec4 uFront;        // mode (0 blend, 1 line, 2 round), then direction or centre
uniform vec3 uFrontAt;      // how far the transition is, softness, span or farthest distance
uniform vec4 uPulse;        // a ring of light: centre (px), radius (px), strength
out vec4 o;

const vec3 GROUND = vec3(0.039, 0.047, 0.066);

vec4 cubic(float v) {
	vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
	vec4 s = n * n * n;
	float x = s.x;
	float y = s.y - 4.0 * s.x;
	float z = s.z - 4.0 * s.y + 6.0 * s.x;
	float w = 6.0 - x - y - z;
	return vec4(x, y, z, w) / 6.0;
}

// Bicubic B-spline read of the grid (g in cells).
vec4 smoothRead(vec2 g) {
	vec2 tc = g - 0.5;
	vec2 f = fract(tc);
	tc -= f;
	vec4 xc = cubic(f.x);
	vec4 yc = cubic(f.y);
	vec4 c = tc.xxyy + vec2(-0.5, 1.5).xyxy;
	vec4 s = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
	vec4 off = (c + vec4(xc.yw, yc.yw) / s) / uGrid.xxyy;
	vec4 s0 = texture(uField, off.xz);
	vec4 s1 = texture(uField, off.yz);
	vec4 s2 = texture(uField, off.xw);
	vec4 s3 = texture(uField, off.yw);
	float sx = s.x / (s.x + s.y);
	float sy = s.z / (s.z + s.w);
	return mix(mix(s3, s2, sx), mix(s1, s0, sx), sy);
}

float stage(vec2 p, vec4 body, vec4 side) {
	float t = uPortrait > 0.5 ? p.y : p.x;
	float s = side.z + (1.0 - side.z) * smoothstep(side.x, side.y, t);
	vec2 q = (p - body.xy) / body.zw;
	return s * (1.0 - smoothstep(0.5, 1.0, dot(q, q))) * side.w;
}

// How far the incoming scene has taken over here.
float takenAt(vec2 p) {
	float w = uFrontAt.x;
	if (uFront.x < 0.5) return w * w * (3.0 - 2.0 * w);
	float ord;
	if (uFront.x < 1.5) ord = dot(p - 0.5 * uRes, uFront.yz) / uFrontAt.z + 0.5;
	else ord = length(p - uFront.yz) / uFrontAt.z;
	return smoothstep(0.0, 1.0, (w * (1.0 + uFrontAt.y) - ord) / uFrontAt.y);
}

vec3 ramp(vec3 lo, vec3 mid, vec3 hi, float a) {
	vec3 c = mix(GROUND, lo, smoothstep(0.0, 0.2, a));
	c = mix(c, mid, smoothstep(0.14, 0.58, a));
	return mix(c, hi, smoothstep(0.5, 1.08, a));
}

const int TAPS = 7;
// Grain smeared along a direction, slid along it by ph.
float grain(vec2 p, vec2 dir, vec2 slide, float ph) {
	float acc = 0.0;
	float ws = 0.0;
	vec2 base = p - slide * ph;
	for (int k = -TAPS; k <= TAPS; k++) {
		float fk = float(k) / float(TAPS);
		float w = 1.0 - fk * fk;
		acc += w * texture(uNoise, (base + dir * (float(k) * 3.0)) / 270.0).r;
		ws += w;
	}
	return acc / ws;
}

void main() {
	vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
	vec2 g = p / uH;
	vec4 s = smoothRead(g);
	float u = takenAt(p);

	float open = mix(stage(p, uBody[0], uSide[0]), stage(p, uBody[1], uSide[1]), u);
	open *= smoothstep(uHead * 0.8, uHead * 2.3, p.y);
	open *= 1.0 - step(0.5, uFoot) * smoothstep(uRes.y - uFoot - 70.0, uRes.y - uFoot, p.y);

	vec4 cut = mix(uCut[0], uCut[1], u);
	float haze = clamp(s.a, 0.0, 1.0);
	float v = s.r * open;
	float mag = abs(v);
	// Past 0.8 the value is eased towards a ceiling instead of being cut off.
	float a = mag < 0.8 ? mag : 0.8 + 0.5 * (1.0 - exp(-(mag - 0.8) / 0.5));

	// The body's colours, and its light.
	vec3 lo = v >= 0.0 ? mix(uPos[0], uPos[3], u) : mix(uNeg[0], uNeg[3], u);
	vec3 mid = v >= 0.0 ? mix(uPos[1], uPos[4], u) : mix(uNeg[1], uNeg[4], u);
	vec3 hi = v >= 0.0 ? mix(uPos[2], uPos[5], u) : mix(uNeg[2], uNeg[5], u);
	vec3 lit = v >= 0.0 ? mix(uLit[0], uLit[2], u) : mix(uLit[1], uLit[3], u);

	// Slope of the field, from reads one cell apart: which way the grooves and the grain run.
	vec2 e = vec2(0.75, 0.0);
	float gx = texture(uField, (g + e.xy) / uGrid).r - texture(uField, (g - e.xy) / uGrid).r;
	float gy = texture(uField, (g + e.yx) / uGrid).r - texture(uField, (g - e.yx) / uGrid).r;
	vec2 slope = vec2(gx, gy) / 1.5;
	vec2 along = vec2(-slope.y, slope.x);
	float steep = length(along);
	vec2 unit = steep > 1e-5 ? along / steep : vec2(1.0, 0.0);
	vec2 vel = s.gb;
	vec2 run = unit * min(1.0, steep * 40.0) + vel * 4.0;
	float rl = length(run);
	vec2 dir = rl > 1e-4 ? run / rl : vec2(1.0, 0.0);
	vec2 slide = dir * (16.0 + 30.0 * min(1.0, length(vel)));

	float ph = fract(uTime * 0.17);
	float w1 = 1.0 - abs(2.0 * ph - 1.0);
	float g1 = grain(p, dir, slide, ph);
	float g2 = grain(p + 91.7, dir, slide, fract(ph + 0.5));
	float fib = ((g1 - 0.5) * w1 + (g2 - 0.5) * (1.0 - w1)) / sqrt(w1 * w1 + (1.0 - w1) * (1.0 - w1));
	fib = clamp(fib * 7.0, -1.0, 1.0);

	// A soft read of the neighbourhood: what the body spills onto the ground, and what haze shows.
	float around = 0.0;
	for (int k = 0; k < 6; k++) {
		float th = 1.0472 * float(k) + 0.3;
		around += abs(texture(uField, (g + 4.5 * vec2(cos(th), sin(th))) / uGrid).r);
	}
	around = around / 6.0 * open;

	// Height: both signs stand up from the ground. Its slope on screen gives the surface normal.
	vec2 dh = vec2(dFdx(a), dFdy(a)) * uDpr;
	float tilt = length(dh);
	vec2 up = tilt > 1e-6 ? dh / tilt : vec2(0.0);

	// Terraces cut into the height, creeping slowly downhill.
	float lv = a * cut.x + uTime * 0.36;
	float fw = max(fwidth(a * cut.x), 1e-4);
	// Too tight for the screen, or on a plateau where they would only trace the noise: no cut.
	float fine = (1.0 - smoothstep(0.2, 0.55, fw)) * smoothstep(0.003, 0.02, fw);
	float crisp = (1.0 - haze) * (1.0 - haze);
	float depth = cut.y * fine * crisp * (0.72 + 0.42 * fib);
	float wave = sin(6.2832 * lv);
	float crest = smoothstep(0.55, 1.0, wave);

	// Normal: the broad form, plus each terrace's own wall.
	vec2 lean = dh * 46.0 + up * cos(6.2832 * lv) * 0.85 * depth;
	lean += dir.yx * vec2(-1.0, 1.0) * fib * 0.1 * smoothstep(0.03, 0.25, a) * crisp;
	vec3 n = normalize(vec3(-lean, 1.0));
	const vec3 L = vec3(-0.5145, -0.6379, 0.5728);
	const vec3 HV = vec3(-0.2901, -0.3597, 0.8868);
	float lambert = dot(n, L);
	float shade = 0.5 + 0.86 * lambert;
	float spec = pow(max(dot(n, HV), 0.0), 34.0);

	float body = smoothstep(0.02, 0.3, a);
	vec3 col = ramp(lo, mid, hi, a);
	col *= mix(1.0, clamp(shade, 0.2, 1.7), body * (0.35 + 0.65 * crisp));
	col *= 1.0 + 0.16 * fib * body * crisp;
	// Gloss, and the thin line of light each crest carries.
	col += lit * spec * cut.z * body * crisp * (0.22 + 0.5 * a);
	col += lit * crest * depth * body * (0.05 + 0.2 * a) * (0.55 + 0.9 * max(lambert, 0.0));
	// Cores glow a little past the body colour.
	col += lit * smoothstep(0.9, 1.3, a) * 0.16;

	// Haze: the same colours without the cut, drifting.
	float drift = texture(uNoise, p / 620.0 + vec2(uTime * 0.011, -uTime * 0.007)).r;
	drift = 0.5 * drift + 0.5 * texture(uNoise, p / 300.0 - vec2(uTime * 0.016, uTime * 0.009)).r;
	vec3 mist = mix(lo, mid, 0.5) * (0.35 + 1.1 * around) * (0.7 + 0.7 * drift);
	col = mix(col, mist * open * open, haze * (0.55 + 0.35 * (1.0 - body)));

	col = mix(GROUND, col, smoothstep(0.0, 0.05, a + haze * open * 0.3));

	// Colour spilled on the ground around the body.
	vec3 spill = mix(lo, mid, 0.6);
	col += spill * around * around * cut.w * (1.0 - 0.75 * body) * 0.9;

	// A ring of light passing over.
	float ring = exp(-pow((length(p - uPulse.xy) - uPulse.z) / 34.0, 2.0)) * uPulse.w;
	col += lit * ring * (0.05 + 0.5 * body) * open;

	// The front itself carries a thin light.
	float edge = u * (1.0 - u) * 4.0;
	col += lit * edge * edge * 0.12 * body * step(0.5, uFront.x);

	// Break up banding in the dark steps.
	float nz = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
	col += (nz - 0.5) / 255.0;
	o = vec4(col, 1.0);
}`;

export type Shot = {
	time: number;
	/** Outgoing and incoming scene. */
	stages: [Stage, Stage];
	looks: [Look, Look];
	front: Front;
	/** How far the incoming scene has come (0–1). */
	w: number;
	foot: number;
	head: number;
	pulse: { x: number; y: number; r: number; a: number };
};

export class Renderer {
	private gl: WebGL2RenderingContext;
	private program: WebGLProgram;
	private field: WebGLTexture;
	private noise: WebGLTexture;
	private uniforms: Record<string, WebGLUniformLocation | null> = {};
	private ctx: CanvasRenderingContext2D;
	private L!: Layout;
	private dpr = 1;
	lost = false;

	constructor(
		private canvas: HTMLCanvasElement,
		private marks: HTMLCanvasElement
	) {
		const gl = canvas.getContext('webgl2', {
			alpha: false,
			antialias: false,
			depth: false,
			stencil: false,
			powerPreference: 'high-performance'
		});
		const ctx = marks.getContext('2d');
		if (!gl || !ctx) throw new Error('no context');
		this.gl = gl;
		this.ctx = ctx;
		const compile = (type: number, src: string) => {
			const sh = gl.createShader(type)!;
			gl.shaderSource(sh, src);
			gl.compileShader(sh);
			if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
			return sh;
		};
		const program = (this.program = gl.createProgram()!);
		gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
		gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
		gl.bindAttribLocation(program, 0, 'aPos');
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'link');
		gl.useProgram(program);
		for (const name of [
			'uField',
			'uNoise',
			'uRes',
			'uGrid',
			'uH',
			'uDpr',
			'uTime',
			'uPortrait',
			'uFoot',
			'uHead',
			'uBody',
			'uSide',
			'uPos',
			'uNeg',
			'uLit',
			'uCut',
			'uFront',
			'uFrontAt',
			'uPulse'
		]) {
			this.uniforms[name] = gl.getUniformLocation(program, name);
		}
		const quad = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, quad);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

		this.field = gl.createTexture()!;
		this.noise = gl.createTexture()!;
		const rand = mulberry32(5);
		const size = 256;
		const px = new Uint8Array(size * size);
		for (let i = 0; i < px.length; i++) px[i] = Math.floor(rand() * 256);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, this.noise);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, size, size, 0, gl.RED, gl.UNSIGNED_BYTE, px);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
		gl.uniform1i(this.uniforms.uField, 0);
		gl.uniform1i(this.uniforms.uNoise, 1);
		canvas.addEventListener('webglcontextlost', (event) => {
			event.preventDefault();
			this.lost = true;
		});
	}

	resize(L: Layout, dpr: number) {
		const { gl, canvas, marks } = this;
		this.L = L;
		this.dpr = dpr;
		for (const c of [canvas, marks]) {
			c.width = Math.round(L.W * dpr);
			c.height = Math.round(L.H * dpr);
		}
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, this.field);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, L.nx, L.ny, 0, gl.RGBA, gl.FLOAT, null);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	}

	draw(data: Float32Array, glyphs: Glyph[], scene: number[], shot: Shot) {
		const { gl, L, dpr, uniforms: u } = this;
		if (this.lost) return;
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, this.field);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, L.nx, L.ny, gl.RGBA, gl.FLOAT, data);
		gl.uniform2f(u.uRes, L.W, L.H);
		gl.uniform2f(u.uGrid, L.nx, L.ny);
		gl.uniform1f(u.uH, L.h);
		gl.uniform1f(u.uDpr, dpr);
		gl.uniform1f(u.uTime, shot.time);
		gl.uniform1f(u.uPortrait, L.portrait ? 1 : 0);
		gl.uniform1f(u.uFoot, shot.foot);
		gl.uniform1f(u.uHead, shot.head);
		const [sa, sb] = shot.stages;
		gl.uniform4fv(u.uBody, [sa.cx, sa.cy, sa.rx, sa.ry, sb.cx, sb.cy, sb.rx, sb.ry]);
		gl.uniform4fv(u.uSide, [sa.t0, sa.t1, sa.dim, sa.gain, sb.t0, sb.t1, sb.dim, sb.gain]);
		const [la, lb] = shot.looks;
		gl.uniform3fv(u.uPos, [...la.pos.flat(), ...lb.pos.flat()]);
		gl.uniform3fv(u.uNeg, [...la.neg.flat(), ...lb.neg.flat()]);
		gl.uniform3fv(u.uLit, [...la.litPos, ...la.litNeg, ...lb.litPos, ...lb.litNeg]);
		const scale = L.portrait ? 0.8 : 1;
		gl.uniform4fv(u.uCut, [
			la.grooves * scale,
			la.cut,
			la.gloss,
			la.glow,
			lb.grooves * scale,
			lb.cut,
			lb.gloss,
			lb.glow
		]);
		const f = shot.front;
		if (f.mode === 'line') {
			const n = Math.hypot(f.dx, f.dy);
			const ux = f.dx / n;
			const uy = f.dy / n;
			gl.uniform4f(u.uFront, 1, ux, uy, 0);
			gl.uniform3f(u.uFrontAt, shot.w, f.soft, Math.abs(ux) * L.W + Math.abs(uy) * L.H);
		} else if (f.mode === 'round') {
			const far = Math.hypot(Math.max(f.cx, L.W - f.cx), Math.max(f.cy, L.H - f.cy));
			gl.uniform4f(u.uFront, 2, f.cx, f.cy, 0);
			gl.uniform3f(u.uFrontAt, shot.w, f.soft, far);
		} else {
			gl.uniform4f(u.uFront, 0, 0, 0, 0);
			gl.uniform3f(u.uFrontAt, shot.w, 1, 1);
		}
		gl.uniform4f(u.uPulse, shot.pulse.x * L.h, shot.pulse.y * L.h, shot.pulse.r * L.h, shot.pulse.a);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		this.drawMarks(glyphs, scene, shot);
	}

	private drawMarks(glyphs: Glyph[], scene: number[], shot: Shot) {
		const { ctx, L, dpr } = this;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, L.W, L.H);
		const h = L.h;
		const tau = Math.PI * 2;
		ctx.lineCap = 'round';
		// Bonds first, in one pass each for the soft and the sharp stroke, so atoms sit on top.
		for (const pass of [0, 1]) {
			for (let i = 0; i < glyphs.length; i++) {
				const m = glyphs[i];
				if (m.kind !== 'bond' || m.a <= 0.01) continue;
				ctx.globalAlpha = m.a * (pass === 0 ? 0.16 : 0.62);
				ctx.lineWidth = pass === 0 ? 5 : 1;
				ctx.strokeStyle = '#eef0ff';
				ctx.beginPath();
				ctx.moveTo(m.x * h, m.y * h);
				ctx.lineTo(m.x2 * h, m.y2 * h);
				ctx.stroke();
			}
		}
		for (let i = 0; i < glyphs.length; i++) {
			const m = glyphs[i];
			if (m.a <= 0.01) continue;
			const look = shot.looks[scene[i]];
			const x = m.x * h;
			const y = m.y * h;
			ctx.globalAlpha = Math.min(1, m.a);
			if (m.kind === 'atom') {
				ctx.beginPath();
				ctx.arc(x, y, 2.4, 0, tau);
				ctx.fillStyle = m.s > 0 ? look.markPos : look.markNeg;
				ctx.fill();
			} else if (m.kind === 'rod') {
				const r = m.r * h;
				const halo = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.6);
				halo.addColorStop(0, 'rgba(255, 214, 140, 0.55)');
				halo.addColorStop(0.4, 'rgba(255, 120, 50, 0.16)');
				halo.addColorStop(1, 'rgba(255, 80, 30, 0)');
				ctx.fillStyle = halo;
				ctx.beginPath();
				ctx.arc(x, y, r * 2.6, 0, tau);
				ctx.fill();
				const core = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, 0, x, y, r);
				core.addColorStop(0, '#fffdf2');
				core.addColorStop(0.55, '#ffe19a');
				core.addColorStop(1, '#ff9a3d');
				ctx.fillStyle = core;
				ctx.beginPath();
				ctx.arc(x, y, r, 0, tau);
				ctx.fill();
			} else if (m.kind === 'clue') {
				// A clue lands with a ring that opens and fades.
				const born = Math.min(1, m.age / 0.9);
				if (born < 1) {
					ctx.globalAlpha = m.a * (1 - born) * 0.7;
					ctx.beginPath();
					ctx.arc(x, y, 6 + 44 * born, 0, tau);
					ctx.lineWidth = 1;
					ctx.strokeStyle = '#ffffff';
					ctx.stroke();
					ctx.globalAlpha = Math.min(1, m.a);
				}
				// A dark seat, so the mark reads on a bright part of the field too.
				ctx.beginPath();
				ctx.arc(x, y, 10, 0, tau);
				ctx.fillStyle = 'rgba(8, 12, 30, 0.42)';
				ctx.fill();
				ctx.beginPath();
				ctx.arc(x, y, 10, 0, tau);
				ctx.lineWidth = 1.25;
				ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
				ctx.stroke();
				ctx.beginPath();
				ctx.arc(x, y, 3, 0, tau);
				ctx.fillStyle = '#ffffff';
				ctx.fill();
			} else if (m.kind === 'gate') {
				// Two posts; lit when the stream runs between them.
				const a = Math.min(1, m.a);
				for (const side of [-1, 1]) {
					const px = x + side * m.dx * h;
					const py = y + side * m.dy * h;
					if (m.on > 0.02) {
						const halo = ctx.createRadialGradient(px, py, 0, px, py, 15);
						halo.addColorStop(0, 'rgba(210, 255, 240, 0.5)');
						halo.addColorStop(1, 'rgba(210, 255, 240, 0)');
						ctx.globalAlpha = a * m.on;
						ctx.fillStyle = halo;
						ctx.beginPath();
						ctx.arc(px, py, 15, 0, tau);
						ctx.fill();
					}
					ctx.globalAlpha = a * (0.5 + 0.5 * m.on);
					ctx.beginPath();
					ctx.arc(px, py, 3 + 1.4 * m.on, 0, tau);
					ctx.fillStyle = look.markPos;
					ctx.fill();
					ctx.globalAlpha = a * (0.3 + 0.3 * m.on);
					ctx.beginPath();
					ctx.arc(px, py, 9, 0, tau);
					ctx.lineWidth = 1;
					ctx.strokeStyle = look.markPos;
					ctx.stroke();
				}
			} else if (m.kind === 'ring') {
				ctx.lineWidth = 1;
				ctx.strokeStyle = look.markPos;
				ctx.beginPath();
				ctx.arc(x, y, m.r * h, 0, tau);
				ctx.stroke();
			}
		}
		ctx.globalAlpha = 1;
	}

	dispose() {
		const { gl } = this;
		gl.deleteTexture(this.field);
		gl.deleteTexture(this.noise);
		gl.deleteProgram(this.program);
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}
