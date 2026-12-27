// ?ai=c (with ?by=scroll, on the landing): an office façade on a clouded afternoon, and a model that acts before the sun does.
// It expects the sun at about three, and it knows what the building across the street will cast on this wall then: it learned
// that from a year of the rooms' temperatures. It draws the shadow's edge on the wall as one thin line. The blinds in the
// sun's way come down; the cloud opens, and the shadow falls on that line. Then the shadow climbs, and the blinds it has
// covered go up again.
//
// The line and the shadow are one calculation (ai-blinds-face.ts): both bend into every bay, where the wall lies deeper. The
// picture is one façade photographed three ways, with its blinds up, with them down, and in the sun; the shader puts each
// window's blind where it is and lets the sun in where the shadow is not (notes/e2-film-v3.md).
// Where the story is goes with the page's scroll; only the clouds go with the time.
import type { Text } from '#lib/site/topics.js';
import { ROOT, media, onLanding } from '../../context.js';
import { HEAD } from '../glsl.js';
import { noGL, U, clamp, rng, type Lang, type Reading, type Run, type Scene } from '../types.js';
import { UPRIGHT } from '../upright.js';
import { COLS, COOLING, ON_ROOF, ROWS, STEPS, SUNNY, WAY } from './ai-blinds-face.js';

let heard: string | null = null;
let asked = false;
let calm: MediaQueryList | null = null;
/** Whether the page asks for this version: it is told by the scroll, on the landing, and only where things may move. */
export const blindsAsked = () => {
	if (typeof location === 'undefined') return false;
	const now = location.pathname + location.search;
	if (now !== heard) {
		heard = now;
		const q = new URLSearchParams(location.search);
		asked = q.get('ai') === 'c' && q.get('by') === 'scroll' && onLanding();
	}
	return asked && !(calm ??= matchMedia('(prefers-reduced-motion: reduce)')).matches;
};

// ---------------------------------------------------------------- the picture and where it lies

/** The photograph (px). */
const [WIDE, HIGH] = [2336, 1752];
/** The part of it a frame is covered with (left, top, width, height), and the point of that kept in view (0 … 1): the whole
 *  of it on a wide window; on one held upright the floors under the roof, toward the side the sun is on. Its sky is drawn
 *  out a little above it. The pictures that stand before the canvas draws are cut to the same parts, and lie the same
 *  (Blinds.svelte's rules). */
const PARTS = {
	wide: { box: [0, -150, WIDE, HIGH + 150], at: [0.7, 0] },
	tall: { box: [440, -300, WIDE - 440, 1540], at: [0.637, 1] }
} as const;
/** Where the wall ends in the sky, and how far under a wide frame's top that stands (px of the frame), so that the sentences
 *  have the sky to themselves: in two rows; in a low window in one, which also keeps the line clear over the area's name; on a
 *  phone on its side they stand on the wall over its windows instead. */
const EAVES = 210;
const SKIES = [
	['(max-height: 520px) and (orientation: landscape)', 50],
	['(max-height: 720px) and (orientation: landscape)', 116]
] as const;
const SKY = 162;
let lows: MediaQueryList[] | null = null;
const lowIs = () => (lows ??= SKIES.map(([q]) => matchMedia(q))).findIndex((m) => m.matches);
const skyOf = () => SKIES[lowIs()]?.[1] ?? SKY;
/** How low the window is, wide as it is: a phone on its side, a low window, or neither. */
export const lowness = (): 'lying' | 'low' | '' => (['lying', 'low'] as const)[lowIs()] ?? '';
/** The part of the photograph the files for a phone held upright hold. */
const TALL_FILE = [440, 0, WIDE - 440, 1240] as const;

/** Where the photograph lies in a frame of `w` × `h` px: its point in the frame's corner, and how many px of the frame one of
 *  its px takes. */
export const viewOf = (w: number, h: number, upright: boolean): [number, number, number] => {
	const { box, at } = PARTS[upright ? 'tall' : 'wide'];
	const s = Math.max(w / box[2], h / box[3]);
	const top = upright ? box[1] + (box[3] - h / s) * at[1] : clamp(EAVES - skyOf() / s, box[1], box[1] + box[3] - h / s);
	return [box[0] + (box[2] - w / s) * at[0], top, s];
};

