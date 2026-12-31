// How ?ai=f is drawn. The first program lets the netting down off the new building; lays the shade of a cloud over the town, from
// the horizon in, and leaves the new one alone in the day's own light; gives it back to each of the sixty with records as the mesh
// reaches it; and stretches a pane as thin as air in each triangle, which shows only by what it mirrors of the sky. The second
// draws the mesh's lines over that, each as wide as a rope of its thickness would be at its distance.
//
// The camera that took the photograph is known (x to the right, y away from it, z up; metres), so the ground under a pixel is.
import { HEAD } from '../glsl.js';
import { FACETS, FAR, HEADS, LINES, MASTS } from './ai-mesh-net.js';

/** The photograph is so many times as wide as it is high. */
export const SHAPE = 4 / 3;
/** The focal length in photograph widths, how far the camera looks down (degrees), and how high it is (m). */
const [F, DOWN, EYE] = [0.97222, 14, 66];
/** Where the new building stands on the plan (m), and about how high the older ones' roofs are. */
const [NEW, ROOFS] = [[12.9, 146.2], 12];
/** The finished building's part of the photograph (left, top, width, height), as it lies in `uDone`. */
const DONE = [0.48472, 0.47593, 0.20625, 0.32685];

const f = (v: number) => (Number.isInteger(v) ? `${v}.0` : `${v}`);
const rad = (DOWN * Math.PI) / 180;

/** How the mesh is measured: from the new building out to its farthest roof, by the logarithm of the distance, so that what comes
 *  in from the horizon crosses the picture at an even pace. 0 at the roofs next to the new one, 1 at the farthest. */
const [NIGH, FARTHEST] = [Math.min(...FAR.slice(0, -1)), Math.max(...FAR)];
export const farOf = (m: number) => Math.log(Math.max(m, 1) / NIGH) / Math.log(FARTHEST / NIGH);
const BUILDINGS = FAR.length;

