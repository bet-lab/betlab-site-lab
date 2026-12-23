// The third place: what a warm room costs.
//
// Heat is water here, as it was for Carnot: how high it stands is what can still be done with it, and how much of it
// there is stays the same on the way down. Fire pours out of the night as a waterfall. It drops from the height of the
// gas to that of the hot water in one great fall, then over two low steps, the radiator's and the room's, and lies at
// the foot of a building as a wide, lukewarm pool. All but a tenth of the heat has arrived, and there is next to no
// height left in it. Then the fall runs dry, and the same pool is kept full by one thin thread that falls from as high
// (electricity) while water from outside, which lies lower still, falls upward into it: a heat pump.
//
// Nothing here is drawn to taste: heights, amounts and the number on the water come from the same few lines below. The
// colour is the height as well: one red, deepest at the top, which fades step by step to ash.
//
// Every thread and every dot is found from its number and the place's clock alone. What passes a point now left the top
// a while ago; what it looks like was settled then, and falls with it.
import { face } from './building.js';
import { clamp, mix, smooth, smoother } from './ease.js';
import type { Kind } from './places.js';
import { common, wind } from './shaders.js';
import { water } from './water.js';

// ── what heat is worth ────────────────────────────────────────────────────────────────────────────────────────────

/** outside (K); everything is reckoned from there */
const T0 = 273.15;
/** What one part of energy could do at best, in parts of work: heat at a temperature (°C), and the gas of a flame as it
 *  cools from there to the air outside. */
const heatAt = (c: number) => 1 - T0 / (T0 + c);
const flameAt = (c: number) => 1 - (T0 / c) * Math.log((T0 + c) / T0);
/** heights, in hundredths: natural gas (its exergy is 1.04 of its lower heating value), electricity, the flame's gas at
 *  1,900 °C, water at 70 °C, a radiator at 45 °C, the room at 21 °C */
export const LEVEL = { gas: 104, power: 100, flame: 100 * flameAt(1900), water: 100 * heatAt(70), radiator: 100 * heatAt(45), room: 100 * heatAt(21) };
/** the share of the gas's heat that a boiler gets into the water; what a heat pump delivers for one part of electricity */
export const BOILER = 0.9, COP = 4;
/** of a hundred parts of what the fuel could do, how many are left at a height */
const left = (level: number, per: number, fuel: number) => (100 * level * per) / fuel;
export const LEFT = { flame: left(LEVEL.flame, 1, LEVEL.gas), water: left(LEVEL.water, BOILER, LEVEL.gas), radiator: left(LEVEL.radiator, BOILER, LEVEL.gas), boiler: left(LEVEL.room, BOILER, LEVEL.gas), pump: left(LEVEL.room, COP, LEVEL.power) };
/** for one part of heat in the room: gas that is burnt, electricity that is used, heat that is taken from outside */
export const FLOW = { gas: 1 / BOILER, power: 1 / COP, outside: 1 - 1 / COP };

// ── the clock of the place (s) ────────────────────────────────────────────────────────────────────────────────────

/** how long the great fall takes; how long the water lies on each step before it goes over */
const DROP = 1.45, REST = 0.55;
export const BEAT = {
	/** the roof of the photograph goes */
	clear: 0.35,
	/** the first water leaves the top, and the last */
	pour: 0.7,
	dry: 7,
	/** the thread leaves the top */
	wire: 7.75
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
	/** where the water goes over the two steps: x from, to, x from, to */
	lips: [number, number, number, number];
	/** the pool: x from, to, y of its far edge, y of its rim */
	pool: [number, number, number, number];
	/** where water from outside comes up into it, in as many threads as it is times the electricity, each as wide as that:
	 *  x of the first, how far apart they are, y on the lake */
	lift: [number, number, number];
	/** the thread: x, half its width */
	wire: [number, number];
	/** the buildings by the pool, the near one first: x, y, width, height of the whole picture of the front, and which
	 *  part of it stands there (from, to) · how much is seen of it through the night */
	houses: { at: [number, number, number, number]; cut: [number, number, number] }[];
};

export const yOf = (l: Pick<Lay, 'water' | 'unit'>, level: number) => l.water - level * l.unit;

