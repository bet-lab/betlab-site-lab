// Raw WebGL2 renderer for S2. Three layers on a transparent canvas over the cream page:
//  1. base   — a blurred, darkened copy of the photo (opening: above the cream front; join: in the frame)
//  2. photo  — the static dot grid of the photo (dissolves as the swarm leaves; rebuilds in the frame)
//  3. swarm  — ~8k dots whose positions the CPU writes every frame: soft shadow, three ghost passes, dot
// Output is premultiplied alpha. Browser-only.
import { GRID_STRIDE, type PhotoData } from './photo.js';

export const SWARM_STRIDE = 10; // x, y, size, alpha, r, g, b, cream, vx, vy

const BASE_VS = `#version 300 es
out vec2 vP;
uniform vec2 uRes;
void main() {
	vec2 q = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
	vP = vec2(q.x * uRes.x, (1.0 - q.y) * uRes.y);
	gl_Position = vec4(q * 2.0 - 1.0, 0.0, 1.0);
}`;

const MASK = `
uniform vec2 uRes;
uniform float uTime;
uniform float uOpen;
uniform vec2 uFocus;
float blobMask(vec2 p, float soft) {
	vec2 d = p - uFocus;
	float a = atan(d.y, d.x);
	float r = length(d);
	float rmax = length(uRes) * 0.66;
	float wob = 1.0 + 0.17 * sin(3.0 * a + uTime * 0.55 + 1.3) + 0.09 * sin(5.0 * a - uTime * 0.8)
		+ 0.05 * sin(9.0 * a + 2.0 + uTime * 0.3);
	float R = uOpen * rmax * wob;
	return smoothstep(R, R * (1.0 - soft), r);
}
float rrect(vec2 p, vec4 r, float rad) {
	vec2 c = r.xy + r.zw * 0.5;
	vec2 q = abs(p - c) - r.zw * 0.5 + rad;
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
}
// v2: the photo -> dots turn. Mirrored in photo.ts (turnDelay / turnK) so the photo layer and
// the swarm dots resolve at exactly the same moment. uTurn: 0 = photograph, 1 = all dots.
uniform float uTurn;
const float TURN_W = 0.15;
float litOf(vec3 c) {
	// warm and bright: the lit windows and street lights, not the pale sky
	float l = dot(c, vec3(0.299, 0.587, 0.114));
	return smoothstep(0.3, 0.58, l) * smoothstep(0.05, 0.3, c.r - c.b);
}
float turnDelay(vec2 pos, float lit, float r) {
	vec2 d = pos - uFocus;
	float a = atan(d.y, d.x);
	float wob = 1.0 + 0.13 * sin(3.0 * a + 1.3) + 0.06 * sin(5.0 * a + 0.4) + 0.03 * sin(11.0 * a);
	float dist = min(length(d) / (length(uRes) * 0.58) * wob, 1.0);
	float spread = 0.2 + 0.62 * dist + 0.03 * r;
	// lit windows leave first, in their own scattered order
	return mix(spread, 0.02 + 0.16 * r, lit);
}
float turnK(vec2 pos, float lit, float r) {
	return clamp((uTurn - turnDelay(pos, lit, r)) / TURN_W, 0.0, 1.0);
}
`;

