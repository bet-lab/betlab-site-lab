// The third place, told another way: heat stands over the city in layers, and is stirred once.
//
// The sky holds what the buildings below live on, the most useful on top: electricity, a flame, hot water, a radiator, the
// air of a room. Every layer holds the same energy; what differs is what can still be done with it, and that is the colour,
// from white heat through red to ash. Then a wind goes through. Waves rise on every border, roll over, and are wound into
// one great eddy, until the whole sky is one lukewarm ash. No energy has left it, and hardly anything can be done with it
// any more: the windows of the city, which only electricity can light, have gone out one by one.
//
// The stirring is computed (a sheared flow in two dimensions that carries its heat along; the file says how the sky stood
// at each of its snapshots, and how it moved). What is carried and mixed is how thinly the energy is spread, 1/θ, with θ
// the mean temperature it is given at, over the outside's: 0 for electricity. Its usefulness is 1 / (1 + T₀/θ) at every
// point, so the number under the picture is the mean of the picture itself. The wind brings outside air in, which holds no
// energy: as much of it as leaves all of the heat at the 21 °C of the room.
//
// How far it is stirred is told by the place's clock; the strokes go with the flow all the while. Every one of them is found
// from its number and the time alone.
import { face } from './building.js';
import { clamp, mix, smooth, smoother } from './ease.js';
import { LEVEL } from './falls.js';
import type { Kind } from './places.js';
import { common, wind } from './shaders.js';
import { water } from './water.js';

/** What one part of energy could do at best, from the top layer down (falls.ts has the few lines they come from):
 *  electricity, the gas of a flame as it cools from 1,900 °C, water at 70 °C, a radiator at 45 °C, a room at 21 °C */
export const WORTH = [100, LEVEL.flame, LEVEL.water, LEVEL.radiator, LEVEL.room].map((x) => x / 100);
export const LAYERS = WORTH.length;

// ── what was computed ─────────────────────────────────────────────────────────────────────────────────────────────

/** how wide the computed sky is against its height; it goes on from its right end to its left one */
const WIDE = 3;
export type Stir = {
	/** the sky (usefulness, as its square root) and its velocity: how many across, down and one after another */
	sky: { w: number; h: number; data: Uint8Array };
	way: { w: number; h: number; data: Uint8Array };
	n: number;
	/** the velocity a byte is at its most (heights of the sky in a unit of time), and the time between two snapshots */
	speed: number;
	step: number;
	/** the snapshot after which less than 7 % of the sky is up to the work of each layer but the last */
	gone: number[];
	/** the mean usefulness of the sky at each */
	mean: number[];
};
export function readStir(file: ArrayBuffer): Stir {
	const [w, h, n, a, b, speed, step] = new Float32Array(file, 0, 8), from = 4 * (12 + n);
	return {
		sky: { w, h, data: new Uint8Array(file, from, w * h * n) },
		way: { w: a, h: b, data: new Uint8Array(file, from + w * h * n, a * b * n * 2) },
		n,
		speed,
		step,
		gone: [...new Float32Array(file, 32, 4)],
		mean: [...new Float32Array(file, 48, n)]
	};
}

// ── the clock of the place (s) ────────────────────────────────────────────────────────────────────────────────────

export const BEAT = {
	/** the dots of the roof rise, and stand in layers */
	rise: 0,
	stand: 1.6,
	/** the names come, one after another */
	names: 0.8,
	/** the wind comes, and all is one */
	stir: 1.4,
	still: 8.2
};

/** how far it is stirred (0…1) at a time: it sets in gently and dies away */
const stirred = (t: number) => {
	const x = clamp((t - BEAT.stir) / (BEAT.still - BEAT.stir)), a = 0.1, b = 0.1, top = 1 / (1 - (a + b) / 2);
	return x < a ? (top * x * x) / (2 * a) : x < 1 - b ? top * (x - a / 2) : 1 - (top * (1 - x) ** 2) / (2 * b);
};

