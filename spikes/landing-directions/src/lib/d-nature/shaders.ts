// GLSL for direction D. Everything is in CSS px with a top-left origin, and colours stay in
// sRGB space end to end (no colour management), so hex values below match the CSS tokens.
// Underground colours are the data colours (illustrative ground temperature) and only appear
// below the "front" — the line where the scene passes from the photo into the ground.

const common = /* glsl */ `
uniform vec2 uRes;        // viewport, CSS px
uniform float uTime;
uniform float uOpen;      // opening mask, 0 = dark, >= 1.15 = fully open
uniform vec2 uFocus;      // mask centre, CSS px
uniform float uZoom;
uniform vec2 uZoomTo;
uniform float uFront;     // CSS px from top; below it is underground
uniform float uFrontW;
uniform float uHeat;      // 0..1 how far heat has spread from the boreholes
uniform vec4 uBores;      // borehole x positions, CSS px (< -1 = unused)
uniform float uSigma;     // heat halo width, CSS px

float blobMask(vec2 p, float soft) {
	vec2 d = p - uFocus;
	float a = atan(d.y, d.x);
	float r = length(d);
	float rmax = length(uRes) * 0.66;
	float wob = 1.0 + 0.17 * sin(3.0 * a + uTime * 0.55 + 1.3) + 0.09 * sin(5.0 * a - uTime * 0.8)
		+ 0.05 * sin(9.0 * a + 2.0 + uTime * 0.3);
	float R = uOpen * rmax * wob;
	return smoothstep(R, R * (1.0 - soft), r);
}

float layerDepth(vec2 p) {
	// depth below the front, with gently wavy layer boundaries
	return p.y - uFront + 9.0 * sin(p.x * 0.0061 + 1.7) + 5.0 * sin(p.x * 0.017 + 0.4);
}

float boreHeat(float x, float dd) {
	float t = 0.0;
	for (int i = 0; i < 4; i++) {
		float bx = uBores[i];
		if (bx < -1.0) continue;
		float s = uSigma * (1.0 + 0.07 * sin(uTime * 0.7 + float(i) * 1.9));
		float dx = x - bx;
		t += exp(-(dx * dx) / (2.0 * s * s));
	}
	float start = smoothstep(uRes.y * 0.03, uRes.y * 0.12, dd);
	return clamp(t * 0.82, 0.0, 1.0) * start * uHeat;
}

vec3 soilLayer(float dd, out float grain) {
	float z = dd / uRes.y;
	vec3 frost = vec3(0.74, 0.78, 0.79);
	vec3 top = vec3(0.30, 0.235, 0.18);
	vec3 silt = vec3(0.52, 0.43, 0.32);
	vec3 clay = vec3(0.40, 0.33, 0.27);
	vec3 gravel = vec3(0.47, 0.45, 0.42);
	vec3 rock = vec3(0.29, 0.30, 0.32);
	grain = 0.8;
	vec3 c = frost;
	if (z > 0.028) { c = top; grain = 0.9; }
	if (z > 0.15) { c = silt; grain = 0.72; }
	if (z > 0.31) { c = clay; grain = 0.6; }
	if (z > 0.47) { c = gravel; grain = 1.25; }
	if (z > 0.66) { c = rock; grain = 1.45; }
	return c;
}

vec3 heatRamp(vec3 cool, float t) {
	vec3 amber = vec3(0.72, 0.42, 0.19);
	vec3 warm = vec3(0.91, 0.62, 0.31);
	vec3 hot = vec3(0.95, 0.8, 0.58);
	vec3 c = mix(cool, amber, smoothstep(0.05, 0.45, t));
	c = mix(c, warm, smoothstep(0.45, 0.78, t));
	return mix(c, hot, smoothstep(0.8, 1.0, t));
}

vec3 coolTint(vec3 c) {
	return mix(c, vec3(0.19, 0.24, 0.28), 0.32);
}
`;

