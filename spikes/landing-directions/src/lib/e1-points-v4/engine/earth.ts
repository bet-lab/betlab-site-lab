// The fourth place: a summer kept in the ground.
//
// Four houses stand round a lawn. The view goes down to the grass, the lawn sinks away, and the earth under it lies open.
// All summer the sun rains on the roofs; its warmth runs from the foot of every house into one bundle of boreholes, and in
// the dark a second sun grows, from its middle outward, right under the first. In autumn, when the one in the sky is low and
// pale, the one in the ground is at its largest. Then it snows. The light climbs back up the same strings into the houses,
// floor by floor, and the sun in the ground draws in from its rim, but it lasts until spring.
//
// The year is a number: how many months have gone by since the first of April. Where the sun stands, how much it rains or
// snows, how white the roofs are, how warm the ground, which windows are lit: all of it follows from that month alone, so a
// reader who takes the year in hand moves everything at once. The warmth of the ground is computed (store.ts); its colour
// says one thing only, how hot it is, and the water in the pipes keeps to the same one.
import { EYE, LENS_K, mulberry32, type Grid } from './cloud.js';
import { mix, smooth, smoother } from './ease.js';
import type { Kind } from './places.js';
import { common, wind } from './shaders.js';
import { ACROSS, COVER, DEEP, DEPTH, FIELD, GAP, POWER, RANGE, RINGS, SNAPS, STEP, WATER } from './store.js';
import { water } from './water.js';

const GROUND = -EYE;
/** how high the eye stands over the ground once it has gone down to it */
const LOW = 0.022;
/** a metre, in the measure of the photograph (its houses have three storeys and stand 13.5 m high) */
const METRE = 0.08;
/** the rim of the store (m) */
const RIM = GAP * (RINGS + 0.5);
/** pieces a pipe is drawn in */
export const PIPE = 40;

// ── the clock of the place (s), and the year (months since the first of April) ────────────────────────────────────

export const BEAT = {
	/** the view goes down to the ground */
	down: [0.1, 1.75],
	/** the year sets out in spring, is in the middle of September, in the middle of October, and in the middle of January, where it stays */
	spring: 1.15,
	full: 5,
	turn: 6.4,
	winter: 9.6
} as const;
/** the middle of July, whose sun is used later; the month the place comes to rest in; the one it stays in where it only opens a page */
export const JULY = 3.5, JANUARY = 9.5, SEPTEMBER = 5.62;
const START = 0.35;

/** how far the year has come. It goes by quickly in summer, dwells where both suns are there, and slows down into January */
export function monthAt(t: number): number {
	const { spring, full, turn, winter } = BEAT;
	if (t <= spring) return START;
	if (t >= winter) return JANUARY;
	const at = [spring, full, turn, winter], m = [START, 5.35, 6.55, JANUARY], v = [0, 0.62, 1.05, 0];
	const i = t < full ? 0 : t < turn ? 1 : 2, d = at[i + 1] - at[i], s = (t - at[i]) / d, r = 1 - s;
	return (1 + 2 * s) * r * r * m[i] + s * r * r * d * v[i] + s * s * (3 - 2 * s) * m[i + 1] - s * s * r * d * v[i + 1];
}

/** the snapshots of the store (from the first of May) on either side of a month, and how far it is between them */
const snap = (m: number): [number, number, number] => {
	const s = ((m - 1) * 2 + 2 * SNAPS) % SNAPS, i = Math.floor(s) % SNAPS;
	return [i, (i + 1) % SNAPS, s - Math.floor(s)];
};
const bytes = Uint8Array.from(atob(FIELD), (c) => c.charCodeAt(0));
const degrees = (b: number) => RANGE[0] + (b / 255) * (RANGE[1] - RANGE[0]);
/** the ground in the middle of the store, half way down (°C) */
export function coreAt(m: number): number {
	const [a, b, f] = snap(m), deep = (COVER + DEPTH / 2) / STEP[1], j = Math.floor(deep), g = deep - j;
	const of = (s: number) => mix(bytes[(s * DEEP + j) * ACROSS], bytes[(s * DEEP + j + 1) * ACROSS], g);
	return degrees(mix(of(a), of(b), f));
}
/** heat that goes into the store (kW; less than 0: that comes out of it) */
export const powerAt = (m: number) => {
	const [a, b, f] = snap(m);
	return mix(POWER[a], POWER[b], f);
};