export type LayersState = {
	/** how far the story has got, and how long the place has been seen (s) */
	clock: number;
	run: number;
	/** how far it is stirred; what the reader has asked for, and how far the story was then; how far that is from where the
	 *  story has it (it goes back there when the reader scrolls on) */
	now: number;
	asked?: number;
	askedAt: number;
	off: number;
	/** how fast its strokes go (units of the flow's time in a second) */
	rate: number;
	/** of a hundred parts of this energy, how many can still do work */
	left: number;
	/** how far what each layer could do is still there */
	can: number[];
	/** how far the layers have come up out of the roof */
	up: number;
};

/** `t`: how far the story has got; `run`: how long the place has been seen; `stays`: it only opens a page, or stands in a
 *  door, and stays in the storm */
export function layersAt(was: LayersState | undefined, d: Stir, t: number, run: number, stays: boolean, moment: number): LayersState {
	const own = stays ? stirred(Math.min(t, moment)) + 0.012 * Math.sin((t - moment) * 0.5) * clamp((t - moment) / 2) : stirred(t), dt = was ? run - was.run : 0, jump = !was || dt < 0 || dt > 0.5;
	// (who scrolls on, or back, hands the sky over to the story again)
	const askedAt = was?.askedAt ?? 0, asked = jump || Math.abs(t - askedAt) > 0.35 ? undefined : was.asked, goal = asked === undefined ? 0 : asked - own;
	const to = jump ? 0 : was.off + (goal - was.off) * (1 - Math.exp(-dt / 0.2)), off = asked === undefined && Math.abs(to) < 5e-4 ? 0 : to, now = clamp(own + off);
	const f = now * (d.n - 1), i = Math.min(d.n - 2, Math.floor(f)), left = 100 * mix(d.mean[i], d.mean[i + 1], f - i);
	// (in layers it slides quietly, in the storm it runs, in the end it hardly moves)
	const rate = mix(0.12, 0.5, smooth(0.02, 0.3, now)) * mix(1, 0.3, smooth(0.62, 1, now));
	return Object.assign(was ?? {}, { clock: t, run, now, asked, askedAt, off, rate, left, can: [...d.gone.map((g) => 1 - smooth(g - 1.6, g + 1.6, f)), 1], up: clamp((t - BEAT.rise) / (BEAT.stand - BEAT.rise)) });
}

/** how far the photograph still stands: its roof comes loose first, the city beyond it last */
export const plateAt = (t: number) => ({ roof: 1 - smooth(0, 0.75, t), city: 1 - smooth(0.2, 0.95, t), behind: 1 - smooth(0.1, 0.85, t), lamps: 1 - 0.8 * smooth(0, 0.85, t) });

// ── where everything stands ───────────────────────────────────────────────────────────────────────────────────────

/** a building, or what stands on its roof: x, y of its roof, columns and storeys of windows, from one window to the next (px),
 *  how far off (0 near … 1), y of its foot */
export type House = [x: number, y: number, cols: number, rows: number, pitch: number, off: number, foot: number];
export type Lay = {
	w: number;
	h: number;
	/** the view's size against the one the numbers were set for */
	k: number;
	water: number;
	/** the sky: its top and its height (px) */
	top: number;
	high: number;
	/** which x of the computed sky stands at which x of the view */
	at: [number, number];
	/** where the dots come up: the chimney of the photograph */
	from: number;
	houses: House[];
};
/** a storey against the distance between two windows */
export const STOREY = 0.92;
/** the most buildings there are */
export const HOUSES = 96;

/** y of the border over layer i */
export const borderOf = (l: Pick<Lay, 'top' | 'high'>, i: number) => l.top + (l.high * i) / LAYERS;

/** the city along the water, from the middle outward: columns, storeys, how far to the next one (windows) */
const NEAR: [number, number, number][] = [[6, 3, 1.4], [9, 2, 0.8], [4, 4, 3.4], [7, 2, 0.6], [5, 3, 2.6], [8, 2, 1.2], [4, 3, 3.1], [10, 2, 0.9]];
const FAR: [number, number, number][] = [[4, 6, 1.2], [6, 4, 2.2], [3, 8, 0.6], [5, 5, 2.8], [7, 4, 0.8], [3, 7, 2.6], [6, 5, 0.7], [4, 8, 1.9], [8, 4, 0.9], [3, 6, 1.4]];

