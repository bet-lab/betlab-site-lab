// The double-skin tower through the year (open-g10.ts) with its summer's air drawn as air that is being warmed and is on its
// way out (`?open=g11`): the same tower, days and model.
//
// Its colour is its temperature: the street's 31 °C is a cool white, and it turns cream, then the amber the panel writes its
// 37 °C in, as the model warms it on its way up; over the roof the sky takes that warmth back. It has a direction: every mote of
// it has a head and a tail, and the higher it is the faster it goes and the longer it is drawn. And it has a beginning and an end
// that can be seen: it is drawn in off the street to the louvres over the lobby, and it goes on past the louvres under the roof,
// up into the sky, where a light breeze has it.
import { openG10, towerFrag } from './open-g10.js';

const shared = `
// The air's colour at a warmth: 0 the street's … 1 the warmest of the day.
vec3 heat(float k) {
	vec3 a = ok(0.87, 0.080, 236.0), b = ok(0.95, 0.060, 95.0), c = ok(0.90, 0.098, 86.0), e = ok(0.86, 0.128, 76.0);
	return labToLin(k < 0.35 ? mix(a, b, k / 0.35) : k < 0.7 ? mix(b, c, (k - 0.35) / 0.35) : mix(c, e, min((k - 0.7) / 0.3, 1.0)));
}
// How far up its way the air at a height is, in the measure its strokes are moved by: it goes the faster the higher it is.
float way(float z) { return 90.0 * log(1.0 + max(z, -20.0) / 90.0); }
`;

/** Motes: a fine dust of the air itself, each with a short tail, that keeps its lane between the skins and scatters over the roof. */
const motes = `
float flow(float x, float z, float y, float side) {
	const float LANE = 0.62;
	float h = max(z - FH, 0.0), s = 0.0, i0 = floor(x / LANE), low = smoothstep(0.0, GAP, z);
	for (int j = -3; j <= 3; j++) {
		float i = i0 + float(j);
		if (i < 0.0 || i * LANE > FW - 1.4) continue;
		vec2 r = vec2(hash(vec2(i, 3.0 + side * 17.0)), hash(vec2(i * 1.7, 11.0 + side * 17.0)));
		float u = x - (i + 0.5) * LANE - (r.x - 0.5) * (0.30 + 0.20 * h);
		if (abs(u) > 0.9) continue;
		float apart = 8.0 + 5.0 * r.x, q = y / apart + r.y * 9.0, id = floor(q), own = hash(vec2(id, i * 1.3 + side * 5.0));
		float behind = (0.20 + 0.70 * own - q + id) * apart, len = mix(0.5, 2.3, low) * (0.6 + 0.8 * own);
		// (toward the far end of a face, where a window is only a few pixels wide, a mote is drawn wider and fainter)
		float far = smoothstep(9.0, FW, x), wide = 0.15 + 0.11 * fract(own * 13.0) + 0.004 * h + 0.13 * far;
		float mote = exp(-u * u / (wide * wide)) * (behind > 0.0 ? exp(-behind / len) : exp(-behind * behind / (wide * wide * 3.0)));
		s = max(s, mote * (0.45 + 0.55 * fract(own * 7.0)) * (1.0 - 0.35 * far));
	}
	// (and the air they are in: one thin even body, with long swells going up it, that is gone a few metres over the roof)
	float swell = texture(uAir, vec2(x / 46.0 + side * 0.37, y / 74.0)).g;
	return max(s, (0.10 + 0.16 * smoothstep(0.40, 0.75, swell)) * smoothstep(-4.0, 6.0, z) * fall(0.0, 6.0, h));
}
`;

/** On its way in: off the street, up and in between the blades, in the lanes it will rise in. */
const enters = `
float entering(float x, float z, vec3 eye, float t, float side) {
	const float LANE = 1.5, FAR = 9.0;
	float s = 0.0, i0 = floor(x / LANE);
	for (int j = 0; j < 9; j++) {
		float i = i0 - float(j) + 1.0;
		if (i < 0.0 || i * LANE > FW - 2.0) continue;
		vec2 r = vec2(hash(vec2(i, 31.0 + side * 7.0)), hash(vec2(i * 2.3, 41.0 + side * 7.0)));
		float xi = (i + 0.5) * LANE + (r.x - 0.5);
		float k = (xi - eye.x) / (x - eye.x), out_ = eye.y * (1.0 - k), up = eye.z + k * (z - eye.z);
		float d = out_ / FAR;
		if (d < 0.0 || d > 1.0) continue;
		// it comes level off the street and lifts to the louvres
		float at = -0.9 - 2.4 * r.y - 4.6 * pow(d, 1.5);
		float off = (up - at) / (0.10 + 0.10 * d);
		float q = d * FAR / 9.0 + t * 0.62 + r.x * 5.0, f = fract(q);
		float behind = f * 9.0;
		s = max(s, exp(-off * off) * exp(-behind / 2.8) * smoothstep(0.0, 0.03, f) * (1.0 - smoothstep(0.35, 1.0, d)) * (0.45 + 0.55 * r.y));
	}
	return s;
}
`;