/** `opens`: a page opens with it, its title at the upper left; on a narrower window the fall makes room for that */
export function layOf(w: number, h: number, kind: Kind, opens = false): Lay {
	const door = kind === 'door', phone = kind === 'phone', head = w <= 900 ? 56 : 64;
	const water = Math.round(h * (door ? 0.78 : phone ? 0.58 : 0.7)), top = door ? 0.17 * h : phone ? head + 76 : head + 0.085 * h;
	const unit = (water - top) / LEVEL.gas, at = { water, unit }, k = Math.min(1.3, Math.max(0.5, h / 900));
	const y: Lay['y'] = [top, yOf(at, LEVEL.water), yOf(at, LEVEL.radiator), yOf(at, LEVEL.room)];
	const aside = opens && !door && !phone;
	const x = door ? 0.45 * w : phone ? 0.62 * w : Math.max(0.455 * w, aside ? Math.min(0.62 * w, 640) : 0), half = (door ? 27 : phone ? 23 : 36) * k;
	const reach = door || phone ? w : Math.min(w, h * 1.75);
	const pool: Lay['pool'] = door ? [-0.1 * w, 1.1 * w, y[3] - 20 * k, y[3] + 5 * k] : phone ? [-0.04 * w, 1.04 * w, y[3] - 22 * k, y[3] + 5 * k] : [-0.03 * w, 1.03 * w, y[3] - 34 * k, y[3] + 7 * k];
	// (as wide against the great fall as what it carries is against the gas)
	const thin = (half * FLOW.power) / FLOW.gas;
	// (on a squarer window nearer to the fall: the number has the right half of the lake)
	const close = w <= 1000, apart = phone ? 0.1 * w : 0.05 * reach;
	const hw = door ? 0.62 * w : phone ? 0.62 * w : 0.31 * reach, hh = (hw * 734) / 1075;
	return {
		w, h, k, water, unit, y,
		body: [x, half, half * 1.7, (2 * (y[1] - top)) / DROP ** 2],
		lips: [x - half * 2.4, x + half * 3.1, x - half * 3.6, x + half * 5.2],
		pool,
		lift: [x + (phone ? 0.12 * w : (close ? 0.082 : 0.1) * reach), apart, water + (phone ? 26 : 38) * k],
		wire: [x, thin],
		houses: [
			{ at: [door ? 0.56 * w : phone ? 0.79 * w : Math.max(Math.min(w * 0.93, x + 0.5 * reach), aside ? x + 0.43 * reach : 0) - hw, pool[2] - hh + 2, hw, hh], cut: [0, 1, 1] },
			...(phone ? [] : far.map(([to, s, a, b, seen]): Lay['houses'][number] => ({ at: [x - to * reach - a * hw * s, pool[2] - hh * s + 2, hw * s, hh * s], cut: [a, b, seen] })))
		]
	};
}

/** the city farther along the pool: how far left of the fall (parts of the view), how large, which part of the front, how much is seen of it */
const far: [number, number, number, number, number][] = [
	[0.425, 0.62, 0.0, 0.42, 0.62],
	[0.322, 0.36, 0.5, 1.0, 0.42]
];

export type FallsState = {
	clock: number;
	/** when the great fall starts and ends; when the thread does */
	on: [number, number];
	wire: number;
	/** how far the pool has filled, how far the water from outside comes up into it */
	fill: number;
	lift: number;
	/** the light of the fire, and of the thread */
	fire: number;
	spark: number;
	/** the building and the night around the fall are there */
	there: number;
	/** where the head of the fall has come to (hundredths of height), and what is left of a hundred parts */
	level: number;
	left: number;
};

/** when the head of the fall reaches the hot water, the radiator, the room (s) */
export const landings = (() => {
	const step = (a: number, b: number) => DROP * Math.sqrt((a - b) / (LEVEL.gas - LEVEL.water));
	const a = BEAT.pour + DROP, b = a + REST + step(LEVEL.water, LEVEL.radiator), c = b + REST + step(LEVEL.radiator, LEVEL.room);
	return { water: a, radiator: b, room: c, pump: BEAT.wire + DROP * Math.sqrt((LEVEL.power - LEVEL.room) / (LEVEL.gas - LEVEL.water)) };
})();

export function fallsAt(t: number, stays: boolean): FallsState {
	const { water: a, radiator: b, room: c, pump } = landings, g = (2 * (LEVEL.gas - LEVEL.water)) / DROP ** 2;
	const fallen = (from: number, since: number, to: number) => Math.max(to, from - 0.5 * g * Math.max(0, since) ** 2);
	const level = t < a ? fallen(LEVEL.gas, t - BEAT.pour, LEVEL.water) : t < b ? fallen(LEVEL.water, t - a - REST, LEVEL.radiator) : fallen(LEVEL.radiator, t - b - REST, LEVEL.room);
	// (the tenth that goes up the flue goes where the flame gives its heat to the water)
	const boiler = left(level, mix(BOILER, 1, clamp((level - LEVEL.water) / (LEVEL.flame - LEVEL.water))), LEVEL.gas);
	// (where the fall stays, its end is always as far off)
	const dry = stays ? t + 100 : BEAT.dry, turn = stays ? 0 : smoother(pump, pump + 0.8, t);
	const flicker = 0.9 + 0.05 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 12.7 + 1.3) + 0.03 * Math.sin(t * 3.1 + 0.4);
	return {
		clock: t,
		on: [BEAT.pour, dry],
		wire: stays ? t + 100 : BEAT.wire,
		fill: smoother(c - 0.1, c + 1.5, t),
		lift: stays ? 0 : smooth(pump, pump + 0.9, t),
		fire: smooth(BEAT.pour - 0.15, BEAT.pour + 0.7, t) * (1 - smooth(dry - 0.1, dry + 1.2, t)) * flicker,
		spark: stays ? 0 : smooth(BEAT.wire, BEAT.wire + 0.5, t),
		there: smooth(BEAT.clear, BEAT.clear + 1.1, t),
		level,
		left: mix(boiler, LEFT.pump, turn)
	};
}

