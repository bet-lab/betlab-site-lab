// Exergy analysis, the steam tracked in every frame of its film.
// The loop of film is three panels of the same box of the photograph: the picture, how much steam is
// at each point in that frame, and how far the steam at that point has come along the plume since it
// left the mouth (carried frame to frame by the steam's own motion). The colour is laid where the steam
// is, as thick as it is, and its depth is the exergy left after that much of the way — so it moves
// with the billows, thins at their edges and is spent soon after the mouth. The steam was found in each
// frame by a video segmentation model, by how much darker it is than the sky round it, and (for its thin
// wisps) by how far it differs from that point's own sky in the frames the steam leaves it clear.
// `-k.png` is the first frame of the loop (the still is that frame): what stands where the film does
// not run (motion reduced, or before the film has come).
// The steam leaves the stack from behind its rim. The rim seen from below is an arc, higher in the middle;
// it is measured column by column in the film's own picture and drawn here as a curve, so the steam
// and its colour stop at the rim at the screen's own resolution and none lands on the metal. The film's
// panels carry the steam a few rows down past the rim for this cut to meet.
import { HEAD } from '../glsl.js';
import { meta } from '../meta.js';
import { plume, share } from '../physics.js';
import { U, clamp, type Lang, type Probe, type Reading, type Run, type Scene } from '../types.js';

const M = meta.exergy;
/** Travelled path 1.0 in the film's third panel is this many times the reach of the plume. */
export const TRAVEL = 1.25;

const frag = `${HEAD}
uniform sampler2D uKeep;
uniform float uEx[9];
// The rim: its height at t = (x - centre) / half-width as a polynomial (t^0..t^6), how soft its edge is
// (half its width), and the centre, half-width and two sides of the stack, in pixels of the photograph
// 1920 across counted from pixel centres.
uniform vec4 uRimA;
uniform vec4 uRimB;
uniform vec4 uRimX;
// The look's halo follows the scene's still mask, which this film's steam does not keep to: none here.
float haloGate(vec2 q) { return 0.0; }
vec3 panel(vec2 q, float k) { return texture(uVideo, vec2((k + q.x) / 3.0, q.y)).rgb; }
// How much of this point the stack's metal covers: below the arc of the rim, between the sides. The edge
// is as soft as the picture's own edge there, so steam half over the metal takes half the colour.
float metal(vec2 p) {
	vec2 x = wide(p) * vec2(1920.0, 1080.0) - 0.5;
	float t = clamp((x.x - uRimX.x) / uRimX.y, -1.0, 1.0);
	float r = uRimA.x + t * (uRimA.y + t * (uRimA.z + t * (uRimA.w + t * (uRimB.x + t * (uRimB.y + t * uRimB.z)))));
	vec2 f = max(max(fwidth(x), vec2(1e-4)), vec2(2.0 * uRimB.w));
	float below = clamp((x.y - r) / f.y + 0.5, 0.0, 1.0);
	float sides = clamp((x.x - uRimX.z) / f.x + 0.5, 0.0, 1.0) * clamp((uRimX.w - x.x) / f.x + 0.5, 0.0, 1.0);
	return below * sides;
}
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec2 q = filmAt(p);
	// The steam of the film, where the film runs, and none on the stack's metal.
	float gate = smoothstep(0.0, 0.2, d.b) * (1.0 - metal(p));
	vec3 c = texture(uBase, p).rgb;
	float dens, trav;
	vec3 steam;
	if (uHasVideo > 0.5) {
		steam = panel(q, 0.0);
		dens = panel(q, 1.0).r * gate;
		trav = panel(q, 2.0).r;
	} else {
		vec3 k = texture(uKeep, q).rgb;
		steam = vec3(k.r);
		dens = k.r * gate;
		trav = k.g;
	}
	if (uHasVideo > 0.5) c = mix(c, steam, d.b);
	c = grade(c);
	float amt = smoothstep(0.0, 0.7, dens) * come(trav);
	if (amt > 0.002) {
		float x = clamp(trav, 0.0, 1.0) * 8.0;
		int i = int(min(floor(x), 7.0));
		float left = mix(uEx[i], uEx[i + 1], x - float(i));
		// The exergy left, drawn with restraint: full only at the mouth, a blush once the steam is a little
		// way off (left^2.2: 0.41 an eighth of the way, 0.15 three eighths, 0.04 at the end), laid on the
		// steam's own lightness so its grey shading and billows show through. A thin edge has mixed with
		// more air than the core.
		float deep = pow(left, 2.2) * (0.45 + 0.55 * smoothstep(0.1, 0.8, dens));
		if (uTone > 0.5) c = tint(c, amt, 0.17 * deep, 28.0, deep);
		else {
			vec3 lab = toLab(c);
			vec3 t = lch(lab.x * mix(1.0, 0.86, deep), 0.17 * deep * smoothstep(0.0, 0.3, lab.x), 28.0);
			c = mix(c, t, amt);
		}
		c += brink(trav) * dens * (0.4 + 0.6 * deep) * vec3(0.12, 0.04, 0.02);
	}
	o = vec4(finish(grain(under(c, p), amt), p), 1.0);
}`;