/** what stands on a roof: from where (part of its width), how wide, how high (windows); most have the head of a stair */
const TOPS: [number, number, number][] = [[0.12, 0.3, 0.62], [0, 0, 0], [0.55, 0.34, 0.5], [0.3, 0.22, 0.85], [0.7, 0.2, 0.55], [0, 0, 0], [0.08, 0.5, 0.4]];

export function layOf(w: number, h: number, kind: Kind): Lay {
	const door = kind === 'door', phone = kind === 'phone', head = w <= 900 ? 56 : 64, k = Math.min(1.35, Math.max(0.5, h / 900));
	// (on a phone the number stands in the night over the layers)
	const water = Math.round(h * (door ? 0.8 : phone ? 0.6 : 0.7)), top = door ? -0.02 * h : phone ? 192 : head, low = water - (door ? 0.07 * h : 46 * k), high = low - top;
	const houses: House[] = [], pitch = (door ? 13 : phone ? 15 : 23) * k, mid = w * 0.5;
	for (const [list, p, off] of [[FAR, pitch * 0.62, 1], [NEAR, pitch, 0]] as const)
		for (const side of [1, -1]) {
			let x = mid + (side > 0 ? 0.3 : off ? -0.8 : -1.1) * p;
			for (let i = 0; i < 16; i++) {
				const [cols, rows, gap] = list[(i * (side > 0 ? 1 : 3) + (side > 0 ? 0 : 5)) % list.length], wide = (cols + 0.4) * p, x0 = side > 0 ? x : x - wide;
				if (side > 0 ? x0 > w : x0 + wide <= 0) break;
				const roof = water - (rows * STOREY + 0.55) * p, [at, across, up] = TOPS[(i * 2 + (side > 0 ? 0 : 1) + off) % TOPS.length];
				if (houses.length < HOUSES - 1) {
					houses.push([x0, roof, cols, rows, p, off, water]);
					if (across) houses.push([x0 + at * wide, roof - up * p, across * cols - 0.4, 0, p, off, roof + 2]);
				}
				x += side * (wide + gap * p);
			}
		}
	return { w, h, k, water, top, high, at: [door || phone ? 0.5 * w : 0.54 * w, door ? 1.5 + (0.15 * w) / high : 1.42], from: w * 0.5, houses };
}

/** the strokes of the sky: how many across and down, dots in each, px between two of them */
export function strokesOf(l: Lay, cell: number, share: number): [number, number, number, number] {
	const gap = Math.max(1.6, cell * 1.3), tall = l.water - l.top + 0.09 * l.high, k = Math.sqrt((gap * 7 * gap * 0.5) / share);
	return [Math.round((l.w + 60) / k), Math.round(tall / k), 8, gap];
}

// ── the shaders ───────────────────────────────────────────────────────────────────────────────────────────────────