/** The field, finer: a smooth surface through its points, for the picture to be read from. 0…1 of RANGE, r · depth · snapshot. */
export const FINE = [64, 72] as const;
export function fineField(): Float32Array {
	const [w, h] = FINE, out = new Float32Array(w * h * SNAPS);
	const cubic = (p: number[], t: number) => p[1] + 0.5 * t * (p[2] - p[0] + t * (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3] + t * (3 * (p[1] - p[2]) + p[3] - p[0])));
	for (let s = 0; s < SNAPS; s++) {
		const at = (i: number, j: number) => bytes[(s * DEEP + Math.min(DEEP - 1, Math.max(0, j))) * ACROSS + Math.min(ACROSS - 1, Math.abs(i))] / 255;
		for (let y = 0; y < h; y++)
			for (let x = 0; x < w; x++) {
				const u = (x / (w - 1)) * (ACROSS - 1), v = (y / (h - 1)) * (DEEP - 1), i = Math.floor(u), j = Math.floor(v);
				out[(s * h + y) * w + x] = cubic([-1, 0, 1, 2].map((b) => cubic([-1, 0, 1, 2].map((a) => at(i + a, j + b)), u - i)), v - j);
			}
	}
	return out;
}

// ── what is there ─────────────────────────────────────────────────────────────────────────────────────────────────

export type Earth = {
	/** the foot of each house, from one end to the other: x, z · x, z */
	feet: [number, number, number, number][];
	/** the roofs on the plate, corner by corner (u, v) */
	roofs: [number, number][][];
};
export type EarthData = {
	/** the dots. In the ground: across, down, toward the back (m) · on the grass and the roofs: x, y, z · rank (0…1) */
	pos: Float32Array;
	/** how bright, how large, its own time · what it is (0 the ground, 1 the grass, 2 a roof, 3 the sun) */
	own: Float32Array;
	count: number;
	/** the pipes. A leg of a borehole: across, toward the back (m), its ring, 0 down or 1 up · from a house: x, z of its foot, which one, 2 or 3 */
	pipes: Float32Array;
	many: number;
	/** where a drop of sun or a flake comes down: x, y, z · 1 on a roof */
	falls: Float32Array;
	drops: number;
};

/** `dots`: dots of the ground. */
export function buildEarth(e: Earth, plate: { aspect: number; horizon: number }, depth: Grid, dots: number, seed: number): EarthData {
	const rand = mulberry32(seed), pos: number[] = [], own: number[] = [];
	const put = (x: number, y: number, z: number, bright: number, size: number, what: number) => {
		pos.push(x, y, z, rand());
		own.push(bright, size, rand(), what);
	};
	// the ground: as many dots on every part of the view, each somewhere between the front of the store and its back
	// (fewer where nothing ever gets warm)
	const wide = 24, all = 48, deep = 28, side = Math.sqrt((2 * wide * deep) / dots);
	for (let y = side / 2; y < deep; y += side)
		for (let x = -all + side / 2; x < all; x += side) {
			if (rand() > mix(1, 0.4, smooth(0.7 * wide, 1.4 * wide, Math.abs(x)))) continue;
			const s = rand();
			put(x + (rand() - 0.5) * side, y + (rand() - 0.5) * side, (rand() * 2 - 1) * RIM, 0.35 + 1.3 * s * s, 0.62 + 0.5 * rand(), 0);
		}
	for (let i = 0; i < dots * 0.12; i++) {
		const z = 1.3 + 5 * rand();
		put((rand() * 2 - 1) * (0.62 * z + 0.3), GROUND + 0.002 + 0.005 * rand(), z, 0.4 + 0.6 * rand(), 0.6 + 0.4 * rand(), 1);
	}
	const zOf = (u: number, v: number) => {
		const o = (Math.min(depth.h - 1, Math.floor(v * depth.h)) * depth.w + Math.min(depth.w - 1, Math.max(0, Math.floor(u * depth.w)))) * 4;
		return Math.min(13, 0.5 / Math.max((depth.data[o] * 256 + depth.data[o + 1]) / 65535, 1e-4));
	};
	const falls: number[] = [];
	for (const r of e.roofs)
		for (let i = 0; i < dots * 0.05; i++) {
			const s = rand(), t = rand(), at = (k: 0 | 1) => (r[0][k] * (1 - s) + r[1][k] * s) * (1 - t) + (r[3][k] * (1 - s) + r[2][k] * s) * t, u = at(0), v = at(1), z = zOf(u, v);
			if (z > 9) continue;
			const p = [(u - 0.5) * plate.aspect * LENS_K * z, -(v - plate.horizon) * LENS_K * z, z];
			put(p[0], p[1], p[2], 0.5 + 0.5 * rand(), 0.66 + 0.4 * rand(), 2);
			if (i % 6 === 0) falls.push(...p, 1);
		}
	// what does not come down on a roof comes down on the lawn
	for (let i = falls.length / 4; i > 0; i--) {
		const z = 1.2 + 4.6 * rand();
		falls.push((rand() * 2 - 1) * (0.55 * z + 0.4), GROUND, z, 0);
	}
	// (mixed, for a share of them to be a share of every part)
	const order = Array.from({ length: falls.length / 4 }, (_, i) => i);
	for (let i = order.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[order[i], order[j]] = [order[j], order[i]];
	}
	// the sun: a disc of dots, evenly spread
	const disc = 620;
	for (let i = 0; i < disc; i++) {
		const r = Math.sqrt((i + 0.5) / disc), a = i * 2.399963;
		put(r * Math.cos(a), r * Math.sin(a), 0, 1, 1, 3);
	}

	// Five rings round the first borehole, in the pattern of a honeycomb. Seen from the lawn they stand in line behind one
	// another, and the strings of a row are as far apart as those of the next
	const pipes: number[] = [];
	for (let i = -RINGS; i <= RINGS; i++)
		for (let j = -RINGS; j <= RINGS; j++) {
			const ring = Math.max(Math.abs(i), Math.abs(j), Math.abs(i + j));
			if (ring <= RINGS) for (const leg of [0, 1]) pipes.push(GAP * (i + j / 2), GAP * j * Math.sqrt(0.75), ring, leg);
		}
	// from the foot of every house, there and back
	for (const [n, [ax, az, bx, bz]] of e.feet.entries()) {
		// (the outer houses stand along the view: their far end is the nearer to the store)
		const t = n === 0 || n === e.feet.length - 1 ? 0.86 : 0.5;
		for (const leg of [2, 3]) pipes.push(ax + (bx - ax) * t, az + (bz - az) * t, n, leg);
	}
	return { pos: Float32Array.from(pos), own: Float32Array.from(own), count: pos.length / 4, pipes: Float32Array.from(pipes), many: pipes.length / 4, falls: Float32Array.from(order.flatMap((i) => falls.slice(i * 4, i * 4 + 4))), drops: order.length };
}

