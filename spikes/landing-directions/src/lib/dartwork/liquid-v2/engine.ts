// The surface: a WebGL2 context, a wave texture that is stepped every frame, and one full-screen
// draw. Nothing here knows about the page; the caller passes what to draw.

import type { SurfaceState } from './content.js';
import type { Look } from './looks.js';
import { DRAW, STEP, VERT } from './shaders.js';

const STATE_ID: Record<SurfaceState, number> = {
	open: 0,
	resolve: 1,
	practice: 2,
	lattice: 3,
	molten: 4,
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
	/** How the surface is looked at and lit. */
	look: Look;
	/** How far the states in view stand up from the plane. */
	relief: number;
	/** The bead: sideways offset, swing of its old track, radius, presence (0..1). */
	bead: [number, number, number, number];
	calm: Calm[];
	/** Height in CSS pixels of the band at the top that the header is read on (0: none). */
	head: number;
};

/** What disturbs the water in one frame. Positions are CSS pixels of the viewport. */
export type Touch = {
	from: [number, number] | null;
	to: [number, number] | null;
	push: number;
	wake: number;
	/** A drop, and where it lands (the centre of the picture when no place is given). */
	drop: number;
	dropAt: [number, number] | null;
};

type Camera = { tan: number; sin: number; cos: number };

const RAD = Math.PI / 180;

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
 * `changed` hears when the browser takes the context away (true) and when it is back (false).
 */
