// The opening frame as a double-skin tower run the way such a facade is run through the year: g5's tower and
// way of drawing its air (open-g5.ts), with its vents worked by the season. `?open=g7` is a clear summer midday
// with the vents open, `?open=g8` a clear winter midday with them shut, `?open=g9` the same tower turning from
// the one to the other and back (open-g7.ts, open-g8.ts, open-g9.ts).
//
// Summer: the blinds are lowered in the gap and catch the sun before it reaches the rooms. The vents at the
// bottom (the louvres over the lobby) and at the top (the louvres under the roof) are open, so the air the
// blinds warm rises through the gap and leaves at the top, taking the sun's heat with it before it reaches the
// inner skin: street air drawn in, rising, turning out into the sky, as g5 draws it.
//
// Winter: the vents are shut (both louvre bands drawn with their blades closed) and the blinds raised, so the sun
// reaches the rooms. The gap's air does not leave: it is warmed by what the two skins take up of the sun and
// stays, a buffer between the rooms and the street that holds back the rooms' heat. It is drawn turning over
// where it is, in loops four storeys tall up the gap; nothing is drawn coming in or going out.
//
// The model (and the depth of the colour): g5's, one-dimensional along the gap's height, per metre of facade,
// each face solved on its own with the sun on it at the hour and day (ASHRAE's clear sky). Open, the flow and
// the temperatures are solved together as in g5. Shut, nothing flows in or out: the gap's air sits at the
// balance of the sun's heat it takes up and what it gives the street through the outer skin and the rooms
// through the inner (the same at every height: the model has no layering of warm air under the shut top). The
// turning over drawn in the shut gap is a picture of the air staying, not a result of the model.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { U, clamp, type Chart, type Reading, type Run } from '../types.js';

// The tower (as g3b and g5): sixteen storeys of gap above the intake, the exhaust band one storey more, 4 m
// each; each face 36 m wide; the gap 0.9 m deep.
const STOREY = 4;
const GAP_H = 16 * STOREY;
const FACE_H = 17 * STOREY;
const FACE_W = 36;
const DEPTH = 0.9;
// The skins (as g3b and g5): the inner a low-e double glazing, the outer a single clear pane, its film on the
// gap's side in series with the street's; the louvre bands and the gratings at each floor.
const U_IN = 1.8;
const FILM_GAP = 3.5;
const FILM_STREET = 20;
const U_OUT = 1 / (1 / FILM_GAP + 1 / FILM_STREET);
const FREE = 0.5;
const CD = 0.6;
const GRATINGS = 16;
const G = 9.81;
const CP = 1006;
const RHO = 1.2;
const LAT = 37.57;
const LON = 126.98;
const RIGHT_AZ = 165;
const LEFT_AZ = 255;

/** Of the sun on a face, what the gap's air takes up. Blinds lowered (summer, as g5): through the outer pane
 *  (0.8), on the blinds (0.5), to the air (0.7). Blinds raised (winter): of the 0.1 the outer pane takes up, the
 *  share its film on the gap's side takes; and of the 0.8 that reaches the inner skin, the 0.25 it takes up,
 *  half of it given to the gap. */
export const BLINDS_DOWN = 0.8 * 0.5 * 0.7;
export const BLINDS_UP = 0.1 * (FILM_GAP / (FILM_GAP + FILM_STREET)) + 0.8 * 0.25 * 0.5;

/** A day of the frame: the date (day of the year), the clock (Korean time, hours), the street's and the rooms'
 *  temperatures, ASHRAE's clear-sky coefficients for the month (A W/m², B, C) and what the gap's air takes up of
 *  the sun (BLINDS_DOWN or BLINDS_UP). */
export type Day = { doy: number; clock: number; street: number; room: number; a: number; b: number; c: number; gain: number };

/** The sun's height and bearing (degrees) at a day and Korean clock time. */
const sunAt = (doy: number, clock: number) => {
	const B = (2 * Math.PI * (doy - 81)) / 364;
	const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
	const solar = clock + (4 * (LON - 135) + eot) / 60;
	const r = Math.PI / 180;
	const dec = 23.45 * Math.sin((2 * Math.PI * (284 + doy)) / 365) * r;
	const h = 15 * (solar - 12) * r;
	const la = LAT * r;
	const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(h));
	const az = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) / r + 180;
	return { alt: alt / r, az };
};
/** The sun on a vertical face (W/m²): the beam at its angle, half the sky's diffuse light, the ground's reflection. */
const onFace = (d: Day, faceAz: number) => {
	const { alt, az } = sunAt(d.doy, d.clock);
	const r = Math.PI / 180;
	const s = Math.sin(alt * r);
	const dni = d.a * Math.exp(-d.b / s);
	const dh = d.c * dni;
	const cos = Math.cos(alt * r) * Math.cos((az - faceAz) * r);
	return dni * Math.max(cos, 0) + 0.5 * dh + 0.2 * (dni * s + dh) * 0.5;
};