// ---------------------------------------------------------------- the story (its share told, 0 … 1)

/** Where each part of it begins: thick cloud, the line, the blinds, the sun, the climbing shadow, what it comes to. */
export const AT = { line: 0.09, blinds: 0.3, sun: 0.47, climb: 0.665, end: 0.885 } as const;
const SAYS = [0, AT.line, AT.blinds, AT.sun, AT.climb, AT.end];

const ease = (x: number) => {
	const u = clamp(x);
	return u * u * (3 - 2 * u);
};
const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));
/** A value along points, straight between them. */
const along = (x: number, pts: readonly (readonly number[])[], of = 1) => {
	if (x <= pts[0][0]) return pts[0][of];
	for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return pts[i - 1][of] + ((pts[i][of] - pts[i - 1][of]) * (x - pts[i - 1][0])) / (pts[i][0] - pts[i - 1][0]);
	return pts[pts.length - 1][of];
};

/** The hour (o'clock) through the story: it runs up to three, waits there while the shadow falls, and goes on. */
const HOURS = [
	[0, 14.5],
	[AT.line, 14.58],
	[AT.blinds, 14.88],
	[AT.sun - 0.005, 14.95],
	[AT.sun + 0.03, 15],
	[AT.climb + 0.005, 15],
	[AT.end - 0.02, 15.6667]
] as const;
const toldAt = (hour: number) => along(hour, HOURS.slice(5).map(([t, h]) => [h, t]));

/** How much of the sun is through: the cloud's edge is thin and ragged, so it comes in steps. */
const BEAM = [
	[AT.sun + 0.01, 0],
	[AT.sun + 0.04, 0.34],
	[AT.sun + 0.055, 0.27],
	[AT.sun + 0.085, 0.72],
	[AT.sun + 0.1, 0.63],
	[AT.sun + 0.13, 1]
] as const;
/** The line withdraws, once the shadow lies on it. */
const LEAVE = [AT.sun + 0.145, AT.climb - 0.005] as const;

/** When each blind begins to come down and how long it takes, and when it goes up again: every one a little otherwise than its
 *  neighbours, as machines switched one after another are. Those over the line only: no other window has the sun in it. */
const FALLS = (() => {
	const r = rng(61);
	return SUNNY.map((sun, i) => {
		const [a, b, c, d] = [r(), r(), r(), r()];
		if (!sun) return null;
		const col = i % COLS.length;
		const row = Math.floor(i / COLS.length);
		// (they begin at the upper left and go on to the right and down, some before their turn)
		const from = AT.blinds + 0.008 + 0.07 * clamp((col / 11) * 0.62 + (row / 6) * 0.38) + 0.034 * a;
		// (the shadow has covered it: a moment later)
		const up = toldAt(sun[1]) + 0.006 + 0.014 * b;
		return { from, took: 0.04 + 0.016 * c, up: sun[1] < 15.65 ? up : 9, back: 0.026 + 0.012 * d };
	});
})();

/** The sun is on the wall: a name that stands over the line gives way to it. */
export const LIT = AT.sun + 0.03;

