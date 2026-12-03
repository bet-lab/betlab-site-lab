// GLSL for D3. Screen space is CSS px with a top-left origin; colours stay sRGB end to end.
//
// A dot starts as one stipple cell of the photograph (screen position = `position.xy`). The photo
// "turns" into dots (uTurn: lit windows first, then a front from the focus), then the dots lift off
// (uLift) into a stream that lives in real 3D: world units, a pinhole camera at `uCam` looking
// down +z with focal length uF px. The stream takes four shapes in turn — river, braid, sheet,
// converge — selected by uShape (0..3, fractional while morphing; every dot morphs on its own
// delay so the change ripples through the stream). Size follows perspective; depth of field turns
// near and far dots into soft discs whose alpha falls with their area.

export const dotsVert = /* glsl */ `
uniform vec2 uRes;
uniform float uDpr;
uniform float uF;
uniform float uTime;
uniform float uTurn;
uniform float uLift;
uniform float uShape;
uniform vec4 uFlow;      // flow clocks: river, braid, sheet, converge
uniform vec3 uCam;
uniform float uYaw;
uniform float uZf;       // focus distance
uniform float uAperture; // world units
uniform float uZp;       // depth of the photo plane
uniform vec2 uFocus;     // screen focus of the turn front
uniform vec2 uDoor;      // screen point the stream converges on
uniform float uPortrait;

attribute vec3 aColor;
attribute float aSize;   // stipple diameter, px
attribute vec4 aRand;
attribute vec4 aLane;    // u0, theta, r (0..1), strand 0..2
attribute float aKeep;   // 1 = stays in the stream, 0 = fades as it leaves the photo

varying vec3 vColor;
varying float vAlpha;
varying float vSoft;
varying float vPx;

const float PI = 3.14159265;
const float TAU = 6.2831853;

vec3 portrait(vec3 p) {
	// phones: long movements run down the screen instead of across it
	return uPortrait > 0.5 ? vec3(-p.y * 0.95, p.x * 0.42, p.z) : p;
}

// --- the four shapes, all of (u along, theta, r across, strand) ---
vec3 river(float u, float th, float r, float t) {
	float x = mix(-9.5, 7.5, u);
	float z = 8.2 - 5.0 * sin(PI * pow(u, 0.92));
	float y = 0.05 + 0.5 * sin(5.0 * u + 0.6);
	float R = 0.72 * (0.78 + 0.22 * sin(u * 9.0 + 1.0));
	float ph = th + u * 6.5 + t * 0.22;
	return portrait(vec3(x + 0.3 * r * cos(ph * 1.7), y + R * r * cos(ph), z + R * r * sin(ph)));
}

vec3 braid(float u, float th, float r, float k, float t) {
	float z = mix(26.0, 1.3, u);
	float a = TAU * k / 3.0 + u * 7.5 + t * 0.28;
	float rho = mix(0.35, 2.5, pow(u, 1.6));
	vec3 c = vec3(rho * cos(a) + 0.35, rho * sin(a) * 0.78 - 0.1, z);
	float sr = 0.3 * (0.45 + u);
	return portrait(c + vec3(sr * r * cos(th * 3.0 + t), sr * r * sin(th * 3.0 + t), 0.0));
}

vec3 sheet(float u, float th, float r, float t) {
	float l = th / TAU * 2.0 - 1.0;
	float z = mix(2.0, 32.0, u);
	float x = l * (2.4 + z * 0.62);
	float y = -1.15 + 0.5 * sin(x * 0.55 + z * 0.38 - t * 1.0) + 0.22 * sin(x * 1.6 - z * 0.22 + t * 0.7)
		+ (r - 0.5) * 0.12;
	return vec3(x, y, z);
}

vec3 unproject(vec2 s, float z) {
	return vec3((s.x - uRes.x * 0.5) / uF * z, -(s.y - uRes.y * 0.5) / uF * z, z);
}

vec3 converge(float u, float th, float r, float t) {
	float l = th / TAU * 2.0 - 1.0;
	vec3 d = unproject(uDoor, 6.5) + uCam;
	vec3 s0 = vec3(l * 11.0, -1.8 + r * 3.0, 28.0);
	vec3 c1 = vec3(l * 3.5, 1.4 * (r - 0.35), 13.0);
	float e = u;
	vec3 p = (1.0 - e) * (1.0 - e) * s0 + 2.0 * (1.0 - e) * e * c1 + e * e * d;
	float sp = th * 3.0 + u * 9.0 + t * 0.6;
	p += vec3(cos(sp), sin(sp), 0.0) * 0.55 * (1.0 - e) * r;
	return p;
}

float wrapFade(float u) {
	return smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.95, u);
}

vec3 shapeAt(float i, out float fade) {
	float th = aLane.y;
	float r = aLane.z;
	float t = uTime;
	if (i < 0.5) {
		float u = fract(aLane.x + uFlow.x);
		fade = wrapFade(u);
		return river(u, th, r, t);
	} else if (i < 1.5) {
		float u = fract(aLane.x + uFlow.y);
		fade = wrapFade(u) * smoothstep(1.0, 0.9, u);
		return braid(u, th, r, aLane.w, t);
	} else if (i < 2.5) {
		float u = 1.0 - fract(aLane.x + uFlow.z);
		fade = wrapFade(u);
		return sheet(u, th, r, t);
	}
	float u = fract(aLane.x + uFlow.w);
	fade = wrapFade(u) * mix(1.0, 0.55, smoothstep(0.85, 1.0, u));
	return converge(u, th, r, t);
}

vec3 toCamera(vec3 p) {
	// gentle yaw about a pivot in the middle of the scene, then the camera offset
	vec3 q = p - vec3(0.0, 0.0, 8.0);
	float c = cos(uYaw);
	float s = sin(uYaw);
	q = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z) + vec3(0.0, 0.0, 8.0);
	return q - uCam;
}

void main() {
	vec2 scr = position.xy;
	float lum = dot(aColor, vec3(0.299, 0.587, 0.114));
	float warm = clamp((aColor.r - aColor.b) * 2.5 + 0.25, 0.0, 1.0);
	float lit = smoothstep(0.34, 0.72, lum) * mix(0.5, 1.0, warm);

	// --- the turn: dots condense out of the photo (lit first, then a front from the focus) ---
	float rad = clamp(length(scr - uFocus) / (length(uRes) * 0.6), 0.0, 1.0);
	float tk = mix(0.28 + 0.6 * rad, 0.02 + 0.2 * rad, lit) + aRand.y * 0.06;
	float ap = smoothstep(tk, tk + 0.16, uTurn);

	// --- the lift: bottom rows first, each dot on its own delay ---
	float dd = (scr.y / uRes.y) * -0.45 + 0.45 + aRand.x * 0.3;
	float e = clamp((uLift - dd * 0.6) / 0.4, 0.0, 1.0);
	e = e * e * (3.0 - 2.0 * e);

	// --- the stream: current shape, morphing to the next on a per-dot delay ---
	float i0 = floor(uShape);
	float f = uShape - i0;
	float st = aRand.w * 0.4;
	f = smoothstep(st, st + 0.6, f);
	float fa;
	float fb;
	vec3 A = shapeAt(i0, fa);
	vec3 B = shapeAt(min(i0 + 1.0, 3.0), fb);
	vec3 S = mix(A, B, f);
	// during a morph some dots swing past the camera
	float r4 = aRand.z * aRand.z * aRand.z * aRand.z;
	S.z -= sin(PI * f) * r4 * (S.z - 1.4) * 0.8;
	S.y += sin(PI * f) * (aRand.y - 0.5) * 1.2;
	float streamFade = mix(fa, fb, f);

	// --- photo plane -> stream ---
	vec3 P0 = unproject(scr, uZp);
	vec3 P = mix(P0, S, e);
	P.z -= sin(PI * e) * r4 * (uZp - 1.2) * 0.9;
	P.y += sin(PI * e) * (0.2 + 0.6 * aRand.y);

	vec3 q = toCamera(P);
	// before the lift the photo is exactly registered: no camera, no projection error
	q = mix(vec3(P0.xy, uZp), q, smoothstep(0.0, 0.08, uLift));
	float z = max(q.z, 0.05);
	vec2 sp = vec2(uRes.x * 0.5 + uF * q.x / z, uRes.y * 0.5 - uF * q.y / z);
	sp = mix(scr, sp, smoothstep(0.0, 0.08, uLift));

	// sizes in world units at the photo plane and in the stream
	float spark = smoothstep(0.35, 0.8, lit);
	float streamPx = mix(1.7 + 0.9 * aRand.y, 3.2 + 1.8 * aRand.y, spark);
	float w0 = aSize * uZp / uF;
	float w1 = streamPx * 6.0 / uF;
	float px = mix(w0, w1, e) * uF / z;

	// depth of field (only once the dots fly)
	float coc = uAperture * uF * abs(1.0 / uZf - 1.0 / z) * e;
	float disc = max(px, coc);
	float area = clamp((px * px) / (disc * disc), 0.04, 1.0);

	// colour: photo cell -> a light in the stream (bright lights stay warm, the rest becomes dust)
	vec3 sc = aColor / max(lum, 0.12) * mix(0.55, 1.05, lit);
	vColor = mix(aColor, clamp(sc, 0.0, 1.0), smoothstep(0.1, 0.7, e));

	float keep = mix(1.0, aKeep, smoothstep(0.0, 0.45, e));
	float dust = mix(1.0, mix(0.72, 1.0, spark), e);
	float fog = mix(1.0, smoothstep(34.0, 15.0, z) * smoothstep(0.3, 0.9, z), e);
	float fade = mix(1.0, streamFade, e);
	vAlpha = ap * keep * dust * fog * fade * area;
	vSoft = clamp(coc / max(disc, 0.001), 0.0, 1.0);

	float size = disc * mix(0.4, 1.0, ap);
	vPx = min(size * uDpr, 220.0);
	if (vAlpha < 0.003) vPx = 0.0;
	gl_PointSize = vPx;
	gl_Position = vec4(sp.x / uRes.x * 2.0 - 1.0, 1.0 - sp.y / uRes.y * 2.0, 0.0, 1.0);
}
`;

