// The opening frame as a city's day (`?open=i`). A photograph of its own: a district of apartment
// slabs and office towers below a wooded ridge, seen from a high window at dusk; its film is a whole
// summer day and night in twenty seconds, from that dusk through the night, the dawn and the day back
// to the same dusk (so it loops without running backwards).
//
// Each building takes one colour as deep as the electricity it draws from the grid now, per square
// metre of its floor (the model in open-i-day.ts): the homes deepen into the evening, the offices
// through the working day, and late in the afternoon into the evening, when both are on at once, the
// district is at its deepest. The six large office towers have ice stores run by a day-ahead model
// predictive control. Their charge stands in each tower as a level of fine pale grains, rising from its
// foot: through the night the tower draws power to make ice (its colour deepens while the rest of the
// city is pale) and grains settle onto the level; at the evening peak it melts the ice in place of its
// chillers, so it draws little (it stays pale among deep neighbours) and grains lift off the level
// and fade. One colour carries one quantity — the power drawn now; the grains carry what is stored.
//
// `-d.png` red: how much of a pixel is a building; green: how high up its building it is (0 its foot …
// 1 its roofline); blue: which building (id + 1), read unfiltered.
//
// The panel: the district's demand over the past twenty-four hours with the control (the colour's line)
// and without it (white), the energy moved between them filled; the demand now, what the stores move
// now, the hour, and the evening peak without and with the control.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { clamp, type Reading, type Run } from '../types.js';
import { real } from './open-own.js';
import { BUILDINGS, STEPS, theDay } from './open-i-day.js';

/** The colour of the power drawn (OKLCH), the same in the panel. */
export const DAY_INK = { l: 0.66, c: 0.17, h: 34 };

const N = BUILDINGS.length;
/** Draw per m² of floor at which a building is at its deepest (W/m²): above the hardest-working office's
 *  afternoon, so no building is held at the top and a tower melting its ice stays visibly paler. */
const DEEPEST = 36;
/** Each building's centre across the picture (0 left … 1 right): the colour comes in from the left. */
const ACROSS = [
	0.918, 0.805, 0.834, 0.04, 0.089, 0.643, 0.724, 0.64, 0.359, 0.967, 0.226, 0.907, 0.543, 0.65, 0.451, 0.577, 0.107, 0.465, 0.01, 0.875, 0.502, 0.575,
	0.515, 0.506, 0.573, 0.617, 0.688, 0.706, 0.296, 0.162, 0.544, 0.19, 0.225, 0.545
];
/**
 * The hour of the day at points of the film's loop (seconds of its twenty), read off the film itself:
 * the sky's light falls from the dusk it opens on to full dark by 2.75 s and stays dark to 3.5 s,
 * brightens from 4.25 s (the first light, about half past three in a Seoul summer) to sunrise at 6 s;
 * the low morning sun warms the facades to 10 s, the day holds to 17.5 s and dims back into the dusk.
 * Hours past 24 are the next day's.
 */
const CLOCK: [number, number][] = (
	[
		[0, 19.67],
		[1, 20.33],
		[2, 21],
		[2.75, 22],
		[3.5, 25],
		[4.25, 27.5],
		[5, 29],
		[6, 29.75],
		[7, 31],
		[10, 35],
		[17.5, 40.5],
		[20, 43.67]
	] as const
).map(([s, h]) => [s / 20, h]);
export const hourAt = (clip: number) => {
	const c = ((clip % 1) + 1) % 1;
	for (let i = 1; i < CLOCK.length; i++)
		if (c <= CLOCK[i][0]) {
			const [a, ha] = CLOCK[i - 1];
			const [b, hb] = CLOCK[i];
			return (ha + ((hb - ha) * (c - a)) / (b - a)) % 24;
		}
	return CLOCK[0][1];
};

