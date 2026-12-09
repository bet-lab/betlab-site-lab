/** One full-screen pass. The desk photograph fills the screen; inside the lens the same pixels are
 *  read another way. Every reading is computed from the photograph and from a map that lies on it
 *  exactly (temperature, object mask, group), so nothing shifts at the rim of the glass.
 *
 *  Space: `q` is the photograph in units of its own height (x runs 0…aspect, y runs 0…1). */

export const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uDesk;
uniform sampler2D uMap;   // r temperature, g object mask, b group / 4
uniform vec2 uRes;        // drawing buffer, px
uniform mat2 uM;          // buffer px -> q
uniform vec2 uC;          // q at the centre of the screen
uniform float uAsp;
uniform float uPx;        // q per buffer px
uniform vec3 uLens;       // centre (q), radius (q)
uniform float uMag;
uniform float uGlass;     // 1 a glass lens, 0 the reading covers the desk
uniform int uEyeA;
uniform int uEyeB;
uniform float uMix;
uniform float uTime;
uniform float uSettle;
uniform vec3 uVeil;       // top, bottom, whole
uniform vec4 uZone;       // where the text stands: centre (screen 0..1), half size
uniform float uZoneK;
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
vec3 ph(vec2 q) { return texture(uDesk, q / vec2(uAsp, 1.0)).rgb; }
vec4 mp(vec2 q) { return texture(uMap, q / vec2(uAsp, 1.0)); }
float grp(vec2 q) {
	ivec2 sz = textureSize(uMap, 0);
	ivec2 p = clamp(ivec2(q / vec2(uAsp, 1.0) * vec2(sz)), ivec2(0), sz - 1);
	return floor(texelFetch(uMap, p, 0).b * 4.0 + 0.5);
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

// ---------------------------------------------------------------- Heat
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
vec3 eyeHeat(vec2 q) {
	// warm air rises: the map is read through a slow haze
	vec2 w = vec2(vnoise(q * 13.0 + vec2(0.0, uTime * 0.45)), vnoise(q * 13.0 + vec2(31.0, uTime * 0.45))) - 0.5;
	vec4 a0 = mp(q);
	// the air above the cup moves most
	float air = (1.0 - a0.g) * smoothstep(0.2, 0.42, a0.r);
	vec4 a = mp(q + w * (0.008 + 0.05 * air));
	float l = luma(ph(q));
	float lb = luma(textureLod(uDesk, q / vec2(uAsp, 1.0), 4.5).rgb);
	float T = a.r + (l - 0.2) * (0.06 + 0.2 * a.g) + (l - lb) * 1.5 * a.g;
	T *= 1.0 + 0.5 * air * (vnoise(q * vec2(26.0, 11.0) + vec2(0.0, uTime * 1.1)) - 0.45);
	T += a.g * (1.0 - a.g) * 0.42;
	vec3 c = heatPal(T);
	c *= 0.95 + 0.1 * h21(floor(gl_FragCoord.xy * 0.5) + floor(uTime * 20.0) * 3.1);
	return c;
}

// ---------------------------------------------------------------- Molecules
vec4 hexg(vec2 g) {
	vec2 r = vec2(1.0, 1.7320508), h = r * 0.5;
	vec2 a = mod(g, r) - h, b = mod(g - h, r) - h;
	vec2 gv = dot(a, a) < dot(b, b) ? a : b;
	return vec4(gv, g - gv);
}
vec3 eyeMol(vec2 q) {
	vec3 col = vec3(0.016, 0.024, 0.044);
	{	// the desk: a fine, dim powder
		float s = 104.0;
		vec4 hx = hexg(q * s);
		vec2 cq = hx.zw / s;
		float keep = 1.0 - step(0.5, mp(cq).g);
		float l = luma(ph(cq));
		float ph0 = h21(hx.zw) * 6.2832;
		vec2 v = hx.xy - 0.06 * vec2(sin(uTime * 1.9 + ph0), cos(uTime * 1.5 + ph0 * 1.7));
		float rad = 0.17 + 0.9 * l;
		float d = smoothstep(rad, rad - 0.14, length(v));
		col = mix(col, vec3(0.30, 0.43, 0.62) * (0.4 + 2.2 * l), d * keep);
	}
	{	// the objects: an ordered lattice, each group with its own spacing and direction
		float gid = grp(q);
		float s = 58.0 + 8.0 * mod(gid, 2.0) + 3.0 * gid;
		mat2 R = rot(gid * 0.47 + 0.21);
		vec4 hx = hexg(R * (q * s));
		vec2 cq = (transpose(R) * hx.zw) / s;
		float keep = step(0.5, mp(cq).g);
		vec3 pc = ph(cq);
		float l = luma(pc);
		float ph0 = h21(hx.zw + 5.0) * 6.2832;
		vec2 v = hx.xy - 0.075 * vec2(sin(uTime * 2.6 + ph0), cos(uTime * 2.1 + ph0 * 1.3));
		float bd = min(min(abs(hx.y), abs(hx.x * 0.866 - hx.y * 0.5)), abs(hx.x * 0.866 + hx.y * 0.5));
		vec3 hue = pc / (max(pc.r, max(pc.g, pc.b)) + 0.12);
		vec3 ac = mix(hue, vec3(0.74, 0.87, 1.0), 0.34) * (0.42 + 0.95 * sqrt(l));
		col = mix(col, ac * 0.42, smoothstep(0.075, 0.03, bd) * keep);
		float rad = 0.29 + 0.15 * l;
		float r = length(v) / rad;
		float z = sqrt(max(0.0, 1.0 - r * r));
		float sp = pow(max(0.0, dot(normalize(vec3(v / rad, z + 0.001)), normalize(vec3(-0.5, -0.6, 0.62)))), 14.0);
		vec3 ball = ac * (0.3 + 0.8 * z) + vec3(0.9, 0.95, 1.0) * sp * 0.55;
		col = mix(col, ball, smoothstep(1.0, 0.86, r) * keep);
	}
	return col;
}

// ---------------------------------------------------------------- Inference
vec3 eyeInf(vec2 q) {
	float c = uSettle;
	float sp = (1.0 - c) * (1.0 - c);
	vec2 cell = floor(gl_FragCoord.xy / 2.0);
	float tt = floor(uTime * 14.0);
	vec2 r1 = h22(cell + tt * 7.13), r2 = h22(cell + tt * 3.71 + 11.0);
	vec2 off = (r1 + r2 - 1.0) * sp * 0.15;
	float l = luma(ph(q + off));
	float e = uPx * 1.5;
	float gx = luma(ph(q + vec2(e, 0.0))) - luma(ph(q - vec2(e, 0.0)));
	float gy = luma(ph(q + vec2(0.0, e))) - luma(ph(q - vec2(0.0, e)));
	float line = smoothstep(0.045, 0.2, length(vec2(gx, gy))) * c * c * c;
	vec3 tint = mix(vec3(0.52, 0.66, 1.0), vec3(1.0), smoothstep(0.1, 0.9, l));
	float grain = mix(0.55 + 1.1 * h21(cell + tt * 1.9 + 3.0), 1.0, c);
	vec3 col = vec3(0.012, 0.02, 0.05) + tint * pow(l, 0.85) * 1.2 * grain;
	col += vec3(0.5, 0.78, 1.0) * line * 0.85;
	return col;
}

// ---------------------------------------------------------------- Learning
vec3 grpCol(float g) {
	if (g < 0.5) return vec3(0.105, 0.120, 0.170);
	if (g < 1.5) return vec3(1.000, 0.640, 0.180);
	if (g < 2.5) return vec3(0.240, 0.470, 1.000);
	if (g < 3.5) return vec3(0.180, 0.850, 0.780);
	return vec3(0.640, 0.900, 0.250);
}
vec3 eyeLearn(vec2 q) {
	float s = 62.0;
	vec2 g = q * s, ig = floor(g), fg = fract(g);
	float d1 = 9.0, d2 = 9.0;
	vec2 best = ig;
	vec2 bp = vec2(0.0);
	for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
		vec2 o = vec2(float(i), float(j));
		vec2 pt = o + 0.5 + 0.8 * (h22(ig + o) - 0.5);
		float d = dot(pt - fg, pt - fg);
		if (d < d1) { d2 = d1; d1 = d; best = ig + o; bp = ig + pt; }
		else if (d < d2) { d2 = d; }
	}
	vec2 cq = bp / s;
	vec4 a = mp(cq);
	float l = luma(ph(cq));
	float gid = a.g > 0.5 ? grp(cq) : 0.0;
	float hsh = h21(best + 9.0);
	float k = smoothstep(0.0, 1.0, uSettle * 1.35 - hsh * 0.35);
	vec3 rnd = 0.5 + 0.5 * cos(6.2832 * (hsh + vec3(0.0, 0.33, 0.67)));
	float post = floor(clamp(pow(l, 0.6), 0.0, 0.999) * 4.0) / 3.0;
	vec3 cls = grpCol(gid) * (gid > 0.5 ? 0.46 + 0.66 * post : 0.55 + 0.5 * hsh + 1.2 * post);
	vec3 col = mix(rnd * (0.25 + 0.6 * post + 0.25 * hsh), cls, k);
	float seam = smoothstep(0.07, 0.0, sqrt(d2) - sqrt(d1));
	col *= 1.0 - seam * mix(0.55, 0.16, k);
	return col;
}

