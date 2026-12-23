// The six tools, each acted by the same heap of dots. A scene says where dot (a, b) of the heap stands at `t` seconds,
// in one small world that all six share: x to the right, y up, z toward the reader, the picture's shorter side from
// -1 to 1, dark water lying at y = FLOOR. (a, b) lie evenly over the unit square (a golden lattice), and `a` runs with
// x in every scene: when one becomes another, neighbours fly together.
//
//     Dot name(float a, float b, vec3 r, float t)
//
// Colours: amber is heat and what really happened, blue is cold and what is forecast, white is what is known for sure.

export type SceneId = 'TMHP' | 'DeepTimeSeries' | 'enex-analysis-engine' | 'reference-validator' | 'PPTL' | 'ceit';

export type Scene = {
	/** its function's name in the GLSL */
	fn: string;
	glsl: string;
	/** the moment that stands for the whole, for a reader who asked for less motion (s) */
	rest: number;
	/** where cold hangs in the air behind it, and warmth: x, y, reach, strength */
	chill: readonly [number, number, number, number];
	glow: readonly [number, number, number, number];
};

/** How the plan of `ceit` lies in the world: half its width and depth, how far to the left, how it is tipped open and
 *  turned. (play.ts finds the place under the pointer with the same numbers.) */
export const PLAN = {
	wide: 0.77,
	deep: 0.68,
	left: 0.05,
	open: 0.26,
	turn: -0.13,
	y: -0.29,
	z: 0.05
} as const;

/** what every scene leans on */
export const common = /* glsl */ `
const float PI = 3.14159265, TAU = 6.2831853, FLOOR = -0.62;
const vec3 AMBER = vec3(0.96, 0.66, 0.36), COOL = vec3(0.40, 0.63, 0.86), WHITE = vec3(0.90, 0.93, 0.97), GREY = vec3(0.42, 0.47, 0.53);
/** w: the place; c: its light; a: its size; m: how much of it the water gives back */
struct Dot { vec3 w; vec3 c; float a; float m; };
/** half the picture's width and height in the world's units */
uniform vec2 uBox;
/** where the reader's eye is */
uniform vec3 uCam;
/** 1 in a picture much wider than high (TMHP, DeepTimeSeries and reference-validator have a composition for it) */
uniform float uBand;
float ease(float x) { x = clamp(x, 0.0, 1.0); return x * x * x * (x * (x * 6.0 - 15.0) + 10.0); }
float step2(float a, float b, float x) { return smoothstep(a, b, x); }
float bump(float x, float w) { return exp(-(x * x) / (w * w)); }
/** the light of a temperature (°C): from deep blue through a pale chill to amber and on to white heat */
vec3 heat(float t) {
	vec3 c = mix(vec3(0.21, 0.40, 0.65), vec3(0.45, 0.67, 0.86), step2(-16.0, 12.0, t));
	c = mix(c, vec3(0.93, 0.56, 0.26), step2(14.0, 50.0, t));
	return mix(c, vec3(1.35, 1.02, 0.66), step2(58.0, 92.0, t));
}
vec2 turn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
`;

/** TMHP. Cold wind passes one end of a slanting loop and leaves it colder; the loop's other end dips into water, and the
 *  water round it is warm. The loop's light is the refrigerant's own temperature all the way round, as the model gives
 *  it: cold where it takes the wind's heat, hottest where it has just been pressed, warm in the water, and at once cold
 *  again behind the valve. The night gets colder and milder: the colder, the hotter it is pressed and the less it gives. */