const f = (x: number) => x.toFixed(4);
const frag = `${HEAD}
uniform float uLoad[${N}];   // the power each building draws now (0 … 1 at its deepest)
uniform float uSoc[${N}];    // its ice store's charge (0..1); below 0, no store
uniform float uRate[${N}];   // the store charging (+) or melting (−), −1 … 1
uniform float uDpr;
const float ACROSS[${N}] = float[](${ACROSS.map(f).join(', ')});
// Which building a point is in (−1: none). Read unfiltered: ids are not to be blended.
int idAt(vec2 p) {
	ivec2 ts = textureSize(uData, 0);
	return int(texelFetch(uData, clamp(ivec2(p * vec2(ts)), ivec2(0), ts - 1), 0).b * 255.0 + 0.5) - 1;
}
float arrive(int k) { return come(0.08 + 0.84 * ACROSS[k]); }
float haloGate(vec2 q) {
	int k = idAt(q);
	return k < 0 ? 0.0 : arrive(k) * (0.25 + 0.75 * uLoad[k]);
}
// The point of the picture under a pixel of the canvas.
vec2 at(vec2 f) { return uCrop.xy + vec2(f.x, uRes.y - f.y) / uRes * uCrop.zw; }
// One lattice of grains: cells of C canvas pixels, one grain of radius r somewhere in the middle of each
// (a stipple, not a screen), sliding up (v > 0) or down by v pixels a second. 'want' is the chance a
// cell holds a grain; each cell's own threshold decides.
float grains(vec2 f, float C, float r, float v, float want, float seed) {
	vec2 g = f - vec2(0.0, v * uTime);
	vec2 base = floor(g / C - 0.5);
	float ink = 0.0;
	for (int i = 0; i < 4; i++) {
		vec2 cell = base + vec2(float(i & 1), float(i >> 1));
		vec2 mid = (cell + mix(vec2(r / C), vec2(1.0 - r / C), vec2(hash(cell + seed), hash(cell + seed + 19.19)))) * C;
		float on = smoothstep(0.0, 0.08, want - hash(cell + seed + 7.77));
		if (on <= 0.0) continue;
		float rr = r * mix(0.55, 1.0, on) * (0.85 + 0.3 * hash(cell + seed + 3.3));
		ink = max(ink, on * (1.0 - smoothstep(rr - 0.5, rr + 0.5, length(g - mid))));
	}
	return ink;
}
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	vec3 c = plate(p, 1.0);
	int k = idAt(p);
	if (k >= 0 && d.r > 0.003) {
		float load = uLoad[k];
		float on = arrive(k) * uRead;
		float amt = d.r * on;
		// The building's own grey at little draw, deep at its most; a dark facade at night is lifted to the
		// colour's light rather than painted over, so its windows still read.
		c = stain(c, amt * (0.1 + 0.6 * load), load, ${DAY_INK.h.toFixed(1)}, 0.145, 1.0, 0.2);
		c = grain(c, amt);
		float soc = uSoc[k];
		if (soc >= 0.0) {
			// The store's charge as a level of grains standing in the tower from its foot.
			float h = d.g;
			float r = max(0.62 * uDpr, 0.75);
			float C = r * 3.4;
			vec2 fc = gl_FragCoord.xy;
			float below = 1.0 - smoothstep(soc - 0.025, soc + 0.01, h);
			float rate = uRate[k];
			// still grains below the level, packed into a crust at the level itself so it reads as a surface
			float ink = grains(fc, C, r, 0.0, below * (0.22 + 0.5 * smoothstep(soc - 0.06, soc - 0.005, h)), 1.7);
			// moving grains in a band over the level: settling onto it while it charges, lifting off it and
			// fading while it melts
			float over = h - soc;
			float band = smoothstep(-0.01, 0.02, over) * (1.0 - smoothstep(0.05, 0.22, over));
			float v = (rate < 0.0 ? 26.0 : -18.0) * uDpr;
			float fade = rate < 0.0 ? 1.0 - smoothstep(0.0, 0.2, over) : 1.0 - smoothstep(0.0, 0.22, over);
			ink = max(ink, grains(fc, C * 1.15, r * 0.9, v, band * fade * abs(rate) * 0.5, 5.3));
			if (ink > 0.0) {
				vec3 dot = lch(0.93, 0.045, ${DAY_INK.h.toFixed(1)});
				c = mix(c, dot, ink * on * 0.72 * d.r);
			}
		}
	}
	o = vec4(finish(under(c, p), p), 1.0);
}`;

const say = {
	title: { en: 'Power drawn by these buildings, the past 24 hours', ko: '이 건물들이 쓰는 전력, 지난 24시간' },
	now: { en: 'With the ice stores', ko: '축열 제어로' },
	into: { en: 'Into the ice', ko: '얼음으로 저장' },
	out: { en: 'From the ice', ko: '얼음에서 꺼냄' },
	hour: { en: 'Hour', ko: '시각' },
	peak: { en: 'Evening peak', ko: '저녁 봉우리' }
};
/** Points in the panel's day. */
const TRAIL = 48;

