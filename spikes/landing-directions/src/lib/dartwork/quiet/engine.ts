// WebGL2 renderer for the quiet study's particle scene (see shaders.ts for the form).
// One program, no buffers: the vertex shader derives every particle from gl_VertexID.

import { fragment, vertex } from './shaders.js';

export type Rgb = [number, number, number];

export type Theme = {
	bg: Rgb;
	cloud: Rgb;
	order: Rgb;
	/** true: dots add light (dark ground). false: dots lie like pigment (light ground). */
	additive: boolean;
};

type V3 = [number, number, number];

/** How one view frames the stream. Lengths are in scene units unless noted. */
export type View = {
	/** The stream's path: four control points of a cubic Bézier, view space (x right, y up, z away). */
	path: [V3, V3, V3, V3];
	/** Reference "up" for the ribbon's plane. */
	up: V3;
	bank: number;
	width: number;
	thick: number;
	swell: number;
	/** Earliest stage of the cross-section shown (0 = the whole form). */
	shapeMin: number;
	/** Focal length as a multiple of the canvas height. */
	focal: number;
	focus: number;
	aperture: number;
	/** Part of the stream drawn. */
	s: [number, number];
	dist: number;
	flow: number;
	warp: number;
	dust: number;
	freq: number;
	/** Front position at progress 0 and 1. */
	front: [number, number];
	frontW: number;
	core: number;
	gain: number;
	count: number;
	lines: number;
	shells: number;
	/** Lens shift as a fraction of the canvas size. */
	shift?: [number, number];
};

export type Frame = {
	time: number;
	progress: number;
	/** Pointer in CSS px relative to the canvas, strength 0..1. */
	pointer: { x: number; y: number; a: number };
	/** Small camera turn from the pointer, radians. */
	sway: { x: number; y: number };
	/** Rect (CSS px, canvas space) of text to keep readable, or null. */
	text: { cx: number; cy: number; hw: number; hh: number } | null;
	/** Height (CSS px) of the band at the top where dots thin out. */
	top: number;
};

export type Scene = {
	resize(width: number, height: number, dpr: number): void;
	draw(view: View, theme: Theme, frame: Frame): void;
	dispose(): void;
};

const UNIFORMS = [
	'uTime',
	'uFront',
	'uFrontW',
	'uRes',
	'uDpr',
	'uF',
	'uShift',
	'uP',
	'uUp',
	'uBank',
	'uWidth',
	'uThick',
	'uSwell',
	'uShapeMin',
	'uSway',
	'uPivot',
	'uFreq',
	'uFocus',
	'uAperture',
	'uMaxPt',
	'uCore',
	'uGain',
	'uSRange',
	'uDist',
	'uFlow',
	'uWarp',
	'uDust',
	'uLines',
	'uShells',
	'uPtr',
	'uText',
	'uTextA',
	'uColA',
	'uColB',
	'uTop'
] as const;

/** Small turn about the view's vertical (x) and horizontal (y) axes, column-major. */
function turn(sway: { x: number; y: number }): Float32Array {
	const cy = Math.cos(sway.x);
	const sy = Math.sin(sway.x);
	const cx = Math.cos(sway.y);
	const sx = Math.sin(sway.y);
	// Rx(sway.y) · Ry(sway.x)
	return new Float32Array([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
}

export function createScene(canvas: HTMLCanvasElement): Scene | null {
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
	const maxPt = Math.min(range?.[1] ?? 64, 256);

	let w = 1;
	let h = 1;
	let dpr = 1;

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
		draw(view, theme, frame) {
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.clearColor(theme.bg[0], theme.bg[1], theme.bg[2], 1);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.useProgram(program);
			gl.bindVertexArray(vao);
			gl.enable(gl.BLEND);
			if (theme.additive) gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
			else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);

			const f = view.focal * h;
			const front = view.front[0] + (view.front[1] - view.front[0]) * frame.progress;
			gl.uniform1f(u.uTime, frame.time);
			gl.uniform1f(u.uFront, front);
			gl.uniform1f(u.uFrontW, view.frontW);
			gl.uniform2f(u.uRes, w, h);
			gl.uniform1f(u.uDpr, dpr);
			gl.uniform1f(u.uF, f);
			gl.uniform2f(u.uShift, (view.shift?.[0] ?? 0) * w, (view.shift?.[1] ?? 0) * h);
			gl.uniform3fv(u.uP, view.path.flat());
			gl.uniform3f(u.uUp, view.up[0], view.up[1], view.up[2]);
			gl.uniform1f(u.uBank, view.bank);
			gl.uniform1f(u.uWidth, view.width);
			gl.uniform1f(u.uThick, view.thick);
			gl.uniform1f(u.uSwell, view.swell);
			gl.uniform1f(u.uShapeMin, view.shapeMin);
			gl.uniformMatrix3fv(u.uSway, false, turn(frame.sway));
			gl.uniform3f(u.uPivot, view.path[1][0], view.path[1][1], view.path[1][2]);
			gl.uniform1f(u.uFreq, view.freq);
			gl.uniform1f(u.uFocus, view.focus);
			gl.uniform1f(u.uAperture, view.aperture);
			gl.uniform1f(u.uMaxPt, maxPt);
			gl.uniform1f(u.uCore, view.core);
			gl.uniform1f(u.uGain, view.gain);
			gl.uniform2f(u.uSRange, view.s[0], view.s[1]);
			gl.uniform1f(u.uDist, view.dist);
			gl.uniform1f(u.uFlow, view.flow);
			gl.uniform1f(u.uWarp, view.warp);
			gl.uniform1f(u.uDust, view.dust);
			gl.uniform1i(u.uLines, view.lines);
			gl.uniform1i(u.uShells, view.shells);
			gl.uniform4f(u.uPtr, frame.pointer.x, frame.pointer.y, frame.pointer.a, 150);
			if (frame.text) {
				gl.uniform4f(u.uText, frame.text.cx, frame.text.cy, frame.text.hw, frame.text.hh);
				gl.uniform1f(u.uTextA, 1);
			} else {
				gl.uniform1f(u.uTextA, 0);
			}
			gl.uniform3f(u.uColA, theme.cloud[0], theme.cloud[1], theme.cloud[2]);
			gl.uniform3f(u.uColB, theme.order[0], theme.order[1], theme.order[2]);
			gl.uniform1f(u.uTop, frame.top);
			gl.drawArrays(gl.POINTS, 0, view.count);
		},
		dispose() {
			gl.deleteProgram(program);
			gl.deleteShader(vs);
			gl.deleteShader(fs);
			gl.deleteVertexArray(vao);
		}
	};
}
