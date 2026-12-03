// GLSL for the S1 v2 dot stage. v2 adds the "turn": a sharp photograph that becomes the dot
// cloud. uTurn 0 = the photo as it is, 1 = the S1 dot state; lit windows turn first, then a
// front spreads out from the focus. The base pass and the dots use the same front, so the
// sharp photo gives way exactly where its dots appear.
// GLSL for the S1 dot stage. CSS px with a top-left origin; colours in sRGB end to end so they
// match the CSS tokens. A dot starts as one cell of the photo and ends either riding a path
// (stored as a float texture: x, y, half width, quality) or settled at a point. On the way it
// takes a curved flight and swells towards the viewer (size + softness), which gives the depth.

export const dotsVert = /* glsl */ `
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uMorph;
uniform float uReveal;
uniform float uRevealMode;  // 0 organic opening from uFocus, 1 diagonal sweep over uPhoto
uniform vec2 uFocus;
uniform vec4 uPhoto;
uniform float uZoom;
uniform vec2 uZoomTo;
uniform float uFlow;
uniform float uHold;
uniform float uTurn;     // 0 photo .. 1 dots (v2 opening; 1 everywhere else)
uniform vec2 uSweep;     // direction the photo comes apart in (dots leave front first)
uniform sampler2D uPaths;
uniform float uSamples;
uniform vec3 uRampA;
uniform vec3 uRampB;
uniform vec3 uRampC;

attribute vec3 aColor;
attribute float aSize;
attribute vec4 aRand;
attribute vec4 aTgt;    // path row (-1 = point), start fraction, offset (x half width), speed (<0: closed loop)
attribute vec4 aEnd;    // x, y, final size, final alpha
attribute vec4 aEndC;   // r, g, b, ramp flag
attribute float aDelay;

varying vec3 vColor;
varying float vAlpha;
varying float vSoft;
varying float vPx;

vec4 pathAt(float row, float s) {
	float f = clamp(s, 0.0, 1.0) * (uSamples - 1.0);
	float i = floor(f);
	float t = f - i;
	vec4 a = texelFetch(uPaths, ivec2(int(i), int(row)), 0);
	vec4 b = texelFetch(uPaths, ivec2(int(min(i + 1.0, uSamples - 1.0)), int(row)), 0);
	return mix(a, b, t);
}

float blob(vec2 p) {
	vec2 d = p - uFocus;
	float a = atan(d.y, d.x);
	float r = length(d);
	float rmax = length(uRes) * 0.66;
	float wob = 1.0 + 0.17 * sin(3.0 * a + uTime * 0.55 + 1.3) + 0.09 * sin(5.0 * a - uTime * 0.8)
		+ 0.05 * sin(9.0 * a + 2.0 + uTime * 0.3);
	float R = uReveal * rmax * wob;
	return smoothstep(R, R * 0.76, r);
}

vec3 ramp(float q) {
	return q < 0.5 ? mix(uRampA, uRampB, q * 2.0) : mix(uRampB, uRampC, q * 2.0 - 1.0);
}

// where along the turn a point changes: lit things early, then a front outward from the focus
float turnKey(vec2 p, float lit, float jitter) {
	float rad = clamp(length(p - uFocus) / (length(uRes) * 0.6), 0.0, 1.0);
	return mix(0.28 + 0.6 * rad, 0.02 + 0.2 * rad, lit) + jitter * 0.06;
}

void main() {
	vec2 base = position.xy;
	// the photo breathes a little while it is still a photo
	vec2 start = uZoomTo + (base - uZoomTo) * uZoom;
	start += vec2(sin(uTime * 0.7 + aRand.w * 31.0), cos(uTime * 0.6 + aRand.y * 23.0)) * 0.45 * uHold;

	// entry
	float shown;
	if (uRevealMode < 0.5) {
		shown = step(aRand.y * 0.95, blob(base));
	} else {
		vec2 q = (base - uPhoto.xy) / uPhoto.zw;
		float v = q.x * 0.55 + q.y * 0.45 + aRand.y * 0.18;
		shown = smoothstep(v * 0.82, v * 0.82 + 0.18, uReveal);
	}

	// target
	vec2 end;
	float q = 0.0;
	float loopFade = 1.0;
	if (aTgt.x >= 0.0) {
		float sp = aTgt.w;
		float s = aTgt.y + uFlow * abs(sp);
		if (sp > 0.0) {
			s = fract(s);
			loopFade = smoothstep(0.0, 0.035, s) * smoothstep(1.0, 0.965, s);
		} else if (sp < 0.0) {
			s = fract(s);
		}
		float e = 1.5 / uSamples;
		vec4 P = pathAt(aTgt.x, s);
		vec2 tang = pathAt(aTgt.x, min(1.0, s + e)).xy - pathAt(aTgt.x, max(0.0, s - e)).xy;
		vec2 nrm = normalize(vec2(-tang.y, tang.x) + 1e-5);
		end = P.xy + nrm * aTgt.z * max(P.z, 0.0);
		q = P.w;
	} else {
		end = aEnd.xy + vec2(sin(uTime * 1.1 + aRand.w * 40.0), cos(uTime * 0.9 + aRand.z * 40.0)) * 0.35;
	}

	// staggered, eased departure
	vec2 sq = (base - uPhoto.xy) / uPhoto.zw;
	float key = clamp((sq.x * uSweep.x + sq.y * uSweep.y - min(0.0, uSweep.x) - min(0.0, uSweep.y))
		/ (abs(uSweep.x) + abs(uSweep.y)), 0.0, 1.0);
	float dd = clamp(key * 0.72 + aRand.x * 0.16 + aDelay * 0.2, 0.0, 1.0);
	float t = clamp((uMorph - 0.58 * dd) / 0.42, 0.0, 1.0);
	t = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) * 0.5;

	// curved flight
	vec2 dir = end - start;
	float len = length(dir);
	vec2 perp = len > 0.001 ? vec2(-dir.y, dir.x) / len : vec2(0.0);
	vec2 ctrl = mix(start, end, 0.5) + perp * (aRand.y - 0.5) * len * 0.75 - vec2(0.0, len * 0.16 * aRand.z);
	float u = 1.0 - t;
	vec2 p = u * u * start + 2.0 * u * t * ctrl + t * t * end;

	// depth: dots swell and soften mid-flight as if passing close to the camera
	float k = sin(3.14159 * t);
	// most dots swell a little; a few pass right by the camera
	float r4 = aRand.z * aRand.z * aRand.z * aRand.z;
	float near = 0.25 + 3.2 * r4;
	float size = mix(aSize, aEnd.z, t) * (1.0 + k * near);
	vSoft = k * min(1.0, 0.25 + 1.6 * r4);

	vec3 endC = aEndC.w > 0.5 ? ramp(q) : aEndC.rgb;
	vColor = mix(aColor, endC, smoothstep(0.12, 0.8, t));
	// dots with nowhere to go fade out early instead of crossing the scene
	float leave = aEnd.w < 0.01 ? 1.0 - smoothstep(0.0, 0.45, t) : 1.0;
	vAlpha = mix(1.0, aEnd.w * loopFade, t) * (1.0 - 0.4 * vSoft) * leave * shown;

	// the turn: each dot condenses out of the photo where the front reaches it (size and alpha
	// rise together, so nothing pops); before it, only the brightest windows glint faintly
	float lum = dot(aColor, vec3(0.299, 0.587, 0.114));
	float warm = clamp((aColor.r - aColor.b) * 2.5 + 0.25, 0.0, 1.0);
	float lit = smoothstep(0.34, 0.7, lum) * mix(0.5, 1.0, warm);
	float tk = turnKey(base, lit, aRand.y);
	float ap = smoothstep(tk, tk + 0.16, uTurn);
	float glint = smoothstep(0.82, 0.98, lit) * step(0.55, aRand.w)
		* (0.5 + 0.5 * sin(uTime * 1.3 + aRand.w * 40.0)) * 0.45 * uHold * (1.0 - smoothstep(0.0, 0.1, uTurn));
	float vis = max(ap, glint);
	size *= mix(0.4, 1.0, max(ap, glint * 0.4));
	vAlpha *= vis;
	if (shown < 0.01 || vis < 0.002) size = 0.0;

	vPx = size * uDpr;
	gl_PointSize = vPx;
	gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}
`;