export const frag = `${HEAD}
float haloGate(vec2 q) { return 0.0; }
uniform highp sampler2D uNet;   // a texel's numbers: which building it is (r: 1 … 60, the new one 100 and 101), which triangle lies over it
                           // (g), and when its sheet of the netting is let down (b, 0: none there)
uniform sampler2D uDone;   // the new building without its netting
uniform float uFall;       // how far the netting is down, 0 … 1
uniform float uDusk;       // how far in the cloud has come (farOf)
uniform vec2 uDim;         // how much light it leaves, and how much colour
uniform float uWoven;      // how far in the mesh has come (0 at its farthest roof, 1 at the nearest to the new one)
uniform vec4 uOwn[16];     // how much of the day's light each building with records has back
uniform vec4 uPane[${FACETS.length + 1}];   // each triangle: how much of its pane is there, how blue it is, and which way it lies
uniform vec4 uHush[4];     // where the page's own words stand (left, top, right, bottom; px): the town keeps quiet there
uniform vec4 uQuiet[2];    // and where the picture's own do, the sixty's and the new building's,
uniform vec2 uSaid;        // as far as they are there

const float S = ${f(+Math.sin(rad).toFixed(5))}, C = ${f(+Math.cos(rad).toFixed(5))};
const vec4 DONE = vec4(${DONE.map(f).join(', ')});

float shade(vec2 g) {
	vec2 q = g / 170.0 + vec2(uTime * 0.018, 0.0);
	return vnoise(q) * 0.65 + vnoise(q * 2.1 + 7.3) * 0.35;
}
// How near a point of the canvas is to a word's place (1 on it, 0 so far off).
float within(vec4 r, vec2 px, float soft) {
	vec2 off = max(r.xy - px, px - r.zw);
	return r.z > r.x ? 1.0 - smoothstep(0.0, soft, length(max(off, 0.0))) : 0.0;
}

void main() {
	vec2 p = photo();
	ivec2 size = textureSize(uNet, 0);
	// (numbers cannot be mixed, but what they say can: the four texels round the point, each by its share)
	vec2 q = p * vec2(size) - 0.5;
	ivec2 i = ivec2(floor(q));
	vec2 s = q - floor(q);
	float own = 0.0, fresh = 0.0, up = 0.0, hem = 0.0;
	vec4 pane = vec4(0.0);
	for (int k = 0; k < 4; k++) {
		ivec2 d = ivec2(k & 1, k >> 1);
		float w = (d.x == 1 ? s.x : 1.0 - s.x) * (d.y == 1 ? s.y : 1.0 - s.y);
		vec3 t = texelFetch(uNet, clamp(i + d, ivec2(0), size - 1), 0).rgb * 255.0 + 0.5;
		int b = int(t.r), g = int(t.g), n = int(t.b);
		if (b >= 100 && b < 102) fresh += w;
		else if (b >= 1 && b < ${BUILDINGS}) own += w * uOwn[b >> 2][b & 3];
		if (g > 0 && g <= ${FACETS.length}) pane += w * uPane[g];
		if (n > 0) {
			float when = float(n - 1) / 254.0 * 0.985;
			float left = when - uFall;
			up += w * smoothstep(-0.004, 0.004, left);
			// (a sheet that has been let go of folds as it comes down)
			hem += w * step(0.0, left) * exp(-max(left, 0.0) * 130.0) * step(0.001, uFall);
		} else up += w;
	}

	vec3 c = texture(uBase, p).rgb * (1.0 - 0.34 * hem);
	vec2 at = (p - DONE.xy) / DONE.zw;
	if (up < 0.999 && all(greaterThan(at, vec2(0.0))) && all(lessThan(at, vec2(1.0)))) c = mix(textureLod(uDone, at, 0.0).rgb, c, up);
	c = grade(c);

	// the ground under the pixel, and how far from the new building it is
	vec2 v = vec2(p.x - 0.5, (0.5 - p.y) / ${f(+SHAPE.toFixed(6))});
	vec3 ray = vec3(v.x, v.y * S + ${f(F)} * C, v.y * C - ${f(F)} * S);
	vec2 g = ray.z < -0.004 ? ray.xy * ${f(EYE - ROOFS)} / -ray.z : ray.xy * 1.35e4;
	float off = length(g - vec2(${NEW.map(f).join(', ')}));
	float far = log(max(off, 1.0) / ${f(NIGH)}) / ${f(+Math.log(FARTHEST / NIGH).toFixed(5))};
	far = min(far, 1.7);
	float drift = ray.z < -0.004 ? shade(g) - 0.5 : 0.0;
	// (a cloud's edge is ragged and wide, the wider the farther off it is)
	float edge = (fbm(vec2(g.x / 90.0, g.y / 210.0) * exp(-0.8 * far) * 1.6 + 4.7) - 0.45) * 0.62;
	float dusk = smoothstep(uDusk - 0.26, uDusk + 0.3, far + edge * (1.0 - smoothstep(1.1, 1.7, far)));

	float px = uRes.x / 1440.0;
	vec2 here = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
	float quiet = 0.0, hushed = 0.0;
	for (int n = 0; n < 4; n++) quiet = max(quiet, within(uHush[n], here, 40.0 * max(px, 0.6)));
	for (int n = 0; n < 2; n++) hushed = max(hushed, uSaid[n] * within(uQuiet[n], here, 34.0 * max(px, 0.6)));
	// (the haze over what is far off keeps some of its light, and what stands close to a building in the day's gets some of it)
	float spill = texture(uData, p).r * smoothstep(0.0, 0.1, uWoven + min(far, 1.0) - 1.0);
	float dim = mix(uDim.x, uDim.x + 0.09, smoothstep(0.9, 1.5, far));
	dim = mix(dim, 0.86, 0.62 * spill * (1.0 - 0.9 * hushed));
	float town = mix(1.0, dim * (1.0 + 0.22 * drift), dusk);
	// (those that stand close by are large: they have a little less of it, and the new one stays the brightest)
	float lit = mix(1.0, mix(0.9, 1.1, smoothstep(0.02, 0.4, far)) * (1.0 + 0.1 * drift), dusk);
	lit = mix(lit, town * 1.18, max(0.62 * quiet, 0.92 * hushed) * dusk);
	float k = mix(town, lit, own);
	// (where the page's own words stand over the new building, on a small window, it gives way to them)
	k = mix(k, mix(1.0, mix(1.12, 0.5, quiet), dusk), fresh);
	float hue = mix(1.0, mix(uDim.y, 1.0, max(own * (1.0 - 0.5 * quiet), fresh)), dusk);

	vec3 lab = toLab(c);
	float l = pow(k, 0.8);
	lab.x *= l;
	lab.yz *= l * hue;
	vec3 lin = max(labToLin(lab), 0.0);

	if (pane.x + pane.y > 0.0005) {
		vec3 n = vec3(pane.zw / max(pane.x + pane.y, 0.001), 0.0);
		n.z = sqrt(max(1.0 - dot(n.xy, n.xy), 0.0));
		vec3 e = normalize(ray);
		float graze = pow(1.0 - min(abs(dot(e, n)), 1.0), 3.0);
		vec3 r = reflect(e, n);
		vec2 sky = r.xy / max(abs(r.z), 0.08) * 1.7;
		float cloud = vnoise(sky + vec2(uTime * 0.03, 0.0)) * 0.6 + vnoise(sky * 2.3 + 3.1) * 0.4;
		float a = pane.x * graze * smoothstep(0.2, 0.9, cloud) * 0.075 * (1.0 - 0.8 * max(quiet, hushed)) * (1.0 - 0.9 * fresh);
		lin = mix(lin, vec3(0.74, 0.82, 0.92), a);
		// (those of the new building are of blue glass: what stands behind them is seen through it, and is not painted over)
		lin *= mix(vec3(1.0), vec3(0.80, 0.98, 1.34), pane.y * (0.34 + 0.36 * cloud) * (1.0 - fresh));
	}
	o = vec4(grain(toSrgb(lin), 1.0), 1.0);
}`;

