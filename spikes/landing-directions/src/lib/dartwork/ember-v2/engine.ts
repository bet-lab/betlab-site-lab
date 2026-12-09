// The WebGL2 stage: one quad for the subjects, points for dust and embers.

import { SCENE_VERT, SCENE_FRAG, MOTES_VERT, MOTES_FRAG } from './shaders.js';
import { frame, seeds, SPLIT, type Frame } from './score.js';

export type Pointer = { x: number; y: number; vx: number; vy: number; stir: number };

export type Engine = {
	resize: () => void;
	// Draws one frame and reports what was on the stage.
	render: (sigma: number, time: number, intro: number, pointer: Pointer) => Frame;
	// A subject that moves: once its film plays, its frames replace the photograph.
	film: (index: number, video: HTMLVideoElement | null) => void;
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

export function createEngine(canvas: HTMLCanvasElement, images: HTMLImageElement[]): Engine {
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

	gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
	const texture = (source: TexImageSource | null) => {
		const tex = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		if (source) {
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
			gl.generateMipmap(gl.TEXTURE_2D);
		}
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, source ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		return tex;
	};
	const photos = images.map((image) => texture(image));
	const films: ({ video: HTMLVideoElement; tex: WebGLTexture; drawn: number } | null)[] = images.map(() => null);

	// Binds the subject to a texture unit. A playing film uploads its current frame first.
	const lods = [0, 0];
	const bind = (unit: number, index: number, place: number[]) => {
		gl.activeTexture(gl.TEXTURE0 + unit);
		const film = films[index];
		lods[unit] = 0;
		if (film && film.video.readyState >= 2) {
			gl.bindTexture(gl.TEXTURE_2D, film.tex);
			if (film.drawn !== film.video.currentTime) {
				try {
					gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, film.video);
					film.drawn = film.video.currentTime;
				} catch {
					film.drawn = -1;
				}
			}
			if (film.drawn >= 0) return;
		}
		gl.bindTexture(gl.TEXTURE_2D, photos[index]);
		lods[unit] = Math.max(0, Math.log2((images[index].naturalHeight * Math.abs(place[3])) / height));
	};

	const points = (data: Float32Array) => {
		const vao = gl.createVertexArray()!;
		const buffer = gl.createBuffer()!;
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
		const at = gl.getAttribLocation(motes.program, 'aSeed');
		gl.enableVertexAttribArray(at);
		gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 16, 0);
		return { vao, buffer };
	};
	const dust = seeds(320, 977);
	const dustPoints = points(dust.data);
	const embers = seeds(64, 20261208);
	const emberPoints = points(embers.data);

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
	};
	resize();

	const render = (sigma: number, time: number, intro: number, pointer: Pointer) => {
		const aspect = width / height;
		const f = frame(sigma, aspect);
		gl.viewport(0, 0, width, height);
		gl.disable(gl.BLEND);

		gl.useProgram(scene.program);
		bind(0, f.a, f.from.place);
		bind(1, f.b, f.to.place);
		gl.uniform1f(scene.u('uLodA'), lods[0]);
		gl.uniform1f(scene.u('uLodB'), lods[1]);
		gl.uniform1i(scene.u('uTexA'), 0);
		gl.uniform1i(scene.u('uTexB'), 1);
		gl.uniform4fv(scene.u('uMA'), f.from.place);
		gl.uniform4fv(scene.u('uMB'), f.to.place);
		gl.uniform4fv(scene.u('uPA'), f.from.look);
		gl.uniform4fv(scene.u('uPB'), f.to.look);
		gl.uniform2f(scene.u('uRes'), width, height);
		gl.uniform2fv(scene.u('uDir'), f.sweep);
		gl.uniform1f(scene.u('uAspect'), aspect);
		gl.uniform1f(scene.u('uTime'), time);
		gl.uniform1f(scene.u('uPortrait'), f.portrait ? 1 : 0);
		gl.uniform1f(scene.u('uSplit'), SPLIT);
		gl.uniform1f(scene.u('uK'), f.k);
		gl.uniform1f(scene.u('uSide'), f.side);
		gl.uniform1f(scene.u('uIntro'), intro);
		gl.uniform3fv(scene.u('uLight'), f.light);
		gl.uniform4f(scene.u('uPtr'), pointer.x, pointer.y, pointer.vx, pointer.vy);
		gl.uniform1f(scene.u('uStir'), pointer.stir);
		gl.bindVertexArray(quad);
		gl.drawArrays(gl.TRIANGLES, 0, 3);

		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE);
		gl.useProgram(motes.program);
		gl.uniform1f(motes.u('uAspect'), aspect);
		gl.uniform1f(motes.u('uTime'), time);
		gl.uniform1f(motes.u('uDpr'), dpr);
		gl.uniform1f(motes.u('uScale'), Math.max(0.8, Math.min(1.35, height / dpr / 900)));
		gl.uniform1f(motes.u('uPortrait'), f.portrait ? 1 : 0);
		gl.uniform1f(motes.u('uSplit'), SPLIT);
		gl.uniform3f(motes.u('uLight'), f.light[0], f.light[1], f.light[2] * Math.min(1, intro * 1.4));
		gl.uniform1f(motes.u('uEmbers'), f.embers * Math.max(0, Math.min(1, intro * 2 - 0.9)));

		gl.uniform1f(motes.u('uKind'), 0);
		gl.bindVertexArray(dustPoints.vao);
		gl.drawArrays(gl.POINTS, 0, dust.count);
		if (f.embers > 0.01) {
			gl.uniform1f(motes.u('uKind'), 1);
			gl.bindVertexArray(emberPoints.vao);
			gl.drawArrays(gl.POINTS, 0, embers.count);
		}
		return f;
	};

	const film = (index: number, video: HTMLVideoElement | null) => {
		const old = films[index];
		if (old) gl.deleteTexture(old.tex);
		films[index] = video ? { video, tex: texture(null), drawn: -1 } : null;
	};

	const dispose = () => {
		photos.forEach((tex) => gl.deleteTexture(tex));
		films.forEach((f) => f && gl.deleteTexture(f.tex));
		gl.deleteBuffer(quadBuffer);
		gl.deleteVertexArray(quad);
		for (const p of [dustPoints, emberPoints]) {
			gl.deleteBuffer(p.buffer);
			gl.deleteVertexArray(p.vao);
		}
		gl.deleteProgram(scene.program);
		gl.deleteProgram(motes.program);
	};

	return { resize, render, film, dispose };
}
