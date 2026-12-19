// The opening frame as an office tower that breathes, drawn again (`?open=g2`; the first drawing is
// open-g.ts, `?open=g`): the same tower set back in a wider photograph, so it stands clear of the title
// and the panel with open evening sky above it, and its smoke drawn so that a still frame shows which
// way the air goes. Blue hour on a late-autumn evening
// in a business district, one glass tower seen from the street corner, looking up. Its facade has two
// skins of glass a little under a metre apart, and the air between them is open to the street at the
// bottom (a band of louvres over the lobby) and to the sky at the top (a band of louvres under the
// roof). The offices are heated; the heat they lose through the inner skin warms the air in the gap,
// and the warm air, lighter than the air outside, rises through all sixteen storeys and leaves through
// the top louvres: the stack effect. It is drawn as a smoke test shows it: plumes side by side through
// the gap on both faces, in the gap's own perspective (each face's plane, its storeys and its corners),
// a great many fine puffs carried up them, each broad where it starts and narrowing upward as a flame does;
// one warm colour that is pale where the air comes in and deepens floor by floor as it warms; at the top
// the air leaves through the louvres and rises on into the sky, thinning away. Nothing is drawn outside the gap but that.
//
// Files (own/open-g2…, MEDIA.md): the photograph and its plate; `-d.png` red the glass of the two faces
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
 *  climb the tower; at fourteen times its speed a climb takes ten seconds, calm, and quick enough to be
 *  seen rising at a glance. */
const SHOWN = 14;

/** The colour (OKLCH): the landing's red for heat, apart from the offices' yellow light and the blue of
 *  the evening; grey where the air is as cold as the street. */
