/** One full-screen pass. A photograph fills the screen; inside the lens the same pixels are read
 *  another way. Every reading is computed from the photograph and from a map that lies on it
 *  exactly, so nothing shifts at the rim of the glass.
 *
 *  Two photographs can be bound at once (A outside the lens, B arriving inside it). Spaces are
 *  described in score.ts: `s` is the screen, `q = s * k + t` a photograph. */

export const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPhA;
uniform sampler2D uMpA;
uniform sampler2D uPhB;
uniform sampler2D uMpB;
uniform vec2 uRes;        // drawing buffer, px
uniform float uPx;        // s per buffer px
uniform float uAsp;
uniform vec3 uMapA;       // q = s * x + yz
uniform vec3 uMapB;
uniform vec3 uParA;       // q.x where the bare slab ends; the top, the bottom edge dissolves (0 or 1)
uniform vec3 uParB;
uniform vec3 uLens;       // centre (s), radius
uniform float uMag;
uniform float uGlass;     // 1 a glass lens, 0 no rim (the lens covers the screen)
uniform int uEyeA;
uniform int uEyeB;
uniform float uMix;
uniform float uTime;
uniform float uSettle;
uniform vec4 uFlow;       // how far the flow has run: header, branch 1, 2, 3 (periods)
uniform vec4 uRate;       // how open: header, valve 1, 2, 3
uniform vec4 uVeil;       // top, left, under the words, where that begins (share of the screen height)
uniform float uDim;
out vec4 outColor;

float h21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}
vec2 h22(vec2 p) { float n = h21(p); return vec2(n, h21(p + n + 17.3)); }
float vnoise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
	           mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float gPx;                // q per buffer px for the photograph being read
