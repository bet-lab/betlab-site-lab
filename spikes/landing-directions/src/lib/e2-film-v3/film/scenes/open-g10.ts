// The opening frame as the double-skin tower through the year, again (`?open=g10`): g9's tower, its two days and
// its model (open-dsf.ts), seen another way.
//
// The season climbs the tower as a wave. The two photographs (a summer noon, a winter noon) stand on each other
// within a pixel, and each point turns in its own time: the louvres over the lobby shut one blade after another; the
// last of the air climbs away and leaves; behind it the blinds go up window by window, storey after storey, and the
// sun comes into the rooms; the louvres under the roof shut last. Summer comes back the same way, from the street up:
// both bands of louvres open, the air climbs, and the blinds come down before it. The leaves turn gold and fall, and come
// back yellow-green; the sky changes slowly behind (`-d`, red).
//
// Summer: the air is light, not a line. Broad soft streams come in from the street through the lower louvres, rise
// between the two skins, storey after storey, and leave through the louvres under the roof: a clear near-white at
// the bottom, a pale amber at the top, by the model's temperature at each height. They pass behind the mullions,
// the floors' edges, the trees and the lamps (`-d`, green), and light only what the glass shows.
//
// Winter: the vents are shut and the blinds are up. The light of the low sun crosses the sunlit face and falls deep
// into its rooms, which stay warm after it; the same air as the summer's is held between the skins, and goes round in
// its place. Where the light falls and how the held air turns are pictures of the state, not results of the model.
//
// The year turns by itself every eighteen seconds, and with the page: as the reader scrolls out of the frame it goes
// on to winter, and back with them. With motion reduced both seasons stand on the one tower: summer on its left
// face, winter on its right, the corner between them.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { U, clamp, noGL, type Chart, type Reading, type Run } from '../types.js';
import { OPEN_DSF_WARM, SUMMER_DAY, WINTER_DAY, dsfFrame } from './open-dsf.js';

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

/** The warmest air of the summer day, over the street's: a face's air at a height, 0 the street … 1 the warmest. */
const SPAN = Math.max(S.L.top, S.R.top) - SUMMER_DAY.street;
const reach = [(S.L.top - SUMMER_DAY.street) / SPAN, (S.R.top - SUMMER_DAY.street) / SPAN];
/** Each face's gap height over the length in which its air takes up the heat. */
const lam = [GAP_H / S.L.lam, GAP_H / S.R.lam];
/** How much faster than the air its light is shown rising. */
const SHOWN = 11;
/** The shut gap's warmth, of the warmer face's (over the street). */
const HELD = [(W.tL - WINTER_DAY.street) / (W.tR - WINTER_DAY.street), 1];

