// The opening frame as the double-skin tower through the year, again (`?open=g10`): g9's tower, its two days and
// its model (open-dsf.ts), seen another way.
//
// The season comes to the street first, and the tower answers. The two photographs (a summer noon, a winter noon) stand on
// each other within a pixel, and each point turns in its own time. Toward winter the street cools and its trees turn, each
// its own colour in its own time; then the louvres over the lobby shut one blade after another, and the last of the air
// climbs away and out; behind it the blinds go up, storey by storey from the lowest, each window a little before or after
// its neighbours, and the sun falls into the rooms; the louvres under the roof shut; the leaves come down. Toward summer
// young leaves come out first; then both bands of louvres open, the air climbs in from the street, and the blinds come down
// behind it. The sky changes slowly behind (`-d`, red). The trees before the tower's foot keep the street's time and the
// louvres behind them the tower's: where the branches are bare while the louvres are open, a patch of its own stands there
// (`-s`).
//
// Summer: the air is light, added to what is there. A few fine lines bend in between the blades of the louvres over
// the lobby, placed in depth before the face, and turn up behind them; there they are the foot of a stream, one to
// about every third window, no two the same way apart. Between the two skins the streams rise unbroken from the louvres
// below to those under the roof, about a window wide, wandering and widening as they go, with a long swell going up each;
// the higher, the faster and the brighter. They leave between the blades under the roof and come apart in the sky just
// over it, wide and pale. Beside a stream the blinds behind it are a little darker, so it reads against pale ones. Its
// warmth (the model's, at each height) is told by how bright it is, and by how fast each face's rises; its colour goes
// from a clear white to a pale ivory. It passes behind the mullions, the floors' edges, the trees and the lamps (`-d`,
// green).
//
// Winter: the vents are shut and the blinds are up. The air shut in between the skins is warm, and it stays: pale amber
// climbs slowly behind the sunlit face, turns over under the shut louvres and comes down again, and none of it leaves.
// Where each is strongest it is a third as strong as summer's air; it is all but absent from the face the sun only grazes,
// and it too passes behind the mullions and the floors' edges. Under it lies one even, very pale layer behind the outer
// frames, thicker to the eye the more aslant it is seen, and hardly there on that other face, whose dark glass any light
// would dull. The low sun draws each window on what stands a little way inside its room, cut by the mullions' shadows, and
// these move along the face as the sun goes from east to west. The sun's place and how the held air turns are pictures of
// the state, not results of the model.
//
// The year turns by itself in some twenty-two seconds, and with the page: once the reader has scrolled on from the
// frame it goes on to winter, and back with them. With motion reduced both seasons stand on the one tower: summer
// on its left face, winter on its right, the corner between them.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { U, clamp, noGL, type Chart, type Reading, type Run } from '../types.js';
import { BLINDS_DOWN, BLINDS_UP, OPEN_DSF_WARM, SUMMER_DAY, WINTER_DAY, dsfFrame, gapAir, type Day } from './open-dsf.js';

const STOREY = 4;
const GAP_H = 16 * STOREY;
const FACE_H = 17 * STOREY;
const FACE_W = 36;

const { summer: S, winter: W } = dsfFrame(SUMMER_DAY, WINTER_DAY, 'year', 'own/open-g9').model;
export const openG10Model = { summer: S, winter: W };

/** The faces in the wide photograph (open-dsf.ts's homographies). */
const LEFT = [-8.42754, -0.26571, 4.44168, 0.38533, 1.39803, -1.37881, -2.84216, -0.251532, 1];
const RIGHT = [2.79052, 0.00708334, -1.71949, 0.136672, -0.659868, 0.455175, -1.05561, 0.13598, 1];
const mat = (m: number[]) => `mat3(${[0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => m[i].toFixed(6)).join(', ')})`;
const v2 = (v: readonly number[]) => v.map((x) => x.toFixed(3)).join(', ');

/** The warmest air of the summer day, over the street's: a face's air at a height, 0 the street … 1 the warmest. */
const SPAN = Math.max(S.L.top, S.R.top) - SUMMER_DAY.street;
const reach = [(S.L.top - SUMMER_DAY.street) / SPAN, (S.R.top - SUMMER_DAY.street) / SPAN];
/** Each face's gap height over the length in which its air takes up the heat. */
const lam = [GAP_H / S.L.lam, GAP_H / S.R.lam];
/** How much faster than the air its light is shown rising. */
const SHOWN = 10;
/** How much of the held layer each face shows in winter: the sunlit one's, and the other's by its warmth over the street
 *  and, on glass as dark as it has, a fifth of that. */
const held = [(0.2 * (W.tL - WINTER_DAY.street)) / (W.tR - WINTER_DAY.street), 0.62];

/** The season comes to the street first, and the tower answers it: its louvres begin to shut once this much of the turn
 *  to winter has gone, and to open once the turn back has come down to this. */
const LATE = 0.3;
const SOON = 0.72;

/** The summer's air: what draws it, and how it is laid on the picture. (One frame can be asked for with another: open-g11.ts.) */
export interface Air {
	/** Its functions: the ones over the gap, and the ones on the way in. */
	rises: string;
	enters: string;
	/** In main(): the air laid on `lin`, given where the point is on the tower. */
	laid: string;
	/** …and on the sky and the street about it, before those are done with. */
	about?: string;
}