/** How far the photograph still stands: its roof and all that is on it go, the city beyond stays a while as a haze. */
export const plateAt = (t: number) => ({ roof: 1 - smooth(BEAT.clear, BEAT.clear + 0.9, t), behind: 1 - smooth(BEAT.clear, BEAT.clear + 0.7, t), city: 1 - smooth(BEAT.clear, BEAT.clear + 1.2, t), lamps: 1 - 0.86 * smooth(BEAT.clear, BEAT.clear + 1.2, t) });

// ── the shaders ───────────────────────────────────────────────────────────────────────────────────────────────────

const flow = /* glsl */ `
uniform float uWork;
uniform float uUnit;       // px for one hundredth of height
uniform vec4 uFall;        // y of the gas, the hot water, the radiator, the room
uniform vec4 uBody;        // x of the great fall · half its width at the top, and where it lands · how fast it gathers speed
uniform vec4 uLips;        // where the water goes over the steps
uniform vec4 uPool;        // the pool: x from, to, y of its far edge, of its rim
uniform vec3 uLift;        // where water from outside comes up into it: x of the first thread, how far apart they are, y on the lake
uniform vec2 uWire;        // the thread: x, half its width
uniform vec4 uOn;          // the great fall starts, ends · the thread starts · how far the pool has filled
uniform vec4 uGlow;        // light of the fire, of the thread · how far the water from outside comes up · how far the place is there

const float REST = ${REST.toFixed(3)}, UP = ${(FLOW.outside / FLOW.power).toFixed(1)};
// which of the threads from outside is next to x
float nextUp(float x) { return uLift.x + uLift.y * clamp(floor((x - uLift.x) / uLift.y + 0.5), 0.0, UP - 1.0); }

// one red, deepest at the top; it fades to ash as the height goes
vec3 inkAt(float level) {
	return mix(vec3(0.25, 0.236, 0.255), vec3(1.0, 0.088, 0.030), pow(clamp(level / 104.0, 0.0, 1.0), 0.92));
}
float levelOf(float y) { return (uWater - y) / uUnit; }
// It burns down as it falls: at its foot there is as much of it as at the top, and hardly any light left in it
float burning(float level) { return mix(0.16, 1.15, smoothstep(8.0, 92.0, level)); }
float vnoise(vec2 p) {
	vec2 i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float dropTime() { return sqrt(2.0 * (uFall.y - uFall.x) / uBody.w); }
// It was swayed as it left the top, and carries that along: the lower it is, the further aside (px)
float sway(float e, float q) { return ((vnoise(vec2(e * 0.55, 3.7)) - 0.5) * 40.0 * pow(q, 1.7) + (vnoise(vec2(e * 1.7, 8.1)) - 0.5) * 15.0 * q) * uK; }
float halfAt(float q) { return mix(uBody.y, uBody.z, pow(q, 0.8)); }
float poured(float e, float own) { return smoothstep(uOn.x, uOn.x + 0.12, e - 0.22 * own) * (1.0 - smoothstep(uOn.y - 0.5, uOn.y, e + 0.4 * own)); }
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
void main() {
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
in vec2 vAt;
out vec4 o;

// silk: what a long exposure makes of falling water. x: across, e: when it left the top
float silk(float x, float e) {
	return (0.25 + 1.15 * vnoise(vec2(x * 3.1, e * 0.8))) * (0.30 + 1.25 * vnoise(vec2(x * 9.7, e * 1.3 + 9.0))) * (0.45 + 1.10 * vnoise(vec2(x * 27.0, e * 1.9 + 3.0))) * (0.55 + 0.90 * vnoise(vec2(x * 71.0, e * 2.6)));
}
// over a step: a thin sheet with holes in it, from lip to lip
float sheet(vec2 p, vec2 lip, float y0, float y1, float late) {
	float d = p.y - y0 - (vnoise(vec2(p.x / (19.0 * uK), y0)) - 0.5) * 7.0 * uK;
	if (d < 0.0 || p.y > y1 + 2.0 * uK) return 0.0;
	float tau = sqrt(2.0 * d / uBody.w), e = uWork - late - tau, x = p.x / (60.0 * uK), u = (p.x - lip.x) / (lip.y - lip.x);
	float side = clamp(u * (1.0 - u) * 4.0, 0.0, 1.0);
	if (side <= 0.0) return 0.0;
	// (toward its ends it comes apart into single threads)
	float holes = smoothstep(0.95 - side, 1.35 - side, 0.55 * vnoise(vec2(x * 4.3 + y0, e * 0.3)) + 0.55 * vnoise(vec2(x * 13.0 + y0, e * 0.5)) + 0.25);
	return side * side * holes * (0.10 + 1.7 * silk(x * 1.6, e) + 1.3 * bolts(x, e, 2.6, 3.0)) * poured(e, vnoise(vec2(x * 4.0, 1.0))) * smoothstep(0.0, 7.0 * uK, d) * smoothstep(y1 + 2.0 * uK, y1 - 22.0 * uK, p.y);
}

void main() {
	vec2 p = vAt;
	vec3 light = vec3(0.0);
	float g = uBody.w, H = uFall.y - uFall.x, tF = dropTime(), dx = p.x - uBody.x, level = levelOf(p.y);
	// ── the great fall ──
	if (abs(dx) < uBody.z * 2.4 + 60.0 * uK && uGlow.x + float(uWork > uOn.x && uWork < uOn.y + 4.0) > 0.0) {
		float d = p.y - uFall.x - 26.0 * uK * dx * dx / (uBody.y * uBody.y), fall = 0.0, fire = 0.0;
		if (d > 0.0 && p.y < uFall.y + 3.0 * uK) {
			float q = min(1.0, d / H), tau = sqrt(2.0 * d / g), e = uWork - tau, a = (dx - sway(e, q)) / halfAt(q);
			if (abs(a) < 1.7) {
				float s = silk(a, e), torn = vnoise(vec2(a * 6.0 + 2.0, e * 1.5)) - 0.5;
				float edge = 1.0 - smoothstep(0.10, 1.15, abs(a) + 0.75 * torn * smoothstep(0.0, 0.5, q));
				// (one strand in the middle holds most of it, the others come and go beside it)
				float core = exp(-pow((a - 0.22 * (vnoise(vec2(e * 0.9, 21.0)) - 0.5)) / 0.36, 2.0));
				float body = edge * (0.62 * s * s + (0.12 + 0.55 * core + 0.75 * bolts(a, e, 2.3, 1.0)) * (0.12 + 0.75 * s));
				// up where it burns, flames run through it
				float burn = 1.0 - smoothstep(0.16, 0.44, q);
				float lick = vnoise(vec2(a * 2.6 + 0.8 * vnoise(vec2(a * 2.0, d / (40.0 * uK) + uTime * 1.9)), d / (62.0 * uK) + uTime * 1.6));
				body = mix(body, edge * (0.12 + 1.9 * lick * lick * lick + 0.45 * s) * mix(0.30, 1.0, smoothstep(0.0, 0.13, q)), 0.75 * burn) * mix(1.0, 0.45 + 0.55 * smoothstep(0.0, 0.13, q), uGlow.x);
				// (under the flames it has no edge of its own)
				fall = body * poured(e, vnoise(vec2(a * 5.0, 1.0))) * mix(1.0, smoothstep(0.0, 0.07, q + 0.05 * (lick - 0.6)), uGlow.x) * smoothstep(uFall.y + 3.0 * uK, uFall.y - 34.0 * uK, p.y);
			}
		}
		// ── the flames that stand on it ──
		float up = (uFall.x + 26.0 * uK - p.y) / uK;
		if (up > -40.0 && up < 175.0) {
			float hi = max(0.0, up), x = dx / uK;
			x += uBody.y / uK / 36.0 * ((vnoise(vec2(x / 46.0, up / 74.0 - uTime * 1.5)) - 0.5) * 0.62 * hi + (vnoise(vec2(x / 19.0 + 9.0, up / 31.0 - uTime * 2.3)) - 0.5) * 0.24 * hi);
			float n = 0.62 * vnoise(vec2(x / 15.0, up / 62.0 - uTime * 1.9)) + 0.38 * vnoise(vec2(x / 7.0 + 4.0, up / 29.0 - uTime * 3.1)), u = x * uK / uBody.y;
			// (three tongues that rise and sink each in its own time, and close to a point)
			for (int i = 0; i < 3; i++) {
				float k = float(i) - 1.0, breath = 0.5 + 0.5 * sin(uTime * (2.1 + 0.55 * k) + 2.1 * k + 1.1 * sin(uTime * 0.8 + k));
				float high = mix(84.0, 150.0, breath) * (1.0 - 0.22 * abs(k)), v = hi / high, half0 = 0.40 * pow(max(0.0, 1.0 - v), 0.85);
				float in0 = 1.0 - abs(u - (0.52 - 0.20 * v) * k) / max(half0, 1e-3);
				fire = max(fire, step(v, 1.0) * smoothstep(0.0, 0.75, in0 + 0.9 * (n - 0.5)) * mix(1.0, 0.45, v));
			}
			fire *= (0.10 + 2.0 * n * n) * smoothstep(-26.0, 30.0, up) * mix(1.0, 2.0, smoothstep(24.0, 80.0, up));
			fire *= uGlow.x * smoothstep(uOn.y + 0.35, uOn.y - 0.45, uWork + 0.005 * hi);
		}
		float D = fall + 1.1 * fire;
		light += inkAt(max(level, 7.0)) * burning(level) * (1.0 - exp(-D));
	}
	// ── the glow in the night's air, and what the fall throws up where it lands ──
	float lit = uGlow.x;
	if (lit > 0.001) {
		float far = abs(dx) / uK, within = smoothstep(uFall.x - 190.0 * uK, uFall.x + 60.0 * uK, p.y);
		light += vec3(0.9, 0.05, 0.025) * lit * (0.085 * exp(-far / 80.0) + 0.034 * exp(-far / 300.0)) * within * (p.y < uWater ? 1.0 : exp(-(p.y - uWater) / (30.0 * uK)));
	}
	float hit = poured(uWork - tF - 0.25, 0.5);
	hit = max(hit, smoothstep(uOn.x + tF, uOn.x + tF + 0.5, uWork) * (1.0 - smoothstep(uOn.y + tF, uOn.y + tF + 2.2, uWork)));
	float over = (uFall.y + 10.0 * uK - p.y) / uK, mx = (dx - 10.0 * uK) / uK;
	if (hit > 0.0 && over > -70.0 && over < 150.0 && abs(mx) < 260.0) {
		float puff = 0.6 * vnoise(vec2(mx / 42.0 - 0.3 * uTime, over / 30.0 - 0.62 * uTime)) + 0.4 * vnoise(vec2(mx / 17.0, over / 14.0 - 0.9 * uTime));
		float high = 40.0 * exp(-mx * mx / 5000.0) + 9.0;
		light += mix(inkAt(12.0), inkAt(26.0), exp(-mx * mx / 2200.0)) * hit * (0.07 + 0.55 * puff * puff) * exp(-mx * mx / 7400.0) * (over > 0.0 ? exp(-over / high) : exp(over / 22.0));
	}
	// ── over the two low steps ──
	if (p.y > uFall.y - 8.0 * uK && p.y < uPool.w) {
		float d1 = tF + REST, d2 = d1 + REST + sqrt(2.0 * (uFall.z - uFall.y) / g);
		light += inkAt(level) * (0.95 * (1.0 - exp(-0.8 * sheet(p, uLips.xy, uFall.y, uFall.z + 3.0 * uK, d1))) + 0.85 * (1.0 - exp(-0.8 * sheet(p, uLips.zw, uFall.z, uFall.w, d2))));
	}
	// ── the pool, and what goes over its rim into the night: all that comes in, but from hardly any height ──
	float mid = uBody.x, near = abs(p.x - mid) / (p.x < mid ? mid - uPool.x : uPool.y - mid), full = smoothstep(near - 0.02, near + 0.12, uOn.w * 1.15);
	if (full > 0.0 && p.y > uPool.z - 3.0 * uK && p.y < uWater + 5.0 * uK) {
		vec3 ash = inkAt(${LEVEL.room.toFixed(2)});
		float in1 = (p.y - uPool.z) / (uPool.w - uPool.z), x = p.x / uK;
		if (in1 < 1.0) {
			float lie = vnoise(vec2(x / 130.0 + uTime * 0.05, in1 * 5.0 - uTime * 0.12)) * 0.6 + vnoise(vec2(x / 38.0 - uTime * 0.10, in1 * 11.0)) * 0.4;
			float r = 0.6 * exp(-pow((p.x - mid) / (125.0 * uK), 2.0));
			light += (ash * mix(0.22, 1.15, smoothstep(0.25, 0.8, lie)) * mix(1.0, 0.6, near) * mix(0.25, 1.0, in1 * in1) + vec3(0.50, 0.05, 0.02) * r * uGlow.x * (0.3 + lie)) * full * smoothstep(0.0, 0.30, in1);
		}
		float d = p.y - uPool.w;
		if (d > -1.5 * uK) {
			float tau = sqrt(2.0 * max(d, 0.0) / g), e = uWork - tau, h = uWater - uPool.w, s = silk(x / 60.0, e);
			float gone = 0.8 * uGlow.z * exp(-pow((p.x - nextUp(p.x)) / (uWire.y * 2.4), 2.0));
			light += inkAt(5.0) * full * (0.16 + 0.55 * s + 0.35 * vnoise(vec2(x / 5.0, e * 1.6))) * mix(0.3, 1.0, smoothstep(0.25, 0.75, vnoise(vec2(x / 74.0, e * 0.2)))) * mix(1.0, 0.30, d / h) * 0.7 * smoothstep(uWater + 4.0 * uK, uWater - 3.0 * uK, p.y) * (1.0 - gone);
			// (the rim catches what light there is)
			light += ash * full * 0.5 * exp(-pow(d / (1.3 * uK), 2.0));
		}
	}
	// ── the thread ──
	float wy = uWater - 100.0 * uUnit, down = p.y - wy, tx = (p.x - uWire.x) / uK;
	if (uWork > uOn.z && down > -4.0 && p.y < uPool.w && abs(tx) < 90.0) {
		float tau = sqrt(2.0 * max(down, 0.0) / g), e = uWork - tau, q = tau / tF, a = (p.x - uWire.x - 1.1 * sway(e + 40.0, q)) / (uWire.y * mix(0.7, 1.6, q) * mix(0.16, 1.0, smoothstep(0.0, 0.34, q)));
		float s = silk(a * 0.45 + 5.0, e), is = smoothstep(uOn.z, uOn.z + 0.08, e - 0.05 * vnoise(vec2(a * 4.0, 1.0)));
		light += inkAt(level) * is * smoothstep(-4.0, 14.0, down / uK) * (1.0 - exp(-1.6 * (1.0 - smoothstep(0.1, 1.15, abs(a) + 0.5 * (vnoise(vec2(a * 2.0, e * 3.4)) - 0.4) * q)) * (0.06 + 0.5 * exp(-7.0 * a * a) + 0.7 * s * s + 2.1 * bolts(0.6 * a, e * 2.1, 0.8, 5.0))));
	}
	if (uGlow.y > 0.0) light += vec3(0.9, 0.05, 0.025) * uGlow.y * 0.055 * exp(-abs(tx) / 34.0) * smoothstep(-90.0, 40.0, down / uK) * smoothstep(uWork - uOn.z, uWork - uOn.z - 0.35, sqrt(2.0 * max(down, 0.0) / g)) * smoothstep(uWater + 20.0 * uK, uPool.w - 20.0 * uK, p.y);
	// ── and what falls upward: it leaves the lake at rest, gathers speed, and goes in over the rim ──
	if (uGlow.z > 0.0 && p.y > uPool.z) {
		float c = nextUp(p.x), h = uLift.z - uPool.w, up = uLift.z - p.y, off = (p.x - c) / uK;
		if (up > 0.0 && abs(off) < 60.0) {
			float q = min(1.0, up / h), e = uWork - sqrt(2.0 * up / g) + c, a = (p.x - c) / (uWire.y * (1.15 + 2.6 * pow(1.0 - q, 3.0)));
			light += 1.5 * mix(vec3(0.27, 0.43, 0.68), vec3(0.62, 0.45, 0.46), q) * uGlow.z * (1.0 - smoothstep(0.1, 1.05, abs(a))) * (1.0 - exp(-(0.15 + 1.2 * silk(a * 0.7 + 2.0, e) + 1.2 * bolts(a, e, 1.2, 9.0)))) * smoothstep(0.0, 0.7, q) * smoothstep(uPool.z, uPool.w, p.y);
		}
		// (the lake draws together under it)
		float r = length(vec2(off / 54.0, up / 9.0));
		if (r < 1.0) light += vec3(0.19, 0.29, 0.44) * uGlow.z * (1.0 - r) * (0.25 + pow(0.5 + 0.5 * sin(r * 17.0 + uWork * 5.0), 2.0)) * smoothstep(0.02, 0.25, r) * (0.5 + vnoise(p / (4.0 * uK)));
	}
	float nav = 1.0 - smoothstep(uNav, uNav + 48.0, p.y);
	// (a grain, so that the faint glow has no edges)
	light *= 0.86 + 0.28 * hash(floor(p * 2.0) + 0.5);
	light *= (1.0 - 0.8 * nav) * quiet(p) * calm(p) * uAlpha * uGlow.w;
	if (max(light.r, light.b) < 0.0015) discard;
	o = vec4(light, 0.0);
}
`;

