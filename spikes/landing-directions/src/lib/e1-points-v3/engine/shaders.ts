// GLSL ES 3.00. Screen space is CSS px inside the view being drawn, top-left origin; colours stay
// sRGB end to end.
//
// Two kinds of dots share one camera and one lens. The dots of a place (a photograph and its depth)
// never move: only the camera does. The working dots travel along lanes (cubic Béziers) on a clock
// of their own: samples that fall and stay, packets that cross between windows, heat that rises and
// fades to grey, water in pipes.
//
// Blending is premultiplied "over" with the alpha written as a·(1 − add): add = 0 lays dots like
// paint (the photograph), add near 1 adds them like light. The canvas is opaque, so the written alpha
// never reaches the page (Safari drops additive fragments with alpha 0 on transparent canvases).
//
// A place photographed by day (uDay) stands on a light ground: its dots are laid like ink, never
// added, and what they carry is the dark of the photograph. The working dots, made to glow on the
// night, turn to inks of their own colour there (ink()).

const common = /* glsl */ `
uniform vec3 uCam;
uniform float uF;
uniform vec2 uRes;
uniform vec2 uShift;     // lens shift (CSS px)
uniform float uDpr;
uniform float uFocus;
uniform float uAperture;
uniform float uMaxPt;
uniform float uTime;
uniform vec4 uText;      // centre xy, half size xy (CSS px) of the text that must stay readable
uniform float uTextA;
uniform float uNav;      // height of the head line (CSS px): lit dots dim a little under it
uniform float uDay;      // 1 for a place photographed by day (a light ground), 0 for one by night

out vec3 vCol;
out float vAlpha;
out float vSoft;
out float vPx;

vec2 toScreen(vec3 q) {
	return uRes * 0.5 + uShift + uF * vec2(q.x, -q.y) / q.z;
}

// Drawn diameter (CSS px) with depth of field; writes the energy factor and the softness.
float lens(float core, float z, out float energy, out float soft) {
	float inv = 1.0 / z - 1.0 / uFocus;
	float coc = uAperture * uF * abs(inv);
	// behind the focus plane the blur grows slowly and stops early (the far city stays crisp)
	coc = inv < 0.0 ? min(coc * 0.3, 4.0) : min(coc, 56.0);
	float size = sqrt(core * core + coc * coc);
	energy = core * core / (size * size);
	soft = coc / size;
	return size;
}

// Thin out blurred dots: the kept ones carry the light of the rest.
float thin(float energy, float r) {
	float keep = clamp(pow(energy, 0.62), 0.03, 1.0);
	float fade = 1.0 - smoothstep(keep * 0.8, keep, r);
	return fade * energy / keep;
}

float textMask(vec2 scr) {
	if (uTextA <= 0.0) return 0.0;
	vec2 d = abs(scr - uText.xy) - uText.zw;
	return (1.0 - smoothstep(0.0, 72.0, max(d.x, d.y))) * uTextA;
}

void finish(vec2 scr, float size, float soft, vec3 col, float alpha, float maskW) {
	// Engines cap gl_PointSize differently. A capped disc keeps the alpha of the larger one it
	// stands for: it reads a little dimmer, never as a hot spot.
	float px = min(size * uDpr + 1.0, uMaxPt);
	float nav = (1.0 - smoothstep(uNav, uNav + 48.0, scr.y)) * 0.8;
	alpha *= 1.0 - max(0.9 * textMask(scr), nav) * maskW;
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

// A colour made to glow on the dark as an ink for a light ground: a bright one darkens (the brighter, the
// darker), one already as dark as an ink keeps its value, and the hue stays.
vec3 ink(vec3 c) {
	float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
	float t = min(y, 0.2 + 0.45 * (1.0 - y));
	vec3 s = c * (t / max(y, 1e-3));
	float g = dot(s, vec3(0.2126, 0.7152, 0.0722));
	return clamp(vec3(g) + (s - vec3(g)) * 2.2, 0.0, 1.0);
}

float hash(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}
`;

export const cloudVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
layout(location = 0) in vec4 aPos;   // xyz in the place's camera space, w = cover scale
layout(location = 1) in vec4 aUvr;   // u, v, random, size factor
layout(location = 2) in vec4 aCol;   // rgb, lit flag
layout(location = 3) in vec4 aAux;   // window id (-1: none), zone, two window numbers

uniform vec2 uZ;          // near, far of this place
uniform float uDot;       // focused dot diameter at the place's viewpoint (CSS px)
uniform float uDepth;     // near dots this much larger, far ones this much smaller
uniform float uCell;      // grid cell at the place's viewpoint (CSS px)
uniform float uMorph;     // 0 = photograph (cells), 1 = dots
uniform float uGain;
uniform float uAlpha;
uniform float uEdge;      // fade toward the rim of the plate (the photograph has none)
uniform int uMode;        // what the windows do: 0 stay, 1 flicker, 2 pass signals
uniform float uWork;      // the working clock (s)
uniform float uWorkA;     // how far the work has taken over (0..1)
uniform vec3 uZone;       // dimming of zones 1, 2, 3
uniform vec3 uCut;        // brightness below .x fades toward .z, full from .y up
uniform sampler2D uFilm;  // a film of the place: its frame at the plate's u, v gives the dot its colour
uniform float uFilmA;     // 0 the photograph's colours · 1 the film's
${common}