const VEIL_AIR: Air = {
	rises: `// Where the streams stand: one to every third window. Along the face (m), how wide, and two numbers of its own.
float apartOn(float side) { return side > 0.5 ? 5.9 : 5.7; }
vec4 streamAt(float i, float side) {
	vec2 h = texture(uAir, vec2(i * 0.173 + side * 0.31, 0.61 + side * 0.31)).rg;
	return vec4((i + 0.5) * apartOn(side) + (h.x - 0.5) * 3.2, 0.80 + 0.45 * h.y, h);
}
// How far up its way the air at a height is, in the measure its light is moved by: it goes the faster the higher it is, and what
// is drawn in it is drawn out longer.
float way(float z) { return 90.0 * log(1.0 + max(z, -20.0) / 90.0); }
// The streams, each about a window wide: a body with three threads twisting in it, that wanders a little as it rises.
// x along the face from the corner (m), z up it, y the height less how far the air has risen; \`spread\` how far a stream
// has spread, \`loose\` how far its threads have come undone. Gives how much light there is, (y) how far its stream runs
// ahead of the others (-1 .. 1), and (z) how near a stream is, a little wider than its light.
vec3 streams(float x, float z, float y, float side, float spread, float loose) {
	float i0 = floor(x / apartOn(side));
	float s = 0.0, ahead = 0.0, most = 0.0;
	for (int j = -1; j <= 1; j++) {
		float i = i0 + float(j);
		if (i < 0.0 || i * apartOn(side) > FW - 3.0) continue;
		vec4 a4 = streamAt(i, side);
		float sway = ((texture(uAir, vec2(i * 0.045 + side * 0.31, y / 190.0)).g - 0.5) * 3.8 + (texture(uAir, vec2(i * 0.21 + 0.5, y / 95.0)).r - 0.5) * 1.6) * smoothstep(-1.0, 24.0, z);
		float u = (x - a4.x - sway) / (a4.y * spread * mix(0.80, 1.45, smoothstep(0.0, 40.0, z)));
		float body = exp(-u * u);
		if (body < 0.004) continue;
		// the stream never breaks off between the louvres below and those above; a long swell goes up it, one to its height
		float b = fract((y + 2.2 * min(u * u, 2.4)) / 44.0 + a4.z * 3.0 + 0.6 * a4.w);
		float breath = 0.58 + 0.56 * b * b * fall(0.86, 1.0, b);
		// three threads, sliding past each other
		float t = 0.0;
		for (int n = 0; n < 3; n++) {
			float k = float(n);
			float c = 1.7 * (texture(uAir, vec2(i * 0.37 + k * 0.29 + side * 0.31, y / (150.0 + 40.0 * k))).r - 0.5) + (k - 1.0) * 0.5;
			float f = (u - c) / 0.21;
			t = max(t, exp(-f * f));
		}
		float a = mix(max(0.26 * body, t * min(body * 1.6, 1.0)), 0.4 * body, loose) * breath * (0.85 + 0.35 * a4.w);
		s = 1.0 - (1.0 - s) * (1.0 - clamp(a, 0.0, 1.0));
		if (body > most) { most = body; ahead = (a4.w + a4.z - 1.0) * 1.6; }
	}
	return vec3(s, ahead, sqrt(most));
}
// Over the roof it is no longer a stream: a thin haze that the sky takes, thicker and thinner along the edge as it comes, and
// gone within a storey and a half.
float lost(float x, float h, float side) {
	vec2 q = vec2(x / 34.0 + side * 0.37 + 0.02 * h, (h * 0.8 - uTime * 2.2) / 40.0);
	float n = 0.65 * texture(uAir, q).g + 0.35 * texture(uAir, q * vec2(2.3, 1.6) + 0.31).r;
	return smoothstep(0.40, 0.74, n) * exp(-h / 2.4) * fall(2.5, 6.5, h);
}`,
	enters: `// The air on its way in: to the foot of each stream, from just before the face, up along it and in between the blades,
// in a few fine lines side by side, faint where they set out, close and bright where they go in; behind the blades each
// turns up and is one of the threads its stream begins with. Before the face they are placed in depth: the eye's ray through
// this point of the face meets the upright plane each line lies in at a distance out from the face and a height.
float intake(float x, float z, vec3 eye, float t, float side) {
	float s = 0.0;
	float i0 = floor(x / apartOn(side));
	for (int j = 0; j < 3; j++) {
		float i = i0 - float(j);
		if (i < 0.0 || i * apartOn(side) > FW - 3.0) continue;
		vec4 a4 = streamAt(i, side);
		for (int n = 0; n < 5; n++) {
			float e = float(n) - 2.0;
			float h = hash(vec2(i * 5.0 + float(n), 7.0 + side));
			float own = hash(vec2(i * 3.0 + float(n), 19.0 + side)); // no two alike: where, how high, how wide, how bright
			// and none stays as it is: each comes and goes, and drifts a little along the face
			vec2 now = texture(uAir, vec2(i * 0.37 + float(n) * 0.19 + side * 0.31, t * 0.022 + own)).rg - 0.5;
			float xi = a4.x + e * 0.42 + (own - 0.5) * 0.36 + now.x * 1.6;
			float into = -0.9 - 0.45 * abs(e) - 1.5 * h, drop = 0.7 + 0.9 * own, wide = 0.8 + 0.7 * own, bright = clamp(0.62 + 0.3 * (h - 0.5) + 2.6 * now.y, 0.12, 1.0);
			// (it turns in a round bend: the last of the way in, 0.13 of it, is taken by the bend)
			float bend = into - drop * 0.047;
			if (z > bend) {
				float cx = mix(xi, a4.x + e * 0.24, smoothstep(into, 5.0, z)) + (xi - eye.x) * 0.44 / (eye.y - 0.44) * exp((bend - z) / 0.45);
				float off = (x - cx) / ((0.07 + 0.028 * (z - bend)) * wide);
				float b = fract((bend - z) * 0.09 + t * 0.5 + a4.z * 5.0 + 0.12 * h);
				float breath = 0.45 + 0.75 * (1.0 - b) * (1.0 - b) * smoothstep(0.0, 0.12, b);
				s = 1.0 - (1.0 - s) * (1.0 - min(exp(-off * off) * breath * bright * mix(0.62, 1.0, smoothstep(-1.5, 0.6, z)) * fall(0.5, 7.0, z), 1.0));
			}
			float k = (xi - eye.x) / (x - eye.x);
			float out_ = eye.y * (1.0 - k), up = eye.z + k * (z - eye.z);
			float d = out_ / 3.4;
			if (d < 0.13 || d > 1.0) continue;
			float slope = 1.5 * drop * sqrt(d);
			float off = (up - (into - drop * d * sqrt(d))) / ((0.06 + 0.10 * d) * wide * sqrt(1.0 + slope * slope * 0.35));
			float b = fract(d * 0.8 + t * 0.5 + a4.z * 5.0 + 0.12 * h);
			// (d falls as the air comes nearer: the head of each breath is at its low end)
			float breath = 0.45 + 0.75 * (1.0 - b) * (1.0 - b) * smoothstep(0.0, 0.12, b);
			s = 1.0 - (1.0 - s) * (1.0 - min(exp(-off * off) * breath * bright * fall(0.45, 1.0, d), 1.0));
		}
	}
	return s;
}`,
	laid: `	// ---- the air
	// Where it has come to, from below, and where the last of it is: toward winter it is cut off at the lower louvres and
	// climbs away within a second or so; toward summer it climbs in again. Every stream keeps its own time, a little.
	float rise = side > 0.5 ? uUp.y : uUp.x;
	float h = max(z - FH, 0.0);
	vec3 st = z > -4.6 && on36 ? streams(x, z, way(z) - rise, side, z < 0.0 ? 0.8 : 1.0 + 0.26 * h, smoothstep(-1.0, 2.5, z - FH)) : vec3(0.0);
	float lag = st.y * 5.0;
	float from = -40.0, to = uCome + lag;
	if (uBoth < 0.5) {
		if (uBack < 0.5) from = (T < 0.02 ? mix(-40.0, -14.0, T / 0.02) : T < 0.10 ? mix(-14.0, 0.0, (T - 0.02) / 0.08) : (T - 0.10) * 330.0) + lag;
		else to = min(to, mix(100.0, -14.0, clamp((T - 0.06) / 0.90, 0.0, 1.0)) + lag);
	}
	float air = (uBoth > 0.5 ? 1.0 - side : 1.0) * smoothstep(from - 2.0, from + 9.0, z) * fall(to - 9.0, to, z) * on;
	if (air > 0.003) {
		float warm = warmed(z, side);
		// (its warmth is told by how bright it is, and by how fast it goes; its colour hardly turns)
		vec3 c = labToLin(mix(ok(0.985, 0.012, 230.0), ok(0.985, 0.024, 92.0), smoothstep(0.2, 1.0, warm) * fall(56.0, EXHAUST, z)));
		float a = 0.0;
		if (z > 0.0) {
			float lead = z - to + 5.0; // the first of it is the brightest
			a = st.x * smoothstep(-0.3, 0.7, x) * fall(FW - 1.6, FW, x) * mix(0.46, 1.0, warm) * mix(0.46, 1.0, side) * (1.0 + 0.7 * exp(-lead * lead / 60.0));
			if (z < 7.0) a = max(a, intake(x, z, eye, uTime, side) * 0.55);
			// out between the blades and just over the roof, spreading and gone within a storey
			// (what is left of each stream runs into one thin haze, so that neither smoke nor a flame stands on the edge of the roof;
			// it thins out toward both ends of the face, or the last stream would be cut off along an upright line in the sky)
			if (z > FH - 1.6) a = mix(min(a, 0.55) * fall(FH - 1.6, FH + 1.6, z), 0.24 * mix(0.55, 1.0, side) * lost(x, h, side) * smoothstep(-0.5, 1.5, x) * fall(FW - 3.0, FW + 1.0, x), smoothstep(FH - 1.0, FH + 1.2, z));
			else if (z > EXHAUST) a = min(a, 0.55) * mix(0.18, 1.0, fall(0.22, 0.42, lum(sum)));
			// (behind the frames, and behind the floors: a good part of it is hidden there)
			if (z < EXHAUST) a *= smoothstep(0.35, 0.92, d.g) * mix(1.0 - 0.38 * smoothstep(0.68, 0.82, v), 1.0, fall(0.0, 1.6, z));
			// warm air bends the light that goes through it: beside a stream the sunlit blinds are a little darker
			if (glass) lin *= 1.0 - (0.10 + 0.14 * side) * st.z * (1.0 - st.x) * air * d.g * smoothstep(0.0, 4.0, z);
		} else {
			if (z > -4.6 && on36) a = st.x * 0.9 * smoothstep(-3.6, -0.4, z) * mix(0.10, 1.0, fall(0.22, 0.42, lum(sum)));
			a = max(a, intake(x, z, eye, uTime, side) * 0.66);
		}
		lin = light(lin, c, clamp(a * d.g * air, 0.0, 0.92));
	}
`
};

