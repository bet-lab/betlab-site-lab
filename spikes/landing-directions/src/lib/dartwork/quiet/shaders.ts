// GLSL ES 3.00 for the quiet study's particle scene. Screen space is CSS px with a top-left origin.
//
// Every particle is derived from gl_VertexID alone (integer hashes), so the scene is a pure function
// of (time, progress): it can be scrubbed by scroll, frozen for a still, and needs no buffers.
//
// The form is one stream. Lines start on the wide mouth of a horn, wind inward as the horn narrows
// into a thread, then unroll into a flat ribbon of parallel lanes. `order` says how much of that
// form a particle keeps: at 0 it is carried off the line by a folded noise field and a random
// offset (a cloud), at 1 it sits on its line. The boundary between the two sits at a place along
// the stream (uFront) and scroll moves it toward the mouth.
//
// The canvas is opaque and clears to the page colour, so the alpha written by blending never
// reaches the page (Safari drops additive fragments with alpha 0 on transparent canvases).

export const vertex = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

uniform float uTime;
uniform float uFront;     // place along the stream where order begins (lower = more is ordered)
uniform float uFrontW;    // width of that boundary
uniform vec2 uRes;        // CSS px
uniform float uDpr;
uniform float uF;         // focal length, CSS px
uniform vec2 uShift;      // lens shift, CSS px
uniform vec3 uP[4];       // the stream's path: a cubic Bézier in view space (x right, y up, z away)
uniform vec3 uUp;         // reference "up" for the ribbon's plane
uniform float uBank;      // turn of the ribbon about its path where it leaves the thread, radians
uniform float uWidth;     // ribbon width at its end
uniform float uThick;     // ribbon thickness at its end
uniform float uSwell;     // height of the swell across the ribbon
uniform float uShapeMin;  // earliest stage of the cross-section this view shows
uniform mat3 uSway;       // small turn of the whole scene about uPivot
uniform vec3 uPivot;
uniform float uFocus;
uniform float uAperture;
uniform float uMaxPt;
uniform float uCore;      // dot diameter at the focus plane, CSS px
uniform float uGain;
uniform vec2 uSRange;     // part of the stream this view draws
uniform float uDist;      // exponent that sets how the particles are spread along the stream
uniform float uFlow;      // speed along the stream
uniform float uWarp;      // how far the cloud is carried off the form
uniform float uDust;      // random offset of cloud particles
uniform float uFreq;      // scale of the folds
uniform int uLines;
uniform int uShells;
uniform vec4 uPtr;        // xy CSS px, z strength, w radius
uniform vec4 uText;       // centre xy, half size xy (CSS px) of text that must stay readable
uniform float uTextA;
uniform vec3 uColA;       // cloud
uniform vec3 uColB;       // ordered
uniform float uTop;       // dots thin out above this height (CSS px) — the header band

out vec3 vCol;
out float vAlpha;
out float vSoft;
out float vPx;

const float PI = 3.14159265;
const float R0 = 1.3;     // mouth radius
const float RT = 0.032;    // thread radius
const float SN = 0.44;    // where the horn has narrowed to the thread
const float SR = 0.48;    // where the thread starts to unroll into the ribbon

uint pcg(uint v) {
	uint s = v * 747796405u + 2891336453u;
	uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
	return (w >> 22u) ^ w;
}
float h01(uint v) { return float(pcg(v)) * (1.0 / 4294967295.0); }

// A folded field: each step bends the lookup of the next, which draws the cloud into sheets and
// filaments instead of an even haze.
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

float horn(float s) { return RT + (R0 - RT) * pow(1.0 - smoothstep(0.0, SN, s), 2.2); }

vec3 path(float s) {
	float m = 1.0 - s;
	return m * m * m * uP[0] + 3.0 * m * m * s * uP[1] + 3.0 * m * s * s * uP[2] + s * s * s * uP[3];
}
vec3 pathDir(float s) {
	float m = 1.0 - s;
	return normalize(3.0 * m * m * (uP[1] - uP[0]) + 6.0 * m * s * (uP[2] - uP[1]) + 3.0 * s * s * (uP[3] - uP[2]));
}

// Point on a line of the form. lane ∈ [0,1) around the horn, shell ∈ [0,1] from inner to outer.
vec3 form(float s, float lane, float shell) {
	vec3 c0 = path(s);
	vec3 t = pathDir(s);
	vec3 b = normalize(cross(t, uUp));
	vec3 n = cross(b, t);
	// a view may hold the cross-section at a later stage along its whole path (the ribbon alone)
	float along = s;
	s = max(s, uShapeMin);
	float r = horn(s);
	float th = lane * 2.0 * PI + 2.2 * log(R0 / r) + 6.0 * s;
	float rho = mix(0.25, 1.0, shell);
	vec2 ring = rho * r * vec2(cos(th), sin(th));
	float fb = smoothstep(SR, SR + 0.22, s);
	float open = smoothstep(SR, 1.0, s);
	// the lanes fan out of the thread, then run side by side
	float width = mix(2.0 * RT, uWidth, 1.0 - pow(1.0 - open, 2.4));
	// a slow swell across the sheet, so it reads as cloth and not as a ruled plane
	float swell = uSwell * open * sin(lane * 5.2 + along * 9.0 - uTime * 0.22);
	vec2 sheet = vec2((shell - 0.5) * mix(0.03, uThick, open) + swell, (lane - 0.5) * width);
	float bank = uBank * (1.0 - smoothstep(SR, SR + 0.4, s));
	float cb = cos(bank);
	float sb = sin(bank);
	sheet = vec2(cb * sheet.x - sb * sheet.y, sb * sheet.x + cb * sheet.y);
	vec2 c = mix(ring, sheet, fb);
	return c0 + n * c.x + b * c.y;
}