/** Dots that are found from their number alone. */
export const dropVert = /* glsl */ `#version 300 es
precision highp float;
uniform float uKind;       // 0 the great fall · 1 sparks over the fire · 2 spray · 3 the pool · 4 the lake · 5 the thread · 6 up from outside · 7 stars · 8 embers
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
	float al = 1.0, size = uDot, soft = 0.0, lev, bright = 1.0;
	vec3 col;
	if (uKind < 0.5) {
		float tF = dropTime(), tau = fract(uWork / tF - r3) * tF, e = uWork - tau, q = tau * tau / (tF * tF), l = fract(r3 * 91.7), loose = l * l * l;
		// (most of it in the middle; some comes loose as it falls)
		float a = (r1 + r2 - 1.0) * 1.12;
		p = vec2(uBody.x + a * halfAt(q) + sway(e, q), uFall.x + q * (uFall.y - uFall.x)) + vec2(r4 - 0.5, fract(r4 * 57.0) - 0.5) * (2.0 + 96.0 * loose * q) * uK * vec2(1.0, 0.7);
		lev = levelOf(p.y);
		// (where it is slow it lies dense: each part of the water gives as much light on its way as any other)
		al = 0.34 * mix(0.55, 1.0, burning(lev)) * tau / tF * poured(e, r2) * (0.08 + 1.3 * bolts(a, e, 2.3, 1.0)) * mix(1.0, 4.5, loose * q);
		size *= mix(0.5, 0.95, fract(r3 * 37.3));
		col = inkAt(lev);
	} else if (uKind < 1.5) {
		float life = mix(0.9, 2.6, r2), turn = uWork / life - r3, s = fract(turn), e = (floor(turn) + r3) * life, t = s * life, a = r1 + r4 - 1.0;
		p = vec2(uBody.x + (a * uBody.y * 1.1 / uK + (vnoise(vec2(t * 1.6 + r1 * 40.0, e)) - 0.5) * 110.0 * s + 16.0 * s) * uK, uFall.x + (24.0 * r4 - (50.0 + 90.0 * r2) * t * (1.0 - 0.28 * s)) * uK);
		al = poured(e, 0.0) * smoothstep(0.0, 0.1, s) * pow(1.0 - s, 1.4) * 0.9;
		size *= mix(0.45, 0.8, fract(r1 * 31.0));
		col = inkAt(104.0);
	} else if (uKind < 2.5) {
		// spray: a tenth of the heat goes off with it
		float life = mix(1.6, 4.6, r2 * r2), turn = uWork / life - r3, s = fract(turn), e = (floor(turn) + r3) * life, t = s * life, a = r1 + fract(r1 * 57.7) - 1.0;
		float up = mix(6.0, 92.0, fract(r2 * 77.1) * fract(r1 * 13.7)), puff = vnoise(vec2(e * 1.3, 5.0));
		p = vec2(uBody.x + a * uBody.z * 1.1 + (a * 66.0 * (1.0 - exp(-1.4 * t)) + 7.0 * t * t + (vnoise(vec2(t * 0.8 + r1 * 9.0, e)) - 0.5) * 50.0 * s) * uK, uFall.y + (4.0 - up * (1.0 - exp(-1.5 * t)) * (0.6 + 0.9 * puff) + 5.0 * t * t + (r4 - 0.5) * 8.0) * uK);
		lev = max(levelOf(p.y), 7.0);
		al = poured(e - dropTime(), 0.0) * smoothstep(0.0, 0.06, s) * pow(1.0 - s, 1.7) * mix(0.06, 0.34, puff);
		size *= mix(0.5, 0.95, r1);
		col = inkAt(min(lev, 40.0));
	} else if (uKind < 3.5) {
		// the pool: rings run out over it from where the water comes in, and lie the flatter the further they are
		float x = mix(uPool.x, uPool.y, r1), d = r2, mid = uBody.x + 10.0 * uK, near = abs(x - mid) / (x < mid ? mid - uPool.x : uPool.y - mid);
		float dx = (x - mid) / (120.0 * uK), dy = (d - 0.4) * 1.7, r = sqrt(dx * dx + dy * dy);
		float ring = 0.5 + 0.5 * sin(r * 9.0 - uWork * 4.2 + 1.4 * vnoise(vec2(x / (60.0 * uK), uTime * 0.3))), rows = vnoise(vec2(x / (90.0 * uK), d * 4.0 + uTime * 0.15));
		al = smoothstep(near - 0.02, near + 0.10, uOn.w * 1.12) * mix(0.10, 1.0, pow(mix(rows, ring, exp(-r * 0.5)), 1.6)) * mix(0.10, 0.30, d);
		p = vec2(x, mix(uPool.z, uPool.w, d));
		col = inkAt(${LEVEL.room.toFixed(2)}) * 1.2 + vec3(0.55, 0.05, 0.02) * uGlow.x * exp(-dx * dx * 1.6) * (0.4 + 0.6 * ring);
		size *= mix(0.5, 0.85, d) * mix(0.7, 1.1, r3);
	} else if (uKind < 4.5) {
		// the lake: the night's own cold water
		float s = pow(r2, 1.6), y = uWater + s * (uRes.y - uWater);
		p = rippled(vec2(r1 * uRes.x, y), r3, bright);
		float k = loom(p.y, r3, soft);
		if (r4 > 1.2 / k) { cull(); return; }
		size *= k * 0.9;
		// (the fire's light lies on it)
		float dx = (p.x - uBody.x) / ((70.0 + 150.0 * s) * uK);
		col = vec3(0.085, 0.105, 0.14) + vec3(0.62, 0.055, 0.02) * uGlow.x * exp(-dx * dx) * (1.0 - 0.6 * s);
		al = 0.42 * bright * uGlow.w * mix(1.0, 0.28, smoothstep(1.0, 3.0, k)) * smoothstep(0.0, 26.0 * uK, y - uWater + 3.0 * uK);
	} else if (uKind < 5.5) {
		float tF = dropTime() * sqrt((uFall.w - uWater + 100.0 * uUnit) / (uFall.y - uFall.x)), tau = fract(uWork / tF - r3) * tF, e = uWork - tau, q = tau / tF;
		p = vec2(uWire.x + (r1 + r2 - 1.0) * uWire.y * 1.3 + 0.8 * sway(e + 40.0, q), uWater - 100.0 * uUnit + 0.5 * uBody.w * tau * tau);
		lev = levelOf(p.y);
		al = smoothstep(uOn.z, uOn.z + 0.08, e) * 0.4 * q;
		size *= mix(0.5, 0.9, r4);
		col = inkAt(lev);
	} else if (uKind < 6.5) {
		float h = uLift.z - uPool.w, t = sqrt(2.0 * h / uBody.w), s = fract(uWork / t - r3), a = r1 + r2 - 1.0;
		p = vec2(uLift.x + uLift.y * floor(r4 * UP) + a * uWire.y * mix(3.4, 1.3, s), uLift.z - h * s * s);
		al = 0.7 * uGlow.z * smoothstep(0.0, 0.3, s);
		col = mix(vec3(0.34, 0.52, 0.80), vec3(0.62, 0.46, 0.47), s * s);
		size *= mix(0.5, 0.9, r4);
	} else if (uKind > 7.5) {
		// what is lost on the way: embers come off all along the great fall, and go out in the night beside it
		float life = mix(1.1, 2.6, r2 * r2), turn = uWork / life - r3, s = fract(turn), e = (floor(turn) + r3) * life, t = s * life;
		float q = pow(r4, 0.8), side = r1 < 0.5 ? -1.0 : 1.0, own1 = fract(r1 * 57.7), tau = sqrt(q) * dropTime(), v = uBody.w * tau;
		float off = side * (0.55 + 0.45 * own1) * halfAt(q) + sway(e, q);
		p = vec2(uBody.x + off + side * (10.0 + 128.0 * own1 * own1) * (1.0 - exp(-1.1 * t)) * uK + (vnoise(vec2(t * 0.9 + r1 * 40.0, e)) - 0.5) * 46.0 * s * uK, uFall.x + q * (uFall.y - uFall.x) + v * 0.30 * (1.0 - exp(-2.4 * t)) - 13.0 * t * t * uK);
		al = 1.15 * poured(e - tau, r2) * smoothstep(0.0, 0.07, s) * pow(1.0 - s, 1.35) * (0.55 + 0.45 * sin(uTime * (3.0 + 5.0 * r3) + r2 * 40.0));
		size *= mix(0.55, 1.15, fract(r3 * 91.0)) * mix(1.0, 0.6, s);
		col = mix(inkAt(104.0) + vec3(0.0, 0.16, 0.03), inkAt(48.0), smoothstep(0.0, 0.8, s));
	} else {
		p = vec2(r1 * uRes.x, 40.0 + r2 * (uWater - 70.0));
		// (none before a building)
		if ((p.x > uHouse.x - 4.0 && p.x < uHouse.x + uHouse.z + 4.0 && p.y > uHouse.y + 0.05 * uHouse.w) || p.y > uPool.z - 0.62 * uHouse.w) { cull(); return; }
		col = vec3(0.62, 0.70, 0.86) * (0.25 + 0.75 * r4 * r4);
		al = uGlow.w * (0.7 + 0.3 * sin(uTime * (0.5 + r3 * 1.4) + r3 * 90.0)) * (1.0 - 0.8 * p.y / uWater);
		size *= 0.5 + 0.5 * r4;
	}
	if (uMirror > 0.5 && uKind != 4.0) {
		float up = uWater - p.y;
		if (up < 0.0) { cull(); return; }
		p = rippled(mirrored(p, 0.6), r4, bright);
		float k = loom(p.y, r3, soft);
		if (fract(r3 * 17.3) > 1.25 / k) { cull(); return; }
		size *= k;
		al *= 0.62 * bright * exp(-up / (420.0 * uK)) * mix(1.0, 0.3, smoothstep(1.0, 3.0, k));
	}
	if (al <= 0.004) { cull(); return; }
	finish(p, size, soft, col, al * uAlpha * quiet(p), 1.0);
}
`;