export const dotsFrag = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vSoft;
varying float vPx;

void main() {
	if (vAlpha < 0.004) discard;
	vec2 q = gl_PointCoord * 2.0 - 1.0;
	float r = length(q);
	float aa = 2.0 / max(vPx, 2.0);
	float edge = 1.0 - aa - vSoft * 0.7;
	float a = 1.0 - smoothstep(edge, 1.0, r);
	if (a <= 0.0) discard;
	vec3 c = vColor * (1.03 - 0.1 * smoothstep(0.5, 1.0, r));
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

export const baseFrag = /* glsl */ `
uniform sampler2D uImage;
uniform vec2 uRes;
uniform vec4 uFrame;    // displayed image: offX, offY, dispW, dispH
uniform vec4 uPhoto;    // frame rect
uniform float uRadius;
uniform float uZoom;
uniform vec2 uZoomTo;
uniform float uBlurLod;
uniform float uAlpha;
uniform float uMorph;
uniform vec2 uSweep;
uniform float uDim;
uniform float uTurn;
uniform float uSharpLod;
uniform float uReveal;
uniform float uRevealMode;
uniform vec2 uFocus;
uniform float uTime;
varying vec2 vScreen;

float rbox(vec2 p, vec2 b, float r) {
	vec2 q = abs(p) - b + r;
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float blob(vec2 p) {
	vec2 d = p - uFocus;
	float a = atan(d.y, d.x);
	float r = length(d);
	float rmax = length(uRes) * 0.66;
	float wob = 1.0 + 0.17 * sin(3.0 * a + uTime * 0.55 + 1.3) + 0.09 * sin(5.0 * a - uTime * 0.8)
		+ 0.05 * sin(9.0 * a + 2.0 + uTime * 0.3);
	float R = uReveal * rmax * wob;
	return smoothstep(R, R * 0.5, r);
}

void main() {
	vec2 p = vScreen;
	float inside = 1.0 - smoothstep(-0.5, 0.5, rbox(p - (uPhoto.xy + uPhoto.zw * 0.5), uPhoto.zw * 0.5, uRadius));
	if (inside <= 0.0) discard;
	vec2 pre = uZoomTo + (p - uZoomTo) / uZoom;
	vec2 t = vec2((pre.x - uFrame.x) / uFrame.z, 1.0 - (pre.y - uFrame.y) / uFrame.w);
	vec2 px = vec2(1.0) / vec2(textureSize(uImage, 0)) * exp2(uBlurLod) * 1.4;
	vec3 c = textureLod(uImage, t, uBlurLod).rgb * 0.36;
	c += textureLod(uImage, t + vec2(px.x, 0.0), uBlurLod).rgb * 0.16;
	c += textureLod(uImage, t - vec2(px.x, 0.0), uBlurLod).rgb * 0.16;
	c += textureLod(uImage, t + vec2(0.0, px.y), uBlurLod).rgb * 0.16;
	c += textureLod(uImage, t - vec2(0.0, px.y), uBlurLod).rgb * 0.16;
	float shown;
	if (uRevealMode < 0.5) {
		shown = blob(p);
	} else {
		vec2 q = (p - uPhoto.xy) / uPhoto.zw;
		float v = q.x * 0.55 + q.y * 0.45;
		shown = smoothstep(v * 0.82, v * 0.82 + 0.3, uReveal);
	}
	vec2 sq = (p - uPhoto.xy) / uPhoto.zw;
	float key = clamp((sq.x * uSweep.x + sq.y * uSweep.y - min(0.0, uSweep.x) - min(0.0, uSweep.y))
		/ (abs(uSweep.x) + abs(uSweep.y)), 0.0, 1.0);
	float leaveAt = 0.58 * (key * 0.72 + 0.08);
	float stay = 1.0 - smoothstep(leaveAt - 0.04, leaveAt + 0.12, uMorph);
	// v2: the sharp photograph under the turn; it gives way to the blurred, dimmed field
	// where the front has passed (same key as the dots, without the lit term)
	vec3 sharp = textureLod(uImage, t, uSharpLod).rgb;
	float rad = clamp(length(p - uFocus) / (length(uRes) * 0.6), 0.0, 1.0);
	float pk = 0.28 + 0.6 * rad;
	float m = smoothstep(pk, pk + 0.22, uTurn);
	// lit windows go first: where the photo is bright and warm (seen at the dots' cell scale),
	// the sharp layer steps back early so the window lights read as separate points
	vec3 cell = textureLod(uImage, t, uSharpLod + 2.5).rgb;
	float lum = dot(cell, vec3(0.299, 0.587, 0.114));
	float warm = clamp((cell.r - cell.b) * 2.5 + 0.25, 0.0, 1.0);
	float lit = smoothstep(0.34, 0.7, lum) * mix(0.5, 1.0, warm);
	float lk = 0.02 + 0.2 * rad;
	m = max(m, lit * smoothstep(lk, lk + 0.2, uTurn) * 0.9);
	vec3 col = mix(sharp, c * uDim, m);
	gl_FragColor = vec4(col, inside * uAlpha * stay * shown);
}
`;
