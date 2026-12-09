// Two programs. `SCENE` draws the whole stage on one quad: the three photographs, the way the
// light flows from one into the next, the single line, and the light that fills the room at the
// end. `MOTES` draws points on top of it, additively: dust in the air, and the sparks.
//
// Screen space `p` is in units of the viewport height, origin at the centre, y up.

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
	const vec2 C=vec2(1.0/6.0,1.0/3.0);
	const vec4 D=vec4(0.0,0.5,1.0,2.0);
	vec3 i=floor(v+dot(v,C.yyy));
	vec3 x0=v-i+dot(i,C.xxx);
	vec3 g=step(x0.yzx,x0.xyz);
	vec3 l=1.0-g;
	vec3 i1=min(g.xyz,l.zxy);
	vec3 i2=max(g.xyz,l.zxy);
	vec3 x1=x0-i1+C.xxx;
	vec3 x2=x0-i2+C.yyy;
	vec3 x3=x0-D.yyy;
	i=mod289(i);
	vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
	float n_=0.142857142857;
	vec3 ns=n_*D.wyz-D.xzx;
	vec4 j=p-49.0*floor(p*ns.z*ns.z);
	vec4 x_=floor(j*ns.z);
	vec4 y_=floor(j-7.0*x_);
	vec4 x=x_*ns.x+ns.yyyy;
	vec4 y=y_*ns.x+ns.yyyy;
	vec4 h=1.0-abs(x)-abs(y);
	vec4 b0=vec4(x.xy,y.xy);
	vec4 b1=vec4(x.zw,y.zw);
	vec4 s0=floor(b0)*2.0+1.0;
	vec4 s1=floor(b1)*2.0+1.0;
	vec4 sh=-step(h,vec4(0.0));
	vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
	vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
	vec3 p0=vec3(a0.xy,h.x);
	vec3 p1=vec3(a0.zw,h.y);
	vec3 p2=vec3(a1.xy,h.z);
	vec3 p3=vec3(a1.zw,h.w);
	vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
	p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
	vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
	m=m*m;
	return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float hash12(vec2 p){
	vec3 p3=fract(vec3(p.xyx)*0.1031);
	p3+=dot(p3,p3.yzx+33.33);
	return fract((p3.x+p3.y)*p3.z);
}
`;

export const SCENE_VERT = /* glsl */ `#version 300 es
in vec2 aPos;
void main(){gl_Position=vec4(aPos,0.0,1.0);}
`;

export const SCENE_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;

uniform sampler2D uCrystal, uPlume, uThreads;
uniform vec4 uMC, uMP, uMT;      // photograph placement: uv = p * M.zw + M.xy
uniform vec2 uRes;
uniform float uAspect, uTime, uPortrait;
uniform float uGlass;            // how much of the glass is lit (the first screen keeps it low)
uniform float uLeak;             // the light leaving the crystal
uniform float uToPlume, uToThreads, uThreadsOut;
uniform vec4 uLine;              // x, gain, sway, lowest point
uniform float uFill;             // the light filling the room
uniform vec3 uLight;             // where the light is (xy) and how strong (z)
uniform vec4 uPtr;               // pointer xy, its velocity
uniform float uStir;

${NOISE}

const vec3 DARK = vec3(0.052, 0.038, 0.029);
const vec3 AMBER = vec3(1.0, 0.56, 0.2);
const vec3 PAPER = vec3(0.957, 0.922, 0.863);

vec3 photo(sampler2D tex, vec4 M, vec2 p){
	vec2 uv = p * M.zw + M.xy;
	vec2 e = smoothstep(vec2(0.0), vec2(0.07), uv) * smoothstep(vec2(0.0), vec2(0.07), 1.0 - uv);
	return texture(tex, clamp(uv, 0.0, 1.0)).rgb * e.x * e.y;
}
// The crystal alone: the backdrop and the far table of its photograph fall away into the dark.
vec3 crystal(vec2 p){
	vec2 uv = p * uMC.zw + uMC.xy;
	float m = 1.0 - smoothstep(0.86, 1.3, length((uv - vec2(0.63, 0.53)) / vec2(0.335, 0.53)));
	return photo(uCrystal, uMC, p) * m;
}
float lum(vec3 c){return dot(c, vec3(0.3, 0.55, 0.15));}
float warmth(vec3 c){return clamp((c.r - c.b) * 2.4, 0.0, 1.0);}

// A photograph whose light has travelled along the flow: several taps strung back along it.
vec3 plume(vec2 p){return photo(uPlume, uMP, p);}
vec3 threads(vec2 p){return photo(uThreads, uMT, p);}
vec3 carriedCrystal(vec2 p, vec2 v, float far, float jitter){
	if (far < 0.0005) return crystal(p);
	vec3 acc = vec3(0.0);
	for (int i = 0; i < 6; i++) {
		float f = (float(i) + jitter) / 6.0;
		acc += crystal(p - v * far * (0.5 + f));
	}
	return acc / 6.0;
}
vec3 carriedPlume(vec2 p, vec2 v, float far, float jitter){
	if (far < 0.0005) return plume(p);
	vec3 acc = vec3(0.0);
	for (int i = 0; i < 6; i++) {
		float f = (float(i) + jitter) / 6.0;
		acc += plume(p - v * far * (0.5 + f));
	}
	return acc / 6.0;
}
vec3 carriedThreads(vec2 p, vec2 v, float far, float jitter){
	if (far < 0.0005) return threads(p);
	vec3 acc = vec3(0.0);
	for (int i = 0; i < 6; i++) {
		float f = (float(i) + jitter) / 6.0;
		acc += threads(p - v * far * (0.5 + f));
	}
	return acc / 6.0;
}

void main(){
	vec2 frag = gl_FragCoord.xy / uRes;
	vec2 p = (frag - 0.5) * vec2(uAspect, 1.0);
	float jitter = hash12(gl_FragCoord.xy + fract(uTime) * 61.0);
	float t = uTime;

	// The air. Warm air shimmers above the light; the pointer stirs it.
	vec2 toLight = p - uLight.xy;
	float above = smoothstep(-0.25, 0.3, toLight.y) * exp(-abs(toLight.x) * 2.2);
	float hazeN = snoise(vec3(p.x * 9.0, p.y * 5.0 - t * 0.55, t * 0.2));
	float hazeM = snoise(vec3(p.x * 9.0 + 11.0, p.y * 5.0 - t * 0.55, t * 0.2 + 3.0));
	vec2 haze = vec2(hazeN, hazeM) * (0.0012 + 0.0042 * above) * (1.0 - uFill);
	vec2 dp = p - uPtr.xy;
	float near = exp(-dot(dp, dp) / 0.022);
	vec2 stir = (uPtr.zw * 0.55 + vec2(-dp.y, dp.x) * length(uPtr.zw) * 2.4) * near * uStir;
	stir += vec2(hazeM, hazeN) * near * 0.012 * uStir * min(1.0, length(uPtr.zw) * 30.0);
	vec2 q = p + haze - stir;

	// The flow the light rides on between photographs: rising, with slow eddies.
	vec2 flow = vec2(
		snoise(vec3(p * 1.7, t * 0.06)),
		snoise(vec3(p * 1.7 + vec2(7.3, 2.1), t * 0.06))
	) * 0.75 + vec2(0.0, 1.0);

	// Light in transit is not a blur: it travels in strands, like the column it becomes.
	float strand = 0.5 + 0.5 * snoise(vec3((q.x + flow.x * 0.03) * 30.0, q.y * 2.2 - t * 0.5, t * 0.07));
	strand = 0.68 + strand * strand * 0.7;

	float breath = 0.5 + 0.5 * sin(t * 0.9) * 0.7 + 0.15 * sin(t * 2.3 + 1.0);
	vec3 col = vec3(0.0);

	// Crystal: the light is held inside. It breathes, and it shifts between the cells.
	float wC = 1.0 - smoothstep(0.0, 1.0, uToPlume * (1.5 - 0.5 * uToPlume));
	if (wC > 0.001) {
		float a = uToPlume * uToPlume * 0.55;
		vec3 c = carriedCrystal(q + flow * a, flow, a * 0.3, jitter);
		vec2 uvC = (q + flow * a) * uMC.zw + uMC.xy;
		// The hottest points of the core are white, not amber: they belong to the light too.
		float heart = exp(-dot((uvC - vec2(0.645, 0.6)) / vec2(0.16, 0.26), (uvC - vec2(0.645, 0.6)) / vec2(0.16, 0.26)));
		float w = max(warmth(c), heart * smoothstep(0.45, 0.8, lum(c)));
		float glint = snoise(vec3(uvC * vec2(9.0, 6.0), t * 0.4));
		float inner = (0.72 + 0.5 * breath) * (1.0 + 0.4 * glint);
		float glass = uGlass * (0.8 + 0.3 * breath);
		c *= mix(glass, inner, w);
		// What leaves: the warm part of the crystal, drawn upward in wavering strands.
		if (uLeak > 0.001) {
			vec3 acc = vec3(0.0);
			float reach = 0.12 + 0.7 * uLeak;
			for (int i = 0; i < 8; i++) {
				float h = (float(i) + jitter) / 8.0;
				float d = h * reach;
				vec2 s = q - vec2(snoise(vec3(q.x * 5.0, q.y * 2.0 - t * 0.25, float(i) * 0.37)) * 0.11 * h, d);
				vec3 k = crystal(s);
				acc += k * warmth(k) * (1.0 - h) * (1.0 - h);
			}
			float veil = 0.6 + 0.4 * snoise(vec3(q.x * 14.0, q.y * 3.0 - t * 0.5, t * 0.1));
			c += acc * (1.1 * uLeak) * veil * vec3(1.0, 0.8, 0.58);
		}
		col += c * wC * (1.0 + 0.6 * lum(c) * uToPlume) * mix(1.0, strand, min(1.0, a * 7.0));
	}

	// Plume: the same light, free, rising as heat.
	float inP = smoothstep(0.0, 1.0, uToPlume * (0.5 + 0.5 * uToPlume));
	float outP = 1.0 - smoothstep(0.0, 1.0, uToThreads * (1.5 - 0.5 * uToThreads));
	float wP = inP * outP;
	if (wP > 0.001) {
		float back = (1.0 - uToPlume) * (1.0 - uToPlume) * 0.5;
		float fwd = uToThreads * uToThreads * 0.5;
		vec2 at = q - flow * back + flow * fwd;
		// The column itself keeps moving: it is displaced more the higher it is.
		vec2 uvP = at * uMP.zw + uMP.xy;
		float rise = smoothstep(0.95, 0.15, uvP.y);
		at += vec2(
			snoise(vec3(at.x * 3.2, at.y * 2.2 - t * 0.22, 1.0)),
			snoise(vec3(at.x * 3.2 + 5.0, at.y * 2.2 - t * 0.22, 2.0))
		) * 0.012 * rise;
		vec3 c = carriedPlume(at, flow, (back + fwd) * 0.3, jitter);
		c *= mix(1.0, 0.8 + 0.42 * breath, warmth(c));
		col += c * wP * mix(1.0, strand, min(1.0, (back + fwd) * 7.0));
	}

	// Threads: the strands of the column become fine lines, and the lines one line.
	float inT = smoothstep(0.0, 1.0, uToThreads * (0.5 + 0.5 * uToThreads));
	float wT = inT * (1.0 - uThreadsOut);
	if (wT > 0.001) {
		float back = (1.0 - uToThreads) * (1.0 - uToThreads) * 0.5;
		float away = uThreadsOut * uThreadsOut * 0.3;
		vec2 at = q - flow * back;
		// On the way out the bundle falls apart sideways, away from the line.
		at.x -= sign(at.x - uLine.x) * away * (0.4 + 0.6 * jitter);
		vec2 uvT = at * uMT.zw + uMT.xy;
		float low = smoothstep(0.2, 0.9, uvT.y);
		at.x += snoise(vec3(at.y * 3.0 - t * 0.12, at.x * 2.0, 4.0)) * 0.0035 * low;
		vec3 c = carriedThreads(at, flow, back * 0.3, jitter);
		col += c * wT * (0.92 + 0.2 * breath) * mix(1.0, strand, min(1.0, (back + away) * 7.0));
	}

	// The line: one filament of light. It sways until it is held.
	if (uLine.y > 0.001) {
		float sway = uLine.z * (
			snoise(vec3(q.y * 1.6, t * 0.9, 9.0)) * 0.035 +
			snoise(vec3(q.y * 5.5, t * 2.1, 5.0)) * 0.009
		);
		float d = abs(q.x - uLine.x - sway);
		float px = 1.0 / uRes.y;
		float core = exp(-d * d / pow(max(0.0011, 1.1 * px), 2.0));
		float glow = 0.42 * exp(-d / 0.008) + 0.1 * exp(-d / 0.07) + 0.035 * exp(-d / 0.3);
		float flick = 1.0 + uLine.z * 0.45 * snoise(vec3(t * 3.1, q.y * 0.8, 2.0));
		float span = smoothstep(uLine.w - 0.02, uLine.w + 0.1, q.y);
		float along = 0.85 + 0.15 * snoise(vec3(q.y * 3.0 - t * 0.6, 0.0, 7.0));
		col += (core * vec3(1.0, 0.9, 0.68) * 1.5 + glow * AMBER) * uLine.y * flick * span * along;
	}

	// The room around it: the light reaches a little of the air.
	float room = uLight.z * (0.05 * exp(-length(toLight) / 0.34) + 0.018);
	col += AMBER * room * (0.8 + 0.3 * breath);

	// Keep the side where the words are quiet.
	float side = mix(
		mix(0.5, 1.0, smoothstep(0.26, 0.5, frag.x)),
		mix(0.3, 1.0, smoothstep(0.3, 0.47, frag.y)),
		uPortrait
	);
	col *= side;
	col *= 1.0 - 0.4 * smoothstep(0.35, 0.95, length((frag - 0.5) * vec2(1.25, 1.0)) * 1.5);

	// A warm, deep dark instead of black; the highlights roll off instead of clipping.
	col = 1.0 - exp(-col * 1.25);
	col += DARK * (1.0 - smoothstep(0.0, 0.5, lum(col)));

	// The end: the light widens from the line until it is the whole room.
	if (uFill > 0.0) {
		float d = abs(p.x - uLine.x) + 0.12 * abs(p.y) + 0.05 * snoise(vec3(p.y * 1.5, t * 0.15, 3.0));
		float front = uFill * (uAspect + 1.1);
		float f = 1.0 - smoothstep(front - 0.55, front, d);
		float rim = exp(-max(d - front + 0.3, 0.0) / 0.16) * (1.0 - f);
		col += AMBER * rim * 0.45 * (1.0 - uFill);
		vec3 lit = mix(PAPER * 0.985, vec3(1.0, 0.988, 0.955), exp(-abs(p.x - uLine.x) / 0.24) * (0.75 + 0.25 * breath));
		col = mix(col, lit, f);
	}

	col += (jitter - 0.5) * mix(0.022, 0.008, uFill);
	outColor = vec4(col, 1.0);
}
`;

