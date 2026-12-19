// The opening frame as the office of ?open=j2 read through PMV (`?open=j3`): the same winter morning
// and the same people, but the light on each person is now their predicted mean vote, the model's
// place for them on the seven-point scale of thermal sensation (ASHRAE 55, ISO 7730): −3 cold, −2 cool,
// −1 slightly cool, 0 neutral, +1 slightly warm, +2 warm, +3 hot. A person within the comfort range
// (−0.5 … +0.5, ASHRAE 55's limits for PMV) keeps their own colour; outside it they take a light of the
// scale's colour at their value, amber on the warm side and blue on the cool, deeper and stronger the
// further out. The light lies on and tight round each person's own silhouette.
//
// The model. Six inputs make a person's PMV (Fanger, ISO 7730): the air temperature round them, the
// mean radiant temperature of what they see, the air speed (relative to a moving body), the humidity,
// their activity (met) and their clothing (clo). The room is j2's — air and surfaces 23 °C, 30 %
// relative humidity, still air (0.1 m/s) — and each person's inputs differ from it as j2 reads them off
// the film: sun on them raises their radiant temperature by up to SUN_DTR, the ceiling slot's fall of
// air makes it up to JET.dt cooler and JET.dv faster, walking raises their activity and their air
// speed, and their clothing is their own (open-j2.ts, open-j2-people.ts). Nothing else is added: the
// colour and the numbers are the six inputs' PMV.
//
// This candidate puts the scale in the panel: every person in the room is a dot at their PMV on the
// scale's axis, the comfort range shaded on it, the axis drawn in the very colours the light takes,
// the share of the room within the range counted from the dots, and the mean PMV of those in the sun
// by the windows and of those under the ceiling slot, the two places that set people apart. ?open=j4
// (open-j4.ts) points at people in the picture instead.
//
// Files (own/open-j3…, MEDIA.md): as for ?open=j2, but the film's lower panels carry this light
// (presence: on and round each silhouette; value: 0.5 + PMV / 6, a PMV within the range carried at most
// ±0.4 and one outside it at least ±0.6, so that compression cannot move anyone across the edge).
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { pmv } from '../physics.js';
import { U, clamp, type Chart, type Reading, type Run } from '../types.js';
import { real } from './open-own.js';
import { JET, SUN_DTR } from './open-j2.js';
import { LOOP, PEOPLE } from './open-j2-people.js';

/** The room (?open=j2's) and the chair's clothing. */
export const ROOM = { ta: 23, tr: 23, rh: 30, v: 0.1 };
const CHAIR = 0.1;
/** ASHRAE 55's limits of PMV for a comfortable room. */
export const COMFORT = 0.5;
/** The scale's ends. */
export const SCALE = 3;

/** The six inputs of one person's PMV. */
export type Inputs = { ta: number; tr: number; v: number; rh: number; met: number; clo: number };
export const inputsOf = (i: number): Inputs => {
	const [, , met, clo, seated, sun, jet] = PEOPLE[i];
	return {
		ta: ROOM.ta - JET.dt * jet,
		tr: ROOM.tr + SUN_DTR * sun,
		v: ROOM.v + JET.dv * jet + 0.3 * Math.max(met - 1, 0),
		rh: ROOM.rh,
		met,
		clo: clo + (seated ? CHAIR : 0)
	};
};
/** Each person's PMV, from their six inputs. */
export const PMV = PEOPLE.map((_, i) => {
	const x = inputsOf(i);
	return pmv(x.ta, x.tr, x.v, x.rh, x.met, x.clo);
});

