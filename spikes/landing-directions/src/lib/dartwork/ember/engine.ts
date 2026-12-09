// The WebGL2 stage: one quad for the light, points for dust and sparks.

import { SCENE_VERT, SCENE_FRAG, MOTES_VERT, MOTES_FRAG } from './shaders.js';
import { frame, sparks, dust } from './score.js';

export type Pointer = { x: number; y: number; vx: number; vy: number; stir: number };

export type Engine = {
	resize: () => void;
	render: (sigma: number, time: number, pointer: Pointer) => void;
	dispose: () => void;
};

const compile = (gl: WebGL2RenderingContext, type: number, source: string) => {
	const shader = gl.createShader(type)!;
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		const log = gl.getShaderInfoLog(shader) ?? 'shader failed to compile';
		gl.deleteShader(shader);
		throw new Error(log);
	}
	return shader;
};

const link = (gl: WebGL2RenderingContext, vert: string, frag: string) => {
	const program = gl.createProgram()!;
	const vs = compile(gl, gl.VERTEX_SHADER, vert);
	const fs = compile(gl, gl.FRAGMENT_SHADER, frag);
	gl.attachShader(program, vs);
	gl.attachShader(program, fs);
	gl.linkProgram(program);
	gl.deleteShader(vs);
	gl.deleteShader(fs);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		throw new Error(gl.getProgramInfoLog(program) ?? 'program failed to link');
	}
	const uniforms = new Map<string, WebGLUniformLocation | null>();
	const u = (name: string) => {
		if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(program, name));
		return uniforms.get(name)!;
	};
	return { program, u };
};

