// The third place: what a warm room costs.
//
// Heat is water here, as it was for Carnot: how high it stands is what can still be done with it, and how much of it
// there is stays the same on the way down. Fire pours out of the night as a waterfall. It drops from the height of the
// gas to that of the hot water in one great fall, lies there a moment, goes over two low steps, the radiator's and the
// room's, each wider than the one before, and rests at the foot of a building as a wide pool.
//
// It is looked at twice. First as heat: nine tenths of it arrive, so all of the water glows alike, from the top to the
// pool and the windows. Then as usefulness: the water goes on falling, and the light drains out of it from the top down,
// until each height has only what it is worth, from white heat to ash.
//
// Nothing here is drawn to taste: heights, amounts, numbers and colours come from the same few lines below. What is left
// of a hundred parts has one colour (`INK`), and the water, the pool, the windows and the numbers all take theirs from it.
//
// How far it has all come is told by the place's clock: the head of the water, the pool, the look. The water itself runs all
// the while. Every thread and every dot of it is found from its number and the time alone: what passes a point now left the
// top a while ago; what it looks like was settled then, and falls with it.
import { face } from './building.js';
import { clamp, mix, smooth, smoother } from './ease.js';
import type { Kind } from './places.js';
import { common, wind } from './shaders.js';
import { hushBox, hushed, hushedIn, water } from './water.js';

// ── what heat is worth ────────────────────────────────────────────────────────────────────────────────────────────

/** outside (K); everything is reckoned from there */
const T0 = 273.15;
/** What one part of energy could do at best, in parts of work: heat at a temperature (°C), and the gas of a flame as it
 *  cools from there to the air outside. */
const heatAt = (c: number) => 1 - T0 / (T0 + c);
const flameAt = (c: number) => 1 - (T0 / c) * Math.log((T0 + c) / T0);
/** heights, in hundredths: natural gas (its exergy is 1.04 of its lower heating value), the flame's gas at 1,900 °C, water
 *  at 70 °C, a radiator at 45 °C, the room at 21 °C */
export const LEVEL = { gas: 104, flame: 100 * flameAt(1900), water: 100 * heatAt(70), radiator: 100 * heatAt(45), room: 100 * heatAt(21) };
/** the share of the gas's heat that a boiler gets into the water: the rest goes up the flue, on the way from the flame's
 *  height to the water's */
const BOILER = 0.9;
/** of a hundred parts, how many are there at a height: of the gas's heat, and of what the gas could do */
export const heatOf = (level: number) => 100 * mix(BOILER, 1, clamp((level - LEVEL.water) / (LEVEL.flame - LEVEL.water)));
export const useOf = (level: number) => (heatOf(level) * level) / LEVEL.gas;

// ── what is left, as a colour ─────────────────────────────────────────────────────────────────────────────────────

type Rgb = [number, number, number];
/** One red, from white heat to ash: [of a hundred parts, where the water is thin, where it is thick] (more than 1 shines
 *  beyond itself). The hue stays; what goes is the light, and then the red. */
const INK: [number, Rgb, Rgb][] = [
	[0, [0.05, 0.066, 0.095], [0.085, 0.105, 0.14]],
	[6, [0.112, 0.11, 0.114], [0.265, 0.26, 0.268]],
	[12, [0.122, 0.064, 0.061], [0.325, 0.176, 0.165]],
	[18, [0.142, 0.027, 0.024], [0.38, 0.098, 0.082]],
	[40, [0.25, 0.005, 0.012], [0.54, 0.012, 0.03]],
	[67, [0.68, 0.016, 0.026], [1.12, 0.11, 0.105]],
	[90, [1.1, 0.035, 0.045], [2.0, 1.9, 1.85]],
	[100, [1.3, 0.045, 0.06], [2.7, 2.62, 2.56]]
];
const list = (xs: number[]) => xs.map((x) => (Number.isInteger(x) ? x.toFixed(1) : String(+x.toFixed(6)))).join(', ');
/** Straight from stop to stop: the first colour, and as much of each step to the next as `left` has come over it (`k1`, `k2`). */
const ramp = (i: 1 | 2) => {
	const steps = INK.slice(1).map((stop, j) => stop[i].map((x, c) => x - INK[j][i][c]));
	return `vec3(${list(INK[0][i])}) + mat4x3(${list(steps.slice(0, 4).flat())}) * k1 + mat3(${list(steps.slice(4).flat())}) * k2`;
};
const over = (from: number, to: number) => {
	const n = to - from, at = INK.slice(from, to).map(([x]) => x), per = at.map((x, j) => 1 / (INK[from + j + 1][0] - x));
	return `clamp((left - vec${n}(${list(at)})) * vec${n}(${list(per)}), 0.0, 1.0)`;
};
const ink = /* glsl */ `
// what is left of a hundred parts, where the water lies so thick (0…1)
vec3 inkOf(float left, float thick) {
	// (it stays red until it is thick: only the heart of it is white)
	thick = clamp(thick, 0.0, 1.0);
	float red = pow(thick, mix(1.0, 3.2, clamp((left - 10.0) / 40.0, 0.0, 1.0)) - 1.0 * clamp((left - 80.0) / 15.0, 0.0, 1.0));
	vec4 k1 = ${over(0, 4)};
	vec3 k2 = ${over(4, 7)};
	return mix(${ramp(1)}, ${ramp(2)}, vec3(thick, red, red));
}
`;
/** The same as the colour of a number that says it: light enough to be read on the night, with the glow it has round it. */
export function tintOf(left: number): { ink: string; glow: string } {
	const j = Math.max(1, INK.findIndex(([at]) => at >= left)), [a, , from] = INK[j - 1], [b, , to] = INK[j], k = clamp((left - a) / (b - a));
	const c = from.map((x, i) => Math.min(1, mix(x, to[i], k))), l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], up = clamp((0.52 - l) / (1 - l));
	const lit = c.map((x) => Math.round(255 * mix(x, 1, up * 0.92)));
	return { ink: `rgb(${lit.join(' ')})`, glow: `rgb(255 34 30 / ${(0.95 * smooth(30, 100, left)).toFixed(3)})` };
}

// ── the clock of the place (s) ────────────────────────────────────────────────────────────────────────────────────

/** how long the great fall takes; how long the water lies on each step before it goes over */
const DROP = 1.35, REST = 0.3;
export const BEAT = {
	/** the roof of the photograph goes */
	clear: 0,
	/** the first water leaves the top */
	pour: 0.25,
	/** the second look starts at the top, and has reached the last window */
	look: 4.1,
	known: 7.9
};

export type Lay = {
	w: number;
	h: number;
	/** the view's size against the one the numbers were set for */
	k: number;
	/** y of the water outside (height 0), px for one hundredth of height */
	water: number;
	unit: number;
	/** y of the gas, the hot water, the radiator, the room */
	y: [number, number, number, number];
	/** x of the great fall, half its width at the top and where it lands, how fast it gathers speed (px/s²) */
	body: [number, number, number, number];
	/** the two steps the water lies on, the higher one first: x from, to, how deep it is seen (px) */
	steps: [[number, number, number], [number, number, number]];
	/** the pool: x from, to, y of its far edge, y of its rim */
	pool: [number, number, number, number];
	/** the buildings by the pool, the near one first: x, y, width, height of the whole picture of the front, and which
	 *  part of it stands there (from, to) · how much is seen of it through the night */
	houses: { at: [number, number, number, number]; cut: [number, number, number] }[];
};

