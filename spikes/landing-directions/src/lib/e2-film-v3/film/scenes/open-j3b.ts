// ?open=j3 with a diverging scale (`?open=j3b`). The office, the people and their PMV are j3's
// (open-j3.ts); what changes is how the scale is coloured, where a person's light lies and the PMV it
// carries on their body, and how the panel writes its numbers.
//
// The scale's colour runs from white at 0 (neutral) through red towards +3 (hot) and through blue
// towards −3 (cold): the red–blue diverging scheme (ColorBrewer RdBu, its middle made white), its
// stops met in OKLab and opened up near the middle so that the room's own spread (to about ±1.4)
// shows in it. The light on a person outside the comfort range, the panel's axis and its dots all take
// this one colour. A person within the range (−0.5 … +0.5) carries white: the light lifted towards
// white, most on them and less in the light round them, laid evenly with no edge drawn round it. On the panel's axis the range is marked by its two edges, not
// by a fill. The panel's numbers stand in columns: the counts and means right-aligned, their
// decimal points and the dots between two values one under another, the units after them.
//
// Files (own/open-j3b…, MEDIA.md): j3's photograph and plates; the film and its first frame baked again
// so that a person's light lies on their own body and carries their own PMV there; its stills are this light's.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { U, clamp, type Chart, type Reading, type Run } from '../types.js';
import { real } from './open-own.js';
import { PEOPLE } from './open-j2-people.js';
import { COMFORT, L, OPEN_J3_INK, PMV, PRESENT, SCALE, scaleChart, signed, toAxis, within } from './open-j3.js';

/** The scheme's stops, −3 … +3 (ColorBrewer RdBu, eleven classes; its middle, #f7f7f7, made white). */
const STOPS = ['#053061', '#2166ac', '#4393c3', '#92c5de', '#d1e5f0', '#ffffff', '#fddbc7', '#f4a582', '#d6604d', '#b2182b', '#67001f'];
/** How the scale is opened up near its middle: a PMV p sits at sign(p)·(|p|/3)^OPEN along the stops. */
export const OPEN = 0.75;

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const toLab = (hex: string) => {
	const [r, g, b] = [1, 3, 5].map((k) => lin(parseInt(hex.slice(k, k + 2), 16) / 255));
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
	];
};
export const LAB = STOPS.map(toLab);
/** Where a PMV sits along the stops (0 … 10). */
const along = (p: number) => {
	const x = clamp(p / SCALE, -1, 1);
	return (Math.sign(x) * Math.abs(x) ** OPEN + 1) * 0.5 * (STOPS.length - 1);
};
/** The scale's colour at a PMV, in OKLab. */
export const labAt = (p: number) => {
	const x = along(p);
	const k = Math.min(Math.floor(x), STOPS.length - 2);
	const w = x - k;
	return LAB[k].map((v, j) => v + (LAB[k + 1][j] - v) * w);
};
/** …and as CSS (sRGB), for the panel and the note. */
export const cssB = (p: number) => {
	const [L_, a, b] = labAt(p);
	const l = (L_ + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L_ - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L_ - 0.0894841775 * a - 1.291485548 * b) ** 3;
	const rgb = [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	];
	return `rgb(${rgb.map((c) => Math.round(clamp(gam(clamp(c))) * 255)).join(' ')})`;
};
/** The axis in that colour end to end, white at its middle (49 stops, evenly spaced). */
export const RAMP_B = Array.from({ length: 49 }, (_, k) => cssB(-SCALE + (k / 48) * 2 * SCALE));
/** The colour of a dot or a number on the panel: white within the comfort range, the scale's outside it. */
export const dotB = (p: number) => (within(p) ? '#fff' : cssB(p));

/** The panel's scale in this colour, its range marked by its edges. */
export const scaleChartB = (lang: Lang, extra: Partial<Extract<Chart, { kind: 'scale' }>>): Chart =>
	scaleChart(lang, { ...extra, ramp: RAMP_B, diverging: true });

/** The picture's share of the film's height; the panels below take the rest (open-j3.ts). */
const PIC = 680 / 1020;
/** The white light on those within the range: how far their lightness is drawn towards white, and how much
 *  of that is laid on (by how much of their light lies there, to this power: most on them, less in the light
 *  round them, which on a small far figure is two or three times its size). */
const WHITE = { toward: 0.85, lift: 0.9, curve: 2.0 };
/** How the PMV is read from the film (glow): points on TAPS directions at one and two times REACH (texels of the film's panels, 960 × 340). */
const TAPS = 8;
const REACH = 2;
/** …and how strong a person's light must be (from … to) for the point's own value to stand instead of the mean. */
const OWN = [0.4, 0.8];
const v3 = (c: number[]) => `vec3(${c.map((v) => v.toFixed(5)).join(', ')})`;

