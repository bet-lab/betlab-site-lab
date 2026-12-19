// The opening frame as people in one office who do not feel it alike (`?open=j2`): a Korean open-plan
// office on a winter morning, seen from high in one corner. Low sun lies in long patches across the
// floor and desks by the windows; a long slot in the ceiling blows conditioned air down over the desks
// at the right; people sit at their desks in shirts or in thick knitwear and padded vests, and a few
// walk the aisles. Round each person the floor and desk take a pale light of that person's own thermal
// sensation, warm or cool, and it follows them as they move: in the sun by the windows it leans warm,
// under the ceiling slot cool, and in the same row one feels warm in a vest and the next cool in a
// shirt. Near neutral the floor keeps its own colour.
//
// The model. The room: air 23 °C, its surfaces 23 °C, 30 % relative humidity, the air nearly still
// (0.1 m/s). Where a person sits in the sun (the share of the sunlit patch round them in the
// photograph) their mean radiant temperature rises by up to SUN_DTR (the effect of direct sun through
// glazing on a seated body, as ASHRAE 55's SolarCal estimates it for a low winter sun); under the
// ceiling slot (where its air falls, from the slot's line in the photograph) the air there is up to
// JET.dt cooler and faster by up to JET.dv. Clothing is read off each person in the film (shirt,
// knitwear, padded vest or jacket), and the chair adds its 0.1 clo; activity from how they move:
// seated office work 1.1 met, standing 1.4 met, walking by the ASHRAE 55 table with their speed. Their
// predicted mean vote is Fanger's (ISO 7730), with the relative air speed of a moving body. What a
// person feels is that vote plus their own offset (between-person, SIGMA_B — what is left once their
// clothing and place are counted) and a swing within their own range (within-person, SIGMA_W): a
// hierarchical Bayesian model of thermal sensation votes in the form of the studies it follows (J.
// Building Eng. 2022; Building and Environment 2025). A person is satisfied when |TSV| ≤ 1. On screen
// each person's offset (PEOPLE) is drawn once from both spreads, less the part the slow swing (SWING)
// shows, so the people in the film spread as the model's do; as drawn, the share over the loop
// (56–76 %) lies within the model's 90 % interval (48–77 %).
//
// Files (own/open-j2…, MEDIA.md): as for ?open=j (open-j.ts): the photograph (its floor the loop's first
// frame), `-d.png` (red where the light may lie, green when the colour reaches it, blue where the film
// plays), `.mp4` three panels (the picture of the film's box above; below, side by side at half its
// size, how much of anyone's light is at each point and the sensation there), `-k.png` those two at the
// loop's first frame.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { pmv } from '../physics.js';
import { U, clamp, gauss, ring, rng, type Reading, type Run } from '../types.js';
import { real } from './open-own.js';
import { LOOP, PEOPLE } from './open-j2-people.js';

/** The room. */
const ROOM = { ta: 23, tr: 23, rh: 30, v: 0.1 };
const CHAIR = 0.1;
/** Full sun on a seated person by the window raises their mean radiant temperature by this (K). */
export const SUN_DTR = 12;
/** Under the ceiling slot's fall of air: this much cooler (K) and faster (m/s) at its fullest. */
export const JET = { dt: 2, dv: 0.3 };
/** What a person feels beyond their vote: spread between people once clothing and place are counted,
 *  within one person, and a bias of the whole room (scale steps), each uncertain in turn (sd). */
const SIGMA_B = { mean: 0.6, sd: 0.06 };
const SIGMA_W = { mean: 0.55, sd: 0.05 };
const BIAS_SD = 0.15;
/** The swing within a person's range shown over one loop, and the sensation that takes the full colour. */
const SWING = 0.3;
export const FULL = 2;
/** The loop: film frames 0..N−1, the last K laid over the first K (half a second), played from frame K. */
const N = LOOP.n;
const K = LOOP.k;
const L = N - K;