// ---------------------------------------------------------------- the lines

/** Each part of a line that can be seen, as one strip: where the line begins and ends (homogeneous, on the photograph), from where to
 *  where on it the part goes, when it is drawn, and what it is (0 a line of the mesh, 1 one of those to the new building, 2 a
 *  mast). The times are of the weave's own way in (farOf turned round: 0 at the farthest roof, 1 at the nearest). */
const STRIDE = 14;
export const arrival = (i: number) => 1 - farOf(FAR[i]);
/** The least a line takes to be drawn, and a mast to stand up, on the same way. */
const [TAKES, RISES] = [0.1, 0.07];
const N = FAR.length - 1;
const parts = () => {
	const out: number[][] = [];
	const at = ([x, y, z]: readonly number[]) => [x * z, y * z, z];
	const strips = (a: readonly number[], b: readonly number[], shares: readonly number[], from: number, takes: number, kind: number, la: number, lb: number) => {
		for (let k = 0; k < shares.length; k += 2) out.push([...at(a), ...at(b), shares[k] / 1e4, shares[k + 1] / 1e4, from, takes, kind, la, lb, 0]);
	};
	for (const [a, b, ...shares] of LINES) {
		if (b === N) strips(HEADS[a], HEADS[b], shares, 0.18 * Math.max(0, farOf(FAR[a])), 0.82, 1, farOf(FAR[a]), -0.6);
		else strips(HEADS[a], HEADS[b], shares, arrival(a), Math.max(TAKES, arrival(b) - arrival(a)), 0, farOf(FAR[a]), farOf(FAR[b]));
	}
	for (const [i, x, y, z, ...shares] of MASTS) strips([x, y, z], HEADS[i], shares, i === N ? 0 : arrival(i) - RISES, i === N ? 0.12 : RISES, i === N ? 3 : 2, farOf(FAR[i]), farOf(FAR[i]));
	// (the nearer over the farther: by what is left of each at its nearer end)
	const near = (p: readonly number[]) => Math.min(p[2] + (p[5] - p[2]) * p[6], p[2] + (p[5] - p[2]) * p[7]);
	return new Float32Array(out.sort((a, b) => near(b) - near(a)).flat());
};