/**
 * The story the page's scroll tells (?by=scroll&exergy=b). A point goes along the plume from the mouth of the stack, over
 * the colour as it lies there. It is told how warm the steam is at the point, and what each kilogram of the exhaust has
 * left: all of its energy, for mixing with the air loses none, and less and less of its exergy.
 *
 * WAY: a smooth way through the plume in the photograph, a little under its middle, so that it keeps below the page's head
 * line: where it is at every twentieth of the way the steam is tracked (the film's third panel, the mean of the loop's
 * frames). There is steam at each of these in at least six of seven frames of the loop; farther on in fewer.
 */
const WAY = [
	[0.583, 0.535], [0.559, 0.471], [0.541, 0.428], [0.522, 0.393], [0.5, 0.357], [0.473, 0.322],
	[0.443, 0.291], [0.411, 0.264], [0.375, 0.241], [0.329, 0.22], [0.293, 0.208], [0.26, 0.199]
] as const;
const FAR = (WAY.length - 1) / 20;
const along = (way: number): [number, number] => {
	const k = clamp(way, 0, FAR) * 20;
	const i = Math.min(Math.floor(k), WAY.length - 2);
	const [a, b] = [WAY[i], WAY[i + 1]];
	return [a[0] + (b[0] - a[0]) * (k - i), a[1] + (b[1] - a[1]) * (k - i)];
};
/** How far along the way the point has come to so much of the photograph from its left (`axis` 0) or its top (1): it goes
 *  left and up all along. */
const comesTo = (axis: 0 | 1, to: number) => {
	const i = WAY.findIndex((p) => p[axis] <= to);
	if (i < 1) return i ? FAR : 0;
	const [a, b] = [WAY[i - 1][axis], WAY[i][axis]];
	return (i - 1 + (a - to) / (a - b)) / 20;
};
/** What part of the story the point is under way. Before it, it waits at the mouth; after it, at the end. */
const GOES = [0.06, 0.88] as const;
/** The room the point keeps to the frame's side (of its width), to its foot (px) and to its top, where the page's own head
 *  line and its shade lie (px; on a phone held upright, on any other window), but no more than so much of a low frame's
 *  height. */
const SIDE = 0.09;
const FOOT = 16;
const TOP = [80, 136] as const;
const TOP_MOST = 0.32;
/** Where the words stand: in the open sky under the plume; in a low window, where the area's own words lie there, in the
 *  sky on its other side. */
const WORDS_AT = { at: [0.336, 0.512], tall: [0.336, 0.512], low: [0.655, 0.33] } as const;

const WORDS = {
	en: { title: 'Energy stays, its power to do work fades', steam: 'Steam', energy: 'Energy left', exergy: 'Exergy left', names: ['Energy', 'Exergy'] },
	ko: { title: '에너지는 그대로, 할 수 있는 일은 줄어든다', steam: '김', energy: '남은 에너지', exergy: '남은 엑서지', names: ['에너지', '엑서지'] }
} as const;

/** The exergy panel's reading, the same as the scene's own. */
const reading = () => {
	const pl = plume();
	const mouth = pl.at(1).exergy;
	const top = pl.at(share(1)).exergy;
	const curve = Array.from({ length: 33 }, (_, k) => pl.at(share(k / 32)).exergy / mouth);
	return (lang: 'en' | 'ko') => ({
		title: lang === 'ko' ? '굴뚝 입구에서 대기까지, 배기 중 건공기 1 kg당' : 'From the mouth of the stack to the air, per kg of dry air in the exhaust',
		rows: (lang === 'ko'
			? [
					['에너지', `${pl.energy.toFixed(0)} kJ, 그대로`],
					['엑서지', `${mouth.toFixed(1)} → ${top.toFixed(1)} kJ`]
				]
			: [
					['Energy', `${pl.energy.toFixed(0)} kJ, all the way`],
					['Exergy', `${mouth.toFixed(1)} → ${top.toFixed(1)} kJ`]
				]) as [string, string][],
		chart: { kind: 'fall' as const, flat: curve.map(() => 1), fall: curve }
	});
};

/** The rim of the stack as the film's picture has it: the polynomial of its height (t^0..t^6), half the
 * width of its edge (one pixel of the film), then the stack's centre, half-width and two sides, all in
 * pixels of the photograph 1920 across from pixel centres. */
