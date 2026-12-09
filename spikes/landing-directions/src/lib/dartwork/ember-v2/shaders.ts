// Two programs. `SCENE` draws the stage on one quad: the subject that is leaving, the subject that
// is arriving, and the change that sweeps between them. `MOTES` draws points on top, additively:
// dust in the air, and embers rising from the light.
//
// Screen space `p` is in units of the viewport height, origin at the centre, y up.

import { NOISE } from './noise.js';

export const SCENE_VERT = /* glsl */ `#version 300 es
in vec2 aPos;
void main(){gl_Position=vec4(aPos,0.0,1.0);}
`;

export const SCENE_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;

uniform sampler2D uTexA, uTexB;
uniform vec4 uMA, uMB;           // placement: uv = p * M.zw + M.xy
uniform vec4 uPA, uPB;           // breath, sway, crystal treatment, how lit the glass is
uniform float uLodA, uLodB;      // the mip level that matches the placement
uniform vec2 uRes, uDir;
uniform float uAspect, uTime, uPortrait, uSplit;
uniform float uK;                // how far the change from A to B has come
uniform float uSide;             // the side the words are on
uniform float uIntro;            // the light coming on when the page opens
uniform vec3 uLight;             // where the light is (xy) and how strong (z)
uniform vec4 uPtr;               // pointer xy, its velocity
uniform float uStir;

${NOISE}

const vec3 DARK = vec3(0.052, 0.038, 0.029);
const vec3 AMBER = vec3(1.0, 0.56, 0.2);

float lum(vec3 c){return dot(c, vec3(0.3, 0.55, 0.15));}
float warmth(vec3 c){return clamp((c.r - c.b) * 2.4, 0.0, 1.0);}

vec3 tap(sampler2D tex, vec4 M, vec4 P, float lod, vec2 p){
	vec2 uv = p * M.zw + M.xy;
	vec2 e = smoothstep(vec2(0.0), vec2(0.07), uv) * smoothstep(vec2(0.0), vec2(0.07), 1.0 - uv);
	vec3 c = textureLod(tex, clamp(uv, 0.0, 1.0), lod).rgb * e.x * e.y;
	// The crystal alone: the backdrop and the far table of its photograph fall away into the dark.
	if (P.z > 0.5) {
		c *= 1.0 - smoothstep(0.86, 1.3, length((uv - vec2(0.63, 0.53)) / vec2(0.335, 0.53)));
		c *= 1.0 - smoothstep(0.8, 0.92, uv.x) * smoothstep(0.42, 0.2, uv.y);
	}
	return c;
}

// A photograph in transit: its light is strung out along the flow. The brightest of the taps is
// kept rather than their mean, so a highlight becomes a streak and not a haze.
vec3 carried(sampler2D tex, vec4 M, vec4 P, float lod, vec2 p, vec2 v, float far, float jitter){
	if (far < 0.0005) return tap(tex, M, P, lod, p);
	vec3 top = vec3(0.0);
	vec3 sum = vec3(0.0);
	for (int i = 0; i < 8; i++) {
		float f = (float(i) + jitter) / 8.0;
		vec3 c = tap(tex, M, P, lod, p - v * far * (f - 0.5));
		top = max(top, c);
		sum += c;
	}
	return mix(sum / 8.0, top, 0.5);
}

// What rises sways, more the higher it is.
vec2 sway(vec2 at, vec4 M, vec4 P, float t){
	if (P.y < 0.001) return at;
	float v = at.y * M.w + M.y;
	float rise = smoothstep(0.95, 0.15, v);
	return at + vec2(
		snoise(vec3(at.x * 3.2, at.y * 2.2 - t * 0.22, 1.0)),
		snoise(vec3(at.x * 3.2 + 5.0, at.y * 2.2 - t * 0.22, 2.0))
	) * 0.012 * rise * P.y;
}

// The life of a subject while nothing else happens.
vec3 dress(vec3 c, vec4 M, vec4 P, vec2 p, float breath, float t){
	if (P.z > 0.5) {
		vec2 uv = p * M.zw + M.xy;
		vec2 h = (uv - vec2(0.645, 0.6)) / vec2(0.16, 0.26);
		// The hottest points of the core are white, not amber: they belong to the light too.
		float heart = exp(-dot(h, h));
		float w = max(warmth(c), heart * smoothstep(0.45, 0.8, lum(c)));
		// The light comes on from the core outward, patch by patch, then keeps moving between the cells.
		float order = 0.45 * clamp(length(h) * 0.55, 0.0, 1.0) + 0.3 * (0.5 + 0.5 * snoise(vec3(uv * vec2(9.0, 6.0), 4.0)));
		float lit = mix(0.1, 1.0, smoothstep(order, order + 0.25, uIntro));
		float wander = snoise(vec3(uv * vec2(6.0, 4.0) + vec2(0.0, t * 0.11), t * 0.3));
		float glint = snoise(vec3(uv * vec2(13.0, 8.0), t * 0.55));
		float inner = (0.66 + 0.5 * breath) * (1.0 + 0.6 * wander + 0.22 * glint) * lit;
		// A slow highlight crosses the facets.
		float s = fract(t / 6.5 + 0.42);
		float sweep = exp(-pow((uv.x + uv.y * 0.35 - mix(0.2, 1.3, s)) / 0.05, 2.0)) * smoothstep(0.0, 0.1, s) * smoothstep(1.0, 0.8, s);
		float glass = P.w * (0.82 + 0.22 * breath) * mix(0.35, 1.0, smoothstep(0.0, 0.8, uIntro)) + sweep * 1.1 * uIntro;
		c *= mix(glass, inner, w);
	} else {
		c *= mix(1.0, 0.8 + 0.42 * breath, warmth(c) * P.x);
	}
	return c;
}