const N = LOOP.n;
const K = LOOP.k;
export const L = N - K;
/** The film frame shown at a step of the loop (0..L−1): through the overlap, the one more present. */
export const frameAt = (s: number) => {
	const o = (s + K) % L;
	if (o >= K) return o;
	const w = (o + 0.5) / K;
	return w * w * (3 - 2 * w) < 0.5 ? L + o : o;
};
/** Who is in the room at each step of the loop (indices into PEOPLE). */
export const PRESENT = Array.from({ length: L }, (_, s) => {
	const f = frameAt(s);
	return PEOPLE.flatMap(([f0, f1], i) => (f >= f0 && f <= f1 ? [i] : []));
});
export const within = (p: number) => Math.abs(p) <= COMFORT;

/** How far out of the comfort range a PMV lies (0 at its edge … 1 at the scale's end), opened up near the
 *  range so that the room's own spread (to about ±1.4) shows in the colour. */
const deep = (p: number) => clamp((Math.abs(p) - COMFORT) / (SCALE - COMFORT)) ** 0.6;
/** The scale's colour at a PMV (OKLCH): none within the comfort range; outside it amber on the warm
 *  side and blue on the cool, deeper towards the ends. The light in the picture and the panel's axis
 *  both take it. */
export const inkAt = (p: number) => {
	const t = deep(p);
	return { l: 0.8 - 0.12 * t, c: 0.075 + 0.085 * t, h: p > 0 ? 66 - 26 * t : 232 + 14 * t };
};
export const css = (p: number) => {
	const k = inkAt(p);
	return `oklch(${k.l.toFixed(3)} ${k.c.toFixed(3)} ${k.h.toFixed(1)})`;
};
/** The axis drawn in those colours, end to end; within the comfort range it is no colour. */
export const RAMP = Array.from({ length: 49 }, (_, k) => {
	const p = -SCALE + (k / 48) * 2 * SCALE;
	return within(p) ? '' : css(p);
});
export const OPEN_J3_INK = { l: 0.78, c: 0.11, h: 66 };
/** The picture's share of the film's height; the panels below take the rest. */
const PIC = 680 / 1020;

/** The frame's shader: the photograph and film, each person's light at their PMV; `extra` is laid
 *  over the finished colour (?open=j4 draws its marks there), and `weight` scales the light
 *  (?open=j4 dims everyone but the person it points at). */
export const pmvFrag = (decl = '', extra = '', weight = '1.0') => `${HEAD}
uniform sampler2D uKeep; // red: how much of anyone's light, green: their PMV (0.5 + PMV / 6), at the loop's first frame
uniform float uOn;       // how far the colour has come in (0 the bare film … 1), after a beat
${decl}
float haloGate(vec2 q) { return 0.0; }
// How much of anyone's light lies here, and the PMV it carries.
vec2 glow(vec2 p) {
	vec2 q = filmAt(p);
	if (uHasVideo > 0.5) {
		float y = ${PIC.toFixed(5)} + q.y * ${(1 - PIC).toFixed(5)};
		return vec2(texture(uVideo, vec2(0.5 * q.x, y)).r, (texture(uVideo, vec2(0.5 + 0.5 * q.x, y)).r * 2.0 - 1.0) * ${SCALE.toFixed(1)});
	}
	vec2 k = texture(uKeep, q).rg;
	return vec2(k.r, (k.g * 2.0 - 1.0) * ${SCALE.toFixed(1)});
}
// The scale's colour at a PMV (inkAt in open-j3.ts).
float deep(float v) { return pow(clamp((abs(v) - ${COMFORT.toFixed(2)}) / ${(SCALE - COMFORT).toFixed(2)}, 0.0, 1.0), 0.6); }
vec3 inkAt(float v) {
	float t = deep(v);
	return vec3(0.8 - 0.12 * t, 0.075 + 0.085 * t, v > 0.0 ? 66.0 - 26.0 * t : 232.0 + 14.0 * t);
}
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = texture(uBase, p).rgb;
	if (uHasVideo > 0.5 && d.b > 0.003) {
		vec2 q = filmAt(p);
		c = mix(c, texture(uVideo, vec2(q.x, q.y * ${PIC.toFixed(5)})).rgb, d.b);
	}
	c = grade(c);
	// On a wide screen the page's words sit over the near left of the room: it is a little darker there.
	if (uRes.x > uRes.y) {
		vec2 w = wide(p);
		c *= 1.0 - 0.16 * (1.0 - smoothstep(0.3, 0.62, w.x)) * (1.0 - smoothstep(0.33, 0.44, w.y)) * smoothstep(0.2, 0.27, w.y);
	}
	float line = min(uRead, uOn) * 1.22 - 0.11;
	float here = d.r * smoothstep(-0.03, 0.03, line - d.g);
	float amt = 0.0;
	if (here > 0.003) {
		vec2 g = glow(p);
		// none within the comfort range, not even where the film's compression and the texture's filtering
		// blend a value up toward its edge; outside it, all of it (the film carries those within at most
		// ±0.4 and those outside at least ±0.6, so that a value read here is never mistaken across the edge)
		float out_ = smoothstep(${COMFORT.toFixed(2)}, ${(COMFORT + 0.08).toFixed(2)}, abs(g.y));
		amt = here * g.x * out_ * (${weight});
		if (amt > 0.002) {
			vec3 k = inkAt(g.y);
			vec3 lab = toLab(c);
			// the person keeps their own light and shade under it: a lift towards the ink's lightness and its hue
			float Lw = mix(lab.x, k.x, 0.45);
			// and it is stronger the further out of the range they are
			c = mix(c, lch(Lw, k.y, k.z), clamp(amt, 0.0, 1.0) * mix(0.66, 0.9, deep(g.y)));
		}
	}
	c = finish(grain(under(c, p), amt), p);
	${extra}
	o = vec4(c, 1.0);
}`;