const heatPump = /* glsl */ `
/** outdoor air in, air out, evaporating, into the compressor (°C) */
uniform vec4 uCold;
/** out of the compressor, condensing, into the valve (°C), COP over its best here */
uniform vec4 uWarm;
const float PUMP = 12.0;
vec3 longSide() { return mix(vec3(0.67, -0.52, 0.0), vec3(0.56 * uBox.x, -0.42, 0.10), uBand); }
vec3 shortSide() { return mix(vec3(0.30, 0.29, -0.50), vec3(0.34, 0.42, -0.70), uBand); }
vec3 loopAt(float th, out vec3 along) {
	vec3 l = longSide(), s = shortSide();
	along = normalize(-sin(th) * l + cos(th) * s);
	return cos(th) * l + sin(th) * s;
}
vec3 pumpCentre() { return vec3(0.03 * uBox.x, mix(-0.06, -0.04, uBand), 0.0); }
Dot heatPump(float a, float b, vec3 r, float t) {
	Dot d;
	float k = t / PUMP;
	vec3 centre = pumpCentre(), along;
	float A1 = 0.32, A2 = 0.62;
	if (a < A1) {
		// the wind, in long threads: they close up round the cold end and sink a little when they have passed it
		float s = a / A1, n = 40.0, lane = (floor(b * n) + 0.5) / n, end = centre.x - longSide().x - 0.01;
		float x = mix(-uBox.x - 0.30, end + mix(1.25, 2.3, uBand), s), at = (x - end) * mix(1.0, 0.6, uBand);
		float close = 1.0 - 0.42 * bump(at, 0.34), past = step2(-0.05, 0.25, at);
		float l = lane * 2.0 - 1.0, wave = sin(at * 3.1 - TAU * k * 2.0 + l * 2.2) + 0.5 * sin(at * 6.3 - TAU * k * 3.0 + l * 5.0);
		d.w = vec3(x, 0.40 + l * 0.46 * close + 0.006 * (r.y - 0.5) + 0.036 * wave - 0.16 * past * step2(0.0, 0.9, at), 0.30 * sin(lane * 23.0) * close - 0.30 * at + 0.1);
		float gust = 0.5 + 0.5 * sin(TAU * (at * 0.75 - k * 3.0) + l * 3.4 + 1.7 * sin(l * 4.0));
		float lit = 0.40 + 0.95 * gust * gust;
		lit *= mix(1.0, 0.80, past) * (1.0 - step2(0.45, 1.25, at)) * step2(1.0, 0.70, abs(l) + 0.1 * r.y);
		d.c = mix(mix(heat(uCold.x), vec3(0.72, 0.86, 0.98), 0.45), heat(uCold.y) * vec3(0.62, 0.82, 1.0), past) * lit;
		d.a = 0.60 + 0.18 * gust;
		d.m = 0.35;
		return d;
	}
	if (a < A2) {
		// the loop: a band that turns on itself
		float q = (a - A1) / (A2 - A1), th = PI + TAU * (q - 0.08), v = b * 2.0 - 1.0;
		vec3 p = loopAt(th, along), n0 = normalize(cross(longSide(), shortSide())), side = normalize(cross(along, n0));
		float roll = 0.75 + 0.55 * sin(th * 2.0 + TAU * k) ;
		vec3 across = cos(roll) * n0 + sin(roll) * side, face = cross(along, across);
		d.w = centre + p + across * v * mix(0.098, 0.115, uBand);
		float T = q < 0.30 ? mix(uCold.z, uCold.w, step2(0.06, 0.30, q)) : q < 0.42 ? mix(uCold.w, uWarm.x, step2(0.30, 0.42, q))
			: q < 0.80 ? mix(uWarm.x, mix(uWarm.y, uWarm.z, step2(0.55, 0.80, q)), step2(0.42, 0.52, q)) : mix(uWarm.z, uCold.z, step2(0.80, 0.845, q));
		vec3 eye = normalize(uCam - d.w);
		float sheen = abs(dot(face, eye)), edge = step2(0.80, 0.96, abs(v));
		// broad light going round with the refrigerant
		float go = 0.5 + 0.5 * sin(TAU * (q * 3.0 - k * 4.0));
		d.c = heat(T) * (0.32 + 0.60 * sheen * sheen + 0.42 * edge + 0.46 * go * go);
		// the part that is under the water
		d.c *= mix(0.42, 1.0, step2(FLOOR - 0.03, FLOOR + 0.01, d.w.y));
		d.a = 0.74 + 0.24 * edge;
		d.m = 1.0;
		return d;
	}
	// the water, in rings that go out from where the loop dips in; it is warm near, and cold far off
	float q = (a - A2) / (1.0 - A2);
	vec3 low = centre + loopAt(-0.50, along);
	float warm = mix(0.62, 1.15, uWarm.w);
	if (r.z < 0.16) {
		// its breath, in a few slow curls
		float id = floor(b * 7.0), h = fract(r.x + k * 2.0), s = id * 2.4;
		float curl = 0.14 * h * sin(h * 6.5 + s - TAU * k * 2.0) + (r.y - 0.5) * (0.03 + 0.16 * h);
		d.w = vec3(low.x + 0.30 * sin(s) + curl + 0.10 * h, FLOOR + 0.02 + h * (0.62 + 0.2 * fract(id * 0.37)), low.z + 0.20 * cos(s) + 0.1 * (fract(r.y * 9.0) - 0.5));
		d.c = vec3(0.92, 0.84, 0.76) * 0.62 * step2(0.0, 0.16, h) * pow(1.0 - h, 1.3) * (0.35 + 0.65 * uWarm.w);
		d.a = 0.62 + 0.5 * h;
		d.m = 0.0;
		return d;
	}
	float n = 50.0, ring = floor(q * n), rad = 0.05 + mix(1.9, 2.5, uBand) * pow((ring + 0.5) / n, 1.2), ph = b * TAU + ring * 0.7;
	float beat = rad * 21.0 - TAU * k * 5.0;
	d.w = vec3(low.x + cos(ph) * rad, FLOOR + 0.026 * sin(beat) * exp(-rad * 0.9), low.z + sin(ph) * rad);
	float near = step2(warm, 0.05, rad), slope = 0.5 + 0.5 * cos(beat + sin(ph) * 0.8);
	d.c = mix(vec3(0.16, 0.30, 0.45), mix(heat(40.0), heat(64.0), near * near), step2(0.0, 0.35, near)) * (0.20 + 0.95 * slope * slope) * (0.42 + 0.75 * near);
	d.c *= exp(-rad * 0.55) * 1.2;
	d.a = 0.72 + 0.25 * near;
	d.m = 0.0;
	return d;
}
`;

/** DeepTimeSeries. The days of a building stand one behind the other like ridges. At the front the model draws the next
 *  day in blue before it has happened; then the day comes, in amber, and lies on it; and all step back by one. */
