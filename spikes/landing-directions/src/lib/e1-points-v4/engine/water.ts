// The still water before a place that is laid out in px of its view (mornings.ts, skyline.ts): what stands over its far
// edge comes back in it, broken into ripples.

/** For whatever has `common` (shaders.ts). `uTell`: the box of the number that stands on the water, if there is one. */
export const water = /* glsl */ `
uniform float uWater;      // y of the water's far edge (px of the view)
uniform float uK;          // the view's size against the one the numbers were set for
uniform float uMirror;     // 1: upside down, in the water
uniform float uAlpha;
uniform vec4 uTell;        // centre and half size of the number under the building …
uniform float uTellA;      // … and how far it is there

// the picture goes quiet under the number
float quiet(vec2 scr) {
	vec2 d = abs(scr - uTell.xy) - uTell.zw;
	return 1.0 - 0.88 * uTellA * (1.0 - smoothstep(-10.0, 58.0, max(d.x, d.y)));
}
// The water breaks what it mirrors into the crests of its ripples, which lie closer together far off: the dots gather on
// the crests, and each crest carries its piece a little to one side.
vec2 rippled(vec2 scr, float r, out float bright) {
	float s = max(0.0, scr.y - uWater) / uK, pitch = 4.6 + s * 0.026, x = scr.x / (1500.0 * uK), near = min(1.0, s / 380.0);
	float ph = 6.2832 / 0.026 * log(1.0 + s * 0.026 / 4.6) + 1.9 * sin(x * 34.0 + uTime * 0.45) + 1.3 * sin(x * 71.0 - s * 0.05 - uTime * 0.7) + uTime * 1.5;
	float still = 0.5 + 0.5 * sin(x * 13.0 + s * 0.021 + uTime * 0.23) * sin(x * 29.0 - s * 0.034 - uTime * 0.17);
	bright = 0.62 + 0.75 * pow(0.5 + 0.5 * sin(ph * 0.21 + x * 50.0), 2.0);
	scr.x += (sin(ph * 0.5 + r * 0.7) * 0.010 + sin(ph * 0.23) * 0.013) * (0.6 + s * 0.012) * 255.0 * uK;
	scr.y += (-(0.86 - 0.3 * near) * (0.45 + 0.55 * still) * sin(ph) / 6.2832 + (r - 0.5) * 0.7 * near) * pitch * uK;
	return scr;
}
vec2 mirrored(vec2 scr, float stretch) { return vec2(scr.x, uWater + (uWater - scr.y) * stretch); }
// the water by the eye lies out of focus: there fewer dots stand for more, large and soft
float loom(float y, float r, out float soft) {
	float near = clamp((y - uWater) / max(1.0, uRes.y - uWater), 0.0, 1.0), k = 1.0 + 3.0 * near * near * (0.25 + r);
	soft = 0.85 * (1.0 - 1.0 / k);
	return k;
}
`;
