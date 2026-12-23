// GLSL ES 3.00. Screen space is CSS px inside the view being drawn, top-left origin; colours stay
// sRGB end to end.
//
// Two kinds of dots share one camera and one lens. The dots of a place (a photograph and its depth)
// never move: only the camera does. The working dots travel along lanes (cubic Béziers) on a clock
// of their own: samples that fall and stay, packets that cross between windows, heat that rises and
// fades to grey, water in pipes. The air of the last place is a third kind: its dots follow ways
// computed beforehand through a changing field and kept in a texture (air.ts).
//
// Blending is premultiplied "over" with the alpha written as a·(1 − add): add = 0 lays dots like
// paint (the photograph), add near 1 adds them like light. The canvas is opaque, so the written alpha
// never reaches the page (Safari drops additive fragments with alpha 0 on transparent canvases).

/** The wind between two places, for whatever has uRes and uGust. */
export const wind = /* glsl */ `
// Between two places a wind goes over the view, from its right side to its left. It takes the dots of the one along and
// brings those of the other. All of them fly in one stream, each along the line of it that leads through its own place:
// so a lit window is drawn out into a ribbon of light, and a ribbon draws together into a window.
// (0 a dot is at rest … 1 it is gone)
float flown(vec2 scr, float r) {
	if (uGust.y == 0.0) return 0.0;
	vec2 p = scr / uRes.y;
	float front = 1.0 - scr.x / uRes.x + 0.11 * sin(p.y * 4.3 + uGust.z * 2.1) + 0.06 * sin(p.y * 10.7 + p.x * 5.0 + uGust.z);
	float t = clamp((uGust.x - 0.38 * clamp(front, 0.0, 1.0) - 0.08 * r) / 0.4, 0.0, 1.0);
	return uGust.y > 0.0 ? t : 1.0 - t;
}
// what is no dot (a pipe, a thread, the glow in the air) goes out as the wind comes
float calm(vec2 scr) { return 1.0 - smoothstep(0.0, 0.25, flown(scr, 0.0)); }
`;