export const yOf = (l: Pick<Lay, 'water' | 'unit'>, level: number) => l.water - level * l.unit;

/** `opens`: a page opens with it, its title at the upper left; on a narrower window the fall makes room for that */
export function layOf(w: number, h: number, kind: Kind, opens = false): Lay {
	const door = kind === 'door', phone = kind === 'phone', head = w <= 900 ? 56 : 64;
	const water = Math.round(h * (door ? 0.8 : phone ? 0.63 : 0.725)), top = door ? 0.15 * h : phone ? head + 70 : head + 0.095 * h;
	const unit = (water - top) / LEVEL.gas, at = { water, unit }, k = Math.min(1.3, Math.max(0.5, h / 900));
	const y: Lay['y'] = [top, yOf(at, LEVEL.water), yOf(at, LEVEL.radiator), yOf(at, LEVEL.room)];
	const aside = opens && !door && !phone;
	const x = door ? 0.4 * w : phone ? 0.62 * w : Math.max(0.425 * w, aside ? Math.min(0.6 * w, 676) : 0), half = (door ? 29 : phone ? 25 : 42) * k;
	const reach = door || phone ? w : Math.min(w, h * 1.75);
	const pool: Lay['pool'] = door ? [-0.1 * w, 1.1 * w, y[3] - 20 * k, y[3]] : phone ? [-0.04 * w, 1.04 * w, y[3] - 22 * k, y[3]] : [-0.03 * w, 1.03 * w, y[3] - 38 * k, y[3]];
	const hw = door ? 0.62 * w : phone ? 0.62 * w : 0.31 * reach, hh = (hw * 734) / 1075;
	const near = door ? 0.56 * w : phone ? 0.79 * w : Math.max(Math.min(w * 0.93, x + 0.53 * reach), aside ? x + 0.43 * reach : 0) - hw;
	return {
		w, h, k, water, unit, y,
		body: [x, half, half * 1.6, (2 * (y[1] - top)) / DROP ** 2],
		// (they lead down toward the building)
		steps: [[x - half * 1.75, x + half * 3.6, 0.56 * (y[2] - y[1])], [x - half * 2.35, x + half * 9, 0.56 * (y[3] - y[2])]],
		pool,
		houses: [
			{ at: [near, pool[2] - hh + 2, hw, hh], cut: [0, 1, 1] },
			...(phone ? [] : far.map(([to, s, a, b, seen]): Lay['houses'][number] => ({ at: [x - to * reach - a * hw * s, pool[2] - hh * s + 2, hw * s, hh * s], cut: [a, b, seen] })))
		]
	};
}

/** the city farther along the pool: how far left of the fall (parts of the view), how large, which part of the front, how much is seen of it */
const far: [number, number, number, number, number][] = [
	[0.405, 0.62, 0.0, 0.42, 0.62],
	[0.303, 0.36, 0.5, 1.0, 0.42]
];

export type FallsState = {
	/** how far the story has got, and how long the place has been seen (s) */
	clock: number;
	run: number;
	/** how far the pool has filled */
	fill: number;
	/** the light of the fire */
	fire: number;
	/** the building and the night around the fall are there */
	there: number;
	/** how far the second look has come (0 all is seen as heat … 1 as what it is worth), and which of the two the reader has
	 *  asked for, and how far the story was then */
	look: number;
	asked?: 0 | 1;
	askedAt: number;
	/** what the numbers count: 0 heat, 1 usefulness */
	way: 0 | 1;
	/** how far the look is from where the story has it: it was asked for, or is on its way back */
	off: number;
	/** the height the second look has come down to, how far it has gone over the pool and the windows (0…1) */
	front: number;
	cool: number;
	/** what the pool is seen as, of a hundred parts */
	pool: number;
	/** what the large number says, of a hundred parts */
	left: number;
};

/** when the head of the fall reaches the hot water, the radiator, the room (s) */
export const landings = (() => {
	const step = (a: number, b: number) => DROP * Math.sqrt((a - b) / (LEVEL.gas - LEVEL.water));
	const a = BEAT.pour + DROP, b = a + REST + step(LEVEL.water, LEVEL.radiator), c = b + REST + step(LEVEL.radiator, LEVEL.room);
	return { water: a, radiator: b, room: c };
})();

/** The way of the second look down the water: [how far it has come, height]. It waits a moment at the flame, plunges
 *  through the boiler, and takes the low steps one by one. */
const WAY: [number, number][] = [[0, 112], [0.2, 71], [0.3, 66], [0.5, 19.5], [0.57, 18], [0.65, 13], [0.71, 12], [0.82, 1]];
const SOFT = 5;
const frontAt = (look: number) => {
	const i = WAY.findIndex(([at]) => at >= look);
	if (i < 0) return WAY[WAY.length - 1][1];
	if (i === 0) return WAY[0][1];
	const [a, from] = WAY[i - 1], [b, to] = WAY[i], k = (look - a) / (b - a);
	// (it gathers speed in the boiler, as what falls does)
	return mix(from, to, i === 3 ? k * k : smooth(0, 1, k));
};
/** where the numbers turn from heat to usefulness: as the light at the top begins to go */
const TURN = 0.11;
/** How far the look that counts now has come by a height (0…1): a number stands there from then on, and until then none does. */
export const seenAt = (level: number, s: Pick<FallsState, 'front' | 'way'>) => {
	const by = smooth(-1.5, 1.5, level - s.front);
	return s.way ? by : 1 - by;
};

/** the look takes so long (s) over the whole way when it is asked for, and when it goes back to where the story has it */
const ASKED = 2.7, BACK = 0.7;

/** `t`: how far the story has got; `run`: how long the place has been seen */
export function fallsAt(was: FallsState | undefined, t: number, run: number): FallsState {
	const c = landings.room, dt = was ? run - was.run : 0, jump = !was || dt < 0 || dt > 0.5;
	const told = clamp((t - BEAT.look) / (BEAT.known - BEAT.look));
	// (who scrolls on, or back, hands the look over to the story again)
	const askedAt = was?.askedAt ?? 0, asked = jump || Math.abs(t - askedAt) > 0.35 ? undefined : was.asked;
	const goal = asked === undefined ? 0 : asked - told, most = dt / (asked === undefined ? BACK : ASKED), off = jump ? 0 : was.off + Math.max(-most, Math.min(most, goal - was.off));
	const look = clamp(told + off), front = frontAt(look), cool = smooth(0.71, 1, look), flicker = 0.92 + 0.04 * Math.sin(run * 7.3) + 0.03 * Math.sin(run * 12.7 + 1.3) + 0.02 * Math.sin(run * 3.1 + 0.4);
	const way = asked ?? (look > TURN ? 1 : 0), pool = mix(heatOf(LEVEL.room), useOf(LEVEL.room), cool);
	// (on its way down the look takes the number along; back to heat, the number comes with the light of the pool)
	const all = way ? Math.min(heatOf(LEVEL.room), Math.max(useOf(LEVEL.room), useOf(Math.min(front, LEVEL.gas)))) : pool, fast = asked !== undefined && was ? 240 * dt : Infinity;
	return {
		clock: t,
		run,
		fill: smoother(c - 0.05, c + 1.15, t),
		fire: smooth(BEAT.pour - 0.25, BEAT.pour + 0.45, t) * flicker,
		there: smooth(BEAT.clear, BEAT.clear + 0.8, t),
		look,
		asked,
		askedAt,
		way,
		off,
		front,
		cool,
		pool,
		left: was ? was.left + Math.max(-fast, Math.min(fast, all - was.left)) : all
	};
}

