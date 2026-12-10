// Shader text every film frame shares: where a canvas pixel falls on the photograph, colour in
// OKLCH (so a stain keeps the photograph's own light and grain), and a little noise.

export const VS = `#version 300 es
in vec2 aXY;
void main() { gl_Position = vec4(aXY, 0.0, 1.0); }`;

/** `suv` is the point on the 16:9 photograph (origin at its top left); `uRead` is how much of the
 *  reading is laid on (0 the bare film, 1 all of it). */
export const HEAD = `#version 300 es
precision highp float;
uniform sampler2D uBase;
uniform vec2 uRes;
uniform vec4 uCrop;
uniform float uTime;
uniform float uRead;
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
// OKLCH to sRGB; chroma is reduced (not clipped per channel) until it fits, so the hue holds.
vec3 lch(float L, float C, float hdeg) {
	float h = radians(hdeg);
	vec2 ab = vec2(cos(h), sin(h));
	vec3 lin = labToLin(vec3(L, C * ab));
	for (int i = 0; i < 5; i++) {
		if (all(greaterThanEqual(lin, vec3(-0.0005))) && all(lessThanEqual(lin, vec3(1.0005)))) break;
		C *= 0.85;
		lin = labToLin(vec3(L, C * ab));
	}
	return toSrgb(clamp(lin, 0.0, 1.0));
}
// One colour laid on a thing in the photograph. The thing's own lightness is scaled (and a dark
// thing lifted), not replaced, so its texture stays; \`depth\` is how much of the quantity is there.
vec3 stain(vec3 c, float amt, float depth, float hue, float cmax, float lmul, float lift) {
	vec3 lab = toLab(c);
	float L = lab.x * mix(1.0, lmul, depth) + lift * depth * (1.0 - lab.x);
	return mix(c, lch(L, cmax * depth, hue), clamp(amt, 0.0, 1.0));
}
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
// A grain of dither where colour was laid, so a wide stain does not band.
vec3 grain(vec3 c, float amt) { return c + (hash(gl_FragCoord.xy + uTime) - 0.5) / 255.0 * 1.6 * amt; }
`;
