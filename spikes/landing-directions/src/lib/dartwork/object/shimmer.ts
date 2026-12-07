/**
 * The living surface of the first scene.
 *
 * The sharp still stays the picture. A small looping clip of the same shot supplies only what
 * changes over time — the caustics breathing inside the rough glass — as the difference between
 * its current frame and its own first frame, added onto the still. The pointer brightens the
 * highlights near it, as if a small light were held over the object.
 *
 * Opaque canvas, no blending against the page. Without WebGL, or if the clip cannot play, the
 * still underneath is simply what is seen.
 */

const VERT = `
attribute vec2 p;
varying vec2 uv;
void main() {
	uv = p * 0.5 + 0.5;
	uv.y = 1.0 - uv.y;
	gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
varying vec2 uv;
uniform sampler2D still;
uniform sampler2D clip;
uniform sampler2D first;
uniform float live;
uniform vec2 pointer;
uniform float glow;
uniform float aspect;
void main() {
	vec3 c = texture2D(still, uv).rgb;
	vec3 d = texture2D(clip, uv).rgb - texture2D(first, uv).rgb;
	float m = max(abs(d.r), max(abs(d.g), abs(d.b)));
	c += d * smoothstep(0.012, 0.05, m) * live;
	vec2 q = (uv - pointer) * vec2(aspect, 1.0);
	float near = exp(-dot(q, q) / 0.035);
	float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
	c += c * near * glow * (0.2 + 1.1 * lum * lum);
	gl_FragColor = vec4(c, 1.0);
}`;

export type Shimmer = {
	/** Pointer position on the plate, 0…1 from the top left. */
	point(x: number, y: number, active: boolean): void;
	/** Runs or pauses the drawing loop. */
	run(on: boolean): void;
	dispose(): void;
};

export function createShimmer(
	canvas: HTMLCanvasElement,
	still: HTMLImageElement,
	clipUrl: string,
	onReady: () => void
): Shimmer | null {
	const gl = canvas.getContext('webgl', {
		alpha: false,
		antialias: false,
		premultipliedAlpha: false,
		powerPreference: 'low-power'
	});
	if (!gl) return null;

	const compile = (type: number, source: string) => {
		const shader = gl.createShader(type);
		if (!shader) return null;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
	};
	const vs = compile(gl.VERTEX_SHADER, VERT);
	const fs = compile(gl.FRAGMENT_SHADER, FRAG);
	const program = gl.createProgram();
	if (!vs || !fs || !program) return null;
	gl.attachShader(program, vs);
	gl.attachShader(program, fs);
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
	gl.useProgram(program);

	const quad = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, quad);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
	const loc = gl.getAttribLocation(program, 'p');
	gl.enableVertexAttribArray(loc);
	gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

	const texture = (unit: number) => {
		const tex = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		// One dark pixel until the real picture is uploaded, so sampling is always defined.
		gl.texImage2D(
			gl.TEXTURE_2D,
			0,
			gl.RGB,
			1,
			1,
			0,
			gl.RGB,
			gl.UNSIGNED_BYTE,
			new Uint8Array([0, 0, 0])
		);
		return tex;
	};
	const tStill = texture(0);
	const tClip = texture(1);
	const tFirst = texture(2);
	gl.uniform1i(gl.getUniformLocation(program, 'still'), 0);
	gl.uniform1i(gl.getUniformLocation(program, 'clip'), 1);
	gl.uniform1i(gl.getUniformLocation(program, 'first'), 2);
	const uLive = gl.getUniformLocation(program, 'live');
	const uPointer = gl.getUniformLocation(program, 'pointer');
	const uGlow = gl.getUniformLocation(program, 'glow');
	gl.uniform1f(gl.getUniformLocation(program, 'aspect'), canvas.width / canvas.height);
	gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);

	gl.activeTexture(gl.TEXTURE0);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, still);
	gl.viewport(0, 0, canvas.width, canvas.height);

	const video = document.createElement('video');
	video.muted = true;
	video.loop = true;
	video.playsInline = true;
	video.preload = 'auto';
	video.setAttribute('muted', '');
	video.setAttribute('playsinline', '');
	video.src = clipUrl;

	let live = 0; // 0 until the clip's first frame is held as the reference
	let running = false;
	let raf = 0;
	let disposed = false;
	let announced = false;
	const target = { x: 0.5, y: 0.7, glow: 0 };
	const now = { x: 0.5, y: 0.7, glow: 0 };

	const upload = (unit: number) => {
		gl.activeTexture(gl.TEXTURE0 + unit);
		try {
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
			return true;
		} catch {
			return false;
		}
	};

	const onLoaded = () => {
		if (disposed || live > 0) return;
		// Hold the clip's own first frame: the difference against it is free of any colour or
		// scaling mismatch between the clip and the still.
		if (upload(2) && upload(1)) {
			live = 1;
			if (running) video.play().catch(() => {});
		}
	};
	video.addEventListener('loadeddata', onLoaded);

	const frame = () => {
		raf = 0;
		if (!running || disposed) return;
		if (live > 0 && video.readyState >= 2 && !video.paused) upload(1);
		now.x += (target.x - now.x) * 0.12;
		now.y += (target.y - now.y) * 0.12;
		now.glow += (target.glow - now.glow) * 0.08;
		gl.uniform1f(uLive, live);
		gl.uniform2f(uPointer, now.x, now.y);
		gl.uniform1f(uGlow, now.glow);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		if (!announced) {
			announced = true;
			onReady();
		}
		raf = requestAnimationFrame(frame);
	};

	return {
		point(x, y, active) {
			target.x = x;
			target.y = y;
			target.glow = active ? 0.4 : 0;
		},
		run(on) {
			if (disposed || on === running) return;
			running = on;
			if (on) {
				if (live > 0) video.play().catch(() => {});
				if (!raf) raf = requestAnimationFrame(frame);
			} else {
				video.pause();
				if (raf) cancelAnimationFrame(raf);
				raf = 0;
			}
		},
		dispose() {
			disposed = true;
			running = false;
			if (raf) cancelAnimationFrame(raf);
			video.removeEventListener('loadeddata', onLoaded);
			video.pause();
			video.removeAttribute('src');
			video.load();
			gl.deleteTexture(tStill);
			gl.deleteTexture(tClip);
			gl.deleteTexture(tFirst);
			gl.deleteBuffer(quad);
			gl.deleteProgram(program);
			gl.deleteShader(vs);
			gl.deleteShader(fs);
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	};
}