/** The panel at each quarter-hour, in each language: made the first time, then the same. */
const readings: Record<Lang, Reading[]> = { en: [], ko: [] };
const readingAt = (q: number, lang: Lang): Reading => {
	let r = readings[lang][q];
	if (!r) {
		const day = theDay();
		const top = day.peakFree * 1.04;
		// the past day up to now, at half-hours, ending at this quarter-hour
		const past = (v: Float64Array) => Array.from({ length: TRAIL }, (_, i) => v[(((q - (TRAIL - 1 - i) * 2) % STEPS) + STEPS) % STEPS] / top);
		const mw = (x: number) => `${x.toFixed(1)} MW`;
		const dm = day.city[q] - day.cityFree[q];
		const m = q * 15;
		r = {
			title: say.title[lang],
			rows: [
				[say.now[lang], mw(day.city[q])],
				// what the stores move now: taken from the grid to make ice, or given back by melting it
				[(dm < 0 ? say.out : say.into)[lang], mw(Math.abs(dm))],
				[say.hour[lang], `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`],
				[say.peak[lang], `${day.peakFree.toFixed(1)} → ${day.peak.toFixed(1)} MW`]
			],
			chart: { kind: 'pair', a: past(day.city), b: past(day.cityFree) }
		};
		readings[lang][q] = r;
	}
	return r;
};

export const openI = {
	frag,
	more: {} as Record<string, string>,
	/** its own photograph (open.ts `Way.own`): files, framing, film and colour */
	own: {
		stem: 'own/open-i',
		focus: [0.5, 0.62] as [number, number],
		upright: [0.28, 0, 0.5, 1] as [number, number, number, number],
		film: { box: [0, 0, 1, 1], matte: 0 },
		ink: DAY_INK
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram): Run {
		const day = theDay();
		const drawn = real(gl);
		const loc = (n: string) => (drawn ? gl.getUniformLocation(prog, n) : null);
		const uLoad = loc('uLoad[0]');
		const uSoc = loc('uSoc[0]');
		const uRate = loc('uRate[0]');
		const uDpr = loc('uDpr');
		const load = new Float32Array(N);
		const soc = new Float32Array(N);
		const rate = new Float32Array(N);
		let bw = 0;
		let bh = 0;
		let q = Math.round((hourAt(0) * 4) % STEPS);
		return {
			frame(_t, _dt, clip, filmed) {
				// The model keeps the film's time; before the film is on the frame (or with motion reduced) it
				// holds at the photograph's own hour.
				const hq = hourAt(filmed ? clip : 0) * 4;
				q = Math.floor(hq) % STEPS;
				const a = hq - Math.floor(hq);
				const q1 = (q + 1) % STEPS;
				for (let k = 0; k < N; k++) {
					const w = day.ctl[k][q] * (1 - a) + day.ctl[k][q1] * a;
					// a little more of the range for the lower draws, which most of the night is
					load[k] = clamp(w / DEEPEST) ** 0.8;
					if (BUILDINGS[k].store) {
						soc[k] = day.soc[k][q] * (1 - a) + day.soc[k][q1] * a;
						rate[k] = day.rate[k][q] * (1 - a) + day.rate[k][q1] * a;
					} else {
						soc[k] = -1;
						rate[k] = 0;
					}
				}
				if (!drawn) return;
				if (gl.drawingBufferWidth !== bw || gl.drawingBufferHeight !== bh) {
					const css = (gl.canvas as HTMLCanvasElement).clientWidth;
					gl.uniform1f(uDpr, css > 0 ? gl.drawingBufferWidth / css : 1);
					if (css > 0) {
						bw = gl.drawingBufferWidth;
						bh = gl.drawingBufferHeight;
					}
				}
				gl.uniform1fv(uLoad, load);
				gl.uniform1fv(uSoc, soc);
				gl.uniform1fv(uRate, rate);
			},
			reading(lang: Lang): Reading {
				return readingAt(q, lang);
			}
		};
	}
};

/** What this way of drawing the frame shows, for those who cannot see it. */
export const openIAlt = {
	en: 'Apartment blocks and office towers below a wooded ridge, seen from a high window, through a whole summer day: dusk deepens into night and the windows light up, the small hours go dark, dawn and the bright day pass and it is dusk again. Each building takes one warm colour as deep as the electricity it draws, deepest across the city from late afternoon into the evening. A few large office towers fill with fine pale grains from their foot through the night, deepening as they draw power to make ice, and stay pale at the evening peak as the grains lift away.',
	ko: '높은 창에서 본, 숲이 덮인 능선 아래의 아파트와 업무 빌딩들. 여름 하루가 지나간다 — 해 질 녘이 밤으로 짙어지며 창에 불이 켜지고, 한밤에는 어두워지고, 새벽과 밝은 낮을 지나 다시 해 질 녘이 된다. 건물마다 지금 쓰는 전력만큼 따뜻한 한 색으로 짙어지고, 늦은 오후에서 저녁 사이에 도시 전체가 가장 짙다. 큰 업무 빌딩 몇 동은 밤새 얼음을 만들려 전력을 쓰며 짙어지고 바닥부터 고운 옅은 알갱이로 차오르다가, 저녁 봉우리에는 알갱이가 흩어지며 옅게 남는다.'
};