const frag = `${HEAD}
uniform sampler2D uAlt; // the winter photograph
uniform sampler2D uAir; // noise that tiles: red and green smooth, blue finer
uniform float uPass; // the season's wave: 0 all summer … 1 all winter
uniform float uBack; // 1: on the way back to summer
uniform float uBoth; // 1: both seasons at once, the tower's corner between them
uniform float uCome; // how far up the air has come (m), as the frame opens
uniform vec2 uUp; // how far the air has risen on each face (m, left and right)
uniform float uStay; // how long the shut gap's air has turned (s)
uniform float uSun; // how far the sun has come round over the winter noon (1: once across the sunlit face)
uniform vec2 uFall; // the leaves in the air: how long they have been falling (s), how many (0..1)
uniform float uWarm; // how warm the rooms have grown (0..1)
const mat3 LEFT = ${mat(LEFT)};
const mat3 RIGHT = ${mat(RIGHT)};
const float FW = ${FACE_W.toFixed(1)}, FH = ${FACE_H.toFixed(1)}, GAP = ${GAP_H.toFixed(1)}, STOREY = ${STOREY.toFixed(1)};
const vec2 REACH = vec2(${reach.map((x) => x.toFixed(3)).join(', ')});
const vec2 LAM = vec2(${lam.map((x) => x.toFixed(3)).join(', ')});
const vec2 HELD = vec2(${HELD.map((x) => x.toFixed(3)).join(', ')});
float haloGate(vec2 q) { return 0.0; }
vec3 ok(float l, float c, float h) { return vec3(l, c * cos(radians(h)), c * sin(radians(h))); }
vec2 onFace(mat3 m, vec2 w) { vec3 f = m * vec3(w, 1.0); return abs(f.z) < 1e-5 ? vec2(-9.0) : f.xy / f.z; }
// The air's light by its temperature (0 the street, 1 the warmest): clear and near white, then a pale amber.
vec3 airLight(float k) {
	vec3 c = mix(ok(0.97, 0.018, 225.0), ok(0.95, 0.055, 88.0), smoothstep(0.22, 0.66, k));
	return labToLin(mix(c, ok(0.88, 0.10, 73.0), smoothstep(0.55, 1.0, k)));
}
float warmed(float z, float side) {
	float l = mix(LAM.x, LAM.y, side);
	return (1.0 - exp(-clamp(z / GAP, 0.0, 1.0) * l)) / (1.0 - exp(-l)) * mix(REACH.x, REACH.y, side);
}
// The streams: broad, soft, 9 m apart along a face, each a sheaf of fine threads that wanders a little as it
// rises. x along the face from the corner (m), z up it, y the height less how far the air has risen; \`wide\` how
// far a stream has spread, \`fine\` how much its threads show.
const float APART = 9.0;
float streams(float x, float z, float y, float spread, float fine, float seed) {
	float i0 = floor(x / APART);
	float s = 0.0;
	for (int j = -1; j <= 1; j++) {
		float i = i0 + float(j);
		if (i < 0.0 || i > 3.0) continue;
		vec2 h = texture(uAir, vec2(i * 0.173 + seed, 0.61 + seed)).rg;
		float sway = (texture(uAir, vec2(i * 0.29 + seed, y / 330.0)).g - 0.5) * 6.4 + (texture(uAir, vec2(i * 0.41 - seed, y / 120.0)).r - 0.5) * 2.0;
		float u = (x - (i + 0.5) * APART - (h.x - 0.5) * 2.0 - sway) / ((1.9 + 1.4 * h.y) * spread);
		float body = exp(-u * u);
		if (body < 0.01) continue;
		// the threads lean with the stream, and slide past each other
		float t1 = texture(uAir, vec2(u * 0.09 + i * 0.37 + seed, y / 420.0)).r;
		float t2 = texture(uAir, vec2(u * 0.21 + i * 0.53 - seed, y / 260.0 + 0.3)).g;
		float silk = mix(1.0, smoothstep(0.22, 0.74, 0.55 * t1 + 0.45 * t2) * 1.35, fine);
		float along = 0.62 + 0.38 * smoothstep(0.3, 0.7, texture(uAir, vec2(i * 0.77 + seed, y / 190.0)).g);
		s = 1.0 - (1.0 - s) * (1.0 - clamp(body * silk * along, 0.0, 1.0));
	}
	return s;
}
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
// How much of a leaf a point of the summer photograph is.
float green(vec2 p) { vec3 c = texture(uBase, p).rgb; return smoothstep(0.03, 0.09, c.g - max(c.r, c.b)); }
void main() {
	vec2 p = photo();
	vec2 w = wide(p);
	vec3 d = texture(uData, p).rgb;
	float on = smoothstep(0.0, 0.25, uRead);
	vec2 r = onFace(RIGHT, w), l = onFace(LEFT, w);
	float side = step(0.0, r.x);
	// along the face from the corner, and up it (m)
	float x = side > 0.5 ? r.x * FW : (1.0 - l.x) * FW;
	float z = (side > 0.5 ? r.y : l.y) * FH;
	bool on36 = x > -0.5 && x < FW + (z < 0.0 ? 1.2 : 0.5); // the louvres run a little past the glass
	bool tower = on36 && z > -5.0 && z < FH + 0.6;
	// the street trees that stand before the tower's foot turn with the street, not with the storey behind them
	float crown = 0.0;
	if (tower && z < 11.0) {
		vec2 e = 6.0 / vec2(3840.0, 2160.0) / uMap.zw;
		for (int i = 0; i < 4; i++) {
			vec2 q = vec2(i < 2 ? 1.0 : -1.0, i % 2 == 0 ? 1.0 : -1.0);
			crown += green(p + q * e) + green(p + vec2(-q.y, q.x) * e * 2.6);
		}
		// leaf by leaf, so that no gap between the leaves keeps the louvres of the other season
		float g0 = green(p), about = (g0 + crown) / 9.0;
		crown = max(smoothstep(0.05, 0.45, g0) * smoothstep(0.12, 0.3, about), smoothstep(0.45, 0.75, about)) * smoothstep(11.0, 8.0, z);
	}
	float leaf = tower && z > 0.0 ? crown * green(p) : d.b;

	// ---- the season at this point
	// Winter climbs the tower: the lower louvres shut, then storey after storey the blinds go up behind the last of
	// the air, then the louvres under the roof shut. Summer comes back the same way, from the street up, with both
	// bands of louvres opening first (uBack; d.r has the blinds' order for it, each let down from its top).
	float order = d.r;
	if (tower) {
		if (uBack < 0.5) {
			float n = floor(z / STOREY);
			float late = hash(vec2(floor(x / 1.5), n * 3.0 + side * 41.0)) * 0.030 + 0.012 * x / FW;
			order = z < 0.0 ? 0.02 + 0.026 * (z + 4.4) : z < GAP ? 0.15 + 0.0400 * n + 0.050 * fract(z / STOREY) + late : 0.86 + 0.03 * (z - GAP);
		} else if (z > GAP) order = 0.80 + 0.03 * (z - GAP);
		else if (z < 0.0) order = 0.83 - 0.02 * z + 0.05 * x / FW;
		// the leaves before the louvres come out as those open
		order = mix(order, uBack > 0.5 && z < 0.0 ? order + 0.25 * (d.r - 0.77) : d.r, crown);
	}
	float soft = tower && crown < 0.5 ? 0.013 : mix(0.30, 0.03, smoothstep(0.0, 0.25, leaf));
	if (tower) order = min(order, 1.0 - soft); // no point of the tower is left behind when the season has turned
	float P = uPass;
	if (uBoth > 0.5) P = tower ? side : smoothstep(0.0, 1.0, (w.x - 0.62) / mix(0.62, 0.16, smoothstep(0.55, 0.75, w.y)) + 0.5);
	float turn = clamp((P * 1.001 - order) / soft, 0.0, 1.0);
	float s = uBoth > 0.5 ? P : turn * turn * (3.0 - 2.0 * turn);
	vec3 sum = texture(uBase, p).rgb;
	vec3 win = texture(uAlt, p).rgb;
	// a leaf turns gold before it falls, and comes back a young leaf's yellow-green
	if (leaf > 0.02 && uBoth < 0.5) {
		float gold = smoothstep(d.r - 0.30, d.r - 0.05, P) * leaf;
		if (gold > 0.0) {
			vec3 q = toLab(sum);
			float c = length(q.yz);
			float hue = texture(uAir, w * vec2(23.0, 13.0)).g;
			vec3 g = uBack < 0.5 ? ok(q.x * 1.06 + 0.05, c * 1.05 + 0.03, mix(82.0, 62.0, hue)) : ok(q.x * 1.08 + 0.05, c * 1.05 + 0.015, mix(124.0, 114.0, hue));
			sum = mix(sum, toSrgb(clamp(labToLin(g), 0.0, 1.0)), gold * 0.9);
		}
	}
	vec3 lin = toLin(grade(mix(sum, win, s)));
	if (uFall.y > 0.01 && w.y > 0.66 && !(tower && z > 0.0)) {
		vec2 f = flecks(w, 1.35, 0.0), g = flecks(w, 0.95, 17.0);
		f = f.x > g.x ? f : g;
		// each in the light of where it is
		lin = mix(lin, labToLin(ok(0.52 + 0.14 * f.y + 0.2 * smoothstep(0.0, 0.3, lum(lin)), 0.12, 66.0 + 14.0 * f.y)), f.x * 0.9);
	}

	// ---- the air of a summer noon
	// (shut out below, the last of it climbs away and leaves; let in again, it climbs from the street)
	float k = 1.0 - side;
	if (uBoth < 0.5) {
		float gone = z < -4.4 ? smoothstep(0.0, 0.11, P) : z > FH ? smoothstep(0.84, 0.98, P) : 0.0;
		float tail = P < 0.15 ? (P - 0.02) * 34.0 - 4.4 : (P - 0.15) * 100.0;
		float head = (0.78 - P) * 105.0;
		k = uBack < 0.5 ? (z < -4.4 || z > FH ? 1.0 - gone : smoothstep(tail - 1.0, tail + 9.0, z))
			: z < -4.4 ? 1.0 - smoothstep(0.80, 0.94, P) : z > FH ? 1.0 - smoothstep(0.02, 0.17, P) : 1.0 - smoothstep(head - 9.0, head, z);
		if (P <= 0.0) k = 1.0;
	}
	if (k > 0.004 && (on36 || (x > 0.0 && x < 52.0 && z < -4.4)) && z > -14.5 && z < FH + 12.0) {
		float rise = side > 0.5 ? uUp.y : uUp.x;
		float come = 1.0 - smoothstep(uCome - 9.0, uCome, z);
		float seed = side > 0.5 ? 0.31 : 0.0;
		float a = 0.0, dim = 0.0, warmth = warmed(z, side);
		if (z > 0.1 && z < GAP) {
			a = streams(x, z, z - rise, 1.0, 0.72, seed) * 0.84;
			dim = 0.32;
		} else if (z >= GAP) {
			// out through the louvres and off into the sky, spreading and thinning, all leaning one way
			float h = max(z - FH, 0.0);
			a = streams(x - (side > 0.5 ? 0.4 : -0.4) * h, z, z - rise, 1.0 + 0.14 * h, z < FH ? 0.5 : 0.2, seed);
			a *= z < FH ? 0.95 : 0.30 * exp(-h * h / 26.0) * smoothstep(0.2, 2.6, x) * smoothstep(FW, FW - 2.0, x);
		} else {
			// in from the street: the streams gather toward the lower louvres
			// (from out along the pavement, turning up as they near them)
			float below = max(-4.4 - z, 0.0);
			float xs = x - 0.16 * below * below;
			a = streams(xs, z, z - rise + 0.6 * below, 1.0 + below * 0.11, below > 0.0 ? 0.4 : 0.6, seed);
			a *= below > 0.0 ? 0.50 * smoothstep(9.0, 0.5, below) : 0.80;
		}
		a *= d.g * k * come * on;
		lin *= 1.0 - dim * d.g * k * on * come;
		// (over the sky the light is paler: what it lights has thinned)
		lin = mix(lin, airLight(z > FH ? 0.42 * warmth : warmth), clamp(a, 0.0, 0.92));
	}

	// ---- a winter noon
	if (s > 0.004 && tower) {
		// The low sun comes round between the buildings over the way: its light crosses the sunlit face, leaning,
		// and the rooms it has been through stay warm after it.
		float at = 47.0 - 60.0 * fract(uSun) - (x + 0.30 * z - 9.0);
		float beam = side * smoothstep(-1.4, 1.4, at + 5.5) * smoothstep(1.4, -1.4, at - 5.5) * on * s;
		float after = side * smoothstep(-3.0, 6.0, -at) * smoothstep(-34.0, -12.0, at) * s;
		// on the frames, the slabs and the shut louvres it falls as on the street's walls
		lin *= 1.0 + (labToLin(ok(0.98, 0.03, 88.0)) * 1.55 - 1.0) * beam * 0.75;
		if (z > 0.0) {
			// in the rooms: patches between the mullions' shadows, slanting up into the room and moving with the sun
			float v = fract(z / STOREY);
			float room = d.b * s * on;
			float bar = abs(fract((x + 1.5 * v + uSun * 21.0) / 4.62) - 0.5) * 2.0;
			float patch_ = smoothstep(0.16, 0.44, bar) * (0.75 + 0.5 * texture(uAir, vec2(x / 60.0, z / 90.0 + 0.2)).r);
			// the moment the blind has gone up the sun comes in over-bright, then the eye settles
			float flash = uBoth > 0.5 || uBack > 0.5 ? 0.0 : exp(-pow((P - order - 0.05) / 0.045, 2.0));
			vec3 warm = labToLin(ok(0.89, 0.09, 80.0));
			float glow = room * (side > 0.5 ? uWarm * (0.26 + 0.42 * after + 0.5 * beam) : 0.22 * uWarm);
			lin *= 1.0 + (warm * 2.2 - 1.0) * glow * 0.6;
			lin += warm * room * side * (patch_ * 0.62 * beam + 0.52 * flash);
			// the held air: the summer's light, but going round in its place — two turns across a face and three up it,
			// each a broad ribbon with two crests that thin out behind them
			vec2 cell = vec2(FW / 2.0, GAP / 3.0);
			vec2 c = floor(vec2(x, z) / cell);
			if (z < GAP && c.x >= 0.0 && c.x < 2.0) {
				vec2 h = texture(uAir, c * vec2(0.173, 0.291) + vec2(0.31 * side, 0.4)).rg;
				vec2 q = (vec2(x, z) / cell - c - 0.5) * 2.0;
				q += (texture(uAir, vec2(x, z) / vec2(210.0, 260.0) + vec2(uStay / 90.0, side * 0.5)).rg - 0.5) * 0.5;
				float rho = pow(pow(abs(q.x), 2.4) + pow(abs(q.y), 2.4), 1.0 / 2.4);
				float way = mod(c.x + c.y + side, 2.0) * 2.0 - 1.0;
				float th = atan(q.y, q.x) / 6.2831853 * way - uStay / 6.0 + h.x;
				float crest = fract(th * 2.0);
				float along = mix(0.14, 1.0, crest * crest) * smoothstep(1.0, 0.9, crest) + 0.14 * smoothstep(0.9, 1.0, crest);
				float silk = mix(0.45, 1.25, smoothstep(0.3, 0.7, texture(uAir, vec2(rho * 0.62 + h.y, th)).g));
				float ring = exp(-pow((rho - 0.66) / 0.165, 2.0)) * smoothstep(1.05, 0.9, rho);
				float a = ring * silk * along * d.g * s * on * smoothstep(0.55, 1.0, P) * mix(0.56, 0.60, side);
				lin = mix(lin, labToLin(ok(mix(0.90, 0.94, side), mix(0.07, 0.075, side), 80.0)), clamp(a, 0.0, 1.0));
			}
		}
	}
	o = vec4(finish(grain(under(toSrgb(lin), p), 0.6), p), 1.0);
}`;