// ── where it stands on a view, and how far it is ──────────────────────────────────────────────────────────────────

export type Lay = {
	w: number;
	h: number;
	/** the lens that shows the whole (CSS px) */
	f: number;
	shift: [number, number];
	/** how far off the store lies */
	z: number;
	/** x of its middle, y of the ground over it (px of the view), px for a metre there */
	x: number;
	y: number;
	px: number;
	/** the sun: y in the height of summer and in midwinter, its radius (px) */
	sun: [number, number, number];
	/** how many of the ground's dots it takes (0…1) */
	even: number;
	/** how much of the strings shows (0…1): close together they would make a grating of the light */
	strings: number;
	/** the view's size against the one the numbers were set for */
	k: number;
};

/** The houses stand on the line of the ground in the upper part of the view, the store fills the lower (`page`: the head of
 *  the topic's own page, where the words run right across under it). */
export function layOf(w: number, h: number, kind: Kind, page = false): Lay {
	const door = kind === 'door', phone = kind === 'phone', low = page && kind === 'wide', head = door ? 0 : phone ? 56 : 64;
	const f = door ? Math.min(2.05 * w, 1.36 * h) : Math.max(0.99 * w, Math.min(phone ? 1.86 * w : 2.02 * w, 1.77 * h));
	// (a roof's top stands about a sixth of the focal length over the ground's line)
	const line = door ? 0.42 * h : head + 0.172 * f + (phone ? 0.125 * h : low ? 0.02 * h : Math.min(56, 0.064 * h));
	// (on an upright view its width is what counts: there is writing on either side)
	const room = h * (door ? 1 : phone ? 0.655 : low ? 0.725 : 0.968) - line, tall = LOW + (COVER + DEPTH) * METRE, z = Math.max(4.6, (f * tall) / room, door || phone ? 0 : (f * METRE) / (0.0186 * w));
	const px = (f * METRE) / z, top = line - 0.144 * f, k = Math.min(1.2, Math.max(0.5, px / 21));
	return { w, h, f, shift: [0, line - h / 2], z, x: w / 2, y: line + (f * LOW) / z, px, sun: [mix(head, top, door ? 0.42 : phone ? 0.62 : 0.44), top + 0.032 * f, (door ? 15 : phone ? 19 : 27) * (door || phone ? 1 : k)], even: low ? Math.min(1, (px / 16.5) ** 2) : 1, strings: door ? 0.3 : phone ? 0.65 : 1, k };
}
/** y of a depth under the lawn (m) */
export const yOf = (l: Lay, metres: number) => l.y + metres * l.px;

