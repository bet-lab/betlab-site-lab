// The opening frame as buildings in the low sun of a late-autumn afternoon (`?open=e`). A photograph
// of its own, seen from a little above the roofs; a cloud's shadow drifts across it and away. Fine
// dots gather on the surfaces the sun reaches, as many as the energy each surface absorbs from it,
// and scatter where the shadow passes.
//
// The film is the cloud's shade alone (one grey panel): at each point, the share of the direct sun
// the cloud takes off in that frame. It was measured in a loop of film made from the photograph (how
// far each sunlit point's light falls, against the share of its light that is direct sun) and carried
// across the rest of the picture from the sunlit surfaces round it. The picture is the photograph
// itself, dimmed by that shade as far as each point's light is direct sun, so it stays as sharp as the
// photograph; the dots read the same shade, so they keep to the light frame by frame.
//
// `-d.png` red: the dots' share of a surface in full sun, the beam it absorbs (the sun's direction
// against the surface's own, from a map of the surfaces' orientation; its absorptance from its colour,
// glass by what its panes absorb, the rest passing through or reflected); green: the share of a point's
// light that is direct sun, taken pixel by pixel across the soft edge of each patch of sun so no pale
// outline of it is left under the shadow; blue: the sky.
// `-m.png` red: how near the surface is (1 near … 0 far): near dots are larger and fewer, so a surface
// has the same share of dots at any distance, and the dots grow smaller with distance.
//
// The panel's numbers are the clear-sky model for the photograph's moment (Gwangju, 14 November,
// 15:48: the sun 17° up, from the south-west): what the sunlit surfaces receive now, beam and sky, area
// by area, with the beam cut by the cloud's shade as the film has it; and the day's total for surfaces
// turned as these are, in hours.
import type { Lang } from '#lib/site/topics.js';
import { HEAD } from '../glsl.js';
import { loopAt, type Reading, type Run } from '../types.js';
import { real } from './open-own.js';

/** The dots' colour (OKLCH), the same in the panel. */
export const SUN_INK = { l: 0.85, c: 0.16, h: 80 };

/** The dots' share of a surface that absorbs the most of the sun here (the 98th percentile). */
const GAIN = 0.34;
/** A dot's cell, in dot radii (a surface whose every dot is there is three tenths covered). */
const SPACE = 3.2;
/** How far a dot stands out from its surface (OKLab difference times opacity), the same on every surface. */
const SALIENCE = 0.22;

