// The opening frame as an office tower that breathes in the sun (`?open=g5`, a clear winter midday; `?open=g6`, a
// clear late autumn afternoon, is open-g6.ts and the same frame with its own day). The same tower and the same
// way of drawing its air as g3b (open-g3b.ts): one glass tower seen from the street corner, looking up, its
// facade two skins of glass a little under a metre apart, open to the street at the bottom (a band of louvres
// over the lobby) and to the sky at the top (a band of louvres under the roof); flow lines come together out of
// the street into the intake, rise side by side up the gap on both faces and turn out through the exhaust into
// the sky, coloured by the air's temperature. By day the gap is driven by the sun: it comes through the outer
// skin and is caught by the blinds lowered in the gap, which give most of it to the air around them. The air
// warms far more than it does at night on the rooms' heat alone, rises faster and carries out several times
// as much. Each face has its own sun: the face the sun stands square to warms most and moves fastest; the other
// takes what the sky and the ground give it and what sun it gets at a slant, and its lines stay cooler and slower.
//
// Files (own/open-g5…, own/open-g6…, MEDIA.md): the photograph (g3c's, its light and hour changed: the geometry
// sits on g3c's within a pixel) and its plate; `-d.png` (as g3c's) red the glass of the two faces between the
// intake and the roof, green the sky, blue what is not the tower; `.mp4` a still of the photograph (a clear sky
// does not move); the upright cut as g3's.
//
// The model behind the panel (and the depth of the colour): g3b's, one-dimensional along the gap's height and
// per metre of facade, solved for each face on its own, with the sun's heat added to what the gap's air takes
// up each metre of height. The sun on each face is a clear-sky model (ASHRAE's: the beam through the clear air
// at the sun's height, the sky's diffuse light taken as even, the ground's reflection at 0.2) at the hour and
// day, in Seoul, the faces facing south-south-east (the right) and west-south-west (the left). Of what falls on
// the glass the outer pane lets 0.8 through, the blinds take up half of that, and 0.7 of what they take up goes
// to the gap's air (the rest goes back out as radiation, or on into the rooms): 0.28 of the sun on the face.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { U, clamp, type Reading, type Run } from '../types.js';

// The tower (assumed, measured off the photograph in storeys, as g3b): sixteen storeys of gap above the
// intake, the exhaust band one storey more, 4 m each; each face 36 m wide; the gap 0.9 m deep.
const STOREY = 4;
const GAP_H = 16 * STOREY;
const FACE_H = 17 * STOREY;
const FACE_W = 36;
const DEPTH = 0.9;
// The rooms held at 22 °C; the skins as g3b's (the inner a low-e double glazing, the outer a single clear pane,
// its film on the gap's side in series with the street's).
const ROOM = 22;
const U_IN = 1.8;
const U_OUT = 1 / (1 / 3.5 + 1 / 20);
const FREE = 0.5;
const CD = 0.6;
const GRATINGS = 16;
const G = 9.81;
const CP = 1006;
const RHO = 1.2;
/** Of the sun on a face, what the gap's air takes up: through the outer pane (0.8), on the blinds (0.5), to
 *  the air (0.7). */
const GAIN = 0.8 * 0.5 * 0.7;
// The site and the faces (degrees from north, clockwise).
const LAT = 37.57;
const LON = 126.98;
const RIGHT_AZ = 165;
const LEFT_AZ = 255;

/** A day of the frame: the date (day of the year), the clock (Korean time, hours), the street's temperature and
 *  ASHRAE's clear-sky coefficients for the month (A W/m², B, C). */
export type Day = {
	doy: number;
	clock: number;
	street: number;
	a: number;
	b: number;
	c: number;
};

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

/** Solve one face's gap with the sun's heat q (W/m² to the air): flow (m/s), the length over which the air takes
 *  up its heat, the air's temperature at the top and at any height, and the heat it carries out (W per metre). */
const solve = (street: number, q: number) => {
	let v = 0.3;
	let lam = 1;
	let top = street;
	const eq = (U_IN * ROOM + U_OUT * street + q) / (U_IN + U_OUT);
	for (let i = 0; i < 200; i++) {
		const m = RHO * v * DEPTH;
		lam = (m * CP) / (U_IN + U_OUT);
		top = eq + (street - eq) * Math.exp(-GAP_H / lam);
		const mean = eq + ((street - eq) * lam * (1 - Math.exp(-GAP_H / lam))) / GAP_H;
		const dp = RHO * G * (((mean - street) / (mean + 273.15)) * GAP_H + ((top - street) / (top + 273.15)) * (FACE_H - GAP_H));
		const k = 2 * (DEPTH / (CD * FREE)) ** 2 + GRATINGS;
		v = 0.5 * v + 0.5 * Math.sqrt(Math.max((2 * dp) / (RHO * k), 1e-6));
	}
	const at = (z: number) => eq + (street - eq) * Math.exp(-z / lam);
	return { v, lam, top, at, carried: RHO * v * DEPTH * CP * (top - street) };
};

