// The opening frame as an office tower that breathes, drawn as g3 (`?open=g3b`; g3 is open-g3.ts) with the
// air's way in and out drawn too. Blue hour on a late-autumn evening in a business district, one glass tower
// seen from the street corner, looking up. Its facade has two skins of glass a little under a metre apart, and
// the air between them is open to the street at the bottom (a band of louvres over the lobby) and to the sky
// at the top (a band of louvres under the roof). The offices are heated; the heat they lose through the inner
// skin warms the air in the gap, and the warm air, lighter than the air outside, rises through all sixteen
// storeys and leaves through the top louvres: the stack effect. It is drawn as a smoke test shows it: flow
// lines side by side up the gap on both faces, in the gap's own perspective, with brighter stretches carried
// up them at the air's (shown) speed. Below the gap the same lines come together out of the street in front
// of the lobby into the intake louvres, wider apart the further down, so the air is seen drawn in; at the top
// they turn, through the exhaust louvres, out from the face and away up into the sky. The colour is the air's
// temperature, on the same scale as the panel's profile: the street's blue-grey where the air comes in, a
// soft amber where it leaves. As the frame starts the air's front comes from the street, into the intake,
// up the gap floor by floor and out at the top.
//
// Files (own/open-g3b…, MEDIA.md; the photograph, its film, data and upright cut are g3’s): the photograph and its plate; `-d.png` red the glass of the two faces
// between the intake and the roof (soft at its edges, the trees and lamp posts in front of it taken
// out), green the sky (where the air leaving the top may show), blue where the film moves (everything
// but the tower); `.mp4` the film: the clouds drifting and the street, the tower held to the
// photograph.
//
// The model behind the panel (and the depth of the colour): one-dimensional, along the gap's height,
// per metre of facade. The air comes in at the outdoor temperature; each metre of height it gains what
// the inner skin lets through from the rooms and loses what the outer skin lets out to the street, and
// the flow that carries it is set where the stack pressure of the whole column of warm air meets the
// pressure lost through the two louvre bands and the grating walkway at every floor. That flow and the
// temperatures are solved together. The sun is down, so the gap has only the rooms' heat: the same
// model by day, with the sun absorbed on the blinds in the gap, carries several times as much.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { U, clamp, type Reading, type Run } from '../types.js';

// The tower (assumed, measured off the photograph in storeys): sixteen storeys of gap above the
// intake, the exhaust band one storey more, 4 m each; each face 36 m wide; the gap 0.9 m deep.
const STOREY = 4;
const GAP_H = 16 * STOREY;
const FACE_H = 17 * STOREY;
const FACE_W = 36;
const DEPTH = 0.9;
// The evening (Seoul, 25 November, 17:40, twenty-five minutes after sunset): the rooms held at 22 °C,
// the street at 7.8 °C (a clear late-autumn day, −1 °C at dawn and 9 °C mid-afternoon).
const ROOM = 22;
const STREET = 7.8;
// The skins, between the gap's air and each side: the inner a low-e double glazing in aluminium frames
// (W/m²K, the room's surface film included); the outer a single clear pane, its film on the gap's side
// (convection and radiation together) in series with the street's.
const U_IN = 1.8;
const U_OUT = 1 / (1 / 3.5 + 1 / 20);
// The flow's way: each louvre band has a free area of 0.5 m² per metre of facade (discharge 0.6), and
// each floor's walkway grating costs one velocity head.
const FREE = 0.5;
const CD = 0.6;
const GRATINGS = 16;
const G = 9.81;
const CP = 1006;
const RHO = 1.2;

/** Solve the gap: flow (m/s in the gap), the air's temperature at the top, and the heat it carries out
 *  (W per metre of facade). */
