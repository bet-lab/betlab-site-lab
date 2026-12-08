// GLSL for the surface. Two programs share one full-screen triangle:
//   STEP  — one step of the 2D wave equation on a height texture (R = height, G = height before,
//           B = where the pointer has wiped the surface clear)
//   DRAW  — the surface: per pixel, where the view ray meets the metal, its slope there, and what
//           a metal with that normal reflects of the lights above it.
// World units: the camera is 1 above the plane, +z runs away from the viewer.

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
	float wiped = s.b * 0.9962;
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
		wiped = max(wiped, exp(-d * d / (uTexel.x * uTexel.x * 3.0e5)));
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

	outColor = vec4(clamp(next, -4.0, 4.0), h, wiped, 1.0);
}`;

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
uniform vec2 uFocus;     // where the picture's centre sits, in plane coordinates
uniform vec2 uAxis;      // the way the picture runs into the distance (unit vector on the plane)
uniform float uRelief;   // how far the states in view stand up from the plane
uniform vec4 uBead;      // the bead: sideways offset now, swing of its old track, radius, presence
uniform vec4 uCalm[4];   // rectangles in pixels (x0, y0, x1, y1) where the surface lies still
uniform vec2 uCalmK[4];  // strength, softness in pixels
uniform float uHead;     // height in pixels of the band at the top that the header is read on
uniform sampler2D uSim;
uniform float uSimOn;
uniform vec4 uDom;       // wave texture on the plane: min.xz, size.xz
uniform float uSimTexel;
uniform vec3 uGlow;      // light along the horizon
uniform vec3 uFill;      // fill of the sky
uniform vec3 uHaze;      // what distance fades into
uniform vec2 uKeyAt;     // two soft panels of light: (to the right, up) in radians, (half width, half height, edge), colour
uniform vec3 uKeyBox;
uniform vec3 uKeyCol;
uniform vec2 uBarAt;
uniform vec3 uBarBox;
uniform vec3 uBarCol;
uniform vec3 uTop;       // lamps overhead and behind the viewer
uniform vec3 uRingDir;   // a ring of light with a few bright points on it
uniform vec2 uRing;      // radius, thickness
uniform vec3 uRingCol;
uniform vec3 uMetal;
uniform float uDetail;   // 1 on a desktop, 0.5 on a small device, 0.25 on one that cannot keep up

in vec2 vUv;
out vec4 outColor;

const float PI = 3.14159265;
const int LATTICE = 3, MOLTEN = 4, RESOLVE = 1, PRACTICE = 2, STEADY = 5;

float gStill;  // how still the surface under this pixel is held (words lie on it)
// What a state adds besides height.
vec3 gEmit;    // light of its own
float gHot;    // how hot, 0..1
float gShade;  // multiplies the reflection
float gBlur;   // how fogged the mirror is
float gSatin;  // how far the metal is cut to a satin face instead of a mirror
float gWiped;  // where the pointer has wiped it

float hash1(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}
vec2 hash2(vec2 p) {
	float n = hash1(p);
	return vec2(n, hash1(p + n + 17.13));
}
float vnoise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash1(i), hash1(i + vec2(1.0, 0.0)), f.x), mix(hash1(i + vec2(0.0, 1.0)), hash1(i + 1.0), f.x), f.y);
}
float fall(float lo, float hi, float x) {
	return 1.0 - smoothstep(lo, hi, x);
}
// 1 where a feature of this size is wider than a few pixels, 0 where it would alias.
float lod(float size, float fp) {
	return smoothstep(2.2 * fp, 6.5 * fp, size);
}
float smax(float a, float b, float k) {
	float h = max(k - abs(a - b), 0.0) / k;
	return max(a, b) + h * h * k * 0.25;
}
float cap(float d, float r) {
	float x = d / max(r, 1e-4);
	return r * sqrt(max(1.0 - x * x, 0.0));
}
float seg(vec2 p, vec2 a, vec2 b) {
	vec2 ab = b - a;
	float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
	return length(p - a - ab * t);
}

// One travelling wave. amp is the height as a share of the wavelength.
float wave(vec2 p, float ang, float lam, float speed, float amp, float ph, float fp) {
	float k = 2.0 * PI / lam;
	vec2 d = vec2(sin(ang), -cos(ang));
	return amp * lam * lod(lam, fp) * sin((dot(p, d) - speed * uT) * k + ph);
}

// ---- open: long waves from every direction -------------------------------------------------
float hOpen(vec2 p, float fp) {
	vec2 q = p + vec2(0.0, uDrift);
	q += 0.2 * vec2(sin(q.y * 0.9 + uT * 0.11), sin(q.x * 0.8 - uT * 0.09));
	float h = wave(q, 0.35, 2.9, 0.22, 0.0190, 0.0, fp);
	h += wave(q, -0.95, 1.9, 0.19, 0.0180, 1.3, fp);
	h += wave(q, 2.3, 1.27, 0.16, 0.0165, 4.1, fp);
	h += wave(q, -2.55, 0.84, 0.14, 0.0135, 2.2, fp);
	if (uDetail > 0.6) {
		h += wave(q, 1.25, 0.53, 0.12, 0.0095, 5.3, fp);
		h += wave(q, -0.2, 0.34, 0.1, 0.0060, 0.7, fp);
	}
	return h;
}

// ---- lattice: beads of metal, joined into a honeycomb --------------------------------------
vec2 site(vec2 v, float L) {
	return vec2((v.x + 0.5 * v.y) * L, v.y * L * 0.8660254);
}
float hLattice(vec2 p, float u, float fp) {
	vec2 q = p - uFocus + vec2(0.0, uDrift);
	const float L = 0.5;
	float b = q.y / (L * 0.8660254);
	float a = q.x / L - 0.5 * b;
	vec2 ij = floor(vec2(a, b));
	vec2 fr = vec2(a, b) - ij;
	bool low = fr.x + fr.y < 1.0;
	// The corners of the triangle of the lattice that holds q: an atom sits at its centre, and
	// its three bonds cross the middles of the three sides.
	vec2 w0 = site(low ? ij : ij + 1.0, L), w1 = site(ij + vec2(1.0, 0.0), L), w2 = site(ij + vec2(0.0, 1.0), L);
	vec2 c = (w0 + w1 + w2) / 3.0;

	// The lattice sets from the centre of the picture outward.
	float far = length(c - vec2(0.0, uDrift));
	float g = clamp(u * 3.4 - far * 0.3 + 0.4 + 0.25 * (hash1(c * 3.7) - 0.5), 0.0, 1.0);
	float grow = smoothstep(0.0, 0.5, g), link = smoothstep(0.42, 1.0, g);
	float R = (low ? 0.108 : 0.078) * grow;
	float d = length(q - c);
	float h = cap(d, R) * 0.92;
	if (link > 0.0) {
		float db = min(min(seg(q, c, mix(c, 0.5 * (w0 + w1), link)), seg(q, c, mix(c, 0.5 * (w1 + w2), link))), seg(q, c, mix(c, 0.5 * (w2 + w0), link)));
		// Rounded only where a bond meets its bead: off both, the join adds nothing, so the floor
		// of one triangle of the lattice never stands above the floor of the next.
		float rod = cap(db, 0.034);
		h = mix(max(h, rod), smax(h, rod, 0.022), smoothstep(0.0, 0.012, min(h, rod)));
	}
	// The skirt where a bead meets the surface.
	float sk = max(1.0 - d / (1.3 * R + 1e-4), 0.0);
	h += 0.014 * grow * sk * sk;
	// The liquid between the beads lies down as they set (by place, not by bead, so it has no seams).
	float set = smoothstep(0.0, 0.5, clamp(u * 3.4 - length(q - vec2(0.0, uDrift)) * 0.3 + 0.4, 0.0, 1.0));
	return h * lod(0.17, fp) + hOpen(p, fp) * mix(0.5, 0.035, set);
}

// ---- molten: a melt that wells up in cells, and glows where it does -------------------------
vec2 cellsAt(vec2 q, float fp) {
	const float C = 1.08;
	vec2 gq = q / C;
	vec2 cell = floor(gq);
	float f1 = 1e9, f2 = 1e9;
	for (int j = -1; j <= 1; j++) {
		for (int i = -1; i <= 1; i++) {
			vec2 c = cell + vec2(float(i), float(j));
			vec2 h = hash2(c);
			vec2 s = (c + 0.5 + 0.3 * vec2(sin(uT * 0.21 + 6.283 * h.x), cos(uT * 0.17 + 6.283 * h.y))) * C;
			float d = distance(q, s);
			if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
		}
	}
	float e = f2 - f1;
	float r = f1 / (0.62 * C);
	float dome = 0.046 * (1.0 - min(r * r, 1.4));
	float seam = -0.03 * exp(-e * e / (0.075 * 0.075));
	float ripple = 0.0026 * sin(2.0 * PI * f1 / 0.115 - 2.1 * uT) * smoothstep(0.04, 0.2, f1) * smoothstep(0.0, 0.12, e) * lod(0.115, fp);
	// 1 at the middle of a cell, where it wells up; 0 at its rim, where it sinks.
	float well = pow(1.0 - smoothstep(0.0, 1.05, r), 1.4) * smoothstep(0.0, 0.2, e);
	return vec2(dome + seam + ripple, well);
}
// How hot the melt is: the heat spreads from the centre of the picture.
float heatAt(vec2 p, float u) {
	vec2 v = (p - uFocus) * vec2(1.0, 0.5);
	float R = mix(1.0, 7.2, smoothstep(0.0, 0.95, u));
	float n = 0.22 * sin(p.x * 1.7 + 1.3) * sin(p.y * 1.3 - 0.6 + uDrift);
	return 1.0 - smoothstep(0.2 * R, R, length(v) * (1.0 + n));
}
float hMolten(vec2 p, float u, float fp) {
	vec2 q = p + vec2(0.0, uDrift);
	float on = (0.3 + 0.7 * heatAt(p, u)) * lod(0.5, fp);
	return on * cellsAt(q, fp).x + hOpen(p, fp) * 0.12;
}

// ---- resolve: a fogged mirror clears from the middle of the picture -------------------------
float clearAt(vec2 p, float u) {
	vec2 v = (p - uFocus) * vec2(1.0, 0.62);
	float n = 0.8 * vnoise(p * 1.25 + 3.0) + 0.3 * vnoise(p * 3.3 + 11.0);
	float R = mix(-0.8, 4.4, pow(smoothstep(0.06, 0.66, u), 1.4));
	return smoothstep(-0.35, 0.3, R - length(v) + n - 0.55);
}
float hResolve(vec2 p, float u, float fp) {
	return hOpen(p, fp) * mix(0.02, 0.004, clearAt(p, u));
}

// ---- practice: the same cut form, made again and again --------------------------------------
// q in units of the form's radius; k is how exactly it is made, 0..1.
float form(vec2 q, float k, float seed) {
	float r = length(q);
	float an = atan(q.y, q.x);
	// A lump, not yet round, still moving.
	float loose = 1.0 - k;
	float lump = 1.0 + loose * (0.2 * sin(3.0 * an + seed * 6.0 + uT * 0.9 * loose) + 0.11 * sin(5.0 * an - seed * 9.0 - uT * 0.6 * loose));
	float rr = r / lump;
	float blob = 0.62 * exp(-rr * rr * 2.4);
	// The cut: an eight-sided table, and two rings of facets below it.
	float a8 = mod(an + 0.3927, 0.7854) - 0.3927;
	float b8 = mod(an, 0.7854) - 0.3927;
	float d8 = r * cos(a8) / 0.9239;
	float e8 = r * cos(b8) / 0.9239;
	float cut = max(min(1.0, min((1.0 - d8) / 0.42, (1.16 - e8) / 0.86)), 0.0);
	return mix(blob, cut, smoothstep(0.2, 0.92, k));
}
float hPractice(vec2 p, float u, float fp) {
	vec2 f = uAxis, s = vec2(f.y, -f.x);
	vec2 v = p - uFocus;
	vec2 l = vec2(dot(v, s), dot(v, f));
	float h = 0.0;
	// Five tries in a row. The first is the farthest and the roughest; the last stands at the
	// centre of the picture.
	for (int i = 0; i < 5; i++) {
		float fi = float(i);
		float back = 4.0 - fi;
		vec2 c = vec2(-0.7 * back, 0.55 * back + 0.05 * back * back);
		float from = 0.09 * fi;
		float rise = smoothstep(from, from + 0.09, u);
		float R = 0.42;
		vec2 o = l - c;
		if (rise <= 0.0 || dot(o, o) > R * R * 2.9) continue;
		float k = 0.25 * fi * smoothstep(from + 0.03, from + 0.15, u);
		h = max(h, rise * R * mix(0.3, 0.56, k) * form(o / R, k, fi * 0.37 + 0.2));
	}
	// What was learned here is made at once somewhere else.
	for (int i = 0; i < 2; i++) {
		float fi = float(i);
		vec2 c = i == 0 ? vec2(1.2, 1.7) : vec2(0.1, 3.5);
		float from = 0.52 + 0.08 * fi;
		float rise = smoothstep(from, from + 0.09, u);
		float R = 0.36;
		vec2 o = l - c;
		if (rise <= 0.0 || dot(o, o) > R * R * 2.9) continue;
		h = max(h, rise * R * 0.56 * form(o / R, 1.0, 0.0));
	}
	return h * lod(0.3, fp) + hOpen(p, fp) * 0.3;
}

// ---- steady: rough water, and a bead that holds its line across it --------------------------
// Along the bead's line: x to its right, y ahead of it.
vec2 along(vec2 p) {
	vec2 f = uAxis, s = vec2(f.y, -f.x);
	vec2 v = p - uFocus;
	return vec2(dot(v, s), dot(v, f));
}
// Where the track lies at a distance y behind the bead: it swung wide once, less each time.
float track(float y, float u) {
	float back = max(-y, 0.0);
	float old = uBead.y * (1.0 - exp(-back / 1.1));
	return uBead.x * exp(-back / 0.7) + old * sin(back * 2.3 - uT * 0.6 + 0.6);
}
float hSteady(vec2 p, float u, float fp) {
	vec2 l = along(p);
	float held = smoothstep(0.05, 0.7, u);
	// Ahead of the bead the water is held level along its line, further ahead as the scene runs.
	float reach = mix(1.2, 34.0, held * held);
	float ahead = smoothstep(-0.25, 0.25, l.y);
	float lane = fall(0.3, 0.9, abs(l.x - uBead.x * exp(-max(l.y, 0.0) / 0.8))) * ahead * fall(reach * 0.7, reach, l.y);
	// Behind it, its track: a furrow with a raised lip that fades with distance.
	float tx = l.x - track(l.y, u);
	float age = exp(min(l.y, 0.0) / 5.5) * (1.0 - ahead);
	float wd = uBead.z;
	float furrow = (0.2 * wd * exp(-tx * tx / (wd * wd * 1.1)) - 0.34 * wd * exp(-tx * tx / (wd * wd * 0.26))) * age * lod(wd, fp);
	float hush = max(lane, fall(0.3, 0.9, abs(tx)) * age);
	float rough = mix(1.25, 0.95, held);
	// The skirt where the bead meets the water.
	float d = length(l - vec2(uBead.x, 0.0));
	float skirt = 0.02 * uBead.w * exp(-d * d / (uBead.z * uBead.z * 2.2 + 1e-4));
	return hOpen(p, fp) * rough * (1.0 - 0.96 * hush) + furrow * uBead.w + skirt;
}

// ---- align: crossed waves turn into one even train -----------------------------------------
float hAlign(vec2 p, float u, float fp) {
	vec2 q = p + vec2(0.0, uDrift);
	float o = smoothstep(0.08, 0.8, u);
	float amp = 0.034 / mix(2.3, 5.0, o);
	float h = wave(q, 0.9 * (1.0 - o), mix(2.4, 0.92, o), 0.24, amp, 0.0, fp);
	h += wave(q, -1.3 * (1.0 - o), mix(1.5, 0.92, o), 0.24, amp, 2.1 * (1.0 - o), fp);
	h += wave(q, 2.4 * (1.0 - o), mix(1.05, 0.92, o), 0.24, amp, 4.4 * (1.0 - o), fp);
	h += wave(q, -2.2 * (1.0 - o), mix(0.7, 0.92, o), 0.24, amp, 1.2 * (1.0 - o), fp);
	h += wave(q, 0.3 * (1.0 - o), mix(0.48, 0.92, o), 0.24, amp, 5.6 * (1.0 - o), fp);
	return h;
}

// ---- swell, still --------------------------------------------------------------------------
float hSwell(vec2 p, float fp) {
	vec2 q = p + vec2(0.0, uDrift);
	return wave(q, 0.3, 3.7, 0.2, 0.0085, 0.0, fp) + wave(q, -0.75, 2.3, 0.16, 0.0068, 1.7, fp)
		+ wave(q, 1.6, 1.3, 0.12, 0.0036, 3.9, fp) + wave(q, -2.0, 0.7, 0.1, 0.0022, 2.6, fp);
}
float hStill(vec2 p, float fp) {
	vec2 q = p + vec2(0.0, uDrift);
	return wave(q, 0.2, 4.6, 0.14, 0.0022, 0.0, fp) + wave(q, -1.1, 2.9, 0.1, 0.0016, 2.0, fp);
}

float stateH(int id, float u, vec2 p, float fp) {
	if (id == 0) return hOpen(p, fp);
	if (id == RESOLVE) return hResolve(p, u, fp);
	if (id == PRACTICE) return hPractice(p, u, fp);
	if (id == LATTICE) return hLattice(p, u, fp);
	if (id == MOLTEN) return hMolten(p, u, fp);
	if (id == STEADY) return hSteady(p, u, fp);
	if (id == 6) return hAlign(p, u, fp);
	if (id == 7) return hSwell(p, fp);
	return hStill(p, fp);
}

// The front between the two states: it comes from the horizon to the viewer, with a low crest.
float frontZ() {
	return 1.0 / mix(1.0 / 15.0, 1.0 / 0.62, uFront);
}
float frontAt(vec2 p) {
	if (uFront <= 0.0) return 0.0;
	if (uFront >= 1.0) return 1.0;
	float zf = frontZ();
	float zc = p.y + zf * 0.07 * (0.6 * sin(p.x * 1.3 + 1.7) + 0.4 * sin(p.x * 2.9 - 0.6));
	return smoothstep(-1.0, 1.0, (zc - zf) / (0.1 * zf));
}
float crestAt(vec2 p) {
	if (uFront <= 0.0 || uFront >= 1.0) return 0.0;
	float zf = frontZ();
	float zc = p.y + zf * 0.07 * (0.6 * sin(p.x * 1.3 + 1.7) + 0.4 * sin(p.x * 2.9 - 0.6));
	float x = (zc - zf) / (0.17 * zf);
	return 0.03 * zf * sin(PI * uFront) * exp(-x * x);
}

float height(vec2 p, float fp) {
	float wB = frontAt(p);
	float h = 0.0;
	if (wB < 0.999) h += (1.0 - wB) * stateH(uA, uUA, p, fp);
	if (wB > 0.001) h += wB * stateH(uB, uUB, p, fp);
	return h * (1.0 - 0.985 * gStill) + crestAt(p) * (1.0 - 0.8 * gStill);
}

// What a state adds besides height, at the point the ray has reached.
void look(int id, float u, vec2 p, float h, float fp, float w) {
	if (id == LATTICE) {
		// The hollows between the beads lie in their shade.
		gShade *= mix(1.0, 0.5 + 0.5 * smoothstep(0.0, 0.045, h), w * lod(0.17, fp));
	} else if (id == MOLTEN) {
		float well = cellsAt(p + vec2(0.0, uDrift), fp).y;
		// Toward the words the melt has not been reached yet: it cools through red to dark, instead
		// of being dimmed.
		float heat = heatAt(p, u) * (1.0 - gStill) * (1.0 - gStill);
		float hot = heat * mix(0.42, 1.0, well) * lod(0.3, fp) + heat * 0.5 * (1.0 - lod(0.3, fp));
		gHot += w * hot;
	} else if (id == RESOLVE) {
		gBlur += w * (1.0 - max(clearAt(p, u), gWiped));
	} else if (id == PRACTICE) {
		gSatin += w * 0.3 * smoothstep(0.004, 0.03, h) * lod(0.3, fp);
	}
}

// ---- what the metal reflects ---------------------------------------------------------------
// A soft panel of light around the direction c. Returns how much of it r sees, and in .y how far
// up the panel (-1 bottom .. 1 top).
vec2 panel(vec3 r, vec2 at, vec3 box, float blur) {
	if (r.z <= 0.0) return vec2(0.0);
	vec2 q = vec2((atan(r.x, r.z) - at.x) * cos(at.y), asin(clamp(r.y, 0.0, 1.0)) - at.y);
	vec2 dd = abs(q) - box.xy;
	float dist = length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0);
	float s = box.z + blur;
	return vec2(1.0 - smoothstep(-s, s, dist), q.y / box.y);
}
vec3 ring(vec3 r, float blur) {
	float k = dot(r, uRingDir);
	if (k <= 0.05 || uRingCol.x + uRingCol.y + uRingCol.z <= 0.0) return vec3(0.0);
	vec3 right = normalize(vec3(uRingDir.z, 0.0, -uRingDir.x));
	vec3 up = cross(uRingDir, right);
	vec2 q = vec2(dot(r, right), dot(r, up)) / k;
	float th = sqrt(uRing.y * uRing.y + blur * blur * 0.6);
	float x = (length(q) - uRing.x) / th;
	float band = exp(-x * x) * pow(uRing.y / th, 0.72);
	// Five bright points on it. Through the fog they are all there is to see.
	float pts = 0.0;
	float pr = uRing.y * 2.6;
	float ps = sqrt(pr * pr + blur * blur);
	for (int i = 0; i < 5; i++) {
		float an = 0.5 + float(i) * 1.2566 + 0.33 * sin(float(i) * 2.7);
		vec2 d = q - uRing.x * vec2(cos(an), sin(an));
		pts += exp(-dot(d, d) / (ps * ps)) * pow(pr / ps, 1.25);
	}
	// A faint bloom around the ring once it is sharp.
	float halo = 0.035 * exp(-x * x * th * th / (0.05 * 0.05)) * (uRing.y / th);
	return uRingCol * (band + halo + 7.0 * pts);
}
// wide: how much of the broad glow above the horizon is there, and whether the lamps are. The
// metal sees all of it; the eye, looking straight at the sky, sees a thin line of light under a
// dark sky.
vec3 env(vec3 r, float wide, float line, float blur) {
	float e = max(r.y, 0.0);
	float az = atan(r.x, r.z);
	vec3 col = uFill * mix(1.0, 0.14, smoothstep(0.0, 0.8, e));
	float lobe = 0.3 + 0.7 * exp(-pow((az - 0.3) / 0.95, 2.0));
	float ln = line + blur * 0.4;
	col += uGlow * exp(-e / ln) * lobe * 0.95 * sqrt(line / ln);
	col += uGlow * vec3(0.84, 0.92, 1.05) * exp(-e / (0.1 + blur)) * lobe * 0.2 * wide;
	// A broad soft light high on the left.
	col += uFill * 1.6 * pow(max(dot(r, normalize(vec3(-0.62, 0.55, 0.5))), 0.0), 4.0);
	if (wide > 0.5) {
		vec2 k = panel(r, uKeyAt, uKeyBox, blur);
		col += uKeyCol * k.x * mix(0.34, 1.0, smoothstep(-1.0, 1.0, k.y));
		col += uBarCol * panel(r, uBarAt, uBarBox, blur).x;
		col += ring(r, blur);
		// Lamps overhead and behind. A level surface never shows them; a slope facing the viewer does.
		if (e > 0.03) {
			vec2 c = r.xz / e;
			float l1 = fall(0.05, 0.22, abs(c.y - 0.22)) * fall(2.4, 3.6, abs(c.x));
			float l2 = fall(0.2, 0.55, abs(c.y + 0.9)) * fall(0.7, 1.4, abs(c.x - 0.3));
			float l3 = fall(0.04, 0.16, abs(c.x + 1.75)) * smoothstep(-1.2, -0.8, c.y) * fall(0.35, 0.8, c.y);
			float l4 = fall(0.03, 0.13, abs(c.x - 2.3)) * smoothstep(-0.8, -0.4, c.y) * fall(0.3, 0.75, c.y);
			col += uTop * (0.62 * l1 + 0.42 * l2 + 0.5 * l3 + 0.4 * l4) / (1.0 + 30.0 * blur);
		}
	}
	return col;
}

float calm(vec2 px, vec2 p) {
	float m = 0.0;
	for (int i = 0; i < 4; i++) {
		if (uCalmK[i].x <= 0.0) continue;
		vec2 c = 0.5 * (uCalm[i].xy + uCalm[i].zw);
		vec2 half_ = 0.5 * (uCalm[i].zw - uCalm[i].xy);
		float d = length(max(abs(px - c) - half_, 0.0));
		d += uCalmK[i].y * 0.3 * (sin(p.x * 3.7 + p.y * 1.9) * sin(p.y * 2.3 - p.x * 1.1 + 2.0));
		m = max(m, uCalmK[i].x * (1.0 - smoothstep(0.0, uCalmK[i].y, d)));
	}
	return m;
}

// The colour of a melt at this heat.
vec3 glowOf(float t) {
	vec3 c = vec3(0.9, 0.05, 0.006) * smoothstep(0.08, 0.5, t) * 0.3;
	c += vec3(1.0, 0.27, 0.025) * smoothstep(0.34, 0.8, t) * 0.62;
	c += vec3(1.0, 0.72, 0.34) * smoothstep(0.74, 1.0, t) * 0.8;
	return c;
}

void main() {
	vec2 px = gl_FragCoord.xy;
	vec2 sc = (px / uRes) * 2.0 - 1.0;
	float aspect = uRes.x / uRes.y;
	vec3 d = normalize(vec3(sc.x * aspect * uTan, sc.y * uTan * uPitch.y - uPitch.x, sc.y * uTan * uPitch.x + uPitch.y));

	vec3 col;
	gStill = 0.0;
	if (d.y > -0.0006) {
		col = env(vec3(d.x, max(d.y, 0.0), d.z), 0.1, 0.0085, 0.0);
		// The sky darkens quickly above its line of light: the header is read against it.
		col *= mix(0.4, 1.0, exp(-max(d.y, 0.0) / 0.02));
	} else {
		gEmit = vec3(0.0); gHot = 0.0; gShade = 1.0; gBlur = 0.0; gWiped = 0.0; gSatin = 0.0;
		float t = 1.0 / -d.y;
		vec2 p = d.xz * t;
		gStill = calm(px, p);

		// The bead is a true sphere, resting on the water.
		float ball = 0.0;
		vec3 bn = vec3(0.0);
		vec3 bc = vec3(0.0);
		if (uBead.w > 0.001) {
			float R = uBead.z * uBead.w;
			vec2 s = vec2(uAxis.y, -uAxis.x);
			bc = vec3(uFocus.x + s.x * uBead.x, R * 0.82, uFocus.y + s.y * uBead.x);
			vec3 oc = vec3(0.0, 1.0, 0.0) - bc;
			float bq = dot(oc, d);
			float disc = bq * bq - dot(oc, oc) + R * R;
			if (disc > 0.0) {
				float ts = -bq - sqrt(disc);
				if (ts > 0.0 && ts < t) {
					ball = smoothstep(0.0, R * R * 0.03, disc);
					bn = normalize(vec3(0.0, 1.0, 0.0) + d * ts - bc);
				}
			}
		}

		// Where something stands up from the plane, walk the ray down onto it.
		float fp = t * t * uPx;
		if (uRelief > 0.002 && t < 30.0) {
			float t0 = (1.0 - uRelief) / -d.y, t1 = t;
			int steps = uDetail > 0.6 ? 14 : uDetail > 0.3 ? 9 : 6;
			float lo = t0, hi = t1;
			for (int i = 1; i <= 14; i++) {
				if (i > steps) break;
				float ti = mix(t0, t1, float(i) / float(steps));
				if (1.0 + d.y * ti <= height(d.xz * ti, fp)) { hi = ti; break; }
				lo = ti;
			}
			for (int i = 0; i < 7; i++) {
				float tm = 0.5 * (lo + hi);
				if (1.0 + d.y * tm <= height(d.xz * tm, fp)) hi = tm; else lo = tm;
			}
			t = 0.5 * (lo + hi);
			p = d.xz * t;
			fp = t * t * uPx;
		}

		float h0 = height(p, fp);
		float e = clamp(fp * 0.6, 0.0012, 0.06);
		vec2 g = vec2(height(p + vec2(e, 0.0), fp) - height(p - vec2(e, 0.0), fp), height(p + vec2(0.0, e), fp) - height(p - vec2(0.0, e), fp)) / (2.0 * e);

		if (uSimOn > 0.5) {
			vec2 uv = (p - uDom.xy) / uDom.zw;
			if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
				vec2 tx = vec2(1.0) / vec2(textureSize(uSim, 0));
				float hx = texture(uSim, uv + vec2(tx.x, 0.0)).r - texture(uSim, uv - vec2(tx.x, 0.0)).r;
				float hz = texture(uSim, uv + vec2(0.0, tx.y)).r - texture(uSim, uv - vec2(0.0, tx.y)).r;
				// The near edge starts further in: the line the scroll pushes off from lies under
				// the viewer and only the wave that leaves it should be seen.
				vec2 rim = smoothstep(vec2(0.0, 0.05), vec2(0.06, 0.12), uv) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - uv);
				float mirror = (uA == RESOLVE ? 1.0 - frontAt(p) : 0.0) + (uB == RESOLVE ? frontAt(p) : 0.0);
				float k = 0.0125 / (2.0 * uSimTexel) * rim.x * rim.y * lod(uSimTexel * 5.0, fp) * (1.0 - 0.6 * gStill) * (1.0 - 0.94 * mirror);
				g += vec2(hx, hz) * k;
				gWiped = texture(uSim, uv).b * rim.x * rim.y;
			}
		}

		float wB = frontAt(p);
		if (wB < 0.999) look(uA, uUA, p, h0, fp, 1.0 - wB);
		if (wB > 0.001) look(uB, uUB, p, h0, fp, wB);

		vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
		float under = 1.0;
		if (ball > 0.0) {
			n = normalize(mix(n, bn, ball));
		} else if (uBead.w > 0.001) {
			// The water under the bead lies in its shade.
			vec2 o = p - bc.xz;
			under = 1.0 - 0.62 * uBead.w * exp(-dot(o, o) / (uBead.z * uBead.z * 1.7));
		}
		vec3 r = reflect(d, n);
		// What looks down sees the water, which is darker than the sky it mirrors.
		float down = ball * smoothstep(0.0, -0.25, r.y);
		r.y = abs(r.y);
		float facing = clamp(dot(-d, n), 0.0, 1.0);
		float fres = mix(0.8, 1.0, pow(1.0 - facing, 5.0));

		// A fogged mirror: the lights spread into soft blooms, and the fog itself takes a pale
		// sheen from the horizon.
		float fog = gBlur * (1.0 - 0.75 * gStill);
		float blur = 0.078 * fog;
		vec3 metal = uMetal * mix(vec3(1.0), vec3(1.0, 0.9, 0.78), min(gHot * 1.2, 1.0));
		float satin = clamp(gSatin, 0.0, 1.0) * (1.0 - 0.8 * gStill);
		vec3 lit = vec3(0.03 + 0.7 * pow(max(dot(n, normalize(vec3(-0.5, 0.42, 0.76))), 0.0), 3.0));
		col = (env(r, 1.0, 0.022, blur) * fres * (1.0 - 0.4 * satin) + lit * satin) * metal * gShade * under * (1.0 - 0.3 * fog) * (1.0 - 0.6 * down);
		float grain = 0.86 + 0.28 * hash1(floor(px * 0.75) + 3.0);
		col += uGlow * fog * grain * mix(0.05, 0.17, smoothstep(1.0, 4.5, t) * fall(5.0, 11.0, t)) * (1.0 - 0.7 * gStill);

		// The melt gives its own light, and loses some of its mirror where it is hottest.
		if (gHot > 0.0) {
			float hot = gHot;
			col = col * (1.0 - 0.45 * hot) + glowOf(hot);
		}
		col += gEmit;

		// Distance takes the surface into the light of the horizon.
		float away = 1.0 - exp(-max(t - 7.0, 0.0) * 0.04);
		col = mix(col, uHaze * (1.0 + 2.0 * gHot), away * 0.9 * (1.0 - ball));
	}

	// Under the words the picture keeps its shapes but not its glare: the brightest it gets there
	// still leaves the words readable.
	float head = uHead > 0.0 ? 1.0 - smoothstep(uHead * 0.8, uHead * 1.5, uRes.y - px.y) : 0.0;
	float peak = max(col.r, max(col.g, col.b));
	col *= pow(min(1.0, 0.034 / max(peak, 1e-4)), max(gStill * gStill, head));

	col = 1.0 - exp(-col * 1.7);
	col = pow(col, vec3(1.0 / 2.2));
	col = mix(col, col * col * (3.0 - 2.0 * col), 0.35);
	col += (hash1(px + fract(uT) * 61.0) - 0.5) / 255.0;
	outColor = vec4(col, 1.0);
}`;