/** The temperature the gap's air would come to if it stayed: the balance of the sun's heat q (W/m² to the air)
 *  with the street through the outer skin and the rooms through the inner. */
const balance = (street: number, room: number, q: number) => (U_IN * room + U_OUT * street + q) / (U_IN + U_OUT);

/** One face's gap with its vents open (g5's solution, the rooms at `room`): flow (m/s), the length over which the
 *  air takes up its heat, the air's temperature at the top, its mean up the gap and at any height, and the heat
 *  it carries out (W per metre of facade). */
const open = (street: number, room: number, q: number) => {
	let v = 0.3;
	let lam = 1;
	let top = street;
	let mean = street;
	const eq = balance(street, room, q);
	for (let i = 0; i < 200; i++) {
		const m = RHO * v * DEPTH;
		lam = (m * CP) / (U_IN + U_OUT);
		top = eq + (street - eq) * Math.exp(-GAP_H / lam);
		mean = eq + ((street - eq) * lam * (1 - Math.exp(-GAP_H / lam))) / GAP_H;
		const dp = RHO * G * (((mean - street) / (mean + 273.15)) * GAP_H + ((top - street) / (top + 273.15)) * (FACE_H - GAP_H));
		const k = 2 * (DEPTH / (CD * FREE)) ** 2 + GRATINGS;
		v = 0.5 * v + 0.5 * Math.sqrt(Math.max((2 * dp) / (RHO * k), 1e-6));
	}
	const at = (z: number) => eq + (street - eq) * Math.exp(-z / lam);
	return { v, lam, top, mean, at, carried: RHO * v * DEPTH * CP * (top - street) };
};

/** The air between the skins of both faces together (°C) on a day: with the vents open, what leaves at the top (each
 *  face's counting by how much of it flows); with them shut, what it comes to. */
export const gapAir = (d: Day) => {
	const q = [LEFT_AZ, RIGHT_AZ].map((az) => d.gain * onFace(d, az));
	const [l, r] = q.map((x) => open(d.street, d.room, x));
	return { open: (l.v * l.top + r.v * r.top) / (l.v + r.v), shut: (balance(d.street, d.room, q[0]) + balance(d.street, d.room, q[1])) / 2 };
};

/** The heat (kW) that crosses the inner skin of one face from the rooms outward, its air at `gap` up the whole
 *  gap: negative when the gap is warmer than the rooms and gives them heat. */
const through = (gap: number, room: number) => (U_IN * (room - gap) * GAP_H * FACE_W) / 1000;

/** How much faster than the air the smoke is shown rising (as g5). */
const SHOWN = 12;
/** The shut gap's turning over as shown (m/s): the air in a shut tall gap moves at some tenths of a metre a
 *  second (taken as 0.2), at the same twelve times. */
const LOOP = 0.2 * SHOWN;

/** The air's temperature as colour, as g3b's and g5's: the street's blue-grey to a soft amber (0 the street, 1
 *  the warmest air in either face's gap). */
export const OPEN_DSF_COLD = { l: 0.8, c: 0.05, h: 240 };
export const OPEN_DSF_WARM = { l: 0.83, c: 0.11, h: 62 };
const lab = (k: { l: number; c: number; h: number }) => [k.l, k.c * Math.cos((k.h * Math.PI) / 180), k.c * Math.sin((k.h * Math.PI) / 180)];
const glsl = (k: { l: number; c: number; h: number }) =>
	lab(k)
		.map((x) => x.toFixed(4))
		.join(', ');
const tone = (f: number) => {
	const [c, w] = [lab(OPEN_DSF_COLD), lab(OPEN_DSF_WARM)];
	return `oklab(${c.map((x, i) => (x + (w[i] - x) * f).toFixed(4)).join(' ')})`;
};