/** The frame's shader: as open-j3.ts's pmvFrag, the light now this scale's colour, and white on those within
 *  the range. `extra` is laid over the finished colour (?open=j4b draws its marks there), and `weight`
 *  scales the light (?open=j4b dims everyone but the person it points at). */
export const pmvFragB = (decl = '', extra = '', weight = '1.0') => `${HEAD}
uniform sampler2D uKeep; // red: how much of anyone's light, green: their PMV (0.5 + PMV / 6), at the loop's first frame
uniform float uOn;       // how far the colour has come in (0 the bare film … 1), after a beat
${decl}
float haloGate(vec2 q) { return 0.0; }
// How much of anyone's light lies at a point of the film, and the PMV it carries.
vec2 glowAt(vec2 q) {
	if (uHasVideo > 0.5) {
		float y = ${PIC.toFixed(5)} + q.y * ${(1 - PIC).toFixed(5)};
		return vec2(texture(uVideo, vec2(0.5 * q.x, y)).r, (texture(uVideo, vec2(0.5 + 0.5 * q.x, y)).r * 2.0 - 1.0) * ${SCALE.toFixed(1)});
	}
	vec2 k = texture(uKeep, q).rg;
	return vec2(k.r, (k.g * 2.0 - 1.0) * ${SCALE.toFixed(1)});
}
// …here: its light, and its PMV read as the mean of the points close round it, each by how much light it
// has. The film lays a person's light only on the piece of the people's mask their body stands on, and
// where two lights still overlap it carries their values weighted by each light to the eighth power and by
// how near the point lies to each one's middle, so a body mostly carries its own (at the loop's crossfade, that of the people of the moment more present, whom
// the page follows: frameAt in open-j3.ts); between the range's people (±0.4) and the rest (±0.6) it leaves
// room for its compression. Where
// two lights are about as strong the value still passes from one to the other; the mean smooths that seam.
vec2 glow(vec2 p) {
	vec2 q = filmAt(p);
	vec2 c = glowAt(q);
	float sw = c.x + 1e-4;
	float sv = c.x * c.y;
	for (int i = 0; i < ${TAPS}; i++) {
		float a = 6.2831853 * float(i) / ${TAPS.toFixed(1)};
		for (int j = 1; j <= 2; j++) {
			vec2 k = glowAt(q + vec2(cos(a), sin(a)) * float(j) * vec2(${(REACH / 960).toFixed(6)}, ${(REACH / 340).toFixed(6)}));
			sw += k.x;
			sv += k.x * k.y;
		}
	}
	// on a person's body, where their light is strong, their own value; the mean only where it thins out
	return vec2(c.x, mix(sv / sw, c.y, smoothstep(${OWN[0].toFixed(2)}, ${OWN[1].toFixed(2)}, c.x)));
}
// The scale's colour at a PMV (labAt in open-j3b.ts), in OKLab.
const vec3 STOP[${STOPS.length}] = vec3[${STOPS.length}](${LAB.map(v3).join(', ')});
vec3 labAt(float v) {
	float x = clamp(v / ${SCALE.toFixed(1)}, -1.0, 1.0);
	x = (sign(x) * pow(abs(x), ${OPEN.toFixed(2)}) + 1.0) * ${(0.5 * (STOPS.length - 1)).toFixed(1)};
	int k = min(int(floor(x)), ${STOPS.length - 2});
	return mix(STOP[k], STOP[k + 1], x - float(k));
}
// How far out of the comfort range a PMV lies (0 at its edge … 1 at the scale's end): the light is stronger there.
float deep(float v) { return pow(clamp((abs(v) - ${COMFORT.toFixed(2)}) / ${(SCALE - COMFORT).toFixed(2)}, 0.0, 1.0), 0.6); }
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
	vec2 g = glow(p);
	// outside the comfort range the scale's colour, none within it, and a little room for the film's
	// compression and the texture's filtering (the film carries those within at most ±0.4 and those outside at
	// least ±0.6, so a value read on one body is seldom carried across the edge)
	float out_ = smoothstep(${COMFORT.toFixed(2)}, ${(COMFORT + 0.08).toFixed(2)}, abs(g.y));
	// white wherever the colour is not: the two together are all of a person's light
	float in_ = 1.0 - out_;
	float wgt = ${weight};
	float amt = clamp(here * g.x * out_ * wgt, 0.0, 1.0);
	// how much of the white light lies here (before any dimming)
	float white = clamp(here * g.x * in_, 0.0, 1.0);
		if (amt > 0.002) {
		vec3 k = labAt(g.y);
		vec3 lab = toLab(c);
		// the person keeps their own light and shade under it: a lift towards the colour's lightness and its hue
		float Lw = mix(lab.x, k.x, 0.45);
		// and it is stronger the further out of the range they are
		c = mix(c, lch(Lw, length(k.yz), degrees(atan(k.z, k.y))), amt * mix(0.66, 0.9, deep(g.y)));
	}
	if (white > 0.002) {
		// as the colour is laid on those outside the range, white on those within: the person keeps their light
		// and shade under it, lifted towards white and their own colour drawn out
		vec3 lab = toLab(c);
		c = mix(c, toSrgb(labToLin(vec3(mix(lab.x, 1.0, ${WHITE.toward.toFixed(2)}), lab.yz * 0.2))), ${WHITE.lift.toFixed(2)} * pow(white, ${WHITE.curve.toFixed(2)}) * wgt);
	}
	c = finish(grain(under(c, p), max(amt, 0.5 * white * wgt)), p);
	${extra}
	o = vec4(c, 1.0);
}`;

