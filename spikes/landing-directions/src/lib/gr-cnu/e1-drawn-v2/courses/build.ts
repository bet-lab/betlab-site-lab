// The model being built, on a canvas over the photograph of it at the first stage. Every later stage is a photograph of the
// same model from the same place, and `when` says at which moment of its step each point goes over to it: a board turns
// from its near end to its far end, a post from its foot up, and the shadow of each with it. So the photograph of a step
// comes in piece by piece along the building's own parts. Where nothing has changed yet the canvas is clear.

/** The width of the moving edge, as a share of a step. */
const EDGE = 0.05;
/** How soft the picture's own edge is, as a share of its height: it lies over the same photograph. */
const RIM = 0.008;

const VERTEX = `#version 300 es
const vec2 at[3] = vec2[3](vec2(-1., -1.), vec2(3., -1.), vec2(-1., 3.));
out vec2 uv;
void main() {
	vec2 p = at[gl_VertexID];
	uv = vec2(p.x + 1., 1. - p.y) / 2.;
	gl_Position = vec4(p, 0., 1.);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D when, two, three, four;
uniform vec3 step_;
uniform vec2 rim;
in vec2 uv;
out vec4 color;
void main() {
	vec3 e = clamp((step_ * (1. + ${EDGE}) - texture(when, uv).rgb) / ${EDGE}, 0., 1.);
	e *= e * (3. - 2. * e);
	vec4 c = vec4(texture(two, uv, -.4).rgb, 1.) * e.r;
	c = mix(c, vec4(texture(three, uv, -.4).rgb, 1.), e.g);
	c = mix(c, vec4(texture(four, uv, -.4).rgb, 1.), e.b);
	vec2 q = min(uv, 1. - uv);
	color = c * smoothstep(0., rim.y, q.y) * (rim.x > 0. ? smoothstep(0., rim.x, q.x) : 1.);
}`;

/** The pictures the canvas holds, by the place each has in the shader. */
export const HELD = ['when', 's2', 's3', 's4'] as const;
export type Held = (typeof HELD)[number];

export type Builder = {
	/** Take in one of the pictures. */
	take(name: Held, img: HTMLImageElement): void;
	/** Fit the canvas to its box. */
	fit(): void;
	/** The model with each of its three steps so far on, 0 – 1. */
	draw(steps: readonly [number, number, number]): void;
	stop(): void;
};

/** Null where the browser has no WebGL 2, or lets go of it at once. */
export function builder(canvas: HTMLCanvasElement, sides: boolean, lost: () => void): Builder | null {
	const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
	if (!gl) return null;
	const program = gl.createProgram();
	for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
		const s = gl.createShader(type);
		if (!s) return null;
		gl.shaderSource(s, source);
		gl.compileShader(s);
		gl.attachShader(program, s);
		gl.deleteShader(s);
	}
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
	gl.useProgram(program);
	gl.bindVertexArray(gl.createVertexArray());
	const place = (name: string) => gl.getUniformLocation(program, name);
	const [steps, rim] = [place('step_'), place('rim')];
	const textures = ['when', 'two', 'three', 'four'].map((name, i) => {
		const t = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0 + i);
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
		for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.uniform1i(place(name), i);
		return t;
	});
	const gone = (e: Event) => {
		e.preventDefault();
		lost();
	};
	canvas.addEventListener('webglcontextlost', gone);
	return {
		take(name, img) {
			const i = HELD.indexOf(name);
			gl.activeTexture(gl.TEXTURE0 + i);
			// the moments are numbers, not colours
			gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, i ? gl.BROWSER_DEFAULT_WEBGL : gl.NONE);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
			if (!i) return;
			gl.generateMipmap(gl.TEXTURE_2D);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		},
		fit() {
			const ratio = Math.min(2, window.devicePixelRatio || 1);
			const w = Math.round(canvas.clientWidth * ratio);
			const h = Math.round(canvas.clientHeight * ratio);
			if (w && h && (canvas.width !== w || canvas.height !== h)) {
				canvas.width = w;
				canvas.height = h;
			}
		},
		draw([a, b, c]) {
			if (gl.isContextLost()) return;
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.uniform3f(steps, a, b, c);
			gl.uniform2f(rim, sides ? (RIM * canvas.height) / canvas.width : 0, RIM);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		stop() {
			canvas.removeEventListener('webglcontextlost', gone);
			for (const t of textures) gl.deleteTexture(t);
			gl.deleteProgram(program);
		}
	};
}
