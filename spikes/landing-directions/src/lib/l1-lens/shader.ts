// L1 reading shader. The photo is drawn untouched; inside each lens the same pixels are read a
// different way (computed here, no paired images): luminance as heat, Sobel edges as an x-ray,
// luminance contours as forecast bands, edges as a structure drawing, and heat quality.
// Browser-only strings; compiled by gl.ts.

export const MODES = {
	thermal: 0,
	xray: 1,
	bands: 2,
	structure: 3,
	quality: 4
} as const;
export type Mode = keyof typeof MODES;

export const MAX_LENSES = 6;

export const vert = /* glsl */ `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
	vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
	gl_Position = vec4(aPos, 0.0, 1.0);
}`;

export const frag = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform sampler2D uImg;
uniform sampler2D uImg2;
uniform vec2 uRes;      // pane size, device px
uniform vec4 uCover;    // image placement: x, y, w, h in device px
uniform vec4 uCover2;
uniform float uIris;    // radius (device px) of the second image opening from the pane centre; <0 = none
uniform int uMode;
uniform int uMode2;
uniform vec4 uLens[${MAX_LENSES}]; // x, y, radius (device px), open 0..1
uniform int uCount;
uniform float uDpr;
uniform float uDim;     // photo brightness outside the lenses
uniform float uShade;   // the lens drop shade strength
uniform float uFull;    // 1 = whole pane shows the reading (papers window)

const vec3 W = vec3(0.2126, 0.7152, 0.0722);

vec3 ramp5(float t, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e) {
	t = clamp(t, 0.0, 1.0) * 4.0;
	if (t < 1.0) return mix(a, b, t);
	if (t < 2.0) return mix(b, c, t - 1.0);
	if (t < 3.0) return mix(c, d, t - 2.0);
	return mix(d, e, t - 3.0);
}

float lumAt(sampler2D img, vec2 uv, float lod) {
	return dot(textureLod(img, uv, lod).rgb, W);
}

// Sobel magnitude on luminance, step in image uv
float sobel(sampler2D img, vec2 uv, vec2 s, float lod) {
	float tl = lumAt(img, uv + vec2(-s.x, -s.y), lod);
	float t  = lumAt(img, uv + vec2(0.0, -s.y), lod);
	float tr = lumAt(img, uv + vec2(s.x, -s.y), lod);
	float l  = lumAt(img, uv + vec2(-s.x, 0.0), lod);
	float r  = lumAt(img, uv + vec2(s.x, 0.0), lod);
	float bl = lumAt(img, uv + vec2(-s.x, s.y), lod);
	float b  = lumAt(img, uv + vec2(0.0, s.y), lod);
	float br = lumAt(img, uv + vec2(s.x, s.y), lod);
	float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;
	float gy = -tl - 2.0 * t - tr + bl + 2.0 * b + br;
	return length(vec2(gx, gy));
}

// thin anti-aliased contour lines of a scalar field
float contour(float f, float n) {
	float x = f * n;
	float d = abs(fract(x - 0.5) - 0.5);
	float w = fwidth(x);
	return 1.0 - smoothstep(0.0, w * 1.15, d);
}

vec3 thermalRamp(float t) {
	return ramp5(t, vec3(0.043, 0.039, 0.122), vec3(0.239, 0.071, 0.384), vec3(0.659, 0.149, 0.357),
		vec3(0.937, 0.431, 0.18), vec3(0.996, 0.886, 0.592));
}

vec3 qualityRamp(float t) {
	// low quality (grey, cool) -> high quality (deep warm)
	return ramp5(t, vec3(0.1, 0.11, 0.12), vec3(0.3, 0.31, 0.32), vec3(0.55, 0.5, 0.43),
		vec3(0.85, 0.53, 0.25), vec3(0.8, 0.25, 0.12));
}