const solve = () => {
	let v = 0.3;
	let lam = 1;
	let top = STREET;
	for (let i = 0; i < 80; i++) {
		const m = RHO * v * DEPTH;
		lam = (m * CP) / (U_IN + U_OUT);
		const eq = (U_IN * ROOM + U_OUT * STREET) / (U_IN + U_OUT);
		top = eq + (STREET - eq) * Math.exp(-GAP_H / lam);
		const mean = eq + ((STREET - eq) * lam * (1 - Math.exp(-GAP_H / lam))) / GAP_H;
		// the stack: the column of gap air against the street's, the exhaust band at the top's temperature
		const dp = RHO * G * (((mean - STREET) / (mean + 273.15)) * GAP_H + ((top - STREET) / (top + 273.15)) * (FACE_H - GAP_H));
		const k = 2 * (DEPTH / (CD * FREE)) ** 2 + GRATINGS;
		v = 0.5 * v + 0.5 * Math.sqrt(Math.max((2 * dp) / (RHO * k), 1e-6));
	}
	const eq = (U_IN * ROOM + U_OUT * STREET) / (U_IN + U_OUT);
	const at = (z: number) => eq + (STREET - eq) * Math.exp(-z / lam);
	return { v, lam, top, at, carried: RHO * v * DEPTH * CP * (top - STREET) };
};
const GAP = solve();
/** The heat the two faces in view carry up and out (kW). */
const CARRIED = (GAP.carried * FACE_W * 2) / 1000;
/** How much faster than the air the smoke is shown rising: the air takes two and a half minutes to
 *  climb the tower; at twenty-four times its speed a climb takes six seconds, so that the movement up the
 *  lines is seen at any moment, not only while the front comes up. */
const SHOWN = 24;

/** The air's temperature as colour (OKLCH, mixed in OKLab): the street's blue-grey where the gap's air is
 *  as cold as the street, a soft amber where it is warmest (at the top), and between them in proportion to
 *  how far it has warmed — one scale for the frame and the panel's profile. Low in chroma and laid on
 *  thinly, so it reads as air and not as flame. */
export const OPEN_G3B_COLD = { l: 0.8, c: 0.05, h: 240 };
export const OPEN_G3B_WARM = { l: 0.83, c: 0.11, h: 62 };
export const OPEN_G3B_INK = OPEN_G3B_WARM;
const lab = (k: { l: number; c: number; h: number }) => [k.l, k.c * Math.cos((k.h * Math.PI) / 180), k.c * Math.sin((k.h * Math.PI) / 180)];
/** The scale at `f` (0 cold, 1 warm), mixed in OKLab as the frame mixes it, written for CSS. */
const tone = (f: number) => {
	const [c, w] = [lab(OPEN_G3B_COLD), lab(OPEN_G3B_WARM)];
	return `oklab(${c.map((x, i) => (x + (w[i] - x) * f).toFixed(4)).join(' ')})`;
};

// The faces in the wide photograph: from a point of it (0..1, origin top left) to a face's own
// coordinates (u 0 at its left edge … 1 at its right, v 0 at the top of the intake louvres … 1 at
// the roof): g's homographies (fitted to each face's four corners and checked against its storeys),
// carried into the wider frame, where g's photograph sits at 0.8 of its size from (0.12, 0.2).
const LEFT = [-8.42754, -0.26571, 4.44168, 0.38533, 1.39803, -1.37881, -2.84216, -0.251532, 1];
const RIGHT = [2.79052, 0.00708334, -1.71949, 0.136672, -0.659868, 0.455175, -1.05561, 0.13598, 1];
const mat = (m: number[]) => `mat3(${[0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => m[i].toFixed(6)).join(', ')})`;