const days = /* glsl */ `
uniform sampler2D uDays;
/** the real and the forecast day at u (0 midnight … 1 midnight), 0…1 */
vec2 oneDay(float day, float u) {
	float x = clamp(u, 0.0, 1.0) * 95.0;
	int i = int(x), j = int(mod(day, 28.0));
	return mix(texelFetch(uDays, ivec2(i, j), 0).rg, texelFetch(uDays, ivec2(min(i + 1, 95), j), 0).rg, fract(x));
}
/** a row: a day, or in a wide picture that day and the two before it */
vec2 dayAt(float day, float u) {
	if (uBand < 0.5) return oneDay(day, u);
	float x = clamp(u, 0.0, 0.9999) * 3.0;
	return oneDay(day - 2.0 + floor(x), fract(x));
}
Dot daysScene(float a, float b, vec3 r, float t) {
	Dot d;
	float DAY = mix(3.2, 4.0, uBand), R = uCell < 3.0 ? 14.0 : 19.0, now = floor(t / DAY), f = t / DAY - now;
	// the front row is drawn with more of the dots: two lines stand in it
	const float FRONT = 0.17;
	float rows = (b - FRONT) / (1.0 - FRONT) * (R - 1.0), row = b < FRONT ? 0.0 : 1.0 + floor(rows), c = b < FRONT ? b / FRONT : fract(rows);
	float back = ease((f - 0.80) / 0.20), deep = row + back;
	float half_ = mix(0.93, 0.92 * uBox.x, uBand), u = a, x = (u * 2.0 - 1.0) * half_;
	float gap = 0.215, z = 0.72 - deep * gap, day = now - row;
	vec2 v = dayAt(day + 280.0, u);
	bool crest = c < 0.42, guess = r.x < 0.44;
	// (wide: first the two days before are drawn)
	float open = mix(-0.05, 0.617, uBand * step2(0.0, 0.18, f));
	float said = mix(open, 1.08, step2(0.16 * uBand, 0.42 + 0.06 * uBand, f)), came = mix(open, 1.08, step2(0.36 + 0.08 * uBand, 0.78, f));
	float lit = 1.0, h = v.x, first = row < 0.5 ? 1.0 : 0.0, blue = 0.0;
	if (first > 0.5) {
		// the front row: first said, then come
		float s = step2(u - 0.02, u + 0.035, said), g = step2(u - 0.02, u + 0.05, came);
		h = guess ? mix(v.y, v.x, g * g) * s : v.x * g;
		blue = guess ? 1.0 - g : 0.0;
		lit = guess ? s : g;
		lit *= 1.0 + 1.3 * (guess ? bump(u - said, 0.03) : bump(u - came, 0.03));
	}
	float amp = mix(0.60, 0.80, uBand), foot = FLOOR + mix(0.06, 0.0, uBand), top = h * amp;
	float down = crest ? 0.0 : pow((c - 0.42) / 0.58, 1.4);
	d.w = vec3(x, foot + top - down * (top + 0.05) + (crest && first > 0.5 ? (r.y - 0.5) * 0.008 : 0.0), z);
	// a ridge hides what stands behind it: the sight line to a dot is held against the rows in front
	float seen = 1.0;
	for (int i = 1; i <= 5; i++) {
		float jr = row - float(i);
		if (jr < 0.0) break;
		float zf = 0.72 - (jr + back) * gap, s = (zf - z) / (uCam.z - z);
		vec3 at = mix(d.w, uCam, s);
		float uf = (at.x / half_ + 1.0) * 0.5;
		if (uf < 0.0 || uf > 1.0) continue;
		float hf = dayAt(now - jr + 280.0, uf).x;
		if (jr < 0.5) hf *= step2(uf - 0.02, uf + 0.05, came);
		seen *= step2(0.004, -0.004, foot + hf * amp - at.y);
	}
	float far = exp(-deep * 0.075) * step2(R, R - 5.0, deep), ends = step2(0.0, 0.12, u) * step2(1.0, 0.88, u);
	float glow = crest ? 1.0 : 0.62 * exp(-down * 2.9) + 0.04;
	vec3 warm = mix(AMBER, vec3(0.50, 0.50, 0.56), step2(1.0, R * 0.9, deep));
	d.c = mix(warm, COOL * 1.45, blue) * glow * lit * far * ends * (0.62 + 0.62 * h);
	d.a = seen * (crest ? 0.84 : 0.66) * step2(0.0, 0.05, lit);
	d.m = row < 1.5 ? 0.7 * step2(0.4, 0.0, deep) : 0.0;
	return d;
}
`;

/** enex-analysis-engine. One amount of energy goes down five steps: electricity, a flame, boiling water, warm water, the
 *  air of a room. Every step holds the same dots in the same room; only the light goes, and it is the exergy that the
 *  engine finds in that energy (eased for the eye: its square root). One hue, thinned to grey. */
