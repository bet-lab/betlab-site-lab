// WebGL2 renderer for the one cloud of dots (see shaders.ts). Each key of the score is a pair of
// static buffers; a frame draws the dots between two neighbouring keys.

import { fragment, vertex } from './shaders.js';

export type Rgb = [number, number, number];

/** How one key is shown this frame. */
export type Pose = {
	/** Centre in view space and scale (view units per local unit). */
	centre: [number, number, number];
	scale: number;
	yaw: number;
	pitch: number;
	/** Drift of loose dots, packets per line, packet speed, packet depth. */
	live: [number, number, number, number];
	gain: number;
	core: number;
};

export type Frame = {
	time: number;
	/** Index of key A; the dots are drawn between A and A + 1. */
	key: number;
	/** 0 at key A, 1 at key A + 1. */
	t: number;
	a: Pose;
	b: Pose;
	/** Spread of the front, how far dots are carried, sweep. */
	seg: [number, number, number];
	focal: number;
	focus: number;
	aperture: number;
	pointer: { x: number; y: number; a: number };
	sway: { x: number; y: number };
	/** Rects (CSS px, canvas space) of text to keep readable: centre x, y, half width, half height. */
	keep: number[];
	top: number;
};

export type Engine = {
	resize(width: number, height: number, dpr: number): void;
	setKey(index: number, pos: Int16Array, meta: Uint8Array, radius: number): void;
	has(index: number): boolean;
	draw(frame: Frame): void;
	dispose(): void;
};

const UNIFORMS = [
	'uTime',
	'uT',
	'uRes',
	'uDpr',
	'uF',
	'uRA',
	'uRB',
	'uRotA',
	'uRotB',
	'uPlaceA',
	'uPlaceB',
	'uLiveA',
	'uLiveB',
	'uInkA',
	'uInkB',
	'uSeg',
	'uSway',
	'uPivot',
	'uFocus',
	'uAperture',
	'uMaxPt',
	'uPtr',
	'uKeep',
	'uKeepN',
	'uTop',
	'uColA',
	'uColB'
] as const;