export function createEngine(
	canvas: HTMLCanvasElement,
	images: { crystal: TexImageSource; plume: TexImageSource; threads: TexImageSource }
): Engine {
	const gl = canvas.getContext('webgl2', {
		alpha: false,
		antialias: false,
		depth: false,
		stencil: false,
		powerPreference: 'high-performance'
	});
	if (!gl) throw new Error('WebGL2 is not available');

	const scene = link(gl, SCENE_VERT, SCENE_FRAG);
	const motes = link(gl, MOTES_VERT, MOTES_FRAG);

	const quad = gl.createVertexArray()!;
	const quadBuffer = gl.createBuffer()!;
	gl.bindVertexArray(quad);
	gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	const aPos = gl.getAttribLocation(scene.program, 'aPos');
	gl.enableVertexAttribArray(aPos);
	gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

	const texture = (source: TexImageSource) => {
		const tex = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
		gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		return tex;
	};
	const textures = [texture(images.crystal), texture(images.plume), texture(images.threads)];

	const points = (data: Float32Array) => {
		const vao = gl.createVertexArray()!;
		const buffer = gl.createBuffer()!;
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
		const attr = (name: string, size: number, offset: number) => {
			const at = gl.getAttribLocation(motes.program, name);
			if (at < 0) return;
			gl.enableVertexAttribArray(at);
			gl.vertexAttribPointer(at, size, gl.FLOAT, false, 32, offset);
		};
		attr('aSeed', 4, 0);
		attr('aFree', 2, 16);
		attr('aCell', 2, 24);
		return { vao, buffer };
	};

	const air = dust(280);
	const airPoints = points(air.data);
	let field = sparks(1.6);
	let fieldPoints = points(field.data);
	let fieldAspect = 0;

	let width = 0;
	let height = 0;
	let dpr = 1;

	const resize = () => {
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
		const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
		if (w === width && h === height) return;
		width = w;
		height = h;
		canvas.width = w;
		canvas.height = h;
		const aspect = w / h;
		if (Math.abs(aspect - fieldAspect) > 0.01) {
			fieldAspect = aspect;
			gl.deleteBuffer(fieldPoints.buffer);
			gl.deleteVertexArray(fieldPoints.vao);
			field = sparks(aspect);
			fieldPoints = points(field.data);
		}
	};
	resize();

	const render = (sigma: number, time: number, pointer: Pointer) => {
		const aspect = width / height;
		const f = frame(sigma, aspect);
		gl.viewport(0, 0, width, height);
		gl.disable(gl.BLEND);

		gl.useProgram(scene.program);
		textures.forEach((tex, i) => {
			gl.activeTexture(gl.TEXTURE0 + i);
			gl.bindTexture(gl.TEXTURE_2D, tex);
		});
		gl.uniform1i(scene.u('uCrystal'), 0);
		gl.uniform1i(scene.u('uPlume'), 1);
		gl.uniform1i(scene.u('uThreads'), 2);
		gl.uniform4fv(scene.u('uMC'), f.crystal);
		gl.uniform4fv(scene.u('uMP'), f.plume);
		gl.uniform4fv(scene.u('uMT'), f.threads);
		gl.uniform2f(scene.u('uRes'), width, height);
		gl.uniform1f(scene.u('uAspect'), aspect);
		gl.uniform1f(scene.u('uTime'), time);
		gl.uniform1f(scene.u('uPortrait'), f.portrait ? 1 : 0);
		gl.uniform1f(scene.u('uGlass'), f.glass);
		gl.uniform1f(scene.u('uLeak'), f.leak);
		gl.uniform1f(scene.u('uToPlume'), f.toPlume);
		gl.uniform1f(scene.u('uToThreads'), f.toThreads);
		gl.uniform1f(scene.u('uThreadsOut'), f.threadsOut);
		gl.uniform4f(scene.u('uLine'), f.lineX, f.lineGain, f.lineSway, f.lineLow);
		gl.uniform1f(scene.u('uFill'), f.fill);
		gl.uniform3fv(scene.u('uLight'), f.light);
		gl.uniform4f(scene.u('uPtr'), pointer.x, pointer.y, pointer.vx, pointer.vy);
		gl.uniform1f(scene.u('uStir'), pointer.stir);
		gl.bindVertexArray(quad);
		gl.drawArrays(gl.TRIANGLES, 0, 3);

		if (f.fill >= 1) return;
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE);
		gl.useProgram(motes.program);
		gl.uniform1f(motes.u('uAspect'), aspect);
		gl.uniform1f(motes.u('uTime'), time);
		gl.uniform1f(motes.u('uDpr'), dpr);
		gl.uniform1f(motes.u('uScale'), Math.max(0.8, Math.min(1.35, height / dpr / 900)));
		gl.uniform1f(motes.u('uFill'), f.fill);
		gl.uniform3fv(motes.u('uLight'), f.light);
		gl.uniform4f(motes.u('uPtr'), pointer.x, pointer.y, pointer.vx, pointer.vy);
		gl.uniform1f(motes.u('uStir'), pointer.stir);
		gl.uniform2f(motes.u('uLineAt'), f.lineX, field.half);
		gl.uniform1f(motes.u('uAppear'), f.appear);
		gl.uniform1f(motes.u('uOrder'), f.order);
		gl.uniform1f(motes.u('uGather'), f.gather);

		gl.uniform1f(motes.u('uKind'), 0);
		gl.bindVertexArray(airPoints.vao);
		gl.drawArrays(gl.POINTS, 0, air.count);

		if (f.appear > 0 && f.gather < 1) {
			gl.uniform1f(motes.u('uKind'), 1);
			gl.bindVertexArray(fieldPoints.vao);
			gl.drawArrays(gl.POINTS, 0, field.count);
		}
	};

	const dispose = () => {
		textures.forEach((tex) => gl.deleteTexture(tex));
		gl.deleteBuffer(quadBuffer);
		gl.deleteVertexArray(quad);
		for (const p of [airPoints, fieldPoints]) {
			gl.deleteBuffer(p.buffer);
			gl.deleteVertexArray(p.vao);
		}
		gl.deleteProgram(scene.program);
		gl.deleteProgram(motes.program);
	};

	return { resize, render, dispose };
}