/** One person's conditions and vote: their place's air and surfaces, their clothing and activity. */
export const voteOf = (met: number, clo: number, seated: number, sun: number, jet: number) =>
	pmv(ROOM.ta - JET.dt * jet, ROOM.tr + SUN_DTR * sun, ROOM.v + JET.dv * jet + 0.3 * Math.max(met - 1, 0), ROOM.rh, met, clo + (seated ? CHAIR : 0));
/** Each person's PMV. */
const VOTE = PEOPLE.map(([, , met, clo, seated, sun, jet]) => voteOf(met, clo, seated, sun, jet));
/** The film frame shown at a step of the loop (0..L−1): through the overlap, the one more present. */
const frameAt = (s: number) => {
	const o = (s + K) % L;
	if (o >= K) return o;
	const w = (o + 0.5) / K;
	return w * w * (3 - 2 * w) < 0.5 ? L + o : o;
};
/** Who is in the room at each step of the loop (indices into PEOPLE). */
const PRESENT = Array.from({ length: L }, (_, s) => {
	const f = frameAt(s);
	return PEOPLE.flatMap(([f0, f1], i) => (f >= f0 && f <= f1 ? [i] : []));
});
/** What each feels at a step of the loop. */
const feel = (i: number, s: number) => {
	const [, , , , , , , own, n, phi] = PEOPLE[i];
	return VOTE[i] + own + SWING * Math.sin((2 * Math.PI * n * s) / L + phi);
};
/** The share of them within one step of neutral, at every step of the loop. */
const SHARE = PRESENT.map((room, s) => room.filter((i) => Math.abs(feel(i, s)) <= 1).length / Math.max(room.length, 1));
/** The model's 90 % interval for the share satisfied in the room as filmed: a moment of the loop drawn
 *  at random gives the people in the room then (their number, clothing, places and activity as filmed);
 *  the bias and both spreads are drawn from their priors, then each person's offset and swing, and the
 *  share counted, many times over. Worked out the first time the panel asks, not when the module loads,
 *  so the other opening frames do not pay for it. */
let intervalMemo: readonly [number, number] | undefined;
const interval = () => (intervalMemo ??= intervalOf());
const intervalOf = () => {
	const r = rng(20261219);
	const shares: number[] = [];
	for (let k = 0; k < 4000; k++) {
		const room = PRESENT[Math.floor(r() * L)];
		const bias = BIAS_SD * gauss(r);
		const sb = Math.abs(SIGMA_B.mean + SIGMA_B.sd * gauss(r));
		const sw = Math.abs(SIGMA_W.mean + SIGMA_W.sd * gauss(r));
		let ok = 0;
		for (const i of room) if (Math.abs(VOTE[i] + bias + sb * gauss(r) + sw * gauss(r)) <= 1) ok++;
		shares.push(ok / Math.max(room.length, 1));
	}
	shares.sort((a, b) => a - b);
	return [shares[Math.floor(0.05 * shares.length)], shares[Math.floor(0.95 * shares.length)]] as const;
};

/** The colours of the light: warm amber for warmer than neutral, a cool blue for cooler (OKLCH hue). */
const WARM = 62;
const COOL = 236;
export const OPEN_J2_INK = { l: 0.78, c: 0.11, h: WARM };
/** The picture's share of the film's height; the panels below take the rest. */
const PIC = 680 / 1020;