/** Small turn about the view's vertical (x) and horizontal (y) axes, column-major. */
function turn(sway: { x: number; y: number }): Float32Array {
	const cy = Math.cos(sway.x);
	const sy = Math.sin(sway.x);
	const cx = Math.cos(sway.y);
	const sx = Math.sin(sway.y);
	return new Float32Array([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
}

type Stored = { pos: WebGLBuffer; meta: WebGLBuffer; radius: number; count: number };

export function createEngine(
	canvas: HTMLCanvasElement,
	bg: Rgb,
	graphite: Rgb,
	ultramarine: Rgb
): Engine | null {
	const gl = canvas.getContext('webgl2', {
		alpha: false,
		antialias: false,
		depth: false,
		stencil: false,
		powerPreference: 'high-performance',
		preserveDrawingBuffer: false
	});
	if (!gl) return null;

	const compile = (type: number, src: string) => {
		const sh = gl.createShader(type);
		if (!sh) return null;
		gl.shaderSource(sh, src);
		gl.compileShader(sh);
		if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
			console.error(gl.getShaderInfoLog(sh));
			gl.deleteShader(sh);
			return null;
		}
		return sh;
	};
	const vs = compile(gl.VERTEX_SHADER, vertex);
	const fs = compile(gl.FRAGMENT_SHADER, fragment);
	const program = gl.createProgram();
	if (!vs || !fs || !program) return null;
	gl.attachShader(program, vs);
	gl.attachShader(program, fs);
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		console.error(gl.getProgramInfoLog(program));
		return null;
	}
	const vao = gl.createVertexArray();
	const u = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
	for (const name of UNIFORMS) u[name] = gl.getUniformLocation(program, name);
	const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array;
	const maxPt = Math.min(range?.[1] ?? 64, 128);

	const keys: (Stored | undefined)[] = [];
	let bound = -1;
	let w = 1;
	let h = 1;
	let dpr = 1;
	const keepBuf = new Float32Array(16);

	const bind = (index: number) => {
		const a = keys[index];
		const b = keys[index + 1] ?? a;
		if (!a || !b) return false;
		if (bound === index) return true;
		gl.bindVertexArray(vao);
		const attach = (loc: number, buffer: WebGLBuffer, type: number) => {
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
			gl.enableVertexAttribArray(loc);
			gl.vertexAttribPointer(loc, 4, type, true, 0, 0);
		};
		attach(0, a.pos, gl.SHORT);
		attach(1, a.meta, gl.UNSIGNED_BYTE);
		attach(2, b.pos, gl.SHORT);
		attach(3, b.meta, gl.UNSIGNED_BYTE);
		bound = index;
		return true;
	};

	const rot = (p: Pose) => [Math.cos(p.yaw), Math.sin(p.yaw), Math.cos(p.pitch), Math.sin(p.pitch)];

	return {
		resize(width, height, ratio) {
			w = Math.max(1, width);
			h = Math.max(1, height);
			dpr = ratio;
			const pw = Math.round(w * dpr);
			const ph = Math.round(h * dpr);
			if (canvas.width !== pw || canvas.height !== ph) {
				canvas.width = pw;
				canvas.height = ph;
			}
		},
		setKey(index, pos, meta, radius) {
			const old = keys[index];
			const store: Stored = old ?? {
				pos: gl.createBuffer()!,
				meta: gl.createBuffer()!,
				radius,
				count: 0
			};
			gl.bindVertexArray(null);
			gl.bindBuffer(gl.ARRAY_BUFFER, store.pos);
			gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
			gl.bindBuffer(gl.ARRAY_BUFFER, store.meta);
			gl.bufferData(gl.ARRAY_BUFFER, meta, gl.STATIC_DRAW);
			store.radius = radius;
			store.count = pos.length / 4;
			keys[index] = store;
			bound = -1;
		},
		has(index) {
			return !!keys[index];
		},
		draw(frame) {
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.clearColor(bg[0], bg[1], bg[2], 1);
			gl.clear(gl.COLOR_BUFFER_BIT);
			if (!bind(frame.key)) return;
			const a = keys[frame.key]!;
			const b = keys[frame.key + 1] ?? a;
			gl.useProgram(program);
			gl.bindVertexArray(vao);
			gl.enable(gl.BLEND);
			gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);

			gl.uniform1f(u.uTime, frame.time);
			gl.uniform1f(u.uT, frame.t);
			gl.uniform2f(u.uRes, w, h);
			gl.uniform1f(u.uDpr, dpr);
			gl.uniform1f(u.uF, frame.focal * h);
			gl.uniform1f(u.uRA, a.radius);
			gl.uniform1f(u.uRB, b.radius);
			gl.uniform4fv(u.uRotA, rot(frame.a));
			gl.uniform4fv(u.uRotB, rot(frame.b));
			gl.uniform4f(u.uPlaceA, frame.a.centre[0], frame.a.centre[1], frame.a.centre[2], frame.a.scale);
			gl.uniform4f(u.uPlaceB, frame.b.centre[0], frame.b.centre[1], frame.b.centre[2], frame.b.scale);
			gl.uniform4fv(u.uLiveA, frame.a.live);
			gl.uniform4fv(u.uLiveB, frame.b.live);
			gl.uniform2f(u.uInkA, frame.a.gain, frame.a.core);
			gl.uniform2f(u.uInkB, frame.b.gain, frame.b.core);
			gl.uniform3fv(u.uSeg, frame.seg);
			gl.uniformMatrix3fv(u.uSway, false, turn(frame.sway));
			const t = frame.t;
			gl.uniform3f(
				u.uPivot,
				frame.a.centre[0] + (frame.b.centre[0] - frame.a.centre[0]) * t,
				frame.a.centre[1] + (frame.b.centre[1] - frame.a.centre[1]) * t,
				frame.a.centre[2] + (frame.b.centre[2] - frame.a.centre[2]) * t
			);
			gl.uniform1f(u.uFocus, frame.focus);
			gl.uniform1f(u.uAperture, frame.aperture);
			gl.uniform1f(u.uMaxPt, maxPt);
			gl.uniform4f(u.uPtr, frame.pointer.x, frame.pointer.y, frame.pointer.a, 130);
			const n = Math.min(4, Math.floor(frame.keep.length / 4));
			keepBuf.fill(0);
			keepBuf.set(frame.keep.slice(0, n * 4));
			gl.uniform4fv(u.uKeep, keepBuf);
			gl.uniform1i(u.uKeepN, n);
			gl.uniform1f(u.uTop, frame.top);
			gl.uniform3f(u.uColA, graphite[0], graphite[1], graphite[2]);
			gl.uniform3f(u.uColB, ultramarine[0], ultramarine[1], ultramarine[2]);
			gl.drawArrays(gl.POINTS, 0, Math.min(a.count, b.count));
		},
		dispose() {
			for (const k of keys) {
				if (!k) continue;
				gl.deleteBuffer(k.pos);
				gl.deleteBuffer(k.meta);
			}
			gl.deleteProgram(program);
			gl.deleteShader(vs);
			gl.deleteShader(fs);
			gl.deleteVertexArray(vao);
		}
	};
}