/** how much of a temperature shows (glowAt, below) */
const glow = (c: number) => Math.min(1.05, Math.max(0.01, (c - 19) / 40)) ** 2.25;

export type EarthState = {
	clock: number;
	/** the month the year has come to; the one the reader has asked for */
	now: number;
	asked?: number;
	lay: Lay;
	/** how far the view has gone down (0…1), how far the ground has opened, where the eye stands then */
	down: number;
	open: number;
	cam: [number, number, number];
	/** which snapshot of the store it is */
	snap: number;
	/** heat on its way: 1 all it can be, down into the ground, -1 up out of it */
	flow: number;
	/** the water as it comes to each ring, and as it leaves (°C) */
	water: number[];
	/** the sun in the sky: how high in the year (0…1), its light */
	sun: [number, number];
	/** how much of the sun comes down, how much snow, how much of it lies */
	rain: number;
	snow: number;
	cover: number;
	/** in the dark of the year the eye opens, for the ground to be seen in its colours as it cools */
	eye: number;
	/** the windows: how bright over the front of the warmth, and under it · y of that front */
	hearth: [number, number, number];
};

/** `stays`: it only opens a page, and stays in the month of the two suns */
export function earthAt(was: EarthState | undefined, t: number, stays: boolean, kind: Kind, w: number, h: number, cam: [number, number, number]): EarthState {
	const own = stays ? Math.min(monthAt(t), SEPTEMBER) : monthAt(t), dt = was ? t - was.clock : 0;
	// (the place has started over or runs back: what the reader asked for went with it)
	const asked = !was || dt < -0.02 ? undefined : was.asked, goal = asked ?? own;
	const now = asked === undefined || !was ? goal : was.now + (goal - was.now) * (1 - Math.exp(-Math.max(0, dt) / 0.12));
	const down = smoother(BEAT.down[0], BEAT.down[1], t), sway = 0.045 * Math.sin((t * 2 * Math.PI) / 23) * down;
	const lay = was?.lay.w === w && was.lay.h === h ? was.lay : layOf(w, h, kind, stays);
	const high = 0.5 + 0.5 * Math.cos((2 * Math.PI * (now - 2.7)) / 12), [a, b, f] = snap(now), kw = powerAt(now);
	const cold = smooth(7, 7.9, now) * (1 - smooth(10.7, 11.7, now)), warm = smooth(6.9, 9.15, now), late = 1 - smooth(10.9, 12, now);
	const open = smooth(0.4, 0.94, down);
	// (the same object from frame to frame: what is written into the place puts the month asked for on it)
	return Object.assign(was ?? {}, {
		clock: t,
		now,
		asked,
		lay,
		down,
		open,
		cam: [cam[0] + sway, cam[1] + (GROUND + LOW - cam[1]) * down, cam[2] * (1 - down)],
		snap: a + f,
		flow: Math.sign(kw) * smooth(1, 34, Math.abs(kw)),
		water: WATER[a].map((x, i) => mix(x, WATER[b][i], f)),
		// (in the snow only a pale patch of the sky is left of it)
		sun: [high, open * mix(0.34, 1, smooth(0.02, 0.62, high)) * (1 - 0.86 * cold)],
		rain: open * smooth(0.12, 0.8, high),
		snow: open * cold,
		cover: open * smooth(7.5, 8.9, now) * (1 - smooth(10.5, 11.6, now)),
		eye: mix(Math.min(2.4, Math.max(1, 0.9 / glow(coreAt(now)))), 1, smooth(0.05, 0.5, high)),
		// (in summer a few lamps are on; in winter the warmth comes up from the ground, floor by floor)
		hearth: [mix(1, 0.2, smooth(0.3, 1.5, t)), mix(1, 0.2 + 0.86 * smooth(6.8, 7.3, now) * mix(0.3, 1, late), smooth(0.3, 1.5, t)), mix(-0.36, 1.5, warm * late)]
	} satisfies EarthState);
}

// ── the shaders ───────────────────────────────────────────────────────────────────────────────────────────────────