export const dotsFrag = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vSoft;
varying float vPx;

void main() {
	if (vAlpha < 0.003) discard;
	vec2 q = gl_PointCoord * 2.0 - 1.0;
	float r = length(q);
	float aa = 2.0 / max(vPx, 2.0);
	float edge = max(0.0, 1.0 - aa - vSoft * 0.85);
	float a = 1.0 - smoothstep(edge, 1.0, r);
	if (a <= 0.0) discard;
	vec3 c = vColor * (1.03 - 0.1 * smoothstep(0.5, 1.0, r) * (1.0 - vSoft));
	gl_FragColor = vec4(c, a * vAlpha);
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

// The photograph itself (sharp, at the device-pixel mip level), giving way to a dim blurred copy
// where the turn front has passed, then to the night field as the dots lift away.
export const baseFrag = /* glsl */ `
uniform sampler2D uImage;
uniform vec2 uRes;
uniform vec4 uFrame;
uniform float uSharpLod;
uniform float uBlurLod;
uniform float uTurn;
uniform float uLift;
uniform vec2 uFocus;
varying vec2 vScreen;

void main() {
	vec2 p = vScreen;
	vec2 t = vec2((p.x - uFrame.x) / uFrame.z, 1.0 - (p.y - uFrame.y) / uFrame.w);
	vec3 sharp = textureLod(uImage, t, uSharpLod).rgb;
	vec3 blur = textureLod(uImage, t, uBlurLod).rgb;

	float rad = clamp(length(p - uFocus) / (length(uRes) * 0.6), 0.0, 1.0);
	float pk = 0.28 + 0.6 * rad;
	float m = smoothstep(pk, pk + 0.22, uTurn);
	vec3 cell = textureLod(uImage, t, uSharpLod + 2.5).rgb;
	float lum = dot(cell, vec3(0.299, 0.587, 0.114));
	float warm = clamp((cell.r - cell.b) * 2.5 + 0.25, 0.0, 1.0);
	float lit = smoothstep(0.34, 0.7, lum) * mix(0.5, 1.0, warm);
	float lk = 0.02 + 0.2 * rad;
	m = max(m, lit * smoothstep(lk, lk + 0.2, uTurn) * 0.9);
	vec3 col = mix(sharp, blur * 0.4, m);

	vec3 night = mix(vec3(0.055, 0.07, 0.105), vec3(0.03, 0.038, 0.06), p.y / uRes.y);
	float d = length((p - uRes * vec2(0.5, 0.55)) / uRes);
	night += vec3(0.03, 0.026, 0.02) * exp(-d * d * 6.0);
	col = mix(col, night, smoothstep(0.0, 0.7, uLift));
	gl_FragColor = vec4(col, 1.0);
}
`;