const heat = /* glsl */ `
precision highp sampler3D;
uniform sampler3D uSky;    // how useful the energy is (its square root), snapshot by snapshot
uniform sampler3D uWay;    // how it moves
uniform vec4 uStir;        // which snapshot · how many there are · the time between two · the velocity a byte is at its most
uniform vec4 uBox;         // x of the view and of the computed sky that stand together · y of its top, its height (px)
uniform vec4 uNow;         // how fast the strokes go · mean usefulness · how far the layers have come up · x of where they come from
uniform vec4 uTown[${HOUSES}];    // the city: x from, to, y of the roof, how far off

vec2 into(vec2 p) { return vec2((p.x - uBox.x) / uBox.w + uBox.y, (p.y - uBox.z) / uBox.w); }
vec2 outOf(vec2 q) { return vec2((q.x - uBox.y) * uBox.w + uBox.x, q.y * uBox.w + uBox.z); }
// (heights of the sky in a unit of the flow's time; stored as its root)
vec2 flow(vec2 q) {
	vec2 v = (textureLod(uWay, vec3(q.x / ${WIDE.toFixed(1)}, clamp(q.y, 0.0, 1.0), (uStir.x + 0.5) / uStir.y), 0.0).rg * 255.0 - 128.0) / 127.0;
	return v * abs(v) * uStir.w;
}
// (before the wind comes each layer slides along by itself, the upper ones the way the wind will turn them and the lower ones
// back: that is what rolls their borders up)
vec2 way(vec2 q) {
	float l = floor(clamp(q.y, 0.0, 0.999) * 5.0);
	return flow(q) + vec2((1.0 - smoothstep(0.0, 6.0, uStir.x)) * (l < 3.0 ? 0.62 - 0.17 * l : 0.62 - 0.32 * l), 0.0);
}
// between two snapshots what is seen has moved on from the one, and has still to come to the other
float worth(vec2 q) {
	float n = min(floor(uStir.x), uStir.y - 2.0), a = uStir.x - n;
	vec2 v = flow(q) * uStir.z, s = vec2(${WIDE.toFixed(1)}, 1.0);
	float h0 = textureLod(uSky, vec3((q - v * a) / s, (n + 0.5) / uStir.y), 0.0).r, h1 = textureLod(uSky, vec3((q + v * (1.0 - a)) / s, (n + 1.5) / uStir.y), 0.0).r, h = mix(h0, h1, a);
	return h * h;
}
// One red from white heat to ash: what can be done with it is how strongly it burns
vec3 inkAt(float u) {
	vec3 c = mix(vec3(0.285, 0.270, 0.272), vec3(0.400, 0.120, 0.112), smoothstep(0.074, 0.138, u));
	c = mix(c, vec3(0.660, 0.060, 0.055), smoothstep(0.141, 0.200, u));
	c = mix(c, vec3(1.020, 0.090, 0.050), smoothstep(0.205, 0.45, u));
	c = mix(c, vec3(1.420, 0.210, 0.110), smoothstep(0.45, 0.70, u));
	return mix(c, vec3(1.42, 1.34, 1.28), smoothstep(0.74, 0.985, u));
}
// (the smoke spreads out under each layer's height in turn, from the top one down, as smoke under a ceiling does)
float after(vec2 p) {
	float l = clamp((p.y - uBox.z) / uBox.w, 0.0, 0.9999) * ${LAYERS.toFixed(1)}, f = fract(l) - 0.5;
	return 0.115 * floor(l) + 0.42 * f * f + 0.6 * abs(p.x - uNow.w) / uRes.x;
}
// (how far it has come there: the lake mirrors no more of it than that)
float come(vec2 p) { return smoothstep(0.86, 1.5, uNow.z * 2.35 - after(p)); }
float roofAt(float x) {
	float y = 1.0e5;
	for (int i = 0; i < ${HOUSES} && uTown[i].y > 0.0; i++) if (x > uTown[i].x && x < uTown[i].y) y = min(y, uTown[i].z);
	return y;
}
// (of the houses by the water alone)
float frontAt(float x) {
	float y = 1.0e5;
	for (int i = 0; i < ${HOUSES} && uTown[i].y > 0.0; i++) if (uTown[i].w < 0.5 && x > uTown[i].x && x < uTown[i].y) y = min(y, uTown[i].z);
	return y;
}
// (so far apart in the sky is what one place of the lake mirrors, the farther from the houses the more)
float drawn(float s) { return min(s * 0.8, 0.13 * uBox.w); }
// (over its top it goes out into the night, under its foot it thins out toward the water; the ash comes down to the roofs)
float there(float y) { return smoothstep(uBox.z - 0.09 * uBox.w, uBox.z, y) * (1.0 - smoothstep(uBox.z + uBox.w * 0.97, uWater, y) * mix(0.35, 0.8, smoothstep(0.08, 0.3, uNow.y))); }
`;