export const towerFrag = (air: Air) => `${HEAD}
uniform sampler2D uAlt; // the winter photograph
uniform sampler2D uBare; // a patch of the wide photograph: the open louvres behind the bare branches of the trees before them
uniform sampler2D uAir; // noise that tiles: two smooth fields
uniform float uPass; // the season's wave: 0 all summer … 1 all winter
uniform float uBack; // 1: on the way back to summer
uniform float uBoth; // 1: both seasons at once, the tower's corner between them
uniform float uCome; // how far up the air has come (m), as the frame opens
uniform vec2 uUp; // how far the air has risen on each face (m, left and right)
uniform float uStay; // how long the shut gap's air has stirred (s)
uniform vec2 uSun; // the winter sun: how far its light runs along the face, and falls, for each metre into a room
uniform vec2 uFall; // the leaves in the air: how long they have been falling (s), how many (0..1)
const mat3 LEFT = ${mat(LEFT)};
const mat3 RIGHT = ${mat(RIGHT)};
const float FW = ${FACE_W.toFixed(1)}, FH = ${FACE_H.toFixed(1)}, GAP = ${GAP_H.toFixed(1)};
const float EXHAUST = 62.3; // where the glass ends and the louvres under the roof begin (m)
const vec2 REACH = vec2(${v2(reach)});
const vec2 LAM = vec2(${v2(lam)});
const vec2 HELD = vec2(${v2(held)});
const vec4 BARE = vec4(0.485, 0.8, 0.2625, 0.102222); // where that patch lies: its corner, its size
float haloGate(vec2 q) { return 0.0; }
vec3 ok(float l, float c, float h) { return vec3(l, c * cos(radians(h)), c * sin(radians(h))); }
vec2 onFace(mat3 m, vec2 w) { vec3 f = m * vec3(w, 1.0); return abs(f.z) < 1e-5 ? vec2(-9.0) : f.xy / f.z; }
// Light laid on what is there: it only ever adds, and what is bright already takes less of it.
vec3 light(vec3 b, vec3 c, float a) { return b + max(1.0 - b, 0.0) * c * a; }
// A smooth step down, from 1 at a to 0 at b (a < b).
float fall(float a, float b, float x) { return 1.0 - smoothstep(a, b, x); }
// The facade's own grid, read off the photographs: how many storeys up a point is, how many windows along.
float storeys(float x, float z, float side) {
	vec4 a = side > 0.5 ? vec4(-0.04693, 0.22536, 5.552e-4, -5.105e-6) : vec4(-0.05655, 0.22346, 4.986e-4, -3.49e-6);
	return a.x + z * (a.y + z * (a.z + z * a.w)) + x * (side > 0.5 ? 0.00429 : 0.00491 - 0.00006 * z);
}
float windows(float x, float z, float side) {
	return max(side > 0.5 ? x * (0.43539 + 0.00024 * z) + 0.00035 * z - 0.24063 : x * (0.50956 + 0.0004 * z) - 0.00118 * z + 0.00684, 0.0);
}
// How warm a face's air is at a height (0 the street, 1 the warmest of the day), by the model.
float warmed(float z, float side) {
	float l = mix(LAM.x, LAM.y, side);
	return (1.0 - exp(-clamp(z / GAP, 0.0, 1.0) * l)) / (1.0 - exp(-l)) * mix(REACH.x, REACH.y, side);
}
${air.rises}
// The air shut in through the winter turns over between the two skins and does not get out: it goes up slowly, bends round under
// the shut louvres, comes down beside itself, fainter as the outer glass takes its warmth, and bends up again over the
// lower ones. Every other loop goes the other way round, so two rise side by side and two come down.
float turning(float x, float z, float side) {
	const float APART = 12.0, R = 3.6, PI = 3.14159265;
	float i0 = floor(x / APART), s = 0.0;
	for (int j = -1; j <= 1; j++) {
		float i = i0 + float(j);
		if (i < 0.0 || i > 2.0) continue;
		vec2 h = texture(uAir, vec2(i * 0.211 + side * 0.43, 0.83)).rg;
		float top = EXHAUST - 0.9 - 2.6 * h.y - R, foot = 1.2 + 5.0 * h.x + R, high = top - foot;
		float hung = smoothstep(foot, foot + 9.0, z) * fall(top - 9.0, top, z);
		float u = x - (i + 0.5) * APART - (h.x - 0.5) * 1.6 - (texture(uAir, vec2(i * 0.13 + side * 0.3, z / 130.0 - uStay * 0.010)).r - 0.5) * 3.0 * hung;
		if (mod(i, 2.0) > 0.5) u = -u;
		float dz = z > top ? z - top : min(z - foot, 0.0);
		float turn = dz == 0.0 ? 0.0 : atan(dz, u);
		for (int n = 0; n < 2; n++) {
			float r = R * (0.60 + 0.40 * float(n));
			float off = (dz == 0.0 ? abs(u) : length(vec2(u, dz))) - r;
			float line = 0.62 * exp(-off * off / 0.16) + 0.42 * exp(-off * off / 1.3);
			if (line < 0.01) continue;
			// how far round the loop, from the foot of its rising side
			float along = dz > 0.0 ? high + r * (PI - turn) : dz < 0.0 ? 2.0 * high + r * (PI - turn) : u < 0.0 ? z - foot : 2.0 * high + PI * r - (z - foot);
			float b = fract(along / (2.0 * high + 2.0 * PI * r) * 5.0 - uStay * 0.16 + 0.37 * float(n) + h.y * 3.0);
			float breath = 0.34 + 0.80 * b * b * fall(0.70, 1.0, b);
			s = 1.0 - (1.0 - s) * (1.0 - clamp(line * breath * mix(mix(0.62, 0.30, smoothstep(-r, r, u)), 1.0, smoothstep(foot, top, z)) * (1.0 + 0.4 * smoothstep(top - 3.0, top + 1.5, z)), 0.0, 1.0));
		}
	}
	return s;
}
${air.enters}
// Leaves in the air under the crowns, turning as they come down: gold flecks, so many of them (uFall.y).
vec2 flecks(vec2 w, float size, float seed) {
	vec2 q = w * vec2(1600.0, 900.0) / size;
	vec2 cell = vec2(15.0, 13.0);
	float t = uFall.x;
	q.y -= t * 17.0;
	vec2 id = floor(q / cell);
	vec2 s = vec2(0.0);
	vec2 h = vec2(hash(id + seed), hash(id.yx * 1.7 + seed + 3.1));
	if (h.y * 1.02 < uFall.y * 0.42) {
		float sway = sin(t * (2.0 + 2.0 * h.x) + h.y * 40.0);
		vec2 at = (id + vec2(0.3 + 0.4 * h.x, 0.25 + 0.5 * fract(h.y * 7.0))) * cell + vec2(sway * 2.6, 0.0);
		vec2 v = q - at;
		float a = h.x * 6.28 + sway * 1.4;
		v = mat2(cos(a), -sin(a), sin(a), cos(a)) * v;
		// seen flat, then edge on
		s = vec2(1.0 - smoothstep(0.65, 1.3, length(v / vec2(1.15, 0.28 + 0.45 * abs(sin(t * 3.1 + h.y * 20.0))))), h.x);
		// it came off a crown over it
		vec2 from = (vec2(at.x, at.y + t * 17.0) * size / vec2(1600.0, 900.0) - uMap.xy) / uMap.zw;
		s.x *= max(max(texture(uData, from).b, texture(uData, from - vec2(0.0, 0.03)).b), texture(uData, from - vec2(0.0, 0.06)).b) * step(0.6, w.y);
	}
	return s;
}
// The street's trees, along the wide photograph: whether a ginkgo stands there (1; the others are zelkovas), and how late in
// the autumn that tree turns (0 .. 1).
float upTo(float x, float a, float b) { return smoothstep(a - 0.004, a + 0.004, x) * fall(b - 0.004, b + 0.004, x); }
vec2 treeAt(float x) {
	vec4 g = vec4(upTo(x, 0.258, 0.367), upTo(x, 0.398, 0.444), upTo(x, 0.499, 0.531), upTo(x, 0.738, 0.765));
	float k = min(dot(g, vec4(1.0)), 1.0);
	return vec2(k, mix(0.35 + 0.65 * smoothstep(0.3, 0.7, texture(uAir, vec2(x * 0.9, 0.21)).r), dot(g, vec4(0.0, 0.45, 0.2, 0.6)), k));
}
// How far a point has turned at a time of the season's wave: its place in the order, and how long it takes.
float turned(float P, float order, float soft) {
	float k = clamp((P * 1.001 - clamp(order, 0.0, 1.0 - soft)) / soft, 0.0, 1.0); // nothing is left behind when it has passed
	return k * k * (3.0 - 2.0 * k);
}
// How much of a leaf a point of the summer photograph is.
float green(vec2 p) { vec3 c = texture(uBase, p).rgb; return smoothstep(0.03, 0.09, c.g - max(c.r, c.b)); }
void main() {
	vec2 p = photo();
	p.y = abs(p.y); // (where the page has the picture stand lower, the sky goes on over it)
	vec2 w = wide(p);
	vec3 d = texture(uData, p).rgb;
	float on = smoothstep(0.0, 0.25, uRead);
	vec2 r = onFace(RIGHT, w), l = onFace(LEFT, w);
	float side = step(0.0, r.x);
	// along the face from the corner, and up it (m)
	float x = side > 0.5 ? r.x * FW : (1.0 - l.x) * FW;
	float z = (side > 0.5 ? r.y : l.y) * FH;
	// the eye, from the face's corner: along the face, out from it, up (m)
	vec3 eye = side > 0.5 ? vec3(-41.18, 40.11, -9.02) : vec3(-40.11, 41.18, -9.02);
	bool on36 = x > -0.5 && x < FW + (z < 0.0 || z > EXHAUST ? 1.2 : 0.5); // the louvres run a little past the glass
	bool tower = on36 && z > -5.0 && z < FH + 0.6;
	bool glass = on36 && z > 0.0 && z < EXHAUST;
	// the street trees that stand before the tower's foot turn with the street, not with what stands behind them
	float crown = 0.0, near = 0.0; // a leaf here; one here or close by
	if (tower && z < 11.0) {
		vec2 e = 6.0 / vec2(3840.0, 2160.0) / uMap.zw;
		float round_ = 0.0;
		for (int i = 0; i < 4; i++) {
			vec2 q = vec2(i < 2 ? 1.0 : -1.0, i % 2 == 0 ? 1.0 : -1.0);
			round_ += green(p + q * e) + green(p + vec2(-q.y, q.x) * e * 2.6);
		}
		float g0 = green(p), about = (g0 + round_) / 9.0;
		crown = max(smoothstep(0.05, 0.45, g0) * smoothstep(0.12, 0.3, about), smoothstep(0.45, 0.75, about)) * fall(8.0, 11.0, z);
		near = max(crown, smoothstep(0.0, 0.10, about) * fall(8.0, 11.0, z));
	}
	float leaf = tower && z > 0.0 ? crown * green(p) : tower ? max(d.b, crown) : d.b;
	// (the tips of the crowns, thinner than \`-d\` tells: what is green beside a leaf, and darker than the sky, goes with it, so none is left hanging)
	if (!tower && leaf < 0.5 && uPass > 0.0 && uPass < 1.0 && uBoth < 0.5 && w.y > 0.45) {
		vec2 e = 7.0 / vec2(3200.0, 1800.0) / uMap.zw;
		float by = max(max(texture(uData, p + e).b, texture(uData, p - e).b), max(texture(uData, p + vec2(e.x, -e.y)).b, texture(uData, p + vec2(-e.x, e.y)).b));
		if (by > leaf) {
			vec3 k = toLab(texture(uBase, p).rgb);
			leaf = max(leaf, by * (1.0 - smoothstep(-0.036, -0.018, k.y)) * (1.0 - smoothstep(0.68, 0.76, k.x)));
		}
	}

	// ---- the season at this point
	float P = uPass;
	// Toward winter: the leaves turn; the lower louvres shut, blade by blade; the last of the air is gone up the gap and out,
	// and behind it the blinds go up, the storeys one after another from the lowest, each window in its own time; the louvres
	// under the roof shut on the way, and the leaves come down. Toward summer: young leaves come out, both bands open, and the
	// blinds come down behind the air as it climbs.
	float q = clamp((d.r - 0.60) / 0.34, 0.0, 1.0); // a leaf's turn among the others
	if (leaf > 0.02 && P > 0.0 && P < 1.0 && uBoth < 0.5) {
		// (and by the photograph's own light and dark: the lit ones stay longest)
		vec2 e = 7.0 / vec2(3200.0, 1800.0) / uMap.zw;
		float about = lum(texture(uBase, p + vec2(e.x, 0.0)).rgb) + lum(texture(uBase, p - vec2(e.x, 0.0)).rgb) + lum(texture(uBase, p + vec2(0.0, e.y)).rgb) + lum(texture(uBase, p - vec2(0.0, e.y)).rgb);
		q = clamp(0.10 + 0.80 * q + 0.9 * (lum(texture(uBase, p).rgb) - 0.25 * about), 0.0, 1.0);
	}
	float leafTurn = uBack < 0.5 ? 0.50 + 0.42 * q : 0.58 + 0.28 * q;
	float leafSoft = uBack < 0.5 ? 0.07 : 0.14;
	vec2 pane = vec2(0.0); // the window: how many along, how many up
	float v = 0.0; // and how far up it
	float order = 0.0;
	if (tower) {
		if (glass) {
			float n = storeys(x, z, side);
			pane = vec2(floor(windows(x, z, side)), clamp(floor(n), 0.0, 14.0));
			v = clamp(n - pane.y, 0.0, 1.0);
			float own = hash(vec2(pane.x * 1.7 + side * 31.0, pane.y * 3.1 + 2.0)) - 0.5;
			own = own * 0.17 + (texture(uAir, vec2(x / 110.0 + side * 0.5, 0.37)).r - 0.5) * 0.12;
			order = uBack < 0.5 ? 0.20 + 0.040 * pane.y + own + 0.07 * v : 0.81 - 0.043 * pane.y + own + 0.07 * v;
		} else if (z >= EXHAUST) order = uBack < 0.5 ? 0.41 + 0.022 * (z - EXHAUST) : 0.98 - 0.02 * (z - EXHAUST);
		else order = uBack < 0.5 ? 0.015 + 0.020 * (z + 4.4) : 0.985 - 0.020 * (z + 4.4) - 0.02 * x / FW;
	} else {
		order = mix(d.r, leafTurn, smoothstep(0.02, 0.25, leaf));
		// (a hair's breadth of sky beside the glass is set down in \`-d\` with the tower: it is the sky, and turns with it)
		if (z > 0.0 && z < FH && (x < 0.0 ? x > -4.0 : x < FW + 4.0)) order = mix(order, 0.02 + 0.6316 * w.y, smoothstep(0.055, 0.072, -toLab(texture(uBase, p).rgb).z) * (1.0 - smoothstep(0.02, 0.25, leaf)));
	}
	float soft = tower ? 0.014 : mix(0.30, leafSoft, smoothstep(0.0, 0.25, leaf));
	if (uBoth > 0.5) P = tower ? side : smoothstep(0.0, 1.0, (w.x - 0.62) / mix(0.62, 0.16, smoothstep(0.55, 0.75, w.y)) + 0.5);
	// the tower's own time: it waits for the street's
	float T = uBoth > 0.5 ? P : uBack < 0.5 ? clamp((P - ${LATE.toFixed(2)}) / ${(1 - LATE).toFixed(2)}, 0.0, 1.0) : clamp(P / ${SOON.toFixed(2)}, 0.0, 1.0);
	vec3 sum = texture(uBase, p).rgb;
	vec3 win = texture(uAlt, p).rgb;
	// (the street is as empty in winter as in summer: where only the winter's photograph has people and cars on it, far off, it
	// shows the summer's ground in the winter's light)
	if (w.y > 0.925 && w.y < 0.965) {
		vec2 g = 1.0 - smoothstep(0.72, 1.0, vec2(length((w - vec2(0.2540, 0.9455)) / vec2(0.0125, 0.0150)), length((w - vec2(0.9445, 0.9395)) / vec2(0.0180, 0.0095))));
		win = mix(win, toSrgb(toLin(sum) * mix(vec3(0.43, 0.47, 0.64), vec3(0.24, 0.30, 0.44), step(w.x, 0.5))), max(g.x, g.y));
	}
	float s = turned(tower ? T : P, order, soft);
	// The sky seen through the glass at a face's far end, and beside it, is the sky: it turns with it (but for the ends of
	// the louvres' blades, which stand on it once they are shut and come with the rest of them).
	if (tower && x > 33.0 && z > 11.0) {
		float sky = smoothstep(0.055, 0.072, -toLab(sum).z);
		if (z > EXHAUST - 0.4) sky *= smoothstep(0.095, 0.112, -toLab(win).z);
		s = mix(s, turned(P, 0.02 + 0.6316 * w.y, 0.30), sky * smoothstep(33.0, 34.0, x));
	}
	float bare = tower ? turned(P, leafTurn, leafSoft) : s; // how far the leaf here has gone
	vec3 leafy = sum;
	// A tree turns as one, in its own time: the ginkgos a clear yellow, the zelkovas a tawny brown, over the photograph's own
	// light and dark. It comes back a young leaf's yellow-green.
	if (leaf > 0.02 && uBoth < 0.5) {
		vec2 tree = treeAt(w.x);
		float bough = texture(uAir, w * vec2(9.0, 5.0)).g;
		float gone = (uBack < 0.5 ? smoothstep(0.02, 0.24, P - 0.09 * tree.y - 0.04 * bough) : smoothstep(0.03, 0.50, P)) * smoothstep(0.0, 0.35, leaf);
		if (gone > 0.0) {
			vec3 k = toLab(sum);
			float c = length(k.yz), much = smoothstep(0.012, 0.075, c);
			vec3 to = uBack < 0.5
				? mix(ok(k.x * 1.05 + 0.015, 0.068 * much, 79.0 - 8.0 * bough), ok(k.x * 1.20 + 0.05, 0.112 * much, 98.0 - 6.0 * bough), tree.x)
				: ok(k.x * 1.08 + 0.05, c * 1.02 + 0.012, 121.0 - 6.0 * bough);
			// (the sky between the leaves is no leaf; at their edges, where the two are mixed, it is the winter's in the autumn, so
			// no green is left round a yellow crown)
			float sky = 1.0 - smoothstep(-0.050, -0.022, k.z);
			leafy = toSrgb(clamp(labToLin(mix(k, to, gone * (1.0 - sky))), 0.0, 1.0));
			if (uBack < 0.5) leafy = mix(leafy, win, gone * sky * (1.0 - smoothstep(0.68, 0.76, k.x)));
		}
	}
	vec3 now;
	if (tower) {
		// Before the tower a leaf and what is behind it each keep their own time. Where a leaf has gone before the louvres
		// have shut, or has yet to come when they have opened, the branches stand bare before the open ones.
		vec3 open = sum;
		if (near > 0.0 && bare > 0.0) open = mix(sum, texture(uBare, clamp((w - BARE.xy) / BARE.zw, 0.002, 0.998)).rgb, near * smoothstep(0.0, 0.6, bare));
		now = mix(mix(open, win, s), leafy, crown * (1.0 - bare));
		s *= 1.0 - crown * (1.0 - bare);
	} else now = mix(leafy, win, s);
	vec3 lin = toLin(grade(now));
	if (uFall.y > 0.01 && w.y > 0.66 && !(tower && z > 0.0)) {
		vec2 f = flecks(w, 1.35, 0.0), g = flecks(w, 0.95, 17.0);
		f = f.x > g.x ? f : g;
		// each in the light of where it is
		lin = mix(lin, labToLin(ok(0.52 + 0.14 * f.y + 0.2 * smoothstep(0.0, 0.3, lum(lin)), 0.105, 76.0 + 20.0 * f.y)), f.x * 0.9);
	}
	${air.about ?? ''}
	if (!(on36 || (x > 0.0 && x < 46.0 && z < 0.0)) || z < -10.5 || z > FH + 9.0) {
		o = vec4(finish(grain(under(toSrgb(lin), p), 0.6), p), 1.0);
		return;
	}

${air.laid}
	// ---- a winter noon
	float kept = s * on * (tower && z > 0.0 ? 1.0 : 0.0);
	if (kept > 0.004) {
		if (glass && side > 0.5) {
			// The low sun through the glass: on what stands a little way into each room it draws the window, cut by the shadows of
			// the mullions and the floor over it. Seen from the street, so what this pane shows lies further along and higher.
			const float IN = 0.9;
			vec3 at = vec3(x, 0.0, z) + (vec3(x, 0.0, z) - vec3(eye.x, -eye.y, eye.z)) * (IN / eye.y);
			float n = storeys(at.x, at.z, side) - pane.y;
			vec2 g = vec2(at.x - IN * uSun.x, at.z + IN * uSun.y); // where on the glass its light came in
			float b = fract(windows(g.x, g.y, side)), f = storeys(g.x, g.y, side) - pane.y;
			float sunlit = smoothstep(0.03, 0.07, b) * fall(0.92, 0.96, b) * smoothstep(0.04, 0.08, f) * fall(0.72, 0.76, f) * fall(0.72, 0.76, n);
			// (as the blind goes up the light is over-bright, then the eye settles)
			float u = (T - order - 0.06) / 0.05;
			float flash = uBoth > 0.5 || uBack > 0.5 ? 0.0 : exp(-u * u);
			lin = light(lin, labToLin(ok(0.985, 0.024, 90.0)), sunlit * d.b * kept * (0.40 + 0.40 * smoothstep(0.02, 0.4, lum(lin)) + 0.35 * flash));
		}
		// The air shut in between the two skins: one even layer behind the outer frames, thicker to the eye the more aslant it is
		// seen, and thickest where the gap is seen from its side: at the corner, at the face's far end, and under the shut top.
		vec3 ray = vec3(x, 0.0, z) - vec3(eye.x, -eye.y, eye.z);
		float path = length(ray) / eye.y;
		vec2 slow = vec2(x, z) / vec2(54.0, 80.0) + 0.036 * vec2(sin(uStay * 0.55 + z * 0.09), cos(uStay * 0.45 + x * 0.16));
		float curl = texture(uAir, slow + vec2(side * 0.4, uStay / 260.0)).r;
		float layer = 0.070 + 0.085 * smoothstep(1.4, 2.7, path) + 0.075 * smoothstep(34.0, EXHAUST, z);
		layer += 0.15 * smoothstep(33.6, 34.6, x) + 0.10 * fall(0.3, 2.2, x) + 0.10 * smoothstep(EXHAUST - 3.0, EXHAUST, z);
		layer *= (0.78 + 0.6 * smoothstep(0.35, 0.68, curl)) * mix(HELD.x, HELD.y, side);
		float filled = uBoth > 0.5 ? 1.0 : uBack < 0.5 ? smoothstep(0.0, 14.0, (T - 0.16) * 112.0 - z) : smoothstep(to - 4.0, to + 8.0, z);
		if (z < EXHAUST) {
			lin = light(lin, labToLin(ok(0.98, 0.044, 95.0)), layer * fall(FW - 0.5, FW, x) * filled * d.g * kept);
			// and what it does there, once both bands of louvres are shut: plain on the face the sun is on, hardly there on the other
			float still = uBoth > 0.5 ? 1.0 : uBack < 0.5 ? smoothstep(0.46, 0.72, T) : smoothstep(0.90, 0.985, T);
			if (still > 0.0) {
				float a = turning(x, z, side) * still * kept * mix(0.16, 1.0, side) * smoothstep(-0.3, 0.7, x) * fall(FW - 1.6, FW, x);
				a *= d.g * smoothstep(0.35, 0.92, d.g) * (1.0 - 0.25 * smoothstep(0.68, 0.82, v));
				// (amber, and light: the whole of that face is a little darker while it is there, so it glows rather than stains)
				vec3 k = toLab(toSrgb(lin));
				lin = mix(lin * (1.0 - 0.12 * still * side * kept * d.g), labToLin(ok(max(k.x + 0.06, 0.88), 0.092, 79.0)), 0.63 * a);
			}
		}
	}
	o = vec4(finish(grain(under(toSrgb(lin), p), 0.6), p), 1.0);
}`;

