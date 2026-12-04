// GLSL ES 3.00 for D4. Screen space is CSS px, top-left origin; colours stay sRGB end to end.
//
// One pinhole camera for everything: position uCam, a small turn uYaw about the vertical axis,
// focal length uF (CSS px) and a sideways lens shift uShift (phones use it to frame a slice of a
// wide cloud without parallax). Dot size follows perspective from the size it had at its own
// cloud's viewpoint. Depth of field adds a circle of confusion; out-of-focus dots are thinned in
// proportion to their blur and the survivors carry the light of the dropped ones, so the near field
// is a scatter of distinct soft discs (bokeh) rather than a smeared photograph.
//
// Blending is premultiplied "over" with the alpha written as a·(1 − uAdd): uAdd = 0 lays dots like
// paint (the photograph), uAdd → 1 adds them like light. The canvas is opaque, so the written alpha
// never reaches the page (Safari drops additive fragments with alpha 0 on transparent canvases).

const common = /* glsl */ `
uniform vec3 uCam;
uniform float uYaw;
uniform float uF;
uniform vec2 uRes;
uniform float uShift;
uniform float uShiftY;   // vertical lens shift (CSS px): frames a portrait plate from its top on short screens
uniform float uDpr;
uniform float uFocus;
uniform float uAperture;
uniform float uMaxPt;
uniform float uTime;
uniform vec4 uText;      // centre xy, half size xy (CSS px) of the text that must stay readable
uniform float uTextA;
uniform float uNav;      // height of the navigation band (CSS px): lit dots dim a little under it

out vec3 vCol;
out float vAlpha;
out float vSoft;
out float vPx;

const float PI = 3.14159265;

vec3 toView(vec3 p) {
	vec3 q = p - uCam;
	float c = cos(uYaw);
	float s = sin(uYaw);
	return vec3(c * q.x - s * q.z, q.y, s * q.x + c * q.z);
}

vec2 toScreen(vec3 q) {
	return uRes * 0.5 + vec2(uShift, uShiftY) + uF * vec2(q.x, -q.y) / q.z;
}

// Drawn diameter (CSS px) with depth of field; writes the energy factor and the softness.
float lens(float core, float z, out float energy, out float soft) {
	float inv = 1.0 / z - 1.0 / uFocus;
	float coc = uAperture * uF * abs(inv);
	// behind the focus plane the blur grows slowly and stops early (the far city stays crisp)
	coc = inv < 0.0 ? min(coc * 0.3, 4.0) : min(coc, 64.0);
	float size = sqrt(core * core + coc * coc);
	energy = core * core / (size * size);
	soft = coc / size;
	return size;
}

// Thin out blurred dots: keep a share that falls with the blur, the kept ones carry the light of
// the rest. Returns the alpha factor (0 for a dropped dot, fading at the threshold).
float thin(float energy, float r) {
	float keep = clamp(pow(energy, 0.62), 0.03, 1.0);
	float fade = 1.0 - smoothstep(keep * 0.8, keep, r);
	return fade * energy / keep;
}

float textMask(vec2 scr) {
	if (uTextA <= 0.0) return 0.0;
	vec2 d = abs(scr - uText.xy) - uText.zw;
	return (1.0 - smoothstep(0.0, 64.0, max(d.x, d.y))) * uTextA;
}

void finish(vec2 scr, float size, float soft, vec3 col, float alpha, float maskW) {
	// Engines cap gl_PointSize differently (WebKit lower than Chromium). A capped disc keeps the
	// alpha of the larger one it stands for: it reads a little dimmer, never as a hot spot.
	float px = min(size * uDpr + 1.0, uMaxPt);
	float nav = (1.0 - smoothstep(uNav, uNav + 56.0, scr.y)) * 0.6;
	alpha *= 1.0 - max(0.92 * textMask(scr), nav) * maskW;
	gl_Position = vec4(scr.x / uRes.x * 2.0 - 1.0, 1.0 - scr.y / uRes.y * 2.0, 0.0, 1.0);
	gl_PointSize = px;
	vCol = col;
	vAlpha = alpha;
	vSoft = soft;
	vPx = px;
}

void cull() {
	gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
	gl_PointSize = 0.0;
	vAlpha = 0.0;
	vCol = vec3(0.0);
	vSoft = 0.0;
	vPx = 1.0;
}
`;