/** How much faster than the air the smoke is shown rising: by day the air takes about a minute to climb the
 *  tower; at twelve times its speed a climb takes five to seven seconds, as g3b's at night. */
const SHOWN = 12;

/** The air's temperature as colour, as g3b's: the street's blue-grey to a soft amber, one scale for both faces
 *  and the panel (0 the street, 1 the warmest air at the top of either face's gap). */
export const OPEN_DAY_COLD = { l: 0.8, c: 0.05, h: 240 };
export const OPEN_DAY_WARM = { l: 0.83, c: 0.11, h: 62 };
const lab = (k: { l: number; c: number; h: number }) => [k.l, k.c * Math.cos((k.h * Math.PI) / 180), k.c * Math.sin((k.h * Math.PI) / 180)];
const glsl = (k: { l: number; c: number; h: number }) =>
	lab(k)
		.map((x) => x.toFixed(4))
		.join(', ');
const tone = (f: number) => {
	const [c, w] = [lab(OPEN_DAY_COLD), lab(OPEN_DAY_WARM)];
	return `oklab(${c.map((x, i) => (x + (w[i] - x) * f).toFixed(4)).join(' ')})`;
};

// The faces in the wide photograph (g3b's homographies: the photograph's geometry is g3c's).
const LEFT = [-8.42754, -0.26571, 4.44168, 0.38533, 1.39803, -1.37881, -2.84216, -0.251532, 1];
const RIGHT = [2.79052, 0.00708334, -1.71949, 0.136672, -0.659868, 0.455175, -1.05561, 0.13598, 1];
const mat = (m: number[]) => `mat3(${[0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => m[i].toFixed(6)).join(', ')})`;

/** The frame's shader for a day: each face's rise, how far its air warms (of the warmer face's) and how strongly
 *  its lines are drawn. */
const shaderFor = (rise: [number, number], reach: [number, number], amp: [number, number]) => `${HEAD}
uniform float uOn; // how far the air's front has come, from the street below the intake (0) to well above the roof (1)
uniform vec2 uLam; // each face's gap height over the length in which its air takes up the heat (left, right)
const mat3 LEFT = ${mat(LEFT)};
const mat3 RIGHT = ${mat(RIGHT)};
const float FW = ${FACE_W.toFixed(1)}, FH = ${FACE_H.toFixed(1)}, GAP = ${GAP_H.toFixed(1)}, STOREY = ${STOREY.toFixed(1)};
// each face's air as shown: its rise (m/s), how far it warms by the top of the gap of all the warmer face's
// does, and how strongly its lines are laid on (left, right)
const vec2 RISE = vec2(${rise.map((x) => x.toFixed(3)).join(', ')});
const vec2 REACH = vec2(${reach.map((x) => x.toFixed(3)).join(', ')});
const vec2 AMP = vec2(${amp.map((x) => x.toFixed(3)).join(', ')});
float haloGate(vec2 q) { return 0.0; }
vec2 onFace(mat3 m, vec2 w) { vec3 f = m * vec3(w, 1.0); return abs(f.z) < 1e-5 ? vec2(-1.0) : f.xy / f.z; }
vec2 facade(vec2 w) {
	vec2 r = onFace(RIGHT, w);
	if (r.x >= 0.0) return vec2(FW + r.x * FW, r.y * FH);
	vec2 l = onFace(LEFT, w);
	return vec2(l.x * FW, l.y * FH);
}
// the face a point across the facade is on: 0 the left, 1 the right
float sideOf(float x) { return step(FW, x); }
float pick(vec2 v, float x) { return mix(v.x, v.y, sideOf(x)); }
// How far the air at a height has warmed, on the scale of the warmer face's top (0 … 1).
float warmed(float z, float x) {
	float lam = pick(uLam, x);
	float k = z >= GAP ? 1.0 : (1.0 - exp(-max(z, 0.0) / GAP * lam)) / (1.0 - exp(-lam));
	return k * pick(REACH, x);
}
// Rising air drawn as g3b draws it: flow lines up the gap with pulses carried up at the face's shown rise.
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
const vec3 COLD = vec3(${glsl(OPEN_DAY_COLD)});
const vec3 WARM = vec3(${glsl(OPEN_DAY_WARM)});
vec3 warm(float k) { return labToLin(mix(COLD, WARM, clamp(k, 0.0, 1.0))); }
// The same colour where the glass behind is bright with sun: the light scale would vanish into it, so there the
// line is drawn darker than the glass (its hue kept, a little more of it), as smoke reads against a lit wall.
vec3 against(float k, float bgL) {
	vec3 c = mix(COLD, WARM, clamp(k, 0.0, 1.0));
	float d = smoothstep(0.42, 0.66, bgL);
	c.x = mix(c.x, bgL - 0.3, d);
	c.yz *= 1.0 + 0.3 * d;
	// (chroma that does not fit is brought down, the hue held)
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
	vec3 c = plate(p, d.b);
	vec3 lin = toLin(c);
	vec2 w = wide(p);
	float t = uTime;
	float on = smoothstep(0.0, 0.25, uRead);
	vec2 m = facade(w);
	float mpp = min(fwidth(m.x), 1.0);
	vec2 r = onFace(RIGHT, w), l = onFace(LEFT, w);
	if (d.r > 0.003) {
		float k = warmed(m.y, m.x);
		float front = arrive(m.y);
		float g = abs(fract(m.y / STOREY + 0.5) - 0.5) * STOREY;
		float wl = max(0.12, 1.1 * mpp);
		float a = (m.y > GAP ? outField(m.x, m.y, t, m.x < FW ? -1.0 : 1.0, wl) : fieldW(m.x, m.y, t, wl) * corners(m.x)) * (0.8 + 0.2 * smoothstep(0.05, 0.45, g));
		float lum = dot(lin, vec3(0.2126, 0.7152, 0.0722));
		lin = mix(lin, against(k, toLab(c).x), clamp(a * 1.5 * pick(AMP, m.x) * mix(0.75, 1.3, smoothstep(0.03, 0.35, lum)) * d.r * front * on, 0.0, 0.9));
	} else if (d.g > 0.003) {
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
		lin = mix(lin, warm(kk), clamp(s * 0.9 * d.g * on, 0.0, 0.8));
	} else {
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
		lin = mix(lin, warm(0.0), clamp(s * 2.0 * on * (1.0 - 0.85 * d.b), 0.0, 0.8));
	}
	o = vec4(finish(grain(under(toSrgb(lin), p), d.r), p), 1.0);
}`;