const VERTEX = `#version 300 es
precision highp float;
in vec3 aA;
in vec3 aB;
in vec4 aT;    // from, to; when it begins and how long it takes
in vec4 aK;    // what it is; how far from the new building it begins and ends
uniform vec4 uCrop;
uniform vec2 uRes;
uniform vec2 uGone;   // how far the weave has come in, and the lines to the new building
uniform vec2 uRope;   // how thick a line of the mesh is, and one of those (m)
uniform float uLeast; // the narrowest a line is drawn (px)
out vec2 vAt;
flat out vec4 vEnd;   // how long it is (px), its ends' nearness (1/z), and how round its end is
flat out vec4 vIs;    // what it is, how thick (px at 1 m), whether it is still on its way, and whether its beginning is a joint
out float vFar;
void main() {
	float g = clamp((((aK.x > 0.5 && aK.x < 1.5) || aK.x > 2.5 ? uGone.y : uGone.x) - aT.z) / aT.w, 0.0, 1.0);
	g = aK.x > 0.5 && aK.x < 1.5 ? 1.0 - pow(1.0 - g, 2.2) : g * g * (3.0 - 2.0 * g);
	float to = min(aT.y, g);
	vec3 P = mix(aA, aB, aT.x), Q = mix(aA, aB, max(to, aT.x));
	vec2 a = (P.xy / P.z - uCrop.xy) / uCrop.zw * uRes, b = (Q.xy / Q.z - uCrop.xy) / uCrop.zw * uRes;
	vec2 d = b - a;
	float len = length(d);
	d = len > 0.001 ? d / len : vec2(1.0, 0.0);
	float thick = (aK.x > 0.5 && aK.x < 1.5 ? uRope.y : aK.x > 1.5 ? uRope.x * 0.62 : uRope.x) * ${f(F)} * uRes.x / uCrop.z;
	float pad = 0.5 * max(thick / min(P.z, Q.z), uLeast) + 4.0 * max(uLeast, 1.0);
	float e = float(gl_VertexID & 1), side = float(gl_VertexID >> 1) * 2.0 - 1.0;
	vec2 at = mix(a - d * pad, b + d * pad, e) + vec2(-d.y, d.x) * side * pad;
	vAt = vec2(mix(-pad, len + pad, e), side * pad);
	vEnd = vec4(len, 1.0 / P.z, 1.0 / Q.z, to >= 0.9999 || to < aT.y ? 1.0 : 0.0);
	vIs = vec4(aK.x, thick, g < 1.0 && to < aT.y ? 1.0 : 0.0, aT.x < 0.0001 ? 1.0 : 0.0);
	vFar = mix(mix(aK.y, aK.z, aT.x), mix(aK.y, aK.z, max(to, aT.x)), e);
	gl_Position = to <= aT.x ? vec4(2.0, 2.0, 0.0, 1.0) : vec4(at.x / uRes.x * 2.0 - 1.0, 1.0 - at.y / uRes.y * 2.0, 0.0, 1.0);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
flat in vec4 vEnd;
flat in vec4 vIs;
in float vFar;
uniform vec2 uRes;
uniform float uTime;
uniform float uLeast;
uniform float uHaze;  // how far off a line is when a third of it is left (m)
uniform vec4 uHush[4];
uniform vec4 uQuiet[2];
uniform vec2 uSaid;
uniform vec3 uBlue;
out vec4 o;
float within(vec4 r, vec2 px, float soft) {
	vec2 off = max(r.xy - px, px - r.zw);
	return r.z > r.x ? 1.0 - smoothstep(0.0, soft, length(max(off, 0.0))) : 0.0;
}
void main() {
	float along = vAt.x, len = vEnd.x;
	float near = mix(vEnd.y, vEnd.z, clamp(along / max(len, 0.001), 0.0, 1.0));
	float w = vIs.y * near, wide = max(w, uLeast);
	// (round where it meets the others, straight where a building's edge takes it)
	float past = max(-along, along - len);
	float round_ = along < 0.0 ? vIs.w : vEnd.w;
	float dist = past > 0.0 && round_ > 0.5 ? length(vec2(past, vAt.y)) : abs(vAt.y);
	float end = round_ > 0.5 ? 1.0 : clamp(0.5 - past, 0.0, 1.0);
	float line = clamp(0.5 * wide + 0.5 - dist, 0.0, 1.0) * end * pow(min(1.0, w / wide), 0.55);
	float under = exp(-pow(max(dist - 0.5 * wide, 0.0) / (1.6 * max(uLeast, 1.0)), 2.0)) * end * min(1.0, w / wide + 0.35);
	// the head of a line on its way is not there yet
	float tip = vIs.z > 0.5 ? smoothstep(0.0, 34.0 * uLeast, len - along) : 1.0;
	float haze = exp(-1.0 / (near * uHaze));
	bool blue = vIs.x > 0.5 && vIs.x < 1.5 || vIs.x > 2.5;
	// light goes over the mesh toward the new building, a broad wave at a time
	float wave = pow(0.5 + 0.5 * cos(6.2832 * (vFar * 1.35 + uTime * 0.11)), 4.0);
	vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
	float q = 0.0, h = 0.0;
	for (int i = 0; i < 2; i++) q = max(q, uSaid[i] * within(uQuiet[i], px, 12.0 * uLeast));
	for (int i = 0; i < 4; i++) h = max(h, within(uHush[i], px, 60.0 * uLeast));
	float keep = (1.0 - 0.94 * q) * (1.0 - 0.92 * h) * tip * haze;
	float a = line * keep * (blue ? 1.0 : 0.86 + 0.14 * wave);
	float s = under * keep * (blue ? 0.3 : 0.26);
	vec3 c = blue ? mix(uBlue, vec3(1.0), 0.22 * wave) : mix(vec3(0.84, 0.90, 0.96), vec3(1.0), wave);
	o = vec4(c * a + vec3(0.02, 0.03, 0.045) * s * (1.0 - a), a + s * (1.0 - a));
}`;