export type Face = {
	told: number;
	hour: number;
	/** How far each window's blind is down (0 … 1), and how far its slats have closed after it. */
	falls: Float32Array;
	/** How far the shadow has gone since three, right and up, and how much further left and down it falls in a bay (px). */
	shadow: [number, number, number, number];
	/** How far the cloud's edge has gone over the wall, from the right, and how much of the sun is through. */
	front: number;
	beam: number;
	/** How much of the line stands. */
	line: number;
	/** Whether the line's own words stand by it. */
	named: boolean;
	/** Which sentence stands there. */
	says: number;
};
export const faceAt = (told: number, into?: Face): Face => {
	const s = into ?? { told, hour: 14.5, falls: new Float32Array(SUNNY.length * 2), shadow: [0, 0, 0, 0], front: 0, beam: 0, line: 0, named: false, says: 0 };
	s.told = told;
	s.hour = along(told, HOURS);
	for (const [i, f] of FALLS.entries()) {
		if (!f) continue;
		const down = clamp((told - f.from) / f.took);
		const up = clamp((told - f.up) / f.back);
		// (a motor's pace, eased only where it starts and stops; the slats close once it is down, and open before it goes up)
		const run = (x: number) => clamp(x * 1.04 - 0.02 + 0.02 * Math.sin((x - 0.5) * Math.PI));
		s.falls[i * 2] = run(down) * (1 - run(up));
		s.falls[i * 2 + 1] = span(told, f.from + f.took, f.from + f.took + 0.022) * (1 - span(told, f.up - 0.012, f.up));
	}
	for (let k = 0; k < 4; k++) s.shadow[k] = along(s.hour, WAY, k + 1);
	s.front = clamp((told - AT.sun - 0.005) / 0.1);
	s.beam = along(told, BEAM);
	s.line = clamp((told - AT.line - 0.012) / 0.12) * (1 - span(told, LEAVE[0], LEAVE[1]));
	s.named = told >= AT.line + 0.105 && told < LEAVE[0];
	s.says = SAYS.findLastIndex((a) => told >= a);
	return s;
};

/** What was last drawn, and who follows it. */
let now_: Face | null = null;
const watchers = new Set<(f: Face) => void>();
export const watchFace = (see: (f: Face) => void) => {
	watchers.add(see);
	if (now_) see(now_);
	return () => void watchers.delete(see);
};

// ---------------------------------------------------------------- the words

/** The five floors in view from the street down to the foot of the picture: the rooms that are counted. */
const ROOMS = COLS.length * 5;
export const KEPT = SUNNY.slice(0, ROOMS).filter((s) => !s).length;
/** Whether a frame shows every one of them: the photograph lies in it so (`viewOf`), and it is `w` × `h` px. */
export const showsAll = ([x, y, s]: readonly [number, number, number], w: number, h: number) =>
	x <= COLS[0][0] && x + w / s >= COLS[COLS.length - 1][1] && y + h / s >= (ROWS[4][0] + ROWS[4][1]) / 2;