const say = {
	summer: { en: 'Summer: vents open, the heat rises out', ko: '여름: 바람길을 열어 열을 위로 내보냄' },
	autumn: { en: 'Autumn: the vents shut as it cools', ko: '가을: 서늘해지면 바람길을 닫음' },
	winter: { en: 'Winter: vents shut, sun-warmed air held', ko: '겨울: 바람길을 닫아 볕에 데운 공기를 가둠' },
	spring: { en: 'Spring: the vents open as it warms', ko: '봄: 따뜻해지면 바람길을 엶' },
	both: { en: 'Vents open in summer, shut in winter', ko: '바람길을 여름엔 열고 겨울엔 닫음' },
	words: { en: ['Outside', 'Between the glass', 'Rooms'], ko: ['바깥', '두 유리 사이', '실내'] },
	each: { en: ['Summer', 'Winter'], ko: ['여름', '겨울'] }
};
const n0 = (x: number) => `${Math.round(x)}`;
const DEG = '\u00a0°C';
const deg = (x: number) => `${n0(x)}${DEG}`;
/** The same in a line of words: a value under ten keeps the room of two figures, so nothing beside it moves. */
const wide = (x: number) => `${n0(x).padStart(2, '\u2007')}${DEG}`;

/** The colour of the air in the panel's drawing of it, as it comes in and at its warmest: the frame's white and ivory, fuller. */
const WARMTH: [string, string] = ['oklch(0.95 0.012 230)', 'oklch(0.88 0.095 82)'];

