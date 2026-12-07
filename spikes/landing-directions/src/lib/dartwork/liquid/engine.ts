// The surface: a WebGL2 context, a wave texture that is stepped every frame, and one full-screen
// draw. Nothing here knows about the page; the caller passes what to draw.

import type { SurfaceState } from './content.js';
import { DRAW, STEP, VERT } from './shaders.js';
import { HILLS, descend } from './terrain.js';

const STATE_ID: Record<SurfaceState, number> = {
	open: 0,
	settle: 1,
	valley: 2,
	lattice: 3,
	cells: 4,
	steady: 5,
	align: 6,
	swell: 7,
	still: 8
};

/** A rectangle of the viewport (CSS pixels, y down) where the surface lies still. */
export type Calm = { x0: number; y0: number; x1: number; y1: number; k: number; soft: number };

export type Frame = {
	time: number;
	a: SurfaceState;
	b: SurfaceState;
	ua: number;
	ub: number;
	/** 0: only a. Between 0 and 1 the front between a and b is on its way to the viewer. */
	front: number;
	drift: number;
	glow: number;
	calm: Calm[];
};

/** What disturbs the water in one frame. Positions are CSS pixels of the viewport. */
export type Touch = {
	from: [number, number] | null;
	to: [number, number] | null;
	push: number;
	wake: number;
	drop: number;
};

export type Camera = { tan: number; sin: number; cos: number; focus: [number, number] };

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** The camera for a viewport of this shape: tall screens look down more steeply and wider. */
export function cameraFor(aspect: number): Camera {
	const k = clamp01((aspect - 0.62) / 0.63);
	const pitch = (lerp(23, 18.5, k) * Math.PI) / 180;
	return {
		tan: Math.tan((lerp(31, 25, k) * Math.PI) / 180),
		sin: Math.sin(pitch),
		cos: Math.cos(pitch),
		focus: [lerp(0, 0.85, k), lerp(2.65, 2.3, k)]
	};
}

// The wave texture covers this rectangle of the plane (x, z, width, depth).
const DOMAIN = [-3, 0.7, 6, 6] as const;

function compile(gl: WebGL2RenderingContext, vert: string, frag: string) {
	const program = gl.createProgram()!;
	for (const [type, source] of [
		[gl.VERTEX_SHADER, vert],
		[gl.FRAGMENT_SHADER, frag]
	] as const) {
		const shader = gl.createShader(type)!;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
			const log = gl.getShaderInfoLog(shader);
			gl.deleteShader(shader);
			gl.deleteProgram(program);
			throw new Error(`shader: ${log}`);
		}
		gl.attachShader(program, shader);
		gl.deleteShader(shader);
	}
	gl.bindAttribLocation(program, 0, 'aPos');
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		const log = gl.getProgramInfoLog(program);
		gl.deleteProgram(program);
		throw new Error(`program: ${log}`);
	}
	const at = new Map<string, WebGLUniformLocation | null>();
	const u = (name: string) => {
		if (!at.has(name)) at.set(name, gl.getUniformLocation(program, name));
		return at.get(name)!;
	};
	return { program, u };
}

export type Engine = ReturnType<typeof createEngine>;

/**
 * Throws when WebGL2 is not available or a shader does not compile.
 * `detail` is 1 on a desktop and lower where the device is small or slow.
 */