/** The hour as a clock has it, to five minutes. */
export const clockSays = (hour: number): Text => {
	const m = Math.round((hour * 60) / 5) * 5;
	const c = `${Math.floor(m / 60) - 12}:${String(m % 60).padStart(2, '0')}`;
	return { en: `${c} pm`, ko: `오후 ${c}` };
};
/** Each sentence and the line under it, by its place in the story (none: the hour). `|`: where it breaks, if it has to. */
export const blindsSays: readonly { line: Text; under?: Text }[] = [
	{ line: { en: 'Thick cloud, and every blind is up', ko: '구름이 짙고,|블라인드는 모두 올라가 있다' } },
	{ line: { en: 'The model expects sun around 3:00', ko: '모델은 3시쯤|해가 난다고 예측한다' }, under: { en: 'It learned the shadow from a year of room temperatures', ko: '그림자가 질 자리는|1년 치 방 온도로 익혔다' } },
	{ line: { en: 'Only the blinds in the sun’s way come down', ko: '볕이 들 창의|블라인드만 내려온다' } },
	{ line: { en: 'The sun comes out,|and the shadow falls on the line', ko: '해가 나자|그림자가 그 선에 꼭 맞는다' } },
	{ line: { en: 'The shadow climbs,|and the view comes back', ko: '그림자가 올라오는 대로|창밖이 다시 보인다' } },
	{ line: { en: 'As cool as with every blind shut', ko: '블라인드를 모두 내린 것만큼|시원하다' }, under: { en: `${KEPT} of ${ROOMS} rooms never lost their view`, ko: `방 ${ROOMS}개 가운데 ${KEPT}개는|내내 창밖이 보였다` } }
];
/** The last line, where the frame does not show all sixty of them. */
export const viewSays: Text = { en: 'Rooms kept their view 84% of the time', ko: '방마다 평균 84%의 시간은|창밖이 보였다' };
export const lineSays: Text = { en: 'Next door’s shadow at 3:00', ko: '옆 건물의 3시 그림자' };
/** By the still, which holds the moment the sun has come. */
export const blindsStill: { line: Text; under: Text } = {
	line: { en: 'The shadow falls where the model expected it', ko: '모델이 예측한 자리에|그림자가 진다' },
	under: { en: 'Only the blinds in the sun are down', ko: '볕이 드는 창의 블라인드만 내려와 있다' }
};
export const blindsHeard: Text = {
	en: `Half past two, thick cloud, and every blind on the façade is up. The model expects the sun at about three. From a year of room temperatures it has learned where the building next door casts its shadow, and only the blinds in the sun’s way come down. At three the sun comes out, and the shadow falls where the model expected it. As the shadow climbs, the view comes back. Every room stays as cool as with every blind shut, and ${KEPT} of ${ROOMS} rooms never lost their view.`,
	ko: `오후 2시 반, 구름이 짙고 건물의 블라인드는 모두 올라가 있다. 모델은 3시쯤 해가 난다고 예측한다. 옆 건물의 그림자가 어디에 질지는 1년 치 방 온도로 익혔다. 볕이 들 창의 블라인드만 내려온다. 3시에 해가 나자 그림자가 모델이 예측한 자리에 꼭 맞게 진다. 그림자가 올라오는 대로 창밖이 다시 보인다. 방은 모두 블라인드를 다 내린 것만큼 시원하고, ${ROOMS}개 가운데 ${KEPT}개는 내내 창밖이 보였다.`
};
export const blindsAlt: Text = {
	en: 'A concrete office façade with rows of deep-set windows, under thick cloud. A thin line is drawn across it, along the edge of the shadow the building next door will cast. The outside blinds above the line come down; the sun breaks through and the shadow of that building falls exactly on the line. As it climbs the wall, the blinds it has covered go up again.',
	ko: '짙은 구름 아래, 깊이 들어간 창이 줄지어 있는 콘크리트 사무 건물의 외벽. 옆 건물의 그림자가 질 경계를 따라 얇은 선이 그어진다. 선 위쪽 창의 외부 블라인드가 내려오고, 해가 나자 그림자가 그 선에 꼭 맞게 진다. 그림자가 벽을 타고 올라오면 그늘에 든 창부터 블라인드가 다시 올라간다.'
};
export const blindsStillAlt: Text = {
	en: 'A concrete office façade in the afternoon sun. The stepped shadow of the building next door lies across it along a thin line; in the sunlit windows above it the outside blinds are down, and in the shadow they are up.',
	ko: '오후 햇빛이 드는 콘크리트 사무 건물의 외벽. 옆 건물의 계단 모양 그림자가 얇은 선을 따라 드리워 있다. 볕이 드는 위쪽 창은 외부 블라인드가 내려와 있고, 그늘에 든 창은 올라가 있다.'
};
export const blindsPhotoAlt: Text = {
	en: 'A concrete office façade under thick cloud, with rows of deep-set windows and their outside blinds up.',
	ko: '짙은 구름 아래 콘크리트 사무 건물의 외벽. 깊이 들어간 창이 줄지어 있고, 외부 블라인드는 모두 올라가 있다.'
};

// ---------------------------------------------------------------- the frame