const lit = /* glsl */ `
uniform highp sampler3D uField;   // the warmth of the ground: outward, down, through the year (0…1 of ${RANGE[0]}…${RANGE[1]} °C)
uniform float uSnap;
uniform float uOpen;              // how far the ground has opened
uniform vec4 uStore;              // how far off it lies · x of its middle, y of the ground over it (px), px for a metre
uniform vec4 uSun;                // x, y, radius (px) · its light
uniform float uEye;               // how far the eye has opened
uniform vec4 uWeather;            // sun that comes down · snow · how much of it lies · how high the sun stands in the year
const float GROUND = ${GROUND};
const float RIM = ${RIM.toFixed(2)}, DEPTH = ${DEPTH.toFixed(1)}, COVER = ${COVER.toFixed(1)};
// °C at so many metres outward and down
float warmth(float r, float d) {
	vec2 at = vec2(min(r / ${((ACROSS - 1) * STEP[0]).toFixed(1)}, 1.0), clamp(d / ${((DEEP - 1) * STEP[1]).toFixed(1)}, 0.0, 1.0));
	vec3 size = vec3(textureSize(uField, 0));
	float t = texture(uField, vec3((at * (size.xy - 1.0) + 0.5) / size.xy, (uSnap + 0.5) / size.z)).r;
	return mix(${RANGE[0].toFixed(1)}, ${RANGE[1].toFixed(1)}, t);
}
// One colour for one temperature, in the ground and in the water: dark brown, russet, amber, nearly white
vec3 inkAt(float c) {
	float t = clamp((c - 14.0) / 45.0, 0.0, 1.0);
	vec3 a = mix(vec3(0.17, 0.085, 0.045), vec3(0.62, 0.235, 0.075), smoothstep(0.0, 0.42, t));
	a = mix(a, vec3(1.0, 0.56, 0.17), smoothstep(0.32, 0.76, t));
	return mix(a, vec3(1.0, 0.82, 0.50), smoothstep(0.74, 1.0, t));
}
// and how much of it shows
float glowAt(float c) { return pow(clamp((c - 19.0) / 40.0, 0.0, 1.05), 2.25); }
`;

/** The light itself, in one sheet: the glow of both suns. */
export const glowFrag = /* glsl */ `#version 300 es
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
${lit}
in vec2 vAt;
out vec4 o;
void main() {
	vec2 p = vAt, m = (p - uStore.yz) / uStore.w;
	vec3 light = vec3(0.0);
	if (m.y > 0.0) {
		// the ground's own warmth
		float c = warmth(length(vec2(m.x, 2.5)), m.y);
		light += inkAt(c) * glowAt(c) * uEye * 0.36 * uOpen * smoothstep(0.0, 4.5, m.y);
		// (and its light in the dark round it, as the other one has it in the air)
		float core = warmth(2.5, COVER + 0.5 * DEPTH), far = max(length(vec2(m.x, m.y - COVER - 0.5 * DEPTH)) / RIM - 0.8, 0.0);
		light += vec3(1.0, 0.44, 0.14) * glowAt(core) * uEye * (0.13 * exp(-far * 3.2) + 0.05 * exp(-far * 1.1)) * uOpen * smoothstep(0.0, 6.0, m.y);
	}
	// the sun, and the air round it
	float r = length((p - uSun.xy) / uSun.z), up = 1.0 - smoothstep(-0.5, 0.6, m.y), off = max(r - 1.0, 0.0);
	vec3 tone = mix(vec3(0.98, 0.80, 0.56), vec3(1.0, 0.70, 0.32), smoothstep(0.05, 0.5, uWeather.w));
	// (in winter it stands low, in haze, and has no rim)
	float haze = smoothstep(0.02, 0.4, uWeather.w);
	float air = 0.50 * exp(-off * 0.85) + 0.17 * exp(-off * 0.24) + 0.10 * exp(-off * 0.085);
	light += tone * uSun.w * (air * mix(0.8, 1.0, uWeather.w) + 0.62 * (1.0 - smoothstep(mix(0.45, 0.93, haze), mix(1.25, 1.03, haze), r))) * up;
	light *= uAlpha * quiet(p) * calm(p) * (1.0 - 0.8 * (1.0 - smoothstep(uNav, uNav + 48.0, p.y)));
	// (so soft a light would show its steps)
	light += (hash(p + fract(uTime)) - 0.5) / 255.0 * step(0.004, light.r);
	o = vec4(max(light, 0.0), 0.0);
}
`;

/** The dots: of the ground, of the grass, of the roofs, of the sun. */
export const soilVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPos;
layout(location = 1) in vec4 aOwn;
uniform float uDot;
uniform float uGain;
uniform float uShare;
uniform float uEven;          // of the dots of the ground, where a metre of it is small: as many to a stretch of the view as elsewhere
${common}
${water}
${lit}