export const MOTES_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec4 aSeed;
in vec2 aFree;   // where the spark drifts while nothing orders it
in vec2 aCell;   // its place once ordered, relative to the line
uniform float uAspect, uTime, uDpr, uKind, uScale;
uniform float uAppear, uOrder, uGather, uFill;
uniform vec2 uLineAt;       // line x, half width of the ordered field
uniform vec3 uLight;
uniform vec4 uPtr;
uniform float uStir;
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
		pos = vec2((aSeed.x - 0.5) * (uAspect + 0.2), fract(aSeed.y + t * (0.004 + 0.006 * aSeed.z)) - 0.5);
		pos.x += 0.02 * sin(t * 0.21 + aSeed.w * 40.0);
		pos.y += 0.012 * sin(t * 0.17 + aSeed.z * 31.0);
		float reach = exp(-length(pos - uLight.xy) / (0.3 + 0.25 * uLight.z));
		float tw = 0.55 + 0.45 * sin(t * (0.5 + aSeed.w * 1.4) + aSeed.z * 50.0);
		float far = step(0.86, aSeed.w);
		size = mix(1.4 + 2.2 * aSeed.z, 7.0 + 9.0 * aSeed.z, far);
		alpha = reach * tw * uLight.z * mix(0.55, 0.1, far) * (1.0 - uFill);
		color = mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.9, 0.78), aSeed.z);
		vSoft = far;
	} else {
		// Sparks: loose at first, then each finds its place, starting next to the line.
		vec2 drift = vec2(
			snoise(vec3(aFree * 1.3, t * 0.11 + aSeed.x * 9.0)),
			snoise(vec3(aFree * 1.3 + 4.0, t * 0.11 + aSeed.y * 9.0))
		) * 0.05 + vec2(0.0, 0.02 * sin(t * 0.3 + aSeed.z * 20.0));
		vec2 loose = vec2(uLineAt.x + aFree.x, aFree.y) + drift;
		vec2 dp = loose - uPtr.xy;
		loose += normalize(dp + 1e-4) * exp(-dot(dp, dp) / 0.012) * 0.03 * uStir;
		vec2 placed = vec2(uLineAt.x + aCell.x, aCell.y);
		float wait = abs(aCell.x) / uLineAt.y;
		float o = smoothstep(0.0, 1.0, uOrder * 1.75 - wait * 0.75);
		o = o * o * (3.0 - 2.0 * o);
		pos = mix(loose, placed, o);
		pos.x += sin(o * 3.14159) * 0.02 * (aSeed.z - 0.5);
		// Held: row by row the sparks are drawn into the line.
		float g = smoothstep(0.0, 1.0, uGather * 1.6 - (1.0 - wait) * 0.3 - aSeed.y * 0.3);
		pos.x = mix(pos.x, uLineAt.x, g * g);
		pos.y += g * g * 0.06 * (aSeed.x - 0.3);
		float flick = 0.35 + 0.65 * (0.5 + 0.5 * snoise(vec3(aSeed.xy * 40.0, t * 0.9)));
		float wave = 0.74 + 0.26 * sin(abs(aCell.x) * 26.0 - t * 1.4 + aCell.y * 3.0);
		float born = smoothstep(aSeed.w * 0.7, aSeed.w * 0.7 + 0.3, uAppear);
		size = mix(1.9 + 4.6 * aSeed.z * aSeed.z, 3.3, o) * (1.0 + 0.8 * g);
		alpha = mix(flick * (0.35 + 0.65 * aSeed.z), wave, o) * born * (1.0 - g * g * g) * (1.0 - uFill);
		color = mix(mix(vec3(1.0, 0.5, 0.16), vec3(1.0, 0.86, 0.62), aSeed.z), vec3(1.0, 0.72, 0.38), o);
		vSoft = 0.0;
	}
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