const worth = /* glsl */ `
const float STEP = 5.0;
const float[5] WORTH = float[5](1.0, 0.8749, 0.2546, 0.1118, 0.0512);
/** the medium at step s, in a room of radius 1; lum: how the light lies in it */
vec3 medium(int s, float u, float b, vec3 r, float t, out float lum) {
	if (s == 0) {
		// a discharge from pole to pole
		float k = floor(b * 11.0), h = u, j = k * 2.399, belly = sin(PI * h);
		float ang = j + 0.5 * sin(t * 0.9 + k), rad = belly * (0.30 + 0.62 * fract(k * 0.618));
		float way = noise(vec2(h * 6.0 + k * 17.0, t * 1.7)) - 0.5, fine = noise(vec2(h * 27.0 + k * 31.0, t * 3.1)) - 0.5;
		vec3 q = vec3(cos(ang) * rad, h * 2.0 - 1.0, sin(ang) * rad);
		q.xz += belly * (0.62 * vec2(way, noise(vec2(h * 6.0 - k * 9.0, t * 1.5 + 40.0)) - 0.5) + 0.20 * fine);
		lum = r.x < 0.8 ? 1.0 : 0.35;
		if (r.x >= 0.8) q += (r - 0.5) * 0.22;
		return q;
	}
	if (s == 1) {
		// a flame: tongues of different heights that draw to a point and lick
		float id = b < 0.56 ? 0.0 : b < 0.80 ? 1.0 : 2.0, h = fract(u + t * (0.42 + 0.05 * id)), tall = id < 0.5 ? 1.0 : 0.72 - 0.12 * id, side = id < 0.5 ? 0.0 : (id - 1.5) * 0.92;
		float rad = (id < 0.5 ? 0.60 : 0.32) * sin(PI * pow(h, 0.62)) * (1.0 - 0.45 * h), rho = pow(r.y, 0.45), ang = r.x * TAU;
		float lick = h * (0.30 * sin(t * 2.7 - h * 4.4 + id * 1.9) + 0.13 * sin(t * 5.1 - h * 9.5 + id));
		vec3 q = vec3(side * (1.0 - 0.62 * h) + cos(ang) * rho * rad + lick, h * 2.30 * tall - 1.02 + 0.24 * abs(side), sin(ang) * rho * rad);
		lum = mix(1.35, 0.40, step2(0.05, 0.85, h)) * mix(1.05, 0.62, rho) * step2(1.0, 0.80, h) * step2(0.0, 0.05, h);
		return q;
	}
	if (s == 2 || s == 3) {
		// water in the round, boiling or still
		float boil = s == 2 ? 1.0 : 0.0, ang = u * TAU * 5.0 + r.y * 0.3, rho = sqrt(b), top = 0.34;
		float wave = boil * 0.30 * (noise(vec2(cos(ang), sin(ang)) * rho * 3.4 + vec2(t * 2.1, 7.0 - t * 1.3)) - 0.42)
			+ (1.0 - boil) * 0.018 * sin(rho * 15.0 - t * 2.1);
		lum = 1.0;
		if (r.x < 0.44) {
			// the face of it
			lum = 0.85 + (boil > 0.5 ? 2.2 * wave : 0.5 * sin(rho * 15.0 - t * 2.1));
			return vec3(cos(ang) * rho, top + wave, sin(ang) * rho);
		}
		if (boil > 0.5 && r.x < 0.62) {
			// bubbles on their way up
			float id = floor(u * 26.0), up = fract(hash(vec2(id, 3.0)) + t * (0.45 + 0.3 * hash(vec2(id, 5.0))));
			float w = hash(vec2(id, 9.0)) * TAU, far = 0.72 * sqrt(hash(vec2(id, 13.0))), size = 0.05 + 0.07 * up, k = b * TAU;
			lum = 1.5;
			return vec3(cos(w) * far * (0.5 + 0.5 * up) + cos(k) * size, mix(-0.72, top, up) + sin(k) * size, sin(w) * far);
		}
		if (boil > 0.5 && r.x < 0.72) {
			float h = fract(r.z * 3.0 + t * 0.4);
			lum = 0.55 * (1.0 - h);
			return vec3(cos(ang) * rho * 0.7 + 0.12 * sin(h * 5.0 + u * 20.0), top + 0.1 + h * 0.7, sin(ang) * rho * 0.5);
		}
		// its body, a bowl of it
		float deep = pow(r.z, 0.8), wide = sqrt(max(0.0, 1.0 - deep * deep));
		float edge = r.y < 0.45 ? 1.0 : sqrt(r.y);
		lum = 0.62;
		return vec3(cos(ang) * wide * edge, top - deep * 1.18, sin(ang) * wide * edge);
	}
	// the air of a room: everywhere the same
	float y = r.x * 2.0 - 1.0, ang = u * TAU * 3.0 + t * 0.12 + 0.6 * sin(y * 3.0 + t * 0.3), rad = pow(b, 0.36);
	vec3 q = vec3(cos(ang) * sqrt(1.0 - y * y), y, sin(ang) * sqrt(1.0 - y * y)) * rad;
	q += 0.16 * vec3(noise(q.yz * 2.0 + t * 0.20) - 0.5, noise(q.zx * 2.0 - t * 0.17) - 0.5, 0.0);
	lum = 0.9;
	return q;
}
vec3 stepAt(float s) {
	return vec3(mix(-0.68, 0.72, s / 4.0), mix(0.68, -0.20, s / 4.0), 0.0);
}
Dot worthScene(float a, float b, vec3 r, float t) {
	Dot d;
	float n = floor(a * 5.0), u = fract(a * 5.0), run = t / STEP, k = floor(run), f = run - k;
	int s = int(mod(n + k, 5.0));
	// one step at a time, the lowest first: each falls into the place that was just left, so the others stand
	float since = (f - 0.34 - 0.03 * r.y - 0.03 * b) / 0.11, go = s < 4 ? ease(since - 0.82 * float(4 - s)) : 0.5 * ease(since) + 0.5 * ease(since - 4.4);
	float size = 0.265, lum, lum2;
	vec3 q = medium(s, u, b, r, t, lum), at = stepAt(float(s));
	float x = WORTH[s];
	if (r.y < 0.16) {
		// the light each of them throws on the water, long and broken like a lamp's: this is what is lost on the way
		float to = go > 0.5 ? mod(float(s) + 1.0, 5.0) : float(s), have = abs(go - 0.5) * 2.0 * WORTH[int(to)];
		vec3 under = stepAt(to);
		float line = (floor(u * 64.0) + 0.5) / 64.0, z = mix(-1.25, 1.05, line), way = b * 2.0 - 1.0;
		float wave = noise(vec2(line * 31.0 + to * 9.0, t * 0.8)), wide = (0.03 + 0.09 * line) * (0.35 + 1.1 * noise(vec2(line * 57.0 - to * 4.0, t * 1.1 + 9.0)));
		d.w = vec3(under.x + way * wide + (wave - 0.5) * 0.09, FLOOR - 0.02, z);
		d.c = AMBER * 1.2 * have * smoothstep(0.25, 0.65, noise(vec2(line * 41.0 + to * 3.0, t * 0.9 + 4.0))) * step2(0.0, 0.3, line) * step2(1.0, 0.55, line);
		d.a = 0.86;
		d.m = 0.0;
		return d;
	}
	d.w = at + q * size;
	float gone = 1.0;
	if (go > 0.0) {
		if (s < 4) {
			vec3 q2 = medium(s + 1, u, b, r, t, lum2), at2 = stepAt(float(s + 1));
			d.w = mix(d.w, at2 + q2 * size, go);
			float hop = sin(PI * go);
			d.w.y += hop * 0.13;
			d.w.z += hop * (r.x - 0.5) * 0.35;
			x = mix(x, WORTH[s + 1], go);
			lum = mix(lum, lum2, go);
		} else {
			// the last goes out into the night, and new electricity arrives in its place at the top
			vec3 q2 = medium(0, u, b, r, t, lum2);
			bool over = go > 0.5;
			d.w = over ? stepAt(0.0) + q2 * size * (1.0 + 1.2 * (1.0 - go) * 2.0) : d.w + q * size * go * 2.4 + vec3(0.0, go * 0.1, 0.0);
			gone = over ? go * 2.0 - 1.0 : 1.0 - go * 2.0;
			x = over ? 1.0 : x;
			lum = over ? lum2 : lum;
		}
	}
	float e = sqrt(x);
	d.c = mix(GREY, AMBER, e) * (0.14 + 1.14 * e) * lum * gone * (0.82 + 0.35 * q.z);
	// (small, the five would clot: their dots are finer there)
	d.a = (0.70 + 0.16 * r.z) * clamp(uFrame.z / 300.0, 0.62, 1.0);
	d.m = 0.0;
	return d;
}
`;