const say = {
	summer: { en: (t: string) => `Summer noon, ${t}: vents open`, ko: (t: string) => `여름 한낮 ${t}, 벤트 열림` },
	winter: { en: (t: string) => `Winter noon, ${t}: vents shut`, ko: (t: string) => `겨울 한낮 ${t}, 벤트 닫힘` },
	both: { en: (s: string, w: string) => `Summer ${s}, winter ${w}`, ko: (s: string, w: string) => `여름 ${s}, 겨울 ${w}` },
	rising: { en: 'Air between panes', ko: '유리 사이 공기' },
	out: { en: 'Heat leaving at the top', ko: '꼭대기로 나가는 열' },
	gap: { en: 'Air between sunlit panes', ko: '볕 받는 유리 사이 공기' },
	rooms: { en: 'Rooms', ko: '실내' },
	gapS: { en: 'Between panes, summer', ko: '유리 사이 공기, 여름' },
	gapW: { en: 'Between panes, winter', ko: '유리 사이 공기, 겨울' },
	ends: { en: ['Intake', 'Outlet'], ko: ['흡기구', '배기구'] },
	words: { en: ['Outside', 'Between', 'Rooms'], ko: ['바깥', '유리 사이', '실내'] }
};
const n0 = (x: number) => `${Math.round(x)}`;
const DEG = '\u00a0°C';

