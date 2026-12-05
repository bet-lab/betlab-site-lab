// A small WebGL2 renderer for the K6 stage: one full-screen pass (shader.ts) over five textures.
// Browser-only. The caller owns the frame loop; this file owns the context and the textures.

import type { Reading } from './plate.js';
import { frag, vert } from './shader.js';

export type Slot = 'base' | 'depth' | Reading;

export interface Draw {
	/** plate on screen, CSS px relative to the canvas: x, y, w, h */
	plate: readonly [number, number, number, number];
	/** plate canvas size in its own px */
	platePx: readonly [number, number];
	/** lens centre x, y, glass radius, rim width, CSS px */
	lens: readonly [number, number, number, number];
	a: Reading;
	b: Reading;
	wipe: number;
	show: number;
	lift: number;
	time: number;
	par: readonly [number, number];
}

export interface Renderer {
	/**
	 * Load an image into a slot. Resolves when it can be drawn; rejects if the image fails.
	 * `current`, when given, is asked just before the picture goes into the slot: a picture that
	 * arrives after its set was replaced (the window turned while it was loading) is dropped, so
	 * it cannot land on top of the newer set's picture in the same slot.
	 */
	load(slot: Slot, url: string, current?: () => boolean): Promise<void>;
	has(slot: Slot): boolean;
	/**
	 * Count no slot as loaded any more: the set is being replaced. The old pictures stay in the
	 * slots until the new ones arrive, so the caller must not draw a slot before it is loaded again.
	 */
	forget(): void;
	resize(cssW: number, cssH: number, dpr: number): void;
	draw(d: Draw): void;
	dispose(): void;
}

const SLOTS: Slot[] = ['base', 'depth', 'heat', 'frame', 'points'];
const SAMPLER: Record<Slot, string> = { base: 'uBase', depth: 'uDepth', heat: 'uHeat', frame: 'uFrame', points: 'uPoints' };
const MODE: Record<Reading, number> = { heat: 0, frame: 1, points: 2 };

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
	const s = gl.createShader(type);
	if (!s) return null;
	gl.shaderSource(s, src);
	gl.compileShader(s);
	if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
		console.warn('k6 shader:', gl.getShaderInfoLog(s));
		gl.deleteShader(s);
		return null;
	}
	return s;
}

/** Returns null when WebGL2 is not there or the program does not build; the stage then draws flat. */
export function createRenderer(canvas: HTMLCanvasElement, onLost: () => void): Renderer | null {
	const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
	if (!gl) return null;
	const vs = compile(gl, gl.VERTEX_SHADER, vert);
	const fs = compile(gl, gl.FRAGMENT_SHADER, frag);
	const prog = gl.createProgram();
	if (!vs || !fs || !prog) return null;
	gl.attachShader(prog, vs);
	gl.attachShader(prog, fs);
	gl.linkProgram(prog);
	if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
		console.warn('k6 program:', gl.getProgramInfoLog(prog));
		return null;
	}
	gl.useProgram(prog);

	const buf = gl.createBuffer();
	const vao = gl.createVertexArray();
	gl.bindVertexArray(vao);
	gl.bindBuffer(gl.ARRAY_BUFFER, buf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	const aPos = gl.getAttribLocation(prog, 'aPos');
	gl.enableVertexAttribArray(aPos);
	gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

	const U = (name: string) => gl.getUniformLocation(prog, name);
	const u = {
		res: U('uRes'),
		plate: U('uPlate'),
		platePx: U('uPlatePx'),
		lens: U('uLens'),
		a: U('uA'),
		b: U('uB'),
		wipe: U('uWipe'),
		show: U('uShow'),
		lift: U('uLift'),
		time: U('uTime'),
		dpr: U('uDpr'),
		par: U('uPar'),
		lod: U('uLod')
	};

	// Every slot starts as one dark pixel so the program is always complete.
	const tex = {} as Record<Slot, WebGLTexture | null>;
	const loaded = new Set<Slot>();
	SLOTS.forEach((slot, i) => {
		const t = gl.createTexture();
		tex[slot] = t;
		gl.activeTexture(gl.TEXTURE0 + i);
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 22, 255]));
		gl.uniform1i(U(SAMPLER[slot]), i);
	});

	let dead = false;
	let ratio = 1;
	const lost = (e: Event) => {
		e.preventDefault();
		dead = true;
		onLost();
	};
	canvas.addEventListener('webglcontextlost', lost);

	return {
		load(slot, url, current) {
			return new Promise<void>((resolve, reject) => {
				const img = new Image();
				img.decoding = 'async';
				img.onload = () => {
					if (dead || (current && !current())) return resolve();
					gl.activeTexture(gl.TEXTURE0 + SLOTS.indexOf(slot));
					gl.bindTexture(gl.TEXTURE_2D, tex[slot]);
					gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
					gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
					// Mip levels keep the hair-thin lines of the readings calm on screens that show
					// the plate well under its own size.
					gl.generateMipmap(gl.TEXTURE_2D);
					gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
					gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
					gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
					gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
					loaded.add(slot);
					resolve();
				};
				img.onerror = () => reject(new Error(`k6: could not load ${url}`));
				img.src = url;
			});
		},
		has: (slot) => loaded.has(slot),
		forget: () => loaded.clear(),
		resize(cssW, cssH, dpr) {
			ratio = dpr;
			const w = Math.max(1, Math.round(cssW * dpr));
			const h = Math.max(1, Math.round(cssH * dpr));
			if (canvas.width !== w || canvas.height !== h) {
				canvas.width = w;
				canvas.height = h;
			}
			if (!dead) gl.viewport(0, 0, w, h);
		},
		draw(d) {
			if (dead) return;
			const k = ratio;
			gl.uniform2f(u.res, canvas.width, canvas.height);
			gl.uniform4f(u.plate, d.plate[0] * k, d.plate[1] * k, d.plate[2] * k, d.plate[3] * k);
			gl.uniform2f(u.platePx, d.platePx[0], d.platePx[1]);
			gl.uniform4f(u.lens, d.lens[0] * k, d.lens[1] * k, d.lens[2] * k, d.lens[3] * k);
			gl.uniform1i(u.a, MODE[d.a]);
			gl.uniform1i(u.b, MODE[d.b]);
			gl.uniform1f(u.wipe, d.wipe);
			gl.uniform1f(u.show, d.show);
			gl.uniform1f(u.lift, d.lift);
			gl.uniform1f(u.time, d.time);
			gl.uniform1f(u.dpr, k);
			gl.uniform2f(u.par, d.par[0], d.par[1]);
			gl.uniform1f(u.lod, Math.max(0, Math.log2(d.platePx[0] / Math.max(1, d.plate[2] * k))));
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		dispose() {
			canvas.removeEventListener('webglcontextlost', lost);
			if (dead) return;
			dead = true;
			for (const slot of SLOTS) gl.deleteTexture(tex[slot]);
			gl.deleteBuffer(buf);
			gl.deleteVertexArray(vao);
			gl.deleteProgram(prog);
			gl.deleteShader(vs);
			gl.deleteShader(fs);
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}
