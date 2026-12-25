// GLSL ES 3.00. Screen space is CSS px inside the view being drawn, top-left origin; colours stay
// sRGB end to end.
//
// Every kind of dot shares one camera and one lens (`common`). The dots of a place (a photograph and its depth: the
// program below) never move by themselves: only the camera does. What happens in the places has programs of its own:
// falls.ts, earth.ts, air.ts.
//
// Blending is premultiplied "over" with the alpha written as a·(1 − add): add = 0 lays dots like
// paint (the photograph), add near 1 adds them like light. The canvas is opaque, so the written alpha
// never reaches the page (Safari drops additive fragments with alpha 0 on transparent canvases).

import { hushed } from './water.js';
import { hall } from './windows.js';

/** how far the building in the middle of the second place leans in its photograph (across, for each step up) */
export const LEAN = 0.03;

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
uniform float uAdd;      // 0 the dots are paint … 1 they are light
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

// how much is seen of a point when a building that stands before the others comes between the eye and it: x of the
// building's right end, y of its foot, y of its roof, z (0: there is none)
float seen(vec3 p, vec4 by) {
	if (by.w <= 0.0 || p.z < by.w + 0.7) return 1.0;
	vec2 at = uCam.xy + (p.xy - uCam.xy) * (by.w - uCam.z) / (p.z - uCam.z);
	return at.y < by.y || at.y > by.z ? 1.0 : smoothstep(by.x, by.x + 0.03, at.x);
}