void main(){
	vec2 frag = gl_FragCoord.xy / uRes;
	vec2 p = (frag - 0.5) * vec2(uAspect, 1.0);
	float jitter = hash12(gl_FragCoord.xy + fract(uTime) * 61.0);
	float t = uTime;

	// The air. Warm air shimmers above the light; the pointer stirs it.
	vec2 toLight = p - uLight.xy;
	float above = smoothstep(-0.25, 0.3, toLight.y) * exp(-abs(toLight.x) * 2.2) * uLight.z;
	float hazeN = snoise(vec3(p.x * 9.0, p.y * 5.0 - t * 0.7, t * 0.2));
	float hazeM = snoise(vec3(p.x * 9.0 + 11.0, p.y * 5.0 - t * 0.7, t * 0.2 + 3.0));
	vec2 haze = vec2(hazeN, hazeM) * (0.0012 + 0.0062 * above);
	vec2 dp = p - uPtr.xy;
	float near = exp(-dot(dp, dp) / 0.022);
	vec2 stir = (uPtr.zw * 0.55 + vec2(-dp.y, dp.x) * length(uPtr.zw) * 2.4) * near * uStir;
	stir += vec2(hazeM, hazeN) * near * 0.012 * uStir * min(1.0, length(uPtr.zw) * 30.0);
	// The whole stage leans a little toward the pointer.
	vec2 lean = clamp(uPtr.xy, vec2(-1.0), vec2(1.0)) * 0.008 * uStir;
	vec2 q = p + haze - stir + lean;

	// The flow a change rides on: the direction of the sweep, with slow eddies.
	vec2 eddy = vec2(
		snoise(vec3(p * 1.7, t * 0.06)),
		snoise(vec3(p * 1.7 + vec2(7.3, 2.1), t * 0.06))
	);
	vec2 flow = uDir + eddy * 0.7;
	vec2 across = vec2(uDir.y, -uDir.x);
	float strand = 0.5 + 0.5 * snoise(vec3((dot(q, across) + dot(eddy, across) * 0.02) * 30.0, dot(q, uDir) * 2.2 - t * 0.5, t * 0.07));
	strand = 0.5 + strand * strand * 1.1;

	// The change is a front, not a fade: behind it the next subject already stands, ahead of it the
	// last one still does, and only inside it is the light loose.
	float extent = abs(uDir.x) * uAspect + abs(uDir.y);
	float d = dot(p, uDir) / extent + 0.5;
	d = d * 0.7 + (0.5 + 0.5 * snoise(vec3(p * 1.15, 3.0 + t * 0.04))) * 0.3;
	const float BAND = 0.42;
	float kl = clamp((uK * (1.0 + BAND) - d) / BAND, 0.0, 1.0);

	float breath = 0.5 + 0.5 * sin(t * 0.9) * 0.7 + 0.15 * sin(t * 2.3 + 1.0);
	vec3 col = vec3(0.0);

	if (uK < 1.0) {
		float w = 1.0 - smoothstep(0.0, 0.6, kl);
		if (w > 0.001) {
			float a = kl * kl * 0.42;
			vec2 at = sway(q - flow * a, uMA, uPA, t);
			vec3 c = carried(uTexA, uMA, uPA, uLodA, at, flow, a * 0.55, jitter);
			c = dress(c, uMA, uPA, at, breath, t);
			// Loose light keeps only its bright parts, in strands; the dark between them stays dark.
			c *= mix(1.0, strand * smoothstep(0.02, 0.3, lum(c)) * 1.25, smoothstep(0.0, 0.25, kl));
			col += c * w;
		}
	}
	if (uK > 0.0) {
		float w = smoothstep(0.4, 1.0, kl);
		if (w > 0.001) {
			float b = (1.0 - kl) * (1.0 - kl) * 0.42;
			vec2 at = sway(q + flow * b, uMB, uPB, t);
			vec3 c = carried(uTexB, uMB, uPB, uLodB, at, flow, b * 0.55, jitter);
			c = dress(c, uMB, uPB, at, breath, t);
			c *= mix(1.0, strand * smoothstep(0.02, 0.3, lum(c)) * 1.25, 1.0 - smoothstep(0.75, 1.0, kl));
			col += c * w;
		}
	}

	// The pointer carries a little light of its own.
	col *= 1.0 + 0.4 * exp(-dot(dp, dp) / 0.05) * uStir;

	// The room around the light: it reaches a little of the air.
	float room = uLight.z * (0.05 * exp(-length(toLight) / 0.34) + 0.016);
	col += AMBER * room * (0.8 + 0.3 * breath) * smoothstep(0.0, 0.6, uIntro);

	// Keep the side where the words are quiet.
	float low = max(0.1, 1.0 - 0.6 * abs(uSide));
	float left = mix(low, 1.0, smoothstep(0.24, 0.52, frag.x));
	float right = mix(low, 1.0, smoothstep(0.76, 0.48, frag.x));
	float wide = mix(1.0, left, clamp(-uSide, 0.0, 1.0)) * mix(1.0, right, clamp(uSide, 0.0, 1.0));
	float tall = mix(0.06, 1.0, smoothstep(uSplit - 0.075, uSplit + 0.02, frag.y));
	col *= mix(wide, tall, uPortrait);
	col *= 1.0 - 0.4 * smoothstep(0.35, 0.95, length((frag - 0.5) * vec2(1.25, 1.0)) * 1.5);

	// A warm, deep dark instead of black; the highlights roll off instead of clipping.
	col = 1.0 - exp(-col * 1.25);
	col += DARK * (1.0 - smoothstep(0.0, 0.5, lum(col)));

	col += (jitter - 0.5) * 0.022;
	outColor = vec4(col, 1.0);
}
`;

export const MOTES_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec4 aSeed;
uniform float uAspect, uTime, uDpr, uKind, uScale, uEmbers, uPortrait, uSplit;
uniform vec3 uLight;
out vec4 vColor;
out float vSoft;

${NOISE}

void main(){
	float t = uTime;
	vec2 pos;
	float size;
	vec3 color;
	float alpha;
	if (uKind < 0.5) {
		// Dust: drifts up slowly, seen only where the light reaches it.
		pos = vec2((aSeed.x - 0.5) * (uAspect + 0.2), fract(aSeed.y + t * (0.006 + 0.01 * aSeed.z)) - 0.5);
		pos.x += 0.02 * sin(t * 0.21 + aSeed.w * 40.0);
		pos.y += 0.012 * sin(t * 0.17 + aSeed.z * 31.0);
		float reach = exp(-length(pos - uLight.xy) / (0.32 + 0.25 * uLight.z));
		float tw = 0.55 + 0.45 * sin(t * (0.5 + aSeed.w * 1.4) + aSeed.z * 50.0);
		float far = step(0.86, aSeed.w);
		size = mix(1.4 + 2.4 * aSeed.z, 7.0 + 9.0 * aSeed.z, far);
		alpha = reach * tw * uLight.z * mix(0.7, 0.12, far);
		color = mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.9, 0.78), aSeed.z);
		vSoft = far;
	} else {
		// Embers: leave the light, rise on the warm air, wander, and go out.
		float life = fract(aSeed.y + t * (0.035 + 0.05 * aSeed.z));
		float reach = 0.3 + 0.42 * aSeed.w;
		pos = uLight.xy + vec2((aSeed.x - 0.5) * 0.13, -0.03 + life * reach);
		pos.x += snoise(vec3(aSeed.x * 9.0, life * 2.4 + aSeed.z * 5.0, t * 0.08)) * 0.085 * life;
		pos.x += 0.012 * sin(t * (0.6 + aSeed.w) + aSeed.z * 40.0) * life;
		float flick = 0.45 + 0.55 * (0.5 + 0.5 * snoise(vec3(aSeed.xy * 40.0, t * 1.3)));
		size = 1.5 + 2.6 * aSeed.z * aSeed.z;
		alpha = uEmbers * flick * smoothstep(0.0, 0.07, life) * pow(1.0 - life, 1.6) * (0.4 + 0.6 * aSeed.z);
		color = mix(vec3(1.0, 0.48, 0.14), vec3(1.0, 0.84, 0.58), aSeed.z * (1.0 - life));
		vSoft = 0.0;
	}
	// Nothing drifts across the words on a tall screen.
	alpha *= mix(1.0, smoothstep(uSplit - 0.54, uSplit - 0.46, pos.y), uPortrait);
	vColor = vec4(color, alpha);
	gl_Position = vec4(pos.x / (uAspect * 0.5), pos.y * 2.0, 0.0, 1.0);
	gl_PointSize = size * uDpr * uScale * mix(2.6, 1.0, vSoft);
}
`;

export const MOTES_FRAG = /* glsl */ `#version 300 es
precision highp float;
in vec4 vColor;
in float vSoft;
out vec4 outColor;
void main(){
	float d = length(gl_PointCoord - 0.5) * 2.0;
	// A small hot core inside a wide, faint halo; the far dust is only a soft disc.
	float core = smoothstep(0.42, 0.18, d);
	float halo = pow(max(1.0 - d, 0.0), 2.4) * 0.3;
	float a = mix(core + halo, smoothstep(1.0, 0.2, d) * 0.6, vSoft);
	outColor = vec4(vColor.rgb * a * vColor.a, 1.0);
}
`;