/** How far the photograph still stands: its roof and all that is on it go, the city beyond stays a while as a haze. */
export const plateAt = (t: number) => ({ roof: 1 - smooth(BEAT.clear, BEAT.clear + 0.7, t), behind: 1 - smooth(BEAT.clear, BEAT.clear + 0.6, t), city: 1 - smooth(BEAT.clear, BEAT.clear + 0.95, t), lamps: 1 - 0.86 * smooth(BEAT.clear, BEAT.clear + 0.95, t) });

// ── the shaders ───────────────────────────────────────────────────────────────────────────────────────────────────

/** `hash` of so many whole numbers across and down, as bytes: the water asks for it dozens of times at every point of it, and
 *  finds it written down rather than reckons it again. */
export const CHANCE = 256;
export function chances(): Uint8Array {
	const fract = (x: number) => x - Math.floor(x);
	return Uint8Array.from({ length: CHANCE * CHANCE }, (_, n) => {
		const x = fract((n % CHANCE) * 0.1031), y = fract(Math.floor(n / CHANCE) * 0.1031), d = x * (y + 33.33) + y * (x + 33.33) + x * (x + 33.33);
		return Math.round(255 * fract((x + y + 2 * d) * (x + d)));
	});
}

const flow = /* glsl */ `
uniform sampler2D uNoise;  // chance (`+"${CHANCE}"+` numbers across and down, and over again)
uniform float uWork;       // how far the story has got; what runs all the while goes by uTime
uniform float uUnit;       // px for one hundredth of height
uniform vec4 uFall;        // y of the gas, the hot water, the radiator, the room
uniform vec4 uBody;        // x of the great fall · half its width at the top, and where it lands · how fast it gathers speed
uniform vec3 uSteps[2];    // the two steps the water lies on: x from, to, how deep it is seen
uniform vec4 uPool;        // the pool: x from, to, y of its far edge, of its rim
uniform vec4 uOn;          // the great fall starts · how far the pool has filled · light of the fire · how far the place is there
uniform vec4 uLook;        // the second look: the height it has come down to · how far it has gone over the pool · how far it has come at all · what the pool is seen as (of a hundred parts)

const float REST = ${REST.toFixed(3)}, GAS = ${LEVEL.gas.toFixed(1)}, FLAME = ${LEVEL.flame.toFixed(3)}, HOT = ${LEVEL.water.toFixed(3)}, ROOM = ${LEVEL.room.toFixed(3)};
${ink}
float levelOf(float y) { return (uWater - y) / uUnit; }
// what the water is seen as at a height (of a hundred parts); ahead: here the look runs before the rest (hundredths of height)
float heatOf(float level) { return mix(${(100 * BOILER).toFixed(1)}, 100.0, clamp((level - HOT) / (FLAME - HOT), 0.0, 1.0)); }
float useOf(float level) { return heatOf(level) * clamp(level / GAS, 0.0, 1.0); }
float leftAt(float level, float ahead) { return mix(heatOf(level), useOf(level), smoothstep(-${SOFT.toFixed(1)}, ${SOFT.toFixed(1)}, level + ahead - uLook.x)); }
// and in the pool, where the look goes out from the fall to both sides; near: how far from there (0…1)
float poolAt(float near) { return mix(heatOf(ROOM), useOf(ROOM), smoothstep(near - 0.10, near + 0.16, uLook.y * 1.26 - 0.10)); }
// where there is next to nothing left it is dry: dust rather than light
float dry(float left) { return 1.0 - smoothstep(7.0, 46.0, left); }
float vnoise(vec2 p) {
	vec2 i = floor(p), f = p - i;
	return textureLod(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / ${CHANCE.toFixed(1)}, 0.0).r;
}
float dropTime() { return sqrt(2.0 * (uFall.y - uFall.x) / uBody.w); }
/** when the first water reaches a step */
float reaches(int i) { return uOn.x + dropTime() + (i > 0 ? REST + sqrt(2.0 * (uFall.z - uFall.y) / uBody.w) : 0.0); }
// It was swayed as it left the top, and carries that along: the lower it is, the further aside (px)
float sway(float e, float q) { return ((vnoise(vec2(e * 0.55, 3.7)) - 0.5) * 34.0 * pow(q, 1.7) + (vnoise(vec2(e * 1.7, 8.1)) - 0.5) * 13.0 * q) * uK; }
float halfAt(float q) { return mix(uBody.y, uBody.z, pow(q, 0.8)); }
// whether the head of the water has come by a place that it takes so long to fall to
float poured(float tau, float own) { return smoothstep(uOn.x, uOn.x + 0.12, uWork - tau - 0.22 * own); }
// The water comes in bolts, each with a pointed head and a long tail. a: across, e: when it left the top
float bolts(float a, float e, float many, float seed) {
	float sum = 0.0;
	for (int i = 0; i < 2; i++) {
		float x = a * many + 0.5 * float(i) + seed, n = floor(x), f = x - n - 0.5, own = hash(vec2(n, seed + float(i) * 7.3));
		float at = e * mix(1.0, 1.7, own) + own * 17.0 + 1.1 * f * f, s = fract(at);
		sum += (1.0 - 4.0 * f * f) * smoothstep(0.0, 0.10, s) * exp(-2.7 * s) * mix(0.5, 1.5, hash(vec2(n + 3.0, floor(at) + seed)));
	}
	return sum;
}
`;

/** The water itself, in one sheet: for every point of it, when what passes there left the top, and what it was like. */
export const veilVert = /* glsl */ `#version 300 es
precision highp float;
uniform vec4 uSheet;       // x, y, width, height
uniform vec2 uRes;
out vec2 vAt;
${hushed}
${hushBox}
uniform float uWork, uK;
uniform vec4 uBody, uOn;
flat out float vHead;      // how far down the head of the water has come
void main() {
	toldIn();
	vHead = 0.5 * uBody.w / uK * pow(max(0.0, uWork - uOn.x), 2.0);
	vAt = uSheet.xy + vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * uSheet.zw;
	gl_Position = vec4(vAt.x / uRes.x * 2.0 - 1.0, 1.0 - vAt.y / uRes.y * 2.0, 0.0, 1.0);
}
`;
export const veilFrag = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uNav;
uniform vec3 uGust;
float hash(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}
${wind}
${water}
${flow}
${hushedIn}
in vec2 vAt;
flat in float vHead;
out vec4 o;