const lab = (c: { l: number; c: number; h: number }) => [c.l, c.c * Math.cos((c.h * Math.PI) / 180), c.c * Math.sin((c.h * Math.PI) / 180)];
const between = (a: number[], b: number[], f: number) => a.map((x, i) => x + (b[i] - x) * f);
/** The colour the frame's air has at a warmth (0..1), for the panel's drawing of it. */
const tone = (f: number) => {
	const [a, b, c] = [lab({ l: 0.94, c: 0.012, h: 230 }), lab({ l: 0.92, c: 0.05, h: 88 }), lab({ l: 0.83, c: 0.125, h: 70 })];
	const x = f < 0.5 ? between(a, b, f / 0.5) : between(b, c, (f - 0.5) / 0.5);
	return `oklab(${x.map((v) => v.toFixed(4)).join(' ')})`;
};
const SCALE = Array.from({ length: 6 }, (_, i) => tone(i / 5));

const sunny = S.R.top >= S.L.top ? S.R : S.L;
/** Up a face's gap in summer: the air from the intake to the outlet, over the street's temperature. */
const rising = (lang: Lang, face: typeof sunny, keys: string[]): Chart => {
	const span = face.top - SUMMER_DAY.street;
	const lo = SUMMER_DAY.street - 0.56 * span;
	const hi = face.top + 0.2 * span;
	const s = (x: number) => (x - lo) / (hi - lo);
	return {
		kind: 'profile',
		air: Array.from({ length: 32 }, (_, i) => s(face.at((GAP_H * i) / 31))),
		base: s(SUMMER_DAY.street),
		from: s(SUMMER_DAY.street),
		to: s(face.top),
		scale: SCALE,
		ends: say.ends[lang] as [string, string],
		marks: [`${n0(SUMMER_DAY.street)} °C`, `${n0(face.top)} °C`],
		keys
	};
};
/** Through the two skins of the sunlit face in winter: the street, the air between them, the rooms. */
const through = (lang: Lang): Chart => {
	const top = Math.max(W.tL, W.tR);
	const span = top - WINTER_DAY.street;
	const lo = WINTER_DAY.street - 0.12 * span;
	const hi = Math.max(top, WINTER_DAY.room) + 0.12 * span;
	const s = (x: number) => (x - lo) / (hi - lo);
	return {
		kind: 'wall',
		street: s(WINTER_DAY.street),
		room: s(WINTER_DAY.room),
		gaps: [s(top), s(top)],
		tones: [tone(1), tone(1)],
		scale: SCALE,
		words: say.words[lang] as [string, string, string]
	};
};