let shader = '';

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

/** A row's two values in the panel's columns: a number and its unit, the dot, a number and its unit. */
export const pair = (a: string, au: string, b: string, bu: string) => [a, au, '·', b, bu];

export const openJ3B = {
	get frag() {
		return (shader ||= pmvFragB());
	},
	more: { uKeep: 'k.png' } as Record<string, string>,
	own: {
		stem: 'own/open-j3b',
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
				const ok = room.filter((i) => within(PMV[i])).length;
				const n = say.people[lang];
				// the two places in the room that set people apart: the mean PMV of those there now, and how many
				const mean = (who: number[]) => (who.length ? pair(signed(who.reduce((a, i) => a + PMV[i], 0) / who.length), '', `${who.length}`, n) : '—');
				return {
					title: say.title[lang],
					rows: [
						[say.inside[lang], pair(`${ok}/${room.length}`, n, `${Math.round((ok / Math.max(room.length, 1)) * 100)}`, '%')],
						[say.sun[lang], mean(room.filter((i) => PEOPLE[i][5] > SUNLIT))],
						[say.slot[lang], mean(room.filter((i) => PEOPLE[i][6] > UNDER))]
					],
					chart: scaleChartB(lang, { dots: room.map((i) => ({ x: toAxis(PMV[i]), c: within(PMV[i]) ? '' : cssB(PMV[i]) })) })
				};
			}
		};
	}
};

/** What the frame shows, for those who cannot see it. */
export const openJ3BAlt = {
	en: 'An open-plan office on a winter morning, seen from high in one corner: rows of white desks with monitors, people at work in shirts, knitwear and padded vests, a few walking the aisle. Low sun lies across the desks by the windows on the left; a long slot in the ceiling runs above the desks on the right. Each person carries a light on and round them in the colour of their predicted mean vote: white for everyone within the comfort range; red on the warm side, worn by several of those in the sun by the windows and by most of those walking the aisle; and blue on the cool side, worn by those under the ceiling slot. A panel gives the number of people within the comfort range, from −0.5 to +0.5, and the mean PMV of those in the sun by the windows and of those under the ceiling slot; where the screen has room it also lays every person on the seven-point scale of thermal sensation, from −3 cold through 0 neutral to +3 hot, coloured from blue through white to red, with the edges of the range marked.',
	ko: '겨울 아침의 개방형 사무실을 한쪽 구석 높은 곳에서 내려다본다. 흰 책상이 모니터와 함께 줄지어 있고, 셔츠나 니트, 패딩 조끼 차림의 사람들이 일하며, 몇 사람은 통로를 걷는다. 왼쪽 창가 책상에는 낮은 햇빛이 들고, 오른쪽 책상들 위 천장에는 긴 취출구가 지난다. 사람마다 예측 온열감(PMV)의 색으로 몸과 둘레에 빛을 띤다. 쾌적 범위 안의 사람은 흰빛을 띠고, 따뜻한 쪽의 붉은색은 창가 햇빛 속 사람 몇과 통로를 걷는 사람 대부분이, 서늘한 쪽의 푸른색은 천장 취출구 아래 사람들이 띤다. 패널은 −0.5에서 +0.5까지의 쾌적 범위 안에 있는 사람 수와, 창가 햇빛 속 사람들과 천장 취출구 아래 사람들의 평균 PMV를 싣는다. 화면에 자리가 있으면 사람마다 −3 춥다, 0 중립, +3 덥다의 7점 온열감 척도 위에 놓는다. 척도는 파랑에서 흰색을 지나 빨강으로 칠해지고, 쾌적 범위의 양 끝이 표시된다.'
};