// silk: what a long exposure makes of falling water. x: across, e: when it left the top
float silk(float x, float e) {
	return (0.25 + 1.15 * vnoise(vec2(x * 3.1, e * 0.8))) * (0.30 + 1.25 * vnoise(vec2(x * 9.7, e * 1.3 + 9.0))) * (0.45 + 1.10 * vnoise(vec2(x * 27.0, e * 1.9 + 3.0))) * (0.55 + 0.90 * vnoise(vec2(x * 71.0, e * 2.6)));
}
// Over an edge: a thin sheet, all along it, finer and fainter than what lies above. x from, to; y of the edge and of where it
// lands; since: when it started to go over
float sheet(vec2 p, vec2 edge, float y0, float y1, float since) {
	float d = p.y - y0;
	if (d < 0.0 || p.y > y1) return 0.0;
	float tau = sqrt(2.0 * d / uBody.w), e = uTime - tau, side = min(p.x - edge.x, edge.y - p.x) / (7.0 * uK);
	if (side <= 0.0) return 0.0;
	float x = p.x / (60.0 * uK), low = d / (y1 - y0), fine = 0.55 * vnoise(vec2(x * 24.0, e * 0.8)) + 0.45 * vnoise(vec2(x * 61.0, e * 1.1)), much = vnoise(vec2(x * 2.3 + y0, e * 0.25));
	return smoothstep(0.0, 1.0, side) * (0.22 + 1.3 * fine * fine + 0.55 * bolts(x, e, 3.4, 3.0)) * mix(0.45, 1.0, much) * (uWork - tau > since + 0.5 ? 1.0 : smoothstep(since, since + 0.25, uWork - tau - 0.25 * vnoise(vec2(x * 4.0, 1.0)))) * mix(1.0, 0.42, low) * smoothstep(y1, y1 - 5.0 * uK, p.y);
}
// A step the water lies on: it spreads from where it lands, rings run out over it, and it goes over the front edge all along.
// (what of it is seen at a point, and the light that its edge catches)
vec2 basin(vec2 p, vec3 at, float y, float land, float since) {
	float mid = (at.x + at.y) * 0.5, u = abs(p.x - mid) / (at.y - at.x) * 2.0;
	if (u >= 1.0 || p.y > y + 3.0 * uK) return vec2(0.0);
	// (a broad shallow pool with round ends)
	float deep = at.z * pow(1.0 - pow(u, 7.0), 0.5), in1 = 1.0 - (y - p.y) / deep;
	if (in1 < 0.0) return vec2(0.0);
	float near = abs(p.x - land) / (p.x < land ? land - at.x : at.y - land), came = smoothstep(near - 0.05, near + 0.2, (uWork - since) / REST * 1.1);
	float x = p.x / uK, brink = (p.y - y) / (0.95 * uK), line = brink > -4.0 ? came * smoothstep(1.0, 0.9, u) * exp(-brink * brink) * (0.30 + 0.75 * vnoise(vec2(x / 9.0, uTime * 1.3))) : 0.0;
	if (in1 > 1.0) return vec2(0.0, line);
	vec2 r2 = vec2((p.x - land) / (at.z * 3.6), (in1 - 0.5) * 1.5);
	float r = length(r2), ring = 0.5 + 0.5 * sin(r * 8.5 - uTime * 5.0 + 1.6 * vnoise(vec2(x / 40.0, uTime * 0.4)));
	float rows = 0.6 * vnoise(vec2(x / 34.0 + uTime * 0.25, in1 * 5.0 - uTime * 0.35)) + 0.4 * vnoise(vec2(x / 10.0 - uTime * 0.3, in1 * 9.0));
	return vec2(came * smoothstep(0.0, 0.3, in1) * (mix(0.16, 0.95, pow(mix(rows, ring, exp(-r * 0.45)), 1.6)) + 0.8 * exp(-r * r * 1.8)) * mix(1.0, 0.75, near), line);
}

