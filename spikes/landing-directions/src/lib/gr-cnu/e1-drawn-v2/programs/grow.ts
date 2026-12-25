// The place, on a canvas over the photograph of the desk. The two were taken from the same point, and two maps say at which
// moment each point of the desk goes over to the place: `when`, first, the building and its yard, on the model's board; and
// `around`, as the page is scrolled, the ground out from it, the houses, the hill. Where the desk is still seen the canvas
// is clear.
// What has come is lit as the desk is, by its lamp at night, until day has come.
import type { Rect } from '../walk/media.js';
import { HELD, type Held } from './pictures.js';
import { YARD } from './space.js';

/** The width of the moving edge, as a share of the time the building takes to turn, and of the time the place takes to come. */
const [TURN, COME] = [0.12, 0.053];

const VERTEX = `#version 300 es
const vec2 at[3] = vec2[3](vec2(-1., -1.), vec2(3., -1.), vec2(-1., 3.));
out vec2 p;
void main() {
	vec2 a = at[gl_VertexID];
	p = vec2(a.x + 1., 1. - a.y) / 2.;
	gl_Position = vec4(a, 0., 1.);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D when, around, real, empty;
uniform vec4 view, lies, yard;
uniform vec2 how;
uniform float crowd, day, rim;
in vec2 p;
out vec4 color;
float over(float t, float w, float e) {
	float v = clamp((t * (1. + e) - w) / e, 0., 1.);
	return v * v * (3. - 2. * v);
}
// twelve bits in two channels, which cannot be blended as they are: eight would show as rings where the change is slow
float point(ivec2 i) {
	vec2 v = texelFetch(around, clamp(i, ivec2(0), textureSize(around, 0) - 1), 0).rg;
	return (v.r * 4080. + v.g * 15.) / 4095.;
}
float soon(vec2 uv) {
	vec2 s = uv * vec2(textureSize(around, 0)) - .5;
	ivec2 i = ivec2(floor(s));
	vec2 f = s - vec2(i);
	return mix(mix(point(i), point(i + ivec2(1, 0)), f.x), mix(point(i + ivec2(0, 1)), point(i + ivec2(1, 1)), f.x), f.y);
}
void main() {
	vec2 u = view.xy + p * view.zw;
	vec2 uv = (u - lies.xy) / lies.zw;
	vec2 m = texture(when, uv).rg;
	float on = mix(over(how.y, soon(uv), ${COME}), over(how.x, m.r, ${TURN}), m.g);
	vec2 q = min(uv, 1. - uv);
	on *= step(0., min(q.x, q.y)) * (rim > 0. ? smoothstep(0., rim, q.x) : 1.);
	vec3 c = texture(real, uv, -.4).rgb;
	// the people come to the forecourt from the left
	vec2 y = (u - yard.xy) / yard.zw;
	vec2 inside = smoothstep(vec2(0.), vec2(.06), min(y, 1. - y));
	c = mix(c, texture(empty, y).rgb, inside.x * inside.y * (1. - clamp(crowd * 1.7 - .7 * y.x, 0., 1.)));
	// at night: darker, warmer, and only as far as the lamp reaches
	float d = length((u - vec2(1330., 160.)) * vec2(1., 1.05)) / 560.;
	vec3 night = min(pow(c, vec3(1.28)) * vec3(1.02, .885, .74) * (.52 + .62 * exp(-d * d)), 1.);
	color = vec4(mix(night, c, day), 1.) * on;
}`;

export type Moment = {
	/** The part of the photograph the canvas shows. */
	view: Rect;
	/** How far the building has turned from the model into itself, and how far the place has come round it (0 – 1). */
	turned: number;
	come: number;
	/** How far the people have come, and the day. */
	crowd: number;
	day: number;
};
export type Grower = {
	/** Take in one of the pictures. */
	take(name: Held, img: HTMLImageElement): void;
	/** Fit the canvas to its box. */
	fit(): void;
	draw(m: Moment): void;
	stop(): void;
};

/** Null where the browser has no WebGL 2, or lets go of it at once. `lies` is the part of the place its picture shows. */
export function grower(canvas: HTMLCanvasElement, lies: Rect, lost: () => void): Grower | null {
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
	const [view, how, crowd, day, rim] = [place('view'), place('how'), place('crowd'), place('day'), place('rim')];
	gl.uniform4f(place('lies'), lies.x, lies.y, lies.w, lies.h);
	gl.uniform4f(place('yard'), YARD.x, YARD.y, YARD.w, YARD.h);
	const textures = ['when', 'around', 'real', 'empty'].map((name, i) => {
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
			const map = name === 'when' || name === 'around';
			gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, map ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
			if (map) return;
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
		draw(m) {
			if (gl.isContextLost()) return;
			gl.viewport(0, 0, canvas.width, canvas.height);
			gl.uniform4f(view, m.view.x, m.view.y, m.view.w, m.view.h);
			gl.uniform2f(how, m.turned, m.come);
			gl.uniform1f(crowd, m.crowd);
			gl.uniform1f(day, m.day);
			// on a stage wider than the picture its sides go over into the dark, as the desk's do
			gl.uniform1f(rim, m.view.w > lies.w + 1 ? 0.16 : 0);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
		stop() {
			canvas.removeEventListener('webglcontextlost', gone);
			for (const t of textures) gl.deleteTexture(t);
			gl.deleteProgram(program);
		}
	};
}
