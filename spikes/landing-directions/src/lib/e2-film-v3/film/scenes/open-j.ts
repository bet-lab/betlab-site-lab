// The opening frame as people in one room who do not feel it alike (`?open=j`): a public building's
// bright glass atrium seen from a high balcony, people crossing it and sitting on its benches. Around
// each person's feet the floor takes a pale light of that person's own thermal sensation, warm or
// cool, and follows them: the same room, the same air, but one feels warm and the one beside them
// cool, and the light of each drifts a little over time. Someone walking makes more heat than someone
// sitting, so the walkers lean warm; the seated, cool. Near neutral the floor keeps its own colour.
//
// The model. The room is one: air 24 °C, its surfaces 25 °C, 45 % relative humidity, the air still
// (0.1 m/s). Each person's predicted mean vote (Fanger, ISO 7730) comes from what they are doing, read
// off the film: seated 1.0 met, standing 1.2 met, walking from 1.2 met at rest up the ASHRAE 55 table
// with their walking speed (the speed measured on the floor of the film); 0.7 clo, and the chair's
// 0.1 clo for those seated; the relative air speed of a moving body (ISO 7730, v + 0.3 (met − 1)).
// What a person actually feels is that vote plus their own offset (between-person, standard deviation
// SIGMA_B) and a swing within their own range (within-person, SIGMA_W); a hierarchical Bayesian model
// of thermal sensation votes in the form of the studies it follows (J. Building Eng. 2022: between- and
// within-person variability of thermal satisfaction; Building and Environment 2025: how the spread of
// metabolic rate widens the uncertainty of PMV). A person is satisfied when their sensation lies
// within one step of neutral (|TSV| ≤ 1). The offsets were drawn once, the same for every visit; the
// swing shown over the loop is a slow part of the within-person spread, SWING at most.
//
// Files (own/open-j…, MEDIA.md): the photograph (its floor the loop's first frame), `-d.png` red where
// the light may lie (the floor below the galleries), green when the colour reaches it (nearest first),
// blue where the film plays; `.mp4` three panels: the picture of the film's box (top two thirds), and
// side by side below at half its size, how much of anyone's light is at each point (left) and their
// sensation there (right, 0.5 + half of it, full at |TSV| = FULL), both baked from the tracking of every
// person in the film (SAM 3 masks) and this model. `-k.png` holds those two at the loop's first frame
// (red, green), for the frame held still.
import type { Lang } from "#lib/site/topics.js";
import { HEAD } from "../glsl.js";
import { pmv } from "../physics.js";
import {
  U,
  clamp,
  gauss,
  ring,
  rng,
  type Reading,
  type Run,
} from "../types.js";
import { real } from "./open-own.js";
import { PEOPLE } from "./open-j-people.js";

/** The room. */
const ROOM = { ta: 24, tr: 25, rh: 45, v: 0.1 };
const CLO = 0.7;
const CHAIR = 0.1;
/** The model's spread of sensation between people and within one person (scale steps), and its prior
 *  on a bias of the whole crowd from the PMV. Each is uncertain in turn (sd of its own). */
const SIGMA_B = { mean: 0.8, sd: 0.08 };
const SIGMA_W = { mean: 0.55, sd: 0.05 };
const BIAS_SD = 0.15;
/** The swing within a person's range shown over one loop, and the sensation that takes the full colour. */
const SWING = 0.3;
export const FULL = 2;
/** The loop: film frames 0..N−1, the last K laid over the first K (half a second), played from frame K. */
const N = 192;
const K = 12;
const L = N - K;

/** Each person's PMV, from what they are doing. */
const VOTE = PEOPLE.map(([, , met, seated]) =>
  pmv(
    ROOM.ta,
    ROOM.tr,
    ROOM.v + 0.3 * Math.max(met - 1, 0),
    ROOM.rh,
    met,
    CLO + (seated ? CHAIR : 0),
  ),
);
/** The film frame shown at a step of the loop (0..L−1): through the overlap, the one more present. */
const frameAt = (s: number) => {
  const o = (s + K) % L;
  if (o >= K) return o;
  const w = (o + 0.5) / K;
  return w * w * (3 - 2 * w) < 0.5 ? L + o : o;
};
/** Who is in the room at a step of the loop, and what each feels then. */
const felt = (s: number) => {
  const f = frameAt(s);
  const out: number[] = [];
  PEOPLE.forEach(([f0, f1, , , own, n, phi], i) => {
    if (f >= f0 && f <= f1)
      out.push(
        VOTE[i] + own + SWING * Math.sin((2 * Math.PI * n * s) / L + phi),
      );
  });
  return out;
};
/** The share of them within one step of neutral, at every step of the loop. */
const SHARE = Array.from({ length: L }, (_, s) => {
  const v = felt(s);
  return v.filter((x) => Math.abs(x) <= 1).length / Math.max(v.length, 1);
});
/** The model's 90 % interval for the share satisfied among as many people as the room holds, its
 *  activity mix as filmed: the bias and both spreads drawn from their priors, then each person's offset
 *  and swing, and the share counted, many times over. */