// The street's temperature is the day's condition, so it stands in the title; the two rows are what the
// facade makes of it, each by the mark the chart draws it with.
const deg = (x: number) => `${n0(x)}${DEG}`;
const summerReading = (lang: Lang): Reading => ({
	title: say.summer[lang](deg(SUMMER_DAY.street)),
	rows: [
		[say.rising[lang], `${n0(SUMMER_DAY.street)} → ${deg(sunny.top)}`],
		[say.out[lang], `${n0(S.carried)}\u00a0kW`]
	],
	chart: rising(lang, sunny, ['grad', 'fill'])
});
const winterReading = (lang: Lang): Reading => ({
	title: say.winter[lang](deg(WINTER_DAY.street)),
	rows: [
		[say.gap[lang], deg(Math.max(W.tL, W.tR))],
		[say.rooms[lang], deg(WINTER_DAY.room)]
	],
	chart: through(lang)
});
/** The two seasons at once, each by the face it stands on: summer the left, winter the right. */
const bothReading = (lang: Lang): Reading => ({
	title: say.both[lang](deg(SUMMER_DAY.street), deg(WINTER_DAY.street)),
	rows: [
		[say.gapS[lang], `${n0(SUMMER_DAY.street)}–${deg(S.L.top)}`],
		[say.gapW[lang], deg(W.tR)]
	],
	chart: rising(lang, S.L, ['grad', 'blank'])
});
const readings = (lang: Lang) => ({ summer: summerReading(lang), winter: winterReading(lang), both: bothReading(lang) });
const READ = { en: readings('en'), ko: readings('ko') };