// The panel speaks for the whole tower, both faces: the air of the two gaps together. In summer each face's air
// counts by how much of it flows; in winter, the gaps shut and alike, by halves.
const AIR_TOP = gapAir(SUMMER_DAY).open;
const AIR_KEPT = gapAir(WINTER_DAY).shut;

/** The three places' temperatures (°C) in a season: the street, the air between the skins from its coolest to its warmest, the
 *  rooms. In summer that air comes in at the street's temperature and leaves at the top at its warmest; in winter it is one. */
type Places = { street: number; gap: [number, number]; room: number };
const SUMMER: Places = { street: SUMMER_DAY.street, gap: [SUMMER_DAY.street, AIR_TOP], room: SUMMER_DAY.room };
const WINTER: Places = { street: WINTER_DAY.street, gap: [AIR_KEPT, AIR_KEPT], room: WINTER_DAY.room };
/** One scale for the whole year (°C): what is written on the lowest and the highest level fits within it. */
const FROM = -3;
const TO = 45;
const up = (x: number) => (x - FROM) / (TO - FROM);
/** Air that warms on its way up, as it is read out: from what comes in to what leaves at the top. */
const RISES: Record<Lang, (a: string, b: string) => string> = { en: (a, b) => `${a} to ${b}`, ko: (a, b) => `${a}에서 ${b}까지` };
const state = (lang: Lang, p: Places, name = '') => {
	const all = [p.street, p.gap[1], p.room];
	const says = all.map((x, i) => `${i || !name ? '' : `${name} `}${n0(x)}°`) as [string, string, string];
	const rises = n0(p.gap[0]) !== n0(p.gap[1]);
	const heard = all.map((x, i) => `${name ? `${name} ` : ''}${i === 1 && rises ? RISES[lang](`${n0(p.gap[0])}°`, `${n0(x)}°`) : `${n0(x)}°`}`) as [string, string, string];
	return { street: up(p.street), gap: [up(p.gap[0]), up(p.gap[1])] as [number, number], room: up(p.room), says, ...(name || rises ? { heard } : {}) };
};
/** Between the two: clear noons through the year (the date, the street's temperature, that month's clear-sky coefficients),
 *  and what the model gives for each — the vents open with the blinds down and up, the vents shut with them up. */