// The faces in the wide photograph (g3b's homographies: every photograph here sits on g3c's within a pixel).
const LEFT = [-8.42754, -0.26571, 4.44168, 0.38533, 1.39803, -1.37881, -2.84216, -0.251532, 1];
const RIGHT = [2.79052, 0.00708334, -1.71949, 0.136672, -0.659868, 0.455175, -1.05561, 0.13598, 1];
const mat = (m: number[]) => `mat3(${[0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => m[i].toFixed(6)).join(', ')})`;
const v2 = (v: readonly number[]) => `vec2(${v.map((x) => x.toFixed(3)).join(', ')})`;

/** How the air is drawn on each face (left, right): open, its rise as shown, how far it warms by the top (of the
 *  warmer face's top) and how strongly its lines are laid on; shut, how warm it is (of the warmer face's) and
 *  how strongly. */
type Look = { rise: number[]; reach: number[]; amp: number[]; held: number[]; hamp: number[] };

/** The frame's shader. `two`: it has a second photograph (uAlt), mixed in by uSeason. */
const shaderFor = (k: Look, two: boolean) => `${HEAD}
uniform float uOn; // how far the air's front has come, from the street below the intake (0) to well above the roof (1)
uniform vec2 uLam; // each face's gap height over the length in which its air takes up the heat, open (left, right)
uniform float uShut; // the vents: 0 open … 1 shut
${two ? 'uniform sampler2D uAlt;\nuniform float uSeason; // 0 the first photograph … 1 the second' : ''}
const mat3 LEFT = ${mat(LEFT)};
const mat3 RIGHT = ${mat(RIGHT)};
const float FW = ${FACE_W.toFixed(1)}, FH = ${FACE_H.toFixed(1)}, GAP = ${GAP_H.toFixed(1)}, STOREY = ${STOREY.toFixed(1)};
// open: each face's rise (m/s, as shown), how far it warms by the top of the gap, how strongly its lines are laid on
const vec2 RISE = ${v2(k.rise)};
const vec2 REACH = ${v2(k.reach)};
const vec2 AMP = ${v2(k.amp)};
// shut: each face's air (of the warmer face's), how strongly its lines are laid on, and how fast it turns over
const vec2 HELD = ${v2(k.held)};
const vec2 HAMP = ${v2(k.hamp)};
const float LOOP = ${LOOP.toFixed(3)};
float haloGate(vec2 q) { return 0.0; }
// The photograph at a point (graded), without the film: the frame's sky is clear, its film a still of it.
vec3 photoAt(vec2 q) { return ${two ? 'grade(mix(texture(uBase, q).rgb, texture(uAlt, q).rgb, uSeason))' : 'plate(q, 0.0)'}; }
vec2 onFace(mat3 m, vec2 w) { vec3 f = m * vec3(w, 1.0); return abs(f.z) < 1e-5 ? vec2(-1.0) : f.xy / f.z; }
vec2 facade(vec2 w) {
	vec2 r = onFace(RIGHT, w);
	if (r.x >= 0.0) return vec2(FW + r.x * FW, r.y * FH);
	vec2 l = onFace(LEFT, w);
	return vec2(l.x * FW, l.y * FH);
}
float sideOf(float x) { return step(FW, x); }
float pick(vec2 v, float x) { return mix(v.x, v.y, sideOf(x)); }
float warmed(float z, float x) {
	float lam = pick(uLam, x);
	float k = z >= GAP ? 1.0 : (1.0 - exp(-max(z, 0.0) / GAP * lam)) / (1.0 - exp(-lam));
	return k * pick(REACH, x);
}
float fieldW(float x, float z, float t, float w) {
	float y = z - t * pick(RISE, x);
	float S = 1.4;
	float ci = floor(x / S);
	float s = 0.0;
	for (int j = -1; j <= 1; j++) {
		float c = ci + float(j);
		float h = hash(vec2(c, 7.0));
		float cx = (c + 0.5) * S + (h - 0.5) * 0.6 + 0.18 * sin(z * 0.11 + h * 6.28 + t * 0.15) + 0.15 * sin(z * 0.27 + h * 13.0);
		float u = (x - cx) / w;
		float q = fract(y / 10.0 + h * 3.7);
		float pulse = 0.16 + 0.84 * smoothstep(0.45, 0.88, q) * (1.0 - smoothstep(0.88, 0.97, q));
		s = max(s, exp(-u * u) * pulse * (0.7 + 0.3 * h));
	}
	return s;
}
const float LOW = -3.2, IN0 = -8.0;
float spread(float z) { float h = max(LOW - z, 0.0) / (LOW - IN0); return 1.0 + 0.3 * h * h; }
const float OUT = 4.5, TURN = 3.2;
vec2 bend(float z) { float h = max(z - GAP, 0.0) / TURN; float e = exp(-h * h); return vec2(OUT * (1.0 - e), OUT * 2.0 * h * e / TURN); }
vec3 traced(float x, float z, float side) {
	float f = spread(z);
	float d = side * (x - FW) / f;
	float slope = d * 0.6 * max(LOW - z, 0.0) / ((LOW - IN0) * (LOW - IN0));
	return vec3(FW + side * d, sqrt(1.0 + slope * slope) / f, step(0.0, d) * step(d, FW));
}
float corners(float x) { return smoothstep(0.0, 0.6, min(x, 2.0 * FW - x)) * smoothstep(0.0, 0.5, abs(x - FW)); }
float outField(float x, float z, float t, float side, float w) {
	vec2 b = bend(z);
	float y = z - t * (side > 0.0 ? RISE.y : RISE.x);
	float S = 1.4;
	float ci = floor((x - side * b.x) / S);
	float s = 0.0;
	for (int j = -2; j <= 2; j++) {
		float c = ci + float(j);
		float h = hash(vec2(c, 7.0));
		float k = 0.5 + hash(vec2(c, 23.0));
		float cx = (c + 0.5) * S + (h - 0.5) * 0.6 + 0.18 * sin(z * 0.11 + h * 6.28 + t * 0.15) + 0.15 * sin(z * 0.27 + h * 13.0);
		float own = side * (cx - FW);
		if (own < 0.0 || own > FW) continue;
		float u = (x - cx - side * k * b.x) / (w * sqrt(1.0 + k * k * b.y * b.y));
		float q = fract(y / 10.0 + h * 3.7);
		float pulse = 0.16 + 0.84 * smoothstep(0.45, 0.88, q) * (1.0 - smoothstep(0.88, 0.97, q));
		s = max(s, exp(-u * u) * pulse * (0.7 + 0.3 * h) * corners(cx));
	}
	return s;
}
// The shut gap's air turning over where it is: in cells four storeys tall and 2.4 m wide, each a loop, up one
// side and down the other, joined by a half circle at its top and its bottom; neighbouring cells turn the other
// way, as cells of air turning side by side do. The brighter stretches are carried round each loop at its shown
// speed. Returns how strongly a point is on a line, and 1 where that line goes down.
const float CELL = 4.0 * STOREY, R = 0.75, Z0 = 1.2, Z1 = CELL - 1.2, PI = 3.14159265;
vec2 loops(float x, float z, float t, float w) {
	float S2 = 2.4;
	float row = floor(clamp(z, 0.0, GAP - 0.01) / CELL);
	float zl = z - row * CELL;
	float ci = floor(x / S2);
	float L = Z1 - Z0;
	float T = 2.0 * L + 2.0 * PI * R;
	float n = max(1.0, floor(T / 10.0 + 0.5));
	vec2 best = vec2(0.0);
	for (int j = -1; j <= 1; j++) {
		float c = ci + float(j);
		float h = hash(vec2(c, 11.0 + row));
		float zz = clamp(zl, Z0, Z1);
		float xm = (c + 0.5) * S2 + (h - 0.5) * 0.3 + 0.12 * sin(zz * 0.21 + h * 6.28 + t * 0.15);
		// the way this cell turns: up its left side, or (every other cell, across and up) its right
		float turn = mod(c + row, 2.0) < 0.5 ? 1.0 : -1.0;
		float dx = (x - xm) * turn;
		// (the half circles fainter than the runs up and down: the air turns over, it is not drawn as an arch)
		float d, a, down, arc = 1.0;
		if (zl > Z1) {
			vec2 v = vec2(dx, zl - Z1);
			d = abs(length(v) - R);
			arc = 0.5;
			a = L + R * (PI - atan(v.y, v.x));
			down = step(0.0, dx);
		} else if (zl < Z0) {
			vec2 v = vec2(dx, zl - Z0);
			d = abs(length(v) - R);
			arc = 0.5;
			a = 2.0 * L + PI * R - R * atan(v.y, v.x);
			down = step(0.0, dx);
		} else {
			float dl = abs(dx + R), dr = abs(dx - R);
			down = step(dr, dl);
			d = min(dl, dr);
			a = down > 0.5 ? L + PI * R + (Z1 - zl) : zl - Z0;
		}
		float u = d / w;
		float q = fract((a - t * LOOP) / (T / n) + h * 3.7);
		float pulse = 0.3 + 0.7 * smoothstep(0.4, 0.86, q) * (1.0 - smoothstep(0.86, 0.97, q));
		float s = exp(-u * u) * pulse * (0.75 + 0.25 * h) * arc;
		if (s > best.x) best = vec2(s, down);
	}
	return best;
}
// The louvre bands (the intake over the lobby, the exhaust under the roof) with their blades turned shut: a band
// pixel takes the lightest of the photograph within a blade's height above and below it in the same band, so the
// dark slots between the blades take the blades' colour; a thin shadow marks where each shut blade meets the
// next. \`s\` how far shut (0 the photograph as it is), \`dz\` the metres up the face one pixel spans.
vec3 louvres(vec2 p, vec2 w, vec3 c, float s, float dz) {
	if (s <= 0.001) return c;
	vec2 r = onFace(RIGHT, w);
	vec2 f = r.x >= 0.0 ? r : onFace(LEFT, w);
	float z = f.y * FH;
	if (f.x < 0.0 || f.x > 1.0) return c;
	float lo, hi, pitch;
	if (z > LOW && z < 0.0) { lo = LOW; hi = 0.0; pitch = 0.4; }
	else if (z > GAP && z < FH) { lo = GAP; hi = FH; pitch = 0.8; }
	else return c;
	float reach = 0.6 * pitch;
	float px = reach / max(dz, 1e-4);
	vec3 best = c;
	float bl = lum(c);
	for (int k = -4; k <= 4; k++) {
		float o = float(k) / 4.0;
		float zk = z - o * reach;
		if (zk < lo || zk > hi) continue;
		vec3 q = photoAt(p + vec2(0.0, o * px * uCrop.w / uRes.y));
		float lq = lum(q);
		if (lq > bl) { bl = lq; best = q; }
	}
	// each shut blade a little lighter at its top, where it meets the sky, than at its foot; a shadow line between
	float y = fract((hi - z) / pitch);
	float line = max(0.06, 0.8 * dz);
	float seam = 1.0 - 0.32 * (1.0 - smoothstep(0.0, line / pitch, min(y, 1.0 - y)));
	vec3 shut = best * mix(1.04, 0.9, y) * seam;
	// soft at the band's ends, so it does not cut a hard edge into the photograph
	float edge = smoothstep(0.0, 0.08, f.x) * (1.0 - smoothstep(0.92, 1.0, f.x)) * smoothstep(lo, lo + 0.15, z) * (1.0 - smoothstep(hi - 0.15, hi, z));
	return mix(c, shut, s * edge);
}
const vec3 COLD = vec3(${glsl(OPEN_DSF_COLD)});
const vec3 WARM = vec3(${glsl(OPEN_DSF_WARM)});
vec3 warm(float k) { return labToLin(mix(COLD, WARM, clamp(k, 0.0, 1.0))); }
vec3 against(float k, float bgL) {
	vec3 c = mix(COLD, WARM, clamp(k, 0.0, 1.0));
	float d = smoothstep(0.42, 0.66, bgL);
	c.x = mix(c.x, bgL - 0.3, d);
	c.yz *= 1.0 + 0.3 * d;
	return toLin(lch(c.x, length(c.yz), degrees(atan(c.z, c.y))));
}
float arrive(float z) {
	float P = IN0 + uOn * (FH + 14.0 - IN0);
	float d = (P - z) / 3.0;
	return (1.0 - smoothstep(P - 2.5, P + 0.5, z)) * (1.0 + 0.7 * (1.0 - step(1.0, uOn)) * exp(-d * d));
}
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec2 w = wide(p);
	float t = uTime;
	float on = smoothstep(0.0, 0.25, uRead);
	vec2 m = facade(w);
	float mpp = min(fwidth(m.x), 1.0);
	float dz = fwidth(m.y);
	vec2 r = onFace(RIGHT, w), l = onFace(LEFT, w);
	// the vents close with the reading: before it the photograph is as it was taken
	float sh = uShut;
	vec3 c = louvres(p, w, ${two ? 'photoAt(p)' : 'plate(p, d.b)'}, sh * on, dz);
	vec3 lin = toLin(c);
	float bgL = toLab(c).x;
	if (d.r > 0.003) {
		float front = arrive(m.y);
		float g = abs(fract(m.y / STOREY + 0.5) - 0.5) * STOREY;
		float wl = max(0.12, 1.1 * mpp);
		float lum0 = dot(lin, vec3(0.2126, 0.7152, 0.0722));
		float lay = mix(0.75, 1.3, smoothstep(0.03, 0.35, lum0)) * d.r * front * on * (0.8 + 0.2 * smoothstep(0.05, 0.45, g));
		if (sh < 0.999) {
			float a = m.y > GAP ? outField(m.x, m.y, t, m.x < FW ? -1.0 : 1.0, wl) : fieldW(m.x, m.y, t, wl) * corners(m.x);
			lin = mix(lin, against(warmed(m.y, m.x), bgL), clamp(a * 1.5 * pick(AMP, m.x) * lay * (1.0 - sh), 0.0, 0.9));
		}
		if (sh > 0.001 && m.y < GAP) {
			vec2 lp = loops(m.x, m.y, t, wl);
			// the line going down (along the cold outer skin) cooler than the one going up
			float k = pick(HELD, m.x) * (1.0 - 0.6 * lp.y);
			lin = mix(lin, against(k, bgL), clamp(lp.x * corners(m.x) * 1.5 * pick(HAMP, m.x) * lay * sh, 0.0, 0.9));
		}
	} else if (d.g > 0.003) {
		if (sh < 0.999) {
			float s = 0.0;
			float kk = 0.0;
			for (int i = 0; i < 2; i++) {
				vec2 f = i == 0 ? r : l;
				float z = f.y * FH;
				if (f.x < -0.6 || f.x > 1.6 || z < GAP || z > FH + 14.0) continue;
				float x = i == 0 ? FW + f.x * FW : f.x * FW;
				float h = max(z - FH, 0.0);
				float a = outField(x, z, t, i == 0 ? 1.0 : -1.0, 0.14 + 0.03 * h) * arrive(z) * exp(-h / 4.0) * (i == 1 ? smoothstep(0.3, 0.65, (x + bend(z).x) / FW) : 1.0) * (i == 0 ? AMP.y : AMP.x);
				if (a > s) {
					s = a;
					kk = i == 0 ? REACH.y : REACH.x;
				}
			}
			lin = mix(lin, warm(kk), clamp(s * 0.9 * d.g * on * (1.0 - sh), 0.0, 0.8));
		}
	} else if (sh < 0.999) {
		float s = 0.0;
		for (int i = 0; i < 2; i++) {
			vec2 f = i == 0 ? r : l;
			float z = f.y * FH;
			if (f.x < -0.6 || f.x > 1.6 || z < IN0 || z > 0.3) continue;
			float x = i == 0 ? FW + f.x * FW : f.x * FW;
			vec3 tr = traced(x, z, i == 0 ? 1.0 : -1.0);
			float a = fieldW(tr.x, z, t, max(0.12, 1.1 * mpp) * tr.y);
			a = mix(a * a, a, smoothstep(LOW - 1.0, LOW, z)) * smoothstep(IN0, 0.5 * (IN0 + LOW), z);
			s = max(s, a * tr.z * corners(tr.x) * arrive(z) * (i == 0 ? AMP.y : AMP.x));
		}
		lin = mix(lin, warm(0.0), clamp(s * 2.0 * on * (1.0 - 0.85 * d.b) * (1.0 - sh), 0.0, 0.8));
	}
	o = vec4(finish(grain(under(toSrgb(lin), p), d.r), p), 1.0);
}`;