let shader = '';

/** The panel's scale (open-j4.ts draws it too): its ticks, the words at its ends and middle, the
 *  comfort range, the colours. */
const words = { en: ['Cold', 'Neutral', 'Hot'], ko: ['춥다', '중립', '덥다'] } as const;
const rangeWord = { en: 'Comfort range ±0.5', ko: '쾌적 범위 ±0.5' } as const;
export const scaleChart = (lang: Lang, extra: Partial<Extract<Chart, { kind: 'scale' }>>): Chart => ({
	kind: 'scale',
	ticks: ['−3', '−2', '−1', '0', '+1', '+2', '+3'],
	words: [...words[lang]],
	lo: (SCALE - COMFORT) / (2 * SCALE),
	hi: (SCALE + COMFORT) / (2 * SCALE),
	band: rangeWord[lang],
	ramp: RAMP,
	...extra
});
/** Where a PMV sits along the panel's axis (0..1). */
export const toAxis = (p: number) => clamp((p + SCALE) / (2 * SCALE));
/** A PMV as the panel writes it. */
export const signed = (p: number) => `${p > 0.005 ? '+' : p < -0.005 ? '−' : ''}${Math.abs(p).toFixed(2)}`;

const say = {
	title: {
		en: 'Predicted mean vote (PMV) of each person in this office',
		ko: '이 사무실 사람마다의 예측 온열감(PMV)'
	},
	inside: { en: 'In the comfort range', ko: '쾌적 범위 안' },
	sun: { en: 'In the window sun, mean', ko: '창가 햇빛 속, 평균' },
	slot: { en: 'Under the ceiling slot, mean', ko: '천장 취출구 아래, 평균' },
	people: { en: '', ko: '명' }
};

/** Who counts as in the sun (their share of it) and as under the slot (how much of its fall reaches them). */
const SUNLIT = 0.2;
const UNDER = 0.5;

/** Seconds the bare film runs before the colour comes, and how long it takes to come. */
const BEAT = 0.4;
const COME = 1.8;