// ---------------------------------------------------------------- Control
const int NB = 10;
const vec3 BODY[NB] = vec3[NB](
	vec3(0.3295, 0.2524, 0.170), vec3(1.0124, 0.2900, 0.150), vec3(1.4560, 0.2550, 0.175), vec3(1.4526, 0.7370, 0.185),
	vec3(0.3339, 0.7405, 0.095), vec3(0.2590, 0.6490, 0.095), vec3(0.4090, 0.8320, 0.095),
	vec3(0.6847, 0.4871, 0.038), vec3(0.6340, 0.4310, 0.036), vec3(0.7350, 0.5430, 0.036));
vec3 eyeCtl(vec2 q) {
	float psi = q.y;
	vec2 gr = vec2(0.0, 1.0);
	for (int i = 0; i < NB; i++) {
		vec2 d = q - BODY[i].xy;
		float r2 = dot(d, d), a2 = BODY[i].z * BODY[i].z;
		if (r2 > a2 * 0.6) {
			psi -= a2 * d.y / r2;
			gr -= a2 * vec2(-2.0 * d.x * d.y, r2 - 2.0 * d.y * d.y) / (r2 * r2);
		} else {
			psi -= d.y / 0.6;
			gr.y -= 1.0 / 0.6;
		}
	}
	float N = 58.0;
	float v = psi * N;
	float speed = length(gr);
	float fw = max(speed * N * uPx, 1e-4);
	float f = abs(fract(v) - 0.5);
	float line = smoothstep(fw * 1.5, fw * 0.45, f);
	float id = floor(v + 0.5);
	float s = q.x * 5.0 - uTime * (0.35 + 0.3 * h21(vec2(id, 3.0))) + h21(vec2(id, 1.0)) * 9.0;
	float comet = pow(fract(s), 5.0);
	vec4 a = mp(q);
	vec3 pc = ph(q);
	vec3 col = vec3(0.022, 0.034, 0.050);
	col += vec3(0.30, 0.52, 0.66) * line * (0.42 + 0.3 * clamp(speed - 1.0, 0.0, 1.0));
	col += vec3(0.80, 0.96, 1.00) * line * comet * 1.25;
	vec3 ob = vec3(0.030, 0.042, 0.058) + pc * vec3(0.46, 0.56, 0.66) * 0.75;
	col = mix(col, ob, smoothstep(0.25, 0.75, a.g));
	col += vec3(0.55, 0.88, 1.0) * a.g * (1.0 - a.g) * 1.5;
	return col;
}