let shader = '';
const frag = () =>
	(shader ||= `${HEAD}
uniform sampler2D uKeep; // red: how much of anyone's light, green: their sensation (0.5 + half), at the loop's first frame
uniform float uOn;       // how far the colour has come in (0 the bare film … 1), after a beat
uniform float uDpr;      // device pixels to a CSS pixel
// No light spills round this one: it is light already.
float haloGate(vec2 q) { return 0.0; }
// How much of anyone's light lies here, and the sensation it carries (−1 cool … 1 warm, at FULL).
vec2 glow(vec2 p) {
	vec2 q = filmAt(p);
	if (uHasVideo > 0.5) {
		float y = ${PIC.toFixed(5)} + q.y * ${(1 - PIC).toFixed(5)};
		return vec2(texture(uVideo, vec2(0.5 * q.x, y)).r, texture(uVideo, vec2(0.5 + 0.5 * q.x, y)).r * 2.0 - 1.0);
	}
	vec2 k = texture(uKeep, q).rg;
	return vec2(k.r, k.g * 2.0 - 1.0);
}
// The point of the picture under a pixel of the canvas.
vec2 at(vec2 f) { return uCrop.xy + vec2(f.x, uRes.y - f.y) / uRes * uCrop.zw; }
// A fine stipple of light in the pool, one speck in a cell of C pixels somewhere off its middle, lit
// where the pool is strong enough for that speck's own threshold: as a person walks, their pool lights
// the specks ahead and lets go of those behind.
float specks(vec2 f, float C, float r) {
	float ink = 0.0;
	vec2 base = floor(f / C - 0.5);
	for (int i = 0; i < 4; i++) {
		vec2 cell = base + vec2(float(i & 1), float(i >> 1));
		vec2 mid = (cell + mix(vec2(r / C), vec2(1.0 - r / C), vec2(hash(cell + 5.1), hash(cell + 24.3)))) * C;
		vec2 q = at(mid);
		vec2 g = glow(q);
		float want = g.x * g.x * g.x * smoothstep(0.06, 0.45, abs(g.y)) * texture(uData, q).r;
		float on = smoothstep(0.0, 0.1, want * 0.7 - hash(cell + 7.7));
		if (on <= 0.0) continue;
		ink = max(ink, on * (1.0 - smoothstep(r - 0.5, r + 0.5, length(f - mid))));
	}
	return ink;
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
		c *= 1.0 - 0.16 * smoothstep(0.62, 0.3, w.x) * smoothstep(0.44, 0.33, w.y) * smoothstep(0.2, 0.27, w.y);
	}
	float line = min(uRead, uOn) * 1.22 - 0.11;
	float here = d.r * smoothstep(-0.03, 0.03, line - d.g);
	float amt = 0.0;
	if (here > 0.003) {
		vec2 g = glow(p);
		float depth = clamp(abs(g.y), 0.0, 1.0);
		float hue = g.y > 0.0 ? ${WARM.toFixed(1)} : ${COOL.toFixed(1)};
		// everyone's light lifts the floor and desk round them, even near neutral, where it stays colourless
		float lit = here * g.x;
		amt = lit * smoothstep(0.06, 0.45, depth);
		if (uTone > 0.5) c = stain(c, amt, depth, hue, 0.15, 1.0, 0.2);
		else {
			vec3 lab = toLab(c);
			float Lw = lab.x + (0.08 + 0.14 * depth) * (1.0 - lab.x);
			// the cool blue reads stronger than the amber at the same chroma: a little less of it. Stronger than
			// ?open=j's: here the light stands among desks and monitors, not on an open floor
			float cmax = (0.07 + 0.095 * depth) * (g.y > 0.0 ? 1.0 : 0.82);
			c = mix(c, lch(mix(lab.x, Lw, clamp(lit, 0.0, 1.0)), cmax * clamp(amt / max(lit, 1e-3), 0.0, 1.0), hue), clamp(lit, 0.0, 1.0) * 0.9);
		}
		float r = max(0.5 * uDpr, 0.7);
		float s = specks(gl_FragCoord.xy, r * 3.4, r);
		if (s > 0.0) c = mix(c, lch(0.9, 0.07 + 0.07 * depth, hue), s * 0.45 * here);
	}
	o = vec4(finish(grain(under(c, p), amt), p), 1.0);
}`);

const say = {
	title: {
		en: 'People in this office who feel thermally comfortable',
		ko: '이 사무실에서 온열 쾌적을 느끼는 사람'
	},
	now: { en: 'Now', ko: '지금' },
	range: { en: 'Model, 90% interval', ko: '모델의 90% 구간' }
};
const pct = (x: number) => `${Math.round(x * 100)}%`;
/** The chart's box spans shares of 40 % to 90 %. */
const toChart = (x: number) => clamp((x - 0.4) / 0.5);