vec3 reading(sampler2D img, int mode, vec2 uv, vec2 px) {
	vec3 src = texture(img, uv).rgb;
	float L = dot(src, W);
	if (mode == 0) {
		float Ls = lumAt(img, uv, 2.2);
		float h = smoothstep(0.03, 0.82, mix(L, Ls, 0.55));
		h = pow(h, 0.85);
		float e = sobel(img, uv, px * 1.2, 0.0);
		vec3 c = thermalRamp(h);
		return c + vec3(0.06, 0.03, 0.05) * smoothstep(0.15, 0.6, e);
	}
	if (mode == 1) {
		// edges of a slightly smoothed photo: the pipes' outlines, not the brick's grain
		float e = sobel(img, uv, px * 1.5, 1.2);
		float e2 = sobel(img, uv, px * 4.0, 2.4);
		float Ls = lumAt(img, uv, 3.0);
		vec3 base = mix(vec3(0.02, 0.03, 0.045), vec3(0.07, 0.09, 0.12), smoothstep(0.1, 0.6, Ls));
		vec3 ink = vec3(0.8, 0.83, 0.86);
		float line = smoothstep(0.16, 0.42, e);
		float glow = smoothstep(0.12, 0.5, e2) * 0.12;
		return base + ink * (line * 0.5 + glow);
	}
	if (mode == 2) {
		// the facade as a quiet slate drawing; lit windows filled in three clean warm levels
		// (low / middle / high), each level edged by a thin contour
		float Ls = lumAt(img, uv, 2.2);
		float e = sobel(img, uv, px * 1.4, 1.0);
		vec3 c = mix(vec3(0.055, 0.075, 0.1), vec3(0.11, 0.15, 0.19), smoothstep(0.1, 0.4, Ls));
		c += vec3(0.55, 0.65, 0.75) * smoothstep(0.14, 0.4, e) * 0.35;
		float q = smoothstep(0.36, 0.78, Ls);
		float lvl = q < 0.18 ? 0.0 : (q < 0.5 ? 1.0 : (q < 0.82 ? 2.0 : 3.0));
		vec3 w1 = vec3(0.42, 0.3, 0.2);
		vec3 w2 = vec3(0.78, 0.52, 0.27);
		vec3 w3 = vec3(0.98, 0.8, 0.52);
		c = lvl == 1.0 ? w1 : (lvl == 2.0 ? w2 : (lvl == 3.0 ? w3 : c));
		float k = max(max(contour(q - 0.18, 1.0), contour(q - 0.5, 1.0)), contour(q - 0.82, 1.0));
		return mix(c, vec3(0.97, 0.95, 0.9), k * 0.7);
	}
	if (mode == 3) {
		float e = sobel(img, uv, px * 1.2, 0.6);
		vec3 base = vec3(0.035, 0.04, 0.05) + vec3(0.03, 0.04, 0.06) * L;
		vec3 c = base + vec3(0.9, 0.92, 0.94) * smoothstep(0.11, 0.36, e);
		float warmLit = smoothstep(0.5, 0.75, L) * smoothstep(0.02, 0.12, src.r - src.b);
		return mix(c, vec3(1.0, 0.72, 0.36), warmLit * 0.9);
	}
	// heat quality in five quiet tones, edged by thin isolines
	float Ls = lumAt(img, uv, 2.6);
	float q = smoothstep(0.04, 0.62, Ls);
	float lv = floor(q * 5.0) / 4.0;
	vec3 c = qualityRamp(lv);
	float k = contour(q, 5.0);
	float e = sobel(img, uv, px * 1.3, 0.8);
	c += vec3(0.5) * smoothstep(0.18, 0.45, e) * 0.18;
	return mix(c, vec3(0.97, 0.94, 0.88), k * 0.6);
}

void main() {
	vec2 p = vUv * uRes;
	vec2 uv = (p - uCover.xy) / uCover.zw;
	vec2 px = 1.0 / uCover.zw; // one device px in image uv
	bool second = false;
	if (uIris >= 0.0) {
		float di = length(p - uRes * 0.5);
		if (di < uIris) {
			second = true;
		}
	}
	vec3 photo = second ? texture(uImg2, (p - uCover2.xy) / uCover2.zw).rgb : texture(uImg, uv).rgb;
	if (uFull > 0.5) {
		vec3 r = second
			? reading(uImg2, uMode2, (p - uCover2.xy) / uCover2.zw, 1.0 / uCover2.zw)
			: reading(uImg, uMode, uv, px);
		float edge = 0.0;
		if (uIris >= 0.0) {
			edge = 1.0 - smoothstep(0.0, 1.5 * uDpr, abs(length(p - uRes * 0.5) - uIris));
		}
		outColor = vec4(mix(r, vec3(0.95), edge * 0.8), 1.0);
		return;
	}

	vec3 col = photo * uDim;
	float shade = 0.0;
	float mask = 0.0;
	int nearest = -1;
	float best = 1e9;
	for (int i = 0; i < ${MAX_LENSES}; i++) {
		if (i >= uCount) break;
		vec4 L = uLens[i];
		float r = L.z * L.w;
		if (r < 0.5) continue;
		float d = length(p - L.xy);
		float m = 1.0 - smoothstep(r - 1.2 * uDpr, r + 0.4 * uDpr, d);
		// a soft drop shade just outside the rim lifts the lens off the photo
		float s = exp(-max(d - r, 0.0) / (16.0 * uDpr)) * step(r, d) * L.w;
		shade = max(shade, s);
		if (m > mask) {
			mask = m;
		}
		float rel = d / max(r, 1.0);
		if (rel < best) {
			best = rel;
			nearest = i;
		}
	}
	col *= 1.0 - shade * uShade;
	if (mask > 0.0 && nearest >= 0) {
		vec4 L = uLens[nearest];
		float r = L.z * L.w;
		vec2 dv = p - L.xy;
		float t = clamp(length(dv) / max(r, 1.0), 0.0, 1.0);
		// no magnification inside (the drawn annotations stay registered); only the last few px of
		// the rim pull inward, which reads as the edge of a glass
		float k = 1.0 - 0.045 * smoothstep(0.86, 1.0, t);
		vec2 q = L.xy + dv * k;
		vec2 quv = (q - uCover.xy) / uCover.zw;
		vec3 r1 = reading(uImg, uMode, quv, px * k);
		// inner rim: a hairline of light and a faint darkening, like the edge of a lens
		float rimD = r - length(dv);
		float hair = 1.0 - smoothstep(0.0, 1.4 * uDpr, abs(rimD - 1.6 * uDpr));
		float inner = smoothstep(0.0, 22.0 * uDpr, rimD);
		r1 *= mix(0.78, 1.0, inner);
		r1 = mix(r1, vec3(0.96, 0.95, 0.92), hair * 0.55);
		col = mix(col, r1, mask);
	}
	outColor = vec4(col, 1.0);
}`;
