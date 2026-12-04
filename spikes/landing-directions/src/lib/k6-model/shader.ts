// K6 fragment shader. The white model is drawn as it is. Inside the lens the same pixel of the
// plate is looked up in one of three registered readings (heat, zones, signals), so outlines
// run across the rim unbroken. The rim, its shadow on the model and the glass edge are drawn here
// too. Browser-only strings; compiled by gl.ts.

export const vert = /* glsl */ `#version 300 es
in vec2 aPos;
void main() {
	gl_Position = vec4(aPos, 0.0, 1.0);
}`;

export const frag = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;

uniform sampler2D uBase;
uniform sampler2D uDepth;
uniform sampler2D uHeat;
uniform sampler2D uFrame;
uniform sampler2D uPoints;
uniform vec2 uRes;      // drawing buffer, device px
uniform vec4 uPlate;    // plate on screen: x, y, w, h (device px, y down)
uniform vec2 uPlatePx;  // plate canvas size in its own px
uniform vec4 uLens;     // centre x, y, glass radius, rim width (device px)
uniform int uA;         // reading shown: 0 heat, 1 zones, 2 signals
uniform int uB;         // reading coming in
uniform float uWipe;    // 0..1, the incoming reading opens from the centre
uniform float uShow;    // 0..1, the lens arriving
uniform float uLift;    // how far the ring floats above the model (shadow offset and softness)
uniform float uTime;
uniform float uDpr;
uniform vec2 uPar;      // parallax: plate uv per unit of depth
uniform float uLod;     // mip level that matches the plate's size on screen

const vec2 LIGHT = vec2(-0.55, -0.835); // towards the studio light, upper left (y down)

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

vec2 plateUv(vec2 p) {
	vec2 uv = (p - uPlate.xy) / uPlate.zw;
	return uv + uPar * (textureLod(uDepth, uv, 0.0).r - 0.35);
}

// a soft front that travels through the model from near to far
float sweep(vec2 uv, float speed, float width) {
	float ph = fract(textureLod(uDepth, uv, 0.0).r * 1.25 - uTime * speed);
	float x = (ph - 0.5) / width;
	return exp(-x * x);
}

vec3 readHeat(vec2 uv) {
	vec3 c = textureLod(uHeat, uv, uLod).rgb;
	float hot = smoothstep(0.16, 0.6, c.r - c.b);
	// lit rooms and running machines breathe, each at its own pace
	float n = vnoise(uv * uPlatePx / 34.0);
	float f = 0.5 + 0.5 * sin(uTime * (0.6 + 1.5 * n) + n * 40.0);
	c *= 1.0 + hot * (f * 0.3 - 0.1);
	// and a faint front passes through the model's surfaces (not the empty backdrop)
	return c * (1.0 + 0.2 * sweep(uv, 0.05, 0.1) * smoothstep(0.03, 0.22, max(c.r, c.g)));
}

vec3 readFrame(vec2 uv) {
	vec3 c = textureLod(uFrame, uv, uLod).rgb;
	float line = smoothstep(0.22, 0.62, max(c.r, max(c.g, c.b)));
	return c + c * line * sweep(uv, 0.045, 0.075) * 0.95;
}

vec3 readPoints(vec2 uv) {
	vec3 c = textureLod(uPoints, uv, uLod).rgb;
	float amber = smoothstep(0.06, 0.28, c.r - c.b);
	// activity drifts across the windows in slow waves
	float n = vnoise(uv * uPlatePx / 30.0 + vec2(uTime * 0.22, -uTime * 0.31));
	float tw = smoothstep(0.34, 0.72, n);
	c *= 1.0 + amber * (tw * 1.25 - 0.4);
	return c * (1.0 + (1.0 - amber) * sweep(uv, 0.06, 0.06) * 0.6);
}

vec3 reading(int m, vec2 uv) {
	if (m == 0) return readHeat(uv);
	if (m == 1) return readFrame(uv);
	return readPoints(uv);
}

void main() {
	vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
	vec3 col = textureLod(uBase, plateUv(p), uLod).rgb;

	vec2 d = p - uLens.xy;
	float r = length(d);
	float R = uLens.z;
	float w = uLens.w;
	vec2 n = d / max(r, 1e-3);

	// The ring's shadow on the model and a faint tint under the glass, thrown away from the light.
	vec2 sc = uLens.xy - LIGHT * R * 0.1 * uLift;
	float sr = length(p - sc);
	float sig = 0.03 * R * uLift + 2.5 * uDpr;
	float sx = (sr - (R + 0.5 * w)) / sig;
	float shade = 0.3 * exp(-sx * sx) + 0.06 * (1.0 - smoothstep(R * 0.94, R * 1.05, sr));
	col *= 1.0 - shade * uShow;

	float inside = (1.0 - smoothstep(R - 1.0, R + 1.0, r)) * uShow;
	if (inside > 0.0) {
		float t = clamp(r / R, 0.0, 1.0);
		// No magnification: the reading has to sit exactly on the model. Only the last tenth before
		// the rim pulls inward, by at most 1.1 % of the radius (under 2 px at a 180 px lens), the way
		// the edge of a real glass bends what is under it.
		float e = smoothstep(0.9, 1.0, t);
		vec2 q = uLens.xy + d * (1.0 - 0.011 * e * e);
		vec2 uv = plateUv(q);
		vec3 c = reading(uA, uv);
		if (uWipe > 0.0) {
			float rw = uWipe * (R + 3.0);
			c = mix(c, reading(uB, uv), 1.0 - smoothstep(rw - 1.0, rw + 1.0, r));
			float hair = 1.0 - smoothstep(0.0, 1.4 * uDpr, abs(r - rw));
			c = mix(c, vec3(1.0, 0.97, 0.92), hair * 0.75 * (1.0 - uWipe));
		}
		float edge = R - r;
		c *= mix(0.8, 1.0, smoothstep(0.0, min(0.1 * R, 26.0 * uDpr), edge));
		float hairIn = 1.0 - smoothstep(0.0, 1.2 * uDpr, abs(edge - 2.4 * uDpr));
		c = mix(c, vec3(0.97, 0.96, 0.94), hairIn * 0.3);
		c += smoothstep(0.7, 0.99, t) * pow(max(dot(n, LIGHT), 0.0), 2.5) * 0.1;
		col = mix(col, c, inside);
	}

	// The rim: a thin turned-metal ring, lit from the upper left.
	float ring = smoothstep(R - 1.0, R + 1.0, r) * (1.0 - smoothstep(R + w - 1.0, R + w + 1.0, r));
	if (ring > 0.0) {
		float c = clamp((r - R) / w, 0.0, 1.0);
		float az = 0.5 + 0.5 * dot(n, LIGHT);   // 1 on the side facing the light
		float x = (c - 0.42) / 0.27;
		float ridge = exp(-x * x);               // the turned top of the ring catches the light
		vec3 metal = mix(vec3(0.3, 0.295, 0.29), vec3(0.985, 0.98, 0.97), ridge * (0.48 + 0.52 * az));
		metal += 0.2 * pow(1.0 - az, 3.0) * (1.0 - smoothstep(0.0, 0.5, c)); // bounce on the far inner bevel
		metal *= 0.7 + 0.3 * smoothstep(0.0, 0.16, c) * (1.0 - smoothstep(0.84, 1.0, c));
		col = mix(col, metal, ring * uShow);
	}

	col += (hash(p + fract(uTime)) - 0.5) / 255.0;
	outColor = vec4(col, 1.0);
}`;