void main() {
	vec2 p = vAt;
	vec3 light = vec3(0.0);
	float g = uBody.w, H = uFall.y - uFall.x, tF = dropTime(), dx = p.x - uBody.x, level = levelOf(p.y), lit = uOn.z;
	// ── the great fall ──
	if (abs(dx) < uBody.z * 2.4 + 60.0 * uK && p.y < uFall.y + 3.0 * uK && lit + float(uWork > uOn.x) > 0.0) {
		float d = p.y - uFall.x - 26.0 * uK * dx * dx / (uBody.y * uBody.y), fall = 0.0, fire = 0.0, mid = exp(-pow(dx / (0.62 * uBody.y), 2.0)), ahead = 0.0;
		if (d > 0.0) {
			float q = min(1.0, d / H), tau = sqrt(2.0 * d / g), e = uTime - tau, a = (dx - sway(e, q)) / halfAt(q);
			// (its edge lies nowhere further out than that)
			float edge = abs(a) < 1.53 ? 1.0 - smoothstep(0.10, 1.15, abs(a) + 0.75 * (vnoise(vec2(a * 6.0 + 2.0, e * 1.5)) - 0.5) * smoothstep(0.0, 0.5, q)) : 0.0;
			// (the light drains along the strands, in some of them sooner)
			if (abs(level - uLook.x) < 12.0) ahead = 9.0 * (vnoise(vec2(a * 5.0 + 3.0, 4.0)) + 0.5 * vnoise(vec2(a * 17.0, 9.0)) - 0.75);
			// (one strand in the middle holds most of it, the others come and go beside it)
			float core = 0.0;
			if (edge > 0.0) {
				float s = silk(a, e), own = (a - 0.22 * (vnoise(vec2(e * 0.9, 21.0)) - 0.5)) / 0.40;
				core = exp(-own * own);
				float body = edge * (0.62 * s * s + (0.12 + 0.62 * core + 0.75 * bolts(a, e, 2.3, 1.0)) * (0.14 + 0.75 * s));
				// up where it burns, flames run through it
				float burn = 1.0 - smoothstep(0.16, 0.44, q);
				float lick = burn > 0.0 ? vnoise(vec2(a * 2.6 + 0.8 * vnoise(vec2(a * 2.0, d / (40.0 * uK) + uTime * 1.9)), d / (62.0 * uK) + uTime * 1.6)) : 0.0;
				body = mix(body, edge * (0.12 + 1.9 * lick * lick * lick + 0.45 * s) * mix(0.30, 1.0, smoothstep(0.0, 0.13, q)), 0.6 * burn) * mix(1.0, 0.45 + 0.55 * smoothstep(0.0, 0.13, q), lit);
				// (under the flames it has no edge of its own)
				fall = body * (uWork - tau > uOn.x + 0.35 ? 1.0 : poured(tau, vnoise(vec2(a * 5.0, 1.0)))) * mix(1.0, smoothstep(0.0, 0.07, q + 0.05 * (lick - 0.6)), lit) * smoothstep(uFall.y + 3.0 * uK, uFall.y - 10.0 * uK, p.y);
			}
			mid = mix(mid, core, smoothstep(0.0, 0.2, q));
		}
		// ── the flames that stand on it ──
		float up = (uFall.x + 26.0 * uK - p.y) / uK;
		float v = max(0.0, up) / 104.0, u = dx / (1.04 * uBody.y);
		// (as far to the sides as it can lean)
		if (up > -40.0 && up < 175.0 && lit > 0.0 && abs(u) < 1.6 + 0.475 * v + 0.31 * sqrt(v)) {
			// (it leans and rolls as it climbs, and its upper edge is torn into tongues that rise and sink each in its own time)
			u += (vnoise(vec2(u * 0.9 + 2.0, v * 1.5 - uTime * 1.1)) - 0.5) * 0.95 * v + (vnoise(vec2(u * 2.6 + 7.0, v * 3.2 - uTime * 1.9)) - 0.5) * 0.62 * sqrt(v);
			float high = 0.10 + (0.34 + 0.85 * smoothstep(0.12, 0.88, vnoise(vec2(u * 2.3 + 3.0, uTime * 0.95))) + 0.34 * vnoise(vec2(u * 5.6 + 11.0, uTime * 1.7))) * exp(-1.7 * u * u);
			float n = 0.6 * vnoise(vec2(u * 4.2, v * 1.5 - uTime * 1.9)) + 0.4 * vnoise(vec2(u * 9.5 + 4.0, v * 3.1 - uTime * 3.1)), root = clamp(1.0 - v / max(high, 0.05), 0.0, 1.0);
			fire = smoothstep(0.0, 0.42, root) * smoothstep(1.0, 0.5, abs(u) + 0.22 * v) * (0.12 + 1.9 * n * n + 0.5 * root) * smoothstep(-30.0, 22.0, up) * lit;
			mid = max(mid, clamp(0.25 + 0.9 * root + 1.1 * (n - 0.5) - 0.7 * u * u, 0.0, 1.0) * smoothstep(-38.0, 14.0, up));
		}
		float left = leftAt(level, ahead), cover = 1.0 - exp(-1.25 * (fall + 1.1 * fire));
		if (cover > 0.0) light += inkOf(left, smoothstep(0.28, 0.92, cover * mix(0.70, 1.14, mid))) * cover * mix(1.0, 0.72, dry(left));
	}
	// ── the glow in the night's air: as far down as there is light in the water ──
	float full = smoothstep(0.0, 0.7, uOn.y), pool2 = uLook.w * uLook.w * 1.0e-4;
	if (lit > 0.001) {
		float far = abs(dx) / uK, came = smoothstep(uFall.x - 150.0 * uK, uFall.x + 40.0 * uK, p.y) * (1.0 - smoothstep(-90.0, 0.0, (p.y - uFall.x) / uK - vHead));
		if (came > 0.0) {
			float at = clamp(level, HOT, GAS), left = mix(heatOf(at), useOf(at), smoothstep(-26.0, 26.0, at - uLook.x)) / 100.0, much = lit * came * left * left;
			if (p.y > uFall.y) much *= exp(-(p.y - uFall.y) / (46.0 * uK));
			// (at its brightest it is 0.55 of this)
			if (much > 0.0018) light += vec3(1.0, 0.030, 0.045) * much * dot(vec3(0.36, 0.15, 0.035), exp(far * vec3(${[46, 150, 420].map((x) => (-1 / x).toFixed(8)).join(', ')})));
		}
		// (and over the pool, as wide as it is)
		float off = abs(p.y - uFall.w) / ((p.y < uFall.w ? 62.0 : 30.0) * uK);
		if (off < 5.5 && full * pool2 > 0.01) light += vec3(1.0, 0.030, 0.045) * full * pool2 * 0.10 * exp(-off) * (0.55 + 0.45 * exp(-far / 300.0));
	}
	// ── what the fall throws up where it lands ──
	float hit = smoothstep(uOn.x + tF, uOn.x + tF + 0.5, uWork), over = (uFall.y - 2.0 * uK - p.y) / uK, mx = dx / uK, spread = uBody.z / uK;
	if (hit > 0.0 && over > -14.0 && over < 120.0 && abs(mx) < 200.0) {
		float puff = 0.6 * vnoise(vec2(mx / 36.0 - 0.3 * uTime, over / 26.0 - 0.62 * uTime)) + 0.4 * vnoise(vec2(mx / 15.0, over / 12.0 - 0.9 * uTime));
		float wide = mx * mx / (spread * spread), high = 24.0 * exp(-0.7 * wide) + 5.0, left = leftAt(HOT, 0.0);
		light = max(light, inkOf(left, 0.35 + 0.45 * exp(-wide)) * hit * min(1.0, 0.14 + 1.25 * puff * puff) * exp(-0.9 * wide) * (over > 0.0 ? exp(-over / high) : exp(over / 5.0)));
	}
	// ── the two steps: it lies on each a moment, and goes over ──
	if (p.y > uFall.y - uSteps[0].z - 2.0 && p.y < uPool.w + 4.0) {
		for (int i = 0; i < 2; i++) {
			float y = i == 0 ? uFall.y : uFall.z, to = i == 0 ? uFall.z - 0.40 * uSteps[1].z : uPool.w - 0.34 * (uPool.w - uPool.z), since = reaches(i), land = uBody.x + (i == 0 ? 0.0 : 0.9 * uBody.y);
			float u = (p.x - uSteps[i].x) / (uSteps[i].y - uSteps[i].x);
			// (nothing of it lies beside it, nor over its far edge, nor under where it lands)
			if (u <= 0.0 || u >= 1.0 || p.y < y - uSteps[i].z - 7.0 * uK || p.y > to + 14.0 * uK) continue;
			float round1 = 1.0 - pow(abs(2.0 * u - 1.0), 5.0);
			// (its edge bends round toward the eye, and no part of it is quite even)
			vec2 on = p - vec2(0.0, (8.0 * round1 - 5.0 + 3.0 * (vnoise(vec2(p.x / (46.0 * uK), 3.0 + 7.0 * float(i))) - 0.5)) * uK);
			vec2 lies = basin(on, uSteps[i], y, land, since);
			float left = leftAt(levelOf(y), 0.0), dull = dry(left), falls = 1.0 - exp(-mix(1.2, 2.2, dull) * sheet(on, uSteps[i].xy, y, to, since + 0.6 * REST)), foot = (on.y - to) / uK;
			// (one water, not one light over another: the brighter of what lies here)
			lies.x *= mix(1.0, 0.72 + 0.5 / (0.4 + lies.x), dull);
			vec3 all = vec3(0.0);
			if (lies.x > 0.0) all = inkOf(left, 0.10 + 0.90 * lies.x) * min(1.0, 1.15 * lies.x);
			if (lies.y > 0.0002) all = max(all, inkOf(left, 0.95) * min(mix(1.0, 1.45, dull), mix(1.0, 1.7, dull) * lies.y));
			if (falls > 0.0) all = max(all, inkOf(leftAt(level, 0.0), mix(0.10 + 0.55 * falls, 0.55 + 0.4 * falls, dull)) * falls * mix(0.8, 1.05, dull));
			// (it foams where it comes down)
			if (foot > -12.0 && foot < 9.0) all = max(all, inkOf(leftAt(levelOf(to), 0.0), 0.6) * smoothstep(since + REST + 0.1, since + REST + 0.5, uWork) * smoothstep(0.0, 0.06, u) * smoothstep(1.0, 0.94, u) * exp(-foot * foot / (foot < 0.0 ? 14.0 : 7.0)) * pow(vnoise(vec2(p.x / (9.0 * uK), uTime * 1.4)), 2.0));
			light = max(light, all);
		}
	}
	// ── the pool, and what goes over its rim into the night: all that comes in, but from hardly any height ──
	float mid = uBody.x, near = abs(p.x - mid) / (p.x < mid ? mid - uPool.x : uPool.y - mid), in0 = smoothstep(near - 0.02, near + 0.12, uOn.y * 1.15);
	if (in0 > 0.0 && p.y > uPool.z - 3.0 * uK && p.y < uWater + 5.0 * uK) {
		float left = poolAt(near), ash = dry(left), in1 = (p.y - uPool.z) / (uPool.w - uPool.z), x = p.x / uK;
		if (in1 < 1.0) {
			float lie = vnoise(vec2(x / 130.0 + uTime * 0.05, in1 * 5.0 - uTime * 0.12)) * 0.6 + vnoise(vec2(x / 38.0 - uTime * 0.10, in1 * 11.0)) * 0.4;
			// (as light it is smooth; as ash it is a powder that lies on the water)
			float grains = mix(1.0, 0.45 + 1.1 * hash(floor(vec2(x * 0.62 + uTime * 0.6, (p.y - uPool.z) / uK * 0.8)) + 3.0), ash);
			float dxp = (p.x - mid - 1.6 * uBody.y) / (170.0 * uK), dyp = (in1 - 0.5) * 1.5, rp = sqrt(dxp * dxp + dyp * dyp), rings = pow(0.5 + 0.5 * sin(rp * 11.0 - uTime * 4.4 + 2.2 * lie), 2.0);
			lie = mix(lie, 0.25 + 0.75 * rings, 0.75 * exp(-0.42 * rp) * (1.0 - 0.6 * ash));
			float much = mix(mix(0.16, 0.42, ash), 1.0, smoothstep(0.25, 0.8, lie)) * mix(1.0, 0.5, near) * mix(0.35, 1.0, in1 * in1) * grains;
			light += inkOf(left, smoothstep(0.12, 0.95, much) * mix(1.0 - 0.3 * near, 0.95, ash)) * much * in0 * smoothstep(0.0, 0.24, in1) * mix(0.9, 0.95, ash);
		}
		float d = p.y - uPool.w;
		if (d > -1.5 * uK) {
			float tau = sqrt(2.0 * max(d, 0.0) / g), e = uTime - tau, h = uWater - uPool.w, s = silk(x / 60.0, e);
			float much = (0.12 + 0.55 * s + 0.35 * vnoise(vec2(x / 5.0, e * 1.6))) * mix(0.25, 1.0, smoothstep(0.25, 0.75, vnoise(vec2(x / 74.0, e * 0.2)))) * mix(1.0, 0.22, d / h) * smoothstep(uWater + 4.0 * uK, uWater - 3.0 * uK, p.y);
			// (what is let go here ends in the night's cold water)
			light += inkOf(mix(left, left * max(0.0, level / ROOM), smoothstep(-0.10, 0.16, uLook.y * 1.26 - 0.10 - near)), 0.55 * min(1.0, much)) * in0 * much * 0.75;
			// (the rim catches what light there is)
			if (d < 5.0 * uK) light += inkOf(left, 0.85) * in0 * 0.55 * exp(-pow(d / (1.2 * uK), 2.0));
		}
	}
	// (nothing from here on makes more than a seventh more of it)
	if (max(light.r, light.b) < 0.0013) discard;
	float nav = 1.0 - smoothstep(uNav, uNav + 48.0, p.y);
	// (a grain, so that the faint glow has no edges)
	light *= 0.86 + 0.28 * hash(floor(p * 2.0) + 0.5);
	light *= (1.0 - 0.8 * nav) * quietIn(p) * calm(p) * uAlpha * uOn.w;
	if (max(light.r, light.b) < 0.0015) discard;
	o = vec4(light, 0.0);
}
`;

/** Dots that are found from their number alone. */
export const dropVert = /* glsl */ `#version 300 es
precision highp float;
uniform float uKind;       // 0 the great fall · 1 sparks over the fire · 2 spray · 3 the pool · 4 the lake · 5 over the steps · 6 stars · 7 what is destroyed
uniform float uDot;
uniform vec4 uHouse;
${common}
${water}
${flow}
vec4 four(uint i) {
	uvec4 v = uvec4(i, i ^ 0x9E3779B9u, i * 7u + 3u, uint(uKind) + 11u) * 1664525u + 1013904223u;
	v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
	v ^= v >> 16u;
	v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
	return vec4(v >> 8u) / 16777216.0;
}