// Past its top and bottom edges the photograph goes on as its own bare slab, folded out.
vec3 ph(sampler2D P, vec3 par, vec2 q) {
	vec3 c = texture(P, q / vec2(uAsp, 1.0)).rgb;
	float past = max(-q.y, q.y - 1.0);
	float soft = q.y < 0.5 ? par.y : par.z;
	past += 0.15 * soft;
	if (past > -0.035) {
		float span = par.x - 0.08, lod = max(0.0, log2(gPx * 1536.0));
		float u = mod(q.x * 0.83 + 0.31, 2.0 * span), u2 = mod(u + 0.5 * span, 2.0 * span);
		float fx = 0.04 + abs(u - span), fx2 = 0.04 + abs(u2 - span);
		float fy = q.y < 0.5 ? -q.y : 2.0 - q.y;
		vec3 d = textureLod(P, vec2(fx / uAsp, fy), lod).rgb;
		// no seam where the slab is folded: another stretch of it lies over the fold
		float near = min(abs(u - span), min(u, 2.0 * span - u));
		if (near < 0.09) d = mix(textureLod(P, vec2(fx2 / uAsp, fy + 0.31), lod).rgb, d, smoothstep(0.0, 0.09, near));
		// as dark as the photograph is at the edge it left by
		float edge = luma(textureLod(P, vec2(q.x / uAsp, q.y < 0.5 ? 0.045 : 0.955), 5.0).rgb);
		d *= soft > 0.0 ? 0.8 : 0.9 * clamp(edge / (luma(textureLod(P, vec2(fx / uAsp, fy), 6.0).rgb) + 0.004), 0.3, 1.3);
		float rag = soft * 0.07 * (vnoise(q * 9.0) + vnoise(q * 31.0) - 1.0);
		c = mix(c, d, soft > 0.0 ? smoothstep(0.0, 0.15, past + rag) : smoothstep(-0.035, 0.03, past));
	}
	return c;
}
vec4 mp(sampler2D M, vec2 q) { return texture(M, q / vec2(uAsp, 1.0)); }
ivec2 texel(sampler2D M, vec2 q) {
	ivec2 sz = textureSize(M, 0);
	return clamp(ivec2(floor(q / vec2(uAsp, 1.0) * vec2(sz))), ivec2(0), sz - 1);
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

// ---------------------------------------------------------------- Heat (map: r temperature, g object, b frost)
vec3 heatPal(float t) {
	t = clamp(t, 0.0, 1.0) * 5.0;
	vec3 c0 = vec3(0.030, 0.028, 0.170), c1 = vec3(0.160, 0.075, 0.540), c2 = vec3(0.600, 0.100, 0.600),
	     c3 = vec3(0.950, 0.270, 0.200), c4 = vec3(1.000, 0.640, 0.160), c5 = vec3(1.000, 0.970, 0.760);
	if (t < 1.0) return mix(c0, c1, t);
	if (t < 2.0) return mix(c1, c2, t - 1.0);
	if (t < 3.0) return mix(c2, c3, t - 2.0);
	if (t < 4.0) return mix(c3, c4, t - 3.0);
	return mix(c4, c5, t - 4.0);
}
vec3 eyeHeat(sampler2D P, sampler2D M, vec3 crop, vec2 q) {
	// the air next to anything warmer or colder than the room moves
	vec2 w = vec2(vnoise(q * 13.0 + vec2(0.0, uTime * 0.45)), vnoise(q * 13.0 + vec2(31.0, uTime * 0.45))) - 0.5;
	vec4 a0 = mp(M, q);
	float air = (1.0 - a0.g) * smoothstep(0.02, 0.2, abs(a0.r - 0.17));
	vec4 a = mp(M, q + w * (0.005 + 0.045 * air));
	float l = luma(ph(P, crop, q));
	float e = 0.011;
	float lb = 0.25 * (luma(ph(P, crop, q + vec2(e, 0.0))) + luma(ph(P, crop, q - vec2(e, 0.0)))
	                 + luma(ph(P, crop, q + vec2(0.0, e))) + luma(ph(P, crop, q - vec2(0.0, e))));
	// tubes and fins keep their own grain: a tube runs warmer than the fins beside it, frost colder
	float T = a.r + (l - 0.3) * 0.05 * (1.0 - a.g) + (l - lb) * a.g * mix(0.75, -0.35, smoothstep(0.02, 0.2, a.b) * step(a.r, 0.3));
	T *= 1.0 + 0.45 * air * (vnoise(q * vec2(24.0, 11.0) + vec2(0.0, uTime * 0.9)) - 0.45);
	T -= 0.05 * a.b * (1.0 - a.g) * vnoise(q * vec2(10.0, 22.0) - vec2(0.0, uTime * 0.5));
	T += a.g * (1.0 - a.g) * 0.16;
	vec3 c = heatPal(T);
	c *= 0.95 + 0.1 * h21(floor(gl_FragCoord.xy * 0.5) + floor(uTime * 20.0) * 3.1);
	return c;
}

// ---------------------------------------------------------------- Molecules (map: r crystal, g matter, b grain direction)
vec3 eyeMol(sampler2D P, sampler2D M, vec3 crop, vec2 q) {
	vec3 p0 = ph(P, crop, q);
	float l0 = luma(p0);
	vec3 col = vec3(0.010, 0.017, 0.034) + vec3(0.26, 0.42, 0.66) * (l0 * 0.22 + l0 * l0 * 0.5);
	float o = texelFetch(M, texel(M, q), 0).b;
	mat2 R = rot(o * 1.5708 + 0.2);
	float s = 54.0;
	vec2 g = R * (q * s), id = floor(g), f = fract(g) - 0.5;
	vec2 cq = (transpose(R) * (id + 0.5)) / s;
	vec4 mc = mp(M, cq);
	float same = step(abs(texelFetch(M, texel(M, cq), 0).b - o), 0.004);
	float keep = smoothstep(0.3, 0.6, mc.g) * same;
	float here = smoothstep(0.25, 0.55, mp(M, q).g);
	float sp = mod(id.x + id.y, 2.0);
	vec3 pc = ph(P, crop, cq);
	float l = luma(pc);
	float lit = 0.5 + 0.7 * sqrt(l);
	// bonds to the four neighbours
	float bd = min(abs(f.x), abs(f.y));
	col = mix(col, vec3(0.26, 0.46, 0.70) * 0.55 * lit, smoothstep(0.075, 0.03, bd) * keep * here);
	// two kinds of atom, each trembling about its place
	float t0 = h21(id + o * 91.0) * 6.2832;
	vec2 v = f - 0.045 * vec2(sin(uTime * 2.6 + t0), cos(uTime * 2.1 + t0 * 1.3));
	float rad = mix(0.34, 0.215, sp) * (0.72 + 0.28 * mc.g);
	float r = length(v) / rad;
	float z = sqrt(max(0.0, 1.0 - r * r));
	vec3 hue = mix(vec3(0.30, 0.70, 1.00), vec3(0.94, 0.97, 1.00), sp);
	hue = mix(hue, pc / (max(pc.r, max(pc.g, pc.b)) + 0.12), 0.22);
	float spec = pow(max(0.0, dot(normalize(vec3(v / rad, z + 0.001)), normalize(vec3(-0.5, -0.6, 0.62)))), 14.0);
	vec3 ball = hue * lit * (0.28 + 0.82 * z) + vec3(0.9, 0.95, 1.0) * spec * 0.5;
	return mix(col, ball, smoothstep(1.0, 0.86, r) * keep);
}

// ---------------------------------------------------------------- Inference (map: r distance to the objects' edge, g object)
vec3 eyeInf(sampler2D P, sampler2D M, vec3 crop, vec2 q) {
	float c = uSettle;
	float sp = (1.0 - c) * (1.0 - c);
	vec2 cell = floor(gl_FragCoord.xy / 2.0);
	float tt = floor(uTime * 14.0);
	vec2 r1 = h22(cell + tt * 7.13), r2 = h22(cell + tt * 3.71 + 11.0);
	vec2 off = (r1 + r2 - 1.0) * sp * 0.13;
	float l = luma(ph(P, crop, q + off));
	float e = gPx * 1.5;
	float gx = luma(ph(P, crop, q + vec2(e, 0.0))) - luma(ph(P, crop, q - vec2(e, 0.0)));
	float gy = luma(ph(P, crop, q + vec2(0.0, e))) - luma(ph(P, crop, q - vec2(0.0, e)));
	float line = smoothstep(0.05, 0.22, length(vec2(gx, gy))) * c * c * c;
	vec3 tint = mix(vec3(0.50, 0.65, 1.0), vec3(1.0), smoothstep(0.1, 0.9, l));
	float grain = mix(0.5 + 1.1 * h21(cell + tt * 1.9 + 3.0), 1.0, c);
	vec3 col = vec3(0.010, 0.018, 0.048) + tint * pow(l, 1.25) * 0.95 * grain;
	// where the edge of the thing could be: a wide band while unsure, closing on the edge itself
	float sd = (mp(M, q + off * 0.5).r - 0.5) * 0.0911;
	float wd = 0.003 + 0.045 * sp;
	float band = exp(-sd * sd / (wd * wd)) * (1.0 - c * c * c);
	col += vec3(0.36, 0.62, 1.0) * band * (0.25 + 0.55 * h21(cell + tt * 5.3 + 9.0));
	col += vec3(0.55, 0.80, 1.0) * line * 0.9;
	return col;
}

// ---------------------------------------------------------------- Learning (map: r kind / 8, g a mark per part, b part)
vec3 kindCol(float k) {
	if (k < 1.5) return vec3(1.000, 0.690, 0.160);
	if (k < 2.5) return vec3(0.320, 0.800, 0.960);
	if (k < 3.5) return vec3(1.000, 0.400, 0.330);
	if (k < 4.5) return vec3(0.420, 0.880, 0.400);
	if (k < 5.5) return vec3(0.470, 0.500, 1.000);
	return vec3(0.960, 0.520, 0.860);
}
vec3 partCol(sampler2D M, ivec2 p, vec3 ground, float shade) {
	vec4 t = texelFetch(M, p, 0);
	float k = floor(t.r * 8.0 + 0.5);
	if (k < 0.5) return ground;
	// unsorted, a part has any of the six colours; sorted, the colour of its kind
	float done = smoothstep(0.0, 0.14, uSettle * 1.2 - t.g * 0.9);
	vec3 any = kindCol(1.0 + floor(fract(t.g * 7.31 + 0.17) * 6.0));
	return mix(any * 0.8, kindCol(k), done) * shade;
}
vec3 eyeLearn(sampler2D P, sampler2D M, vec3 crop, vec2 q) {
	vec3 pc = ph(P, crop, q);
	float l = luma(pc);
	vec3 ground = vec3(0.016, 0.020, 0.030) + pc * 0.2;
	float shade = 0.26 + 1.05 * pow(l, 0.8);
	vec2 sz = vec2(textureSize(M, 0));
	vec2 t = q / vec2(uAsp, 1.0) * sz - 0.5;
	ivec2 i = ivec2(floor(t));
	vec2 f = fract(t);
	ivec2 hi = ivec2(sz) - 1;
	vec3 c00 = partCol(M, clamp(i, ivec2(0), hi), ground, shade);
	vec3 c10 = partCol(M, clamp(i + ivec2(1, 0), ivec2(0), hi), ground, shade);
	vec3 c01 = partCol(M, clamp(i + ivec2(0, 1), ivec2(0), hi), ground, shade);
	vec3 c11 = partCol(M, clamp(i + ivec2(1, 1), ivec2(0), hi), ground, shade);
	return mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y);
}