/** reference-validator. An entry of a bibliography, set in dots; behind it, in blue, the public record of the same paper.
 *  A light goes across and the two close on each other letter by letter. Where they disagree it stops: the wrong figure
 *  burns, its dots move, and it becomes the one on record. Then the next entry. */
const record = /* glsl */ `
/** a dot a texel, even ones ours, odd ones the record's. Ours: its place, and its place on record. The record's: its
 *  place, and 1 where ours is wrong. In the upper half the first paper, in the lower the second. */
uniform sampler2D uType;
/** x of each paper's wrong figure, and half the block's width */
uniform vec3 uSlip;
/** the size of its dots (1 the usual one) */
uniform float uFine;
uniform float uTip;
/** a dot of one paper, f seconds into its turn; its record stands behind it by "behind" */
void entry(int which, int n, bool rec, float f, vec3 behind, vec3 r, out vec3 w, out vec3 c) {
	vec4 q = texelFetch(uType, ivec2(n % 256, n / 256 + which * 128), 0);
	float slip = which == 0 ? uSlip.x : uSlip.y, wide = uSlip.z;
	float beam = f < 3.0 ? mix(-wide - 0.30, slip, ease((f - 0.3) / 1.7)) : mix(slip, wide + 0.5, ease((f - 4.1) / 1.8));
	float past = step2(q.x - 0.03, q.x + 0.07, beam), light = bump(q.x - beam, 0.055) * step2(0.2, 0.5, f) * step2(6.0, 5.6, f);
	float mend = ease((f - 2.9 - 0.5 * r.x) / 0.9), hot = step2(1.7, 2.1, f) * (1.0 - step2(3.6, 4.4, f));
	if (rec) {
		bool differs = q.z > 0.5;
		float meet = differs ? ease((f - 2.7 - 0.4 * r.x) / 0.9) : ease((beam - q.x + 0.06) / 0.17);
		w = mix(vec3(q.xy, 0.0) + behind, vec3(q.xy, 0.004), meet);
		c = mix(COOL * 0.62, differs ? mix(COOL * 1.5, WHITE, step2(4.0, 4.8, f)) : WHITE * 0.92, meet);
		c = mix(c, COOL * 1.7, differs ? hot * (1.0 - meet) : 0.0);
	} else {
		bool wrong = distance(q.xy, q.zw) > 0.0005;
		w = vec3(q.xy, 0.0);
		c = mix(AMBER * 0.86, WHITE * 0.96, past);
		if (wrong) {
			w.xy = mix(q.xy, q.zw, mend);
			w.z += 0.22 * sin(PI * mend) * (0.3 + r.y);
			c = mix(AMBER * 0.86, mix(vec3(1.7, 0.80, 0.30), WHITE * 0.96, step2(3.9, 4.8, f)), max(hot, step2(3.6, 4.4, f)));
		}
	}
	c += light * vec3(0.55, 0.62, 0.70);
}
Dot recordScene(float a, float b, vec3 r, float t) {
	Dot d;
	float PAPER = mix(8.0, 9.6, uBand), run = t / PAPER, k = floor(run), f = (run - k) * PAPER;
	// (a paper has 32768 places in the sheet; what dots there are beyond them double some)
	int n = int(a * (uBand > 0.5 ? uN : min(uN, 32768.0))), beside = uBand > 0.5 ? (n >> 1) & 1 : 0, which = (int(mod(k, 2.0)) + beside) & 1;
	bool rec = (n & 1) == 1;
	// (wide, two of them side by side: the light comes to the second when it has left the first)
	float later = 1.6 * float(beside);
	vec3 behind = vec3(0.16 + 0.24 * float(beside), 0.13, -0.62);
	// (each of the two has half the dots: they share out its places between them)
	n = uBand > 0.5 ? ((n >> 2) << 1) | (n & 1) : n;
	entry(which, n, rec, f - later, behind, r, d.w, d.c);
	float leave = ease((f - PAPER + 1.1 - 0.35 * a - 0.12 * r.x) / 0.62);
	if (leave > 0.0) {
		vec3 w2, c2;
		entry(1 - which, n, rec, 0.0, behind, r, w2, c2);
		d.w = mix(d.w, w2, leave);
		d.w.z += 0.45 * sin(PI * leave) * (0.4 + 0.6 * r.y);
		d.w.y += 0.05 * sin(PI * leave) * sin(a * 9.0);
		d.c = mix(d.c, c2, leave);
	}
	if (uBand > 0.5) d.w.x += (float(beside) - 0.54) * uBox.x * 0.95;
	// it faces the reader, a little from the side
	d.w.xz = turn(d.w.xz, mix(0.20, 0.12, uBand));
	d.w.yz = turn(d.w.yz, -uTip);
	d.w.y -= 0.12;
	d.a = uFine;
	d.m = 0.0;
	return d;
}
`;