/** The building by the pool: its front as dots, each read from the picture of the facade. It has no light of its own:
 *  the fire falls on it, and as the pool fills its windows take on the warmth of the room. */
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
	float aside = (p.x - uBody.x) / (330.0 * uK), wash = uGlow.x / (1.0 + aside * aside * 1.6);
	vec3 col;
	float al, lum;
	if (glass) {
		// (every room as the photograph has the lit ones, whatever it was that evening)
		vec2 of = low ? vec2(3.0, 6.0) : mod(c + r, 3.0) < 0.5 ? vec2(3.0, 0.0) : mod(c + r, 3.0) < 1.5 ? vec2(0.0, 2.0) : vec2(5.0, 2.0);
		vec2 at = low ? vec2(${face.x0} + of.x * ${face.dx} + (g.x - 0.5) * ${face.low.ww}, ${face.low.y} + (g.y - 0.5) * ${face.low.h}) : vec2(${face.x0} + of.x * ${face.dx} + (g.x - 0.5) * ${face.ww}, ${face.y0} + of.y * ${face.dy} + (g.y - 0.5) * ${face.wh});
		lum = lumOf(textureLod(uFace, at, 0.0).rgb);
		float own = hash(vec2(c * 3.1, r * 5.7)), warm = smoothstep(0.0, 0.45, uOn.w * 1.45 - (6.0 - r) * 0.09 - 0.35 * own - 0.05 * c);
		col = mix(vec3(0.12, 0.15, 0.19), inkAt(${LEVEL.room.toFixed(1)}) * vec3(3.3, 2.0, 1.75), warm) * (0.30 + 0.95 * lum) * mix(mix(0.5, 1.1, own), mix(0.62, 1.2, own), warm);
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
	finish(p, dot, soft, col, al * uCut.z * uGlow.w * uAlpha * quiet(p), 1.0);
}
`;
