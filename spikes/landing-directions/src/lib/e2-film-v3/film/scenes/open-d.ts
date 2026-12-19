// The opening frame as roofs after snow (`?open=d`): early on a winter morning, the day after a
// snowfall, a few low roofs of an old neighbourhood seen from a high window. The snow has gone from
// some of them and not from others, because some lose more heat through themselves than others: the
// bays of a metal roof between its rafters (snow stays in lines over the rafters), the middle of a
// tiled roof over its rooms (its cold eaves keep a band of snow), a wide patch of a villa's flat roof,
// a ring round a shop's flue; newer roofs keep all of theirs. A little snow falls and the flue
// breathes a wisp of steam. The colour is laid on the melted surface itself, and nowhere else: one
// warm colour, as deep as the heat that passes through that roof now (U × the difference between
// the rooms and the outdoor air), on the wet roofing's own light and texture. The ring round the
// flue was melted by the flue's own heat, not by the roof's: it takes no colour. The colour comes to
// the hottest roof first, and on each from the middle of its bare patch out to the line where the
// snow begins.
//
// Files (own/open-d…, MEDIA.md): the photograph and its plate; `-d.png` red the melted part of a
// roof (soft at the melt line, read from the photograph inside each roof's segmentation mask), green
// when the colour reaches it, blue which roof it is on (FLUE, then ROOFS below); `.mp4` two panels, the
// change the falling snow and the drifting steam make to the picture (left, 0.5 + half of it) and a
// matte of where they are (right).
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { U, clamp, type Reading, type Run } from '../types.js';

// The model. A winter morning: rooms at 20 °C, the air outside at −4 °C.
const ROOM = 20;
const AIR = -4;
const DT = ROOM - AIR;
// 5 cm of fresh snow (100 kg/m³) fell in the evening; by morning, 12 hours on, a roof whose surface
// was kept at 0 °C long enough to take it all has lost it. To melt it takes its latent heat over
// those hours, and the snow lets some of the heat on up to the air besides (it conducts 0.08 W/m·K;
// the outside surface 0.04 m²K/W). So the snow went from a roof whose own resistance, room to roof
// surface, is no more than (ROOM − 0) / (that heat): its U is then at least U_MELT.
const SNOW = { depth: 0.05, density: 100, latent: 334e3, hours: 12, k: 0.08 };
const R_SE = 0.04;
/** The snow's own resistance (m²K/W). */
const R_SNOW = SNOW.depth / SNOW.k;
const MELT = (SNOW.density * SNOW.depth * SNOW.latent) / (SNOW.hours * 3600);
const UP = (0 - AIR) / (R_SNOW + R_SE);
const U_MELT = 1 / (ROOM / (MELT + UP) + R_SE);
/** The heat a roof loses now with its surface open to the air (W/m²), at or above which its snow has
 *  gone by morning. */
export const Q_MELT = U_MELT * DT;

/** The data texture's first melted part (its blue: 1): the ring round the shop's flue, melted by the
 *  flue gas's heat rather than by heat through the roof, so it takes no colour and no number. */
const FLUE = 1;
/** The roofs whose snow has gone, in the data texture's order after it (its blue: 2, 3, 4), with the
 *  thermal transmittance (W/m²K) of the construction assumed for each. */
const ROOFS = [
	// corrugated steel on timber rafters over a thin ceiling board, nothing between: the bays
	{ U: 2.8 },
	// an old concrete slab with a thin, waterlogged layer of insulation
	{ U: 2.5 },
	// clay tiles bedded on earth over boards and a ceiling, no insulation
	{ U: 2.3 }
] as const;
/** The surfaces whose snow stays, losing less than that: the lines over the metal roof's rafters
 *  (10 cm of timber more), the shop's roof of 50 mm insulated panels (round its flue apart), the newer
 *  roofs (180 mm). */
const COVERED = [0.9, 0.55, 0.18];
/** Heat lost now through a roof still under its snow (W/m²), by the same balance as the threshold:
 *  the snow adds its resistance between the roof and the air, but the roof's face under it cannot be
 *  warmer than 0 °C. Where the snow alone would hold it warmer, the face sits at 0 °C, melting the
 *  snow from below without taking it all by morning, and the roof loses what the rooms send through
 *  it to that face. */