const frag = `${HEAD}
uniform sampler2D uMore; // red: how near the surface is (1 near … 0 far)
uniform float uDpr; // device pixels to a CSS pixel
// A cell is this many dot radii across.
const float SPACE = ${SPACE.toFixed(2)};
// No light spills from these dots.
float haloGate(vec2 q) { return 0.0; }
// The point of the picture under a pixel of the canvas.
vec2 at(vec2 f) { return uCrop.xy + vec2(f.x, uRes.y - f.y) / uRes * uCrop.zw; }
// The share of the direct sun the cloud takes off here, in this frame (none without the film).
float shadeAt(vec2 p) { return uHasVideo > 0.5 ? texture(uVideo, filmAt(p)).r : 0.0; }
// One lattice of dots: cells of C pixels of the canvas, one dot of radius about r in each, somewhere in
// the middle of its cell (so they fall as a stipple, not a screen, and never touch). A dot stands where
// the ink wanted at its centre, over the share its cell would have were every cell's dot there, is above
// the dot's own threshold; it shrinks and fades just below it. The lattice of large dots takes the near
// surfaces, the small one the far (the two meet only in a narrow band of distance, so their dots do not
// fall in pairs), and a dot is a little smaller the farther its surface: a surface keeps its share of
// dots at any distance.
float lattice(vec2 f, float C, float r, float nearer, float seed) {
	float ink = 0.0;
	vec2 base = floor(f / C - 0.5);
	for (int i = 0; i < 4; i++) {
		vec2 cell = base + vec2(float(i & 1), float(i >> 1));
		vec2 mid = (cell + mix(vec2(r / C), vec2(1.0 - r / C), vec2(hash(cell + seed), hash(cell + seed + 19.19)))) * C;
		vec2 q = at(mid);
		float cover = texture(uData, q).r;
		if (cover < 0.004) continue;
		float near = texture(uMore, q).r;
		float big = smoothstep(0.35, 0.65, near);
		float share = mix(1.0 - big, big, nearer);
		float rr = r * mix(0.8, 1.1, near) * (0.9 + 0.2 * hash(cell + seed + 3.3));
		float want = cover * (1.0 - shadeAt(q)) * ${GAIN.toFixed(3)};
		float chance = want / (3.14159 * rr * rr / (C * C)) * share * smoothstep(0.0, 1.0, uRead);
		float on = smoothstep(0.0, 0.07, chance - hash(cell + seed + 7.77));
		if (on <= 0.0) continue;
		rr *= mix(0.5, 1.0, on);
		ink = max(ink, on * (1.0 - smoothstep(rr - 0.5, rr + 0.5, length(f - mid))));
	}
	return ink;
}
void main() {
	vec2 p = photo();
	vec3 d = texture(uData, p).rgb;
	// The photograph under the cloud's shade: each point dims by the share of its light that is direct
	// sun, more in red than in blue (what is left is the sky's light), as the photograph's own shaded
	// surfaces stand to their sunlit neighbours across its sun edges (each channel the luminance ratio
	// raised to its own power).
	vec3 lin = toLin(texture(uBase, p).rgb) * pow(vec3(max(1.0 - d.g * shadeAt(p), 1e-4)), vec3(1.14, 0.96, 0.71));
	vec3 c = grade(toSrgb(lin));
	float r0 = max(0.7 * uDpr, 0.8), r1 = max(uDpr, 1.1);
	vec2 f = gl_FragCoord.xy;
	float ink = max(lattice(f, r0 * SPACE, r0, 0.0, 3.1), lattice(f, r1 * SPACE, r1, 1.0, 11.3));
	// A dot stands by the surface under its centre; its edge pixels keep to that surface too, so none
	// falls on the sky, a tree or a face the sun does not reach beside it: the pixel's own point of the
	// data, and the one texel it lies in, must both reach the same threshold.
	ivec2 ts = textureSize(uData, 0);
	ink *= step(0.004, min(d.r, texelFetch(uData, min(ivec2(p * vec2(ts)), ts - 1), 0).r));
	if (ink > 0.0) {
		// Each dot stands out from its surface by the same amount (its difference in OKLab times its
		// opacity), so dark glass does not look thicker with dots than sunlit brick: what differs from one
		// surface to another is how many dots there are.
		vec3 dot = lch(${SUN_INK.l.toFixed(3)}, ${SUN_INK.c.toFixed(3)}, ${SUN_INK.h.toFixed(1)});
		float apart = distance(toLab(c), toLab(dot));
		c = mix(c, dot, ink * clamp(${SALIENCE.toFixed(3)} / max(apart, 0.01), 0.3, 0.95));
	}
	o = vec4(finish(under(c, p), p), 1.0);
}`;

/** The cloud's shade on the sunlit surfaces through the loop of film, area by area (every fourth frame). */
const SHADE = [
	0, 0, 0, 0, 0, 0.01, 0.01, 0.02, 0.03, 0.06, 0.08, 0.11, 0.13, 0.17, 0.2, 0.25, 0.31, 0.38, 0.46, 0.57, 0.66, 0.74, 0.82, 0.89, 0.93, 0.94, 0.95, 0.95,
	0.95, 0.95, 0.94, 0.93, 0.91, 0.88, 0.86, 0.81, 0.77, 0.72, 0.67, 0.62, 0.55, 0.45, 0.38, 0.29, 0.22, 0.14, 0.08, 0.04, 0.02, 0.01, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0
];
/** The clear-sky sun on the sunlit surfaces now (W/m²): beam (cos θ, area-weighted) and sky. */
const BEAM = 329;
const SKY = 48;
/** The day on surfaces turned as these are, hour by hour, as a share of its fullest hour (its mean, W/m²), and its total (kWh/m²). */
const HOURS = [0, 0, 0, 0, 0, 0, 0, 0.027, 0.161, 0.276, 0.359, 0.415, 0.469, 0.547, 0.83, 1, 0.76, 0.045, 0, 0, 0, 0, 0, 0];
const PEAK = 374;
const DAY = 1.83;
/** The photograph's moment, as an hour of the day. */
const HOUR = 15.8;

