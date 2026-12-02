// GLSL for direction D2. CSS px with a top-left origin; colours stay in sRGB end to end, so hex
// values match the CSS tokens. One idea only: the city's lit windows become dots, and as the
// "front" rises the dots below it lift off and gather into a single flow of light.

const common = /* glsl */ `
uniform vec2 uRes;        // viewport, CSS px
uniform float uTime;
uniform float uOpen;      // opening mask, 0 = dark, >= 1.15 = fully open
uniform vec2 uFocus;
uniform float uZoom;
uniform vec2 uZoomTo;
uniform float uFront;     // CSS px from top; below it the dots have joined the flow
uniform float uFrontW;
// the flow
uniform vec2 uFlowO;
uniform vec2 uFlowD;
uniform float uFlowLen;
uniform float uFlowMargin;
uniform vec2 uSpread;     // lane spread at start / end
uniform vec2 uJit;        // jitter around a lane at start / end
uniform float uWave;
uniform vec2 uConv;       // convergence between these fractions of the length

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

vec2 flowNormal() {
	return vec2(-uFlowD.y, uFlowD.x);
}

float convAt(float u) {
	return smoothstep(uConv.x * uFlowLen, uConv.y * uFlowLen, u);
}

float centerOff(float u) {
	return uWave * sin(u / uFlowLen * 6.2832 * 0.8 + 0.4) * (1.0 - 0.55 * convAt(u));
}

vec2 flowPoint(float u, float lane, float g, float phase) {
	float c = convAt(u);
	float spread = mix(uSpread.x, uSpread.y, c);
	float jit = mix(uJit.x, uJit.y, c);
	// each lane sways on its own, then they braid into one
	float sway = sin(u / uFlowLen * 9.0 + phase * 6.2832 + uTime * 0.35) * spread * 0.22 * (1.0 - c);
	float off = centerOff(u) + lane * spread + sway + g * jit;
	return uFlowO + uFlowD * u + flowNormal() * off;
}
`;

export const pointsVert = /* glsl */ `
${common}
uniform sampler2D uImage;
uniform float uDpr;
uniform float uLod;
uniform float uDot;
uniform float uFlowT;    // flow clock: only runs once the flow has started
attribute vec2 aUv;
attribute float aSize;
attribute vec4 aRand;
attribute vec4 aFlow;    // start position along the flow, gaussian offset, lane (-1..1), speed
varying vec3 vColor;
varying float vAlpha;
varying float vFade;
varying float vPx;

void main() {
	vec2 base = position.xy;
	vec2 zp = uZoomTo + (base - uZoomTo) * uZoom;
	vec3 photo = textureLod(uImage, aUv, uLod).rgb;
	// grade: a touch more contrast, warmer highlights (the lit windows)
	float l = dot(photo, vec3(0.299, 0.587, 0.114));
	photo = mix(vec3(l), photo, 1.1);
	photo = (photo - 0.5) * 1.08 + 0.5;
	photo += vec3(0.03, 0.012, -0.025) * smoothstep(0.4, 0.9, l);
	photo *= 0.95 + (aRand.w - 0.5) * 0.16;
	photo = clamp(photo, 0.0, 1.0);
	float edge = blobMask(base, 0.24);
	float shown = step(aRand.y * 0.95, edge);
	float pSize = aSize * pow(uZoom, 0.9) * mix(0.55, 1.0, edge);

	// how much this dot is a light: bright and warm
	float lum = dot(photo, vec3(0.299, 0.587, 0.114));
	float warm = clamp((photo.r - photo.b) * 2.5 + 0.25, 0.0, 1.0);
	float lit = smoothstep(0.3, 0.72, lum) * mix(0.45, 1.0, warm);

	// flow state: stream along the lanes
	float span = uFlowLen + 2.0 * uFlowMargin;
	float u = -uFlowMargin + mod(aFlow.x + uFlowMargin + uFlowT * aFlow.w, span);
	vec2 fp = flowPoint(u, aFlow.z, aFlow.y, aRand.z);
	float cv = convAt(u);
	vec3 fc = photo / max(lum, 0.12) * mix(0.42, 0.97, lit);
	fc = mix(fc, vec3(0.98, 0.94, 0.86), cv * 0.35 * lit);
	// lights are the sparks; everything else becomes fine dust that gives the flow its body
	float fSize = mix(1.6, 4.4, lit) * (0.8 + 0.45 * aRand.x) * (1.0 + cv * 0.2) * uDot;
	float fFade = mix(0.5, 1.0, smoothstep(0.05, 0.3, lit));
	float fShown = 1.0;

	float m = smoothstep(uFront - uFrontW * 0.35, uFront + uFrontW, zp.y);
	float em = m * m * (3.0 - 2.0 * m);
	// lights lift a little on the way, then settle into their lane
	vec2 lift = vec2(sin(aRand.z * 6.2832) * 10.0, -uRes.y * 0.06 * (0.5 + aRand.z)) * em * (1.0 - em) * 4.0;
	vec2 p = mix(zp, fp, em) + lift;

	vColor = mix(photo, fc, em);
	vAlpha = mix(shown, fShown, em);
	vFade = mix(1.0, fFade, em);
	float size = mix(pSize, fSize, em);
	vPx = size * uDpr;
	gl_PointSize = vPx;
	gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}
`;

