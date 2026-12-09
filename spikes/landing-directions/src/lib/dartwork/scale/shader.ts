// One full-screen pass draws the whole pull-back. Every layer is placed from the same number,
// the width of the view in metres (10^uS), so the three photographs and the drawn stretches
// between them stay on one logarithmic zoom.

export const VERT = /* glsl */ `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform float uS;        // log10 of the view width in metres
uniform float uVel;      // how fast uS is changing
uniform float uDim;      // the closing section is over the picture
uniform sampler2D uT0, uT1, uT2;
uniform vec4 uP0, uP1, uP2;   // focus on screen (x, y), picture height in screen heights, opacity
uniform vec4 uQ0, uQ1, uQ2;   // focus in the picture (u, v), radial blur, edge feather
uniform vec2 uZ;         // the point the camera pulls back from
uniform vec2 uMouse;
uniform float uCell;     // lattice cell in screen heights
uniform float uLat, uHaze, uHazeWarm, uEmber, uFac;
uniform float uMetre;    // metres per screen height
uniform float uSquash;
uniform float uHot;

const float IA = 2720.0 / 1536.0;
const vec3 AMBER = vec3(1.0, 0.56, 0.14);

float h11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }

float vn(vec3 x) {
	vec3 i = floor(x), f = fract(x);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
		mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y),
		f.z);
}
float fbm(vec3 p) {
	float a = 0.5, s = 0.0;
	for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= 0.5; }
	return s;
}

// A photograph, placed by its focus point, with a zoom blur about that point.
vec3 plate(sampler2D t, vec2 p, vec4 P, vec4 Q, float par, out float m, out vec2 q, out vec2 uv) {
	q = (p - P.xy) / P.z;
	q += uMouse * par * (0.25 + length(q));
	uv = Q.xy + vec2(q.x / IA, -q.y);
	vec2 e = abs(uv - 0.5) * 2.0;
	float ex = max(e.x, e.y);
	float f = max(Q.w, 0.002);
	// past its edge the picture is drawn out along the line from its centre, and thins away
	m = 1.0 - smoothstep(1.0 - f * 0.7, 1.0 + f * 1.3, ex);
	if (Q.w > 0.05) m *= 1.0 - smoothstep(1.0 - Q.w * 0.9, 1.0 + Q.w * 1.2, length(e) * 0.8);
	float b = Q.z;
	if (b < 0.004) return texture(t, 0.5 + (uv - 0.5) / max(1.0, ex)).rgb;
	vec3 c = vec3(0.0);
	float d = h12(gl_FragCoord.xy);
	for (int i = 0; i < 12; i++) {
		float k = (float(i) + d) / 12.0 - 0.5;
		vec2 u2 = Q.xy + (uv - Q.xy) * (1.0 + b * k);
		vec2 e2 = abs(u2 - 0.5) * 2.0;
		c += texture(t, 0.5 + (u2 - 0.5) / max(1.0, max(e2.x, e2.y))).rgb;
	}
	return c / 12.0;
}

vec4 hexCell(vec2 p) {
	const vec2 s = vec2(1.0, 1.7320508);
	vec4 hc = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
	vec4 h = vec4(p - hc.xy * s, p - (hc.zw + 0.5) * s);
	return dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, hc.xy) : vec4(h.zw, hc.zw + 0.5);
}
float hexEdge(vec2 h) { h = abs(h); return 0.5 - max(dot(h, vec2(0.5, 0.8660254)), h.x); }

float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }

void main() {
	vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
	float px = 1.0 / uRes.y;
	vec2 z = p - uZ;
	float r = length(z);
	float th = atan(z.y, z.x);
	// log-polar depth: a mark that keeps its value here shrinks toward uZ as the view widens
	float lp = log(max(r, 1e-4)) + uS * 2.302585;

	vec3 col = vec3(0.010, 0.014, 0.026);

	// --- the unresolved inside of the grain: a haze the camera falls back through ---
	if (uHaze > 0.001) {
		vec3 dir = vec3(cos(th), sin(th), 0.0);
		float n = fbm(dir * 1.5 + vec3(0.0, 0.0, lp * 0.8 + uTime * 0.02));
		float n2 = fbm(dir * 5.5 + vec3(3.1, 1.7, lp * 2.4));
		float core = exp(-r * r * 2.6);
		vec3 hz = vec3(0.07, 0.12, 0.20) * (0.35 + 1.3 * n) * (0.5 + core);
		hz += vec3(0.70, 0.86, 1.0) * pow(n2, 5.0) * 2.2 * (0.3 + core);
		hz += AMBER * core * uHazeWarm * (0.35 + 1.1 * n);
		hz += vec3(1.0, 0.8, 0.55) * exp(-r * r * 30.0) * uHazeWarm * 0.6;
		col = mix(col, hz, uHaze);
	}

	// --- the framework, repeating: one cell is the pore the page opened in ---
	if (uLat > 0.001) {
		vec3 lat = vec3(0.0);
		float amber = 0.0;
		for (int j = 0; j < 3; j++) {
			float fj = float(j);
			float sc = uCell * (1.0 - 0.36 * fj);
			vec2 g = z / sc + fj * vec2(3.7, 1.9) + uMouse * 0.05 * (1.0 + fj);
			vec4 h = hexCell(g);
			float ed = hexEdge(h.xy);
			float aa = px / sc * 1.5 + 0.012 * fj;
			float w = 0.06;
			float line = 1.0 - smoothstep(w, w + aa, ed);
			float tube = line * (0.45 + 0.55 * (1.0 - pow(clamp(ed / w, 0.0, 1.0), 2.0)));
			float depth = 1.0 / (1.0 + fj * 1.35);
			lat += vec3(0.30, 0.43, 0.60) * tube * depth;
			float hh = h12(h.zw + fj * 13.0);
			if (hh < 0.085) {
				vec2 o = (h22(h.zw) - 0.5) * 0.3;
				float d = length(h.xy - o);
				float rad = 0.13 + 0.10 * h11(hh * 91.0);
				float pulse = 0.75 + 0.25 * sin(uTime * 1.3 + hh * 80.0);
				amber += (smoothstep(rad + aa, rad - aa, d) * 0.9 + exp(-d * d / (rad * rad * 2.2)) * 0.5) * depth * pulse;
			}
		}
		lat *= 0.55 + 0.9 * exp(-r * r * 3.0);
		lat += vec3(0.55, 0.75, 1.0) * exp(-r * r * 60.0) * 0.5;
		col = mix(col, col + lat + AMBER * amber, uLat);
	}

	float m; vec2 q; vec2 uv;

	// --- inside the pore ---
	if (uP0.w > 0.001) {
		vec3 c = plate(uT0, p, uP0, uQ0, 0.018, m, q, uv);
		float warm = smoothstep(0.12, 0.42, c.r - c.b);
		c += c * warm * (0.22 + 0.22 * sin(uTime * 1.1 + uv.x * 11.0));
		float rr = length(q);
		c += vec3(0.55, 0.78, 1.0) * exp(-rr * rr * 420.0) * (0.35 + 0.2 * sin(uTime * 1.7));
		c += vec3(0.30, 0.50, 0.85) * exp(-rr * rr * 14.0) * 0.07 * (1.0 + 0.4 * sin(uTime * 0.6));
		col = mix(col, c, m * uP0.w);
	}

	// --- the street of towers, seen from outside the lit room ---
	if (uFac > 0.001) {
		vec2 pm = z * uMetre;
		pm.y *= uSquash;
		vec3 sky = mix(vec3(0.016, 0.022, 0.040), vec3(0.006, 0.008, 0.016), smoothstep(-0.5, 0.5, p.y));
		vec2 pitch = vec2(3.2, 3.4);
		vec2 wp = pm - vec2(0.36, 0.34);
		vec2 cell = floor(wp / pitch + 0.5);
		vec2 lq = wp - cell * pitch;
		float tx = floor(cell.x / 15.0 + 0.5);
		float cx = cell.x - tx * 15.0;
		float halfW = tx == 0.0 ? 4.0 : 2.0 + floor(h11(tx * 7.3 + 2.0) * 4.0);
		float top = tx == 0.0 ? 7.0 : floor(h11(tx * 3.1 + 5.0) * 22.0) - 6.0;
		float inT = step(abs(cx), halfW) * step(cell.y, top);
		float aaM = uMetre * px * 1.2;
		float win = 1.0 - smoothstep(-aaM, aaM, sdBox(lq, vec2(0.74, 1.0)));
		bool ours = cell.x == 0.0 && cell.y == 0.0;
		float hsh = h12(cell + 31.0);
		float lit = ours ? 1.0 : step(hsh, 0.27) * (0.3 + 0.7 * h11(hsh * 57.0));
		vec3 wc = h11(hsh * 13.0) < 0.72 ? vec3(1.0, 0.62, 0.26) : vec3(0.62, 0.80, 1.0) * 0.8;
		// a blind drawn part of the way, light falling off toward the sill
		float blind = lq.y > mix(-1.0, 1.0, h11(hsh * 23.0) * 1.6) ? 0.45 : 1.0;
		wc *= blind * (0.75 + 0.25 * (lq.y + 1.0) * 0.5);
		if (ours) {
			// the room: lamp light on a wall, the bench the grain stands on
			float fall = exp(-dot(pm, pm) / 0.5);
			float near = smoothstep(0.08, 1.2, uMetre);
			wc = vec3(1.0, 0.58, 0.22) * (0.07 + 0.42 * fall + 0.30 * exp(-dot(z, z) * 7.0)) * mix(0.5, 1.0, near);
			wc *= 0.85 + 0.3 * vn(vec3(pm * 2.2, 3.0));
			wc *= 1.0 - 0.5 * smoothstep(-0.07, -0.12, pm.y);
			float mull = min(abs(lq.x), abs(lq.y - 0.3));
			wc *= 0.3 + 0.7 * smoothstep(0.012, 0.012 + aaM, mull);
		}
		// dark glass still shows where a window is
		vec3 glass = vec3(0.030, 0.044, 0.078) * (0.8 + 0.6 * h11(hsh * 71.0));
		// windows too small to resolve settle into their average light
		float fine = smoothstep(2.0, 6.0, pitch.x / (uMetre * px));
		float cov = mix(0.22 * lit, win * lit, fine);
		vec3 body = vec3(0.018, 0.026, 0.046) * (1.0 + 0.5 * h11(tx + 9.0));
		body = mix(body, glass, win * fine * (1.0 - lit));
		vec3 fac = mix(sky, mix(body, wc, cov), inT);
		// a line of ground light under the towers
		fac += vec3(1.0, 0.55, 0.2) * 0.10 * exp(-abs(pm.y + 62.0) / 9.0) * smoothstep(8.0, 60.0, uMetre);
		col = mix(col, fac, uFac);
	}

	// --- the grain on its bench ---
	if (uP1.w > 0.001) {
		vec3 c = plate(uT1, p, uP1, uQ1, 0.006, m, q, uv);
		float warm = smoothstep(0.10, 0.40, c.r - c.b);
		c += c * warm * (0.16 + 0.16 * sin(uTime * 0.9 + uv.y * 7.0));
		float rr = length(q - vec2(0.0, -0.02));
		c += AMBER * exp(-rr * rr * 22.0) * 0.06 * (1.0 + 0.5 * sin(uTime * 0.9));
		// light moving on the wet floor
		float floorM = smoothstep(0.80, 0.92, uv.y);
		c *= 1.0 + floorM * 0.35 * (vn(vec3(uv.x * 40.0, uv.y * 90.0, uTime * 0.5)) - 0.5);
		c *= uHot;
		col = mix(col, c, m * uP1.w);
	}

	// --- the city ---
	if (uP2.w > 0.001) {
		vec3 c = plate(uT2, p, uP2, uQ2, 0.008, m, q, uv);
		float road = smoothstep(0.10, 0.36, c.r - c.b) * smoothstep(0.22, 0.6, c.r);
		float d = length(q);
		float wave = pow(0.5 + 0.5 * sin(d * 15.0 - uTime * 1.5), 8.0);
		float run = vn(vec3(uv * vec2(70.0, 40.0), uTime * 0.7));
		c += c * road * (0.75 * wave + 0.5 * (run - 0.35));
		c += AMBER * road * wave * 0.10;
		float cool = smoothstep(0.05, 0.25, c.b - c.r) * smoothstep(0.35, 0.8, c.b);
		c += c * cool * 0.35 * sin(uTime * 0.8 + uv.x * 23.0 + uv.y * 17.0);
		c += vec3(1.0, 0.72, 0.4) * exp(-d * d * 500.0) * 0.25 * (1.0 + 0.3 * sin(uTime * 1.3));
		col = mix(col, c, m * uP2.w);
	}

	// --- one light in the dark: what the grain is from across the room ---
	if (uEmber > 0.001) {
		float d = length(p - uP1.xy);
		float fl = 0.88 + 0.12 * sin(uTime * 2.3) * sin(uTime * 0.7);
		vec3 e = vec3(1.0, 0.86, 0.66) * exp(-d * d / (px * px * 5.0));
		e += AMBER * exp(-d * d / (px * px * 160.0)) * 0.55;
		e += AMBER * 0.012 / (0.012 + d * d * 90.0) * 0.30;
		col += e * uEmber * fl;
	}

	// --- dust in the air at every scale; it falls toward the centre as the view widens ---
	{
		vec3 dust = vec3(0.0);
		for (int j = 0; j < 3; j++) {
			float fj = float(j);
			float ph = fract(-uS * 0.85 + fj / 3.0);
			float sc = 0.045 * exp2(ph * 3.6);
			vec2 g = z / sc + fj * 17.3 + vec2(uTime * 0.012, uTime * 0.007) / sc * 0.2 + uMouse * 0.04;
			vec2 id = floor(g);
			vec2 f = fract(g) - 0.5;
			float hh = h12(id + fj * 5.0);
			vec2 o = (h22(id + 3.0) - 0.5) * 0.7;
			float dd = length(f - o);
			float sz = 0.025 + 0.05 * h11(hh * 31.0);
			float spark = smoothstep(sz, sz * 0.2, dd) * step(0.62, hh);
			float tw = 0.55 + 0.45 * sin(uTime * (0.6 + hh * 1.7) + hh * 40.0);
			dust += mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.72, 0.42), step(0.9, hh)) * spark * sin(3.14159 * ph) * tw / (1.0 + sc * 9.0);
		}
		col += dust * 0.30 * (1.0 - 0.7 * uP2.w);
	}

	// --- the faster the pull-back, the longer the light streaks toward the centre ---
	float v = clamp(abs(uVel) * 0.22, 0.0, 1.0);
	if (v > 0.01) {
		float st = vn(vec3(cos(th) * 22.0, sin(th) * 22.0, lp * 0.6));
		st = pow(st, 5.0) * smoothstep(0.08, 0.7, r);
		col += vec3(0.75, 0.86, 1.0) * st * v * 0.9;
		col *= 1.0 + v * 0.25 * exp(-r * r * 6.0);
	}

	// --- room for the words, the edge of the lens ---
	float tall = step(uRes.x, uRes.y);
	float low = smoothstep(0.12 + 0.14 * tall, -0.5 + 0.2 * tall, p.y);
	col *= mix(1.0, 0.24, low * sqrt(low));
	col *= mix(1.0, 0.62, smoothstep(0.30, 0.5, p.y));
	col *= 1.0 - 0.35 * smoothstep(0.45, 1.1, length(p * vec2(0.8, 1.0)));
	col *= 1.0 - 0.66 * uDim;
	col = col / (1.0 + 0.12 * col);
	col += (h12(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
	outColor = vec4(col, 1.0);
}
`;