void main() {
	float what = aOwn.w, r = aOwn.z, al, core;
	if (what < 2.5 && aPos.w > (what < 0.5 ? uShare * uEven : uShare)) { cull(); return; }
	vec3 col;
	vec2 scr;
	if (what < 0.5) {
		// (what stands further back lies a little higher: the eye is over the ground)
		scr = uStore.yz + aPos.xy * uStore.w * (1.0 - 0.0045 * aPos.z);
		if (scr.x < -20.0 || scr.x > uRes.x + 20.0 || scr.y > uRes.y + 20.0) { cull(); return; }
		float c = warmth(length(aPos.xz), aPos.y), g = glowAt(c) * uEye;
		// it breathes: long slow swells, each dot a little on its own
		float swell = 0.5 + 0.5 * sin(aPos.x * 0.21 + aPos.y * 0.17 - uTime * 0.55 + 1.3 * sin(aPos.z * 0.3 + uTime * 0.21));
		float ember = mix(0.82, 1.12, swell) * (0.86 + 0.14 * sin(uTime * (0.5 + r) + r * 60.0));
		vec3 rock = vec3(0.060, 0.062, 0.072) * aOwn.x * (1.0 - 0.7 * smoothstep(14.0, 33.0, aPos.y));
		col = rock + inkAt(c) * g * aOwn.x * ember * 0.80 * smoothstep(0.2, 3.6, aPos.y);
		al = uOpen * smoothstep(0.0, 0.8, aPos.y) * (1.0 - smoothstep(34.0, 47.0, abs(aPos.x)));
		core = uDot * aOwn.y * (0.72 + 0.42 * g);
	} else if (what < 2.5) {
		vec3 q = aPos.xyz - uCam;
		if (q.z < 0.5) { cull(); return; }
		scr = toScreen(q);
		if (scr.x < -40.0 || scr.x > uRes.x + 40.0) { cull(); return; }
		if (what < 1.5) {
			// (seen from so low the ground is a line: it turns white with the snow)
			col = mix(vec3(0.13, 0.17, 0.10) + vec3(0.12, 0.08, 0.02) * uWeather.x, vec3(0.86, 0.92, 1.0) * 0.5, uWeather.z) * aOwn.x;
			al = uOpen * 0.9;
		} else {
			// the panels take in the sun: a slow sheen goes over them; in winter they are white
			float sheen = 0.55 + 0.45 * sin(length(scr - uSun.xy) / uRes.y * 30.0 - uTime * 1.7 + r * 1.4);
			col = vec3(1.0, 0.66, 0.27) * uWeather.x * (0.34 + 0.62 * sheen * sheen) * aOwn.x + vec3(0.74, 0.83, 1.0) * uWeather.z * 0.52 * aOwn.x;
			al = 1.0;
		}
		core = uDot * aOwn.y;
	} else {
		scr = uSun.xy + aPos.xy * uSun.z;
		col = mix(vec3(1.0, 0.86, 0.62), vec3(1.0, 0.80, 0.48), smoothstep(0.05, 0.5, uWeather.w)) * mix(1.0, 0.72, dot(aPos.xy, aPos.xy)) * 0.85;
		al = uSun.w * mix(max(0.0, 1.0 - 1.3 * dot(aPos.xy, aPos.xy)) * 0.6, 1.0, smoothstep(0.02, 0.4, uWeather.w));
		core = uSun.z * 0.075;
	}
	al *= uAlpha * quiet(scr);
	if (al <= 0.002) { cull(); return; }
	finish(scr, max(core, 0.8), 0.0, col * uGain, al, 1.0);
}
`;

/** The pipes: from the foot of every house to the store, and down its boreholes and up again. */
export const pipeVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPipe;
uniform float uWide;          // width of a pipe (CSS px)
uniform float uAura;          // 1: the light round it
uniform float uFlow;          // how much heat is on its way: down into the ground, less than 0: up out of it
uniform float uStrings;       // how much of the strings shows
uniform float uTemp[7];       // the water as it comes to each ring, and as it leaves (°C)
${common}
${water}
${lit}
out float vAcross;
out float vHalf;
// where a pipe from a house goes, and how far it is along it (m)
vec2 way(float s, vec2 foot, float n, float side, out float along) {
	// (those of the two outer houses lie a little deeper. The hot one goes to the middle of the store, the cool one comes from its rim)
	bool outer = n < 0.5 || n > 2.5;
	float hand = foot.x < uStore.y ? -1.0 : 1.0, deep = (outer ? 0.96 : 0.52) + side * 0.22;
	vec2 from = foot + vec2(hand * side * 0.34 * uStore.w, 0.0), to = uStore.yz + vec2(hand * mix(outer ? 0.0 : 1.1, RIM - 1.1, side), deep) * uStore.w;
	float way = to.x < from.x ? -1.0 : 1.0, r = min(0.8 * uStore.w, abs(from.x - to.x)), fall = max(to.y - from.y, r), d = s * (fall + abs(from.x - to.x));
	along = d / uStore.w;
	if (d < fall - r) return vec2(from.x, to.y - fall + d);
	float k = clamp((d - fall + r) / (2.0 * r), 0.0, 1.0), j = 1.0 - k;
	if (k < 1.0) return j * j * vec2(from.x, to.y - r) + 2.0 * j * k * vec2(from.x, to.y) + k * k * vec2(from.x + way * r, to.y);
	return vec2(from.x + way * (d - fall), to.y);
}
void main() {
	vSoft = 0.0; vPx = 1.0; vAcross = 0.0; vHalf = 1.0; vAlpha = 0.0; vCol = vec3(0.0);
	gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
	if (uOpen <= 0.0) return;
	float s = float(gl_VertexID >> 1) / ${PIPE}.0, edge = float(gl_VertexID & 1) * 2.0 - 1.0, wide = uWide, c, along, a;
	bool filling = uFlow >= 0.0;
	vec2 at, n;
	if (aPipe.w < 1.5) {
		float leg = aPipe.w, d = s * DEPTH, scale = 1.0 - 0.0045 * aPipe.y;
		at = uStore.yz + vec2(aPipe.x * scale + (leg - 0.5) * 0.17, (COVER + d) * scale) * uStore.w;
		n = vec2(1.0, 0.0);
		// (the water goes from ring to ring: outward while it fills the store, inward while it draws on it)
		int ring = int(aPipe.z + 0.5);
		float to = filling ? uTemp[ring + 1] : ring == 0 ? uTemp[6] : uTemp[ring - 1];
		c = mix(uTemp[ring], to, leg < 0.5 ? s * 0.5 : 1.0 - s * 0.5);
		along = 9.0 + aPipe.z * 1.3 + d;
		// (a string shows the warmth it stands in; what goes through it shows by itself. The ends of the outer ones give way
		// first, for the store to be the round of light it is, not a grating)
		float outer = length(vec2(aPipe.x / RIM, (s - 0.42) / 0.62));
		a = uStrings * mix(0.62, 1.0, 0.5 - aPipe.y / (2.0 * RIM)) * smoothstep(0.0, 0.04, s) * (1.0 - smoothstep(0.6, 1.0, s)) * (1.0 - 0.85 * smoothstep(0.55, 1.05, outer)) * mix(filling ? 0.2 : 0.35, 1.0, glowAt(warmth(length(aPipe.xy), COVER + d)));
	} else {
		vec2 foot = toScreen(vec3(aPipe.x, GROUND, aPipe.y) - uCam);
		float side = aPipe.w - 2.0, l;
		at = way(s, foot, aPipe.z, side, along);
		n = way(s + 0.004, foot, aPipe.z, side, l) - at;
		n = vec2(-n.y, n.x) / max(length(n), 1e-4);
		// the hotter one of the two is the one that brings it: from the roof in summer, from the ground in winter
		c = side < 0.5 ? (filling ? uTemp[0] : uTemp[6]) : (filling ? uTemp[6] : uTemp[5]);
		wide *= 1.7;
		a = filling ? 1.7 : 2.4;
	}
	// long swells of light go with the heat
	float swell = 0.5 + 0.5 * cos(6.2832 * (along / 27.0 - (filling ? 1.0 : -1.0) * uTime * 0.30)), much = abs(uFlow), g = glowAt(c);
	// (what comes up in winter is the light of the whole picture)
	a *= ((aPipe.w < 1.5 ? 0.06 : 0.36) + (filling ? 0.26 : 0.36) * g) * (1.0 + much * ((filling ? (aPipe.w < 1.5 ? 1.25 : 1.8) : aPipe.w < 1.5 ? 3.4 : 5.5) * swell * swell - (aPipe.w < 1.5 ? 0.4 : 0.1)));
	if (uAura > 0.5) { wide = 0.7 * uStore.w; a *= (aPipe.w < 1.5 ? 0.07 : 0.16) * much; }
	vHalf = 0.5 * wide * uDpr;
	vAcross = edge * (vHalf + 1.0);
	at += n * edge * (0.5 * wide + 1.0 / uDpr);
	vCol = mix(inkAt(c), vec3(1.0, 0.86, 0.62), 0.25 * swell * much * g);
	vAlpha = a * uOpen * uAlpha * quiet(at) * calm(at);
	gl_Position = vec4(at.x / uRes.x * 2.0 - 1.0, 1.0 - at.y / uRes.y * 2.0, 0.0, 1.0);
}
`;
export const pipeFrag = /* glsl */ `#version 300 es
precision highp float;
in vec3 vCol;
in float vAlpha;
in float vSoft;
in float vPx;
in float vAcross;
in float vHalf;
uniform float uAura;
out vec4 o;
void main() {
	float d = vAcross / vHalf, a = vAlpha * (uAura > 0.5 ? exp(-d * d * 4.5) - 0.011 : clamp(vHalf + 0.5 - abs(vAcross), 0.0, 1.0));
	if (a <= 0.0008) discard;
	o = vec4(vCol * a, 0.0);
}
`;