const f = (x: number) => x.toFixed(2);
const vec4s = (v: readonly (readonly number[])[]) => `vec4[${v.length}](${v.map((p) => `vec4(${p.map(f).join(', ')})`).join(', ')})`;
const vec2s = (v: readonly (readonly number[])[]) => `vec2[${v.length}](${v.map((p) => `vec2(${p.map(f).join(', ')})`).join(', ')})`;
const frag = `${HEAD}
uniform sampler2D uSun;   // how much lighter the sun makes each point, as the square root of a fifth of it
uniform vec4 uView;       // the photograph's point in the frame's corner (px of it), how many of its px one of the canvas's is, and how much its sky is drawn out upward
uniform vec4 uPart;       // the part of the photograph the files hold (px)
uniform vec2 uFall[${COLS.length * ROWS.length}]; // each window's blind: how far down, how far its slats are closed
uniform vec4 uShadow;     // the shadow's way since three, right and up, and how much further left and down it falls in a bay (px)
uniform float uEdge;      // how far the cloud's edge has gone over the wall
uniform float uBeam;      // how much of the sun is through
uniform float uWind;      // how far the sky has gone since half past two (px)
float haloGate(vec2 q) { return 0.0; }
const vec2 COL[${COLS.length}] = ${vec2s(COLS)};
const vec2 ROW[${ROWS.length}] = ${vec2s(ROWS)};
const vec2 STEP[${STEPS.length}] = ${vec2s(STEPS)};
const vec4 ON_ROOF[${ON_ROOF.length}] = ${vec4s(ON_ROOF)};
// A point of a file by its place on the photograph; where a pixel of the canvas takes in several of the photograph's, what they
// come to together.
vec2 at(vec2 p) { return (p - uPart.xy) / uPart.zw; }
vec3 see(sampler2D s, vec2 p) {
	if (uView.z < 1.3) return toLin(texture(s, at(p)).rgb);
	float d = uView.z * 0.25;
	return 0.25 * (toLin(texture(s, at(p + vec2(-d, -d))).rgb) + toLin(texture(s, at(p + vec2(d, -d))).rgb) + toLin(texture(s, at(p + vec2(-d, d))).rgb) + toLin(texture(s, at(p + vec2(d, d))).rgb));
}
vec3 gain(vec2 p) { vec3 r = texture(uSun, at(p)).rgb; return 5.0 * r * r; }
// The shadow of the building across the street. It is twenty metres away, so its edge is a hand's breadth soft.
const float SOFT = 6.0;
float shadowAt(vec2 p, float deep) {
	vec2 q = p + vec2(-uShadow.x, uShadow.y) + deep * vec2(uShadow.z, -uShadow.w);
	float s = 0.0, left = -1e4;
	for (int i = 0; i < ${STEPS.length}; i++) {
		s += smoothstep(left - SOFT, left + SOFT, q.x) * (1.0 - smoothstep(STEP[i].x - SOFT, STEP[i].x + SOFT, q.x)) * smoothstep(STEP[i].y - SOFT, STEP[i].y + SOFT, q.y);
		left = STEP[i].x;
	}
	for (int i = 0; i < ${ON_ROOF.length}; i++) {
		vec4 b = ON_ROOF[i];
		s = max(s, smoothstep(b.x - SOFT, b.x + SOFT, q.x) * (1.0 - smoothstep(b.z - SOFT, b.z + SOFT, q.x)) * smoothstep(b.y - SOFT, b.y + SOFT, q.y) * (1.0 - smoothstep(b.w + 8.0, b.w + 14.0, q.y)));
	}
	return clamp(s, 0.0, 1.0);
}
void main() {
	vec2 p = uView.xy + vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) * uView.z;
	vec2 m = texture(uData, at(vec2(p.x, max(p.y, 0.0)))).rg;
	// the cloud's edge comes from the right, ragged
	float x = p.x / ${f(WIDE)};
	float sun = uBeam * smoothstep(0.0, 1.0, (uEdge * 1.75 - (1.0 - x) * 0.75) + 0.10 * (vnoise(p / vec2(420.0, 610.0) + 3.0) - 0.5) * step(0.001, uEdge) * (1.0 - uEdge));
	vec3 c;
	if (m.g > 0.5) {
		// the sky, which the wind moves: with the hour, and a little with the time (two of it, each going a short way and
		// giving over to the other)
		vec3 s = vec3(0.0);
		for (int i = 0; i < 2; i++) {
			float ph = fract(uTime / 26.0 + 0.5 * float(i));
			vec2 q = vec2(${f(WIDE / 2)} + (p.x - ${f(WIDE / 2)}) * 0.88 + 46.0 * (ph - 0.5) + 58.0 - uWind, ${f(EAVES - 4)} - (${f(EAVES - 4)} - p.y) * uView.w);
			vec3 up = toLin(texture(uBase, at(q)).rgb);
			s += (1.0 - abs(2.0 * ph - 1.0)) * mix(up * vec3(0.60, 0.64, 0.69), up * gain(q) * vec3(0.92, 0.96, 1.02), smoothstep(0.0, 1.0, uEdge * 1.6 - (1.0 - x) * 0.6));
		}
		c = s;
	} else {
		vec3 up = see(uBase, p);
		vec3 more = gain(p);
		vec3 wall = up;
		int col = int(clamp(floor((p.x - 28.0) / 190.2), 0.0, ${f(COLS.length - 1)}));
		int row = int(clamp(floor((p.y - 340.0) / 220.0), 0.0, ${f(ROWS.length - 1)}));
		vec2 cx = COL[col], cy = ROW[row];
		float foot = row == ${ROWS.length - 1} ? cy.x + 155.0 : cy.y;
		float inside = smoothstep(cx.x - 3.0, cx.x - 2.0, p.x) * (1.0 - smoothstep(cx.y + 2.0, cx.y + 3.0, p.x)) * step(cy.x - 23.0, p.y) * step(p.y, foot + 7.0);
		if (inside > 0.0) {
			// The window. The blind's slats hang from the box down to where its rail is, those still folded lie on the rail.
			vec2 fall = uFall[row * ${COLS.length} + col];
			vec3 down = see(uFront, p);
			vec3 glass = up;
			vec3 lit = vec3(1.35);
			if (fall.x > 0.999) {
				// (as the slats close, what is behind them goes)
				float slat = smoothstep(0.05, 0.42, dot(down, vec3(0.3333)));
				float shut = mix(0.62 + 0.38 * slat, 1.0, fall.y);
				wall = mix(glass, down, shut);
				lit = mix(lit, more, shut);
			} else if (fall.x > 0.001) {
				float rail = mix(cy.x + 5.0, foot - 5.0, fall.x);
				float pack = mix(13.0, 3.5, fall.x);
				float hang = 1.0 - smoothstep(rail - pack - 0.7, rail - pack + 0.7, p.y);
				float slat = smoothstep(0.05, 0.42, dot(down, vec3(0.3333)));
				float shut = p.y < cy.x - 8.0 ? 1.0 : hang * (0.62 + 0.38 * slat);
				wall = mix(glass, down, shut);
				lit = mix(lit, more, shut);
				float on = smoothstep(rail - pack - 0.7, rail - pack + 0.7, p.y) * (1.0 - smoothstep(rail - 0.7, rail + 0.7, p.y));
				vec3 fold = see(uBase, vec2(p.x, cy.x - 8.0 + (p.y - rail + pack) / pack * 13.0));
				wall = mix(wall, fold * 0.92, on);
				lit = mix(lit, vec3(2.1, 2.0, 1.85), on);
				// (and its foot is dark on the glass under it)
				wall *= 1.0 - 0.35 * smoothstep(rail - 0.5, rail + 0.5, p.y) * (1.0 - smoothstep(rail + 0.5, rail + 7.0, p.y));
			}
			more = mix(more, lit, inside);
			wall = mix(up, wall, inside);
		}
		float s = sun > 0.001 ? 1.0 - shadowAt(p, m.r) : 1.0;
		vec3 grey = wall * vec3(0.74, 0.77, 0.81);
		vec3 day = mix(wall * vec3(0.43, 0.48, 0.56), wall * more * vec3(1.44, 1.37, 1.26), s);
		c = mix(grey, day, sun);
	}
	c *= 0.88;
	c = toSrgb(c / (1.0 + 0.12 * c));
	c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
	o = vec4(c, 1.0);
}`;