export const pointsVert = /* glsl */ `
${common}
uniform sampler2D uImage;
uniform float uDpr;
uniform float uLod;
uniform float uLodDetail;
attribute vec2 aUv;
attribute float aSize;
attribute vec4 aRand;
attribute vec2 aStrata;
attribute float aDetail;
varying vec3 vColor;
varying float vAlpha;
varying float vPx;

void main() {
	vec2 base = position.xy;
	// surface (photo) state: zoom toward the building
	vec2 zp = uZoomTo + (base - uZoomTo) * uZoom;
	vec3 photo = textureLod(uImage, aUv, mix(uLod, uLodDetail, aDetail)).rgb;
	// grade: a little more contrast and colour, warm low sun in the highlights
	float l = dot(photo, vec3(0.299, 0.587, 0.114));
	photo = mix(vec3(l), photo, 1.16);
	photo = (photo - 0.5) * 1.16 + 0.47;
	photo += vec3(0.04, 0.014, -0.035) * smoothstep(0.45, 1.0, l);
	photo.b *= 0.97;
	photo *= 0.94 + (aRand.w - 0.5) * 0.18;
	photo = clamp(photo, 0.0, 1.0);
	float edge = blobMask(base, 0.24);
	float shown = step(aRand.y * 0.95, edge);
	float pSize = aSize * pow(uZoom, 0.92) * mix(0.55, 1.0, edge);

	// underground (strata) state: the same dots regroup into rows nearby, coloured by soil
	// layer and by heat around the boreholes. Rows live in the zoomed frame, so they move
	// with the camera instead of popping.
	vec2 sp = uZoomTo + (aStrata - uZoomTo) * uZoom;
	// rows bend with the layer boundaries, so they read as bedding rather than a raster
	sp.y -= 9.0 * sin(sp.x * 0.0061 + 1.7) + 5.0 * sin(sp.x * 0.017 + 0.4);
	float dd = layerDepth(sp);
	float grain;
	vec3 layer = soilLayer(dd, grain);
	float heat = boreHeat(sp.x, dd) + 0.1 * clamp(dd / uRes.y, 0.0, 1.0) * uHeat;
	vec3 soil = heatRamp(coolTint(layer) * (0.9 + aRand.w * 0.22), heat);
	float sSize = (2.6 + aRand.x * 3.4) * grain * pow(uZoom, 0.8) * (1.0 + heat * 0.2);
	float sShown = (grain > 1.0 ? step(0.38, aRand.z) : 1.0) * (1.0 - aDetail);

	float m = smoothstep(uFront - uFrontW * 0.35, uFront + uFrontW, sp.y);
	float em = m * m * (3.0 - 2.0 * m);
	// a small sideways sweep while a grain is in flight, so the regrouping reads as motion
	vec2 sweep = vec2(sin(aRand.z * 6.283 + uTime * 0.4) * 14.0, -18.0) * em * (1.0 - em) * 4.0;
	vec2 p = mix(zp, sp, em) + sweep;

	vColor = mix(photo, soil, em);
	vAlpha = mix(shown, sShown, em);
	float size = mix(pSize, sSize, em);
	vPx = size * uDpr;
	gl_PointSize = vPx;
	vec2 clip = vec2(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0);
	gl_Position = vec4(clip, 0.0, 1.0);
}
`;

export const pointsFrag = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vPx;