// The year (s): summer, the turn to winter, winter, the turn back.
const HOLD = 4.0;
const TURN = 4.2;
const STAY = 5.8;
const BACK = 4.0;
const YEAR = HOLD + TURN + STAY + BACK;
/** How far the wave has gone when the vents are all shut (and, on the way back, still are). */
const SHUT = 0.9;
/** The page's scroll (in windows) over which it takes the year on to winter: within what the frame stays on
 *  screen for. */
const SCROLL = [0.06, 0.44];
/** A wave that starts and ends gently and runs evenly between. */
const run = (a: number, b: number, t: number) => {
	const k = clamp((t - a) / (b - a));
	const e = 0.12;
	const v = 1 / (1 - e);
	return k < e ? (v * k * k) / (2 * e) : k > 1 - e ? 1 - (v * (1 - k) * (1 - k)) / (2 * e) : v * (k - e / 2);
};

/** Noise that tiles: two smooth fields and a finer one (256 × 256). */
const tile = () => {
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
	const c = [field(64), field(128)];
	for (let y = 0; y < N; y++)
		for (let x = 0; x < N; x++) {
			const i = (y * N + x) * 4;
			out[i] = 255 * (0.6 * a[0](x, y) + 0.28 * a[1](x, y) + 0.12 * a[2](x, y));
			out[i + 1] = 255 * (0.6 * b[0](x, y) + 0.28 * b[1](x, y) + 0.12 * b[2](x, y));
			out[i + 2] = 255 * (0.65 * c[0](x, y) + 0.35 * c[1](x, y));
			out[i + 3] = 255;
		}
	return out;
};
/** The texture unit the noise is on: past the frame's own files, its film and the light it may spill. */
const UNIT = 8;