float textMask(vec2 scr) {
	if (uTextA <= 0.0) return 0.0;
	return (1.0 - smoothstep(0.0, 76.0, length(max(abs(scr - uText.xy) - uText.zw, 0.0)))) * uTextA;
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

// how much of its light a dot keeps while the wind carries it (a wall of light that arrives all at once would go white)
float aloft = 1.0;

void cull() {
	gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
	gl_PointSize = 0.0;
	vAlpha = 0.0;
	vCol = vec3(0.0);
	vSoft = 0.0;
	vPx = 1.0;
}

void finish(vec2 scr, float size, float soft, vec3 col, float alpha, float maskW) {
	if (uGust.y != 0.0) {
		float r = hash(vec2(float(gl_VertexID % 4096) * 0.37, float(gl_VertexID / 4096) * 0.73 + 1.7)), t = flown(scr, r);
		if (t > 0.0) {
			float r2 = fract(r * 57.31), up = smoothstep(0.0, 0.3, t);
			scr = carried(scr, t, r2);
			alpha *= mix(1.0, aloft, up);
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
	// (one that would show nothing is not laid on the picture at all: dotFrag throws its every pixel away, or, where dots are
	// light and not paint, it is less than a third of the smallest step a screen can show)
	if (alpha <= 0.002 || (uAdd > 0.999 && alpha * max(col.r, max(col.g, col.b)) < 0.0012)) { cull(); return; }
	gl_Position = vec4(scr.x / uRes.x * 2.0 - 1.0, 1.0 - scr.y / uRes.y * 2.0, 0.0, 1.0);
	gl_PointSize = px;
	vCol = col;
	vAlpha = alpha;
	vSoft = soft;
	vPx = px;
}

`;

export const cloudVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPos;   // xyz in the place's camera space, w = cover scale
layout(location = 1) in vec4 aUvr;   // u, v, random, size factor
layout(location = 2) in vec4 aCol;   // rgb, lit flag
layout(location = 3) in vec2 aAux;   // window id (-1: none), zone

uniform vec2 uZ;          // near, far of this place
uniform float uDot;       // focused dot diameter at the place's viewpoint (CSS px)
uniform float uDepth;     // near dots this much larger, far ones this much smaller
uniform float uCell;      // grid cell at the place's viewpoint (CSS px)
uniform float uMorph;     // 0 = photograph (cells), 1 = dots
uniform float uGain;
uniform float uAlpha;
uniform float uEdge;      // fade toward the rim of the plate (the photograph has none)
uniform float uFoot;      // v of its lower rim (more than 1 where its ground goes on below it)
uniform vec3 uZone;       // dimming of zones 1, 2, 3
uniform vec4 uFade;       // zone 2 goes dark from u = x to u = y of the plate, and toward its upper rim at v = z, by w
uniform vec2 uLeave;      // the place goes dot by dot, from the left: u of the front, and how wide that is (0: it stays)
uniform vec4 uHearth;     // the amber lights: how bright over the front of the warmth, and under it · y of that front · how far zone 1 has sunk away
uniform vec4 uPart;       // the part of the plate that has a finer grain too: u from, to, v from, to
uniform vec3 uPartK;      // 1 these are the plain dots, -1 the finer ones, 0 there is only one grain · how far the finer ones have it · for what stands nearer than this
uniform vec4 uSeat;       // a round part of it keeps the finer grain whatever the rest does: its middle u, v, how far it reaches (0: none)
uniform float uClose;     // the eye has gone up to a part of the place: what lies right before it goes dim (1: it is there)
uniform vec2 uWet;        // the lit front of the place once more, upside down in the wet paving before it: y of the ground there · how strongly (0: these are the dots themselves)
uniform float uPaned;     // 1: the lights of the place are lit window by window (city.ts), and the photograph's own are out
uniform vec4 uPanes[16];  // how brightly each window burns
uniform vec3 uTaught;     // storeys the light has climbed in the building in the middle, and in the one on the right · how brightly the one on the left gives
uniform vec4 uMove;       // the building in the middle (zone 2) stands elsewhere: how far to the side, how far off · how far the one on the left (zone 1) has run out · 1: so it is (taught.ts)
uniform vec3 uMouth;      // where that one runs to
uniform vec4 uHide;       // a building before the others hides them from an eye that has left the photographer's place: x of its right end, y of its foot and of its roof, z (0: none)
${common}
${hushed}

void main() {
	vec3 q = aPos.xyz;
	if (uHearth.w > 0.0 && aAux.y > 0.5 && aAux.y < 1.5) q.y -= uHearth.w * (0.04 + 1.3 * aUvr.z * aUvr.z);
	float gone = 0.0;
	bool ground = aPos.y < -0.12;
	if (uMove.w > 0.0) {
		float zone = aAux.y;
		if (zone > 1.5 && zone < 2.5 && !ground) {
			// (the sky behind it stays where it was; and it is set upright: it leans a little in the photograph)
			if (aPos.z > 8.4) { cull(); return; }
			q.x += ${LEAN.toFixed(3)} * (q.y + 0.18);
			q.xz += uMove.xy;
		} else if (uWet.y > 0.0) { cull(); return; }
		else if (zone > 0.5 && zone < 1.5) {
			// dot by dot it goes where the light of its windows went
			gone = clamp(uMove.z * 1.7 - 0.7 * fract(aUvr.z * 9.7 + 0.13), 0.0, 1.0);
			if (!ground) q = mix(q, uMouth + (vec3(fract(aUvr.z * 31.7), fract(aUvr.z * 57.1), fract(aUvr.z * 83.3)) - 0.5) * vec3(0.3, 0.5, 0.5), gone * gone * (0.35 + 0.65 * gone));
		} else if (!ground) { cull(); return; }
		// (a post stood right before the eye: the ground to either side of it closes over where it was)
		float off = aUvr.x - 0.8743;
		if (ground && aUvr.y > 0.8 && abs(off) < 0.054) {
			if (abs(off) < 0.018) { cull(); return; }
			q.x += (sign(off) * (abs(off) - 0.018) * 1.5 - off) * 1.0667 * aPos.z;
		}
		// (from up there more of the wet ground is to be seen: it goes on to the foot of the city, but not behind the new building)
		if (ground && q.z > 4.2 && (q.x * (7.0 + uMove.y) < (uMove.x - 1.33) * q.z || q.x * (7.0 + uMove.y) > (uMove.x + 1.27) * q.z)) {
			float far = 4.2 * pow(q.z / 4.2, 1.0 + 1.35 * uTaught.y);
			q.x *= far / q.z;
			q.z = far;
		}
	}
	if (uPartK.x != 0.0) {
		vec2 rim = min(aUvr.xy - uPart.xz, uPart.yw - aUvr.xy);
		float share = aPos.z > uPartK.z ? 0.0 : smoothstep(0.0, 0.03, min(rim.x, rim.y)) * uPartK.y, r = fract(aUvr.z * 7.31 + 0.17);
		if (uSeat.z > 0.0) {
			vec2 by = (aUvr.xy - uSeat.xy) / uSeat.zw;
			share = max(share, 1.0 - smoothstep(0.7, 1.35, dot(by, by)));
		}
		if (uPartK.x > 0.0 ? r < share : r >= share) { cull(); return; }
	}
	if (uHide.w > 0.0 && fract(aUvr.z * 3.77 + 0.41) >= seen(aPos.xyz, uHide)) { cull(); return; }
	float wet = 1.0;
	if (uWet.y > 0.0) {
		float up = q.y - uWet.x, r = fract(aUvr.z * 5.71 + 0.29);
		if (up < 0.0) { cull(); return; }
		// (the water draws it out downward)
		up += 0.16 * r * r;
		// where on the ground it is seen: the joints between the slabs hold no image, and some slabs are wetter than others
		float high = uCam.y - uWet.x, part = high / (high + up);
		vec2 at = vec2(uCam.x + (q.x - uCam.x) * part, uCam.z + (q.z - uCam.z) * part) / vec2(0.19, 0.095);
		float row = floor(at.y);
		at.x += 0.5 * mod(row, 2.0);
		vec2 slab = abs(fract(at) - 0.5);
		float joint = smoothstep(0.5, 0.40, slab.y) * smoothstep(0.5, 0.46, slab.x);
		wet = uWet.y * exp((uMove.w > 0.0 ? -3.6 : -2.4) * up) * mix(0.4, 1.0, joint) * (0.6 + 0.4 * hash(vec2(floor(at.x), row)));
		q.y = uWet.x - up;
	}
	q -= uCam;
	if (q.z < 0.06) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -70.0 || scr.x > uRes.x + 70.0 || scr.y < -70.0 || scr.y > uRes.y + 70.0) { cull(); return; }

	vec3 tint = aCol.rgb;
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

	// windows: a lit one is drawn as photographed, an unlit one keeps a little of the light it could have
	float shine = 1.0;
	float mask = smoothstep(0.1, 0.32, lum);
	if (aAux.x >= 0.0) {
		shine = mix(0.07, 1.0, aCol.a);
		mask = 1.0;
	} else {
		// a few lit dots breathe; nothing else moves
		shine = aCol.a > 0.5 ? 0.88 + 0.12 * sin(uTime * (0.7 + aUvr.z * 1.6) + aUvr.z * 50.0) : 1.0;
	}
	shine *= mix(1.0, mix(uHearth.y, uHearth.x, smoothstep(-0.16, 0.16, aPos.y - uHearth.z)), smoothstep(0.12, 0.34, lum) * smoothstep(-0.02, 0.08, tint.r - tint.b));
	float zone = aAux.y;
	float dim = zone > 2.5 ? uZone.z : zone > 1.5 ? 1.0 - (1.0 - uZone.y) * (1.0 - uFade.w * max(smoothstep(uFade.x, uFade.y, aUvr.x), 1.0 - smoothstep(uFade.z, uFade.z + 0.13, aUvr.y))) : zone > 0.5 ? uZone.x : 0.0;
	if (uPaned > 0.0) {
		float storey = (aPos.y + 0.1) / 0.26;
		if (aAux.x >= 0.0) {
			int w = int(aAux.x + 0.5);
			// (a new building is dark from the start)
			shine = mix(shine, mix(0.045, 1.0, min(1.0, uPanes[w >> 2][w & 3])) * max(1.0, uPanes[w >> 2][w & 3]), max(uPaned, uMove.w));
		} else if (zone > 2.5 && aPos.y > -0.12 && lum > 0.28) {
			// (the windows of the one on the right stand aslant: each is known by its storey and by how far off it is)
			float r = hash(vec2(floor(aPos.z * 3.2) * 1.7, floor(storey) * 3.1));
			shine *= mix(1.0, 0.05 + smoothstep(0.0, 0.7, uTaught.y - floor(storey) - 0.8 * r), smoothstep(0.7 * r, 0.7 * r + 0.3, uPaned));
		} else if (zone > 0.5 && zone < 1.5) shine *= mix(1.0, uTaught.z, uPaned * smoothstep(0.2, 0.5, lum));
		// (the wet ground and the walls are quiet: what is lit and what moves is to be seen)
		// (but the building that teaches first is to be seen as one: its walls stand in the light of its windows)
		if (aAux.x < 0.0) shine *= mix(1.0, ground ? 0.56 : mix(uMove.w > 0.0 && zone < 1.5 ? 1.5 : 0.7, 1.0, smoothstep(0.22, 0.34, lum)), uPaned);
		// its walls stand in the light of its own windows
		if (uMove.w > 0.0) {
			// (and in a little of the night, so that it is seen before it has any; what the ground mirrored of others is gone)
			if (ground) shine *= mix(1.0, min(1.0, 0.13 / max(lum, 0.001)), uPaned) * (1.0 - 0.6 * gone);
			else if (zone > 1.5) {
				// (its walls are blue with the night, and what lies around a window takes no light that window does not give)
				float r = (aUvr.y - ${hall.y0.toFixed(4)}) / ${hall.dy.toFixed(4)};
				int w = (r > ${(hall.rows - 0.5).toFixed(1)} ? ${hall.rows} : int(max(r + 0.5, 0.0))) * ${hall.cols} + clamp(int((aUvr.x - ${hall.x0.toFixed(4)}) / ${hall.dx.toFixed(4)} + 0.5), 0, ${hall.cols - 1});
				float lit = smoothstep(0.0, 0.7, uPanes[w >> 2][w & 3]), warm = max(smoothstep(0.02, 0.10, tint.r - tint.b) * smoothstep(0.12, 0.26, lum), smoothstep(0.24, 0.34, lum));
				if (aAux.x < 0.0) {
					shine *= mix(1.7 * (1.0 - 0.9 * warm), 1.0, lit);
					tint = mix(mix(tint, vec3(lum) * vec3(0.72, 0.95, 1.4), 0.8), tint, lit);
				}
			}
			else dim = max(dim, smoothstep(0.35, 0.95, gone));
		} else if (zone > 1.5) dim = max(dim, uPaned * (aPos.y < -0.12 ? 0.5 * (1.0 - smoothstep(0.0, 6.0, zone > 2.5 ? uTaught.y * 1.5 : uTaught.x)) : 0.72 * (1.0 - smoothstep(-0.6, 0.8, (zone > 2.5 ? uTaught.y : uTaught.x) - storey))));
	}
	if (uLeave.y > 0.0) dim = max(dim, 1.0 - smoothstep(0.0, 0.4, (aUvr.x - uLeave.x) / uLeave.y + 0.5 - 0.6 * fract(aUvr.z * 5.3 + 0.11)));
	float rim = smoothstep(0.0, 0.07, aUvr.y) * smoothstep(0.0, 0.07, uFoot - aUvr.y) * smoothstep(0.0, 0.05, aUvr.x) * smoothstep(0.0, 0.05, 1.0 - aUvr.x);
	rim = mix(1.0, rim, uEdge);
	// (the ground below the plate goes quiet toward the foot of the view)
	rim *= 1.0 - 0.62 * clamp((aUvr.y - 1.0) / max(uFoot - 1.0, 0.001), 0.0, 1.0);
	// the sky's sprinkle stays quiet
	a *= mix(0.5, 1.0, smoothstep(0.03, 0.12, lum)) * shine * (1.0 - dim) * rim * uAlpha;
	a *= uWet.y > 0.0 ? wet : mix(1.0, smoothstep(0.3, 1.5, q.z), uClose);
	aloft = 1.0 - 0.72 * uClose;
	// as dots the place covers less of the screen than its photograph did: lift the shadows a little
	vec3 col = mix(tint, pow(tint, vec3(0.8)) * uGain, m);
	finish(scr, size, mix(0.0, soft, m), col, a * quiet(scr), mask);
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