void main() {
	if (vAlpha < 0.5) discard;
	vec2 q = gl_PointCoord * 2.0 - 1.0;
	float r = length(q);
	float aa = 2.0 / max(vPx, 2.0);
	float a = 1.0 - smoothstep(1.0 - aa, 1.0, r);
	if (a <= 0.0) discard;
	// flat disc with a faintly darker rim, like a dab of paint
	vec3 c = vColor * (1.03 - 0.12 * smoothstep(0.55, 1.0, r));
	gl_FragColor = vec4(c, a);
}
`;

export const baseVert = /* glsl */ `
varying vec2 vScreen;
uniform vec2 uRes;
void main() {
	vScreen = vec2(uv.x, 1.0 - uv.y) * uRes;
	gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const baseFrag = /* glsl */ `
${common}
uniform sampler2D uImage;
uniform vec4 uFrame;   // offX, offY, dispW, dispH
uniform float uRot;
uniform float uBlurLod;
varying vec2 vScreen;

vec2 toTex(vec2 p) {
	float eu = (p.x - uFrame.x) / uFrame.z;
	float ev = (p.y - uFrame.y) / uFrame.w;
	float u = uRot > 0.5 ? 1.0 - ev : eu;
	float v = uRot > 0.5 ? eu : ev;
	return vec2(u, 1.0 - v);
}

void main() {
	vec2 p = vScreen;
	vec2 pre = uZoomTo + (p - uZoomTo) / uZoom;
	vec2 t = toTex(pre);
	vec2 px = vec2(1.0) / vec2(textureSize(uImage, 0)) * exp2(uBlurLod) * 1.4;
	vec3 blur = textureLod(uImage, t, uBlurLod).rgb * 0.36;
	blur += textureLod(uImage, t + vec2(px.x, 0.0), uBlurLod).rgb * 0.16;
	blur += textureLod(uImage, t - vec2(px.x, 0.0), uBlurLod).rgb * 0.16;
	blur += textureLod(uImage, t + vec2(0.0, px.y), uBlurLod).rgb * 0.16;
	blur += textureLod(uImage, t - vec2(0.0, px.y), uBlurLod).rgb * 0.16;
	vec3 night = vec3(0.047, 0.059, 0.071);
	vec3 surface = mix(night, blur * 0.52, blobMask(p, 0.5));

	float dd = layerDepth(p);
	float grain;
	vec3 layer = soilLayer(dd, grain);
	float heat = boreHeat(p.x, dd);
	vec3 field = mix(vec3(0.07, 0.055, 0.045), coolTint(layer) * 0.32, 0.5);
	field = mix(field, heatRamp(field, heat) * 0.5, smoothstep(0.0, 0.9, heat));

	float m = smoothstep(uFront - uFrontW * 0.35, uFront + uFrontW, p.y);
	gl_FragColor = vec4(mix(surface, field, m), 1.0);
}
`;

export const postVert = baseVert;

export const postFrag = /* glsl */ `
uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uTime;
uniform float uFront;
uniform float uBandH;
uniform float uBand;
uniform float uRib;
uniform vec4 uBores;
uniform float uPipes;
uniform float uGrain;
varying vec2 vScreen;

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

vec3 scene(vec2 p) {
	vec2 uv = vec2(p.x / uRes.x, 1.0 - p.y / uRes.y);
	return texture2D(uScene, clamp(uv, vec2(0.001), vec2(0.999))).rgb;
}

void main() {
	vec2 p = vScreen;
	float dy = (p.y - uFront) / uBandH;
	float band = exp(-dy * dy * 1.6) * uBand;
	vec3 col;
	if (band > 0.004) {
		// fluted glass: every vertical rib is a small cylindrical lens that shows a mirrored,
		// squeezed slice of what is behind it, smeared along the rib
		float f = fract(p.x / uRib) - 0.5;
		float bend = -f * uRib * 1.25 * band;
		vec3 acc = vec3(0.0);
		float wsum = 0.0;
		for (int i = -3; i <= 3; i++) {
			float fi = float(i);
			float w = 1.0 - abs(fi) / 4.0;
			vec2 q = p + vec2(bend, fi * 9.0 * band);
			acc.r += scene(q + vec2(1.6 * band, 0.0)).r * w;
			acc.g += scene(q).g * w;
			acc.b += scene(q - vec2(1.6 * band, 0.0)).b * w;
			wsum += w;
		}
		col = acc / wsum;
		float shade = 1.0 + band * (0.09 * cos(f * 6.2832) - 0.02);
		col *= shade;
		col += band * 0.16 * smoothstep(0.43, 0.5, abs(f)) * vec3(1.0, 0.98, 0.94);
		col = mix(col, vec3(0.96, 0.945, 0.91), band * 0.07);
	} else {
		col = scene(p);
	}

	// borehole U-pipes below the front
	if (uPipes > 0.0) {
		float below = smoothstep(uFront + uRes.y * 0.02, uFront + uRes.y * 0.09, p.y);
		float line = 0.0;
		for (int i = 0; i < 4; i++) {
			float bx = uBores[i];
			if (bx < -1.0) continue;
			float d1 = abs(p.x - (bx - 3.0));
			float d2 = abs(p.x - (bx + 3.0));
			line = max(line, 1.0 - smoothstep(0.35, 1.1, min(d1, d2)));
		}
		col = mix(col, vec3(0.93, 0.9, 0.84), line * below * uPipes * 0.7);
	}

	// fine grain takes the digital edge off the dots
	float g = hash(floor(p * 1.5) + fract(uTime * 7.0) * 61.0) - 0.5;
	col += g * uGrain;
	gl_FragColor = vec4(col, 1.0);
}
`;