let shader = '';
/** The frame's shader, made the first time this way of drawing is asked for. */
const frag = () =>
	(shader ||= `${HEAD}
uniform float uOn; // how far the air's front has come, from the street below the intake (0) to well above the roof (1)
uniform float uLam; // the gap's height over the length in which its air takes up the heat
const mat3 LEFT = ${mat(LEFT)};
const mat3 RIGHT = ${mat(RIGHT)};
const float FW = ${FACE_W.toFixed(1)}, FH = ${FACE_H.toFixed(1)}, GAP = ${GAP_H.toFixed(1)}, STOREY = ${STOREY.toFixed(1)};
// the air's rise as shown (m/s)
const float RISE = ${(GAP.v * SHOWN).toFixed(3)};
float haloGate(vec2 q) { return 0.0; }
// (off the face where the plane's horizon would put it at infinity: the sky branch tries both faces)
vec2 onFace(mat3 m, vec2 w) { vec3 f = m * vec3(w, 1.0); return abs(f.z) < 1e-5 ? vec2(-1.0) : f.xy / f.z; }
// A point's place on the facade in metres (across the face, up from the intake), by the face it is on.
vec2 facade(vec2 w) {
	vec2 r = onFace(RIGHT, w);
	if (r.x >= 0.0) return vec2(FW + r.x * FW, r.y * FH);
	vec2 l = onFace(LEFT, w);
	return vec2(l.x * FW, l.y * FH);
}
// How far the air at a height has warmed, of all it warms by the top of the gap (0 … 1).
float warmed(float z) { return z >= GAP ? 1.0 : (1.0 - exp(-max(z, 0.0) / GAP * uLam)) / (1.0 - exp(-uLam)); }
// Rising air drawn as a smoke test's flow lines: lines up the gap side by side about a metre and a half
// apart, each of one width all the way up (about a quarter of a metre, and never under about a pixel, so a
// small tower — a phone — shows them all the way down), swaying a little; along each, pulses carried up at
// the air's shown speed — a few metres long in every ten, brightening to its upper end and gone just above
// it — so that a still frame shows which way they go (the line keeps its width: nothing narrows like a flame).
float fieldW(float x, float z, float t, float w) {
	float y = z - t * RISE;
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
// The band of intake louvres runs from LOW to the bottom of the gap (metres); the street's air is drawn into
// it from as far down as IN0, in front of the lobby.
const float LOW = -3.2, IN0 = -8.0;
// Below the louvres each line lies further from the tower's near corner than it runs up the gap, by this
// factor (up to 1.3): the lines come together into the band out of the street, more the further down.
float spread(float z) { float h = max(LOW - z, 0.0) / (LOW - IN0); return 1.0 + 0.3 * h * h; }
// At the top each line turns out through the exhaust louvres, away from the near corner, and once out of them
// rises again, warmer than the air outside: it moves some four and a half metres across the face, most steeply
// about two and a quarter metres above the top of the gap (the roof is four). How far it has moved across the face at height z, and its slope.
const float OUT = 4.5, TURN = 3.2;
vec2 bend(float z) { float h = max(z - GAP, 0.0) / TURN; float e = exp(-h * h); return vec2(OUT * (1.0 - e), OUT * 2.0 * h * e / TURN); }
// The line through a point of a face's plane below the gap (x across the faces, z up; the face's side of the
// near corner, -1 left, 1 right), followed up to where it runs up the gap: its place there, how much wider than
// across the gap it is drawn there (so a line that slopes keeps its width across it), and whether it is on the face.
vec3 traced(float x, float z, float side) {
	float f = spread(z);
	float d = side * (x - FW) / f;
	float slope = d * 0.6 * max(LOW - z, 0.0) / ((LOW - IN0) * (LOW - IN0));
	return vec3(FW + side * d, sqrt(1.0 + slope * slope) / f, step(0.0, d) * step(d, FW));
}
// A line's place in the gap, faded at the face's corners: the air is in each face's own gap.
float corners(float x) { return smoothstep(0.0, 0.6, min(x, 2.0 * FW - x)) * smoothstep(0.0, 0.5, abs(x - FW)); }
// The lines leaving at the top (a point of a face's plane above the top of the gap; the face's side of the near
// corner), each turning out by its own amount, from half to one and a half times the curve above, so that the
// outlet reads as air leaving and not as a row of hooks.
float outField(float x, float z, float t, float side, float w) {
	vec2 b = bend(z);
	float y = z - t * RISE;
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
const vec3 COLD = vec3(${lab(OPEN_G3B_COLD).map((x) => x.toFixed(4)).join(', ')});
const vec3 WARM = vec3(${lab(OPEN_G3B_WARM).map((x) => x.toFixed(4)).join(', ')});
// the temperature scale (linear light): 0 the street's air, 1 the air at the top of the gap
vec3 warm(float k) { return labToLin(mix(COLD, WARM, clamp(k, 0.0, 1.0))); }
// where the front is (metres up from the intake), and how strongly a point at height z is drawn as it comes:
// nothing above it, a little brighter just behind it while it rises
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
	// the reading is laid on quickly: how the air arrives is told by its front, not by a fade of the whole
	float on = smoothstep(0.0, 0.25, uRead);
	// the facade's metres and how many of them a pixel spans, taken before any branch (derivatives need
	// every pixel of a quad to run the same code)
	vec2 m = facade(w);
	float mpp = min(fwidth(m.x), 1.0);
	// both faces' planes, for the air that comes to them below and leaves them above and beside
	vec2 r = onFace(RIGHT, w), l = onFace(LEFT, w);
	if (d.r > 0.003) {
		float k = warmed(m.y);
		// the air comes up the gap from the intake as the frame starts
		float front = arrive(m.y);
		// each floor's walkway grating hides a little of the air behind it
		float g = abs(fract(m.y / STOREY + 0.5) - 0.5) * STOREY;
		// in the exhaust band above the gap the lines turn out through the louvres
		float wl = max(0.12, 1.1 * mpp);
		float a = (m.y > GAP ? outField(m.x, m.y, t, m.x < FW ? -1.0 : 1.0, wl) : fieldW(m.x, m.y, t, wl) * corners(m.x)) * (0.8 + 0.2 * smoothstep(0.05, 0.45, g));
		// a little less over the dark spandrels and more over the lit glass, so the smoke reads as one
		// stream over both and not as bars filling the panes
		float lum = dot(lin, vec3(0.2126, 0.7152, 0.0722));
		// laid over the photograph as a tint of the scale's colour (not added light), so the colour still reads
		// over the lit panes
		lin = mix(lin, warm(k), clamp(a * 1.5 * mix(0.75, 1.3, smoothstep(0.03, 0.35, lum)) * d.r * front * on, 0.0, 0.9));
	} else if (d.g > 0.003) {
		// the air leaving the top louvres: the same lines carried on out and up off the face into the sky,
		// spreading a little and thinning away, so that even a still frame says the air goes out and away
		// (kept off the left face's far corner, where the subtitle ends)
		float s = 0.0;
		for (int i = 0; i < 2; i++) {
			vec2 f = i == 0 ? r : l;
			float z = f.y * FH;
			if (f.x < -0.6 || f.x > 1.6 || z < GAP || z > FH + 14.0) continue;
			float x = i == 0 ? FW + f.x * FW : f.x * FW;
			float h = max(z - FH, 0.0);
			s = max(s, outField(x, z, t, i == 0 ? 1.0 : -1.0, 0.14 + 0.03 * h) * arrive(z) * exp(-h / 4.0) * (i == 1 ? smoothstep(0.3, 0.65, (x + bend(z).x) / FW) : 1.0));
		}
		lin = mix(lin, warm(1.0), clamp(s * 0.9 * d.g * on, 0.0, 0.8));
	} else {
		// the street's air drawn in at the intake: out of the street in front of the lobby, the bottom of the
		// same lines coming together into the band of louvres above it and on up into the gap, at the street's
		// colour (the first thing drawn as the frame starts); barely over the street and the buildings round
		// the tower's foot, so that the lines are seen gathering into the band and not fanning out
		float s = 0.0;
		for (int i = 0; i < 2; i++) {
			vec2 f = i == 0 ? r : l;
			float z = f.y * FH;
			if (f.x < -0.6 || f.x > 1.6 || z < IN0 || z > 0.3) continue;
			float x = i == 0 ? FW + f.x * FW : f.x * FW;
			vec3 tr = traced(x, z, i == 0 ? 1.0 : -1.0);
			float a = fieldW(tr.x, z, t, max(0.12, 1.1 * mpp) * tr.y);
			// below the band only the brighter stretches show, coming in out of nothing
			a = mix(a * a, a, smoothstep(LOW - 1.0, LOW, z)) * smoothstep(IN0, 0.5 * (IN0 + LOW), z);
			s = max(s, a * tr.z * corners(tr.x) * arrive(z));
		}
		lin = mix(lin, warm(0.0), clamp(s * 2.0 * on * (1.0 - 0.85 * d.b), 0.0, 0.8));
	}
	o = vec4(finish(grain(under(toSrgb(lin), p), d.r), p), 1.0);
}`);