// ---------------------------------------------------------------- Control (map: r depth inside the pipe, g b place along it)
const vec2 VALVE[3] = vec2[3](vec2(1673.0, 615.0), vec2(1944.0, 615.0), vec2(2219.0, 615.0));
vec3 eyeCtl(sampler2D P, sampler2D M, vec3 crop, vec2 q) {
	vec4 m = mp(M, q);
	vec3 pc = ph(P, crop, q);
	vec3 col = vec3(0.014, 0.024, 0.038) + pc * vec3(0.40, 0.52, 0.64) * 0.5;
	vec2 p = q * 1536.0;
	float rate = uRate.x, run = uFlow.x;
	if (p.y > 425.0 && p.y < 1085.0 && p.x > 1630.0) {
		if (p.x < 1807.0) { rate = uRate.y; run = uFlow.y; }
		else if (p.x < 2067.0) { rate = uRate.z; run = uFlow.z; }
		else { rate = uRate.w; run = uFlow.w; }
	}
	float u = 1.0 - m.r;                              // 0 on the axis of the pipe, 1 at its wall
	float inside = smoothstep(0.0, 0.07, m.r);
	float along = atan(m.b - 0.5, m.g - 0.5) / 6.2832;
	float v = u * 2.55, lane = floor(v + 0.5);
	float line = smoothstep(0.19, 0.06, abs(v - lane)) * step(lane, 2.5) * inside;
	float d = fract(along - run + lane * 0.37);
	float head = pow(d, 5.0);
	col = mix(col, col * 0.5 + vec3(0.0, 0.012, 0.022), inside * 0.7);
	col += vec3(0.20, 0.50, 0.72) * line * (0.14 + 0.5 * rate);
	col += vec3(0.80, 0.97, 1.00) * line * head * (0.2 + 1.45 * rate);
	col += vec3(0.30, 0.62, 0.85) * inside * smoothstep(0.2, 0.07, m.r) * 0.55;
	// each actuator shows how far it holds its valve open
	for (int i = 0; i < 3; i++) {
		float r = length(p - VALVE[i]);
		float open = i == 0 ? uRate.y : i == 1 ? uRate.z : uRate.w;
		col += vec3(0.55, 0.92, 1.0) * (smoothstep(30.0, 14.0, r) * open * 1.1 + smoothstep(5.0, 0.0, abs(r - 44.0)) * 0.45
		     + smoothstep(120.0, 20.0, r) * open * 0.16);
	}
	return col;
}