/** PPTL. Buildings send their days, each in a colour of its own; at a veil the colour, the name, is taken from them.
 *  Those alike are wound into one strand, those unlike let go, and from the strand comes the forecast (blue) for a
 *  building nobody has seen before, and then its real days (amber) on it. */
const veil = /* glsl */ `
uniform sampler2D uHomes;
const float FLOW = 28.0;
/** a line's height (0…1) at x half-hours into its two weeks */
float homeAt(int row, float x) {
	x = mod(x, 672.0);
	int i = int(x);
	return mix(texelFetch(uHomes, ivec2(i, row), 0).r, texelFetch(uHomes, ivec2((i + 1) % 672, row), 0).r, fract(x));
}
const vec3[8] NAMES = vec3[8](vec3(1.0, 0.62, 0.30), vec3(0.36, 0.72, 0.95), vec3(0.95, 0.44, 0.42), vec3(0.42, 0.82, 0.66),
	vec3(0.72, 0.56, 0.96), vec3(0.94, 0.80, 0.42), vec3(0.50, 0.58, 0.98), vec3(0.92, 0.52, 0.74));
Dot veilScene(float a, float b, vec3 r, float t) {
	Dot d;
	float k = t / FLOW, wide = 1.16, sheet = -0.30 * wide;
	float A1 = 0.44, A2 = 0.63;
	d.m = 0.8;
	if (a < A1) {
		// eight buildings
		float n = b * 8.0, c = fract(n), s = a / A1, x = mix(-wide * 1.15, 0.36 * wide, s);
		int i = int(n);
		bool alike = i % 2 == 0;
		int row = alike ? i / 2 : 4 + i / 2;
		float lane = (float(i) + 0.5) / 8.0 * 2.0 - 1.0, wind = ease((x - sheet - 0.02) / (0.24 * wide - sheet)), past = step2(sheet - 0.02, sheet + 0.05, x);
		float v = homeAt(row, 672.0 * k * 1.0 - (x + wide) * 126.0 + 672.0), high = 0.18 * (1.0 - 0.80 * wind);
		vec3 lay = vec3(x, 0.05 + lane * 0.60, 0.30 * sin(float(i) * 2.4));
		vec3 rope = vec3(x, 0.05 + 0.062 * sin(x * 15.0 + lane * 9.0 - TAU * k * 6.0), 0.062 * cos(x * 15.0 + lane * 9.0 - TAU * k * 6.0));
		vec3 let_go = lay + vec3(0.0, -0.22 * wind + lane * 0.12 * wind, -0.5 * wind);
		d.w = alike ? mix(lay, rope, wind) : let_go;
		float down = c < 0.55 ? 0.0 : pow((c - 0.55) / 0.45, 1.4);
		d.w.y += (v - 0.35) * high + (c < 0.55 ? (c / 0.55 - 0.5) * 0.010 : -down * (v * high + 0.03));
		vec3 own = NAMES[i];
		float lit = c < 0.55 ? 0.92 : 0.30 * exp(-down * 3.0);
		d.c = mix(own, WHITE * (alike ? 0.86 : 0.42 * (1.0 - wind)), past) * lit;
		d.c *= step2(0.0, 0.16, s) * (1.0 + 0.9 * bump(x - sheet, 0.02));
		d.a = 0.74;
	} else if (a < A2) {
		// the veil: fine threads that hang and sway, and light up where a line goes through
		float n = 44.0, th = (a - A1) / (A2 - A1) * n, thread = floor(th), drop = b * 2.0 - 1.0;
		vec2 q = vec2((thread + 0.5) / n * 2.0 - 1.0, drop) * vec2(0.74, 0.88);
		float hang = 0.030 * sin(q.x * 7.0 + TAU * k * 5.0 + q.y * 1.3) + 0.016 * sin(q.x * 17.0 - TAU * k * 7.0);
		d.w = vec3(sheet + hang * (1.0 - drop * 0.7), 0.05 + q.y, q.x);
		float at = (q.y / 0.60 * 0.5 + 0.5) * 8.0, zl = 0.30 * sin(floor(at) * 2.4);
		float hit = abs(q.y) < 0.6 ? bump(length(vec2((fract(at) - 0.5) * 0.15, q.x - zl)), 0.12) : 0.0;
		float fold = 0.5 + 0.5 * cos(q.x * 7.0 + TAU * k * 5.0 + q.y * 1.3);
		d.c = vec3(0.52, 0.66, 0.84) * (0.20 + 0.42 * fold * fold + 1.3 * hit) * step2(1.0, 0.80, abs(drop));
		d.a = 0.60;
	} else {
		// the new building: what the model says, and what then happens
		float s = (a - A2) / (1.0 - A2), x = mix(0.24 * wide, wide * 1.20, s), c = b, open = ease((x - 0.24 * wide) / (0.40 * wide));
		bool real = r.x < 0.55;
		float at = 672.0 * k * 1.0 - (x + wide) * 134.0 + 672.0, v = homeAt(real ? 8 : 9, at), high = 0.60 * open + 0.03;
		float come = step2(0.62 * wide, 0.76 * wide, x);
		float down = c < 0.5 ? 0.0 : pow((c - 0.5) / 0.5, 1.4), foot = mix(0.05, -0.16, open);
		d.w = vec3(x, foot + v * high + (c < 0.5 ? (c - 0.25) * 0.012 : -down * (v * high + 0.05)), 0.02 * (r.y - 0.5));
		float lit = c < 0.5 ? 1.0 : 0.42 * exp(-down * 3.2);
		d.c = (real ? AMBER * come * 1.1 : mix(WHITE * 0.9, COOL * 1.2, step2(0.0, 0.5, open)) * mix(1.0, 0.55, come)) * lit;
		d.a = real ? 0.84 * step2(0.0, 0.05, come) : 0.76;
	}
	// the whole seen from the side of what comes out
	d.w.xz = turn(d.w.xz, 0.42) + vec2(-0.02, -0.15);
	return d;
}
`;