const INTERVAL = (() => {
  const r = rng(20261219);
  const crowd = Math.round(
    Array.from({ length: L }, (_, s) => felt(s).length).reduce(
      (a, b) => a + b,
      0,
    ) / L,
  );
  const shares: number[] = [];
  for (let k = 0; k < 4000; k++) {
    const bias = BIAS_SD * gauss(r);
    const sb = Math.abs(SIGMA_B.mean + SIGMA_B.sd * gauss(r));
    const sw = Math.abs(SIGMA_W.mean + SIGMA_W.sd * gauss(r));
    let ok = 0;
    for (let j = 0; j < crowd; j++) {
      const tsv =
        VOTE[Math.floor(r() * VOTE.length)] +
        bias +
        sb * gauss(r) +
        sw * gauss(r);
      if (Math.abs(tsv) <= 1) ok++;
    }
    shares.push(ok / crowd);
  }
  shares.sort((a, b) => a - b);
  return [
    shares[Math.floor(0.05 * shares.length)],
    shares[Math.floor(0.95 * shares.length)],
  ] as const;
})();

/** The colours of the light: warm amber for warmer than neutral, a cool blue for cooler (OKLCH hue). */
const WARM = 62;
const COOL = 236;
export const OPEN_J_INK = { l: 0.78, c: 0.11, h: WARM };
/** The picture's share of the film's height; the panels below take the rest. */
const PIC = 840 / 1260;

let shader = "";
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
	// On a wide screen the page's words sit over the near left of the floor: it is a little darker there.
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
		// everyone's light lifts the floor round them, even near neutral, where it stays colourless
		float lit = here * g.x;
		amt = lit * smoothstep(0.06, 0.45, depth);
		if (uTone > 0.5) c = stain(c, amt, depth, hue, 0.15, 1.0, 0.2);
		else {
			vec3 lab = toLab(c);
			float Lw = lab.x + (0.06 + 0.1 * depth) * (1.0 - lab.x);
			// the cool blue reads stronger than the amber at the same chroma: a little less of it
			float cmax = (0.05 + 0.065 * depth) * (g.y > 0.0 ? 1.0 : 0.82);
			c = mix(c, lch(mix(lab.x, Lw, clamp(lit, 0.0, 1.0)), cmax * clamp(amt / max(lit, 1e-3), 0.0, 1.0), hue), clamp(lit, 0.0, 1.0) * 0.9);
		}
		float r = max(0.5 * uDpr, 0.7);
		float s = specks(gl_FragCoord.xy, r * 3.4, r);
		if (s > 0.0) c = mix(c, lch(0.9, 0.05 + 0.05 * depth, hue), s * 0.3 * here);
	}
	o = vec4(finish(grain(under(c, p), amt), p), 1.0);
}`);

const say = {
  title: {
    en: "People in this atrium who feel thermally comfortable",
    ko: "이 아트리움에서 온열 쾌적을 느끼는 사람",
  },
  now: { en: "Now", ko: "지금" },
  range: { en: "Model, 90% interval", ko: "모델의 90% 구간" },
};
const pct = (x: number) => `${Math.round(x * 100)}%`;
/** The chart's box spans shares of 40 % to 90 %. */
const toChart = (x: number) => clamp((x - 0.4) / 0.5);

/** Seconds the bare film runs before the colour comes, and how long it takes to come. */
const BEAT = 0.4;
const COME = 1.8;

export const openJ = {
  get frag() {
    return frag();
  },
  more: { uKeep: "k.png" } as Record<string, string>,
  own: {
    stem: "own/open-j",
    focus: [0.5, 0.6] as [number, number],
    upright: [0.25, 0, 0.5, 1] as [number, number, number, number],
    ink: OPEN_J_INK,
    film: { box: [0, 240 / 1080, 1, 840 / 1080], matte: 0 },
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
          gl.uniform1f(u("uDpr"), css > 0 ? gl.drawingBufferWidth / css : 1);
          if (css > 0) {
            bw = gl.drawingBufferWidth;
            bh = gl.drawingBufferHeight;
          }
        }
        gl.uniform1f(
          u("uOn"),
          dt === 0 || shown ? 1 : clamp((t - t0 - BEAT) / COME),
        );
      },
      reading(lang: Lang): Reading {
        return {
          title: say.title[lang],
          rows: [
            [say.now[lang], pct(SHARE[step])],
            [
              say.range[lang],
              `${Math.round(INTERVAL[0] * 100)}–${pct(INTERVAL[1])}`,
            ],
          ],
          chart: {
            kind: "band",
            lo: toChart(INTERVAL[0]),
            hi: toChart(INTERVAL[1]),
            trail: trail.values.map(toChart),
          },
        };
      },
    };
  },
};

/** What the frame shows, for those who cannot see it. */
export const openJAlt = {
  en: "A bright public atrium seen from a high balcony: people walk across its stone floor and sit on wooden benches among planters, under the glass and the galleries. Round each person’s feet the floor takes a pale light of its own, warm amber or cool blue, that follows them as they walk: those walking lean warm and those sitting cool, and near neutral the floor keeps its own colour. Beside it, the share of people who feel thermally comfortable now and the model’s 90% interval for it.",
  ko: "높은 발코니에서 내려다본 밝은 공공건물의 아트리움. 사람들이 돌바닥을 가로질러 걷고, 화분 사이 나무 벤치에 앉아 있다. 사람마다 발치의 바닥에 저마다의 옅은 빛이 따뜻한 호박색이나 찬 푸른색으로 깔려 걸음을 따라간다. 걷는 사람은 따뜻한 쪽으로, 앉은 사람은 찬 쪽으로 기울고, 중립에 가까우면 바닥은 제 색 그대로다. 옆에 지금 온열 쾌적을 느끼는 사람의 비율과 그 모델의 90% 구간이 나온다.",
};
