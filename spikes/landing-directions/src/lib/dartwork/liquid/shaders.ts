// GLSL for the surface. Two programs share one full-screen triangle:
//   STEP  — one step of the 2D wave equation on a height texture (R = height, G = height before)
//   DRAW  — the surface: per pixel, where the view ray meets the plane, the slope of the height
//           field there (the state of the scene, the wave texture, the front), and what a metal
//           with that normal reflects.
// World units: the camera is 1 above the plane, +z runs away from the viewer.

import { CHANNEL, FALL, HILLS, PATH_POINTS } from './terrain.js';

export const VERT = /* glsl */ `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
	vUv = aPos * 0.5 + 0.5;
	gl_Position = vec4(aPos, 0.0, 1.0);
}`;

export const STEP = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uPrev;
uniform vec2 uTexel;
uniform vec4 uPtr;     // pointer segment in uv: from.xy, to.xy
uniform float uPtrAmp;
uniform float uWake;   // scroll speed, pushes a line of water forward from under the viewer
uniform vec3 uDrop;    // uv.xy, amount
uniform float uSeed;
in vec2 vUv;
out vec4 outColor;

void main() {
	vec4 s = texture(uPrev, vUv);
	float h = s.r;
	float before = s.g;
	float lap =
		texture(uPrev, vUv + vec2(uTexel.x, 0.0)).r +
		texture(uPrev, vUv - vec2(uTexel.x, 0.0)).r +
		texture(uPrev, vUv + vec2(0.0, uTexel.y)).r +
		texture(uPrev, vUv - vec2(0.0, uTexel.y)).r - 4.0 * h;
	// h(t+dt) = h + (h - h(t-dt)) * damping + (c dt / dx)^2 * laplacian
	float next = h + (h - before) * 0.9935 + 0.27 * lap;

	if (uPtrAmp > 0.0) {
		vec2 a = uPtr.xy, b = uPtr.zw;
		vec2 ab = b - a;
		float t = clamp(dot(vUv - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
		float d = length(vUv - (a + ab * t)) / uTexel.x;
		next -= uPtrAmp * exp(-d * d / 7.0);
	}
	if (uWake > 0.0) {
		float d = (vUv.y - 0.045) / 0.016;
		float across = 0.55 + 0.45 * sin(vUv.x * 23.0 + uSeed) * sin(vUv.x * 7.3 - uSeed * 0.7);
		next += uWake * across * exp(-d * d);
	}
	if (uDrop.z > 0.0) {
		float d = length(vUv - uDrop.xy) / uTexel.x;
		next -= uDrop.z * exp(-d * d / 9.0);
	}

	// The rim soaks waves up instead of sending them back.
	vec2 rim = smoothstep(vec2(0.0), vec2(0.035), vUv) * smoothstep(vec2(0.0), vec2(0.035), 1.0 - vUv);
	next *= mix(0.9, 1.0, rim.x * rim.y);

	outColor = vec4(clamp(next, -4.0, 4.0), h, 0.0, 1.0);
}`;

const N_HILLS = HILLS.length;
const f = (v: number) => v.toFixed(4);

export const DRAW = /* glsl */ `#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uT;
uniform float uTan;      // tan(half the vertical field of view)
uniform vec2 uPitch;     // sin, cos of the downward pitch
uniform float uPx;       // angle one pixel covers
uniform int uA, uB;      // state behind the front, state beyond it
uniform float uUA, uUB;  // how far each has run, 0..1
uniform float uFront;    // 0: all A, 1: all B
uniform float uDrift;    // how far the scroll has carried the surface toward the viewer
uniform vec2 uFocus;     // where the one-point states sit, in plane coordinates
uniform vec4 uCalm[3];   // rectangles in pixels (x0, y0, x1, y1) where the surface lies still
uniform vec2 uCalmK[3];  // strength, softness in pixels
uniform sampler2D uSim;
uniform float uSimOn;
uniform vec4 uDom;       // wave texture on the plane: min.xz, size.xz
uniform float uSimTexel;
uniform float uGlow;     // brightness of the horizon
uniform vec4 uHill[${N_HILLS}];
uniform vec2 uPath[${PATH_POINTS}];
uniform float uPathLen;
uniform float uDetail;   // 1 on a desktop, lower on small or slow devices

in vec2 vUv;
out vec4 outColor;

const float PI = 3.14159265;
const float FALL_SLOPE = ${f(FALL.slope)}, FALL_REACH = ${f(FALL.reach)}, FALL_ROUND = ${f(FALL.round)};
const float CH_WALL = ${f(CHANNEL.wall)}, CH_REACH = ${f(CHANNEL.reach)}, CH_SWING = ${f(CHANNEL.swing)}, CH_TURN = ${f(CHANNEL.turn)};

// What the states add besides height.
float gTemp;   // -1 cool .. +1 warm, weighted
float gTempW;
float gInk;    // the bright stream
float gShade;  // multiplies the reflection (depth of a valley, the crease of a facet)
float gSatin;  // how far the metal has hardened from a mirror to a satin finish
float gFace;   // a tone of its own for the facet under the pixel, -0.5..0.5

float hash1(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}
vec2 hash2(vec2 p) {
	float n = hash1(p);
	return vec2(n, hash1(p + n + 17.13));
}

float fall(float lo, float hi, float x) {
	return 1.0 - smoothstep(lo, hi, x);
}

// 1 where a feature of this size is wider than a few pixels, 0 where it would alias.
float lod(float size, float fp) {
	return smoothstep(2.2 * fp, 6.5 * fp, size);
}

// One travelling wave: (height, d/dx, d/dz). amp is the height as a share of the wavelength.
vec3 wave(vec2 p, float ang, float lam, float speed, float amp, float ph, float fp) {
	float k = 2.0 * PI / lam;
	vec2 d = vec2(sin(ang), -cos(ang));
	float s = (dot(p, d) - speed * uT) * k + ph;
	float a = amp * lam * lod(lam, fp);
	return a * vec3(sin(s), cos(s) * k * d.x, cos(s) * k * d.y);
}

// ---- open: long waves from every direction -------------------------------------------------
vec3 stOpen(vec2 p, float fp) {
	vec2 q = p + vec2(0.0, uDrift);
	q += 0.2 * vec2(sin(q.y * 0.9 + uT * 0.11), sin(q.x * 0.8 - uT * 0.09));
	vec3 r = wave(q, 0.35, 2.9, 0.22, 0.0190, 0.0, fp);
	r += wave(q, -0.95, 1.9, 0.19, 0.0180, 1.3, fp);
	r += wave(q, 2.3, 1.27, 0.16, 0.0165, 4.1, fp);
	r += wave(q, -2.55, 0.84, 0.14, 0.0135, 2.2, fp);
	if (uDetail > 0.6) {
		r += wave(q, 1.25, 0.53, 0.12, 0.0095, 5.3, fp);
		r += wave(q, -0.2, 0.34, 0.1, 0.0060, 0.7, fp);
	}
	return r;
}

// ---- settle: rings from many sources close on one point ------------------------------------
// The spread of the sources and the reach of the rings follow sigma = 1 / sqrt(1 + n), the
// standard deviation of a normal posterior after n observations of unit noise on a unit prior.
const vec2 XI[6] = vec2[6](
	vec2(-0.9, 0.5), vec2(0.7, 1.1), vec2(1.2, -0.4), vec2(-0.3, -1.0), vec2(-1.3, -0.5), vec2(0.4, 0.2)
);
vec3 stSettle(vec2 p, float u, float fp) {
	float sg = 1.0 / sqrt(1.0 + u * u * 38.0);
	float meet = 1.0 - smoothstep(0.5, 0.94, u);
	const float lam = 0.31;
	float K = 2.0 * PI / lam;
	float s = 0.16 + 1.25 * sg;
	float amp = 0.0056 * mix(0.4, 1.0, meet) * lod(lam, fp);
	vec3 r = vec3(0.0);
	for (int i = 0; i < 6; i++) {
		vec2 v = p - (uFocus + 1.7 * sg * meet * XI[i]);
		float d = length(v) + 1e-4;
		float e = exp(-d * d / (2.0 * s * s));
		float ph = K * d + 1.5 * uT + float(i) * 1.9 * meet;
		float dr = (-K * sin(ph) - d / (s * s) * cos(ph)) * e;
		r += vec3(cos(ph) * e, dr * v / d);
	}
	return r * amp + stOpen(p, fp) * sg * sg;
}

// ---- valley: facets refine into a terrain, one stream runs down it -------------------------
// The same function as terrain.ts, where the stream's path is found by gradient descent.
vec3 terrain(vec2 p) {
	vec2 v = p - uFocus;
	float q = sqrt(v.y * v.y + FALL_ROUND * FALL_ROUND);
	float th = tanh((q - FALL_ROUND) / FALL_REACH);
	vec3 r = vec3(FALL_SLOPE * FALL_REACH * th, 0.0, FALL_SLOPE * (1.0 - th * th) * v.y / q);

	float d = v.x - CH_SWING * sin(CH_TURN * v.y);
	float den = 1.0 + d * d / (CH_REACH * CH_REACH);
	float gd = CH_WALL * 2.0 * d / (den * den);
	r += vec3(CH_WALL * d * d / den, gd, -gd * CH_SWING * CH_TURN * cos(CH_TURN * v.y));

	for (int i = 0; i < ${N_HILLS}; i++) {
		vec2 c = v - uHill[i].xy;
		float s2 = uHill[i].z * uHill[i].z;
		float e = uHill[i].w * exp(-dot(c, c) / (2.0 * s2));
		r += vec3(e, -e * c / s2);
	}
	return r;
}
float valleyRise(float u) {
	return 0.34 + 0.66 * smoothstep(0.0, 0.3, u);
}
// The slope of the flat triangle over p on an equilateral grid of side L, and the distance to
// its nearest edge.
vec3 facet(vec2 p, float L) {
	vec2 q = p - uFocus;
	float b = q.y / (L * 0.8660254);
	float a = q.x / L - 0.5 * b;
	vec2 ij = floor(vec2(a, b));
	vec2 fr = vec2(a, b) - ij;
	bool low = fr.x + fr.y < 1.0;
	vec2 v0 = low ? ij : ij + 1.0;
	vec2 v1 = low ? ij + vec2(1.0, 0.0) : ij + vec2(0.0, 1.0);
	vec2 v2 = low ? ij + vec2(0.0, 1.0) : ij + vec2(1.0, 0.0);
	#define AT(v) terrain(uFocus + vec2((v.x + 0.5 * v.y) * L, v.y * L * 0.8660254)).x
	float h0 = AT(v0), h1 = AT(v1), h2 = AT(v2);
	float sgn = low ? 1.0 : -1.0;
	float gx = sgn * (h1 - h0) / L;
	float gz = (sgn * (h2 - h0) - gx * L * 0.5) / (L * 0.8660254);
	float edge = low ? min(min(fr.x, fr.y), 1.0 - fr.x - fr.y) : min(min(1.0 - fr.x, 1.0 - fr.y), fr.x + fr.y - 1.0);
	gFace = hash1(ij * 1.37 + (low ? 0.0 : 7.9) + L) - 0.5;
	return vec3(gx, gz, edge * L * 0.8660254);
}
vec3 stValley(vec2 p, float u, float fp, float w) {
	float rise = valleyRise(u);
	vec3 t = terrain(p);
	gShade *= mix(1.0, mix(0.55, 1.1, smoothstep(-0.02, 0.5, t.x * rise)), w);
	gSatin += 0.5 * w;

	// Coarse triangles first; each pass halves them, until the surface is smooth.
	float cut = 1.0 - smoothstep(0.38, 0.52, u);
	if (cut > 0.0) {
		float r = clamp((u - 0.03) / 0.31, 0.0, 1.0) * 3.0;
		float lv = min(floor(r), 2.0);
		float fr = uDetail > 0.6 ? smoothstep(0.3, 0.7, r - lv) : step(0.5, r - lv);
		float La = 1.3 / exp2(lv), Lb = La * 0.5;
		float lw = max(fp * 1.3, 0.005);
		vec2 g = t.yz;
		float crease = 0.0, tone = 0.0;
		if (fr < 1.0) {
			vec3 fa = facet(p, La);
			float wa = lod(La * 0.45, fp) * (1.0 - fr);
			g = mix(g, fa.xy, wa);
			crease += (1.0 - smoothstep(0.0, lw, fa.z)) * wa;
			tone += gFace * wa;
		}
		if (fr > 0.0) {
			vec3 fb = facet(p, Lb);
			float wb = lod(Lb * 0.45, fp) * fr;
			g = mix(g, fb.xy, wb);
			crease += (1.0 - smoothstep(0.0, lw, fb.z)) * wb;
			tone += gFace * wb;
		}
		t.yz = mix(t.yz, g, cut);
		gShade *= (1.0 - 0.3 * crease * cut * w) * (1.0 + 0.9 * tone * cut * w);
	}
	t *= rise;

	// Distance to the path, and how far along it the nearest point is.
	vec2 v = p - uFocus;
	float best = 1e9;
	float arc = 0.0;
	vec2 away = vec2(0.0);
	float seg = uPathLen / float(${PATH_POINTS - 1});
	for (int i = 0; i < ${PATH_POINTS - 1}; i++) {
		vec2 a = uPath[i], ab = uPath[i + 1] - a;
		float k = clamp(dot(v - a, ab) / dot(ab, ab), 0.0, 1.0);
		vec2 off = v - (a + ab * k);
		float d = dot(off, off);
		if (d < best) {
			best = d;
			arc = (float(i) + k) * seg;
			away = off;
		}
	}
	float run = smoothstep(0.3, 0.86, u);
	float head = uPathLen * run;
	float on = fall(head - 0.22, head, arc) * step(0.001, run);
	float wd = 0.034;
	float bead = exp(-best / (2.0 * wd * wd)) * on;
	float pulse = 0.72 + 0.28 * sin(arc * 13.0 - uT * 2.6);
	t += 0.016 * bead * lod(wd * 3.0, fp) * vec3(1.0, -away / (wd * wd));
	float cw = max(0.4 * wd, 0.7 * fp);
	float core = exp(-best / (2.0 * cw * cw)) * (0.4 * wd / cw);
	// Where it comes to rest, a small pool.
	vec2 rest = v - uPath[${PATH_POINTS - 1}];
	float pool = smoothstep(0.84, 0.99, u) * exp(-dot(rest, rest) / (2.0 * 0.09 * 0.09));
	gInk += w * (core * on * pulse + pool);
	return t;
}

// ---- lattice: grains of a honeycomb lattice freeze one after another -----------------------
vec3 stLattice(vec2 p, float u, float fp, float w) {
	vec2 q = p + vec2(0.0, uDrift);
	const float G = 1.3;
	vec2 gq = q / G;
	vec2 cell = floor(gq);
	float f1 = 1e9, f2 = 1e9;
	vec2 id = vec2(0.0), s1 = vec2(0.0), s2 = vec2(0.0);
	for (int j = -1; j <= 1; j++) {
		for (int i = -1; i <= 1; i++) {
			vec2 c = cell + vec2(float(i), float(j));
			vec2 site = (c + 0.12 + 0.76 * hash2(c)) * G;
			float d = distance(q, site);
			if (d < f1) {
				f2 = f1; s2 = s1;
				f1 = d; s1 = site; id = c;
			} else if (d < f2) {
				f2 = d; s2 = site;
			}
		}
	}
	float rnd = hash1(id + 3.1);
	float frozen = smoothstep(0.0, 0.14, u - (-0.3 + 0.82 * rnd));

	// Each grain lies at its own small tilt and turns its lattice its own way.
	vec2 tilt = (hash2(id + 7.3) - 0.5) * 0.17;
	vec3 r = vec3(dot(tilt, q - s1), tilt);
	float phi = hash1(id + 11.7) * (PI / 3.0);
	const float a0 = 0.105;
	float K = 4.0 * PI / (1.7320508 * a0);
	float f = 0.0;
	vec2 df = vec2(0.0);
	for (int i = 0; i < 3; i++) {
		float an = phi + float(i) * (PI / 3.0);
		vec2 d = vec2(cos(an), sin(an));
		float ph = K * dot(d, q - s1);
		f += cos(ph);
		df += sin(ph) * K * d;
	}
	// 1 on an atom, 0 in the hollow between three of them.
	float n = (f + 1.5) / 4.5;
	float al = 0.0085 * lod(a0 * 0.8, fp);
	r += al * vec3(n * n, -2.0 * n * df / 4.5);

	// The seam between two grains.
	float e = f2 - f1;
	float groove = 0.012 * exp(-e * e / (0.05 * 0.05)) * lod(0.1, fp);
	vec2 de = (q - s2) / max(f2, 1e-4) - (q - s1) / max(f1, 1e-4);
	r += groove * vec3(-1.0, 2.0 * e / (0.05 * 0.05) * de);

	gSatin += 0.3 * w * frozen;
	return mix(stOpen(p, fp) * 0.55, r, frozen);
}

// ---- cells: convection, rising in the middle of each cell and sinking at its rim -----------
vec2 cellsAt(vec2 q, float fp) {
	const float C = 1.08;
	vec2 gq = q / C;
	vec2 cell = floor(gq);
	float f1 = 1e9, f2 = 1e9;
	for (int j = -1; j <= 1; j++) {
		for (int i = -1; i <= 1; i++) {
			vec2 c = cell + vec2(float(i), float(j));
			vec2 h = hash2(c);
			vec2 site = (c + 0.5 + 0.3 * vec2(sin(uT * 0.21 + 6.283 * h.x), cos(uT * 0.17 + 6.283 * h.y))) * C;
			float d = distance(q, site);
			if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
		}
	}
	float e = f2 - f1;
	float r = f1 / (0.62 * C);
	float dome = 0.046 * (1.0 - min(r * r, 1.4));
	float seam = -0.03 * exp(-e * e / (0.075 * 0.075));
	float ripple = 0.0032 * sin(2.0 * PI * f1 / 0.115 - 2.1 * uT) * smoothstep(0.04, 0.2, f1) * smoothstep(0.0, 0.12, e) * lod(0.115, fp);
	float temp = 1.0 - 2.0 * smoothstep(0.05, 1.0, r);
	return vec2(dome + seam + ripple, temp);
}
vec3 stCells(vec2 p, float u, float fp, float w) {
	vec2 q = p + vec2(0.0, uDrift);
	float on = 0.3 + 0.7 * smoothstep(0.0, 0.4, u);
	float e = max(0.004, fp * 0.8);
	vec2 c = cellsAt(q, fp);
	float hx = cellsAt(q + vec2(e, 0.0), fp).x;
	float hz = cellsAt(q + vec2(0.0, e), fp).x;
	float fade = lod(0.5, fp);
	gTemp += w * on * c.y * fade;
	gTempW += w * on * fade;
	return on * fade * vec3(c.x, (hx - c.x) / e, (hz - c.x) / e) + stOpen(p, fp) * 0.12;
}

// ---- steady: rough water, and a lane held level through it ---------------------------------
// The lane swings like a damped response as the scene runs, and reaches further ahead.
vec3 stSteady(vec2 p, float u, float fp) {
	float damp = exp(-3.4 * u);
	float xc = uFocus.x * 0.55
		+ 0.75 * damp * cos(8.5 * u)
		+ 0.5 * damp * sin(p.y * 0.85 - uT * 0.3 + 1.0);
	float reach = mix(1.6, 40.0, pow(smoothstep(0.0, 0.62, u), 2.0));
	float on = 1.0 - smoothstep(reach * 0.75, reach, p.y);
	float wd = 0.4;
	float lane = (1.0 - smoothstep(0.5 * wd, 1.3 * wd, abs(p.x - xc))) * on;
	float rough = mix(1.2, 0.7, smoothstep(0.62, 1.0, u));
	return stOpen(p, fp) * rough * (1.0 - 0.975 * lane);
}

// ---- align: crossed waves turn into one even train -----------------------------------------
vec3 stAlign(vec2 p, float u, float fp) {
	vec2 q = p + vec2(0.0, uDrift);
	float o = smoothstep(0.08, 0.8, u);
	float amp = 0.034 / mix(2.3, 5.0, o);
	vec3 r = vec3(0.0);
	r += wave(q, 0.9 * (1.0 - o), mix(2.4, 0.92, o), 0.24, amp, 0.0, fp);
	r += wave(q, -1.3 * (1.0 - o), mix(1.5, 0.92, o), 0.24, amp, 2.1 * (1.0 - o), fp);
	r += wave(q, 2.4 * (1.0 - o), mix(1.05, 0.92, o), 0.24, amp, 4.4 * (1.0 - o), fp);
	r += wave(q, -2.2 * (1.0 - o), mix(0.7, 0.92, o), 0.24, amp, 1.2 * (1.0 - o), fp);
	r += wave(q, 0.3 * (1.0 - o), mix(0.48, 0.92, o), 0.24, amp, 5.6 * (1.0 - o), fp);
	return r;
}

// ---- swell, still --------------------------------------------------------------------------
vec3 stSwell(vec2 p, float fp) {
	vec2 q = p + vec2(0.0, uDrift);
	return wave(q, 0.3, 3.7, 0.2, 0.0075, 0.0, fp) + wave(q, -0.75, 2.3, 0.16, 0.0062, 1.7, fp)
		+ wave(q, 1.6, 1.3, 0.12, 0.0028, 3.9, fp);
}
vec3 stStill(vec2 p, float fp) {
	vec2 q = p + vec2(0.0, uDrift);
	return wave(q, 0.2, 4.6, 0.14, 0.0022, 0.0, fp) + wave(q, -1.1, 2.9, 0.1, 0.0016, 2.0, fp);
}

vec3 state(int id, float u, vec2 p, float fp, float w) {
	if (id == 0) return stOpen(p, fp);
	if (id == 1) return stSettle(p, u, fp);
	if (id == 2) return stValley(p, u, fp, w);
	if (id == 3) return stLattice(p, u, fp, w);
	if (id == 4) return stCells(p, u, fp, w);
	if (id == 5) return stSteady(p, u, fp);
	if (id == 6) return stAlign(p, u, fp);
	if (id == 7) return stSwell(p, fp);
	return stStill(p, fp);
}

// ---- what the metal reflects ---------------------------------------------------------------
// wide: how much of the broad glow above the horizon is there. The metal sees all of it; the
// eye, looking straight at the sky, sees a thin line of light under a dark sky.
vec3 env(vec3 r, float wide, float line) {
	float e = max(r.y, 0.0);
	float az = atan(r.x, r.z);
	vec3 col = mix(vec3(0.0085, 0.0098, 0.0115), vec3(0.0016, 0.0019, 0.0024), smoothstep(0.0, 0.4, e));
	float lobe = 0.3 + 0.7 * exp(-pow((az - 0.3) / 0.95, 2.0));
	col += vec3(1.0, 0.955, 0.9) * exp(-e / line) * lobe * 0.95 * uGlow;
	col += vec3(0.8, 0.86, 0.94) * exp(-e / 0.1) * lobe * 0.2 * wide * uGlow;
	// A broad soft light high on the left.
	col += vec3(0.8, 0.86, 0.93) * 0.02 * pow(max(dot(r, normalize(vec3(-0.62, 0.55, 0.5))), 0.0), 4.0);
	// Lamps overhead and behind. A flat surface never shows them; a slope facing the viewer does.
	if (e > 0.03) {
		vec2 c = r.xz / e;
		float l1 = fall(0.05, 0.22, abs(c.y - 0.22)) * fall(2.4, 3.6, abs(c.x));
		float l2 = fall(0.2, 0.55, abs(c.y + 0.9)) * fall(0.7, 1.4, abs(c.x - 0.3));
		float l3 = fall(0.04, 0.16, abs(c.x + 1.75)) * smoothstep(-1.2, -0.8, c.y) * fall(0.35, 0.8, c.y);
		float l4 = fall(0.03, 0.13, abs(c.x - 2.3)) * smoothstep(-0.8, -0.4, c.y) * fall(0.3, 0.75, c.y);
		col += vec3(1.0, 0.985, 0.96) * (0.62 * l1 + 0.42 * l2 + 0.5 * l3 + 0.4 * l4);
	}
	return col;
}

float calm(vec2 px, vec2 p) {
	float m = 0.0;
	for (int i = 0; i < 3; i++) {
		if (uCalmK[i].x <= 0.0) continue;
		vec2 c = 0.5 * (uCalm[i].xy + uCalm[i].zw);
		vec2 half_ = 0.5 * (uCalm[i].zw - uCalm[i].xy);
		float d = length(max(abs(px - c) - half_, 0.0));
		d += uCalmK[i].y * 0.3 * (sin(p.x * 3.7 + p.y * 1.9) * sin(p.y * 2.3 - p.x * 1.1 + 2.0));
		m = max(m, uCalmK[i].x * (1.0 - smoothstep(0.0, uCalmK[i].y, d)));
	}
	return m;
}

void main() {
	vec2 px = gl_FragCoord.xy;
	vec2 sc = (px / uRes) * 2.0 - 1.0;
	float aspect = uRes.x / uRes.y;
	vec3 d = normalize(vec3(sc.x * aspect * uTan, sc.y * uTan * uPitch.y - uPitch.x, sc.y * uTan * uPitch.x + uPitch.y));

	vec3 col;
	if (d.y > -0.0006) {
		col = env(vec3(d.x, max(d.y, 0.0), d.z), 0.1, 0.0085);
	} else {
		gTemp = 0.0; gTempW = 0.0; gInk = 0.0; gShade = 1.0; gSatin = 0.0;
		float t = 1.0 / -d.y;
		vec2 p = d.xz * t;

		// Where the front between the two states is, and which side of it this pixel is on.
		float wB = uFront;
		float crest = 0.0, crestG = 0.0;
		if (uFront > 0.0 && uFront < 1.0) {
			float zf = 1.0 / mix(1.0 / 15.0, 1.0 / 0.72, uFront);
			float zc = p.y + zf * 0.07 * (0.6 * sin(p.x * 1.3 + 1.7) + 0.4 * sin(p.x * 2.9 - 0.6));
			wB = smoothstep(-1.0, 1.0, (zc - zf) / (0.1 * zf));
			float wd = 0.17 * zf;
			float x = (zc - zf) / wd;
			float rise = sin(PI * uFront);
			crest = 0.024 * zf * rise * exp(-x * x);
			crestG = crest * (-2.0 * x / wd);
		}

		// The valley has real height: march the ray down onto it.
		float wV = (uA == 2 ? 1.0 - wB : 0.0) + (uB == 2 ? wB : 0.0);
		if (wV > 0.001 && t < 26.0) {
			float rise = (uA == 2 ? valleyRise(uUA) : valleyRise(uUB)) * wV;
			float t0 = (1.0 - 0.8 * rise) / -d.y, t1 = t;
			int steps = uDetail > 0.6 ? 12 : 7;
			float lo = t0, hi = t1;
			for (int i = 1; i <= 12; i++) {
				if (i > steps) break;
				float ti = mix(t0, t1, float(i) / float(steps));
				if (1.0 + d.y * ti <= terrain(d.xz * ti).x * rise) { hi = ti; break; }
				lo = ti;
			}
			for (int i = 0; i < 4; i++) {
				float tm = 0.5 * (lo + hi);
				if (1.0 + d.y * tm <= terrain(d.xz * tm).x * rise) hi = tm; else lo = tm;
			}
			t = 0.5 * (lo + hi);
			p = d.xz * t;
		}

		float fp = t * t * uPx;
		vec3 hg = vec3(0.0);
		if (wB < 0.999) hg += (1.0 - wB) * state(uA, uUA, p, fp, 1.0 - wB);
		if (wB > 0.001) hg += wB * state(uB, uUB, p, fp, wB);

		float still = calm(px, p);
		hg *= 1.0 - 0.985 * still;
		gInk *= 1.0 - still;

		if (uSimOn > 0.5) {
			vec2 uv = (p - uDom.xy) / uDom.zw;
			if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
				vec2 tx = vec2(1.0) / vec2(textureSize(uSim, 0));
				float hx = texture(uSim, uv + vec2(tx.x, 0.0)).r - texture(uSim, uv - vec2(tx.x, 0.0)).r;
				float hz = texture(uSim, uv + vec2(0.0, tx.y)).r - texture(uSim, uv - vec2(0.0, tx.y)).r;
				// The near edge starts further in: the line the scroll pushes off from lies under
				// the viewer and only the wave that leaves it should be seen (tall screens look
				// almost straight down at it).
				vec2 rim = smoothstep(vec2(0.0, 0.05), vec2(0.06, 0.12), uv) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - uv);
				float k = 0.0125 / (2.0 * uSimTexel) * rim.x * rim.y * lod(uSimTexel * 5.0, fp) * (1.0 - 0.6 * still);
				hg.yz += vec2(hx, hz) * k;
			}
		}
		hg.z += crestG * (1.0 - 0.8 * still);

		vec3 n = normalize(vec3(-hg.y, 1.0, -hg.z));
		vec3 r = reflect(d, n);
		r.y = abs(r.y);
		float facing = clamp(dot(-d, n), 0.0, 1.0);
		float fres = mix(0.8, 1.0, pow(1.0 - facing, 5.0));

		vec3 metal = vec3(0.93, 0.95, 0.985);
		float temp = gTempW > 0.0 ? gTemp / gTempW : 0.0;
		vec3 warm = vec3(1.0, 0.8, 0.56), cool = vec3(0.66, 0.82, 1.0);
		metal = mix(metal, mix(cool, warm, temp * 0.5 + 0.5), 0.7 * gTempW);

		// Hardened metal is less of a mirror: it takes light from the horizon like a satin finish.
		float satin = clamp(gSatin, 0.0, 1.0) * (1.0 - 0.8 * still);
		vec3 lit = vec3(0.012 + 0.9 * pow(max(dot(n, normalize(vec3(-0.5, 0.2, 0.84))), 0.0), 2.6));
		col = (env(r, 1.0, 0.022) * fres * (1.0 - 0.6 * satin) + lit * satin) * metal * gShade;
		// Heat shows where a cell wells up.
		col += vec3(1.0, 0.52, 0.2) * 0.14 * gTempW * pow(max(temp, 0.0), 2.0) * (1.0 - 0.7 * still);
		col += vec3(1.0, 0.97, 0.92) * 1.5 * gInk;

		// Distance takes the surface into the light of the horizon.
		float fog = 1.0 - exp(-max(t - 7.0, 0.0) * 0.04);
		col = mix(col, env(normalize(vec3(d.x, 0.0, d.z)), 0.6, 0.022) * 0.8, fog * 0.9);
	}

	col = 1.0 - exp(-col * 1.7);
	col = pow(col, vec3(1.0 / 2.2));
	col = mix(col, col * col * (3.0 - 2.0 * col), 0.35);
	col += (hash1(px + fract(uT) * 61.0) - 0.5) / 255.0;
	outColor = vec4(col, 1.0);
}`;