const underSnow = (u: number) => {
	const q = DT / (1 / u + R_SNOW);
	const face = AIR + q * (R_SNOW + R_SE);
	return face <= 0 ? q : ROOM / (1 / u - R_SE);
};
/** Heat lost now through each roof whose snow has gone (its face open to the air), and through those
 *  still under it (W/m²). */
const BARE_Q = ROOFS.map((r) => r.U * DT);
const COVERED_Q = COVERED.map(underSnow);
/** The colour's depth: already plain to see at the melt threshold, full at TOP. */
const TOP = 80;
const depthOf = (q: number) => 0.2 + 0.8 * clamp((q - Q_MELT) / (TOP - Q_MELT));
/** Each melted roof's mean lightness in the photograph (OKLab L, over its melted part), so its colour
 *  can sit at a lightness set by its depth alone, whatever the roofing's own shade: a dark clay roof
 *  and a pale concrete one, losing the same heat, would look alike. Measured from the plate. */
const MEAN_L = [0.355, 0.39, 0.274];

/** The colour laid on (OKLCH): a warm amber against the blue of the snow. The panel's is lighter, to
 *  read on its dark slate. */
export const OPEN_D_INK = { l: 0.76, c: 0.13, h: 58 };
const HUE = 58;
/** On a roof, the colour's lightness at no depth and what depth adds to it; its chroma at full depth;
 *  how much of the roofing's own shading (each pixel lighter or darker than its roof) is kept; and how
 *  much of the photograph's own colour is left under it. */
const L0 = 0.36;
const LSPAN = 0.12;
const CMAX = 0.075;
const TEX = 1.1;
const OVER = 0.9;

let shader = '';
/** The frame's shader, made the first time this way of drawing is asked for. */
const frag = () =>
	(shader ||= `${HEAD}
uniform float uDepth[5]; // the colour's depth on each roof (index: the data texture's blue × 5)
uniform float uMean[5];  // each roof's mean lightness in the photograph
uniform float uOn;       // how far the colour has come in (0 the bare film … 1), after a beat
// In look b the colour's light spills round it (glsl.ts): only from the roofs that take the colour,
// not from the ring the flue melted, and only where and when the colour itself has come (uOn).
float haloGate(vec2 q) {
	ivec2 n = textureSize(uData, 0);
	int id = int(texelFetch(uData, clamp(ivec2(q * vec2(n)), ivec2(0), n - 1), 0).b * 5.0 + 0.5);
	if (id <= ${FLUE}) return 0.0;
	return smoothstep(-0.03, 0.03, min(uRead, uOn) * 1.22 - 0.11 - textureLod(uDataBlur, q, 3.2).g);
}
// The colour on a melted roof: its lightness set by the depth, with the roofing's own shading kept
// on it; its chroma, the depth. (In another look, that look's way of laying a colour on.)
vec3 heat(vec3 c, float amt, int id) {
	float depth = uDepth[id];
	if (uTone > 0.5) return stain(c, amt, depth, ${HUE.toFixed(1)}, 0.15, 1.0, 0.2);
	float L = clamp(${L0.toFixed(3)} + ${LSPAN.toFixed(3)} * depth + ${TEX.toFixed(3)} * (toLab(c).x - uMean[id]), 0.04, 0.95);
	return mix(c, lch(L, ${CMAX.toFixed(3)} * depth, ${HUE.toFixed(1)}), clamp(amt, 0.0, 1.0) * ${OVER.toFixed(2)});
}
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = grade(texture(uBase, p).rgb);
	// which roof: read off the texel itself, so a roof's id is never blended with a neighbour's
	int id = int(texelFetch(uData, ivec2(p * vec2(textureSize(uData, 0))), 0).b * 5.0 + 0.5);
	float amt = 0.0;
	if (d.r > 0.003 && id > ${FLUE}) {
		float line = min(uRead, uOn) * 1.22 - 0.11;
		amt = d.r * smoothstep(-0.03, 0.03, line - d.g);
		c = heat(c, amt, id);
	}
	// the snow falling and the steam, in front of the roofs: what they add to the picture (the film's
	// left half, 0.5 + half the change), where its matte says they are, so a roof's colour stays under
	if (uHasVideo > 0.5) {
		vec2 q = filmAt(p);
		float a = clamp((texture(uVideo, vec2(0.5 + 0.5 * q.x, q.y)).r - 0.02) / 0.1, 0.0, 1.0);
		if (a > 0.0) c = clamp(c + (texture(uVideo, vec2(0.5 * q.x, q.y)).rgb - 0.5) * 2.0 * a, 0.0, 1.0);
	}
	o = vec4(finish(grain(under(c, p), amt), p), 1.0);
}`);