const say = {
	title: { en: 'Sun-warmed air rising between the glass skins', ko: '햇볕에 데워져 두 겹 유리 사이로 오르는 공기' },
	temp: { en: 'Air in the sunlit gap', ko: '볕 받는 면의 공기층' },
	street: { en: 'Street', ko: '길거리' },
	heat: { en: 'Heat both faces carry out', ko: '두 면이 실어 내는 열' },
	sun: { en: 'Sun on the glass', ko: '유리에 닿는 햇볕' },
	ends: { en: ['Intake', 'Outlet'], ko: ['흡기구', '배기구'] }
};

const BEAT = 0.1;
const COME = 2.2;

/** A frame of the tower on a day: its model worked out, its shader made the first time it is asked for. */
export const dayFrame = (day: Day, stem: string) => {
	const qL = onFace(day, LEFT_AZ);
	const qR = onFace(day, RIGHT_AZ);
	const L = solve(day.street, GAIN * qL);
	const R = solve(day.street, GAIN * qR);
	// the face the sun stands squarer to: its air is the panel's
	const sunny = R.top >= L.top ? R : L;
	const sun = R.top >= L.top ? qR : qL;
	const span = sunny.top - day.street;
	const reach: [number, number] = [(L.top - day.street) / span, (R.top - day.street) / span];
	// the shaded face's lines laid on more faintly, by the square of how much less it carries: its pale lines on the
	// darker glass would otherwise stand out more than the warm ones on the sunlit face
	const most = Math.max(L.carried, R.carried);
	const amp: [number, number] = [0.4 + 0.6 * (L.carried / most) ** 2, 0.4 + 0.6 * (R.carried / most) ** 2];
	const carried = ((L.carried + R.carried) * FACE_W) / 1000;
	let shader = '';
	const chart = (lang: Lang) => {
		// the street's line as far in from the left as g3b's puts it, however much the air warms
		const lo = day.street - 0.56 * (sunny.top - day.street);
		const hi = sunny.top + 0.2 * (sunny.top - day.street);
		const n = 32;
		const s = (x: number) => (x - lo) / (hi - lo);
		return {
			kind: 'profile' as const,
			air: Array.from({ length: n }, (_, i) => s(sunny.at((GAP_H * i) / (n - 1)))),
			base: s(day.street),
			from: s(day.street),
			to: s(sunny.top),
			scale: Array.from({ length: 6 }, (_, i) => tone(i / 5)),
			ends: say.ends[lang] as [string, string],
			// the dashed line is named under it (its row gives way to the sun's, so that the panel keeps three rows);
			// the sun's row has no mark in the chart, so it keeps an empty one that its name starts with the others'
			marks: [`${say.street[lang]} ${day.street.toFixed(1)}`, `${sunny.top.toFixed(1)} °C`] as [string, string],
			keys: ['grad', 'blank', 'fill'] as const
		};
	};
	const CHART = { en: chart('en'), ko: chart('ko') };
	return {
		/** What the model gives, for the notes and the checks. */
		model: { qL, qR, L, R, carried },
		scene: {
			get frag() {
				return (shader ||= shaderFor([L.v * SHOWN, R.v * SHOWN], reach, amp));
			},
			more: {} as Record<string, string>,
			own: {
				stem,
				focus: [0.75, 0.5] as [number, number],
				upright: [0.313, 0, 0.61, 0.96] as [number, number, number, number],
				ink: OPEN_DAY_WARM,
				film: { box: [0.12, 0.2, 0.8, 0.8], matte: 0 }
			},
			create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
				const u = U(gl, prog);
				gl.uniform2f(u('uLam'), GAP_H / L.lam, GAP_H / R.lam);
				let t0 = -1;
				return {
					frame(t, dt) {
						if (t0 < 0) t0 = t;
						gl.uniform1f(u('uOn'), dt === 0 || shown ? 1 : clamp((t - t0 - BEAT) / COME));
					},
					reading(lang: Lang): Reading {
						return {
							title: say.title[lang],
							rows: [
								[say.temp[lang], `${day.street.toFixed(1)} → ${sunny.top.toFixed(1)} °C`],
								[say.sun[lang], `${Math.round(sun)} W/m²`],
								[say.heat[lang], `${Math.round(carried)} kW`]
							],
							chart: CHART[lang]
						};
					}
				};
			}
		}
	};
};