// ---------------------------------------------------------------- the panel

/** The most the chart has room for (kW). It begins at none, so that what lies between the two lines is to what lies under them
 *  as the title says. */
const MOST = 44;
const high = (kw: number) => kw / MOST;
const HALF_PAST_TWO = 14.5;
const FIVE = 17;
const total = (kw: readonly number[]) => kw.reduce((a, b, i) => a + (b * (i && i < kw.length - 1 ? 1 : 0.5)) / 12, 0);
const [OPEN, MODEL] = [COOLING.open, COOLING.model].map(total);
const LESS = Math.round((1 - MODEL / OPEN) * 100);
const TITLE: Text = { en: `${LESS}% less afternoon cooling than with blinds up`, ko: `블라인드를 올려 둘 때보다 오후 냉방 ${LESS}% 절감` };
const NAMES: Record<Lang, [string, string]> = { en: ['Blinds up', 'With the model'], ko: ['올려 둘 때', '모델 제어'] };

/** `stage`: before the canvas draws nothing is written yet (`wait`), then what the frame shows (`live`), and by the still
 *  what it holds (`still`). */
export type Stage = 'wait' | 'live' | 'still';
const reading = (lang: Lang, stage: Stage, hour: number): Reading => ({
	title: TITLE[lang],
	rows: [OPEN, MODEL].map((v, i) => [NAMES[lang][i], `${Math.round(v)} kWh`] as [string, string]),
	chart: {
		kind: 'cooling',
		stage,
		open: COOLING.open.map(high),
		model: COOLING.model.map(high),
		now: clamp((hour - HALF_PAST_TWO) / (FIVE - HALF_PAST_TWO)),
		names: NAMES[lang]
	}
});