const BASE_FS = `#version 300 es
precision highp float;
in vec2 vP;
out vec4 frag;
uniform sampler2D uTex;
uniform vec4 uFrame;
uniform float uZoom;
uniform vec2 uZoomTo;
uniform float uLod;
uniform float uMode;
uniform float uFront;
uniform float uFrontW;
uniform vec3 uJ;
uniform vec4 uRect;
uniform float uRectR;
uniform float uReveal;
${MASK}
vec3 gradeC(vec3 c) {
	float l = dot(c, vec3(0.299, 0.587, 0.114));
	c = l + (c - l) * 1.12;
	c = (c - 0.5) * 1.08 + 0.5;
	l = dot(c, vec3(0.299, 0.587, 0.114));
	c += vec3(0.03, 0.012, -0.025) * smoothstep(0.4, 0.9, l);
	return clamp(c * 0.95, 0.0, 1.0);
}
vec3 sharpAt(vec2 q) {
	vec2 t = vec2((q.x - uFrame.x) / uFrame.z, (q.y - uFrame.y) / uFrame.w);
	return gradeC(texture(uTex, t).rgb);
}
vec3 blurAt(vec2 q) {
	vec2 t = vec2((q.x - uFrame.x) / uFrame.z, (q.y - uFrame.y) / uFrame.w);
	vec2 px = exp2(uLod) * 1.3 / vec2(textureSize(uTex, 0));
	vec3 c = textureLod(uTex, t, uLod).rgb * 0.36;
	c += textureLod(uTex, t + vec2(px.x, 0.0), uLod).rgb * 0.16;
	c += textureLod(uTex, t - vec2(px.x, 0.0), uLod).rgb * 0.16;
	c += textureLod(uTex, t + vec2(0.0, px.y), uLod).rgb * 0.16;
	c += textureLod(uTex, t - vec2(0.0, px.y), uLod).rgb * 0.16;
	return c;
}
void main() {
	vec2 p = vP;
	vec3 night = vec3(0.043, 0.059, 0.09);
	if (uMode < 0.5) {
		vec2 q = uZoomTo + (p - uZoomTo) / uZoom;
		// the photograph until the turn's front reaches this pixel, then the dark ground under dots
		float s = clamp((uTurn - turnDelay(q, 0.0, 0.5)) / TURN_W, 0.0, 1.0);
		s = s * s * (3.0 - 2.0 * s);
		vec3 photo = s < 1.0 ? sharpAt(q) * 0.94 : vec3(0.0);
		vec3 col = mix(night, mix(photo, blurAt(q) * 0.55, s), blobMask(p, 0.5));
		// the cream rises from below with an organic edge
		float wob = sin(p.x * 0.0061 + uTime * 0.35) * 0.6 + sin(p.x * 0.017 - uTime * 0.5 + 1.7) * 0.3;
		float edge = uFront + wob * uFrontW * 0.45;
		float a = smoothstep(edge + uFrontW * 0.5, edge - uFrontW * 0.5, p.y);
		frag = vec4(col * a, a);
	} else {
		float d = rrect(p, uRect, uRectR);
		float inside = smoothstep(0.75, -0.75, d);
		vec2 q = (p - uJ.xy) / uJ.z;
		vec3 col = blurAt(q) * 0.55;
		col = mix(night, col, 0.85);
		float a = inside * uReveal;
		frag = vec4(col * a, a);
	}
}`;