vec3 eye(int id, vec2 q) {
	if (id == 0) return eyeHeat(q);
	if (id == 1) return eyeMol(q);
	if (id == 2) return eyeInf(q);
	if (id == 3) return eyeLearn(q);
	return eyeCtl(q);
}

// ---------------------------------------------------------------- every object in its own reading
const vec2 OBJ[6] = vec2[6](
	vec2(0.3295, 0.2524), vec2(0.6847, 0.4871), vec2(0.3339, 0.7405),
	vec2(1.0124, 0.2834), vec2(1.4615, 0.2480), vec2(1.4526, 0.7370));
const int OEYE[6] = int[6](0, 1, 4, 2, 3, 0);
vec3 eyeAll(vec2 q) {
	vec2 w = q + 0.05 * (vec2(vnoise(q * 4.0), vnoise(q * 4.0 + 9.0)) - 0.5);
	float d1 = 9.0, d2 = 9.0;
	int i1 = 0, i2 = 0;
	for (int i = 0; i < 6; i++) {
		float d = length(w - OBJ[i]);
		if (d < d1) { d2 = d1; i2 = i1; d1 = d; i1 = i; }
		else if (d < d2) { d2 = d; i2 = i; }
	}
	vec3 a = eye(OEYE[i1], q);
	float t = smoothstep(0.0, 0.07, d2 - d1);
	if (t < 1.0 && OEYE[i1] != OEYE[i2]) a = mix(mix(a, eye(OEYE[i2], q), 0.5), a, t);
	return a;
}
vec3 eyeAny(int id, vec2 q) { return id == 5 ? eyeAll(q) : eye(id, q); }