const RIM = {
	y: [586.921, -0.7638, 4.5375, -0.4326, -3.2523, 0.4786, 5.6057],
	soft: 0.5,
	x: [1140.7, 40.3, 1100.4, 1181.0] as [number, number, number, number]
};

export const exergy: Scene = {
	stem: 'own/exergy-a',
	more: { uKeep: 'k.png' },
	frag,
	focus: [0.56, 0.3],
	upright: [0.31, 0, 0.5, 1],
	ink: { l: 0.6, c: 0.2, h: 28 },
	create(gl, prog): Run {
		const u = U(gl, prog);
		const pl = plume();
		const mouth = pl.at(1).exergy;
		// The exergy left after a path of k/8 of the panel's full length (TRAVEL reaches).
		gl.uniform1fv(u('uEx[0]'), new Float32Array(Array.from({ length: 9 }, (_, k) => pl.at(share((k / 8) * TRAVEL * M.reach)).exergy / mouth)));
		gl.uniform4f(u('uRimA'), RIM.y[0], RIM.y[1], RIM.y[2], RIM.y[3]);
		gl.uniform4f(u('uRimB'), RIM.y[4], RIM.y[5], RIM.y[6], RIM.soft);
		gl.uniform4f(u('uRimX'), ...RIM.x);
		const read = reading();
		const curve = Array.from({ length: 33 }, (_, k) => pl.at(share(k / 32)).exergy / mouth);
		/** How far the page has the story told; none, where it is not told by the page. */
		let at: number | undefined;
		/** Where on its way the point is first and last in the part of the photograph the frame shows, and where it is, now
		 *  and when the words were last asked for. (The mouth of the stack is in sight but in a window many times as wide as
		 *  it is high.) */
		let from = 0;
		let far = FAR;
		let way = 0;
		let said = -1;
		/** The steam where the point is: how far it has come (in reaches of the plume, as the chart is drawn), and what is
		 *  told of it: its temperature, all of its energy, and the share of its exergy it has left. */
		const here = (lang: Lang) => {
			const s = way * TRAVEL * M.reach;
			const m = pl.at(share(s));
			const w = WORDS[lang];
			const rows: [string, string][] = [
				[w.steam, `${Math.round(m.t)}\u00a0°C`],
				[w.energy, '100%'],
				[w.exergy, `${Math.round((m.exergy / mouth) * 100)}%`]
			];
			return { s, rows };
		};
		return {
			frame(_t, _dt, _clip, _filmed, _read, told) {
				at = told;
				way = told === undefined ? 0 : from + (far - from) * clamp((told - GOES[0]) / (GOES[1] - GOES[0]), 0, 1);
			},
			shows(part, h, upright) {
				const down = (share: number) => part[1] + share * part[3];
				far = Math.min(comesTo(0, part[0] + SIDE * part[2]), comesTo(1, down(Math.min(TOP[upright ? 0 : 1] / h, TOP_MOST))));
				from = Math.min(far, comesTo(1, down(1 - FOOT / h)));
			},
			due: () => at !== undefined && way !== said,
			probe(lang: Lang): Probe | undefined {
				said = way;
				return at === undefined ? undefined : { at: along(way), words: WORDS_AT, rows: here(lang).rows };
			},
			reading(lang): Reading {
				if (at === undefined) return read(lang);
				const { s, rows } = here(lang);
				return { title: WORDS[lang].title, rows, chart: { kind: 'plume', fall: curve, now: s, names: [...WORDS[lang].names] }, alt: exergyOnceAlt[lang] };
			}
		};
	}
};

/** What the frame shows as the page's scroll tells it, and its photograph, where that begins (film/alts.ts). */
const exergyOnceAlt = {
	en: 'Steam rolling out of a rooftop stack under an overcast sky. It is shown in deep red at the mouth, where it is at 50\u00a0°C, and the red gives way to its own grey as it mixes with the air and cools. A point goes along with it from the mouth. All of the energy stays on the way; the exergy, the work it could do, falls fast, to a half and on toward a third.',
	ko: '흐린 하늘 아래 옥상 굴뚝에서 뿜어져 나오는 김. 입구의 김은 50\u00a0°C이고 짙은 붉은색으로 표시된다. 김은 공기와 섞여 식으며 붉은빛을 잃고 본래의 회색으로 돌아간다. 점 하나가 굴뚝 입구부터 김을 따라 올라간다. 올라가는 동안 에너지는 그대로지만, 할 수 있는 일을 뜻하는 엑서지는 절반으로, 다시 3분의 1 수준으로 빠르게 줄어든다.'
};
export const exergyPhotoAlt = {
	en: 'Grey steam rolling out of a tall rooftop stack under an overcast sky. The city lies low beyond it.',
	ko: '흐린 하늘 아래, 옥상의 높은 굴뚝에서 회색 김이 뿜어져 나온다. 그 너머로 도시가 낮게 펼쳐져 있다.'
};