export const pointsFrag = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vFade;
varying float vPx;

void main() {
	if (vAlpha < 0.5) discard;
	vec2 q = gl_PointCoord * 2.0 - 1.0;
	float r = length(q);
	float aa = 2.0 / max(vPx, 2.0);
	float a = 1.0 - smoothstep(1.0 - aa, 1.0, r);
	if (a <= 0.0) discard;
	vec3 c = vColor * (1.03 - 0.12 * smoothstep(0.55, 1.0, r));
	gl_FragColor = vec4(c, a * vFade);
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
uniform float uBlurLod;
varying vec2 vScreen;

void main() {
	vec2 p = vScreen;
	vec2 pre = uZoomTo + (p - uZoomTo) / uZoom;
	vec2 t = vec2((pre.x - uFrame.x) / uFrame.z, 1.0 - (pre.y - uFrame.y) / uFrame.w);
	vec2 px = vec2(1.0) / vec2(textureSize(uImage, 0)) * exp2(uBlurLod) * 1.4;
	vec3 blur = textureLod(uImage, t, uBlurLod).rgb * 0.36;
	blur += textureLod(uImage, t + vec2(px.x, 0.0), uBlurLod).rgb * 0.16;
	blur += textureLod(uImage, t - vec2(px.x, 0.0), uBlurLod).rgb * 0.16;
	blur += textureLod(uImage, t + vec2(0.0, px.y), uBlurLod).rgb * 0.16;
	blur += textureLod(uImage, t - vec2(0.0, px.y), uBlurLod).rgb * 0.16;
	vec3 night = vec3(0.039, 0.055, 0.086);
	vec3 surface = mix(night, blur * 0.55, blobMask(p, 0.5));

	// after the lights have left: blue-hour dark, with a faint haze along the flow
	vec3 field = mix(vec3(0.063, 0.094, 0.15), vec3(0.03, 0.043, 0.07), p.y / uRes.y);
	vec2 rel = p - uFlowO;
	float u = dot(rel, uFlowD);
	float n = dot(rel, flowNormal());
	float c = convAt(u);
	float spread = mix(uSpread.x, uSpread.y, c);
	float d = n - centerOff(u);
	float sig = spread * 0.7 + min(uRes.x, uRes.y) * 0.06;
	float glow = exp(-d * d / (2.0 * sig * sig));
	field += vec3(0.085, 0.066, 0.045) * glow * (0.55 + 0.6 * c);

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
		// fluted glass, only where the front passes: each rib shows a mirrored, squeezed slice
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
		col *= 1.0 + band * (0.09 * cos(f * 6.2832) - 0.02);
		col += band * 0.16 * smoothstep(0.43, 0.5, abs(f)) * vec3(1.0, 0.98, 0.94);
		col = mix(col, vec3(0.96, 0.945, 0.91), band * 0.06);
	} else {
		col = scene(p);
	}
	float g = hash(floor(p * 1.5) + fract(uTime * 7.0) * 61.0) - 0.5;
	col += g * uGrain;
	gl_FragColor = vec4(col, 1.0);
}
`;
