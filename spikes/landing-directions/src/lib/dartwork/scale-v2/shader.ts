// One full-screen program. It holds a photograph, or pulls back from one into the next: the
// photograph on screen falls away towards a point while the next one arrives around that point,
// both smeared along the lines that meet there.
export const VERT = /* glsl */ `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
	vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
	gl_Position = vec4(aPos, 0.0, 1.0);
}`;

export const FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform sampler2D uA;
uniform sampler2D uB;
uniform vec2 uRes;
uniform float uTime;
uniform vec4 uPA; // the point of the photograph at the middle of the screen, and how much of it the screen spans
uniform vec4 uPB;
uniform float uLodA;
uniform float uLodB;
uniform float uTexAspect;
uniform vec2 uC; // where the pull-back converges, on screen
uniform float uCross; // 0 holding a photograph, 0-1 through the pull-back
uniform float uBlur;
uniform float uKeep; // how much of the leaving photograph is left
uniform float uRush;
uniform float uCrisp;
uniform float uFall; // on an upright screen the photograph ends above the words and falls off into the dark
uniform vec4 uLiveA;
uniform vec4 uLiveB;
uniform vec2 uOA;
uniform vec2 uOB;
uniform float uDim;
uniform vec3 uScrim; // depth, and the band it comes on over
uniform int uTaps;

float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

// the warm light in a photograph ripples outwards from a point, and flickers lamp by lamp
vec3 live(vec3 c, vec2 uv, vec4 L, vec2 O) {
	float warm = smoothstep(0.06, 0.34, c.r - c.b);
	vec2 d = (uv - O) * vec2(uTexAspect, 1.0);
	float ripple = sin(length(d) * L.x - uTime * L.y);
	float lamp = sin(uTime * (0.7 + hash(floor(uv * vec2(uTexAspect, 1.0) * 140.0) + 3.0)) + hash(floor(uv * vec2(uTexAspect, 1.0) * 140.0)) * 6.2832);
	return c * (1.0 + warm * (L.z * ripple + L.w * lamp));
}

vec3 scene(vec2 q) {
	vec2 ua = uPA.xy + (q - 0.5) * uPA.zw;
	vec3 a = textureLod(uA, ua, uLodA).rgb;
	// held still, the photograph is drawn a little crisper than the texture filter leaves it
	if (uCrisp > 0.0) a += (a - textureLod(uA, ua, uLodA + 2.0).rgb) * 0.3 * uCrisp;
	a = live(a, ua, uLiveA, uOA) * (1.0 - uFall * smoothstep(0.7, 1.0, ua.y));
	if (uCross <= 0.0) return a;
	vec2 ub = uPB.xy + (q - 0.5) * uPB.zw;
	vec3 b = live(textureLod(uB, ub, uLodB).rgb, ub, uLiveB, uOB) * (1.0 - uFall * smoothstep(0.7, 1.0, ub.y));
	// the leaving photograph has no edge: it thins out towards its border as it shrinks
	vec2 e = smoothstep(vec2(0.0), vec2(0.22), ua) * smoothstep(vec2(0.0), vec2(0.22), 1.0 - ua);
	float inside = mix(1.0, e.x * e.y, smoothstep(0.0, 0.12, uCross));
	return mix(b, a, inside * uKeep);
}

// dust in the air in front of the lens
float motes(vec2 p, float t) {
	float acc = 0.0;
	for (int l = 0; l < 2; l++) {
		float fl = float(l);
		vec2 q = p * (4.0 + fl * 3.0) + vec2(t * 0.017 * (1.0 + fl), -t * 0.011) + fl * 17.0;
		vec2 id = floor(q);
		vec2 f = fract(q) - 0.5;
		vec2 off = (vec2(hash(id), hash(id + 5.0)) - 0.5) * 0.7;
		float r = 0.012 + 0.03 * hash(id + 7.0);
		acc += smoothstep(r, r * 0.25, length(f - off)) * hash(id + 3.0) * step(0.55, hash(id + 11.0));
	}
	return acc;
}

void main() {
	vec2 v = vUv;
	vec2 asp = vec2(uRes.x / uRes.y, 1.0);
	vec3 col;
	if (uBlur < 0.002) {
		col = scene(v);
	} else {
		float j = hash(gl_FragCoord.xy + fract(uTime) * 61.0);
		vec3 acc = vec3(0.0);
		float n = float(uTaps);
		for (int i = 0; i < 32; i++) {
			if (i >= uTaps) break;
			float f = (float(i) + j) / n;
			acc += scene(uC + (v - uC) * (1.0 - uBlur * f));
		}
		col = acc / n;
	}

	vec2 dc = (v - uC) * asp;
	float r2 = dot(dc, dc);
	// in the rush the middle lifts and the rim falls away
	col *= 1.0 + uRush * (0.55 * exp(-r2 * 3.0) - 0.3 * smoothstep(0.15, 1.1, r2));
	col += vec3(0.62, 0.74, 1.0) * uRush * 0.1 * exp(-r2 * 9.0);

	col += vec3(0.8, 0.88, 1.0) * motes(v * asp, uTime) * 0.045 * (1.0 - uRush);

	// the picture is held darker where the words and the gauge stand, and along the header
	float low = smoothstep(uScrim.y, uScrim.z, v.y);
	float left = 1.0 - smoothstep(0.0, 0.8, v.x);
	col *= 1.0 - uScrim.x * low * (0.72 + 0.28 * left);
	col *= 1.0 - 0.5 * smoothstep(0.17, 0.0, v.y);
	col *= 1.0 - 0.4 * smoothstep(0.88, 1.0, v.y);
	col *= 1.0 - 0.74 * uDim;

	col += (hash(gl_FragCoord.xy + 0.37) - 0.5) / 255.0;
	outColor = vec4(col, 1.0);
}`;