type Noon = [doy: number, street: number, a: number, b: number, c: number];
const FALL: Noon[] = [[202, 31, 1085, 0.207, 0.136], [264, 25, 1151, 0.177, 0.092], [294, 18, 1192, 0.16, 0.073], [325, 10, 1221, 0.149, 0.063], [355, 2, 1233, 0.142, 0.057]];
const RISE: Noon[] = [[355, 2, 1233, 0.142, 0.057], [52, 7, 1215, 0.144, 0.06], [80, 12, 1186, 0.156, 0.071], [111, 18, 1136, 0.18, 0.097], [141, 24, 1104, 0.196, 0.121], [202, 31, 1085, 0.207, 0.136]];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (a: number, b: number, x: number) => {
	const k = clamp((x - a) / (b - a));
	return k * k * (3 - 2 * k);
};
/** The line through some points, read at x (flat past either end). */
const along = (pts: [number, number][], x: number) => {
	const i = pts.findIndex(([a]) => a >= x);
	if (i <= 0) return (i ? pts[pts.length - 1] : pts[0])[1];
	const [[x0, y0], [x1, y1]] = [pts[i - 1], pts[i]];
	return mix(y0, y1, (x - x0) / (x1 - x0));
};
/** The rooms follow the street a little: from 22 °C in winter to 26 °C in summer. */
const roomAt = (street: number) => mix(WINTER_DAY.room, SUMMER_DAY.room, (street - WINTER_DAY.street) / (SUMMER_DAY.street - WINTER_DAY.street));
const solve = (noons: Noon[]) => {
	const at = (gain: number, k: 'open' | 'shut') =>
		noons
			.map(([doy, street, a, b, c]): [number, number] => [street, gapAir({ doy, clock: SUMMER_DAY.clock, street, room: roomAt(street), a, b, c, gain } satisfies Day)[k]])
			.sort((p, q) => p[0] - q[0]);
	return { shaded: at(BLINDS_DOWN, 'open'), bare: at(BLINDS_UP, 'open'), held: at(BLINDS_UP, 'shut') };
};
const [AUTUMN, SPRING] = [solve(FALL), solve(RISE)];
/** The street's temperature as the turn goes: most of the way to autumn before the vents shut, on to winter after; in spring
 *  the same the other way. */
const COOLING: [number, number][] = [[0.015, 31], [LATE + 0.02, 12.6], [0.64, 9.6], [0.985, 2]];
const WARMING: [number, number][] = [[0.015, 31], [0.58, 15.6], [SOON - 0.01, 14.5], [0.985, 2]];
/** The three places at a point of the turn. The vents shut: what the sun gives the gap stays in it, and it warms while the
 *  street goes on cooling. They open: it falls back toward the street. */
const between = (pass: number, back: boolean): Places => {
	const street = along(back ? WARMING : COOLING, pass);
	const at = back ? SPRING : AUTUMN;
	const open = mix(along(at.bare, street), along(at.shaded, street), back ? 1 - ease(0.07, 0.58, pass) : 1);
	const air = mix(open, along(at.held, street), back ? ease(0.59, 0.71, pass) : ease(LATE + 0.02, 0.62, pass));
	return { street, gap: [air, air], room: roomAt(street) };
};
const cut = (lang: Lang, at: ReturnType<typeof state>[], shut: [number, number]): Chart => ({ kind: 'skins', at, shut, words: say.words[lang] as [string, string, string], warmth: WARMTH });

// The chart says it all; the rows stand alone where the panel is one line of words, three in every season.
type Season = 'summer' | 'autumn' | 'winter' | 'spring' | 'both';
const told = (lang: Lang, at: Places[]): Pick<Reading, 'rows' | 'heard'> => {
	const names = say.words[lang];
	const values = [(p: Places) => p.street, (p: Places) => p.gap[1], (p: Places) => p.room].map((of) => at.map((p) => (at.length > 1 ? deg : wide)(of(p))).join(', '));
	const heard = [(p: Places) => deg(p.street), (p: Places) => (n0(p.gap[0]) === n0(p.gap[1]) ? deg(p.gap[1]) : RISES[lang](deg(p.gap[0]), deg(p.gap[1]))), (p: Places) => deg(p.room)].map((of) => at.map((p, j) => (at.length > 1 ? `${say.each[lang][j]} ${of(p)}` : of(p))).join(', '));
	return { rows: names.map((name, i): [string, string] => [name, values[i]]), heard };
};
const readings = (lang: Lang): Record<Season, Reading> => {
	const of = (season: Season, at: Places[], chart: Chart): Reading => ({ title: say[season][lang], ...told(lang, at), chart, even: true });
	const summer = cut(lang, [state(lang, SUMMER)], [0, 0]);
	const winter = cut(lang, [state(lang, WINTER)], [1, 1]);
	const [A, B] = say.each[lang];
	return {
		summer: of('summer', [SUMMER], summer),
		autumn: of('autumn', [SUMMER], summer),
		winter: of('winter', [WINTER], winter),
		spring: of('spring', [WINTER], winter),
		both: of('both', [SUMMER, WINTER], cut(lang, [state(lang, SUMMER, A), state(lang, WINTER, B)], [0, 0]))
	};
};
const READ = { en: readings('en'), ko: readings('ko') };
/** While the year turns the levels go where the season and the vents take them, and the vents shut and open with the louvres
 *  on the frame. */
const turning = (lang: Lang, to: 'autumn' | 'spring', pass: number, back: boolean): Reading => {
	const t = back ? clamp(pass / SOON) : clamp((pass - LATE) / (1 - LATE));
	const shut: [number, number] = back ? [clamp((t - 0.88) / 0.1), clamp((t - 0.86) / 0.12)] : [clamp((t - 0.015) / 0.09), clamp((t - 0.41) / 0.13)];
	const at = between(pass, back);
	return { ...READ[lang][to], ...told(lang, [at]), chart: cut(lang, [state(lang, at)], shut) };
};

// The year (s): summer, the turn to winter, winter, the turn back.
const HOLD = 4.8;
const TURN = 6.6;
const STAY = 4.4;
const BACK = 6.0;
/** A turn the page asks for (s). */
const ASKED = 1.3;
/** How much of the scroll the turn to winter takes, where the year goes with the scroll (0 … 1): the rest is winter. */
const TOLD = 0.82;
/** The page's scroll (in windows) past which it holds the year in winter, and under which it lets it go. */
const SCROLL = [0.1, 0.18];
/** The first blade of the lower louvres moves here on the way to winter, the last of the upper ones is still here: short
 *  of the one it is summer, past the other winter. */
const EDGE = [0.015, 0.985];
/** A wave that starts and ends gently and runs evenly between. */
const wave = (k: number) => {
	const e = 0.1;
	const v = 1 / (1 - e);
	return k < e ? (v * k * k) / (2 * e) : k > 1 - e ? 1 - (v * (1 - k) * (1 - k)) / (2 * e) : v * (k - e / 2);
};
/** The winter noon's sun as its light falls through the glass of the sunlit face: its height, and how far it goes round in
 *  the time the frame stays in winter (degrees from square to the face, from the east of it to the west). */
const SUN = { height: 29, from: -14, to: 40, over: 11 };
const sunlight = (k: number): [number, number] => {
	const r = Math.PI / 180;
	const a = (SUN.from + (SUN.to - SUN.from) * k) * r;
	return [Math.tan(a), Math.tan(SUN.height * r) / Math.cos(a)];
};