/** ceit. A few sensors stand on dark ground, each a pole as high as its reading; the model spreads the field between
 *  them; and wherever it is asked, a light stands at the right height, though no sensor is there. */
const sensing = /* glsl */ `
uniform sampler2D uField;
uniform sampler2D uPoles;
uniform float uPolesAt[16];
/** where the reader asks (share of length, share of width), and how far the pointer has taken over */
uniform vec3 uAsk;
const float SENSE = 13.0;
float fieldAt(vec2 q, float hour) {
	vec2 g = clamp(q, 0.0, 1.0) * 24.0, i = min(floor(g), 23.0), f = g - i;
	int h0 = int(hour) % 24, h1 = (h0 + 1) % 24;
	ivec4 at = ivec4(i.x * 25.0 + i.y, i.x * 25.0 + i.y + 1.0, (i.x + 1.0) * 25.0 + i.y, (i.x + 1.0) * 25.0 + i.y + 1.0);
	vec4 v = mix(vec4(texelFetch(uField, ivec2(at.x, h0), 0).r, texelFetch(uField, ivec2(at.y, h0), 0).r, texelFetch(uField, ivec2(at.z, h0), 0).r, texelFetch(uField, ivec2(at.w, h0), 0).r),
		vec4(texelFetch(uField, ivec2(at.x, h1), 0).r, texelFetch(uField, ivec2(at.y, h1), 0).r, texelFetch(uField, ivec2(at.z, h1), 0).r, texelFetch(uField, ivec2(at.w, h1), 0).r), fract(hour));
	return mix(mix(v.x, v.y, f.y), mix(v.z, v.w, f.y), f.x);
}
Dot sensingScene(float a, float b, vec3 r, float t) {
	Dot d;
	float f = fract(t / SENSE) * SENSE, hour = 4.0 + f / SENSE * 10.5, spread = step2(0.7, 2.9, f) * step2(SENSE, SENSE - 1.0, f);
	float wide = ${PLAN.wide.toFixed(3)}, long_ = ${PLAN.deep.toFixed(3)}, amp = 0.72;
	vec2 q = vec2(a, b);
	// it goes from place to place and rests at each
	float leg = f / SENSE * 4.0, n = floor(leg);
	vec2 stop0 = vec2(0.06, 0.10), stop1 = vec2(0.30, 0.72), stop2 = vec2(0.76, 0.30), stop3 = vec2(0.74, 0.80);
	vec2 from = n < 1.0 ? stop0 : n < 2.0 ? stop1 : n < 3.0 ? stop2 : stop3, to = n < 1.0 ? stop1 : n < 2.0 ? stop2 : n < 3.0 ? stop3 : stop0;
	vec2 ask = mix(mix(from, to, ease((leg - n - 0.45) / 0.55)), uAsk.xy, uAsk.z);
	d.m = 0.0;
	float up = 0.0;
	if (r.x < 0.20) {
		// the poles
		int i = int(r.y * 8.0);
		vec2 p = vec2(uPolesAt[i * 2], uPolesAt[i * 2 + 1]);
		int h0 = int(hour), h1 = (h0 + 1) % 24;
		float v = mix(texelFetch(uPoles, ivec2(i, h0), 0).r, texelFetch(uPoles, ivec2(i, h1), 0).r, fract(hour)), h = r.z;
		float ph = fract(r.y * 8.0) * TAU, knob = step2(0.90, 0.92, h), rad = mix(0.005, 0.017 * sqrt(fract(b * 13.0)), knob);
		q = p;
		up = mix(v * amp * h / 0.91, v * amp, knob) ;
		d.w = vec3((q.x * 2.0 - 1.0) * wide + cos(ph) * rad, up + knob * sin(ph) * rad, (0.5 - q.y) * 2.0 * long_ - knob * sin(ph) * rad * 0.6);
		d.c = mix(COOL * 1.1, AMBER * 1.15, step2(0.25, 0.70, v)) * mix(0.30 + 0.55 * h, 1.45, knob);
		d.a = 0.80;
	} else if (r.x < 0.245) {
		// the one that is asked
		float v = fieldAt(ask, hour), h = r.z, ph = r.y * TAU, knob = step2(0.80, 0.82, h), rad = mix(0.006, 0.024 * sqrt(fract(b * 13.0)), knob);
		q = ask;
		up = mix(v * amp * h / 0.81, v * amp, knob) + (knob > 0.5 ? sin(ph) * rad : 0.0);
		d.w = vec3((q.x * 2.0 - 1.0) * wide + cos(ph) * rad, up, (0.5 - q.y) * 2.0 * long_ - knob * sin(ph) * rad * 0.6);
		d.c = vec3(1.05, 1.10, 1.16) * mix(0.75, 1.8, knob) * step2(2.2, 3.0, f) * step2(SENSE - 0.6, SENSE - 1.2, f);
		d.a = 0.9 * step2(2.2, 2.3, f);
	} else {
		// the field between them, spreading from the sensors
		float near = 9.0;
		for (int i = 0; i < 8; i++) near = min(near, length((q - vec2(uPolesAt[i * 2], uPolesAt[i * 2 + 1])) * vec2(1.3, 0.9)));
		float v = fieldAt(q, hour), have = ease(spread * 1.5 - near * 1.1);
		up = v * amp * have;
		d.w = vec3((q.x * 2.0 - 1.0) * wide, up, (0.5 - q.y) * 2.0 * long_);
		float line = v * 22.0, on = bump(abs(fract(line) - 0.5) - 0.5, 0.13);
		float ring = length((q - ask) * vec2(wide, long_)), pulse = bump(ring - 0.07 - 0.05 * fract(f * 0.7), 0.012) * (1.0 - fract(f * 0.7)) * step2(2.6, 3.2, f);
		d.c = mix(vec3(0.20, 0.42, 0.66), mix(AMBER, vec3(1.15, 0.86, 0.56), step2(0.6, 1.0, v)), step2(0.25, 0.70, v)) * (0.30 + 0.80 * on * have + 0.24 * v) + pulse * 0.9;
		d.c = mix(vec3(0.09, 0.15, 0.22), d.c, have);
		d.a = 0.72;
	}
	// laid open a little further than the water, so that the plan can be read
	d.w.yz = turn(d.w.yz, ${PLAN.open.toFixed(3)}) + vec2(${PLAN.y.toFixed(3)}, ${PLAN.z.toFixed(3)});
	d.w.xz = turn(d.w.xz, ${PLAN.turn.toFixed(3)}) - vec2(${PLAN.left.toFixed(3)}, 0.0);
	return d;
}
`;

export const scenes: Record<SceneId, Scene> = {
	TMHP: { fn: 'heatPump', glsl: heatPump, rest: 2.4, chill: [-0.55, 0.45, 0.8, 1], glow: [0.42, -0.62, 0.62, 1] },
	DeepTimeSeries: { fn: 'daysScene', glsl: days, rest: 1.7, chill: [0, 0.55, 0.9, 0.7], glow: [0, -0.3, 0.7, 0.45] },
	'enex-analysis-engine': { fn: 'worthScene', glsl: worth, rest: 1.2, chill: [0.6, -0.3, 0.8, 0.5], glow: [-0.55, 0.62, 0.6, 0.7] },
	'reference-validator': { fn: 'recordScene', glsl: record, rest: 2.6, chill: [0.3, 0.35, 0.9, 0.8], glow: [-0.15, 0, 0.5, 0.2] },
	PPTL: { fn: 'veilScene', glsl: veil, rest: 2, chill: [-0.2, 0.2, 0.8, 0.8], glow: [0.75, -0.1, 0.6, 0.4] },
	ceit: { fn: 'sensingScene', glsl: sensing, rest: 4.4, chill: [0.1, 0.35, 0.9, 0.7], glow: [0, -0.35, 0.8, 0.5] }
};
