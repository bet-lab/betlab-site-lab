// 사진 한 쌍(고치기 전 · 후)과 세 장의 지도(어디가 바뀌는가 · 어디서 새는가 · 어떤 차례로)를 받아
// 새는 열을 한 색의 짙기로 얹고, 고친 자리부터 걷는다. 브라우저에서만 부른다.

import { SOFT } from './scene.js';

export type HeatUrls = { before: string; after: string; mask: string; heat: string; order: string };

export type HeatScene = {
	draw(rev: [number, number, number], develop: number, time: number): void;
	resize(width: number, height: number): void;
	dispose(): void;
};

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
	vUv = aPos * 0.5 + 0.5;
	gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uBefore;
uniform sampler2D uAfter;
uniform sampler2D uMask;
uniform sampler2D uHeat;
uniform sampler2D uOrder;
uniform vec3 uRev;
uniform vec3 uSoft;
uniform float uDevelop;
uniform float uTime;

const vec3 HEAT = vec3(0.84, 0.17, 0.10);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
	vec3 before = texture2D(uBefore, vUv).rgb;
	vec3 after = texture2D(uAfter, vUv).rgb;
	vec3 mask = texture2D(uMask, vUv).rgb;
	vec3 heat = texture2D(uHeat, vUv).rgb;
	vec3 order = texture2D(uOrder, vUv).rgb;

	// 자리마다 제 차례에 바뀐다(창은 하나씩, 단열재는 아래 판부터, 옥상은 왼쪽부터)
	vec3 r = clamp((uRev * (1.0 + uSoft) - order) / uSoft, 0.0, 1.0);
	float k = max(max(mask.r * r.r, mask.g * r.g), mask.b * r.b);
	vec3 base = mix(before, after, k);

	float hi = clamp(dot(heat, 1.0 - r), 0.0, 1.0);

	// 들어올 때: 가장 짙은 틈부터 번져 선다
	float th = 1.0 - uDevelop;
	hi *= smoothstep(th - 0.3, th + 0.04, hi) * smoothstep(0.0, 0.1, uDevelop);

	// 따뜻한 공기가 위로 오르듯 느리게 일렁인다
	float n = noise(vec2(vUv.x * 96.0, vUv.y * 44.0 - uTime * 0.42));
	float n2 = noise(vec2(vUv.x * 29.0 + 7.3, vUv.y * 15.0 - uTime * 0.19));
	hi *= 0.86 + 0.2 * (n * 0.55 + n2 * 0.45);

	float al = 0.8 * pow(clamp(hi, 0.0, 1.0), 1.15);
	float luma = dot(base, vec3(0.2126, 0.7152, 0.0722));
	vec3 hot = clamp(HEAT * (0.62 + 0.6 * luma), 0.0, 1.0);
	gl_FragColor = vec4(mix(base, hot, al), 1.0);
}`;

function loadImage(url: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.decoding = 'async';
		img.onload = () => resolve(img);
		img.onerror = () => reject(new Error('image'));
		img.src = url;
	});
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
	const shader = gl.createShader(type);
	if (!shader) throw new Error('shader');
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		gl.deleteShader(shader);
		throw new Error('compile');
	}
	return shader;
}

export async function createHeatScene(canvas: HTMLCanvasElement, urls: HeatUrls, signal: AbortSignal): Promise<HeatScene> {
	const gl = canvas.getContext('webgl', {
		alpha: false,
		antialias: false,
		depth: false,
		stencil: false,
		powerPreference: 'low-power',
		preserveDrawingBuffer: false
	});
	if (!gl) throw new Error('webgl');
	try {
		return await build(gl, canvas, urls, signal);
	} catch (reason) {
		// 만들다 만 셰이더 · 버퍼 · 텍스처를 돌려준다(중단된 경우는 아직 만든 것이 없다)
		if (!signal.aborted) gl.getExtension('WEBGL_lose_context')?.loseContext();
		throw reason;
	}
}

async function build(gl: WebGLRenderingContext, canvas: HTMLCanvasElement, urls: HeatUrls, signal: AbortSignal): Promise<HeatScene> {
	const names = ['before', 'after', 'mask', 'heat', 'order'] as const;
	const images = await Promise.all(names.map((n) => loadImage(urls[n])));
	if (signal.aborted) throw new Error('aborted');

	const vs = compile(gl, gl.VERTEX_SHADER, VERT);
	const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
	const program = gl.createProgram();
	if (!program) throw new Error('program');
	gl.attachShader(program, vs);
	gl.attachShader(program, fs);
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('link');
	gl.useProgram(program);

	const buffer = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
	const aPos = gl.getAttribLocation(program, 'aPos');
	gl.enableVertexAttribArray(aPos);
	gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
	const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
	const textures = images.map((img, i) => {
		if (img.naturalWidth > maxSize || img.naturalHeight > maxSize) throw new Error('size');
		const tex = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0 + i);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		// 지도는 값 그대로 읽는다(색 공간 변환 없이). 순서 지도는 판의 가장자리가 곧게 서도록 가장 가까운 값으로.
		gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, i < 2 ? gl.BROWSER_DEFAULT_WEBGL : gl.NONE);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
		const filter = names[i] === 'order' ? gl.NEAREST : gl.LINEAR;
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		return tex;
	});
	if (gl.getError() !== gl.NO_ERROR) throw new Error('texture');

	const uni = (n: string) => gl.getUniformLocation(program, n);
	gl.uniform1i(uni('uBefore'), 0);
	gl.uniform1i(uni('uAfter'), 1);
	gl.uniform1i(uni('uMask'), 2);
	gl.uniform1i(uni('uHeat'), 3);
	gl.uniform1i(uni('uOrder'), 4);
	gl.uniform3f(uni('uSoft'), SOFT[0], SOFT[1], SOFT[2]);
	const uRev = uni('uRev');
	const uDevelop = uni('uDevelop');
	const uTime = uni('uTime');

	const natural = { w: images[0].naturalWidth, h: images[0].naturalHeight };
	let disposed = false;

	return {
		draw(rev, develop, time) {
			if (disposed || gl.isContextLost()) return;
			gl.uniform3f(uRev, rev[0], rev[1], rev[2]);
			gl.uniform1f(uDevelop, develop);
			gl.uniform1f(uTime, time);
			gl.drawArrays(gl.TRIANGLES, 0, 6);
		},
		resize(width, height) {
			if (disposed) return;
			// 사진보다 크게 그리지 않는다
			const scale = Math.min(1, natural.w / width);
			const w = Math.max(2, Math.round(width * scale));
			const h = Math.max(2, Math.round(height * scale));
			if (canvas.width !== w || canvas.height !== h) {
				canvas.width = w;
				canvas.height = h;
			}
			gl.viewport(0, 0, w, h);
		},
		dispose() {
			if (disposed) return;
			disposed = true;
			textures.forEach((t) => gl.deleteTexture(t));
			gl.deleteBuffer(buffer);
			gl.deleteProgram(program);
			gl.deleteShader(vs);
			gl.deleteShader(fs);
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}