const PHOTO_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in float aSize;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec2 aRand;
layout(location = 4) in float aSwarm;
out vec3 vColor;
out float vAlpha;
out float vPx;
out vec2 vScreen;
out float vGlow;
uniform float uDpr;
uniform float uZoom;
uniform vec2 uZoomTo;
uniform float uMode;
uniform float uRelease;
uniform float uSpan;
uniform vec3 uJ;
uniform float uReveal;
${MASK}
void main() {
	vColor = aColor;
	vGlow = 0.0;
	vec2 p;
	float size = aSize;
	float alpha = 1.0;
	if (aSwarm > 0.5) {
		gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
		gl_PointSize = 0.0;
		vAlpha = 0.0;
		return;
	}
	if (uMode < 0.5) {
		p = uZoomTo + (aPos - uZoomTo) * uZoom;
		float edge = blobMask(p, 0.24);
		alpha = step(aRand.y * 0.95, edge);
		size = aSize * pow(uZoom, 0.9) * mix(0.55, 1.0, edge);
		float lit = litOf(aColor);
		float k = turnK(aPos, lit, aRand.x);
		// a few of the brightest windows already breathe as dots over the photograph
		float hint = step(0.6, lit) * lit * (0.22 + 0.1 * sin(uTime * 1.2 + aRand.x * 6.2832));
		k = max(k, hint);
		// lit windows swell and rise a little as they leave the photo, then settle exactly in place
		float lift = sin(3.14159 * k);
		size *= pow(k, 0.7) * (1.0 + 0.7 * lit * lift);
		alpha *= smoothstep(0.0, 0.35, k);
		p.y -= 6.0 * lit * lift;
		vGlow = 0.6 * lit * lift;
		float delay = uSpan * (0.72 * (1.0 - aPos.y / uRes.y) + 0.28 * aRand.x);
		float d = clamp((uRelease - delay) / (1.0 - uSpan) * 2.6, 0.0, 1.0);
		// dust: the dots that stay behind shrink, lift a little and are gone
		p += vec2(sin(aRand.x * 6.2832) * 14.0, -30.0 - 50.0 * aRand.y) * d;
		size *= 1.0 - d;
		alpha *= 1.0 - d * d;
	} else {
		p = uJ.xy + aPos * uJ.z;
		size = aSize * max(0.62, uJ.z);
		alpha = smoothstep(aRand.x * 0.7, aRand.x * 0.7 + 0.3, uReveal);
	}
	vAlpha = alpha;
	vScreen = p;
	vPx = size * uDpr;
	gl_PointSize = vPx;
	gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;

const PHOTO_FS = `#version 300 es
precision highp float;
in vec3 vColor;
in float vAlpha;
in float vPx;
in vec2 vScreen;
in float vGlow;
out vec4 frag;
uniform float uMode;
uniform vec4 uRect;
uniform float uRectR;
uniform vec2 uRes;
float rrect(vec2 p, vec4 r, float rad) {
	vec2 c = r.xy + r.zw * 0.5;
	vec2 q = abs(p - c) - r.zw * 0.5 + rad;
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
}
void main() {
	if (vAlpha < 0.01) discard;
	vec2 q = gl_PointCoord * 2.0 - 1.0;
	float r = length(q);
	float aa = 2.0 / max(vPx, 2.0);
	float a = (1.0 - smoothstep(1.0 - aa, 1.0, r)) * vAlpha;
	if (uMode > 0.5) {
		a *= step(rrect(vScreen, uRect, uRectR), 0.0);
	}
	if (a <= 0.003) discard;
	vec3 c = mix(vColor, min(vColor * 1.35 + 0.08, 1.0), vGlow) * (1.03 - 0.12 * smoothstep(0.55, 1.0, r));
	frag = vec4(c * a, a);
}`;

const SWARM_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in float aSize;
layout(location = 2) in float aAlpha;
layout(location = 3) in vec3 aColor;
layout(location = 4) in float aCream;
layout(location = 5) in vec2 aVel;
out vec3 vColor;
out float vAlpha;
out float vPx;
uniform vec2 uRes;
uniform float uDpr;
uniform float uPass;   // 0 shadow, 1 ghost, 2 dot
uniform float uGhost;  // ghost index 1..3
void main() {
	vec2 p = aPos;
	float size = aSize;
	float a = aAlpha;
	vec3 c = aColor;
	// on cream the light dots would vanish: lower them and lift saturation
	float l = dot(c, vec3(0.299, 0.587, 0.114));
	vec3 deep = c * (1.0 - 0.36 * smoothstep(0.42, 0.95, l));
	float l2 = dot(deep, vec3(0.299, 0.587, 0.114));
	deep = clamp(mix(vec3(l2), deep, 1.3), 0.0, 1.0);
	c = mix(c, deep, aCream);
	float speed = length(aVel);
	if (uPass < 0.5) {
		p += vec2(0.6, 1.4);
		size = size * 1.7 + 1.5;
		a *= 0.11 * aCream;
	} else if (uPass < 1.5) {
		p -= aVel * uGhost * 1.35;
		size *= 1.0 - 0.17 * uGhost;
		a *= (0.34 / uGhost) * smoothstep(0.7, 4.0, speed);
	}
	vColor = c;
	vAlpha = a;
	vPx = max(size, 0.0) * uDpr;
	gl_PointSize = vPx;
	gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;

const SWARM_FS = `#version 300 es
precision highp float;
in vec3 vColor;
in float vAlpha;
in float vPx;
out vec4 frag;
uniform float uPass;
void main() {
	if (vAlpha < 0.004) discard;
	vec2 q = gl_PointCoord * 2.0 - 1.0;
	float r = length(q);
	if (uPass < 0.5) {
		float a = exp(-r * r * 3.2) * vAlpha;
		frag = vec4(vec3(0.06, 0.07, 0.09) * a, a);
		return;
	}
	float aa = 2.2 / max(vPx, 2.0);
	float a = (1.0 - smoothstep(1.0 - aa, 1.0, r)) * vAlpha;
	if (a <= 0.003) discard;
	// a hint of volume: lighter toward the upper left, darker rim
	float lift = 0.06 * (1.0 - smoothstep(0.0, 0.8, length(q - vec2(-0.3, -0.35))));
	vec3 c = vColor * (1.02 - 0.16 * smoothstep(0.5, 1.0, r)) + lift;
	frag = vec4(c * a, a);
}`;

function compile(gl: WebGL2RenderingContext, vs: string, fs: string) {
	const mk = (type: number, src: string) => {
		const s = gl.createShader(type);
		if (!s) throw new Error('shader');
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'compile');
		return s;
	};
	const p = gl.createProgram();
	if (!p) throw new Error('program');
	const v = mk(gl.VERTEX_SHADER, vs);
	const f = mk(gl.FRAGMENT_SHADER, fs);
	gl.attachShader(p, v);
	gl.attachShader(p, f);
	gl.linkProgram(p);
	gl.deleteShader(v);
	gl.deleteShader(f);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
	const u: Record<string, WebGLUniformLocation | null> = {};
	const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
	for (let i = 0; i < n; i++) {
		const info = gl.getActiveUniform(p, i);
		if (info) u[info.name] = gl.getUniformLocation(p, info.name);
	}
	return { p, u };
}

export type FrameState = {
	time: number;
	open: number;
	zoom: number;
	/** opening release 0..1 (the cream front) */
	release: number;
	releaseSpan: number;
	/** v2: photograph (0) -> dots (1) */
	turn: number;
	/** front y in CSS px (base layer) */
	front: number;
	/** join: frame rect, radius, reveal, photo-to-screen map (x, y, scale) */
	joinRect: [number, number, number, number];
	joinR: number;
	joinReveal: number;
	joinMap: [number, number, number];
	showBase: boolean;
	showPhoto: boolean;
	swarmCount: number;
};

export class Engine {
	private gl: WebGL2RenderingContext;
	private base: ReturnType<typeof compile>;
	private photo: ReturnType<typeof compile>;
	private swarm: ReturnType<typeof compile>;
	private vaoBase: WebGLVertexArrayObject;
	private vaoPhoto: WebGLVertexArrayObject;
	private vaoSwarm: WebGLVertexArrayObject;
	private photoBuf: WebGLBuffer;
	private swarmBuf: WebGLBuffer;
	private tex: WebGLTexture | null = null;
	private texW = 1;
	private photoCount = 0;
	private data: PhotoData | null = null;
	w = 1;
	h = 1;
	dpr = 1;

	constructor(private canvas: HTMLCanvasElement) {
		const gl = canvas.getContext('webgl2', {
			alpha: true,
			premultipliedAlpha: true,
			antialias: false,
			powerPreference: 'high-performance'
		});
		if (!gl) throw new Error('webgl2 unavailable');
		this.gl = gl;
		this.base = compile(gl, BASE_VS, BASE_FS);
		this.photo = compile(gl, PHOTO_VS, PHOTO_FS);
		this.swarm = compile(gl, SWARM_VS, SWARM_FS);
		this.vaoBase = gl.createVertexArray()!;
		this.vaoPhoto = gl.createVertexArray()!;
		this.vaoSwarm = gl.createVertexArray()!;
		this.photoBuf = gl.createBuffer()!;
		this.swarmBuf = gl.createBuffer()!;

		gl.bindVertexArray(this.vaoPhoto);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.photoBuf);
		const ps = GRID_STRIDE * 4;
		const attr = (loc: number, size: number, off: number, stride: number) => {
			gl.enableVertexAttribArray(loc);
			gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off * 4);
		};
		attr(0, 2, 0, ps);
		attr(1, 1, 2, ps);
		attr(2, 3, 3, ps);
		attr(3, 2, 6, ps);
		attr(4, 1, 8, ps);

		gl.bindVertexArray(this.vaoSwarm);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.swarmBuf);
		const ss = SWARM_STRIDE * 4;
		attr(0, 2, 0, ss);
		attr(1, 1, 2, ss);
		attr(2, 1, 3, ss);
		attr(3, 3, 4, ss);
		attr(4, 1, 7, ss);
		attr(5, 2, 8, ss);
		gl.bindVertexArray(null);
	}

	setTexture(img: TexImageSource & { width: number }) {
		const gl = this.gl;
		if (this.tex) gl.deleteTexture(this.tex);
		const t = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
		gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		this.tex = t;
		this.texW = img.width;
	}

	resize(w: number, h: number, dpr: number) {
		this.w = Math.max(1, Math.round(w));
		this.h = Math.max(1, Math.round(h));
		this.dpr = Math.min(2, Math.max(1, dpr));
		this.canvas.width = Math.round(this.w * this.dpr);
		this.canvas.height = Math.round(this.h * this.dpr);
	}

	setPhoto(d: PhotoData) {
		const gl = this.gl;
		this.data = d;
		gl.bindBuffer(gl.ARRAY_BUFFER, this.photoBuf);
		gl.bufferData(gl.ARRAY_BUFFER, d.grid, gl.STATIC_DRAW);
		this.photoCount = d.gridCount;
	}

	uploadSwarm(buf: Float32Array) {
		const gl = this.gl;
		gl.bindBuffer(gl.ARRAY_BUFFER, this.swarmBuf);
		gl.bufferData(gl.ARRAY_BUFFER, buf, gl.DYNAMIC_DRAW);
	}

	render(s: FrameState) {
		const gl = this.gl;
		const d = this.data;
		gl.viewport(0, 0, this.canvas.width, this.canvas.height);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		if (!d) return;
		const f = d.f;
		const common = (u: Record<string, WebGLUniformLocation | null>) => {
			gl.uniform2f(u.uRes, this.w, this.h);
			gl.uniform1f(u.uTime, s.time);
			gl.uniform1f(u.uOpen, s.open);
			gl.uniform2f(u.uFocus, f.focus.x, f.focus.y);
		};
		const mode = s.joinReveal > 0 && s.release >= 1 ? 1 : 0;
		if (s.showBase && this.tex) {
			const { p, u } = this.base;
			gl.useProgram(p);
			common(u);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, this.tex);
			gl.uniform1i(u.uTex, 0);
			gl.uniform4f(u.uFrame, f.offX, f.offY, f.dispW, f.dispH);
			gl.uniform1f(u.uZoom, s.zoom);
			gl.uniform2f(u.uZoomTo, f.focus.x, f.focus.y);
			gl.uniform1f(u.uLod, Math.max(2, Math.log2((this.texW / f.dispW) * 22)));
			gl.uniform1f(u.uMode, mode);
			gl.uniform1f(u.uTurn, s.turn);
			gl.uniform1f(u.uFront, s.front);
			gl.uniform1f(u.uFrontW, this.h * 0.16);
			gl.uniform3f(u.uJ, ...s.joinMap);
			gl.uniform4f(u.uRect, ...s.joinRect);
			gl.uniform1f(u.uRectR, s.joinR);
			gl.uniform1f(u.uReveal, s.joinReveal);
			gl.bindVertexArray(this.vaoBase);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		}
		if (s.showPhoto) {
			const { p, u } = this.photo;
			gl.useProgram(p);
			common(u);
			gl.uniform1f(u.uDpr, this.dpr);
			gl.uniform1f(u.uZoom, s.zoom);
			gl.uniform2f(u.uZoomTo, f.focus.x, f.focus.y);
			gl.uniform1f(u.uMode, mode);
			gl.uniform1f(u.uRelease, s.release);
			gl.uniform1f(u.uTurn, s.turn);
			gl.uniform1f(u.uSpan, s.releaseSpan);
			gl.uniform3f(u.uJ, ...s.joinMap);
			gl.uniform4f(u.uRect, ...s.joinRect);
			gl.uniform1f(u.uRectR, s.joinR);
			gl.uniform1f(u.uReveal, s.joinReveal);
			gl.bindVertexArray(this.vaoPhoto);
			gl.drawArrays(gl.POINTS, 0, this.photoCount);
		}
		if (s.swarmCount > 0) {
			const { p, u } = this.swarm;
			gl.useProgram(p);
			gl.uniform2f(u.uRes, this.w, this.h);
			gl.uniform1f(u.uDpr, this.dpr);
			gl.bindVertexArray(this.vaoSwarm);
			gl.uniform1f(u.uPass, 0);
			gl.drawArrays(gl.POINTS, 0, s.swarmCount);
			gl.uniform1f(u.uPass, 1);
			for (let k = 3; k >= 1; k--) {
				gl.uniform1f(u.uGhost, k);
				gl.drawArrays(gl.POINTS, 0, s.swarmCount);
			}
			gl.uniform1f(u.uPass, 2);
			gl.drawArrays(gl.POINTS, 0, s.swarmCount);
		}
		gl.bindVertexArray(null);
	}

	dispose() {
		const gl = this.gl;
		gl.deleteBuffer(this.photoBuf);
		gl.deleteBuffer(this.swarmBuf);
		gl.deleteVertexArray(this.vaoBase);
		gl.deleteVertexArray(this.vaoPhoto);
		gl.deleteVertexArray(this.vaoSwarm);
		gl.deleteProgram(this.base.p);
		gl.deleteProgram(this.photo.p);
		gl.deleteProgram(this.swarm.p);
		if (this.tex) gl.deleteTexture(this.tex);
		gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}