const laid = `
	float rise = side > 0.5 ? uUp.y : uUp.x;
	float lag = 6.0 * (hash(vec2(floor(x / 3.5), 9.0 + side)) - 0.5);
	float from = -40.0, to = uCome + lag;
	if (uBoth < 0.5) {
		if (uBack < 0.5) from = (T < 0.02 ? mix(-40.0, -14.0, T / 0.02) : T < 0.10 ? mix(-14.0, 0.0, (T - 0.02) / 0.08) : (T - 0.10) * 330.0) + lag;
		else to = min(to, mix(100.0, -14.0, clamp((T - 0.06) / 0.90, 0.0, 1.0)) + lag);
	}
	float air = (uBoth > 0.5 ? 1.0 - side : 1.0) * smoothstep(from - 2.0, from + 9.0, z) * fall(to - 9.0, to, z) * on;
	if (air > 0.003 && z < FH + 0.6) {
		float a = 0.0, warm = z > 0.0 ? warmed(z, side) : 0.0;
		if (z > -4.6 && on36) {
			a = flow(x, z, way(z) - rise, side) * smoothstep(-4.4, -1.0, z) * smoothstep(-0.2, 0.5, x) * fall(FW - 0.8, FW, x);
			if (z < 0.0 || (z > EXHAUST && z < FH)) a *= mix(0.45, 1.0, fall(0.22, 0.42, lum(sum)));
			else if (z < EXHAUST) a *= smoothstep(0.35, 0.92, d.g) * (1.0 - 0.30 * smoothstep(0.72, 0.84, v));
			// (the glass is a little darker behind it, so that its colour is seen for what it is)
			if (glass) lin *= 1.0 - 0.30 * air * d.g * smoothstep(0.0, 6.0, z);
		}
		vec3 c = heat(warm);
		if (z < 0.6) {
			float e = entering(x, z, eye, uTime, side);
			if (e > a) { a = e; c = heat(0.0); }
		}
		a = clamp(a * d.g * air * 1.25, 0.0, 1.0);
		lin = mix(lin, c, a);
	}
`;

/** Over the roof: what comes out of each face goes on up, spreading and leaning with the breeze, until the sky has it. */
const about = `
	if (!tower && w.y < 0.75 && uBoth < 0.5) {
		for (int k = 0; k < 2; k++) {
			float sd = float(k);
			float X = k == 1 ? r.x * FW : (1.0 - l.x) * FW, Z = (k == 1 ? r.y : l.y) * FH, h = Z - FH;
			if (h < 0.0 || h > 17.0) continue;
			// (one breeze for the whole roof: it takes the air the farther the higher it is, all of it the same way)
			float lean = (k == 1 ? 0.045 : 0.10) * pow(h, 1.5) * (1.0 + 0.10 * sin(uTime * 0.4));
			X += k == 1 ? -lean : lean;
			if (X < -1.0 || X > FW + 1.0) continue;
			float gone = uBack < 0.5 ? smoothstep((T - 0.10) * 330.0 - 2.0, (T - 0.10) * 330.0 + 9.0, Z) : fall(mix(100.0, -14.0, clamp((T - 0.06) / 0.90, 0.0, 1.0)) - 9.0, mix(100.0, -14.0, clamp((T - 0.06) / 0.90, 0.0, 1.0)), Z);
			float a = flow(X, Z, way(Z) - (k == 1 ? uUp.y : uUp.x), sd) * fall(1.0, 16.0, h) * gone * fall(uCome - 9.0, uCome, Z) * on * d.g;
			float warm = (k == 1 ? REACH.y : REACH.x) * (1.0 - 0.75 * smoothstep(0.0, 11.0, h));
			vec3 pale = toLab(toSrgb(heat(warm)));
			lin = mix(lin, labToLin(vec3(max(pale.x, 0.93), pale.yz * 0.8)), clamp(a * 1.1, 0.0, 1.0));
		}
	}
`;

export const openG11 = { ...openG10, frag: towerFrag({ rises: shared + motes, enters, laid, about }) };
