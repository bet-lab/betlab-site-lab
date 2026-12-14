// Draws the wall of plates and the light that travels along it.
//
// Each plate is two still pictures, one with the light on and one with it off. The fragment shader
// shows the lit picture to the left of the light's head and the dark one to its right, so the glass
// lights up as the head crosses it. The difference between the two pictures is the light itself;
// it is made to breathe a little and to brighten near the pointer.

import type { PlateSource } from './media.js';
import { BEAM, PLATES, SOFT, type Frame, type PlateId } from './world.js';

const INK: [number, number, number] = [0x1e / 255, 0x1b / 255, 0x1a / 255];

const VERT = `
attribute vec2 aPos;
uniform vec4 uRect;
varying vec2 vUv;
void main() {
	vUv = aPos;
	gl_Position = vec4(mix(uRect.xy, uRect.zw, aPos), 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uLit;
uniform sampler2D uDark;
uniform float uHead;
uniform float uSoft;
uniform float uFeatherL;
uniform float uFeatherR;
uniform float uBand;
uniform float uTime;
uniform float uLive;
uniform float uFlare;
uniform float uAspect;
uniform float uOrigin;
uniform vec3 uPointer;
uniform vec3 uInk;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
	vec3 lit = texture2D(uLit, vUv).rgb;
	vec3 dark = texture2D(uDark, vUv).rgb;
	float on = 1.0 - smoothstep(uHead - uSoft, uHead, vUv.x);
	vec3 glow = max(lit - dark, 0.0);

	float wx = uOrigin + vUv.x;
	float slow = noise(vec2(wx * 38.0 - uTime * 0.5, vUv.y * 22.0 + uTime * 0.17)) - 0.5;
	float fine = noise(vec2(wx * 150.0 + uTime * 0.8, vUv.y * 86.0 - uTime * 0.35)) - 0.5;
	float packet = fract(wx * 1.15 - uTime * 0.2) - 0.5;
	packet = exp(-packet * packet / 0.0022);
	vec2 pd = (vUv - uPointer.xy) * vec2(uAspect, 1.0);
	float near = exp(-dot(pd, pd) / 0.011) * uPointer.z;
	float gain = 1.0 + uLive * (slow * 0.5 + fine * 0.3 + packet * 0.55) + near * 0.9;

	vec3 c = dark + glow * on * gain;

	vec2 hd = (vUv - vec2(uHead - uSoft * 0.55, ${BEAM.toFixed(4)})) * vec2(uAspect, 1.0);
	float h2 = dot(hd, hd);
	c += vec3(1.0, 0.97, 0.93) * uFlare * (exp(-h2 / 0.0003) * 0.85 + exp(-h2 / 0.003) * 0.14);

	float a = 1.0;
	if (uFeatherL > 0.0) a *= smoothstep(0.0, uFeatherL, vUv.x);
	if (uFeatherR > 0.0) a *= 1.0 - smoothstep(1.0 - uFeatherR, 1.0, vUv.x);
	float v = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.8, 1.0, vUv.y));
	c = mix(uInk, c, mix(1.0, v, uBand));
	gl_FragColor = vec4(c, a);
}`;

type Slot = {
	lit: WebGLTexture | null;
	dark: WebGLTexture | null;
	loading: boolean;
	token: number;
};

export type LightState = {
	frame: Frame;
	cam: number;
	head: number;
	live: number;
	flare: number;
	/** Pointer on the stage in px, and how strongly it counts (0..1). */
	px: number;
	py: number;
	pointer: number;
};

export type Light = {
	/** Draw one frame. Returns true when every plate in view was drawn. */
	draw(state: LightState, time: number): boolean;
	resize(width: number, height: number): void;
	/** Fetch the remaining pictures so later plates are in the cache before they are needed. */
	warm(): void;
	/** Free what the light holds. With `release`, the context is given up too; without it, the canvas can be
	 *  drawn on again by a new light. */
	destroy(release: boolean): void;
};