const say = {
	summer: { en: 'Summer: vents open, heat carried out', ko: '여름, 벤트를 열어 햇볕의 열을 실어 낸다' },
	winter: { en: 'Winter: vents shut, the gap kept warm', ko: '겨울, 벤트를 닫아 공기층을 데워 둔다' },
	sunlit: { en: 'Gap air, south face', ko: '남쪽 면의 공기층' },
	sun: { en: 'Sun on the glass', ko: '유리에 닿는 햇볕' },
	vented: { en: 'Heat carried out at the top', ko: '꼭대기로 실어 낸 열' },
	street: { en: 'Street', ko: '길거리' },
	ends: { en: ['Intake', 'Outlet'], ko: ['흡기구', '배기구'] },
	gap: { en: 'Gap, west · south', ko: '공기층, 서쪽 · 남쪽 면' },
	outIn: { en: 'Street · rooms', ko: '바깥 · 실내' },
	held: { en: 'Loss cut vs one skin', ko: '한 겹보다 막은 열손실' },
	words: { en: ['Street', 'Gap', 'Rooms'], ko: ['바깥', '공기층', '실내'] }
};

const BEAT = 0.1;
const COME = 2.2;
/** Units in the panel's columns, a space before them that the column keeps. */
const UNIT = { c: '\u00a0°C', kw: '\u00a0kW' };
const n1 = (x: number) => x.toFixed(1);
const n0 = (x: number) => `${Math.round(x)}`;