void main() {
	vec4 own = four(uint(gl_VertexID));
	float r1 = own.x, r2 = own.y, r3 = own.z, r4 = own.w;
	vec2 p;
	float al = 1.0, size = uDot, soft = 0.0, left, bright = 1.0;
	vec3 col;
	if (uKind < 0.5) {
		float tF = dropTime(), tau = fract(uTime / tF - r3) * tF, e = uTime - tau, q = tau * tau / (tF * tF), l = fract(r3 * 91.7), loose = l * l * l;
		// (most of it in the middle; some comes loose as it falls)
		float a = (r1 + r2 - 1.0) * 1.12;
		p = vec2(uBody.x + a * halfAt(q) + sway(e, q), uFall.x + q * (uFall.y - uFall.x)) + vec2(r4 - 0.5, fract(r4 * 57.0) - 0.5) * (2.0 + 96.0 * loose * q) * uK * vec2(1.0, 0.7);
		left = leftAt(levelOf(p.y), 12.0 * (fract(r1 * 7.3) - 0.5));
		float dust = dry(left);
		// (where it is slow it lies dense: each part of the water gives as much light on its way as any other)
		al = mix(0.22, 0.15, dust) * tau / tF * poured(tau, r2) * (0.08 + 1.3 * bolts(a, e, 2.3, 1.0)) * mix(1.0, 4.5, loose * q);
		size *= mix(0.5, 0.95, fract(r3 * 37.3));
		col = inkOf(left, 0.25 + 0.6 * r4);
		// (in the lake it is all there is of it)
		if (uMirror > 0.5) al *= mix(0.5, 1.9, left / 100.0);
	} else if (uKind < 1.5) {
		float life = mix(0.9, 2.6, r2), turn = uTime / life - r3, s = fract(turn), e = (floor(turn) + r3) * life, t = s * life, a = r1 + r4 - 1.0;
		p = vec2(uBody.x + (a * uBody.y * 1.1 / uK + (vnoise(vec2(t * 1.6 + r1 * 40.0, e)) - 0.5) * 110.0 * s + 16.0 * s) * uK, uFall.x + (24.0 * r4 - (50.0 + 90.0 * r2) * t * (1.0 - 0.28 * s)) * uK);
		al = poured(t, 0.0) * smoothstep(0.0, 0.1, s) * pow(1.0 - s, 1.4) * 0.8;
		size *= mix(0.4, 0.75, fract(r1 * 31.0));
		col = inkOf(mix(100.0, 60.0, s), 0.45);
	} else if (uKind < 2.5) {
		// spray: as light it is a glow over the water, as dust it hangs there
		float life = mix(1.6, 4.6, r2 * r2), turn = uTime / life - r3, s = fract(turn), e = (floor(turn) + r3) * life, t = s * life, a = r1 + fract(r1 * 57.7) - 1.0;
		float up = mix(4.0, 62.0, fract(r2 * 77.1) * fract(r1 * 13.7)), puff = vnoise(vec2(e * 1.3, 5.0));
		p = vec2(uBody.x + a * uBody.z * 1.1 + (a * 52.0 * (1.0 - exp(-1.4 * t)) + 7.0 * t * t + (vnoise(vec2(t * 0.8 + r1 * 9.0, e)) - 0.5) * 40.0 * s) * uK, uFall.y + (1.0 - up * (1.0 - exp(-1.5 * t)) * (0.6 + 0.9 * puff) + 3.0 * t * t + (r4 - 0.5) * 6.0) * uK);
		left = leftAt(HOT, 0.0);
		al = poured(t + dropTime(), 0.0) * smoothstep(0.0, 0.06, s) * pow(1.0 - s, 1.7) * mix(0.06, 0.32, puff) * mix(1.0, 0.24, dry(left));
		size *= mix(0.5, 0.95, r1);
		col = inkOf(left, 0.7);
	} else if (uKind < 3.5) {
		// the pool: rings run out over it from where the water comes in, and lie the flatter the further they are
		float x = mix(uPool.x, uPool.y, r1), d = r2, mid = uBody.x, near = abs(x - mid) / (x < mid ? mid - uPool.x : uPool.y - mid);
		float dx = (x - mid - 1.6 * uBody.y) / (150.0 * uK), dy = (d - 0.4) * 1.7, r = sqrt(dx * dx + dy * dy);
		float ring = 0.5 + 0.5 * sin(r * 9.0 - uTime * 4.2 + 1.4 * vnoise(vec2(x / (60.0 * uK), uTime * 0.3))), rows = vnoise(vec2(x / (90.0 * uK), d * 4.0 + uTime * 0.15));
		left = poolAt(near);
		float dust = dry(left);
		al = smoothstep(near - 0.02, near + 0.10, uOn.y * 1.12) * mix(0.10, 1.0, pow(mix(rows, ring, exp(-r * 0.5) * (1.0 - 0.6 * dust)), 1.6)) * mix(0.16, 0.40, d) * mix(1.0, 1.35, dust);
		// (ash drifts on it)
		p = vec2(x + dust * (vnoise(vec2(x / (50.0 * uK), uTime * 0.12 + r3 * 3.0)) - 0.5) * 16.0 * uK, mix(uPool.z, uPool.w, d));
		col = inkOf(left, 0.30 + 0.6 * r4);
		size *= mix(0.5, 0.85, d) * mix(0.7, 1.1, r3);
	} else if (uKind < 4.5) {
		// the lake: the night's own cold water
		float s = pow(r2, 1.6), y = uWater + s * (uRes.y - uWater);
		p = rippled(vec2(r1 * uRes.x, y), r3, bright);
		float k = loom(p.y, r3, soft);
		if (r4 > 1.2 / k) { cull(); return; }
		size *= k * 0.9;
		// (the fire's light lies on it, and the pool's along its edge)
		float dx = (p.x - uBody.x) / ((80.0 + 170.0 * s) * uK), near = abs(p.x - uBody.x) / (p.x < uBody.x ? uBody.x - uPool.x : uPool.y - uBody.x), glows = poolAt(near) / 100.0;
		col = vec3(0.085, 0.105, 0.14) + vec3(0.72, 0.03, 0.035) * uOn.z * exp(-dx * dx) * (1.0 - 0.6 * s) + vec3(0.95, 0.045, 0.05) * glows * glows * smoothstep(near, near + 0.12, uOn.y * 1.12) * exp(-(y - uWater) / (62.0 * uK));
		al = 0.42 * bright * uOn.w * mix(1.0, 0.28, smoothstep(1.0, 3.0, k)) * smoothstep(0.0, 26.0 * uK, y - uWater + 3.0 * uK);
	} else if (uKind < 5.5) {
		// over the two steps and the rim: what goes over them, grain by grain
		int i = r4 < 0.30 ? 0 : r4 < 0.62 ? 1 : 2;
		vec2 edge = i == 0 ? uSteps[0].xy : i == 1 ? uSteps[1].xy : uPool.xy;
		float y0 = i == 0 ? uFall.y : i == 1 ? uFall.z : uPool.w, y1 = i == 0 ? uFall.z - 0.3 * uSteps[1].z : i == 1 ? uPool.w - 0.25 * (uPool.w - uPool.z) : uWater + 2.0 * uK;
		float T = sqrt(2.0 * (y1 - y0) / uBody.w), tau = fract(uTime / T - r3) * T, e = uTime - tau, x = mix(edge.x, edge.y, r1), near = abs(x - uBody.x) / (x < uBody.x ? uBody.x - edge.x : edge.y - uBody.x);
		p = vec2(x + (r2 - 0.5) * 5.0 * uK * tau / T, y0 + 0.5 * uBody.w * tau * tau);
		left = i < 2 ? leftAt(levelOf(p.y), 0.0) : poolAt(near);
		if (i == 2) left = mix(left, left * max(0.0, levelOf(p.y) / ROOM), smoothstep(-0.10, 0.16, uLook.y * 1.26 - 0.10 - near));
		float came = i < 2 ? smoothstep(reaches(i) + 0.6 * REST, reaches(i) + 0.6 * REST + 0.4, uWork - tau) : smoothstep(near - 0.02, near + 0.12, uOn.y * 1.1);
		al = came * (i < 2 ? 0.16 : 0.36) * mix(0.55, 1.0, dry(left)) * (0.35 + 0.65 * tau / T) * mix(0.3, 1.0, vnoise(vec2(x / (22.0 * uK), e * 0.8))) * (i < 2 ? smoothstep(1.0, 0.85, near) : 1.0);
		size *= mix(0.42, 0.8, fract(r3 * 37.3));
		col = inkOf(left, 0.5 + 0.5 * r2);
	} else if (uKind < 6.5) {
		p = vec2(r1 * uRes.x, 40.0 + r2 * (uWater - 70.0));
		// (none before a building)
		if ((p.x > uHouse.x - 4.0 && p.x < uHouse.x + uHouse.z + 4.0 && p.y > uHouse.y + 0.05 * uHouse.w) || p.y > uPool.z - 0.62 * uHouse.w) { cull(); return; }
		col = vec3(0.62, 0.70, 0.86) * (0.25 + 0.75 * r4 * r4);
		al = uOn.w * (0.7 + 0.3 * sin(uTime * (0.5 + r3 * 1.4) + r3 * 90.0)) * (1.0 - 0.8 * p.y / uWater);
		size *= 0.5 + 0.5 * r4;
	} else {
		// What is destroyed in the boiler: while the second look plunges through it, what the water loses there flies off to
		// both sides and goes out in the night. (A few go on coming off, where it is lost all the time.)
		float own1 = fract(r1 * 57.7), own2 = fract(r2 * 31.0), turn = 6.2832 * r1, fell = r4, level = mix(68.0, HOT, fell) + 7.0 * (own2 - 0.5);
		bool goes = r3 > 0.80;
		float life = goes ? 2.0 : mix(0.8, 1.9, r2), s = fract(uTime / life - fract(r3 * 41.0)), t = s * life;
		// (from when the look has come by here, and until it is well past)
		float by = uLook.z - (0.30 + 0.20 * sqrt(fell)), begun = goes ? 0.4 * smoothstep(0.02, 0.28, by) : smoothstep(0.0, 0.05, by) * (1.0 - smoothstep(0.10, 0.36, by + 0.1 * own1));
		float y = uWater - level * uUnit, q = (y - uFall.x) / (uFall.y - uFall.x), out1 = (goes ? 0.45 : 1.0) * (14.0 + 190.0 * own1 * own1) * (1.0 - exp(-1.7 * t));
		p = vec2(uBody.x + cos(turn) * (0.9 * halfAt(q) * sqrt(own2) + out1 * uK) + (vnoise(vec2(t * 0.9 + r1 * 40.0, r2 * 9.0)) - 0.5) * 60.0 * s * uK, y + (0.22 * sin(turn) * out1 + 46.0 * t + 40.0 * t * t * (own2 - 0.4)) * uK);
		al = begun * smoothstep(0.0, 0.12, s) * pow(1.0 - s, 1.3) * 0.95;
		size *= mix(0.45, 1.0, pow(fract(r3 * 91.0), 2.0)) * mix(1.0, 0.6, s);
		col = inkOf(mix(min(74.0, useOf(level) + 34.0), 10.0, smoothstep(0.05, 0.9, s)), 0.75);
	}
	if (uMirror > 0.5 && uKind != 4.0) {
		float up = uWater - p.y;
		if (up < 0.0) { cull(); return; }
		p = rippled(mirrored(p, 0.6), r4, bright);
		float k = loom(p.y, r3, soft);
		if (fract(r3 * 17.3) > 1.25 / k) { cull(); return; }
		size *= k;
		al *= 0.62 * bright * exp(-up / (520.0 * uK)) * mix(1.0, 0.3, smoothstep(1.0, 3.0, k));
	}
	if (al <= 0.004) { cull(); return; }
	finish(p, size, soft, col, al * uAlpha * quiet(p), 1.0);
}
`;

/** The building by the pool: its front as dots, each read from the picture of the facade. It has no light of its own:
 *  the fire falls on it, and as the pool fills its windows take on the heat of the room, and later show what that is worth. */
export const houseVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uFace;
uniform vec2 uGrid;
uniform vec4 uHouse;
uniform float uDot;
uniform float uDark;
uniform vec3 uCut;         // the part of the front that stands here: from, to · how much is seen of it
${common}
${water}
${flow}
float lumOf(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
void main() {
	float id = float(gl_VertexID), i = mod(id, uGrid.x), j = floor(id / uGrid.x);
	if (j >= uGrid.y) { cull(); return; }
	float r1 = hash(vec2(i + 1.0, j * 1.3 + 3.1)), r2 = hash(vec2(i * 1.7 + 2.0, j + 7.7)), r3 = hash(vec2(i + 9.0, j * 1.9 + 1.3)), r4 = hash(vec2(i * 1.3 + 4.0, j + 5.9));
	vec2 uv = (vec2(i, j) + 0.5 + (vec2(r1, r2) - 0.5) * 0.76) / uGrid;
	if (uv.y < ${face.top.toFixed(4)} && (uv.x < ${face.pent[0]} || uv.x > ${face.pent[1]})) { cull(); return; }
	if (uv.x < uCut.x || uv.x > uCut.y) { cull(); return; }
	vec2 p = uHouse.xy + uv * uHouse.zw;
	// which window it lies in
	float c = floor((uv.x - ${face.x0}) / ${face.dx} + 0.5);
	bool low = uv.y > ${(face.low.y - face.low.h / 2 - 0.004).toFixed(4)};
	float r = low ? 6.0 : floor((uv.y - ${face.y0}) / ${face.dy} + 0.5);
	vec2 g = vec2((uv.x - ${face.x0} - c * ${face.dx}) / (low ? ${face.low.ww} : ${face.ww}), (uv.y - (low ? ${face.low.y} : ${face.y0} + r * ${face.dy})) / (low ? ${face.low.h} : ${face.wh})) + 0.5;
	bool glass = g.x > 0.0 && g.x < 1.0 && g.y > 0.0 && g.y < 1.0 && r >= 0.0;
	float aside = (p.x - uBody.x) / (330.0 * uK), wash = uOn.z / (1.0 + aside * aside * 1.6) + 0.55 * uOn.y * uLook.w * uLook.w * 1.0e-4;
	vec3 col;
	float al, lum;
	if (glass) {
		// (every room as the photograph has the lit ones, whatever it was that evening)
		vec2 of = low ? vec2(3.0, 6.0) : mod(c + r, 3.0) < 0.5 ? vec2(3.0, 0.0) : mod(c + r, 3.0) < 1.5 ? vec2(0.0, 2.0) : vec2(5.0, 2.0);
		vec2 at = low ? vec2(${face.x0} + of.x * ${face.dx} + (g.x - 0.5) * ${face.low.ww}, ${face.low.y} + (g.y - 0.5) * ${face.low.h}) : vec2(${face.x0} + of.x * ${face.dx} + (g.x - 0.5) * ${face.ww}, ${face.y0} + of.y * ${face.dy} + (g.y - 0.5) * ${face.wh});
		lum = lumOf(textureLod(uFace, at, 0.0).rgb);
		float own = hash(vec2(c * 3.1, r * 5.7)), warm = smoothstep(0.0, 0.45, uOn.y * 1.55 - (6.0 - r) * 0.07 - 0.25 * own - 0.04 * c);
		// (the light goes out of the rooms as it does out of the pool below them)
		float left = mix(heatOf(ROOM), useOf(ROOM), smoothstep(0.0, 0.45, uLook.y * 1.65 - 0.2 - (6.0 - r) * 0.05 - 0.3 * own - 0.04 * c));
		col = mix(vec3(0.12, 0.15, 0.19) * (0.30 + 0.95 * lum) * mix(0.5, 1.1, own), inkOf(left, clamp(0.12 + 1.05 * lum * mix(0.75, 1.15, own), 0.0, 0.9)) * mix(0.7, 1.1, own), warm);
		al = mix(0.4, 0.95, warm);
	} else {
		vec3 shot = textureLod(uFace, uv, 0.0).rgb;
		lum = min(lumOf(shot), 0.2);
		float keep = lum < 0.02 ? 0.1 : mix(uDark, 1.0, smoothstep(0.02, 0.13, lum));
		if (r3 > keep) { cull(); return; }
		col = vec3(0.62, 0.72, 0.90) * pow(lum, 0.8) + vec3(1.0, 0.10, 0.05) * wash * (0.25 + 3.2 * lum);
		al = 0.85;
	}
	float bright = 1.0, soft = 0.0, dot = uDot * mix(0.75, 1.0, smoothstep(0.1, 0.5, lum));
	if (uMirror > 0.5) {
		float up = uWater - p.y;
		p = rippled(mirrored(p, 1.0), r1, bright);
		float k = loom(p.y, r3, soft);
		if (r4 > 1.25 / k) { cull(); return; }
		dot *= k;
		al *= 0.6 * bright * exp(-up / (260.0 * uK)) * mix(1.0, 0.32, smoothstep(1.0, 3.0, k));
	}
	finish(p, dot, soft, col, al * uCut.z * uOn.w * uAlpha * quiet(p), 1.0);
}
`;