export const openG10 = {
	frag,
	more: { uAlt: 'w.webp' } as Record<string, string>,
	own: {
		stem: 'own/open-g10',
		focus: [0.75, 0.5] as [number, number],
		upright: [0.313, 0, 0.61, 0.96] as [number, number, number, number],
		ink: OPEN_DSF_WARM,
		film: { box: [0.12, 0.2, 0.8, 0.8], matte: 0 }
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
		const u = U(gl, prog);
		const tex = gl.createTexture();
		gl.activeTexture(gl.TEXTURE0 + UNIT);
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, tile());
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.uniform1i(u('uAir'), UNIT);
		let t0 = -1;
		let pass = 0;
		let up = 0;
		let stay = 0;
		let sun = 0;
		let warm = 0;
		let fell = 0;
		let falling = 0;
		let back = false;
		let moves = false;
		let both = false;
		// (the panel's run draws nothing: it speaks for the frame before the canvas does)
		const paper = gl === noGL;
		return {
			frame(t, dt) {
				if (t0 < 0) t0 = t;
				// (held still from its first frame; a moving frame drawn twice in one instant goes on moving)
				moves ||= dt > 0;
				both = !moves;
				if (both) {
					up = 40;
					stay = 4;
					sun = 0.46;
					warm = 1;
				} else {
					const y = (t - t0) % YEAR;
					const clock = run(HOLD, HOLD + TURN, y) - run(HOLD + TURN + STAY, YEAR, y);
					const page = typeof window === 'undefined' ? 0 : clamp((window.scrollY / window.innerHeight - SCROLL[0]) / (SCROLL[1] - SCROLL[0]));
					const want = Math.max(clock, page);
					const was = pass;
					pass += clamp(want - pass, -dt / 1.1, dt / 1.1);
					// which way it goes on from is settled at either end, so a reader who turns back midway unwinds what they saw
					if (pass <= 0) back = false;
					else if (pass >= 1) back = true;
					// leaves come down while the season goes on to winter, and a moment longer
					falling += ((pass > was && pass > 0.6 ? 1 : 0) - falling) * Math.min(1, dt / 0.45);
					fell = falling > 0.01 ? fell + dt : 0;
					up += dt * SHOWN;
					stay += dt * pass;
					// the sun sets out as the wave nears the roof, and keeps on until the summer is back
					sun = pass > (sun > 0 ? 0.02 : 0.7) ? sun + dt / 6.6 : 0;
					warm += (clamp((pass - 0.35) / 0.5) - warm) * Math.min(1, dt / 2.4);
				}
				gl.uniform1f(u('uPass'), pass);
				gl.uniform1f(u('uBack'), !both && back ? 1 : 0);
				gl.uniform1f(u('uBoth'), both ? 1 : 0);
				gl.uniform1f(u('uCome'), both || shown ? 200 : -20 + (t - t0) * 52);
				gl.uniform2f(u('uUp'), up * S.L.v, up * S.R.v);
				gl.uniform1f(u('uStay'), stay);
				gl.uniform1f(u('uSun'), sun);
				gl.uniform1f(u('uWarm'), warm);
				gl.uniform2f(u('uFall'), fell, both ? 0 : falling);
			},
			reading(lang: Lang): Reading {
				if (paper) return matchMedia('(prefers-reduced-motion: reduce)').matches ? READ[lang].both : READ[lang].summer;
				return READ[lang][both ? 'both' : pass >= SHUT ? 'winter' : 'summer'];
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
	en: 'A glass office tower seen from the street corner looking up, standing among lower office buildings and street trees under a deep blue sky, as the year passes over it. In summer the trees are in full leaf and pale blinds are lowered between the two layers of glass. Air is drawn as light: broad soft streams sweep in from the pavement through the louvres above the lobby, rise behind the mullions storey after storey, clear white at the bottom and pale amber at the top, and drift out through the louvres under the roof into the sky. Then winter climbs the building like a wave. The lower louvres shut blade by blade, the last of the air rises away and leaves at the top, and behind it the blinds go up window by window and the low sun fills the rooms, storey after storey, until the louvres under the roof shut too; in the street the leaves turn gold and fall. Through the winter noon the light of the low sun crosses the right-hand face, falling deep into each room and leaving it warm, while the air shut between the two layers of glass goes round slowly in its place. Then the vents open, young leaves come out, the air climbs from the street again, and it is summer. The panel follows: in summer the temperature outside, that of the air between the panes from bottom to top, and the heat leaving at the top; in winter the temperatures outside, between the sunlit panes and in the rooms.',
	ko: '길모퉁이에서 올려다본 유리 업무 타워가 낮은 사무동들과 가로수 사이, 짙푸른 하늘 아래 서 있고, 그 위로 한 해가 지나간다. 여름에는 가로수 잎이 무성하고, 두 겹 유리 사이에 밝은 블라인드가 내려와 있다. 공기는 빛으로 보인다. 폭 넓고 부드러운 빛의 띠가 보도에서 로비 위 루버로 휘어 들어와 창틀 뒤에서 층층이 오르고, 아래에서는 맑은 흰빛, 위에서는 옅은 호박색을 띠며 지붕 아래 루버로 나가 하늘로 흩어진다. 이어 겨울이 물결처럼 건물을 타고 오른다. 아래 루버가 한 장씩 닫히고, 남은 공기가 위로 올라가 꼭대기로 빠져나가고, 그 뒤를 따라 창마다 블라인드가 걷히며 낮은 해가 방을 층층이 채운다. 마지막으로 지붕 아래 루버도 닫히고, 거리에서는 잎이 금빛으로 물들었다가 진다. 겨울 한낮 동안 낮은 해의 볕이 오른쪽 면을 가로질러 지나가며 방 깊숙이 들고, 지나간 방은 데워진 채 남는다. 두 겹 유리 사이에 갇힌 공기는 제자리에서 느리게 돈다. 그리고 루버가 열리고 새잎이 돋고 거리에서부터 다시 공기가 오르며 여름이 돌아온다. 패널도 함께 바뀐다. 여름에는 바깥 기온, 유리 사이 공기의 아래에서 위까지 온도, 꼭대기로 나가는 열을, 겨울에는 바깥 기온, 볕 받는 유리 사이 공기와 실내의 온도를 보인다.'
};
/** Its still, and the frame with motion reduced: both seasons on the one tower. */
export const openG10StillAlt = {
	en: 'A glass office tower seen from the street corner looking up, under a deep blue sky, in two seasons at once, its corner between them. On the left it is summer: the street trees are in leaf, blinds are lowered behind the glass, and broad soft streams of air, drawn as light, sweep in from the pavement through the louvres above the lobby, rise storey after storey from clear white to pale amber, and leave through the louvres under the roof. On the right it is winter: the trees are bare, both bands of louvres are shut, the blinds are up, and the low sun fills the rooms with warm light. The panel gives the temperature outside in each season and that of the air between the panes.',
	ko: '길모퉁이에서 올려다본 유리 업무 타워가 짙푸른 하늘 아래 두 계절을 함께 보인다. 건물 모서리가 두 계절의 경계다. 왼쪽은 여름이다. 가로수 잎이 무성하고, 유리 뒤에 블라인드가 내려와 있으며, 빛으로 그린 폭 넓고 부드러운 공기의 띠가 보도에서 로비 위 루버로 휘어 들어와 층층이 오르며 맑은 흰빛에서 옅은 호박색으로 바뀌고, 지붕 아래 루버로 나간다. 오른쪽은 겨울이다. 가로수는 잎이 지고, 위아래 루버가 닫혔고, 블라인드가 걷혀 낮은 해가 방마다 따뜻한 빛을 채운다. 패널에는 두 계절의 바깥 기온과 유리 사이 공기의 온도가 나온다.'
};