export type Rope = {
	draw(view: { crop: readonly number[]; res: readonly [number, number]; time: number; gone: readonly [number, number]; rope: readonly [number, number]; least: number; haze: number; blue: readonly [number, number, number]; hush: Float32Array; quiet: Float32Array; said: Float32Array }): void;
	dispose(): void;
};
export const ropeOn = (gl: WebGL2RenderingContext): Rope => {
	const make = (type: number, src: string) => {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'mesh');
		return s;
	};
	/** Do something, and leave of what the frame's own drawing goes by what there was. */
	const aside = (what: () => void) => {
		const prog = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
		const vao = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject;
		const buf = gl.getParameter(gl.ARRAY_BUFFER_BINDING) as WebGLBuffer;
		what();
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
		gl.useProgram(prog);
	};
	const prog = gl.createProgram()!;
	const [v, g] = [make(gl.VERTEX_SHADER, VERTEX), make(gl.FRAGMENT_SHADER, FRAGMENT)];
	gl.attachShader(prog, v);
	gl.attachShader(prog, g);
	const NAMES: readonly [string, number, number][] = [
		['aA', 3, 0],
		['aB', 3, 3],
		['aT', 4, 6],
		['aK', 4, 10]
	];
	NAMES.forEach(([n], i) => gl.bindAttribLocation(prog, i, n));
	gl.linkProgram(prog);
	gl.deleteShader(v);
	gl.deleteShader(g);
	if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(prog) ?? 'mesh');
	const loc = new Map<string, WebGLUniformLocation | null>();
	const u = (n: string) => {
		if (!loc.has(n)) loc.set(n, gl.getUniformLocation(prog, n));
		return loc.get(n)!;
	};
	const data = parts();
	const buf = gl.createBuffer();
	const vao = gl.createVertexArray();
	aside(() => {
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, buf);
		gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
		NAMES.forEach(([, size, from], i) => {
			gl.enableVertexAttribArray(i);
			gl.vertexAttribPointer(i, size, gl.FLOAT, false, STRIDE * 4, from * 4);
			gl.vertexAttribDivisor(i, 1);
		});
	});
	return {
		draw: (now) =>
			aside(() => {
				gl.useProgram(prog);
				gl.bindVertexArray(vao);
				gl.uniform4f(u('uCrop'), now.crop[0], now.crop[1], now.crop[2], now.crop[3]);
				gl.uniform2f(u('uRes'), ...now.res);
				gl.uniform1f(u('uTime'), now.time);
				gl.uniform2f(u('uGone'), ...now.gone);
				gl.uniform2f(u('uRope'), ...now.rope);
				gl.uniform1f(u('uLeast'), now.least);
				gl.uniform1f(u('uHaze'), now.haze);
				gl.uniform3f(u('uBlue'), ...now.blue);
				gl.uniform4fv(u('uHush'), now.hush);
				gl.uniform4fv(u('uQuiet'), now.quiet);
				gl.uniform2fv(u('uSaid'), now.said);
				gl.enable(gl.BLEND);
				gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
				gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, data.length / STRIDE);
				gl.blendFunc(gl.ONE, gl.ZERO);
				gl.disable(gl.BLEND);
			}),
		dispose() {
			gl.deleteProgram(prog);
			gl.deleteBuffer(buf);
			gl.deleteVertexArray(vao);
		}
	};
};