/** The ground the strokes stand on: the same sky, dim and smooth, and the dark of the city before it. */
export const groundVert = /* glsl */ `#version 300 es
precision highp float;
uniform vec4 uSheet;       // x, y, width, height
uniform vec2 uRes;
out vec2 vAt;
void main() {
	vAt = uSheet.xy + vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * uSheet.zw;
	gl_Position = vec4(vAt.x / uRes.x * 2.0 - 1.0, 1.0 - vAt.y / uRes.y * 2.0, 0.0, 1.0);
}
`;
export const groundFrag = /* glsl */ `#version 300 es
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
${heat}
in vec2 vAt;
out vec4 o;
void main() {
	vec2 p = vAt;
	float a = calm(p) * uAlpha;
	if (p.y > uWater) {
		// (the sky lies in the lake, darker and drawn together, and its waves draw it out: no edge of a layer is left in it)
		float s = p.y - uWater, near = s / max(1.0, uRes.y - uWater), grain = hash(floor(p * 2.0) + 0.5);
		vec3 sky = vec3(0.0);
		for (int i = 0; i < 6; i++) {
			vec2 m = vec2(p.x, uWater - s * 1.25 - ((float(i) + grain) / 6.0 - 0.5) * drawn(s)), q = into(m);
			sky += inkAt(worth(q)) * smoothstep(0.0, 0.2, q.y) * come(m) / 6.0;
		}
		o = vec4(sky * 0.20 * pow(1.0 - near, 1.5) * uNow.z * quiet(p) * a, 0.0);
		return;
	}
	if (p.y > roofAt(p.x)) {
		o = vec4(vec3(0.020, 0.034, 0.055) * a * uNow.z, a * uNow.z);
		return;
	}
	float up = come(p);
	float cover = there(p.y) * up * (1.0 - 0.8 * (1.0 - smoothstep(uNav, uNav + 48.0, p.y))) * quiet(p) * a, u = worth(into(p));
	// (between two strokes of white heat it glows, between two red ones it is nearly night)
	o = vec4(mix(inkAt(u) * mix(0.50, 0.36, smoothstep(0.075, 0.5, u)), vec3(0.40, 0.21, 0.175), smoothstep(0.76, 0.96, u)) * (0.88 + 0.24 * hash(floor(p * 2.0) + 0.5)) * cover, cover * 0.96);
}
`;