/** Seconds the bare film runs before the colour comes, and how long it takes to come. */
const BEAT = 0.4;
const COME = 1.8;

export const openJ2 = {
	get frag() {
		return frag();
	},
	more: { uKeep: 'k.png' } as Record<string, string>,
	own: {
		stem: 'own/open-j2',
		focus: [0.5, 0.6] as [number, number],
		upright: [0.38, 0, 0.5, 1] as [number, number, number, number],
		ink: OPEN_J2_INK,
		film: { box: [0, 400 / 1080, 1, 680 / 1080], matte: 0 }
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean): Run {
		const u = U(gl, prog);
		const drawn = real(gl);
		let bw = 0;
		let bh = 0;
		let t0 = -1;
		let step = 0;
		const trail = ring(48, SHARE[0]);
		let acc = 0;
		return {
			frame(t, dt, clip, filmed) {
				if (t0 < 0) t0 = t;
				step = filmed ? Math.floor(clamp(clip, 0, 0.99999) * L) : 0;
				acc += dt;
				if (acc >= 0.15 || dt === 0) {
					acc = 0;
					trail.push(SHARE[step]);
				}
				if (!drawn) return;
				if (gl.drawingBufferWidth !== bw || gl.drawingBufferHeight !== bh) {
					const css = (gl.canvas as HTMLCanvasElement).clientWidth;
					gl.uniform1f(u('uDpr'), css > 0 ? gl.drawingBufferWidth / css : 1);
					if (css > 0) {
						bw = gl.drawingBufferWidth;
						bh = gl.drawingBufferHeight;
					}
				}
				gl.uniform1f(u('uOn'), dt === 0 || shown ? 1 : clamp((t - t0 - BEAT) / COME));
			},
			reading(lang: Lang): Reading {
				return {
					title: say.title[lang],
					rows: [
						[say.now[lang], pct(SHARE[step])],
						[say.range[lang], `${Math.round(interval()[0] * 100)}–${pct(interval()[1])}`]
					],
					chart: {
						kind: 'band',
						lo: toChart(interval()[0]),
						hi: toChart(interval()[1]),
						trail: trail.values.map(toChart)
					}
				};
			}
		};
	}
};

/** What the frame shows, for those who cannot see it. */
export const openJ2Alt = {
	en: 'An open-plan office on a winter morning, seen from high in one corner: rows of white desks with monitors, people at work in shirts, knitwear and padded vests, a few walking the aisle. Low sun lies in long patches across the floor and the desks by the windows on the left; a long slot in the ceiling runs above the desks on the right. Round each person the floor and desk take a pale light of their own, warm amber or cool blue, that follows them as they move: in the sun by the windows it leans warm, under the ceiling slot cool, and side by side one feels warm and the next cool. Near neutral the floor keeps its own colour. A panel gives the share of people who feel thermally comfortable now and the model’s 90% interval for it.',
	ko: '겨울 아침의 개방형 사무실을 한쪽 구석 높은 곳에서 내려다본다. 흰 책상이 모니터와 함께 줄지어 있고, 셔츠나 니트, 패딩 조끼 차림의 사람들이 일하며, 몇 사람은 통로를 걷는다. 왼쪽 창가에는 낮은 햇빛이 바닥과 책상 위에 길게 들고, 오른쪽 책상들 위 천장에는 긴 취출구가 지난다. 사람마다 둘레의 바닥과 책상에 저마다의 옅은 빛이 따뜻한 호박색이나 찬 푸른색으로 깔려 움직임을 따라간다. 창가 햇빛 속에서는 따뜻한 쪽으로, 천장 취출구 아래에서는 찬 쪽으로 기울고, 나란히 앉은 두 사람도 하나는 따뜻하고 하나는 차다. 중립에 가까우면 바닥은 제 색 그대로다. 패널에는 지금 온열 쾌적을 느끼는 사람의 비율과 그 모델의 90% 구간이 나온다.'
};