const say = {
	title: { en: 'Air rising between the tower’s two skins of glass', ko: '타워의 두 겹 유리 사이로 오르는 공기' },
	temp: { en: 'Air in the gap', ko: '공기층의 공기' },
	street: { en: 'Street', ko: '길거리' },
	ends: { en: ['Intake', 'Outlet'], ko: ['흡기구', '배기구'] },
	heat: { en: 'Heat it carries out', ko: '실어 내는 열' }
};

/** The panel's chart: a section standing up the gap, the height upward (the intake at the bottom, the
 *  outlet at the top of the gap above), the temperature across: the gap's air (coloured on the frame's scale) against the
 *  street's (dashed); the area between is what it has taken up. */
const chart = (lang: Lang) => {
	const lo = STREET - 1.4;
	const hi = GAP.top + 0.5;
	const n = 32;
	const s = (x: number) => (x - lo) / (hi - lo);
	const air = Array.from({ length: n }, (_, i) => s(GAP.at((GAP_H * i) / (n - 1))));
	return {
		kind: 'profile' as const,
		air,
		base: s(STREET),
		from: s(STREET),
		to: s(GAP.top),
		scale: Array.from({ length: 6 }, (_, i) => tone(i / 5)),
		ends: say.ends[lang] as [string, string],
		marks: [STREET.toFixed(1), `${GAP.top.toFixed(1)} °C`] as [string, string]
	};
};
const CHART = { en: chart('en'), ko: chart('ko') };

