// The double-skin tower through the year (open-g10.ts) with its summer's air drawn as air that is being warmed and is on its
// way out (`?open=g11`): the same tower, days and model.
//
// It is drawn as lines, thin and unbroken from the street to the sky, one behind about every other window: in off the street to
// the louvres over the lobby, up behind the glass, out between the louvres under the roof, away from the face and up into a light
// breeze. Up each line run strokes with an arrow's point, the faster and the farther apart the higher they are. Their colour is the
// air's temperature: the street's 31 °C is white, and it turns cream, then the gold the panel writes its 37 °C in, as the model
// warms it on its way.
import { openG10, towerFrag } from './open-g10.js';

const shared = `
// The air's colour at a warmth: 0 the street's … 1 the warmest of the day.
vec3 heat(float k) {
	vec3 a = ok(0.945, 0.022, 236.0), b = ok(0.945, 0.060, 92.0), c = ok(0.89, 0.118, 82.0), e = ok(0.835, 0.140, 72.0);
	return labToLin(k < 0.35 ? mix(a, b, k / 0.35) : k < 0.7 ? mix(b, c, (k - 0.35) / 0.35) : mix(c, e, min((k - 0.7) / 0.3, 1.0)));
}
// How far up its way the air at a height is, in the measure its streams are moved by: it goes the faster the higher it is.
float way(float z) { return 90.0 * log(1.0 + max(z, -20.0) / 90.0); }
// Between which heights the air is, x along a face, as it first comes and as the seasons turn (t, how far a face has turned): it
// is cut off from below toward winter, and climbs in again toward summer. Every stretch keeps its own time, a little. The glass
// and the sky over it go by the same.
vec2 ends(float x, float side, float t) {
	float lag = 6.0 * (hash(vec2(floor(x / 3.5), 9.0 + side)) - 0.5), from = -40.0, to = uCome + lag;
	if (uBoth < 0.5) {
		if (uBack < 0.5) from = (t < 0.02 ? mix(-40.0, -14.0, t / 0.02) : (t - 0.02) * 900.0 - 14.0) + lag;
		else to = min(to, mix(100.0, -14.0, clamp((t - 0.06) / 0.90, 0.0, 1.0)) + lag);
	}
	return vec2(from, to);
}
float within(vec2 e, float z) { return smoothstep(e.x - 2.0, e.x + 9.0, z) * fall(e.y - 9.0, e.y, z); }
`;

/** The lines the air goes along, one behind about every other window, and what runs up each. */
const lines = `
const float OUT = 63.4; // where, between the louvres under the roof, a line turns out from the face (m)
const int LINES = 8;
// Which window a line goes up behind (the glass is a little wider at the top of the photograph than at its foot).
float behind(float i, float side) { return 2.0 * i + 0.5 + step(0.5, hash(vec2(i * 1.9, 5.0 + side * 13.0))); }
// Where a line is at a height, along the face: up behind its window, then out between the blades, away from the face, and on up,
// each a little differently, all of them in the one light breeze.
float along(float i, float z, float side) {
	float n = behind(i, side), h = max(z - OUT, 0.0); z = min(z, OUT);
	float x = side > 0.5 ? (n + 0.24063 - 0.00035 * z) / (0.43539 + 0.00024 * z) : (n - 0.00684 + 0.00118 * z) / (0.50956 + 0.0004 * z);
	if (h <= 0.0) return x;
	vec2 r = vec2(hash(vec2(i, 3.0 + side * 17.0)), hash(vec2(i * 1.7, 41.0 + side * 17.0)));
	float gone = mix(1.5, 3.3, r.x) * (1.0 - exp(-h * h / (8.0 + 3.4 * h))), drift = mix(0.030, 0.060, r.y) * pow(h, 1.6) * (1.0 + 0.10 * sin(uTime * 0.35 + i));
	return x + (x + 41.0) * gone / 40.0 + (side > 0.5 ? drift : -drift);
}
// Which line is nearest: its number, how far off it is (screen pixels), how many pixels a metre up the face is there.
vec3 nearest(float x, float z, float side, vec2 w) {
	float best = 1e4, own = -1.0;
	for (int j = 0; j < LINES; j++) {
		float d = x - along(float(j), z, side);
		if (abs(d) < abs(best)) { best = d; own = float(j); }
	}
	mat3 m = side > 0.5 ? RIGHT : LEFT;
	vec3 f = m * vec3(w, 1.0);
	vec2 q = f.xy / f.z, per = vec2(uCrop.z * uMap.z / uRes.x, uCrop.w * uMap.w / uRes.y), size = vec2(side > 0.5 ? FW : -FW, FH);
	vec2 px = (m[0].xy - q * m[0].z) / f.z * per.x * size, py = (m[1].xy - q * m[1].z) / f.z * per.y * size;
	float bend = (along(own, z + 0.25, side) - along(own, z - 0.25, side)) / 0.5;
	return vec3(own, abs(best) / length(vec2(px.x - bend * px.y, py.x - bend * py.y)), 1.0 / length(vec2(px.y, py.y)));
}
// How much of a line is there: off pixels from it, y how far along it, m pixels to the metre, warm its air. It is the stronger the
// warmer its air is. The line itself is quiet; up it run strokes, each with a slim point the way it goes and a long tail. (h: how
// far over the roof it is, where it widens and loses its edge.)
float run(float off, float y, float own, float side, float m, float warm, float h) {
	float half_ = max(mix(0.060, 0.098, warm) * m, 0.6) * (1.0 + 0.045 * h), soft = 0.5 + 0.009 * m * h, apart = 27.0;
	float q = y / apart + hash(vec2(own * 1.7, 11.0 + side * 17.0)) * 7.0, id = floor(q);
	float back = (0.95 - q + id) * apart * m, tail = back > 0.0 ? exp(-back / m / 8.0) * smoothstep(0.0, 0.25, q - id) : 0.0;
	float thin = 1.0 - smoothstep(half_ - soft, half_ + soft, off), thick = 1.0 - smoothstep(half_ * (1.0 + tail) - soft, half_ * (1.0 + tail) + soft, off);
	float point = max(1.5 * m, 9.0) * (1.0 + 0.05 * h), wide = back > 0.0 && back < point ? 0.21 * back : -1.0;
	return max(max(mix(0.36, 0.74, warm) * thin, thick * tail * 0.96), 1.0 - smoothstep(wide - soft, wide + soft, off));
}
`;