const float WAVE = 2.6;   // a wave of signals starts every WAVE seconds, four waves in a cycle
const float DEEP = 1.45;  // by day, how much deeper the dots are than the photograph's cells (they leave the ground between them)
const vec3 LIT = vec3(0.9, 0.66, 0.38); // by day, the colour of a window whose lights are on (warm, behind the glass)

void main() {
	vec3 q = aPos.xyz - uCam;
	if (q.z < 0.06) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -70.0 || scr.x > uRes.x + 70.0 || scr.y < -70.0 || scr.y > uRes.y + 70.0) { cull(); return; }

	// a place may carry a film: its frame takes over the colour of the dots
	vec3 tint = aCol.rgb;
	if (uFilmA > 0.0) tint = mix(tint, texture(uFilm, aUvr.xy).rgb, uFilmA);
	float lum = dot(tint, vec3(0.2126, 0.7152, 0.0722));
	// what a dot carries: its light on the night's ground, its dark on the day's
	float lv = uDay > 0.5 ? 1.0 - lum : lum;

	// photograph -> dots: far cells shrink first, near ones last
	float dn = clamp((aPos.z - uZ.x) / (uZ.y - uZ.x), 0.0, 1.0);
	float t0 = (1.0 - dn) * 0.42 + aUvr.z * 0.06;
	float m = smoothstep(t0, t0 + 0.5, uMorph);
	float base = mix(uCell * 1.5 * aPos.w, uDot * aUvr.w * mix(1.0 + uDepth, 1.0 - uDepth, dn), m);
	float core = base * aPos.z / q.z;

	float energy, soft;
	float size = lens(core, q.z, energy, soft);
	float a = thin(energy, aUvr.z);
	if (a <= 0.001) { cull(); return; }

	// windows: a lit one is drawn as photographed, an unlit one holds the light of a lit neighbour
	float shine = 1.0;
	float warm = 0.0;
	float mask = smoothstep(0.1, 0.32, lv);
	if (aAux.x >= 0.0) {
		float was = aCol.a;
		float state = was;
		float flash = 0.0;
		if (uMode == 1) {
			float tk = (uWork - aAux.z) / aAux.w;
			if (tk >= 0.0) {
				float k = floor(tk);
				float f = (tk - k) * aAux.w;
				float cur = step(0.56, hash(vec2(aAux.x, k)));
				float prev = k < 0.5 ? was : step(0.56, hash(vec2(aAux.x, k - 1.0)));
				state = mix(prev, cur, smoothstep(0.0, 0.3, f));
				flash = exp(-f / 0.16);
			}
		} else if (uMode == 2) {
			// aAux.z: when a wave reaches this window (s after the wave starts) · aAux.w: which of the
			// four waves it takes part in · the region says what the window is: 1 a source, 2 a node of
			// the net (dark until a signal arrives), 3 a window that answers
			int bits = int(aAux.w + 0.5);
			float cycle = 4.0 * WAVE;
			float newest = 1e3;
			float on = 0.0;
			for (int k = 0; k < 4; k++) {
				float f = mod(uWork - float(k) * WAVE - aAux.z, cycle);
				float hit = float((bits >> k) & 1);
				flash += hit * exp(-f / 0.55);
				if (f < newest) { newest = f; on = hit; }
			}
			float role = aAux.y;
			state = role > 2.5 ? mix(0.16, 1.0, on) : role > 1.5 ? 0.2 : 0.7;
			flash *= role > 2.5 ? 0.4 : role > 1.5 ? 1.5 : 0.7;
		}
		state = mix(was, state, uWorkA);
		if (uDay > 0.5) {
			// by day a window keeps its glass, and one whose lights are on reads warm
			warm = clamp(state * 0.62 + flash * uWorkA * 0.35, 0.0, 0.8);
		} else {
			shine = mix(0.07, 1.0, state) + flash * uWorkA * 0.9;
			shine = min(shine, 1.6);
		}
		mask = 1.0;
	} else {
		// a few lit dots breathe; nothing else moves
		shine = aCol.a > 0.5 ? 0.88 + 0.12 * sin(uTime * (0.7 + aUvr.z * 1.6) + aUvr.z * 50.0) : 1.0;
	}
	if (aAux.x < 0.0) shine *= mix(uCut.z, 1.0, smoothstep(uCut.x, uCut.y, lv));
	float zone = aAux.y;
	float dim = zone > 2.5 ? uZone.z : zone > 1.5 ? uZone.y : zone > 0.5 ? uZone.x : 0.0;
	float rim = smoothstep(0.0, 0.07, aUvr.y) * smoothstep(0.0, 0.07, 1.0 - aUvr.y) * smoothstep(0.0, 0.05, aUvr.x) * smoothstep(0.0, 0.05, 1.0 - aUvr.x);
	rim = mix(1.0, rim, uEdge);
	// the sky's sprinkle stays quiet
	a *= mix(0.5, 1.0, smoothstep(0.03, 0.12, lv)) * shine * (1.0 - dim) * rim * uAlpha;
	// as dots the place covers less of the screen than its photograph did: lift the shadows a little (by night),
	// or deepen the dots a little (by day)
	vec3 col = uDay > 0.5 ? mix(tint, pow(tint, vec3(DEEP)), m) : mix(tint, pow(tint, vec3(0.8)) * uGain, m);
	col = mix(col, LIT, warm);
	finish(scr, size, mix(0.0, soft, m), col, a, mask);
}
`;

export const flowVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec3 aP0;
layout(location = 1) in vec3 aP1;
layout(location = 2) in vec3 aP2;
layout(location = 3) in vec3 aP3;
layout(location = 4) in vec4 aT;     // start, duration, period, kind (0 loop · 1 once and stay · 2 stay put · 3 loop, slow at first ·
                                     // 6 a loop that starts at its start: one piece of a longer path, +0.1 it fades in, +0.2 it fades out)
layout(location = 5) in vec4 aK;     // random, world diameter, wobble (none for kind 6), colour curve
layout(location = 6) in vec4 aColA;
layout(location = 7) in vec4 aColB;

uniform float uWork;
uniform float uFlowA;
uniform float uSizeK;
${common}

void main() {
	if (uFlowA <= 0.001) { cull(); return; }
	float s;
	float vis = 1.0;
	if (aT.w > 5.5) {
		if (uWork < aT.x) { cull(); return; }
		s = fract((uWork - aT.x) / aT.z) * aT.z / aT.y;
		if (s > 1.0) { cull(); return; }
		float ends = floor((aT.w - 6.0) * 10.0 + 0.5);
		if (mod(ends, 2.0) > 0.5) vis *= smoothstep(0.0, 0.3, s);
		if (ends > 1.5) vis *= 1.0 - smoothstep(0.6, 1.0, s);
	} else if (aT.w < 0.5 || aT.w > 2.5) {
		s = fract((uWork - aT.x) / aT.z) * aT.z / aT.y;
		if (s > 1.0) { cull(); return; }
		vis = smoothstep(0.0, 0.05, s) * (1.0 - smoothstep(0.9, 1.0, s));
	} else if (aT.w < 1.5) {
		if (uWork < aT.x) { cull(); return; }
		s = clamp((uWork - aT.x) / aT.y, 0.0, 1.0);
		vis = smoothstep(0.0, 0.08, s);
	} else {
		s = 1.0;
	}
	// falling things start slowly and settle; flowing things keep their pace
	float e = aT.w > 5.5 ? s : aT.w > 0.5 && aT.w < 1.5 ? s * s * (3.0 - 2.0 * s) : aT.w > 2.5 ? pow(s, 1.8) : s;
	float v = 1.0 - e;
	vec3 p = v * v * v * aP0 + 3.0 * v * v * e * aP1 + 3.0 * v * e * e * aP2 + e * e * e * aP3;
	float wob = aT.w > 5.5 ? 0.0 : aK.z * (aT.w > 1.5 && aT.w < 2.5 ? 1.0 : s);
	p += wob * vec3(sin(aK.x * 40.0 + uTime * 0.9 + s * 9.0), cos(aK.x * 23.0 + uTime * 0.7 + s * 7.0), 0.0);

	vec3 q = p - uCam;
	if (q.z < 0.06) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -70.0 || scr.x > uRes.x + 70.0 || scr.y < -70.0 || scr.y > uRes.y + 70.0) { cull(); return; }

	float core = max(aK.y * uSizeK * uF / q.z, 0.9);
	float energy, soft;
	float size = lens(core, q.z, energy, soft);
	float a = thin(energy, fract(aK.x * 7.31));
	if (a <= 0.001) { cull(); return; }
	float c = pow(s, aK.w);
	vec4 col = mix(aColA, aColB, c);
	finish(scr, size, soft, uDay > 0.5 ? ink(col.rgb) : col.rgb, a * col.a * vis * uFlowA, 0.75);
}
`;

export const dotFrag = /* glsl */ `#version 300 es
precision highp float;
in vec3 vCol;
in float vAlpha;
in float vSoft;
in float vPx;
uniform float uAdd;
uniform float uRim;       // width of a dot's soft rim (device px)
out vec4 outColor;

void main() {
	if (vAlpha <= 0.002) discard;
	vec2 d = gl_PointCoord * 2.0 - 1.0;
	float r = length(d);
	float feather = max(uRim / vPx, vSoft * 0.45);
	float a = 1.0 - smoothstep(1.0 - feather, 1.0, r);
	if (a <= 0.002) discard;
	// out-of-focus discs keep a faint brighter rim, like a lens
	a *= 1.0 + vSoft * 0.45 * smoothstep(0.45, 0.92, r);
	float A = min(1.0, a * vAlpha);
	outColor = vec4(vCol * A, A * (1.0 - uAdd));
}
`;