/** Strokes of a brush, a few dots each, that lie along the flow and go with it; and the lake's own dots. */
export const strokeVert = /* glsl */ `#version 300 es
precision highp float;
uniform float uKind;       // 0 the strokes · 1 the lake
uniform float uDot;
uniform vec4 uMesh;        // strokes across, down · dots in one · px between two of them
${common}
${water}
${heat}
vec4 four(uint i, uint j) {
	uvec4 v = uvec4(i, i ^ 0x9E3779B9u, j * 7919u + 3u, j + 11u) * 1664525u + 1013904223u;
	v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
	v ^= v >> 16u;
	v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
	return vec4(v >> 8u) / 16777216.0;
}

void main() {
	float bright = 1.0, soft = 0.0;
	if (uKind > 0.5) {
		vec4 own = four(uint(gl_VertexID), 77u);
		float s = pow(own.y, 1.6);
		vec2 p = rippled(vec2(own.x * uRes.x, uWater + s * (uRes.y - uWater)), own.z, bright);
		float k = loom(p.y, own.z, soft), down = p.y - uWater, near = down / (uRes.y - uWater);
		if (own.w > 1.2 / k) { cull(); return; }
		// (each dot of it has the colour of the sky it mirrors: the crests that lean this way more of it)
		vec2 m = vec2(p.x, uWater - down * 1.25 - (fract(own.z * 13.3) - 0.5) * drawn(down)), q = into(m);
		float u = q.y < 0.0 ? 0.0 : worth(q), lean = bright * smoothstep(0.35, 0.9, fract(own.z * 7.7));
		vec3 sky = q.y < 0.0 ? vec3(0.0) : inkAt(u) * smoothstep(0.0, 0.2, q.y) * come(m);
		// (the ash gives the water next to nothing)
		float hot = smoothstep(0.08, 0.5, u);
		vec3 col = vec3(0.034, 0.046, 0.068) * (0.7 + 0.6 * lean) + sky * mix(0.10, mix(0.62, 0.34, near), hot) * (0.3 + 0.95 * lean);
		finish(p, uDot * k * 0.85, soft, col, (0.30 + 0.45 * lean) * bright * uNow.z * mix(1.0, 0.28, smoothstep(1.0, 3.0, k)) * uAlpha * quiet(p), 1.0);
		return;
	}
	int K = int(uMesh.z), st = gl_VertexID / K, k = gl_VertexID - st * K;
	float many = uMesh.x * uMesh.y, r0 = four(uint(st), 5u).x;
	// each stroke lives a while, and is laid anew elsewhere in its own cell of the sky
	const float LIFE = 2.6;
	float turn = uTime / LIFE + r0, s = fract(turn);
	vec4 own = four(uint(st), uint(floor(turn)) + 100u);
	// (in no order, so that they lie over one another in no order)
	float c = mod(float(st) * 7919.0, many);
	vec2 cell = (vec2(mod(c, uMesh.x), floor(c / uMesh.x)) + own.xy) / uMesh.xy;
	float y0 = uBox.z - 0.09 * uBox.w;
	vec2 seed = vec2(mix(-30.0, uRes.x + 30.0, cell.x), mix(y0, uWater, cell.y)), q = into(seed);
	float big = own.z < 0.03 ? mix(1.9, 2.8, own.w) : mix(0.8, 1.5, own.w * own.w);
	// with the flow
	float go = (s - 0.5) * LIFE * uNow.x / 3.0;
	for (int i = 0; i < 3; i++) {
		vec2 v = way(q);
		q += way(q + 0.5 * go * v) * go;
	}
	// along the stroke, from its middle
	float mid = 0.5 * (uMesh.z - 1.0), at = float(k) - mid, step1 = uMesh.w * big / uBox.w * sign(at), len = abs(at);
	float u = worth(q), runs = length(way(q));
	for (int i = 0; i < 6; i++) {
		if (float(i) >= len) break;
		vec2 v = way(q);
		q += v / max(length(v), 0.02) * step1 * min(1.0, len - float(i));
	}
	vec2 p = outOf(q);
	// it came up out of the roof
	float late = clamp(uNow.z * 2.35 - 0.45 * r0 - after(seed), 0.0, 1.0);
	if (late < 1.0) {
		// as smoke does: straight up out of the chimney, winding, and to its side only under the height it keeps
		float rise = 1.0 - pow(1.0 - late, 2.6), side = pow(late, 2.4), a = 0.030 * uRes.x * sqrt(rise) * (1.0 - side);
		p = vec2(mix(uNow.w + (r0 - 0.5) * 0.012 * uRes.x, p.x, side * side * (3.0 - 2.0 * side)) + a * (sin(rise * 7.0 - uTime * 2.2 + own.x * 1.6) + 1.3 * (own.x - 0.5)), mix(uWater - 0.42 * uBox.w, p.y, rise));
	}
	if (p.y > roofAt(p.x) + 1.0 || p.y > uWater) { cull(); return; }
	vec3 col = inkAt(u);
	// (no two strokes of a painter are the same red)
	float hot = smoothstep(0.1, 0.5, u), tone = four(uint(st), 9u).y;
	col *= mix(mix(mix(0.42, 0.50, hot), 0.66, smoothstep(0.7, 0.95, u)), mix(1.55, 1.16, hot), tone * tone) + 0.5 * smoothstep(0.93, 1.0, tone) * hot;
	// (steam while it rises: it takes its heat in its own layer)
	col = mix(vec3(0.30, 0.31, 0.34) * (0.5 + tone), col, smoothstep(0.62, 1.0, late));
	float al = smoothstep(0.0, 0.22, s) * smoothstep(1.0, 0.78, s) * smoothstep(0.0, 0.2, late) * there(p.y) * 0.92;
	float size = uDot * big * mix(1.0, 0.62, pow(abs(at) / (mid + 0.5), 2.0));
	if (big > 1.7) { soft = 0.55; al *= 0.42; }
	// (where the air stands still a stroke has no way to lie)
	al *= smoothstep(0.0, 0.09, runs);
	if (al <= 0.004) { cull(); return; }
	finish(p, size, soft, col, al * uAlpha * quiet(p), 1.0);
}
`;

/** The city by the water: dots read from the picture of a facade. The sky's light falls on it, and its windows are lit
 *  while there is something that can light them. */