/** Noise that tiles: two smooth fields (256 × 256), made once. */
let noise: Uint8Array | null = null;
const tile = () => {
	if (noise) return noise;
	const N = 256;
	const out = new Uint8Array(N * N * 4);
	let s = 20261;
	const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
	const field = (cells: number) => {
		const g = Float32Array.from({ length: cells * cells }, rnd);
		return (x: number, y: number) => {
			const [fx, fy] = [(x / N) * cells, (y / N) * cells];
			const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
			const q = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
			const [tx, ty] = [q(fx - ix), q(fy - iy)];
			const at = (i: number, j: number) => g[((iy + j) % cells) * cells + ((ix + i) % cells)];
			return (at(0, 0) * (1 - tx) + at(1, 0) * tx) * (1 - ty) + (at(0, 1) * (1 - tx) + at(1, 1) * tx) * ty;
		};
	};
	const a = [field(16), field(32), field(64)];
	const b = [field(16), field(32), field(64)];
	for (let y = 0; y < N; y++)
		for (let x = 0; x < N; x++) {
			const i = (y * N + x) * 4;
			out[i] = 255 * (0.6 * a[0](x, y) + 0.28 * a[1](x, y) + 0.12 * a[2](x, y));
			out[i + 1] = 255 * (0.6 * b[0](x, y) + 0.28 * b[1](x, y) + 0.12 * b[2](x, y));
			out[i + 3] = 255;
		}
	return (noise = out);
};
/** The summer noon in a few pixels, wide and upright. */
const VEIL = {
	wide: 'data:image/webp;base64,UklGRuwAAABXRUJQVlA4IOAAAACQBgCdASowABsAPvVorVEqpaQisBVYAVAeiWoArC+zR+Jot9uoTxFjzTMGTJCghdsWFH5Rpn7t2y7zibuAAISaapU77/526g9QYJfxvwb3tjulfhYYIETqdb9Joh9LghaS+PWNJnws8vrQ8J6NS2LW9IpxymkzJDrU6V3ezXFsgyp0xM+dUo1JmY5fD+l2eTeAFagZDuGAWpqxtFGFcSYk4oVJ0MEE4SMArTtNWmBf2HusyaA4sJB4MuN4q5n2g9GUMq+iD3Cj/7N/qtCecZip06fIdYtqP9Z2DruMtwAAAA==',
	tall: 'data:image/webp;base64,UklGRrYAAABXRUJQVlA4IKoAAACwBQCdASokACAAPuVapk4pJSOiOrZoASAciWYAuy6SgNG1eUo7foUg8NNWHVXzmi9qAm0ebRAA2cRVcPmc0Eo41Hf7bOzbNLTTvhzjNlu0sz7UQkR/c4GPpXjbiujWeT3P8F3+33W5m/N/SBxUNJNbSnAYh2EQWEKTJmVJiTGlEr53vKN2vQh8FoAF93xsZC3xrabzhsiYuGYFZUjubXvqfVXiLj9kCsAAAA=='
};
/** The texture unit the noise is on: past the frame's own files, its film and the light it may spill. */
const UNIT = 8;

export const openG10 = {
	frag: towerFrag(VEIL_AIR),
	more: { uAlt: 'w.webp', uBare: 's.webp' } as Record<string, string>,
	own: {
		stem: 'own/open-g10',
		focus: [0.75, 0.5] as [number, number],
		upright: [0.313, 0, 0.61, 0.96] as [number, number, number, number],
		ink: OPEN_DSF_WARM,
		film: { box: [0.12, 0.2, 0.8, 0.8], matte: 0 },
		shade: 0.82,
		base: '.webp',
		veil: VEIL
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
		const u = U(gl, prog);
		// (the panel's run draws nothing: it speaks for the frame before the canvas does)
		const paper = gl === noGL;
		const tex = paper ? null : gl.createTexture();
		if (!paper) {
			gl.activeTexture(gl.TEXTURE0 + UNIT);
			gl.bindTexture(gl.TEXTURE_2D, tex);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, tile());
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.uniform1i(u('uAir'), UNIT);
		}
		/** How far the turn has gone (0 summer … 1 winter), where it is going, and how long it has stood there (s). */
		let at = 0;
		let goal = 0;
		let stood = 0;
		/** Whether the page holds the year in winter; and whether the turn under way is one the page asked for. */
		let paged = false;
		let asked = false;
		let first = true;
		let pass = 0;
		let come = shown ? 200 : -26;
		let up = 0;
		let stay = 0;
		let sun = 0;
		let fell = 0;
		let falling = 0;
		let back = false;
		let moves = false;
		let both = false;
		/** Whether the page's scroll tells the year (Run.frame's `told`). */
		let scrolled = false;
		return {
			frame(t, dt, _clip, _filmed, _read, told) {
				scrolled = told !== undefined;
				// (held still from its first frame)
				moves ||= dt > 0;
				both = !scrolled && !moves;
				if (told !== undefined) {
					// the year goes with the page's scroll: once, from summer to winter, and back as the page goes back
					back = false;
					pass = clamp(told / TOLD);
					// (begun with the page already on its way: the air is there)
					if (first) come = shown || told > 0 ? 200 : -26;
					first = false;
					falling += ((pass > 0.48 && pass < 0.97 ? 1 : 0) - falling) * Math.min(1, dt / 0.25);
					fell = falling > 0.01 ? fell + dt : 0;
					come = Math.min(200, come + dt * 27);
					up += dt * SHOWN;
					stay += dt;
					sun = pass * 0.5 * SUN.over;
				} else if (both) {
					up = 40;
					stay = 4;
				} else {
					const page = typeof window === 'undefined' ? 0 : window.scrollY / Math.max(window.innerHeight, 1);
					const was = paged;
					paged = page > SCROLL[paged ? 0 : 1];
					if (first && paged) {
						// begun with the page already past it: it is winter there
						at = goal = 1;
						come = 200;
						sun = 0.4 * SUN.over;
					} else if (paged !== was) {
						goal = paged ? 1 : 0;
						asked = true;
						stood = 0;
					}
					first = false;
					if (at === goal) {
						asked = false;
						stood += dt;
						if (!paged && stood >= (goal ? STAY : HOLD)) {
							goal = 1 - goal;
							stood = 0;
						}
					} else at = goal ? Math.min(1, at + dt / (asked ? ASKED : TURN)) : Math.max(0, at - dt / (asked ? ASKED : BACK));
					pass = wave(at);
					// which way it goes on from is settled at either end, so a reader who turns back midway unwinds what they saw
					if (at <= 0) back = false;
					else if (at >= 1) back = true;
					// leaves come down while the season goes on to winter
					falling += ((goal === 1 && !back && pass > 0.48 && pass < 0.97 ? 1 : 0) - falling) * Math.min(1, dt / 0.45);
					fell = falling > 0.01 ? fell + dt : 0;
					come = Math.min(200, come + dt * 27);
					up += dt * SHOWN;
					stay += dt;
					// the winter's sun goes round while there is any winter to see, and stands where it has come to
					sun = pass > 0.05 ? Math.min(SUN.over, sun + dt) : 0;
				}
				gl.uniform1f(u('uPass'), pass);
				gl.uniform1f(u('uBack'), !both && back ? 1 : 0);
				gl.uniform1f(u('uBoth'), both ? 1 : 0);
				gl.uniform1f(u('uCome'), both ? 200 : come);
				gl.uniform2f(u('uUp'), up * S.L.v, up * S.R.v);
				gl.uniform1f(u('uStay'), stay);
				gl.uniform2f(u('uSun'), ...sunlight(both ? 0.5 : sun / SUN.over));
				gl.uniform2f(u('uFall'), fell, both ? 0 : falling);
			},
			reading(lang: Lang): Reading {
				if (paper && !scrolled) return matchMedia('(prefers-reduced-motion: reduce)').matches ? READ[lang].both : READ[lang].summer;
				if (both) return READ[lang].both;
				if (pass <= EDGE[0]) return READ[lang].summer;
				if (pass >= EDGE[1]) return READ[lang].winter;
				return turning(lang, goal || scrolled ? 'autumn' : 'spring', pass, back);
			},
			stillReading: (lang: Lang) => READ[lang].both,
			dispose() {
				gl.deleteTexture(tex);
			},
			blankWhenLost: true,
			heldAsStill: true
		};
	}
};