export const OPEN_G2_INK = { l: 0.66, c: 0.19, h: 32 };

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
uniform float uOn; // how far up the gap the warm air has come (0 … 1, a little past the roof at 1)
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
// Rising air drawn as a smoke test shows it: plumes rising through the gap side by side, about a metre
// and a half apart, each a thin stem over the intake that widens as it climbs and sways a little; along each, long puffs
// of smoke carried up at the air's speed, drawn through with fine streaks. The glass between the plumes is left as it is. \`f\` widens the
// streaks where a pixel covers more of the facade, so they never shrink to a fuzz; \`mpp\` (metres a
// pixel spans) keeps every plume at least about a pixel wide, so a small tower (a phone) shows them
// all the way down and not only where they are widest. Each puff is drawn as a tongue of rising warm
// air: broad and dense at its foot, narrowing to a point above, so even a still frame shows the air
// going up (a bright head trailing a tail below it reads as something running down).
float wisps(float x, float z, float t, float f, float mpp) {
	float y = z - t * RISE;
	float S = 1.4, L = 8.0;
	float ci = floor(x / S);
	float s = 0.0;
	for (int j = -1; j <= 1; j++) {
		float c = ci + float(j);
		float h = hash(vec2(c, 7.0));
		float cx = (c + 0.5) * S + (h - 0.5) * 0.6 + 0.18 * sin(z * 0.11 + h * 6.28 + t * 0.15) + 0.15 * sin(z * 0.27 + h * 13.0);
		float q = y / L + h * 3.7;
		float ph = fract(q);
		float sh = hash(vec2(c, floor(q)));
		float w0 = max(0.05 + 0.009 * z, 0.9 * mpp);
		// a tongue of warm air, as a flame or a wisp of smoke from a stick of incense is: broad and dense
		// where it starts, narrowing upward to a point and thinning out as it goes
		float u = (x - cx) / max(w0 * (1.35 - 1.05 * ph), 0.9 * mpp);
		float puff = smoothstep(0.0, 0.12, ph) * pow(1.0 - ph, 0.7) * step(0.22, sh) * (0.55 + 0.45 * sh);
		s = max(s, exp(-u * u) * (0.05 + 0.95 * puff) * (0.6 + 0.4 * h));
	}
	float lat = x + 0.2 * sin(y * 0.5 + x * 0.9);
	float a = 1.0 - abs(2.0 * vnoise(vec2(lat * 2.6 * f, y * 0.08)) - 1.0);
	return s * (0.6 + 0.6 * pow(a, 3.0));
}
vec3 warm(float k) { return lch(${OPEN_G2_INK.l.toFixed(3)}, 0.06 + ${(OPEN_G2_INK.c - 0.06).toFixed(3)} * pow(k, 0.75), ${OPEN_G2_INK.h.toFixed(1)}); }
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = plate(p, d.b);
	vec3 lin = toLin(c);
	vec2 w = wide(p);
	float t = uTime;
	float on = min(uRead, 1.0);
	// the facade's metres and how many of them a pixel spans, taken before any branch (derivatives need
	// every pixel of a quad to run the same code)
	vec2 m = facade(w);
	float mpp = min(fwidth(m.x), 1.0);
	if (d.r > 0.003) {
		float k = warmed(m.y);
		// the air comes up the gap from the intake as the frame starts
		float front = smoothstep(m.y / FH - 0.08, m.y / FH, uOn * 1.12);
		// each floor's walkway grating hides a little of the air behind it
		float g = abs(fract(m.y / STOREY + 0.5) - 0.5) * STOREY;
		// streaks at least six pixels apart
		float f = min(1.0, 0.38 / max(6.0 * mpp, 0.38));
		float a = wisps(m.x, m.y, t, f, mpp) * (0.85 + 0.15 * k) * (0.8 + 0.2 * smoothstep(0.05, 0.45, g));
		// in the exhaust band above the gap the air is leaving through the louvres
		a *= 1.0 - 0.75 * smoothstep(GAP, GAP + 1.5, m.y);
		// the face's corners: the air is in each face's own gap, not round the corner
		a *= smoothstep(0.0, 0.6, min(m.x, 2.0 * FW - m.x)) * smoothstep(0.0, 0.5, abs(m.x - FW));
		// a little less over the dark spandrels and more over the lit glass, so the smoke reads as one
		// stream over both and not as bars filling the panes
		float lum = dot(lin, vec3(0.2126, 0.7152, 0.0722));
		lin += toLin(warm(k)) * a * 1.5 * mix(0.75, 1.3, smoothstep(0.03, 0.35, lum)) * d.r * front * on;
	} else if (d.g > 0.003) {
		// the air leaving the top louvres: the same wisps carried on up off the roof into the sky, spreading a
		// little and thinning away over some ten metres, so that even a still frame says the air goes up and out
		// (kept off the left face's far corner, where the subtitle ends)
		vec2 r = onFace(RIGHT, w), l = onFace(LEFT, w);
		float s = 0.0;
		for (int i = 0; i < 2; i++) {
			vec2 f = i == 0 ? r : l;
			float z = f.y * FH;
			if (f.x < 0.0 || f.x > 1.0 || z < FH || z > FH + 14.0) continue;
			float x = i == 0 ? FW + f.x * FW : f.x * FW;
			s = max(s, wisps(x + 0.35 * (z - FH) * (f.x - 0.5), z, t, 1.0, 0.0) * exp(-(z - FH) / 4.0) * smoothstep(0.0, 0.6, z - FH) * smoothstep(0.0, 1.5, min(f.x, 1.0 - f.x) * FW) * (i == 1 ? smoothstep(0.35, 0.7, f.x) : 1.0));
		}
		float front = smoothstep(1.0, 1.08, uOn * 1.12);
		lin += toLin(warm(1.0)) * s * 0.45 * d.g * front * on;
	}
	o = vec4(finish(grain(under(toSrgb(lin), p), d.r), p), 1.0);
}`);

const say = {
	title: { en: 'Air rising between the tower’s two skins of glass', ko: '타워의 두 겹 유리 사이로 오르는 공기' },
	temp: { en: 'Bottom to top', ko: '아래에서 위로' },
	heat: { en: 'Heat it carries out', ko: '실어 내는 열' }
};

/** The panel's chart: the gap air's temperature up the height (the ink line) against the street's
 *  (the plain one); the area between is what it has taken up. */
const chart = () => {
	const lo = STREET - 0.6;
	const hi = GAP.top + 0.8;
	const n = 32;
	const s = (x: number) => (x - lo) / (hi - lo);
	const a = Array.from({ length: n }, (_, i) => s(GAP.at((GAP_H * i) / (n - 1))));
	return { kind: 'pair' as const, a, b: a.map(() => s(STREET)) };
};
const CHART = chart();

/** Seconds the bare film runs before the air comes up the gap, and how long it takes to reach the top. */
const BEAT = 0.3;
const COME = 1.0;

export const openG2 = {
	get frag() {
		return frag();
	},
	more: {} as Record<string, string>,
	own: {
		stem: 'own/open-g2',
		focus: [0.75, 0.5] as [number, number],
		upright: [0.416, 0.2, 0.4, 0.8] as [number, number, number, number],
		ink: OPEN_G2_INK,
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
						[say.heat[lang], `${Math.round(CARRIED)} kW`]
					],
					chart: CHART
				};
			}
		};
	}
};

/** What the frame shows, for those who cannot see it. */
export const openG2Alt = {
	en: 'A glass office tower at dusk, seen from the street corner looking up, its floors lit, standing among lower office buildings under a wide deep blue sky with thin clouds drifting. Its facade has two layers of glass with a gap between them. Many fine streaks like smoke rise through that gap side by side on both faces, each made of puffs that are broad and dense where they start and narrow upward to a point; a pale greyish red near the bottom, deepening to a warm red toward the top. Above the roof, faint wisps of the warm air rise on into the sky and thin away. Beside it, the air’s temperature from the bottom of the gap to the top and the heat it carries out.',
	ko: '해 진 뒤 옅은 구름이 흐르는 넓은 푸른 하늘 아래, 길모퉁이에서 올려다본 유리 업무 타워가 낮은 사무동들 사이에 서 있다. 층마다 불이 켜져 있다. 외벽은 유리 두 겹 사이에 틈이 있는 이중외피다. 그 틈을 따라 두 면 모두에서 연기 같은 가는 줄기 여럿이 나란히 오른다. 줄기는 시작이 넓고 짙으며 위로 갈수록 가늘어지는 덩어리들로 이어진다. 아래에서는 옅은 붉은 회색이고 위로 갈수록 따뜻한 붉은빛으로 짙어진다. 지붕 위로는 데워진 공기의 옅은 가닥이 하늘로 올라가며 흩어진다. 옆에 공기층 아래에서 위까지의 공기 온도와 실어 내는 열이 나온다.'
};