void main() {
	uint id = uint(gl_VertexID);
	uint line = id % uint(uLines);
	uint shellI = line % uint(uShells);
	uint laneI = line / uint(uShells);
	float lanes = float(uLines / uShells);
	float shell = float(shellI) / float(uShells - 1);
	float lane = (float(laneI) + 0.5) / lanes;

	float r1 = h01(id * 5u + 1u);
	float r2 = h01(id * 5u + 2u);
	float r3 = h01(id * 5u + 3u);
	float r4 = h01(id * 5u + 4u);
	float r5 = h01(id * 5u + 5u);
	float rl = h01(line * 7u + 11u);

	float u = fract(r1 + uTime * uFlow * (0.75 + 0.5 * rl));
	float s = mix(uSRange.x, uSRange.y, pow(u, uDist));
	float ends = smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.93, 1.0, u));

	vec3 p0 = form(s, lane, shell);

	// order: 0 cloud, 1 on the line. Lines do not all lock at once.
	float o = smoothstep(0.0, 1.0, (s - uFront) / uFrontW + (rl - 0.5) * 0.5 + (r5 - 0.5) * 0.3);

	// the pointer loosens what is near it
	vec3 v0 = uSway * (p0 - uPivot) + uPivot;
	vec2 scr0 = uRes * 0.5 + uShift + uF * vec2(v0.x, -v0.y) / max(v0.z, 0.2);
	vec2 dp = scr0 - uPtr.xy;
	float near = exp(-dot(dp, dp) / (uPtr.w * uPtr.w)) * uPtr.z;
	o *= 1.0 - 0.75 * near;

	float loose = 1.0 - o;
	// gaussian offset
	float g = sqrt(-2.0 * log(max(r2, 1e-6)));
	vec3 dust = g * vec3(cos(2.0 * PI * r3), sin(2.0 * PI * r3), cos(2.0 * PI * r4)) ;
	vec3 fld = fold(p0 * uFreq + vec3(0.0, 0.0, 1.7), uTime);
	// the thin thread is not whipped about: the field acts in proportion to how wide the stream is
	float wide = smoothstep(RT * 1.2, 0.55, horn(s));
	vec3 p = p0 + loose * mix(0.12, 1.0, wide) * (uWarp * fld + uDust * dust * (0.35 + 0.65 * loose));
	// on the line, a hair of thickness so lanes read as drawn with powder, not ruled
	p += o * 0.0009 * dust;

	vec3 v = uSway * (p - uPivot) + uPivot;
	if (v.z < 0.25) {
		gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
		gl_PointSize = 0.0;
		return;
	}
	vec2 scr = uRes * 0.5 + uShift + uF * vec2(v.x, -v.y) / v.z;
	scr += normalize(dp + 1e-4) * near * 14.0;

	// depth of field
	float core = uCore * clamp(uFocus / v.z, 0.7, 1.5);
	float inv = 1.0 / v.z - 1.0 / uFocus;
	float coc = uAperture * uF * abs(inv);
	// behind the focus plane the blur stays small (the cloud keeps its grain); in front it opens up
	coc = inv < 0.0 ? min(coc, 2.6) : min(coc, 18.0);
	float size = sqrt(core * core + coc * coc);
	float energy = core * core / (size * size);
	float soft = coc / size;
	// only strongly blurred dots are thinned; the kept ones carry the light of the dropped ones
	float keep = clamp(pow(energy, 0.5) * 2.2, 0.06, 1.0);
	float alpha = (1.0 - smoothstep(keep * 0.8, keep, r5)) * energy / keep;

	// keep the words readable and the header band clear
	if (uTextA > 0.0) {
		vec2 d = abs(scr - uText.xy) - uText.zw;
		alpha *= 1.0 - 0.9 * (1.0 - smoothstep(0.0, 90.0, max(d.x, d.y))) * uTextA;
	}
	alpha *= smoothstep(uTop * 0.35, uTop + 40.0, scr.y);

	float px = min(size * uDpr + 1.0, uMaxPt);
	gl_Position = vec4(scr.x / uRes.x * 2.0 - 1.0, 1.0 - scr.y / uRes.y * 2.0, 0.0, 1.0);
	gl_PointSize = px;
	vCol = mix(uColA, uColB, smoothstep(0.35, 0.95, o));
	// packets of denser powder travel along each lane: the flow is visible on a still line
	float pk = sin(2.0 * PI * (s * (5.0 + 6.0 * rl) - uTime * uFlow * (9.0 + 8.0 * rl)) + rl * 40.0);
	float packet = mix(0.8, 0.55 + 0.75 * smoothstep(-0.6, 0.7, pk), o);
	vAlpha = alpha * ends * uGain * packet;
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