vec3 eye(int id, sampler2D P, sampler2D M, vec3 crop, vec2 q) {
	if (id == 0) return eyeHeat(P, M, crop, q);
	if (id == 1) return eyeMol(P, M, crop, q);
	if (id == 2) return eyeInf(P, M, crop, q);
	if (id == 3) return eyeLearn(P, M, crop, q);
	if (id == 4) return eyeCtl(P, M, crop, q);
	return ph(P, crop, q) * 1.1 + 0.012;
}

void main() {
	vec2 f = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
	vec2 sc = f / uRes;
	vec2 s = vec2(f.x - 0.5 * uRes.x, f.y) * uPx;
	gPx = uPx * uMapA.x;
	vec3 base = ph(uPhA, uParA, s * uMapA.x + uMapA.yz) * 0.94;

	vec2 dl = s - uLens.xy;
	float R = uLens.z;
	float dist = length(dl);
	float x = dist / R;

	// the lens stands a little above the slab
	float xs = length(dl - vec2(0.010, 0.014) * min(1.0, R * 5.0)) / R;
	base *= 1.0 - 0.5 * uGlass * smoothstep(1.2, 0.97, xs);

	vec3 col = base;
	float aa = 1.5 * uPx / R;
	if (x < 1.0 + aa) {
		float xx = min(x, 1.0);
		vec2 dir = dl / max(dist, 1e-5);
		vec2 sl = uLens.xy + dl * mix(1.0 / uMag, 1.0, pow(xx, 5.0));

		// the next photograph arrives in the glass from the middle outwards, along a ragged front
		float n = vnoise(sl * 6.0 + uTime * 0.04) * 0.62 + vnoise(sl * 21.0) * 0.38;
		float m = uMix <= 0.0 ? 0.0 : smoothstep(0.0, 0.22, uMix * 1.22 - (xx * 0.42 + n * 0.5) * (1.0 - uMix));
		vec2 qa = sl * uMapA.x + uMapA.yz, qb = sl * uMapB.x + uMapB.yz;
		vec3 e = vec3(0.0);
		if (m < 1.0) e = eye(uEyeA, uPhA, uMpA, uParA, qa);
		if (m > 0.0) {
			gPx = uPx * uMapB.x;
			e = mix(e, eye(uEyeB, uPhB, uMpB, uParB, qb), m) + vec3(0.9, 0.95, 1.0) * 0.6 * m * (1.0 - m);
			gPx = uPx * uMapA.x;
		}

		// the glass: a thick edge that bends the slab and splits it into colour
		float rw = min(0.064, 0.021 / R);            // the rim keeps its thickness as the lens opens
		float rim = smoothstep(1.0 - 1.56 * rw, 1.0, xx);
		float bend = rim * rim * rw * R * 5.6;
		vec2 sa = s * uMapA.x + uMapA.yz, bd = dir * bend * uMapA.x;
		vec3 rf = vec3(ph(uPhA, uParA, sa - bd * 1.3).r, ph(uPhA, uParA, sa - bd).g,
		               ph(uPhA, uParA, sa - bd * 0.72).b) * 1.25 + 0.02;
		float edge = smoothstep(1.0 - rw, 1.0 - rw * 0.78, xx) * uGlass;
		e *= 1.0 - 0.4 * uGlass * smoothstep(0.6, 1.0 - rw * 0.94, xx);
		e = mix(e, rf, edge);
		float hl = pow(max(dot(dir, vec2(-0.6, -0.8)), 0.0), 3.0);
		float hl2 = pow(max(dot(dir, vec2(0.6, 0.8)), 0.0), 5.0);
		float w = max(aa, 0.004);
		float inner = smoothstep(w * 1.6, 0.0, abs(xx - (1.0 - rw * 0.89)));
		float outer = smoothstep(1.0 - w * 2.4, 1.0 - w * 0.6, xx);
		e += uGlass * (inner * (0.16 + 0.9 * hl + 0.35 * hl2) + outer * (0.2 + 1.1 * hl + 0.45 * hl2));
		e += uGlass * edge * (0.05 + 0.3 * pow(hl, 3.0) + 0.12 * hl2) * smoothstep(1.0, 1.0 - rw * 0.47, xx);
		e += uGlass * 0.07 * smoothstep(0.9, 0.0, length(dl / R - vec2(-0.36, -0.46)) * 1.25) * (1.0 - edge);
		col = mix(base, e, smoothstep(1.0 + aa, 1.0 - aa, x));
	}

	// press the picture where words stand on it
	col *= 1.0 - uVeil.x * smoothstep(0.17, 0.0, sc.y);
	col *= 1.0 - uVeil.y * smoothstep(0.58, 0.04, sc.x);
	col *= 1.0 - uVeil.z * smoothstep(uVeil.w - 0.1, uVeil.w + 0.1, sc.y);
	col *= 1.0 - uDim;
	col += (h21(gl_FragCoord.xy + 0.37) - 0.5) / 255.0;
	outColor = vec4(col, 1.0);
}
`;