const say = {
	title: { en: 'Heat these roofs are losing now', ko: '이 지붕들이 지금 잃는 열' },
	melt: { en: 'Snow melts', ko: '눈이 녹는 열' },
	each: { en: 'Roof by roof', ko: '지붕마다' }
};
const wm2 = (q: number) => `${Math.round(q)} W/m²`;

/** The panel: every roof's heat, highest first, as steps of a falling line, and the threshold above
 *  which the snow goes, as a flat one: the steps above it are the roofs in colour. */
const chart = () => {
	const steps = [...BARE_Q, ...COVERED_Q].sort((a, b) => b - a);
	const top = 90;
	const fall: number[] = [];
	for (const q of steps) for (let i = 0; i < 8; i++) fall.push(q / top);
	return { kind: 'fall' as const, flat: fall.map(() => Q_MELT / top), fall };
};

/** Seconds the bare film runs before the colour comes, and how long it takes to come. */
const BEAT = 0.4;
const COME = 1.8;

export const openD = {
	get frag() {
		return frag();
	},
	more: {} as Record<string, string>,
	own: {
		stem: 'own/open-d',
		focus: [0.5, 0.62] as [number, number],
		upright: [0.16, 0, 0.5, 1] as [number, number, number, number],
		ink: OPEN_D_INK,
		film: { box: [0, 0, 1, 1], matte: 1 }
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
		const u = U(gl, prog);
		gl.uniform1fv(u('uDepth[0]'), new Float32Array([0, 0, ...BARE_Q.map(depthOf)]));
		gl.uniform1fv(u('uMean[0]'), new Float32Array([0.5, 0.5, ...MEAN_L]));
		const lo = Math.min(...COVERED_Q);
		const hi = Math.max(...BARE_Q);
		const ch = chart();
		let t0 = -1;
		return {
			frame(t, dt) {
				if (t0 < 0) t0 = t;
				// A frame held still (motion reduced), or one already seen in colour, has it all.
				gl.uniform1f(u('uOn'), dt === 0 || shown ? 1 : clamp((t - t0 - BEAT) / COME));
			},
			reading(lang: Lang): Reading {
				return {
					title: say.title[lang],
					rows: [
						[say.melt[lang], lang === 'ko' ? `${wm2(Q_MELT)} 넘게` : `over ${wm2(Q_MELT)}`],
						[say.each[lang], `${Math.round(lo)}–${wm2(hi)}`]
					],
					chart: ch
				};
			}
		};
	}
};

/** What the frame shows, for those who cannot see it. */
export const openDAlt = {
	en: 'Low roofs of an old neighbourhood the morning after a snowfall, seen from above in the blue light before sunrise. Where heat rising through a roof has melted its snow, the bare wet roofing is tinted amber, deeper on the roofs that let out more heat. The snow left on the roofs stays white, and the small ring melted round an exhaust pipe is left untinted.',
	ko: '눈 온 다음 날 해 뜨기 전 푸른 빛 속에서 내려다본 오래된 동네의 낮은 지붕들. 지붕을 지나 올라온 열에 눈이 녹아 젖은 지붕 면이 드러난 곳에만 호박색이 입혀져, 열이 많이 새는 지붕일수록 짙다. 지붕에 남은 눈은 하얗고, 배기관 둘레에 둥글게 녹은 자리에는 색이 없다.'
};
