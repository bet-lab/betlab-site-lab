// Shader text every film frame shares: where a canvas pixel falls on the photograph, the layers of
// a frame (the plate, the film that moves in it, the thing in front), colour in OKLCH (so a stain
// keeps the photograph's own light and grain), the line the colour arrives along, and a little noise.

export const VS = `#version 300 es
in vec2 aXY;
void main() { gl_Position = vec4(aXY, 0.0, 1.0); }`;

/**
 * `photo()` is the point on the frame's picture (origin at its top left); `wide()` is the same point
 * on the 16:9 photograph the measurements were taken from (an upright frame is a part of it).
 * `uRead` is how much of the reading is laid on (0 the bare film, 1 all of it).
 */
export const HEAD = `#version 300 es
precision highp float;
uniform sampler2D uBase;
uniform sampler2D uFront;
uniform sampler2D uData;
uniform sampler2D uVideo;
uniform float uHasVideo;
uniform vec4 uFilm;
uniform float uMatte;
uniform vec2 uRes;
uniform vec4 uCrop;
uniform vec4 uMap;
uniform vec2 uPar;
uniform float uTime;
uniform float uClip;
uniform float uRead;
// The way the photograph is graded and the colour is laid on (0 as the film was made; 1, 2, 3 the
// three looks of ?tone=a|b|c). The frame's colour, and how much of it spills onto what is round it.
uniform float uTone;
uniform vec3 uInk;
uniform float uHalo; // how much light the frame's thing gives off in look b (film/index.ts GLOW; 0: none)
// How far the thing as a whole moves toward the lightness of its colour at full depth (OKLab L).
uniform float uLift;
// The data texture again, read through its mipmaps: a blurred copy for the light a thing spills.
uniform sampler2D uDataBlur;
out vec4 o;

vec3 toLin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 toSrgb(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 toLab(vec3 c) {
	vec3 l = toLin(c);
	vec3 lms = vec3(
		0.4122214708 * l.r + 0.5363325363 * l.g + 0.0514459929 * l.b,
		0.2119034982 * l.r + 0.6806995451 * l.g + 0.1073969566 * l.b,
		0.0883024619 * l.r + 0.2817188376 * l.g + 0.6299787005 * l.b);
	lms = pow(max(lms, 0.0), vec3(1.0 / 3.0));
	return vec3(
		0.2104542553 * lms.x + 0.7936177850 * lms.y - 0.0040720468 * lms.z,
		1.9779984951 * lms.x - 2.4285922050 * lms.y + 0.4505937099 * lms.z,
		0.0259040371 * lms.x + 0.7827717662 * lms.y - 0.8086757660 * lms.z);
}
vec3 labToLin(vec3 lab) {
	vec3 lms = vec3(
		lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z,
		lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z,
		lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z);
	lms = lms * lms * lms;
	return vec3(
		4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z,
		-1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z,
		-0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.7076147010 * lms.z);
}
// OKLCH to sRGB. Chroma that does not fit is brought down to what does (found by halving, so a wide
// stain has no steps in it), not clipped per channel: the hue holds.
bool fits(vec3 lin) { return all(greaterThanEqual(lin, vec3(-0.0005))) && all(lessThanEqual(lin, vec3(1.0005))); }
vec3 lch(float L, float C, float hdeg) {
	float h = radians(hdeg);
	vec2 ab = vec2(cos(h), sin(h));
	vec3 lin = labToLin(vec3(L, C * ab));
	if (!fits(lin)) {
		float lo = 0.0, hi = C;
		for (int i = 0; i < 7; i++) {
			float mid = 0.5 * (lo + hi);
			if (fits(labToLin(vec3(L, mid * ab)))) lo = mid; else hi = mid;
		}
		lin = labToLin(vec3(L, lo * ab));
	}
	return toSrgb(clamp(lin, 0.0, 1.0));
}
// The grading every look puts on the photograph (the plate, its film, the thing in front). In OKLab:
// the photographs' black sits at L 0.23 (a grey veil); each look brings it down to where a
// photograph's black is, sets its middle tones, and lets back the film's own colour, which was nearly
// grey.
float gradeL(float L) {
	if (uTone < 1.5) return pow(clamp((L - 0.14) / 0.86, 0.0, 1.0), 1.04);
	if (uTone < 2.5) return pow(clamp((L - 0.15) / 0.85, 0.0, 1.0), 1.22);
	float x = clamp((L - 0.15) / 0.85, 0.0, 1.0);
	return pow(mix(x, x * x * (3.0 - 2.0 * x), 0.4), 1.08);
}
vec3 grade(vec3 c) {
	if (uTone < 0.5) return c;
	vec3 lab = toLab(c);
	float L = gradeL(lab.x);
	vec2 ab = lab.yz;
	// a: a fuller photograph, the day kept
	if (uTone < 1.5) ab *= 1.35;
	// b: the day taken down, so light can show in it; the shadows a little cool
	else if (uTone < 2.5) ab = ab * 1.3 + vec2(-0.003, -0.011) * (1.0 - L);
	// c: contrast drawn up in the middle (a soft S), shadows toward slate blue, highlights neutral
	else ab = ab * 1.2 + vec2(-0.010, -0.016) * (1.0 - smoothstep(0.0, 0.6, L));
	return toSrgb(labToLin(vec3(L, ab)));
}
// The W3C soft light of one layer over another.
vec3 softLight(vec3 b, vec3 s) {
	vec3 d = mix(((16.0 * b - 12.0) * b + 4.0) * b, sqrt(b), step(0.25, b));
	return mix(b - (1.0 - 2.0 * s) * b * (1.0 - b), b + (2.0 * s - 1.0) * (d - b), step(0.5, s));
}
// A colour of chroma C laid on a thing, the way the look lays it (uTone 1–3); \`depth\` (0..1) is how
// much of the quantity is there. The thing's own shading stays — each pixel keeps how much lighter or
// darker it is than the thing as a whole — while the thing as a whole moves toward the lightness its
// colour has (a yellow is light, a red is not), the more the deeper it is. So a dark roof is lit gold
// rather than painted olive, and a white unit running hard is red, not pink. A thing with little of
// the quantity keeps nearly its own grey.
vec3 tintAt(vec3 c, float amt, float C, float hue, float depth, float lift) {
	amt = clamp(amt, 0.0, 1.0) * smoothstep(0.0, 0.42, depth);
	vec3 lab = toLab(c);
	float L = lab.x;
	float shift = lift * depth;
	// The colour is fullest in the middle tones; the deepest shadow keeps less of it, and the brightest
	// highlight goes toward white, as a lit surface does.
	if (uTone < 1.5) {
		float Lt = clamp(L + shift, 0.04, 0.95);
		float k = smoothstep(0.03, 0.3, Lt) * (1.0 - 0.5 * smoothstep(0.62, 0.94, Lt));
		return mix(c, lch(Lt, C * 1.3 * k, hue), amt);
	}
	if (uTone < 2.5) {
		// b: the thing gives off light (if it is a light: uHalo). Half the move in lightness, and light
		// of its colour added, strongest where the thing is already bright.
		float Lt = clamp(L + shift * 0.5, 0.04, 0.95);
		float k = smoothstep(0.03, 0.3, Lt) * (1.0 - 0.5 * smoothstep(0.62, 0.94, Lt));
		vec3 lin = toLin(mix(c, lch(Lt, C * 1.1 * k, hue), amt));
		lin += toLin(lch(0.7, C, hue)) * amt * smoothstep(0.18, 0.7, Lt) * 0.6 * step(0.001, uHalo);
		return toSrgb(lin);
	}
	// c: the colour as soft light over the photograph (it deepens the thing's shadows and lights its
	// highlights in the hue), then some of it laid at the lightness the colour has.
	vec3 s = softLight(c, lch(uInk.x, C * 1.5, hue));
	float Ls = clamp(toLab(s).x + shift * 0.8, 0.04, 0.95);
	float k = smoothstep(0.03, 0.3, Ls) * (1.0 - 0.5 * smoothstep(0.62, 0.94, Ls));
	s = mix(s, lch(Ls, C * 1.25 * k, hue), 0.55);
	return mix(c, s, amt);
}
vec3 tint(vec3 c, float amt, float C, float hue, float depth) { return tintAt(c, amt, C, hue, depth, uLift); }
// One colour laid on a thing in the photograph. The thing's own lightness is scaled (and a dark
// thing lifted), not replaced, so its texture stays; \`depth\` is how much of the quantity is there.
vec3 stain(vec3 c, float amt, float depth, float hue, float cmax, float lmul, float lift) {
	if (uTone > 0.5) return tint(c, amt, cmax * depth, hue, depth);
	vec3 lab = toLab(c);
	float L = lab.x * mix(1.0, lmul, depth) + lift * depth * (1.0 - lab.x);
	return mix(c, lch(L, cmax * depth, hue), clamp(amt, 0.0, 1.0));
}
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
	float a = 0.5, s = 0.0;
	for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; }
	return s;
}
vec2 photo() {
	vec2 uv = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes;
	return uCrop.xy + uv * uCrop.zw;
}
vec2 wide(vec2 p) { return uMap.xy + p * uMap.zw; }
// The loop of film covers a part of the wide photograph (\`uFilm\`); where it carries a matte of what
// moves in it, the matte is its right half.
vec2 filmAt(vec2 p) { return clamp((wide(p) - uFilm.xy) / uFilm.zw, 0.003, 0.997); }
// The plate, with the frame's loop of film where something in it moves.
vec3 plate(vec2 p, float moves) {
	vec3 c = texture(uBase, p).rgb;
	if (uHasVideo > 0.5 && moves > 0.003) {
		vec2 q = filmAt(p);
		q.x *= 1.0 - 0.5 * uMatte;
		c = mix(c, texture(uVideo, q).rgb, moves);
	}
	return grade(c);
}
float matte(vec2 p) {
	vec2 q = filmAt(p);
	return texture(uVideo, vec2(0.5 + q.x * 0.5, q.y)).r;
}
// The thing that stands in front of the plate: nearer, so it slides a little as the page moves.
vec4 before(vec2 p) { vec4 f = texture(uFront, p - uPar); return vec4(grade(f.rgb), f.a); }
vec3 under(vec3 c, vec2 p) { vec4 f = before(p); return mix(c, f.rgb, f.a); }
// The colour arrives along a line that crosses the frame as the reading comes on. \`a\` is when the
// line reaches a point (0 first … 1 last).
float lineAt() { return uRead * 1.22 - 0.11; }
float come(float a) { return smoothstep(-0.03, 0.03, lineAt() - a); }
float brink(float a) {
	float d = (lineAt() - a) / 0.032;
	return exp(-d * d) * smoothstep(0.0, 0.05, uRead) * (1.0 - smoothstep(0.93, 1.0, uRead));
}
// A grain of dither where colour was laid, so a wide stain does not band.
vec3 grain(vec3 c, float amt) { return c + (hash(gl_FragCoord.xy + uTime) - 0.5) / 255.0 * 1.6 * amt; }
// The last touch of a frame. In look b the coloured thing's light spills onto what is round it: the
// coloured part of the data texture (red, where the line has passed), blurred through its mipmaps at
// a near and a wide reach, less where the thing itself is, added as light of the frame's colour.
// How far the thing's colour has come at a point, beyond the line that brings the reading on (0 … 1):
// each frame says (a frame whose things take colour one after another holds back the light of those
// still grey). Defined in each scene.
float haloGate(vec2 q);
vec3 finish(vec3 c, vec2 p) {
	if (uTone < 1.5 || uTone > 2.5 || uHalo <= 0.0) return c;
	vec3 d0 = texture(uData, p).rgb;
	// eight taps on a ring at each of two reaches, so the coarse mip levels do not show their steps
	vec2 t = 1.0 / vec2(textureSize(uData, 0));
	float s1 = 0.0, s2 = 0.0;
	for (int i = 0; i < 8; i++) {
		float a = float(i) * 0.7853982 + 0.39;
		vec2 o = vec2(cos(a), sin(a));
		vec2 q1 = p + o * t * 9.0, q2 = p + o * t * 22.0;
		vec3 d1 = textureLod(uDataBlur, q1, 3.2).rgb;
		vec3 d2 = textureLod(uDataBlur, q2, 4.4).rgb;
		s1 += d1.r * come(d1.g) * haloGate(q1);
		s2 += d2.r * come(d2.g) * haloGate(q2);
	}
	float s = (0.65 * s1 + 0.35 * s2) / 8.0 * (1.0 - 0.75 * d0.r);
	s = s * s * (3.0 - 2.0 * s);
	vec3 lin = toLin(c) + toLin(lch(max(uInk.x, 0.68), uInk.y, uInk.z)) * s * uHalo * 0.5;
	return toSrgb(lin);
}
`;