void main() {
	vec2 f = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
	vec2 sc = f / uRes;
	vec2 q = uM * (f - 0.5 * uRes) + uC;
	vec3 base = ph(q) * 0.94;

	vec2 dl = q - uLens.xy;
	float R = uLens.z;
	float dist = length(dl);
	float x = dist / R;

	// the lens stands a little above the desk
	float xs = length(dl - vec2(0.010, 0.014) * min(1.0, R * 5.0)) / R;
	base *= 1.0 - 0.5 * uGlass * smoothstep(1.2, 0.97, xs);

	vec3 col = base;
	float aa = 1.5 * uPx / R;
	if (x < 1.0 + aa) {
		float xx = min(x, 1.0);
		vec2 dir = dl / max(dist, 1e-5);
		vec2 ql = uLens.xy + dl * mix(1.0 / uMag, 1.0, pow(xx, 5.0));

		// one reading gives way to the next from the middle outwards, along a ragged front
		float n = vnoise(ql * 6.0 + uTime * 0.04) * 0.62 + vnoise(ql * 21.0) * 0.38;
		float m = smoothstep(0.0, 0.25, uMix * 1.25 - (xx * 0.35 + n * 0.5) * (1.0 - uMix));
		vec3 e;
		if (uEyeA == uEyeB || m <= 0.0) e = eyeAny(uEyeA, ql);
		else if (m >= 1.0) e = eyeAny(uEyeB, ql);
		else {
			e = mix(eyeAny(uEyeA, ql), eyeAny(uEyeB, ql), m);
			e += vec3(0.9, 0.95, 1.0) * 0.5 * m * (1.0 - m);
		}

		// the glass: a thick edge that bends the desk and splits it into colour
		float rim = smoothstep(0.90, 1.0, xx);
		float bend = rim * rim * R * 0.36;
		vec3 rf = vec3(ph(q - dir * bend * 1.3).r, ph(q - dir * bend).g, ph(q - dir * bend * 0.72).b) * 1.25 + 0.02;
		float edge = smoothstep(0.936, 0.95, xx) * uGlass;
		e *= 1.0 - 0.4 * uGlass * smoothstep(0.6, 0.94, xx);
		e = mix(e, rf, edge);
		float hl = pow(max(dot(dir, vec2(-0.6, -0.8)), 0.0), 3.0);
		float hl2 = pow(max(dot(dir, vec2(0.6, 0.8)), 0.0), 5.0);
		float w = max(aa, 0.004);
		float inner = smoothstep(w * 1.6, 0.0, abs(xx - 0.943));
		float outer = smoothstep(1.0 - w * 2.4, 1.0 - w * 0.6, xx);
		e += uGlass * (inner * (0.16 + 0.9 * hl + 0.35 * hl2) + outer * (0.2 + 1.1 * hl + 0.45 * hl2));
		e += uGlass * edge * (0.05 + 0.3 * pow(hl, 3.0) + 0.12 * hl2) * smoothstep(1.0, 0.97, xx);
		e += uGlass * 0.07 * smoothstep(0.9, 0.0, length(dl / R - vec2(-0.36, -0.46)) * 1.25) * (1.0 - edge);
		col = mix(base, e, smoothstep(1.0 + aa, 1.0 - aa, x));
	}

	// press the picture where words stand on it
	col *= 1.0 - uVeil.x * smoothstep(0.17, 0.0, sc.y);
	col *= 1.0 - uVeil.y * smoothstep(0.50, 0.74, sc.y);
	vec2 z = (sc - uZone.xy) / uZone.zw;
	col *= 1.0 - uZoneK * smoothstep(1.35, 0.35, length(z));
	col *= 1.0 - uVeil.z;
	col += (h21(gl_FragCoord.xy + 0.37) - 0.5) / 255.0;
	outColor = vec4(col, 1.0);
}
`;