export function createEngine(canvas: HTMLCanvasElement, detail: number) {
	const gl = canvas.getContext('webgl2', {
		alpha: false,
		antialias: false,
		depth: false,
		stencil: false,
		powerPreference: 'high-performance'
	});
	if (!gl) throw new Error('no webgl2');

	const draw = compile(gl, VERT, DRAW);
	const step = compile(gl, VERT, STEP);

	const vao = gl.createVertexArray();
	const quad = gl.createBuffer();
	gl.bindVertexArray(vao);
	gl.bindBuffer(gl.ARRAY_BUFFER, quad);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

	// The wave texture: two half-float targets, read one and write the other.
	const size = detail > 0.6 ? 512 : 256;
	let waves: { tex: WebGLTexture; fbo: WebGLFramebuffer }[] | null = null;
	let read = 0;
	if (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) {
		const made = [0, 1].map(() => {
			const tex = gl.createTexture()!;
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, size, size, 0, gl.RGBA, gl.HALF_FLOAT, null);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			const fbo = gl.createFramebuffer()!;
			gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
			gl.clearColor(0, 0, 0, 1);
			gl.clear(gl.COLOR_BUFFER_BIT);
			return { tex, fbo };
		});
		if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) waves = made;
		else for (const m of made) (gl.deleteTexture(m.tex), gl.deleteFramebuffer(m.fbo));
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	}

	const path = descend();
	const hills = new Float32Array(HILLS.flat());

	let cssW = 1;
	let cssH = 1;
	let ratio = 1;
	let camera = cameraFor(1);
	let seed = 0;

	/** Where the view ray through a viewport point meets the plane, or null above the horizon. */
	function onPlane(x: number, y: number): [number, number] | null {
		const sx = (x / cssW) * 2 - 1;
		const sy = 1 - (y / cssH) * 2;
		const dy = sy * camera.tan * camera.cos - camera.sin;
		if (dy > -0.02) return null;
		const dx = sx * (cssW / cssH) * camera.tan;
		const dz = sy * camera.tan * camera.sin + camera.cos;
		return [dx / -dy, dz / -dy];
	}
	const toUv = (p: [number, number]): [number, number] => [
		(p[0] - DOMAIN[0]) / DOMAIN[2],
		(p[1] - DOMAIN[1]) / DOMAIN[3]
	];

	return {
		waves: waves !== null,

		/** Sets the drawing size. `scale` multiplies the device pixel ratio. */
		resize(width: number, height: number, scale: number) {
			cssW = Math.max(1, width);
			cssH = Math.max(1, height);
			ratio = scale;
			camera = cameraFor(cssW / cssH);
			const w = Math.max(1, Math.round(cssW * ratio));
			const h = Math.max(1, Math.round(cssH * ratio));
			if (canvas.width !== w || canvas.height !== h) {
				canvas.width = w;
				canvas.height = h;
			}
		},

		/** Steps the water `count` times with this frame's disturbances. */
		advance(count: number, touch: Touch) {
			if (!waves) return;
			const a = touch.from && onPlane(touch.from[0], touch.from[1]);
			const b = touch.to && onPlane(touch.to[0], touch.to[1]);
			gl.useProgram(step.program);
			gl.bindVertexArray(vao);
			gl.viewport(0, 0, size, size);
			gl.uniform2f(step.u('uTexel'), 1 / size, 1 / size);
			if (a && b) {
				const ua = toUv(a);
				const ub = toUv(b);
				gl.uniform4f(step.u('uPtr'), ua[0], ua[1], ub[0], ub[1]);
				gl.uniform1f(step.u('uPtrAmp'), touch.push);
			} else {
				gl.uniform1f(step.u('uPtrAmp'), 0);
			}
			const at = toUv(camera.focus);
			gl.activeTexture(gl.TEXTURE0);
			gl.uniform1i(step.u('uPrev'), 0);
			for (let i = 0; i < count; i++) {
				seed += 0.37;
				gl.uniform1f(step.u('uSeed'), seed);
				gl.uniform1f(step.u('uWake'), touch.wake);
				gl.uniform3f(step.u('uDrop'), at[0], at[1], i === 0 ? touch.drop : 0);
				gl.bindFramebuffer(gl.FRAMEBUFFER, waves[1 - read].fbo);
				gl.bindTexture(gl.TEXTURE_2D, waves[read].tex);
				gl.drawArrays(gl.TRIANGLES, 0, 3);
				read = 1 - read;
			}
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		},

		/** Flattens the water. */
		rest() {
			if (!waves) return;
			for (const w of waves) {
				gl.bindFramebuffer(gl.FRAMEBUFFER, w.fbo);
				gl.clearColor(0, 0, 0, 1);
				gl.clear(gl.COLOR_BUFFER_BIT);
			}
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		},

		draw(frame: Frame) {
			const w = canvas.width;
			const h = canvas.height;
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.viewport(0, 0, w, h);
			gl.useProgram(draw.program);
			gl.bindVertexArray(vao);
			gl.uniform2f(draw.u('uRes'), w, h);
			gl.uniform1f(draw.u('uT'), frame.time);
			gl.uniform1f(draw.u('uTan'), camera.tan);
			gl.uniform2f(draw.u('uPitch'), camera.sin, camera.cos);
			gl.uniform1f(draw.u('uPx'), (2 * camera.tan) / h);
			gl.uniform1i(draw.u('uA'), STATE_ID[frame.a]);
			gl.uniform1i(draw.u('uB'), STATE_ID[frame.b]);
			gl.uniform1f(draw.u('uUA'), frame.ua);
			gl.uniform1f(draw.u('uUB'), frame.ub);
			gl.uniform1f(draw.u('uFront'), frame.front);
			gl.uniform1f(draw.u('uDrift'), frame.drift);
			gl.uniform2f(draw.u('uFocus'), camera.focus[0], camera.focus[1]);
			gl.uniform1f(draw.u('uGlow'), frame.glow);
			gl.uniform1f(draw.u('uDetail'), detail);
			gl.uniform4fv(draw.u('uHill'), hills);
			gl.uniform2fv(draw.u('uPath'), path.points);
			gl.uniform1f(draw.u('uPathLen'), path.length);

			const rect = new Float32Array(12);
			const strength = new Float32Array(6);
			frame.calm.slice(0, 3).forEach((c, i) => {
				rect.set([c.x0 * ratio, (cssH - c.y1) * ratio, c.x1 * ratio, (cssH - c.y0) * ratio], i * 4);
				strength.set([c.k, c.soft * ratio], i * 2);
			});
			gl.uniform4fv(draw.u('uCalm'), rect);
			gl.uniform2fv(draw.u('uCalmK'), strength);

			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, waves ? waves[read].tex : null);
			gl.uniform1i(draw.u('uSim'), 0);
			gl.uniform1f(draw.u('uSimOn'), waves ? 1 : 0);
			gl.uniform4f(draw.u('uDom'), DOMAIN[0], DOMAIN[1], DOMAIN[2], DOMAIN[3]);
			gl.uniform1f(draw.u('uSimTexel'), DOMAIN[2] / size);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},

		dispose() {
			if (waves) for (const w of waves) (gl.deleteTexture(w.tex), gl.deleteFramebuffer(w.fbo));
			gl.deleteBuffer(quad);
			gl.deleteVertexArray(vao);
			gl.deleteProgram(draw.program);
			gl.deleteProgram(step.program);
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}
