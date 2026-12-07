// GLSL ES 3.00 for the one cloud of dots. Screen space is CSS px with a top-left origin.
//
// Every dot has a place in two keys (A and B) and the scene is a pure function of
// (time, where between the two keys): it can be scrubbed by scroll and frozen for a still.
// A dot does not travel in a straight line and the dots do not all leave at once: the change
// passes through the form as a front, and on the way a dot is carried by a slow folded field
// that its neighbours share, so the form bends into the next one instead of scattering.
//
// The canvas is opaque and clears to the page colour, so the alpha written by blending never
// reaches the page (Safari drops additive fragments with alpha 0 on transparent canvases).

export const vertex = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

layout(location = 0) in vec4 aA;   // xyz / radius, weight
layout(location = 1) in vec4 aMA;  // colour, looseness, phase
layout(location = 2) in vec4 aB;
layout(location = 3) in vec4 aMB;

uniform float uTime;
uniform float uT;          // 0 at key A, 1 at key B
uniform vec2 uRes;         // CSS px
uniform float uDpr;
uniform float uF;          // focal length, CSS px
uniform float uRA;         // radius that positions were normalised by
uniform float uRB;
uniform vec4 uRotA;        // cos yaw, sin yaw, cos pitch, sin pitch
uniform vec4 uRotB;
uniform vec4 uPlaceA;      // centre in view space, scale
uniform vec4 uPlaceB;
uniform vec4 uLiveA;       // drift of loose dots, packets per line, packet speed, packet depth
uniform vec4 uLiveB;
uniform vec2 uInkA;        // gain, dot diameter at the focus plane (CSS px)
uniform vec2 uInkB;
uniform vec3 uSeg;         // spread of the front, how far dots are carried, sweep (0 all at once)
uniform mat3 uSway;        // small turn of the whole scene about uPivot
uniform vec3 uPivot;
uniform float uFocus;
uniform float uAperture;
uniform float uMaxPt;
uniform vec4 uPtr;         // xy CSS px, z strength, w radius
uniform vec4 uKeep[4];     // centre xy, half size xy (CSS px) of text that must stay readable
uniform int uKeepN;
uniform float uTop;        // dots thin out above this height (CSS px) — the header band
uniform vec3 uColA;        // graphite
uniform vec3 uColB;        // ultramarine

out vec3 vCol;
out float vAlpha;
out float vSoft;
out float vPx;

const float PI = 3.14159265;

uint pcg(uint v) {
	uint s = v * 747796405u + 2891336453u;
	uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
	return (w >> 22u) ^ w;
}
float h01(uint v) { return float(pcg(v)) * (1.0 / 4294967295.0); }

vec3 fold(vec3 p, float t) {
	vec3 q = p;
	vec3 d = vec3(0.0);
	float f = 1.0;
	float a = 1.0;
	for (int i = 0; i < 3; i++) {
		vec3 w = sin(q.yzx * f + vec3(1.3, 4.1, 2.7) * float(i + 1) + t * vec3(0.11, -0.08, 0.13) * f);
		d += w * a;
		q += w * 0.9;
		f *= 1.9;
		a *= 0.5;
	}
	return d;
}

// local → view: turn about the form's own vertical, tip it toward the viewer, then place it
vec3 place(vec3 l, vec4 rot, vec4 pl) {
	vec3 q = vec3(rot.x * l.x + rot.y * l.z, l.y, -rot.y * l.x + rot.x * l.z);
	q = vec3(q.x, rot.z * q.y + rot.w * q.z, -rot.w * q.y + rot.z * q.z);
	return q * pl.w + pl.xyz;
}

float packets(float phase, vec4 live, float rnd) {
	float pk = sin(2.0 * PI * (phase * live.y - uTime * live.z) + rnd * 6.0);
	return mix(1.0, 0.5 + 0.8 * smoothstep(-0.6, 0.7, pk), live.w);
}