export const cloudVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPos;   // xyz in the cloud's camera space, w = cover scale
layout(location = 1) in vec4 aUvr;   // u, v, random, size factor
layout(location = 2) in vec4 aCol;   // rgb, lit flag

uniform vec3 uOrigin;
uniform vec2 uZ;          // near, far of this cloud
uniform float uAspect;
uniform float uDot;       // focused dot diameter at the cloud's viewpoint (CSS px)
uniform float uCell;      // grid cell at the cloud's viewpoint (CSS px)
uniform float uMorph;     // 0 = photograph (cells), 1 = dots
uniform vec4 uLight;      // mode (0 lit, 1 filling, 2 draining), front 0..1, centre uv
uniform float uDormant;
uniform float uGain;
${common}

void main() {
	vec3 q = toView(uOrigin + aPos.xyz);
	if (q.z < 0.06) { cull(); return; }
	vec2 scr = toScreen(q);
	// off-screen dots (with room for the largest disc) cost nothing
	if (scr.x < -80.0 || scr.x > uRes.x + 80.0 || scr.y < -80.0 || scr.y > uRes.y + 80.0) { cull(); return; }

	float lum = dot(aCol.rgb, vec3(0.2126, 0.7152, 0.0722));

	// photograph -> dots: far cells shrink first, near ones last
	float dn = clamp((aPos.z - uZ.x) / (uZ.y - uZ.x), 0.0, 1.0);
	float t0 = (1.0 - dn) * 0.42 + aUvr.z * 0.06;
	float m = smoothstep(t0, t0 + 0.5, uMorph);
	float base = mix(uCell * 1.5 * aPos.w, uDot * aUvr.w, m);
	float core = base * aPos.z / q.z;

	float energy, soft;
	float size = lens(core, q.z, energy, soft);
	float a = thin(energy, aUvr.z);
	if (a <= 0.001) { cull(); return; }

	// light handed over by the band: a front grows from (filling) or shrinks to (draining) a point
	float lit = 1.0;
	float crest = 0.0;
	if (uLight.x > 0.5) {
		float d = length((aUvr.xy - uLight.zw) * vec2(uAspect, 1.0));
		float R = 1.25 * max(uAspect, 1.0);
		float w = 0.24;
		float f = uLight.x < 1.5 ? uLight.y : 1.0 - uLight.y;
		float edge = f * (R + w);
		lit = 1.0 - smoothstep(edge - w, edge, d);
		if (uLight.x < 1.5) crest = exp(-pow((d - edge + w * 0.5) / 0.05, 2.0)) * (1.0 - uLight.y) * 0.8;
	}
	float shine = mix(uDormant, 1.0, lit) + crest;
	// Seen from far off its own viewpoint a cloud stops being a picture: flat things (a glass wall)
	// stack into bright lines. While the camera is between clouds, dots seen at more than about 20°
	// from the direction their photograph saw them in fade out.
	if (uLight.x > 0.5) {
		vec3 P = uOrigin + aPos.xyz;
		float cosA = dot(normalize(aPos.xyz), normalize(P - uCam));
		shine *= smoothstep(0.83, 0.94, cosA);
	}

	// a few lit windows breathe; nothing else moves
	float tw = aCol.a > 0.5 ? 0.84 + 0.16 * sin(uTime * (0.7 + aUvr.z * 1.6) + aUvr.z * 50.0) : 1.0;
	// the sky's sprinkle stays quiet
	a *= mix(0.55, 1.0, smoothstep(0.05, 0.18, lum)) * shine * tw;
	vec3 col = aCol.rgb * mix(1.0, uGain, m) * (1.0 + crest * 0.6);
	// only lit dots need pushing back behind text; the faint sky grain stays as it is
	finish(scr, size, mix(0.0, soft, m), col, a, smoothstep(0.1, 0.32, lum));
}
`;

export const bandVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aLane;  // phase, lane across (-1..1), layer (-1..1), random
layout(location = 1) in vec3 aSrc;   // world position of the dot it leaves from
layout(location = 2) in vec3 aDst;   // world position of the dot it lands on
layout(location = 3) in vec4 aColA;
layout(location = 4) in vec4 aColB;

uniform vec3 uP[7];      // two cubic segments sharing uP[3]
uniform float uFlow;
uniform float uWidth;
uniform float uBandA;
uniform float uSize;     // world diameter of a band dot
${common}

vec3 cub(vec3 a, vec3 b, vec3 c, vec3 d, float u) {
	float v = 1.0 - u;
	return v * v * v * a + 3.0 * v * v * u * b + 3.0 * v * u * u * c + u * u * u * d;
}
vec3 dcub(vec3 a, vec3 b, vec3 c, vec3 d, float u) {
	float v = 1.0 - u;
	return 3.0 * v * v * (b - a) + 6.0 * v * u * (c - b) + 3.0 * u * u * (d - c);
}
vec3 bez(float u) {
	return u < 0.5 ? cub(uP[0], uP[1], uP[2], uP[3], u * 2.0) : cub(uP[3], uP[4], uP[5], uP[6], u * 2.0 - 1.0);
}
vec3 dbez(float u) {
	return u < 0.5 ? dcub(uP[0], uP[1], uP[2], uP[3], u * 2.0) : dcub(uP[3], uP[4], uP[5], uP[6], u * 2.0 - 1.0);
}

void main() {
	if (uBandA <= 0.001) { cull(); return; }
	float s = fract(aLane.x + uFlow * (0.92 + 0.16 * aLane.w));
	const float E = 0.14;
	float uu = clamp(s, E, 1.0 - E);
	float k = (uu - E) / (1.0 - 2.0 * E);
	float env = 0.55 + 0.45 * sin(PI * k);

	vec3 C = bez(uu);
	vec3 T = normalize(dbez(uu));
	vec3 N = normalize(cross(T, vec3(0.0, 1.0, 0.0)));
	vec3 B = cross(N, T);
	// the sheet ripples: a slow wave travels along it, a second one across it
	float a = aLane.y;
	float ph = k * 6.5 - uTime * 0.7;
	C += B * (0.3 * sin(ph + a * 0.9)) * env + N * 0.2 * sin(ph * 0.6 + 1.3 + a * 1.4) * env;
	float tw = k * 1.5 + 0.45 * sin(uTime * 0.11) - 0.35;
	vec3 W = B * cos(tw) - N * sin(tw);
	vec3 H = B * sin(tw) + N * cos(tw);
	vec3 p = C + W * (a * uWidth * env) + H * (aLane.z * uWidth * 0.07 * env);

	float lead = smoothstep(0.0, E, s);
	float tail = smoothstep(1.0 - E, 1.0, s);
	p = mix(aSrc, p, lead * lead * (3.0 - 2.0 * lead));
	p = mix(p, aDst, tail * tail * (3.0 - 2.0 * tail));

	vec3 q = toView(p);
	if (q.z < 0.06) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -80.0 || scr.x > uRes.x + 80.0 || scr.y < -80.0 || scr.y > uRes.y + 80.0) { cull(); return; }

	// where the sheet turns edge-on its lanes stack into one bright line: let it go thin and quiet
	float edgeOn = abs(dot(W, normalize(p - uCam)));
	float core = uSize * (0.75 + 0.5 * aLane.w) * uF / q.z;
	float energy, soft;
	float size = lens(core, q.z, energy, soft);
	float al = thin(energy, fract(aLane.w * 7.31));
	if (al <= 0.001) { cull(); return; }
	vec3 col = mix(aColA.rgb, aColB.rgb, smoothstep(0.3, 0.7, s)) * 1.15;
	// edges of the sheet are a little fainter, so it has a body rather than a hard outline
	al *= uBandA * (0.55 + 0.45 * (1.0 - a * a)) * smoothstep(0.0, 0.05, s) * (1.0 - smoothstep(0.95, 1.0, s));
	al *= 1.0 - 0.9 * smoothstep(0.4, 0.95, edgeOn) * (0.35 + 0.65 * lead * (1.0 - tail));
	finish(scr, size, soft, col, al, 1.0);
}
`;

export const dotFrag = /* glsl */ `#version 300 es
precision highp float;
in vec3 vCol;
in float vAlpha;
in float vSoft;
in float vPx;
uniform float uAdd;
out vec4 outColor;

void main() {
	if (vAlpha <= 0.002) discard;
	vec2 d = gl_PointCoord * 2.0 - 1.0;
	float r = length(d);
	float feather = max(3.0 / vPx, vSoft * 0.45);
	float a = 1.0 - smoothstep(1.0 - feather, 1.0, r);
	if (a <= 0.002) discard;
	// out-of-focus discs keep a faint brighter rim, like a lens
	a *= 1.0 + vSoft * 0.45 * smoothstep(0.45, 0.92, r);
	float A = min(1.0, a * vAlpha);
	outColor = vec4(vCol * A, A * (1.0 - uAdd));
}
`;