export function createLight(
	canvas: HTMLCanvasElement,
	src: PlateSource,
	/** The light can no longer draw (the context was lost, or a picture failed to load). */
	onLost: () => void
): Light | null {
	const gl = canvas.getContext('webgl', {
		alpha: false,
		antialias: false,
		depth: false,
		stencil: false,
		powerPreference: 'high-performance'
	});
	// A context lost for good (by the browser, not given back) cannot draw; the stage shows its pictures.
	if (!gl || gl.isContextLost()) return null;

	const compile = (type: number, source: string) => {
		const shader = gl.createShader(type)!;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		return shader;
	};
	const vs = compile(gl.VERTEX_SHADER, VERT);
	const fs = compile(gl.FRAGMENT_SHADER, FRAG);
	const program = gl.createProgram()!;
	gl.attachShader(program, vs);
	gl.attachShader(program, fs);
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		// No light comes of this context, so nothing else will let it go.
		gl.deleteShader(vs);
		gl.deleteShader(fs);
		gl.deleteProgram(program);
		gl.getExtension('WEBGL_lose_context')?.loseContext();
		return null;
	}
	gl.useProgram(program);

	const quad = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, quad);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
	const aPos = gl.getAttribLocation(program, 'aPos');
	gl.enableVertexAttribArray(aPos);
	gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

	const u = (name: string) => gl.getUniformLocation(program, name);
	const loc = {
		rect: u('uRect'),
		lit: u('uLit'),
		dark: u('uDark'),
		head: u('uHead'),
		soft: u('uSoft'),
		featherL: u('uFeatherL'),
		featherR: u('uFeatherR'),
		band: u('uBand'),
		time: u('uTime'),
		live: u('uLive'),
		flare: u('uFlare'),
		aspect: u('uAspect'),
		origin: u('uOrigin'),
		pointer: u('uPointer'),
		ink: u('uInk')
	};
	gl.uniform1i(loc.lit, 0);
	gl.uniform1i(loc.dark, 1);
	gl.uniform3f(loc.ink, INK[0], INK[1], INK[2]);
	gl.uniform1f(loc.soft, SOFT);
	gl.enable(gl.BLEND);
	gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
	gl.clearColor(INK[0], INK[1], INK[2], 1);

	const slots: Slot[] = PLATES.map(() => ({ lit: null, dark: null, loading: false, token: 0 }));
	let dead = false;
	let litWidth = 0;
	let darkWidth = 0;

	const texture = (image: HTMLImageElement) => {
		const tex = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
		return tex;
	};

	const fetchImage = (src: string) =>
		new Promise<HTMLImageElement>((resolve, reject) => {
			const image = new Image();
			image.decoding = 'async';
			image.onload = () => resolve(image);
			image.onerror = () => reject(new Error(src));
			image.src = src;
		});
	/** Each picture is kept at two widths; where the one asked for cannot be had, the other is tried
	 *  once, unless the request is no longer wanted by then. */
	const fetchPlate = (id: PlateId, kind: 'lit' | 'dark', width: number, wanted: () => boolean) => {
		const other = kind === 'lit' ? (width === 2864 ? 1912 : 2864) : width === 1912 ? 1280 : 1912;
		return fetchImage(src(id, kind, width)).catch((error: unknown) => {
			if (!wanted()) throw error;
			return fetchImage(src(id, kind, other));
		});
	};

	const load = (index: number) => {
		const slot = slots[index];
		if (slot.loading || (slot.lit && slot.dark)) return;
		slot.loading = true;
		const token = ++slot.token;
		const id = PLATES[index].id;
		const wanted = () => !dead && token === slot.token;
		Promise.all([
			fetchPlate(id, 'lit', litWidth, wanted),
			fetchPlate(id, 'dark', darkWidth, wanted)
		])
			.then(([lit, dark]) => {
				if (dead || token !== slot.token) return;
				slot.lit = texture(lit);
				slot.dark = texture(dark);
			})
			.catch(() => {
				// A picture that cannot be had would be asked for again on every frame; hand the stage back
				// to its still plates instead.
				if (dead || token !== slot.token) return;
				dead = true;
				onLost();
			})
			.finally(() => {
				if (token === slot.token) slot.loading = false;
			});
	};

	const unload = (index: number) => {
		const slot = slots[index];
		slot.token++;
		slot.loading = false;
		if (slot.lit) gl.deleteTexture(slot.lit);
		if (slot.dark) gl.deleteTexture(slot.dark);
		slot.lit = null;
		slot.dark = null;
	};

	const lost = (event: Event) => {
		event.preventDefault();
		dead = true;
		onLost();
	};
	canvas.addEventListener('webglcontextlost', lost);

	return {
		resize(width, height) {
			if (canvas.width !== width || canvas.height !== height) {
				canvas.width = width;
				canvas.height = height;
			}
		},

		draw(state, time) {
			if (dead) return false;
			const { frame, cam, head } = state;
			const scale = canvas.width / frame.w;
			litWidth = frame.wp * scale > 2100 ? 2864 : 1912;
			darkWidth = frame.wp * scale > 1400 ? 1912 : 1280;

			// Keep the plates around the camera on the GPU and let the far ones go.
			let nearest = 0;
			for (const p of PLATES) if (Math.abs(p.c - cam) < Math.abs(PLATES[nearest].c - cam)) nearest = p.index;
			for (const p of PLATES) {
				if (Math.abs(p.index - nearest) <= 2) load(p.index);
				else if (slots[p.index].lit || slots[p.index].loading) unload(p.index);
			}

			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.uniform1f(loc.band, frame.band);
			gl.uniform1f(loc.time, time);
			gl.uniform1f(loc.live, state.live);
			gl.uniform1f(loc.flare, state.flare);
			gl.uniform1f(loc.aspect, frame.wp / frame.hp);

			let complete = true;
			const last = PLATES.length - 1;
			for (const p of PLATES) {
				const left = p.c - 0.5;
				if (left > cam + frame.hv || left + 1 < cam - frame.hv) continue;
				const slot = slots[p.index];
				if (!slot.lit || !slot.dark) {
					complete = false;
					continue;
				}
				const x0 = frame.w / 2 + (left - cam) * frame.wp;
				const cx0 = (2 * x0) / frame.w - 1;
				const cx1 = (2 * (x0 + frame.wp)) / frame.w - 1;
				const cy0 = 1 - (2 * frame.pt) / frame.h;
				const cy1 = 1 - (2 * (frame.pt + frame.hp)) / frame.h;
				gl.uniform4f(loc.rect, cx0, cy0, cx1, cy1);
				gl.uniform1f(loc.head, head - left);
				gl.uniform1f(loc.origin, left);
				gl.uniform1f(loc.featherL, p.index === 0 ? 0.05 : p.feather);
				gl.uniform1f(loc.featherR, p.index === last ? 0.1 : 0);
				gl.uniform3f(
					loc.pointer,
					(state.px - x0) / frame.wp,
					(state.py - frame.pt) / frame.hp,
					state.pointer
				);
				gl.activeTexture(gl.TEXTURE0);
				gl.bindTexture(gl.TEXTURE_2D, slot.lit);
				gl.activeTexture(gl.TEXTURE1);
				gl.bindTexture(gl.TEXTURE_2D, slot.dark);
				gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			}
			return complete;
		},

		warm() {
			if (dead || !litWidth) return;
			for (const p of PLATES) {
				void fetchImage(src(p.id, 'lit', litWidth)).catch(() => {});
				void fetchImage(src(p.id, 'dark', darkWidth)).catch(() => {});
			}
		},

		destroy(release) {
			dead = true;
			canvas.removeEventListener('webglcontextlost', lost);
			for (const p of PLATES) unload(p.index);
			gl.deleteBuffer(quad);
			gl.deleteShader(vs);
			gl.deleteShader(fs);
			// A program still in use is only deleted once it no longer is.
			gl.useProgram(null);
			gl.deleteProgram(program);
			if (release) gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}