/** The tower with its vents open on a day (blinds lowered): each face's gap solved open. */
const summerOf = (day: Day) => {
	const qL = onFace(day, LEFT_AZ);
	const qR = onFace(day, RIGHT_AZ);
	const L = open(day.street, day.room, day.gain * qL);
	const R = open(day.street, day.room, day.gain * qR);
	const sunny = R.top >= L.top ? R : L;
	const sun = R.top >= L.top ? qR : qL;
	const span = sunny.top - day.street;
	const most = Math.max(L.carried, R.carried);
	const carried = ((L.carried + R.carried) * FACE_W) / 1000;
	// what the rooms would take through the inner skin with the vents open, and with them shut on the same day
	const into = -(through(L.mean, day.room) + through(R.mean, day.room));
	const intoShut = -(through(balance(day.street, day.room, day.gain * qL), day.room) + through(balance(day.street, day.room, day.gain * qR), day.room));
	const chart = (lang: Lang): Chart => {
		const lo = day.street - 0.56 * span;
		const hi = sunny.top + 0.2 * span;
		const n = 32;
		const s = (x: number) => (x - lo) / (hi - lo);
		return {
			kind: 'profile',
			air: Array.from({ length: n }, (_, i) => s(sunny.at((GAP_H * i) / (n - 1)))),
			base: s(day.street),
			from: s(day.street),
			to: s(sunny.top),
			scale: Array.from({ length: 6 }, (_, i) => tone(i / 5)),
			ends: say.ends[lang] as [string, string],
			marks: [`${say.street[lang]} ${n1(day.street)}`, `${n1(sunny.top)} °C`],
			keys: ['grad', 'blank', 'fill']
		};
	};
	const CHART = { en: chart('en'), ko: chart('ko') };
	const reading = (lang: Lang): Reading => ({
		title: say.summer[lang],
		rows: [
			[say.sunlit[lang], `${n1(day.street)} → ${n1(sunny.top)} °C`],
			[say.sun[lang], `${Math.round(sun)} W/m²`],
			[say.vented[lang], `${Math.round(carried)} kW`]
		],
		chart: CHART[lang]
	});
	return {
		model: { qL, qR, L, R, carried, into, intoShut },
		lam: [GAP_H / L.lam, GAP_H / R.lam] as [number, number],
		rise: [L.v * SHOWN, R.v * SHOWN],
		reach: [(L.top - day.street) / span, (R.top - day.street) / span],
		amp: [0.4 + 0.6 * (L.carried / most) ** 2, 0.4 + 0.6 * (R.carried / most) ** 2],
		reading
	};
};