export const townVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uFace;
uniform vec2 uGrid;
uniform vec4 uHouse;       // x, y of its roof, columns, storeys
uniform vec4 uOf;          // from one window to the next (px) · how far off · which one it is · y of its foot
uniform float uDot;
uniform float uDark;
${common}
${water}
${heat}
float lumOf(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
void main() {
	float id = float(gl_VertexID), i = mod(id, uGrid.x), j = floor(id / uGrid.x);
	if (j >= uGrid.y) { cull(); return; }
	float r1 = hash(vec2(i + 1.0, j * 1.3 + 3.1)), r2 = hash(vec2(i * 1.7 + 2.0, j + 7.7)), r3 = hash(vec2(i + 9.0, j * 1.9 + 1.3)), r4 = hash(vec2(i * 1.3 + 4.0, j + 5.9));
	vec2 size = vec2((uHouse.z + 0.4) * uOf.x, uOf.w - uHouse.y), l = (vec2(i, j) + 0.5 + (vec2(r1, r2) - 0.5) * 0.4) / uGrid * size, p = uHouse.xy + l;
	// (what stands before it hides it)
	if (uOf.y > 0.5 && p.y > frontAt(p.x) + 1.0) { cull(); return; }
	vec2 g = vec2(l.x / uOf.x - 0.2, (l.y / uOf.x - 0.45) / ${STOREY.toFixed(2)}), n = floor(g), f = g - n - 0.5;
	bool wall = n.x < 0.0 || n.x >= uHouse.z || n.y < 0.0 || n.y >= uHouse.w;
	vec2 in1 = f / vec2(0.66, 0.58) + 0.5;
	bool glass = !wall && in1.x > 0.0 && in1.x < 1.0 && in1.y > 0.0 && in1.y < 1.0;
	float own = hash(vec2(n.x * 3.1 + uOf.z * 17.0, n.y * 5.7 + uOf.z)), lum, al;
	vec3 col, sky = inkAt(uNow.y);
	if (glass) {
		// (the lamps hang under the ceiling; no two rooms are as bright)
		lum = mix(0.62, 1.0, hash(vec2(n.y * 7.3 + uOf.z, n.x * 1.9))) * mix(1.12, 0.62, in1.y);
		// (each goes out in its turn as less and less of the sky can light it)
		float lit = own < 0.46 ? smoothstep(0.0, 0.022, uNow.y - mix(0.12, 0.40, own / 0.46)) : 0.0;
		col = mix(vec3(0.040, 0.048, 0.066) + sky * 0.05, vec3(1.36, 1.12, 0.96) * lum, lit);
		al = mix(0.8, 0.96, lit) * mix(1.0, 0.72, uOf.y);
	} else {
		lum = min(lumOf(textureLod(uFace, vec2(${face.x0} + mod(max(n.x, 0.0), 10.0) * ${face.dx} + f.x * ${face.dx}, ${face.y0} + mod(max(n.y, 0.0), 6.0) * ${face.dy} + f.y * ${face.dy}), 0.0).rgb), 0.2);
		float keep = lum < 0.02 ? 0.12 : mix(uDark, 1.0, smoothstep(0.02, 0.12, lum)), rim = smoothstep(2.4 * uK, 0.0, l.y);
		if (r3 > max(keep, rim)) { cull(); return; }
		// (the roof's edge catches the light of the sky)
		col = vec3(0.46, 0.54, 0.68) * pow(lum, 0.8) + sky * (0.04 + 0.7 * lum + 0.42 * rim);
		al = 0.85 * mix(1.0, 0.6, uOf.y);
	}
	float bright = 1.0, soft = 0.0, dot = uDot * mix(0.74, 0.58, uOf.y);
	if (uMirror > 0.5) {
		float up = uWater - p.y;
		p = rippled(mirrored(p, 1.0), r1, bright);
		float k = loom(p.y, r3, soft);
		if (r4 > 1.25 / k) { cull(); return; }
		dot *= k;
		al *= 0.66 * bright * exp(-up / (220.0 * uK)) * mix(1.0, 0.32, smoothstep(1.0, 3.0, k));
	}
	finish(p, dot, soft, col, al * uNow.z * uAlpha * quiet(p), 1.0);
}
`;