const create = (gl: WebGL2RenderingContext, prog: WebGLProgram): Run => {
	// (the still's own sentence is none of the story's: where the story goes on in a moment, none is written)
	const words = { blankWhenLost: true, stillReading: (lang: Lang, soon?: boolean) => reading(lang, soon ? 'wait' : 'still', 15) };
	if (gl === noGL) return { ...words, frame() {}, reading: (lang) => reading(lang, 'wait', HALF_PAST_TWO) };
	const u = U(gl, prog);
	const state = faceAt(0);
	const upright = matchMedia(UPRIGHT);
	const place = () => {
		const ratio = Math.min(devicePixelRatio || 1, 2);
		const [x, y, s] = viewOf(gl.canvas.width / ratio, gl.canvas.height / ratio, upright.matches);
		const top = PARTS[upright.matches ? 'tall' : 'wide'].box[1];
		gl.uniform4f(u('uView'), x, y, 1 / (s * ratio), (EAVES - 4) / (EAVES - 4 - top));
	};
	const [px, py, pw, ph] = upright.matches ? TALL_FILE : [0, 0, WIDE, HIGH];
	return {
		...words,
		resized: place,
		frame(_t, _dt, _clip, _filmed, _read, told = 0) {
			faceAt(told, state);
			place();
			gl.uniform4f(u('uPart'), px, py, pw, ph);
			gl.uniform2fv(u('uFall'), state.falls);
			gl.uniform4f(u('uShadow'), ...state.shadow);
			gl.uniform1f(u('uEdge'), state.front);
			gl.uniform1f(u('uBeam'), state.beam);
			gl.uniform1f(u('uWind'), (state.hour - HALF_PAST_TWO) * 100);
			now_ = state;
			for (const see of watchers) see(state);
		},
		reading: (lang) => reading(lang, 'live', state.hour)
	};
};

let version: Scene | null = null;
/** The frame's version, over the frame as it is (`now`: its colour stays the area's). */
export const aiBlinds = (now: Scene): Scene =>
	(version ??= {
		stem: 'own/ai-blinds',
		more: { uSun: 'e.webp' },
		silent: true,
		frag,
		focus: [...PARTS.wide.at],
		upright: [0, 0, 1, 1],
		uprightFocus: [...PARTS.tall.at],
		ink: now.ink,
		film: { box: [0, 0, 1, 1], matte: 0 },
		create
	});

/** The frame's pictures, named and described before the first paint where the address asks for this version. */
export const blindsEarly = (lang: Lang) =>
	`<script>(function(){var q=new URLSearchParams(location.search);if(q.get('ai')!=='c'||q.get('by')!=='scroll'||!/${ROOT.replaceAll('/', '\\/')}(ko\\/)?$/.test(location.pathname)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var f=${JSON.stringify(media('ai'))},t=${JSON.stringify(media('own/ai-blinds'))},n=document.currentScript.parentNode,s=n.querySelectorAll('img'),a=matchMedia('${UPRIGHT}').matches?${JSON.stringify(PARTS.tall.at)}:${JSON.stringify(PARTS.wide.at)};n.parentNode.setAttribute('data-blinds','');n.style.setProperty('--fx',a[0]*100+'%');n.style.setProperty('--fy',a[1]*100+'%');for(var i=0;i<s.length;i++){var b=s[i].getAttribute('src');if(b&&b.indexOf(f)===0){s[i].setAttribute('src',t+b.slice(f.length));s[i].alt=${JSON.stringify(blindsPhotoAlt[lang]).replaceAll('<', '\\u003c')}}}})()</script>`;