/** The tower with its vents shut on a day (blinds raised): each face's gap at its balance. */
const winterOf = (day: Day) => {
	const qL = onFace(day, LEFT_AZ);
	const qR = onFace(day, RIGHT_AZ);
	const tL = balance(day.street, day.room, day.gain * qL);
	const tR = balance(day.street, day.room, day.gain * qR);
	const top = Math.max(tL, tR);
	const span = top - day.street;
	// the rooms' heat lost through the inner skin of both faces: with the inner skin straight on the street (one
	// skin), and behind the shut gap (none where the gap is warmer than the rooms)
	const single = through(day.street, day.room) * 2;
	const kept = Math.max(through(tL, day.room), 0) + Math.max(through(tR, day.room), 0);
	const held = single - kept;
	const chart = (lang: Lang): Chart => {
		const lo = day.street - 0.12 * span;
		const hi = Math.max(top, day.room) + 0.12 * span;
		const s = (x: number) => (x - lo) / (hi - lo);
		return {
			kind: 'wall',
			street: s(day.street),
			room: s(day.room),
			gaps: [s(Math.min(tL, tR)), s(top)],
			tones: [tone((Math.min(tL, tR) - day.street) / span), tone(1)],
			scale: Array.from({ length: 6 }, (_, i) => tone(i / 5)),
			words: say.words[lang] as [string, string, string]
		};
	};
	const CHART = { en: chart('en'), ko: chart('ko') };
	const reading = (lang: Lang): Reading => ({
		title: say.winter[lang],
		rows: [
			// whole degrees, each with its unit (the column the third row's kW keeps): the three rows' numbers then
			// share the panel's width with their names; the gap's west (left) face first, as its name says (the chart
			// draws the two by warmth)
			[say.gap[lang], [n0(tL), UNIT.c, '·', n0(tR), UNIT.c]],
			[say.outIn[lang], [n0(day.street), UNIT.c, '·', n0(day.room), UNIT.c]],
			[say.held[lang], [`${Math.round(held)}`, UNIT.kw, '·', `${Math.round((100 * held) / single)}`, '%']]
		],
		chart: CHART[lang]
	});
	const most = Math.max(tL, tR) - day.street;
	return {
		model: { qL, qR, tL, tR, single, kept, held, gives: -(Math.min(through(tL, day.room), 0) + Math.min(through(tR, day.room), 0)) },
		held: [(tL - day.street) / span, (tR - day.street) / span],
		hamp: [0.4 + 0.6 * ((tL - day.street) / most) ** 2, 0.4 + 0.6 * ((tR - day.street) / most) ** 2],
		reading
	};
};