/** What comes down: in summer the sun, in winter snow. Each falls toward its own place on a roof or on the lawn. */
export const rainVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aTo;
uniform float uSnows;         // 1: flakes, 0: light
uniform float uSize;
${common}
${water}
${lit}
out vec2 vIn;
out vec2 vBox;
void main() {
	vSoft = 0.0; vPx = 1.0; vAlpha = 0.0; vCol = vec3(0.0); vIn = vec2(0.0); vBox = vec2(1.0);
	gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
	float id = float(gl_InstanceID), r1 = hash(vec2(id * 0.731, 1.3)), r2 = hash(vec2(id * 0.517, 7.1)), r3 = hash(vec2(id * 0.913, 3.7));
	float much = uSnows > 0.5 ? uWeather.y : uWeather.x;
	if (r3 > much) return;
	vec3 q = aTo.xyz - uCam;
	if (q.z < 0.5) return;
	vec2 to = toScreen(q), dir, at;
	if (to.x < -60.0 || to.x > uRes.x + 60.0) return;
	float near = clamp(3.0 / q.z, 0.4, 1.6), longer, wide, al;
	vec3 col;
	if (uSnows < 0.5) {
		// (the light falls as the snow will: straight down, on the same roofs)
		dir = normalize(vec2(-0.09, 1.0));
		// (what comes down on the lawn is seen all the way)
		float way = aTo.w > 0.5 ? (190.0 + 170.0 * r2) * uSize : to.y + 60.0, s = fract(uTime * (95.0 + 60.0 * r1) * uSize / way + r2 * 37.0);
		at = to - dir * way * (1.0 - s);
		longer = mix(34.0, 96.0, r1 * r1) * uSize * (0.35 + 0.65 * s);
		wide = 1.4;
		// (the nearer to the sun, the brighter)
		al = 0.60 * (aTo.w > 0.5 ? smoothstep(0.0, 0.4, s) : 0.75 - 0.55 * smoothstep(0.32, 0.6, at.y / to.y)) * mix(0.55, 1.25, exp(-length(at - uSun.xy) / (0.34 * uRes.y)));
		col = vec3(1.0, 0.74, 0.36);
	} else {
		float high = to.y + 30.0, s = fract(uTime * (0.075 + 0.045 * r1) * near + r2 * 37.0);
		at = vec2(to.x + (1.0 - s) * 46.0 * uSize + 9.0 * sin(uTime * (0.5 + 0.5 * r2) + r2 * 40.0), to.y - high * (1.0 - s));
		dir = vec2(0.0, 1.0);
		wide = mix(1.6, 3.6, r1 * r1 * r1) * near;
		longer = wide * 1.35;
		al = 0.85 * smoothstep(1.0, 0.985, s);
		col = vec3(0.84, 0.90, 1.0);
	}
	vec2 side = vec2(-dir.y, dir.x), corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
	vBox = vec2(wide, longer) * 0.5 + 1.0;
	vIn = corner * vBox;
	at += side * vIn.x + dir * (vIn.y - (uSnows < 0.5 ? longer * 0.5 : 0.0));
	vCol = col;
	vAlpha = al * uOpen * uAlpha * smoothstep(0.0, 0.2, much - r3) * quiet(at) * calm(at) * (1.0 - 0.8 * (1.0 - smoothstep(uNav, uNav + 48.0, at.y)));
	gl_Position = vec4(at.x / uRes.x * 2.0 - 1.0, 1.0 - at.y / uRes.y * 2.0, 0.0, 1.0);
}
`;
export const rainFrag = /* glsl */ `#version 300 es
precision highp float;
in vec3 vCol;
in float vAlpha;
in float vSoft;
in float vPx;
in vec2 vIn;
in vec2 vBox;
uniform float uSnows;
out vec4 o;
void main() {
	vec2 d = vIn / vBox;
	// (light is drawn out into a line that is brightest at its head)
	float a = uSnows > 0.5 ? 1.0 - smoothstep(0.55, 1.0, length(d)) : (1.0 - smoothstep(0.35, 1.0, abs(d.x))) * smoothstep(-1.0, 0.8, d.y) * (1.0 - smoothstep(0.86, 1.0, d.y));
	a *= vAlpha;
	if (a <= 0.002) discard;
	o = vec4(vCol * a, 0.0);
}
`;
