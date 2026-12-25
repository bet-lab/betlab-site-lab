// The still water before a place that is laid out in px of its view (mornings.ts, skyline.ts): what stands over its far
// edge comes back in it, broken into ripples.

/** What is written into a picture, which goes quiet behind it: centre and half size of its box (px of the view), how much, and
 *  over how many px that fades out round it. */
export type Hush = { at: [number, number, number, number]; a: number; soft: number };
/** so many of them at most */
export const HUSH = 12;

/** The picture goes quiet behind what is written into it. */
export const hushed = /* glsl */ `
uniform vec4 uTell[${HUSH}];      // centre and half size of each piece of it …
uniform vec2 uTellA[${HUSH}];     // … how quiet the picture goes there, and over how many px round it (the first 0 ends the list)

// (what is written wholly under an edge leaves alone what stands over it)
float quiet(vec2 scr, float edge) {
	float q = 1.0;
	for (int i = 0; i < ${HUSH}; i++) {
		if (uTellA[i].x <= 0.0) break;
		if (scr.y < edge && uTell[i].y - uTell[i].w > edge) continue;
		float d = length(max(abs(scr - uTell[i].xy) - uTell[i].zw, 0.0));
		q *= 1.0 - uTellA[i].x * (1.0 - smoothstep(0.0, uTellA[i].y, d));
	}
	return q;
}
float quiet(vec2 scr) { return quiet(scr, -1.0e6); }
`;
/** For a sheet over the whole view, which has far more points than words: its corners find the box round all that is written,
 *  and only what lies in that asks how quiet it is (`hushedIn`). */
export const hushBox = /* glsl */ `
flat out vec4 vTold;
void toldIn() {
	vTold = vec4(1.0e6, 1.0e6, -1.0e6, -1.0e6);
	for (int i = 0; i < ${HUSH}; i++) {
		if (uTellA[i].x <= 0.0) break;
		vec2 far = uTell[i].zw + uTellA[i].y;
		vTold = vec4(min(vTold.xy, uTell[i].xy - far), max(vTold.zw, uTell[i].xy + far));
	}
}
`;
export const hushedIn = /* glsl */ `
flat in vec4 vTold;
float quietIn(vec2 p) { return p.x > vTold.x && p.y > vTold.y && p.x < vTold.z && p.y < vTold.w ? quiet(p) : 1.0; }
`;

/** For whatever has `common` (shaders.ts). */
export const water = /* glsl */ `
uniform float uWater;      // y of the water's far edge (px of the view)
uniform float uK;          // the view's size against the one the numbers were set for
uniform float uMirror;     // 1: upside down, in the water
uniform float uAlpha;
${hushed}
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