const say = {
	title: { en: 'Sunlight on the walls and roofs that face the sun, per square metre', ko: '해를 향한 벽과 지붕이 받는 햇빛, 1 m²당' },
	now: { en: 'Now', ko: '지금' },
	day: { en: 'All day', ko: '하루 동안' }
};

/** The panel for each number now (whole W/m²) in each language: made the first time, then the same. */
const readings: Record<Lang, Reading[]> = { en: [], ko: [] };
const readingAt = (now: number, lang: Lang): Reading => {
	let r = readings[lang][now];
	if (!r) {
		// The hour the photograph stands in is drawn as it is now, so the bar under the mark falls and
		// rises with the number as the cloud's shadow passes.
		const bars = HOURS.slice();
		bars[Math.floor(HOUR)] = Math.min(now / PEAK, 1);
		r = {
			title: say.title[lang],
			rows: [
				[say.now[lang], `${now} W/m²`],
				[say.day[lang], `${DAY.toFixed(2)} kWh/m²`]
			],
			chart: { kind: 'bars', bars, mark: HOUR / 24 }
		};
		readings[lang][now] = r;
	}
	return r;
};

export const sunlit = {
	frag,
	more: { uMore: 'm.png' } as Record<string, string>,
	/** its own photograph (open.ts `Way.own`): files, framing, film and colour */
	own: {
		stem: 'own/open-e',
		focus: [0.44, 0.62] as [number, number],
		upright: [0.15, 0, 0.5, 1] as [number, number, number, number],
		film: { box: [0, 0, 1, 1], matte: 0 },
		ink: SUN_INK
	},
	create(gl: WebGL2RenderingContext, prog: WebGLProgram): Run {
		const drawn = real(gl);
		const uDpr = drawn ? gl.getUniformLocation(prog, 'uDpr') : null;
		// The canvas's pixel ratio, taken again only when its drawing buffer changes size.
		let bw = 0;
		let bh = 0;
		// The cloud's shade now, kept in a typed array so a frame writes it without making a new number.
		const shade = new Float64Array(1);
		return {
			frame(t, dt, clip) {
				if (!drawn) return;
				if (gl.drawingBufferWidth !== bw || gl.drawingBufferHeight !== bh) {
					const css = (gl.canvas as HTMLCanvasElement).clientWidth;
					// A canvas not laid out yet has no CSS size to measure against: it counts as one device
					// pixel to a CSS pixel and is measured again next frame.
					gl.uniform1f(uDpr, css > 0 ? gl.drawingBufferWidth / css : 1);
					if (css > 0) {
						bw = gl.drawingBufferWidth;
						bh = gl.drawingBufferHeight;
					}
				}
				// The film's shade counts only while the film is on the frame: the frame then keeps time
				// with the film's own place in its loop, where without it (before its first frame) the
				// loop runs on the clock, t/5 seconds; with motion reduced nothing moves (dt is 0).
				shade[0] = dt > 0 && clip !== (t / 5) % 1 ? loopAt(SHADE, clip) : 0;
			},
			reading(lang: Lang): Reading {
				return readingAt(Math.round(BEAM * (1 - shade[0]) + SKY), lang);
			}
		};
	}
};

/** What this way of drawing the frame shows, for those who cannot see it. */
export const sunlitAlt = {
	en: 'Brick and rendered apartment blocks in the low sun of a late autumn afternoon, with trees turning yellow between them. The shadow of a cloud drifts slowly across and away. Fine gold dots gather on the walls and roofs the sun reaches, thickest on the surfaces that take the most of it, and scatter as the shadow passes over them.',
	ko: '늦가을 오후의 낮은 해를 받는 벽돌과 미장 마감의 공동주택들, 그 사이로 노랗게 물드는 나무들. 구름 그림자가 천천히 지나간다. 해가 닿는 벽과 지붕에 고운 금빛 점이 모이는데, 해를 많이 받는 면일수록 촘촘하고, 그림자가 지나가면 흩어진다.'
};