export const openJ3 = {
	get frag() {
		return (shader ||= pmvFrag());
	},
	more: { uKeep: 'k.png' } as Record<string, string>,
	own: {
		stem: 'own/open-j3',
		focus: [0.5, 0.6] as [number, number],
		upright: [0.38, 0, 0.5, 1] as [number, number, number, number],
		ink: OPEN_J3_INK,
		film: { box: [0, 400 / 1080, 1, 680 / 1080], matte: 0 }
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
		const u = U(gl, prog);
		const drawn = real(gl);
		let t0 = -1;
		let step = 0;
		return {
			frame(t, dt, clip, filmed) {
				if (t0 < 0) t0 = t;
				step = filmed ? Math.floor(clamp(clip, 0, 0.99999) * L) : 0;
				if (!drawn) return;
				gl.uniform1f(u('uOn'), dt === 0 || shown ? 1 : clamp((t - t0 - BEAT) / COME));
			},
			reading(lang: Lang): Reading {
				const room = PRESENT[step];
				const vals = room.map((i) => PMV[i]);
				const ok = vals.filter(within).length;
				const n = say.people[lang];
				// the two places in the room that set people apart: the mean PMV of those there now
				const mean = (who: number[]) => (who.length ? `${signed(who.reduce((a, i) => a + PMV[i], 0) / who.length)} · ${who.length}${n}` : '—');
				return {
					title: say.title[lang],
					rows: [
						[say.inside[lang], `${ok}/${room.length}${n} · ${Math.round((ok / Math.max(room.length, 1)) * 100)}%`],
						[say.sun[lang], mean(room.filter((i) => PEOPLE[i][5] > SUNLIT))],
						[say.slot[lang], mean(room.filter((i) => PEOPLE[i][6] > UNDER))]
					],
					chart: scaleChart(lang, { dots: room.map((i) => ({ x: toAxis(PMV[i]), c: within(PMV[i]) ? '' : css(PMV[i]) })) })
				};
			}
		};
	}
};

/** What the frame shows, for those who cannot see it. */
export const openJ3Alt = {
	en: 'An open-plan office on a winter morning, seen from high in one corner: rows of white desks with monitors, people at work in shirts, knitwear and padded vests, a few walking the aisle. Low sun lies across the desks by the windows on the left; a long slot in the ceiling runs above the desks on the right. Each person who is not within the comfort range carries a light on and round them in the colour of their predicted mean vote: amber on the warm side, worn by several of those in the sun by the windows and by most of those walking the aisle, and blue on the cool side, worn by those under the ceiling slot; everyone within the range keeps their own colour. A panel gives the number of people within the comfort range, from −0.5 to +0.5, and the mean PMV of those in the sun by the windows and of those under the ceiling slot; where the screen has room it also lays every person on the seven-point scale of thermal sensation, from −3 cold through 0 neutral to +3 hot, in the same colours, with the range shaded.',
	ko: '겨울 아침의 개방형 사무실을 한쪽 구석 높은 곳에서 내려다본다. 흰 책상이 모니터와 함께 줄지어 있고, 셔츠나 니트, 패딩 조끼 차림의 사람들이 일하며, 몇 사람은 통로를 걷는다. 왼쪽 창가 책상에는 낮은 햇빛이 들고, 오른쪽 책상들 위 천장에는 긴 취출구가 지난다. 쾌적 범위를 벗어난 사람은 예측 온열감(PMV)의 색으로 몸과 둘레에 빛을 띤다. 따뜻한 쪽의 호박색은 창가 햇빛 속 사람 몇과 통로를 걷는 사람 대부분이, 서늘한 쪽의 푸른색은 천장 취출구 아래 사람들이 띠고, 범위 안의 사람은 제 색 그대로다. 패널은 −0.5에서 +0.5까지의 쾌적 범위 안에 있는 사람 수와, 창가 햇빛 속 사람들과 천장 취출구 아래 사람들의 평균 PMV를 싣는다. 화면에 자리가 있으면 사람마다 −3 춥다, 0 중립, +3 덥다의 7점 온열감 척도 위에 같은 색으로 놓고 쾌적 범위에 음영을 둔다.'
};