export const common = /* glsl */ `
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
uniform vec3 uGust;      // the wind between two places: how far it has come (0…1) · 1 it takes these dots off, -1 it brings them, 0 there is none · which one it is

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

float hash(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

${wind}
// the stream: a drift, and a swirl that has no springs and no drains (it draws the dots into threads and leaves no holes)
vec2 stream(vec2 p) {
	p.x += uGust.z * 3.7 + uTime * 0.05;
	vec2 v = vec2(-1.0, -0.16);
	v += cos(dot(p, vec2(1.3, 2.9)) + 0.4) * vec2(2.9, -1.3) * 0.24;
	v += cos(dot(p, vec2(-3.1, 4.7)) + 2.1) * vec2(4.7, 3.1) * 0.10;
	v += cos(dot(p, vec2(5.9, 8.3)) + 4.0) * vec2(8.3, -5.9) * 0.045;
	return v;
}
vec2 carried(vec2 scr, float t, float r) {
	float unit = min(uRes.y, uRes.x * 1.1), l = uGust.y * t * t * (0.25 + 1.5 * r) * 0.22;
	vec2 p = scr / unit;
	for (int i = 0; i < 5; i++) p += stream(p) * l;
	return p * unit;
}

void finish(vec2 scr, float size, float soft, vec3 col, float alpha, float maskW) {
	if (uGust.y != 0.0) {
		float r = hash(vec2(float(gl_VertexID % 4096) * 0.37, float(gl_VertexID / 4096) * 0.73 + 1.7)), t = flown(scr, r);
		if (t > 0.0) {
			float r2 = fract(r * 57.31), up = smoothstep(0.0, 0.3, t);
			scr = carried(scr, t, r2);
			// (drawn out, they would pale; and a few come close by the eye)
			alpha *= (1.0 + max(0.0, uGust.y) * 0.9 * smoothstep(0.1, 0.5, t)) * (1.0 - smoothstep(0.55, 1.0, t));
			if (r < 0.035) {
				size *= 1.0 + 5.0 * up * r2;
				soft = max(soft, 0.8 * up * r2);
				alpha *= 1.0 - 0.8 * up * r2;
			}
		}
	}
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
uniform vec4 uSpin;       // a turn about an upright axis: cos, sin, z of the axis · 1 where there is one
uniform vec3 uSpinTo;     // where that axis goes: x, z · how far all of it sinks
uniform vec4 uHearth;     // the amber lights: how bright over the front of the warmth, and under it · y of that front · how far zone 1 has sunk away
uniform vec4 uGlow;       // and how much brighter in each of the four buildings, from left to right
uniform vec4 uLamp;       // a red light that stands in the place: x, y, z · how strong (plume.ts)
${common}

const float WAVE = 2.6;   // a wave of signals starts every WAVE seconds, four waves in a cycle

void main() {
	vec3 q = aPos.xyz;
	if (uSpin.w > 0.5) {
		float d = q.z - uSpin.z;
		q = vec3(uSpinTo.x + uSpin.x * q.x - uSpin.y * d, q.y + uSpinTo.z, uSpinTo.y + uSpin.y * q.x + uSpin.x * d);
	}
	if (uHearth.w > 0.0 && aAux.y > 0.5 && aAux.y < 1.5) q.y -= uHearth.w * (0.04 + 1.3 * aUvr.z * aUvr.z);
	q -= uCam;
	if (q.z < 0.06) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -70.0 || scr.x > uRes.x + 70.0 || scr.y < -70.0 || scr.y > uRes.y + 70.0) { cull(); return; }

	// a place may carry a film: its frame takes over the colour of the dots
	vec3 tint = aCol.rgb;
	if (uFilmA > 0.0) tint = mix(tint, texture(uFilm, aUvr.xy).rgb, uFilmA);
	float lum = dot(tint, vec3(0.2126, 0.7152, 0.0722));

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
	float mask = smoothstep(0.1, 0.32, lum);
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
		shine = mix(0.07, 1.0, state) + flash * uWorkA * 0.9;
		shine = min(shine, 1.6);
		mask = 1.0;
	} else {
		// a few lit dots breathe; nothing else moves
		shine = aCol.a > 0.5 ? 0.88 + 0.12 * sin(uTime * (0.7 + aUvr.z * 1.6) + aUvr.z * 50.0) : 1.0;
	}
	if (aAux.x < 0.0) shine *= mix(uCut.z, 1.0, smoothstep(uCut.x, uCut.y, lum));
	float glow = aPos.x < -1.5 ? uGlow.x : aPos.x < 0.0 ? uGlow.y : aPos.x < 1.5 ? uGlow.z : uGlow.w;
	shine *= mix(1.0, glow * mix(uHearth.y, uHearth.x, smoothstep(-0.16, 0.16, aPos.y - uHearth.z)), smoothstep(0.12, 0.34, lum) * smoothstep(-0.02, 0.08, tint.r - tint.b));
	float zone = aAux.y;
	float dim = zone > 2.5 ? uZone.z : zone > 1.5 ? uZone.y : zone > 0.5 ? uZone.x : 0.0;
	float rim = smoothstep(0.0, 0.07, aUvr.y) * smoothstep(0.0, 0.07, 1.0 - aUvr.y) * smoothstep(0.0, 0.05, aUvr.x) * smoothstep(0.0, 0.05, 1.0 - aUvr.x);
	rim = mix(1.0, rim, uEdge);
	// the sky's sprinkle stays quiet
	a *= mix(0.5, 1.0, smoothstep(0.03, 0.12, lum)) * shine * (1.0 - dim) * rim * uAlpha;
	// as dots the place covers less of the screen than its photograph did: lift the shadows a little
	vec3 col = mix(tint, pow(tint, vec3(0.8)) * uGain, m);
	if (uLamp.w > 0.0) {
		vec3 to = uLamp.xyz - aPos.xyz;
		float k = m * uLamp.w / (1.0 + dot(to, to) * 26.0);
		col = mix(col, vec3(1.0, 0.15, 0.07) * (0.10 + 1.5 * lum), min(k, 0.94));
	}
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
	finish(scr, size, soft, col.rgb, a * col.a * vis * uFlowA, 0.75);
}
`;