// A clear winter midday: 21 December at 12:32, when the sun is due south and 29° up (Seoul); the street at
// 2 °C (a clear day, −6 °C at dawn); December's clear-sky coefficients.
export const G5_DAY: Day = { doy: 355, clock: 12 + 32 / 60, street: 2, a: 1233, b: 0.142, c: 0.057 };
const g5 = dayFrame(G5_DAY, 'own/open-g5');
export const openG5 = g5.scene;
export const openG5Model = g5.model;

/** What the frame shows, for those who cannot see it. */
export const openG5Alt = {
	en: 'A glass office tower on a clear winter midday, seen from the street corner looking up, standing among lower office buildings under a deep blue cloudless sky. The low sun falls straight on its wider right-hand face, where pale blinds lowered between its two layers of glass catch the light; the narrower left-hand face is in soft shade. Fine blue-grey lines come together out of the street in front of the lobby into the band of louvres above it, then rise side by side up the gap on both faces, brighter stretches moving up along them, faster and warmer on the sunlit face, turning a soft amber toward the top. At the roof they turn out through the top band of louvres, away from the facade, and rise on into the sky as faint amber wisps that thin away. The panel shows how much the air warms on the sunlit face between the intake and the outlet, the street’s temperature, the heat both faces carry away and the sun on the glass.',
	ko: '구름 없는 짙푸른 겨울 한낮, 길모퉁이에서 올려다본 유리 업무 타워가 낮은 사무동들 사이에 서 있다. 낮게 뜬 해가 넓은 오른쪽 면에 정면으로 들고, 두 겹 유리 사이에 내린 밝은 블라인드가 햇빛을 받는다. 좁은 왼쪽 면은 옅은 그늘에 있다. 로비 앞 길거리에서 청회색 가는 선들이 모여들어 로비 위 루버 띠로 들어가고, 두 면 모두에서 그 틈을 따라 나란히 오른다. 선을 따라 밝은 마디가 위로 흘러가는데, 볕 받는 면에서 더 빠르고 더 따뜻하며, 위로 갈수록 부드러운 호박색으로 바뀐다. 지붕에 이르면 선들은 맨 위 루버 띠를 지나 외벽 바깥으로 꺾이고, 옅은 호박색 가닥이 되어 하늘로 오르며 흩어진다. 패널에는 볕 받는 면의 공기가 흡기구에서 배기구까지 얼마나 데워지는지, 길거리 기온, 두 면이 실어 내는 열, 유리에 닿는 햇볕이 표시된다.'
};