/** On its way in: off the street, up to the blades, and in. */
const enters = `
float entering(float x, float z, vec3 eye, float rise, float side, float m) {
	const float FAR = 5.4;
	float s = 0.0;
	for (int j = 0; j < LINES; j++) {
		// (it comes from before the building, a little from the corner's side)
		float xi = along(float(j), 0.0, side), den = (x - eye.x) / eye.y - 0.66 * (xi - eye.x) / eye.y, out_ = (x - xi) / den;
		if (den < 0.05 || out_ < 0.0 || out_ > FAR) continue;
		float k = 1.0 - out_ / eye.y, up = eye.z + k * (z - eye.z), ds = 1.0 / den - out_ / (den * eye.y);
		// (up from the street to the louvres, and round up behind the glass)
		float turn = 2.0 * exp(-out_ / 0.7), at = -2.3 + turn - 0.36 * out_ * sqrt(out_), dz = -turn / 0.7 - 0.54 * sqrt(out_);
		float off = abs(up - at) / length(vec2(-ds / eye.y * (z - eye.z) - dz * ds, k)) * m;
		s = max(s, run(off, way(-0.3) - 1.3 * out_ - (2.0 - turn) - rise, float(j), side, m, 0.35, 0.0) * (1.0 - smoothstep(0.5 * FAR, FAR, out_)));
	}
	return s;
}
`;

const laid = `
	float rise = side > 0.5 ? uUp.y : uUp.x;
	vec2 e = ends(x, side, T);
	float to = e.y; // (the winter's air fills in behind it)
	float air = (uBoth > 0.5 ? 1.0 - side : 1.0) * within(e, z) * on;
	if (air > 0.003 && z < FH + 0.6) {
		vec3 n = nearest(x, z, side, w);
		float a = 0.0, warm = z > 0.0 ? warmed(z, side) : 0.0;
		if (z > -0.4 && on36) a = run(n.y, way(z) - rise, n.x, side, n.z, warm, max(z - OUT, 0.0) * 0.5);
		if (glass) {
			// (it is behind the frames and the floors' edges, and what is beside it is a little darker, a blind the most)
			a *= smoothstep(0.35, 0.92, d.g) * (1.0 - 0.5 * smoothstep(0.72, 0.84, v));
			lin *= 1.0 - 0.34 * warm * exp(-n.y * n.y / (0.16 * n.z * n.z)) * air * d.g;
			// (the air itself, by its warmth: thin, and thinner before a blind, for it is not the room's)
			a = max(a, 0.17 * warm * mix(1.0, 0.45, smoothstep(0.30, 0.62, lum(sum))));
			lin *= 1.0 - 0.24 * air * d.g * smoothstep(0.0, 6.0, z);
		}
		vec3 c = heat(warm);
		if (z < 0.6) {
			float comes = entering(x, z, eye, rise, side, n.z);
			if (comes > a) { a = comes; c = heat(0.0); }
		}
		lin = mix(lin, c, clamp(a * d.g * air, 0.0, 1.0));
	}
`;

/** Over the roof: each line goes out from its face and on up, and the sky has it. */
const about = `
	if (!tower && w.y < 0.75 && uBoth < 0.5) {
		for (int k = 0; k < 2; k++) {
			float sd = float(k);
			float X = k == 1 ? r.x * FW : (1.0 - l.x) * FW, Z = (k == 1 ? r.y : l.y) * FH, h = Z - OUT;
			if (h < 0.0 || h > 21.0 || X < -6.0 || X > FW + 12.0) continue;
			vec3 n = nearest(X, Z, sd, w);
			// (shorter where the page's words end beside the roof)
			float far = mix(15.0, 21.0, hash(vec2(n.x * 2.3, 7.0 + sd))) * (k == 1 ? 1.0 : 1.0 - 0.36 * smoothstep(12.0, 26.0, along(n.x, 0.0, sd)));
			vec2 e = ends(along(n.x, 0.0, sd), sd, T);
			float a = run(n.y, way(Z) - (k == 1 ? uUp.y : uUp.x), n.x, sd, n.z, k == 1 ? REACH.y : REACH.x, h) * fall(0.38 * far, far, h) * within(e, Z) * fall(-6.0, 52.0, e.x) * on * d.g;
			// (as the sky takes its warmth back it pales; and it is brighter than behind the glass, for the page darkens the sky
			// here, for its words)
			lin = mix(lin, 1.25 * heat((k == 1 ? REACH.y : REACH.x) * (1.0 - 0.50 * smoothstep(1.0, 0.8 * far, h))), a);
		}
	}
`;

export const openG11 = { ...openG10, frag: towerFrag({ rises: shared + lines, enters, laid, about }) };