/** A frame of the tower: summer's day (vents open), winter's (vents shut), and how it is run: 'open', 'shut', or
 *  'year' (from the one to the other and back). The model is worked out when the frame is made; its shader the
 *  first time it is asked for. */
export const dsfFrame = (summer: Day, winter: Day, run: 'open' | 'shut' | 'year', stem: string) => {
	const S = summerOf(summer);
	const W = winterOf(winter);
	const two = run === 'year';
	let shader = '';
	return {
		model: { summer: S.model, winter: W.model },
		scene: {
			get frag() {
				return (shader ||= shaderFor({ rise: S.rise, reach: S.reach, amp: S.amp, held: W.held, hamp: W.hamp }, two));
			},
			more: (two ? { uAlt: 'w.webp' } : {}) as Record<string, string>,
			own: {
				stem,
				focus: [0.75, 0.5] as [number, number],
				upright: [0.313, 0, 0.61, 0.96] as [number, number, number, number],
				ink: OPEN_DSF_WARM,
				film: { box: [0.12, 0.2, 0.8, 0.8], matte: 0 }
			},
			create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
				const u = U(gl, prog);
				gl.uniform2f(u('uLam'), S.lam[0], S.lam[1]);
				let t0 = -1;
				let shut = run === 'shut' ? 1 : 0;
				return {
					frame(t, dt) {
						if (t0 < 0) t0 = t;
						gl.uniform1f(u('uOn'), dt === 0 || shown ? 1 : clamp((t - t0 - BEAT) / COME));
						if (two) {
							// a year in eighteen seconds: summer, the photograph turning to winter and the vents shutting,
							// winter, and back; a frame held still (motion reduced) stays in summer
							const y = dt === 0 ? 0 : (t - t0) % YEAR;
							const season = ease(6, 9, y) - ease(15, 18, y);
							shut = ease(6.6, 8.6, y) - ease(15.4, 17.4, y);
							gl.uniform1f(u('uSeason'), season);
						}
						gl.uniform1f(u('uShut'), shut);
					},
					reading(lang: Lang): Reading {
						return shut >= 0.5 ? W.reading(lang) : S.reading(lang);
					},
					// g9's still is its summer: while the context is lost the panel goes back to summer with the
					// still, and a frame held still (motion reduced, in summer) is described as the still is
					...(two ? { blankWhenLost: true, heldAsStill: true } : {})
				};
			}
		}
	};
};

/** The length of g9's year (s). */
const YEAR = 18;
const ease = (a: number, b: number, x: number) => {
	const k = clamp((x - a) / (b - a));
	return k * k * (3 - 2 * k);
};

// A clear summer midday: 21 July at 12:40, the sun due south and 73° up (Seoul); the street at 31 °C (a clear
// day in late July), the rooms held at 26 °C; July's clear-sky coefficients; the blinds lowered.
export const SUMMER_DAY: Day = { doy: 202, clock: 12 + 40 / 60, street: 31, room: 26, a: 1085, b: 0.207, c: 0.136, gain: BLINDS_DOWN };
// A clear winter midday as g5's: 21 December at 12:32, the sun due south and 29° up; the street at 2 °C, the rooms
// held at 22 °C; December's coefficients; the blinds raised.
export const WINTER_DAY: Day = { doy: 355, clock: 12 + 32 / 60, street: 2, room: 22, a: 1233, b: 0.142, c: 0.057, gain: BLINDS_UP };