export function createEngine(canvas: HTMLCanvasElement, detail: number, changed?: (lost: boolean) => void) {
	const gl = canvas.getContext('webgl2', {
		alpha: false,
		antialias: false,
		depth: false,
		stencil: false,
		powerPreference: 'high-performance'
	});
	if (!gl) throw new Error('no webgl2');

	// The wave texture is two half-float targets of this size: read one and write the other.
	const size = detail > 0.6 ? 512 : 256;
	// What the picture is drawn with: starts at `detail`, and can only be lowered.
	let drawn = detail;
	let read = 0;

	// Everything that lives in the context. A context that was lost comes back empty, so this is
	// made again then.
	const build = () => {
		const draw = compile(gl, VERT, DRAW);
		const step = compile(gl, VERT, STEP);

		const vao = gl.createVertexArray();
		const quad = gl.createBuffer();
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, quad);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

		let waves: { tex: WebGLTexture; fbo: WebGLFramebuffer }[] | null = null;
		if (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) {
			const pair = [0, 1].map(() => {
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
			if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) waves = pair;
			else for (const m of pair) (gl.deleteTexture(m.tex), gl.deleteFramebuffer(m.fbo));
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		}
		return { draw, step, vao, quad, waves };
	};
	let made = build();

	// The browser may take the context away (the GPU process restarts, the tab was put aside, too
	// many contexts are open). Nothing is drawn while it is gone; when it is back, the programs and
	// the water are made again and the caller draws on.
	let lost = false;
	const onLost = (e: Event) => {
		// Without this the context is never given back.
		e.preventDefault();
		lost = true;
		changed?.(true);
	};
	const onRestored = () => {
		try {
			made = build();
		} catch {
			return;
		}
		read = 0;
		lost = false;
		changed?.(false);
	};
	canvas.addEventListener('webglcontextlost', onLost);
	canvas.addEventListener('webglcontextrestored', onRestored);

	let cssW = 1;
	let cssH = 1;
	let ratio = 1;
	let camera: Camera = { tan: Math.tan(25 * RAD), sin: Math.sin(18.5 * RAD), cos: Math.cos(18.5 * RAD) };
	let focus: [number, number] = [0.8, 2.3];
	let seed = 0;

	/** The view ray through a viewport point. */
	function ray(x: number, y: number): [number, number, number] {
		const sx = (x / cssW) * 2 - 1;
		const sy = 1 - (y / cssH) * 2;
		const v = [
			sx * (cssW / cssH) * camera.tan,
			sy * camera.tan * camera.cos - camera.sin,
			sy * camera.tan * camera.sin + camera.cos
		];
		const n = Math.hypot(v[0], v[1], v[2]);
		return [v[0] / n, v[1] / n, v[2] / n];
	}

	/** Where the view ray through a viewport point meets the plane, or null above the horizon. */
	function onPlane(x: number, y: number): [number, number] | null {
		const d = ray(x, y);
		if (d[1] > -0.02) return null;
		return [d[0] / -d[1], d[2] / -d[1]];
	}
	const toUv = (p: [number, number]): [number, number] => [
		(p[0] - DOMAIN[0]) / DOMAIN[2],
		(p[1] - DOMAIN[1]) / DOMAIN[3]
	];

	return {
		/** True while the context is gone: nothing can be drawn, and the canvas holds no picture. */
		get lost() {
			return lost || gl.isContextLost();
		},

		/** Draws with fewer waves and fewer steps onto what stands up: for a device that cannot keep up. */
		lighten() {
			drawn = Math.min(drawn, 0.25);
		},

		/** Sets the drawing size. `scale` multiplies the device pixel ratio. */
		resize(width: number, height: number, scale: number) {
			cssW = Math.max(1, width);
			cssH = Math.max(1, height);
			ratio = scale;
			const w = Math.max(1, Math.round(cssW * ratio));
			const h = Math.max(1, Math.round(cssH * ratio));
			if (canvas.width !== w || canvas.height !== h) {
				canvas.width = w;
				canvas.height = h;
			}
		},

		/** Points the camera. Call before `advance` and `draw` of a frame. */
		view(look: Look) {
			const pitch = look.pitch * RAD;
			camera = { tan: Math.tan(look.fov * RAD), sin: Math.sin(pitch), cos: Math.cos(pitch) };
			focus = onPlane(look.at[0] * cssW, look.at[1] * cssH) ?? [0, 2.5];
		},

		/** Steps the water `count` times with this frame's disturbances. */
		advance(count: number, touch: Touch) {
			const { step, vao, waves } = made;
			if (!waves || lost) return;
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
			const at = toUv((touch.dropAt && onPlane(touch.dropAt[0], touch.dropAt[1])) || focus);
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
			const { waves } = made;
			if (!waves || lost) return;
			for (const w of waves) {
				gl.bindFramebuffer(gl.FRAMEBUFFER, w.fbo);
				gl.clearColor(0, 0, 0, 1);
				gl.clear(gl.COLOR_BUFFER_BIT);
			}
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		},

		draw(frame: Frame) {
			if (lost) return;
			const { draw, vao, waves } = made;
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
			gl.uniform2f(draw.u('uFocus'), focus[0], focus[1]);
			gl.uniform1f(draw.u('uDetail'), drawn);
			gl.uniform1f(draw.u('uRelief'), frame.relief);
			gl.uniform4f(draw.u('uBead'), ...frame.bead);

			const look = frame.look;
			gl.uniform2f(draw.u('uAxis'), Math.sin(look.turn * RAD), Math.cos(look.turn * RAD));
			gl.uniform3f(draw.u('uGlow'), ...look.glow);
			gl.uniform3f(draw.u('uFill'), ...look.fill);
			gl.uniform3f(draw.u('uHaze'), ...look.haze);
			gl.uniform3f(draw.u('uMetal'), ...look.metal);
			gl.uniform2f(draw.u('uKeyAt'), look.key[0] * RAD, look.key[1] * RAD);
			gl.uniform3f(draw.u('uTop'), ...look.top);
			gl.uniform3f(draw.u('uKeyBox'), look.key[2], look.key[3], look.key[4]);
			gl.uniform3f(draw.u('uKeyCol'), look.key[5], look.key[6], look.key[7]);
			gl.uniform2f(draw.u('uBarAt'), look.bar[0] * RAD, look.bar[1] * RAD);
			gl.uniform3f(draw.u('uBarBox'), look.bar[2], look.bar[3], look.bar[4]);
			gl.uniform3f(draw.u('uBarCol'), look.bar[5], look.bar[6], look.bar[7]);
			// The ring hangs where the mirror shows it at the centre of the picture.
			const to = ray(look.at[0] * cssW, look.at[1] * cssH);
			gl.uniform3f(draw.u('uRingDir'), to[0], -to[1], to[2]);
			gl.uniform2f(draw.u('uRing'), look.ring[0], look.ring[1]);
			gl.uniform3f(draw.u('uRingCol'), look.ring[2], look.ring[3], look.ring[4]);

			const rect = new Float32Array(16);
			const strength = new Float32Array(8);
			frame.calm.slice(0, 4).forEach((c, i) => {
				rect.set([c.x0 * ratio, (cssH - c.y1) * ratio, c.x1 * ratio, (cssH - c.y0) * ratio], i * 4);
				strength.set([c.k, c.soft * ratio], i * 2);
			});
			gl.uniform1f(draw.u('uHead'), frame.head * ratio);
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
			canvas.removeEventListener('webglcontextlost', onLost);
			canvas.removeEventListener('webglcontextrestored', onRestored);
			const { draw, step, vao, quad, waves } = made;
			if (waves) for (const w of waves) (gl.deleteTexture(w.tex), gl.deleteFramebuffer(w.fbo));
			gl.deleteBuffer(quad);
			gl.deleteVertexArray(vao);
			gl.deleteProgram(draw.program);
			gl.deleteProgram(step.program);
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}