void main() {
	uint id = uint(gl_VertexID);
	float r1 = h01(id * 3u + 1u);
	float r2 = h01(id * 3u + 2u);
	float r3 = h01(id * 3u + 3u);

	vec3 la = aA.xyz * uRA;
	vec3 lb = aB.xyz * uRB;
	// loose dots drift: the cloud breathes, the lines hold
	la += aMA.y * uLiveA.x * fold(la * 1.5 + vec3(0.0, 2.0, 1.0), uTime * 2.2);
	lb += aMB.y * uLiveB.x * fold(lb * 1.5 + vec3(0.0, 2.0, 1.0), uTime * 2.2);
	vec3 va = place(la, uRotA, uPlaceA);
	vec3 vb = place(lb, uRotB, uPlaceB);

	// when this dot goes: a front that crosses the form, softened by chance
	float key = mix(r1, clamp(aA.x * 0.5 + 0.5, 0.0, 1.0) * 0.86 + r1 * 0.14, uSeg.z);
	float e = clamp(uT * (1.0 + uSeg.x) - key * uSeg.x, 0.0, 1.0);
	e = e * e * e * (e * (6.0 * e - 15.0) + 10.0);
	vec3 v = mix(va, vb, e);
	float mid = sin(PI * e);
	float scale = mix(uPlaceA.w, uPlaceB.w, 0.5);
	vec3 carry = fold((va + vb) * 0.36 + vec3(2.1, 0.3, 1.7), uTime * 1.5);
	v += mid * uSeg.y * scale * carry * (0.8 + 0.4 * r2);

	v = uSway * (v - uPivot) + uPivot;
	if (v.z < 0.3) {
		gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
		gl_PointSize = 0.0;
		return;
	}
	vec2 scr = uRes * 0.5 + uF * vec2(v.x, -v.y) / v.z;

	// the pointer parts what is near it
	vec2 dp = scr - uPtr.xy;
	float near = exp(-dot(dp, dp) / (uPtr.w * uPtr.w)) * uPtr.z;
	scr += normalize(dp + 1e-4) * near * 16.0;

	// depth of field
	vec2 ink = mix(uInkA, uInkB, e);
	float core = ink.y * clamp(uFocus / v.z, 0.75, 1.4);
	float inv = 1.0 / v.z - 1.0 / uFocus;
	float coc = uAperture * uF * abs(inv);
	// behind the focus plane the blur stays small (the form keeps its grain); in front it opens up
	coc = inv < 0.0 ? min(coc, 2.4) : min(coc, 9.0);
	float size = sqrt(core * core + coc * coc);
	float energy = core * core / (size * size);
	float soft = coc / size;
	// strongly blurred dots are thinned; the kept ones carry the light of the dropped ones
	float keep = clamp(pow(energy, 0.5) * 2.2, 0.08, 1.0);
	float alpha = (1.0 - smoothstep(keep * 0.8, keep, r3)) * energy / keep;

	// keep the words readable and the header band clear
	for (int i = 0; i < 4; i++) {
		if (i >= uKeepN) break;
		vec2 d = abs(scr - uKeep[i].xy) - uKeep[i].zw;
		alpha *= 1.0 - 0.88 * (1.0 - smoothstep(0.0, 70.0, max(d.x, d.y)));
	}
	alpha *= smoothstep(uTop * 0.35, uTop + 40.0, scr.y);
	alpha *= 1.0 - 0.5 * near;

	float px = min(size * uDpr + 1.0, uMaxPt);
	gl_Position = vec4(scr.x / uRes.x * 2.0 - 1.0, 1.0 - scr.y / uRes.y * 2.0, 0.0, 1.0);
	gl_PointSize = px;
	vCol = mix(uColA, uColB, mix(aMA.x, aMB.x, e));
	float weight = mix(aA.w, aB.w, e);
	float pk = mix(packets(aMA.z, uLiveA, r2), packets(aMB.z, uLiveB, r2), e);
	// in transit a dot is a little lighter: the two forms read, the traffic between them does not
	vAlpha = alpha * weight * ink.x * pk * (1.0 - 0.3 * mid);
	vSoft = soft;
	vPx = px;
}
`;

export const fragment = /* glsl */ `#version 300 es
precision highp float;
in vec3 vCol;
in float vAlpha;
in float vSoft;
in float vPx;
out vec4 outCol;
void main() {
	vec2 c = gl_PointCoord * 2.0 - 1.0;
	float r = length(c) * vPx / max(vPx - 1.0, 1.0);
	// in focus: a soft grain. out of focus: a flatter disc with a soft rim.
	float a = 1.0 - smoothstep(mix(0.15, 0.72, vSoft), 1.0, r);
	if (a <= 0.0) discard;
	outCol = vec4(vCol, vAlpha * a);
}
`;