/** Seconds the bare film runs before the air comes up the gap, and how long its front takes from the
 *  street below the intake to well above the roof (about two storeys a tenth of a second). */
const BEAT = 0.1;
const COME = 2.2;

export const openG3b = {
	get frag() {
		return frag();
	},
	more: {} as Record<string, string>,
	own: {
		stem: 'own/open-g3b',
		// the wide frame and the upright cut as g3's
		focus: [0.75, 0.5] as [number, number],
		upright: [0.313, 0, 0.61, 0.96] as [number, number, number, number],
		ink: OPEN_G3B_INK,
		film: { box: [0.12, 0.2, 0.8, 0.8], matte: 0 }
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
		const u = U(gl, prog);
		gl.uniform1f(u('uLam'), GAP_H / GAP.lam);
		let t0 = -1;
		return {
			frame(t, dt) {
				if (t0 < 0) t0 = t;
				// A frame held still (motion reduced), or one already seen, has the air all the way up.
				gl.uniform1f(u('uOn'), dt === 0 || shown ? 1 : clamp((t - t0 - BEAT) / COME));
			},
			reading(lang: Lang): Reading {
				return {
					title: say.title[lang],
					rows: [
						[say.temp[lang], `${STREET.toFixed(1)} → ${GAP.top.toFixed(1)} °C`],
						[say.street[lang], `${STREET.toFixed(1)} °C`],
						[say.heat[lang], `${Math.round(CARRIED)} kW`]
					],
					chart: CHART[lang]
				};
			}
		};
	}
};

/** What the frame shows, for those who cannot see it. */
export const openG3bAlt = {
	en: 'A glass office tower at dusk, seen from the street corner looking up, its floors lit, standing among lower office buildings under a wide deep blue sky with thin clouds drifting. Its facade has two layers of glass with a gap between them. Fine blue-grey lines come together out of the street in front of the lobby into the band of louvres above it, then rise side by side up the gap on both faces, brighter stretches moving up along them, turning a soft amber toward the top. At the roof they turn out through the top band of louvres, away from the facade, and rise on into the sky as faint amber wisps that thin away. The panel shows how much the air warms between the intake and the outlet, the street’s temperature, and the heat the air carries away.',
	ko: '해 진 뒤 옅은 구름이 흐르는 넓은 푸른 하늘 아래, 길모퉁이에서 올려다본 유리 업무 타워가 낮은 사무동들 사이에 서 있다. 층마다 불이 켜져 있다. 외벽은 유리 두 겹 사이에 틈이 있는 이중외피다. 로비 앞 길거리에서 청회색 가는 선들이 모여들어 로비 위 루버 띠로 들어가고, 두 면 모두에서 그 틈을 따라 나란히 오른다. 선을 따라 밝은 마디가 위로 흘러가고, 위로 갈수록 부드러운 호박색으로 바뀐다. 지붕에 이르면 선들은 맨 위 루버 띠를 지나 외벽 바깥으로 꺾이고, 옅은 호박색 가닥이 되어 하늘로 오르며 흩어진다. 패널에는 공기가 흡기구에서 배기구까지 얼마나 데워지는지, 길거리 기온, 공기가 실어 내는 열이 표시된다.'
};