export const pathVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
layout(location = 0) in vec4 aA;   // row of the way, place in the trail (0 the head), moment it is let go (s), life (s)
layout(location = 1) in vec4 aB;   // random, size factor, share of the life it takes to appear, share at which it starts to go

uniform sampler2D uPaths;   // one row for each way: u, v of the plate, the wind's speed (0…1), 0 gone · 1 outdoors · 2 in the room
uniform float uSteps;       // samples in a row
uniform float uTrail;       // dots in a trail
uniform float uWork;
uniform float uPeriod;      // the gusts of the field come again after this (s)
uniform float uGap;         // seconds between the dots of a trail
uniform float uFlowA;
uniform float uDotPx;       // diameter of a head (CSS px)
uniform vec3 uPlate;        // aspect, horizon, plate height ÷ distance
uniform vec4 uNear;         // distance of the near building and of the far one, and the u between which one gives way to the other
${common}

void main() {
	if (uFlowA <= 0.001) { cull(); return; }
	float life = aA.w;
	// the dot is let go at its moment of the gusts' period, and is followed for its life
	float s = mod(uWork - aA.z, uPeriod) / life;
	if (s > 1.0) { cull(); return; }
	// each dot of the trail is where the head was a moment before
	float e = s - aA.y * uGap / life;
	if (e < 0.0) { cull(); return; }
	float x = e * (uSteps - 1.0);
	float i0 = floor(x);
	int row = int(aA.x + 0.5);
	vec4 p0 = texelFetch(uPaths, ivec2(int(i0), row), 0);
	vec4 p1 = texelFetch(uPaths, ivec2(int(min(i0 + 1.0, uSteps - 1.0)), row), 0);
	if (p0.w < 0.5) { cull(); return; }
	vec4 p = p1.w < 0.5 ? p0 : mix(p0, p1, x - i0);
	bool room = p0.w > 1.5;

	float z = room ? uNear.x + 0.05 : mix(uNear.x, uNear.y, smoothstep(uNear.z, uNear.w, p.x));
	vec3 pos = vec3((p.x - 0.5) * uPlate.x * uPlate.z * z, -(p.y - uPlate.y) * uPlate.z * z, z);
	vec3 q = pos - uCam;
	if (q.z < 0.06) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -40.0 || scr.x > uRes.x + 40.0 || scr.y < -40.0 || scr.y > uRes.y + 40.0) { cull(); return; }

	float tail = 1.0 - aA.y / uTrail;
	float vis = smoothstep(0.0, aB.z, s) * (1.0 - smoothstep(aB.w, 1.0, s)) * (p1.w < 0.5 ? 0.0 : 1.0);
	// the plate has an edge; the air ends with it
	vis *= smoothstep(0.0, 0.06, p.y) * smoothstep(0.0, 0.05, p.x) * smoothstep(0.0, 0.05, 1.0 - p.x);
	// wind speed: still air a dim deep blue and small, then the area's colour (hue 176), the fastest air
	// nearly white and larger; the trail of a fast dot reaches further back, so fast air draws long strokes
	// (the root spreads the slow speeds of the sheltered air apart)
	const vec3 deep = vec3(0.27, 0.90, 0.85);
	float k = smoothstep(0.12, 1.08, sqrt(p.z));
	vec3 col = k < 0.5 ? mix(vec3(0.22, 0.34, 0.82), deep, k * 2.0) : mix(deep, vec3(0.93, 0.99, 1.0), k * 2.0 - 1.0);
	float a = mix(0.42, 1.0, pow(k, 0.8));
	float grow = mix(0.7, 1.3, k);
	float size = uDotPx * aB.y * mix(0.5, 1.0, tail) * grow;
	// the air runs on to the top of the screen, but under the head line it keeps a fifth of its light and under the
	// words a tenth (the whole mask, as the brightest dots of a picture take it; the flow takes three quarters), so
	// the words stay clear of it
	finish(scr, size, 0.0, col, a * vis * pow(tail, 1.3) * uFlowA, 1.0);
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