/** What the frame shows, for those who cannot see it. */
export const openG10Alt = {
	en: 'A glass office tower seen from the street corner looking up, standing among lower office buildings and street trees under a clear sky at noon, as the year passes over it. Its walls are two layers of glass with a gap between them. In summer the trees are in full leaf and pale blinds are lowered behind the outer glass. Air is drawn as light: thin threads bend in through the louvres above the lobby, gather into long streams, rise unbroken between the two layers of glass behind the mullions, faster and brighter the higher they go, and slip out through the louvres under the roof, coming apart in the sky just above it. Then the street cools: the ginkgos turn yellow and the zelkovas brown. The tower answers. Its lower louvres shut blade by blade and the last of the air rises away; behind it the blinds go up, storey by storey from the lowest, window by window; the louvres under the roof shut; and the leaves come down. Through the winter noon the low sun falls into the rooms behind the right-hand face, a bright patch in each window cut by the shadows of the mullions, moving slowly along. The air shut between the two layers of glass is warm and stays there: a pale amber light climbs slowly behind that face, turns over under the shut louvres and comes down again. Then young leaves come out, the louvres open, the air climbs again from the lower louvres, the blinds come down behind it, and it is summer. The panel sets three temperatures side by side on one scale: outside, between the two layers of glass, and in the rooms. In summer they are 31 °C, air that comes in at 31 °C and leaves at the top at 37 °C, and 26 °C; in winter 2 °C, 23 °C and 22 °C. In autumn the outside cools first and the air between the glass with it, and once the louvres shut that air warms again while the outside goes on cooling; in spring, when they open, it falls back toward the outside.',
	ko: '길모퉁이에서 올려다본 유리 업무 타워가 낮은 사무동들과 가로수 사이, 맑은 한낮 하늘 아래 서 있고, 그 위로 한 해가 지나간다. 외벽은 두 겹 유리이고 그 사이에 틈이 있다. 여름에는 가로수 잎이 무성하고 바깥 유리 뒤에 밝은 블라인드가 내려와 있다. 공기는 빛으로 보인다. 로비 위 루버로 가는 실처럼 휘어 들어와 긴 줄기로 모이고, 창틀 뒤 두 유리 사이를 끊기지 않고 오르며 위로 갈수록 빠르고 밝아지고, 지붕 아래 루버로 빠져나가 지붕 바로 위 하늘에서 풀어진다. 이어 거리가 먼저 식는다. 은행나무는 노랗게, 느티나무는 갈색으로 물든다. 그러면 타워가 답한다. 아래 루버가 한 장씩 닫히고, 남은 공기가 위로 올라가 빠진다. 그 뒤를 따라 아래층부터 창마다 블라인드가 걷히고, 지붕 아래 루버도 닫히고, 잎이 진다. 겨울 한낮에는 낮은 해가 오른쪽 면의 방마다 들어, 창틀 그림자가 또렷한 볕 자리가 창마다 생기고 천천히 옆으로 옮겨 간다. 두 유리 사이에 갇힌 공기는 따뜻한 채로 머문다. 옅은 호박빛이 그 면의 유리 뒤를 느리게 오르다가 닫힌 루버 밑에서 고개를 돌려 도로 내려온다. 그리고 새잎이 돋고, 루버가 열리고, 아래 루버에서부터 다시 공기가 오르고, 그 뒤로 블라인드가 내려오며 여름이 돌아온다. 패널은 바깥, 두 유리 사이, 실내의 온도를 한 눈금 위에 나란히 놓는다. 여름에는 바깥 31 °C, 두 유리 사이는 31 °C로 들어와 꼭대기에서 37 °C로 나가는 공기, 실내 26 °C이고, 겨울에는 차례로 2 °C, 23 °C, 22 °C이다. 가을에는 바깥이 먼저 식고 두 유리 사이도 따라 식다가, 루버가 닫히면 바깥이 더 식는 동안 두 유리 사이는 도로 따뜻해진다. 봄에 루버가 열리면 두 유리 사이의 온도는 바깥 쪽으로 내려앉는다.'
};
/** …where it is told once, from summer to winter (film/story.ts). */
export const openG10OnceAlt = {
	en: 'A glass office tower seen from the street corner looking up, standing among lower office buildings and street trees under a clear sky at noon, as the year turns from summer to winter. Its walls are two layers of glass with a gap between them. In summer the trees are in full leaf and pale blinds are lowered behind the outer glass. Air is drawn as light: thin threads bend in through the louvres above the lobby, gather into long streams, rise unbroken between the two layers of glass behind the mullions, faster and brighter the higher they go, and slip out through the louvres under the roof, coming apart in the sky just above it. Then the street cools: the ginkgos turn yellow and the zelkovas brown. The tower answers. Its lower louvres shut blade by blade and the last of the air rises away; behind it the blinds go up, storey by storey from the lowest, window by window; the louvres under the roof shut; and the leaves come down. Through the winter noon the low sun falls into the rooms behind the right-hand face, a bright patch in each window cut by the shadows of the mullions. The air shut between the two layers of glass is warm and stays there: a pale amber light climbs slowly behind that face, turns over under the shut louvres and comes down again. The panel sets three temperatures side by side on one scale: outside, between the two layers of glass, and in the rooms. In summer they are 31 °C, air that comes in at 31 °C and leaves at the top at 37 °C, and 26 °C; in winter 2 °C, 23 °C and 22 °C. In autumn the outside cools first and the air between the glass with it, and once the louvres shut that air warms again while the outside goes on cooling.',
	ko: '길모퉁이에서 올려다본 유리 업무 타워가 낮은 사무동들과 가로수 사이, 맑은 한낮 하늘 아래 서 있고, 철이 여름에서 겨울로 바뀐다. 외벽은 두 겹 유리이고 그 사이에 틈이 있다. 여름에는 가로수 잎이 무성하고 바깥 유리 뒤에 밝은 블라인드가 내려와 있다. 공기는 빛으로 보인다. 로비 위 루버로 가는 실처럼 휘어 들어와 긴 줄기로 모이고, 창틀 뒤 두 유리 사이를 끊기지 않고 오르며 위로 갈수록 빠르고 밝아지고, 지붕 아래 루버로 빠져나가 지붕 바로 위 하늘에서 풀어진다. 이어 거리가 먼저 식는다. 은행나무는 노랗게, 느티나무는 갈색으로 물든다. 그러면 타워가 답한다. 아래 루버가 한 장씩 닫히고, 남은 공기가 위로 올라가 빠진다. 그 뒤를 따라 아래층부터 창마다 블라인드가 걷히고, 지붕 아래 루버도 닫히고, 잎이 진다. 겨울 한낮에는 낮은 해가 오른쪽 면의 방마다 들어, 창틀 그림자가 또렷한 볕 자리가 창마다 생긴다. 두 유리 사이에 갇힌 공기는 따뜻한 채로 머문다. 옅은 호박빛이 그 면의 유리 뒤를 느리게 오르다가 닫힌 루버 밑에서 고개를 돌려 도로 내려온다. 패널은 바깥, 두 유리 사이, 실내의 온도를 한 눈금 위에 나란히 놓는다. 여름에는 바깥 31 °C, 두 유리 사이는 31 °C로 들어와 꼭대기에서 37 °C로 나가는 공기, 실내 26 °C이고, 겨울에는 차례로 2 °C, 23 °C, 22 °C이다. 가을에는 바깥이 먼저 식고 두 유리 사이도 따라 식다가, 루버가 닫히면 바깥이 더 식는 동안 두 유리 사이는 도로 따뜻해진다.'
};
/** Its still, and the frame with motion reduced: both seasons on the one tower. */
export const openG10StillAlt = {
	en: 'A glass office tower seen from the street corner looking up, under a clear noon sky, in two seasons at once, its corner between them. On the left it is summer: the street trees are in leaf, blinds are lowered behind the outer glass, and air, drawn as light, bends in through the louvres above the lobby, rises in long streams between the two layers of glass, and leaves through the louvres under the roof. On the right it is winter: the trees are bare, both bands of louvres are shut, the blinds are up, the low sun falls into each room, and the air shut between the two layers of glass is a pale amber warmth that turns over under the shut louvres and stays inside. The panel sets the temperatures of both seasons side by side on one scale: outside, 31 °C in summer and 2 °C in winter; between the two layers of glass, from 31 °C to 37 °C in summer and 23 °C in winter; in the rooms, 26 °C in summer and 22 °C in winter.',
	ko: '길모퉁이에서 올려다본 유리 업무 타워가 맑은 한낮 하늘 아래 두 계절을 함께 보인다. 건물 모서리가 두 계절의 경계다. 왼쪽은 여름이다. 가로수 잎이 무성하고 바깥 유리 뒤에 블라인드가 내려와 있으며, 빛으로 그린 공기가 로비 위 루버로 휘어 들어와 두 유리 사이를 긴 줄기로 오르고 지붕 아래 루버로 나간다. 오른쪽은 겨울이다. 가로수는 잎이 지고, 위아래 루버가 닫혔고, 블라인드가 걷혀 낮은 해가 방마다 들고, 두 유리 사이에 갇힌 공기는 닫힌 루버 밑에서 고개를 돌려 안에 머무는 옅은 호박빛 온기로 보인다. 패널은 두 계절의 온도를 한 눈금 위에 나란히 놓는다. 바깥은 여름 31 °C와 겨울 2 °C, 두 유리 사이는 여름 31 °C에서 37 °C까지와 겨울 23 °C, 실내는 여름 26 °C와 겨울 22 °C이다.'
};
/** The photograph that stands before the canvas draws: the summer noon alone. */
export const openG10PhotoAlt = {
	en: 'A glass office tower seen from the street corner looking up on a clear summer noon, among lower office buildings and street trees in full leaf. Pale blinds are lowered behind its outer glass, and the louvres above the lobby and under the roof are open.',
	ko: '맑은 여름 한낮, 길모퉁이에서 올려다본 유리 업무 타워. 둘레에 낮은 사무동들과 잎이 무성한 가로수가 있다. 바깥 유리 뒤에 밝은 블라인드가 내려와 있고, 로비 위와 지붕 아래의 루버가 열려 있다.'
};
