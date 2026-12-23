// The first place: one building, and every weather tomorrow may bring.
//
// The picture across the water comes apart into upright slats, as on a sign that turns its boards. Each slat shows the
// same place under another sky: a clear night, snow, a storm, a night too hot to cool, fog. In every one of them the
// building is dark. The slats keep turning, since nobody can say which it will be. Then the choice is made: one window
// comes on, and from it all the others, under every sky at once. The building stops turning and stands whole, and the
// skies around it go on changing.
import { LENS_K, mulberry32, type Grid } from './cloud.js';
import type { Kind, Pose } from './places.js';
import { common } from './shaders.js';
import type { Lattice } from './windows.js';

const Z_UNIT = 0.5, Z_FAR = 13;
/** the most slats a view can have */
export const SLATS = 14;
/** what a slat shows: the photograph as it was taken, or one of tomorrow's weathers */
export const FACE = { shot: -1, clear: 0, snow: 1, storm: 2, heat: 3, fog: 4 };

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const smoother = (x: number) => {
	const t = clamp(x);
	return t * t * t * (t * (6 * t - 15) + 10);
};

/** seconds on the place's clock: the first slats turn; one window comes on; from it all of them; the building stands still */
export const TURNS = { from: 0.7, spark: 5.2, spread: 5.9, still: 7.2 };
/** how long a slat takes to turn */
const TURN = 1.3;

export type Skies = {
	/** the picture that holds the place under the three photographed skies and the light of its windows, and whether these
	 *  lie side by side in it (else one under the other) */
	file: string;
	across: boolean;
	/** the building: u from, u to and v of the top of its body, and of the plant room on its roof; how far off it stands */
	body: [number, number, number];
	pent: [number, number, number];
	z: number;
	inset: number;
	/** the pond: v of its far edge in the middle and at the sides, the u between which that edge runs straight; v of the
	 *  quay's edge at either side, and how far off it is there; v down to which the water goes on under the quay; what stands on it before the water (u from, u to, v of its top) */
	pond: { far: [number, number]; from: number; to: number; quay: [number, number]; off: [number, number]; deep: number; things: [number, number, number][] };
	/** v of the line the water mirrors about, and of the water's far edge */
	mirror: number;
	wet: number;
	/** v of the middle of the ground floor's windows, and half their height */
	low: [number, number];
	lattice: Lattice;
	/** column and row of the window that comes on first */
	first: [number, number];
	/** share of the plate's height its sky goes on above it */
	above: number;
};

export type SkiesData = {
	/** x, y, z in the place's space · rank (0…1: a dark part of the picture shows only the dots of low rank) */
	pos: Float32Array;
	/** u, v where the picture is read (below 0 above the top of the plate) · random · what it belongs to: 0 around, 1 the
	 *  building, 2 its mirror image, 3 the sky, 4 the water beside it */
	uvr: Float32Array;
	/** the photograph's colour */
	col: Uint8Array;
	count: number;
	/** near, far */
	z: [number, number];
};

/** Every cell of the picture as a dot, the dark ones too: another weather may light them. */
export function buildSkies(sky: Skies, plate: { aspect: number; horizon: number }, colour: Grid, depth: Grid, seed: number): SkiesData {
	const rand = mulberry32(seed);
	const { w, h } = colour, { aspect, horizon } = plate, { far, from, to, quay, deep, things } = sky.pond;
	const up = Math.round(h * sky.above), down = Math.max(0, Math.ceil(h * (deep - 1)));
	/** how far off the thing at a point of the picture stands */
	const offAt = (u: number, v: number) => {
		const x = Math.min(depth.w - 1, Math.max(0, Math.round(u * depth.w - 0.5))), y = Math.min(depth.h - 1, Math.max(0, Math.round(v * depth.h - 0.5)));
		const d = (y * depth.w + x) * 4;
		return Math.min(Z_FAR, Z_UNIT / Math.max((depth.data[d] * 256 + depth.data[d + 1]) / 65535, 1e-4));
	};
	const edgeAt = (u: number) => quay[0] + (quay[1] - quay[0]) * u;
	const farAt = (u: number) => far[0] + (far[1] - far[0]) * (u < from ? (from - u) / from : u > to ? (u - to) / (1 - to) : 0);
	/** the water's own distance at a height of the picture; what is much nearer stands in front of it (snow lies on the
	 *  quay's edge, so the open water ends a little above it) */
	const level = sky.pond.off[0] * (quay[0] - horizon);
	const open = (u: number, v: number) =>
		v > farAt(u) && v < edgeAt(u) - 0.021 && offAt(u, v) > (0.62 * level) / Math.max(0.01, v - horizon) && !things.some(([a, b, top]) => u > a && u < b && v > top);
	// the cells of the picture, and once more those of the water that the quay (or a thing on it) hides: the view goes out
	// over them
	const cells = w * (h + up), under: number[] = [];
	for (let j = Math.floor(h * Math.min(far[0], far[1])); j < h + down; j++)
		for (let i = 0; i < w; i++) {
			const u = (i + 0.5) / w, v = (j + 0.5) / h;
			if (v < deep && v > farAt(u) && !open(u, v)) under.push(j * w + i);
		}
	// and what the right half of the building hides: it shows when the view moves off to the next place
	const wet = cells + under.length, roof = Math.ceil(h * sky.body[2]), sideAt = (j: number) => (j < roof ? sky.pent[1] : sky.body[1]);
	const half = Math.ceil(w * (sky.body[0] + sky.body[1]) * 0.5);
	for (let j = Math.floor(h * sky.pent[2]); j < h * sky.mirror; j++) for (let i = half; i < w * sideAt(j) + 1; i++) under.push(j * w + i);
	// (and a strip of sky behind the rest of its roof: a slat that turns lifts it over the edge)
	for (let j = Math.floor(h * sky.pent[2]); j < h * (sky.body[2] + 0.045); j++) for (let i = Math.floor(w * (j < roof ? sky.pent[0] : sky.body[0])); i < half; i++) under.push(j * w + i);
	const n = cells + under.length;
	const pos = new Float32Array(n * 4), uvr = new Float32Array(n * 4), col = new Uint8Array(n * 4);
	const order = new Uint32Array(n);
	for (let i = 0; i < n; i++) order[i] = i;
	for (let i = n - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1)), t = order[i];
		order[i] = order[j];
		order[j] = t;
	}
	let near = Infinity;
	for (let k = 0; k < n; k++) {
		const o = k * 4, back = order[k] >= wet, hid = order[k] >= cells && !back, cell = hid || back ? under[order[k] - cells] : order[k], i = cell % w, j = Math.floor(cell / w) - (hid || back ? 0 : up);
		// every other row half a cell along, and each dot a little out of line: an even grain, without rows
		const u = (i + 0.5 + (j & 1 ? 0.25 : -0.25) + (rand() - 0.5) * 0.42) / w, v = (j + 0.5 + (rand() - 0.5) * 0.42) / h;
		const [b0, b1, b2] = sky.body, [p0, p1, p2] = sky.pent;
		const wall = !hid && !back && v < sky.mirror && ((u > b0 && u < b1 && v > b2) || (u > p0 && u < p1 && v > p2 && v <= b2));
		// (what stands before the water goes: the view passes it)
		const gone = !hid && !back && !wall && v > farAt(u) && v < edgeAt(u) && !open(u, v);
		const water = hid || (!wall && !back && open(u, v));
		// (behind the building the picture goes on as it does beside it, there and back)
		const side = sideAt(j), beside = Math.max(0.03, 0.94 - side), on = back ? Math.max(0, side - u) % (2 * beside) : 0, past = side + 0.008 + (on > beside ? 2 * beside - on : on);
		// (what the water mirrors stands as far behind it as the thing itself, and moves with it)
		const z = j < 0 ? Z_FAR : wall || water ? sky.z : back ? Math.max(sky.z + 0.8, offAt(past, v)) : offAt(u, v);
		// hidden water looks as the open water nearest to it does: that above it, or beside a thing that stands before it
		let su = back ? past : u, sv = Math.abs(v);
		// (the building of the other pictures is a hair narrower: its sides are read a little further in)
		if (wall) su = Math.min(Math.max(u, (v > b2 ? b0 : p0) + sky.inset), (v > b2 ? b1 : p1) - sky.inset);
		if (hid) {
			const e = edgeAt(u) - 0.034;
			if (sv > e) sv = Math.max(farAt(u) + 0.012, e - (((sv - e) * 0.8) % Math.max(0.02, e - farAt(u) - 0.012)));
			for (let q = 1; q < 60 && !open(su, sv); q++) su = u + (q & 1 ? -1 : 1) * Math.ceil(q / 2) * 0.008;
			su = Math.min(0.998, Math.max(0.002, su));
		}
		const c = (Math.min(h - 1, Math.floor(sv * h)) * w + Math.min(w - 1, Math.floor(su * w))) * 4;
		pos[o] = (u - 0.5) * aspect * LENS_K * z;
		pos[o + 1] = -(v - horizon) * LENS_K * z;
		pos[o + 2] = z;
		pos[o + 3] = gone ? 2 : rand();
		uvr[o] = su;
		uvr[o + 1] = hid ? sv : v;
		uvr[o + 2] = rand();
		uvr[o + 3] = wall ? 1 : water ? (u > b0 && u < b1 ? 2 : 4) : z > Z_FAR - 0.6 ? 3 : 0;
		for (let q = 0; q < 3; q++) col[o + q] = colour.data[c + q];
		if (z < near) near = z;
	}
	return { pos, uvr, col, count: n, z: [near, Z_FAR] };
}

/** When each slat turns, and to what. */
type Turn = { t: number; to: number };
const programmes = new Map<number, Turn[][]>();
function programme(n: number): Turn[][] {
	const known = programmes.get(n);
	if (known) return known;
	const rand = mulberry32(4021 + n * 17);
	const turns: Turn[][] = Array.from({ length: n }, () => []);
	const face = new Array<number>(n).fill(FACE.shot), last = new Array<number>(n).fill(0);
	/** a weather its neighbours do not have, and that has not been up for longest */
	const seen = [0, 0, 0, 0, 0];
	const pick = (i: number) => {
		const free = [0, 1, 2, 3, 4].filter((w) => w !== face[i] && w !== face[i - 1] && w !== face[i + 1]);
		free.sort((a, b) => seen[a] - seen[b] + (rand() - 0.5) * 1.6);
		const w = free[0];
		seen[w]++;
		return w;
	};
	const mid = (n - 1) / 2;
	// the first time round they turn one after another, from the middle out
	const wave = Array.from({ length: n }, (_, i) => ({ i, t: TURNS.from + (1.25 * Math.abs(i - mid)) / Math.max(1, mid) + rand() * 0.16 })).sort((a, b) => a.t - b.t);
	for (const { i, t } of wave) {
		face[i] = pick(i);
		last[i] = t;
		turns[i].push({ t, to: face[i] });
	}
	// then now this one, now that one
	for (let t = TURNS.from + 2.5; t < 3600; ) {
		const rest = t < TURNS.spark ? 1.7 : 3.2;
		const ready = face.map((_, i) => i).filter((i) => t - last[i] > rest);
		if (ready.length) {
			const i = ready[Math.floor(rand() * ready.length)];
			face[i] = pick(i);
			last[i] = t;
			turns[i].push({ t, to: face[i] });
		}
		// (they hold their breath while the first window is on alone)
		t += t < TURNS.spark - 0.9 ? 0.26 + rand() * 0.3 : t < TURNS.spread + 1.2 ? 2.4 : 0.85 + rand() * 0.9;
	}
	programmes.set(n, turns);
	return turns;
}

export type SkiesState = {
	n: number;
	/** left and right edge (px of the view), the face it turns from and the one it turns to */
	slat: Float32Array;
	/** how far it has turned (0…1), the light of a flash in it, and which way it turns (-1, 1) */
	turn: Float32Array;
	/** how far the building has stopped turning with its slats */
	hold: number;
	/** how far the slats have taken over from the photograph */
	alpha: number;
};

const noise = (seed: number, x: number) => {
	const at = (k: number) => {
		const r = mulberry32(Math.imul(seed + 11, 7919) ^ Math.imul(k + 1013, 104729));
		r();
		return r();
	};
	const k = Math.floor(x), f = x - k;
	return at(k) + (at(k + 1) - at(k)) * f * f * (3 - 2 * f);
};

/** The slats of a view `w` px wide at a time of the clock. */
export function slatsAt(t: number, w: number, door: boolean): SkiesState {
	const n = Math.min(SLATS, Math.max(4, Math.round(2.6 + w / 190))), turns = programme(n);
	const slat = new Float32Array(SLATS * 4), turn = new Float32Array(SLATS * 4);
	// their widths: how likely each is, which moves a little all the time
	const wide = turns.map((_, i) => 0.62 + 0.95 * noise(i + n * 31, 3.3) + 0.34 * (noise(i + n * 53, t * 0.16) - 0.5) * smooth(1.5, 4, t));
	const sum = wide.reduce((a, b) => a + b, 0);
	let x = 0;
	for (let i = 0; i < n; i++) {
		const list = turns[i];
		let k = list.length - 1;
		while (k >= 0 && list[k].t > t) k--;
		const to = k < 0 ? FACE.shot : list[k].to, from = k < 1 ? FACE.shot : list[k - 1].to;
		const x1 = x + (wide[i] / sum) * w;
		slat.set([x, x1, k < 0 ? to : from, to], i * 4);
		x = x1;
		// a storm's lightning: two short flashes, seldom
		const beat = 4.6, b = Math.floor(t / beat + i * 0.37), f = t - (b - i * 0.37) * beat - 2.6 * noise(i + 90, b);
		const flash = noise(i + 70, b) > 0.35 && f > 0 ? Math.exp(-f / 0.07) + (f > 0.16 ? 0.8 * Math.exp(-(f - 0.16) / 0.16) : 0) : 0;
		turn.set([k < 0 ? 1 : smoother((t - list[k].t) / TURN), flash, i < n / 2 ? -1 : 1, 0], i * 4);
	}
	slat[(n - 1) * 4 + 1] = w + 1;
	return { n, slat, turn, hold: smooth(TURNS.spread + 0.25, TURNS.still, t), alpha: door ? 1 : smooth(0.3, 0.65, t) };
}

/** How far the photograph's own dots still stand. */
export const shotAt = (t: number) => 1 - smooth(0.35, 0.7, t);

/** The view at a time of the clock: it comes closer, very slowly. */
export const nearer = (pose: Pose, t: number, kind: Kind): Pose =>
	kind === 'door' ? pose : { ...pose, cam: [pose.cam[0], pose.cam[1], pose.cam[2] + 0.34 * smoother((t - 0.6) / 9) + 0.16 * (1 - Math.exp(-Math.max(0, t - 6) / 26))] };

/** What every drawing of the slats needs: which one a point of the view is in, and where it goes as that one turns. */
const slats = /* glsl */ `
const int SLATS = ${SLATS};
uniform vec4 uSlat[SLATS];   // left and right edge (CSS px), the face it turns from and the one it turns to
uniform vec4 uTurn[SLATS];   // how far it has turned · the light of a flash · which way it turns
uniform int uN;
uniform float uHy;           // y of the horizon on the view (CSS px)

int slatOf(float x) {
	for (int i = 0; i < uN; i++) if (x < uSlat[i].y) return i;
	return uN - 1;
}
/** A slat turns as a square post does: the face it had goes out on one side while the next comes in from the other,
 *  the edge between them nearest to the eye. next: the point is on the new face · deep: how far before (+) or behind
 *  (-) its face it stands · shade: how much of its light the face still sends to the eye */
vec2 turned(vec2 p, vec2 edge, float turn, float way, bool next, float deep, out float shade) {
	float phi = turn * 1.5707963, c = cos(phi), s = sin(phi), old = c / (c + s);
	float x = (p.x - edge.x) / (edge.y - edge.x);
	if (way < 0.0) x = 1.0 - x;
	float at = next ? old + x * (1.0 - old) : x * old;
	float rise = 2.0 * c * s;
	// (a thing that stands before the face swings out further than what is far behind it)
	at += deep * rise * (next ? -0.20 : 0.20) * (next ? 1.0 - x : x);
	float near = rise * (next ? 1.0 - x : x);
	shade = mix(1.0, next ? s : c, 0.62) + 0.9 * rise * exp(-abs(at - old) * (edge.y - edge.x) / 5.0);
	if (way < 0.0) at = 1.0 - at;
	float k = 1.0 + 0.075 * near;
	float mid = 0.5 * uRes.x;
	return vec2(edge.x + at * (edge.y - edge.x), uHy + (p.y - uHy) * k);
}
/** how much of its slot the old face still takes */
float oldOf(float turn) { float phi = turn * 1.5707963; return cos(phi) / (cos(phi) + sin(phi)); }
`;

export const skiesVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
layout(location = 0) in vec4 aPos;
layout(location = 1) in vec4 aUvr;
layout(location = 2) in vec4 aCol;
uniform sampler2D uSky;      // snow, storm, heat, the light of the windows
uniform float uAcross;       // they lie side by side
uniform vec4 uLat;           // the windows: u and v of the first, and the steps between them
uniform vec4 uLow;           // v of the ground floor's windows, half their height · v of the mirror line and of the water's edge
uniform vec4 uFirst;         // column and row of the window that comes on first · when it does · when the others follow
uniform vec2 uZ;
uniform float uDot;
uniform float uDepth;
uniform float uGain;
uniform float uAlpha;
uniform float uWork;
uniform float uHold;
uniform vec4 uBody;          // the building on the view, which hides what stands behind it: x from, x to, y from, y to (CSS px)
uniform vec4 uPent;
uniform float uTop;          // v at which the sky ends above
uniform vec2 uBody2;         // how far off the building stands · v of the horizon
uniform vec4 uQuay;          // the quay's edge on the view, from its left end to its right one (CSS px)
${common}
${slats}

vec3 layer(float k, vec2 uv, float lod) {
	uv = clamp(uv, vec2(0.002), vec2(0.998));
	return textureLod(uSky, uAcross > 0.5 ? vec2((uv.x + k) * 0.25, uv.y) : vec2(uv.x, (uv.y + k) * 0.25), lod).rgb;
}
float lumOf(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float soft2(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

// how far the window at a point of the picture has come on, and how freshly
vec2 lampAt(vec2 uv) {
	float c = clamp(floor((uv.x - uLat.x) / uLat.y + 0.5), 0.0, 9.0);
	float r = clamp(floor((uv.y - uLat.z) / uLat.w + 0.5), 0.0, 6.0);
	vec2 d = vec2(c - uFirst.x, (r - uFirst.y) * 1.35);
	float far = length(d);
	float when = far < 0.5 ? uFirst.z : uFirst.w + pow(far, 0.85) * 0.15 + 0.32 * hash(vec2(c * 3.1, r * 7.7));
	float f = uWork - when;
	return f < 0.0 ? vec2(0.0) : vec2(smoothstep(0.0, 0.22, f), exp(-f / 0.42));
}

// the place under one of tomorrow's skies, its windows dark
vec3 under(float face, vec2 uv, float v, float part, float z) {
	vec3 shot = aCol.rgb;
	if (face < -0.5) return shot;
	if (face > 0.5 && face < 3.5) return layer(face - 1.0, uv, 0.0);
	// the clear night: the photograph with the lights out, in the windows and on the water
	float glass = smoothstep(0.012, 0.05, lumOf(layer(3.0, uv, 2.1)));
	vec3 night = part > 0.5 && part < 1.5 ? mix(shot, vec3(0.045, 0.062, 0.088), max(glass, smoothstep(0.03, 0.10, shot.r - shot.b))) : shot;
	if (part > 1.5 && part < 2.5 || part > 3.5) night = part > 3.5 ? shot : mix(shot, shot * 0.12 + vec3(0.012, 0.024, 0.040), clamp((shot.r - shot.b) * 9.0 + 0.35, 0.0, 1.0));
	if (face < 0.5) {
		// and its stars
		if (part > 2.5 && part < 3.5 && aPos.w < 0.011) night += vec3(0.62, 0.72, 0.92) * (0.25 + 0.75 * aUvr.z * aUvr.z) * (0.7 + 0.3 * sin(uTime * (0.6 + aUvr.z * 1.7) + aUvr.z * 90.0)) * (1.0 - smoothstep(0.12, uLow.z, uv.y));
		return night;
	}
	// fog: what stands farther off goes first
	vec2 at = vec2(uv.x * 7.0 - uTime * 0.13, v * 11.0 + uTime * 0.035);
	float bank = soft2(at + 1.7 * soft2(at * 0.6 + 7.0)) * 0.66 + soft2(vec2(uv.x * 21.0 - uTime * 0.24, v * 27.0)) * 0.34;
	bank = smoothstep(0.18, 0.82, bank);
	float f = 1.0 - exp(-max(0.0, z - 1.1) * mix(0.12, 0.46, bank));
	// it lies on the ground in banks, lit by the lamps it hides, and thins out above
	float low = exp(-abs(v - uLow.z) * 3.0);
	vec3 air = mix(vec3(0.080, 0.110, 0.145), vec3(0.345, 0.355, 0.355), low) * mix(0.5, 1.12, bank);
	return mix(night, air * mix(1.0, 0.4, smoothstep(uLow.w, 0.86, v)), f);
}

/** whether the building hides a point of the view */
bool behind(vec2 p) {
	vec2 b = abs(p - uBody.xz * 0.5 - uBody.yw * 0.5) - (uBody.yw - uBody.xz) * 0.5, r = abs(p - uPent.xz * 0.5 - uPent.yw * 0.5) - (uPent.yw - uPent.xz) * 0.5;
	return max(b.x, b.y) < 0.0 || max(r.x, r.y) < 0.0;
}

void main() {
	vec3 q = aPos.xyz - uCam;
	if (q.z < 0.06) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -30.0 || scr.x > uRes.x + 30.0 || scr.y < -40.0 || scr.y > uRes.y + 40.0) { cull(); return; }
	int i = slatOf(scr.x);
	vec2 edge = uSlat[i].xy;
	float part = aUvr.w, turn = uTurn[i].x;
	// what stands behind the building: hidden where it lies, or, as its slat turns past the building that stands still,
	// where it comes to (below)
	bool back = (part < 0.5 || part > 2.5) && aPos.z > uBody2.x, passes = uHold > 0.5 && turn > 0.0 && turn < 1.0;
	if (back && !passes && behind(scr)) { cull(); return; }
	bool own = part > 0.5 && part < 2.5, wet = part > 3.5 || (part > 1.5 && part < 2.5);
	vec2 uv = vec2(aUvr.x, abs(aUvr.y));
	// above the top of the picture its sky goes on with another part of itself (a mirror image would show)
	if (aUvr.y < 0.0 && aUvr.z < smoothstep(0.0, 0.14, uv.y)) uv = vec2(abs(1.0 - abs(1.36 - aUvr.x)), 0.03 + uv.y * 0.42);
	// (a dot of water may borrow its look from open water nearby: v is where it lies itself)
	float v = wet ? uBody2.y - aPos.y / (0.6 * aPos.z) : uv.y;
	if (wet && scr.y > mix(uQuay.y, uQuay.w, (scr.x - uQuay.x) / (uQuay.z - uQuay.x)) + (aUvr.z - 0.5) * 5.0) { cull(); return; }

	// each face keeps as many of the slat's dots as it has room for; on the building, once it stands still, the edge
	// between two skies only passes over it
	float old = oldOf(turn), way = uTurn[i].z, xn = (scr.x - edge.x) / (edge.y - edge.x);
	if (way < 0.0) xn = 1.0 - xn;
	bool still = own && uHold > 0.5;
	bool next = turn >= 1.0 || (turn > 0.0 && (still ? xn > old : aUvr.z > old));
	float shown = next ? uSlat[i].w : uSlat[i].z;
	vec3 tint = under(shown, uv, v, part, aPos.z);
	if (shown > -0.5) {
		// what the dots leave dark between them would pale the picture
		float l0 = lumOf(tint);
		tint = max(vec3(0.0), mix(vec3(l0), tint, shown > 0.5 && shown < 3.5 ? 1.38 : 1.12)) * (shown < 0.5 ? 1.0 : 1.22);
	}
	bool storm = shown > 1.5 && shown < 2.5, heat = shown > 2.5 && shown < 3.5, snow = shown > 0.5 && shown < 1.5, fog = shown > 3.5;

	// lightning
	if (storm) tint += (tint * 1.6 + vec3(0.03, 0.055, 0.06)) * uTurn[i].y * (part > 2.5 && part < 3.5 ? 1.0 : 0.55);

	// the light of the windows, on under any sky once the choice is made
	float glow = 0.0;
	if (shown > -0.5 && own) {
		vec3 light;
		if (part < 1.5) {
			vec2 on = lampAt(uv);
			light = layer(3.0, uv, 0.0) * on.x * (0.86 + 0.8 * on.y);
			glow = lumOf(light);
			// a window's own light replaces what the sky lends its glass
			tint *= 1.0 - 0.85 * smoothstep(0.05, 0.3, glow);
			// what spills on the wall between them
			light += layer(3.0, uv, 3.4) * on.x * vec3(0.30, 0.21, 0.13);
			if (fog) light = light * 0.8 + layer(3.0, uv, 4.4) * on.x * 0.2;
		} else {
			// the water draws them out downward, broken by its ripples
			float d = v - uLow.z;
			float off = 0.4 / max(0.02, v - uBody2.y);
			float wave = 2.0 * soft2(vec2((uv.x - 0.5) * off * 9.0 + uTime * 0.12, off * 15.0 + uTime * 0.9)) - 1.0;
			vec2 at = vec2(aUvr.x + wave * 0.0022 * (1.0 + 9.0 * d) * (storm ? 2.4 : 1.0), uLow.z - d * mix(0.55, 1.35, aUvr.z));
			vec2 on = lampAt(at);
			// (the ground floor's reach the farthest down)
			vec2 reach = vec2(at.x, uLow.z - d * mix(0.22, 0.55, aUvr.z));
			light = layer(3.0, at, 1.4) * on.x * (0.9 + 0.75 * wave) * mix(1.25, 0.3, smoothstep(0.0, 0.2, d));
			light += layer(3.0, reach, 2.4) * lampAt(reach).x * (0.62 + 0.55 * wave) * mix(0.9, 0.35, smoothstep(0.03, 0.17, d));
			light *= vec3(1.0, 0.86, 0.68) * (snow ? 0.85 : storm ? 0.8 : fog ? 0.7 : 1.0);
			glow = lumOf(light);
		}
		tint += light;
	}
	float lum = lumOf(tint);

	// a dark part of the picture shows fewer of its dots
	float keep = part > 2.5 && part < 3.5 ? mix(0.05, 1.0, smoothstep(0.05, 0.15, lum)) : mix(0.3, 1.0, smoothstep(0.02, 0.13, lum));
	if (aPos.w > keep) { cull(); return; }
	// what the view is about to pass goes out before it fills it
	float near = smoothstep(0.16, 0.42, q.z);
	// and as the view moves off sideways, what stands close by goes before it can sweep across the picture
	if (part < 0.5) near *= 1.0 - smoothstep(0.03, 0.2, abs(uCam.x)) * (1.0 - smoothstep(1.9, 2.8, aPos.z));
	if (near <= 0.0) { cull(); return; }

	// heat makes the air near the ground swim
	if (heat) {
		float low = exp(-abs(uv.y - uLow.z) * 5.0);
		scr.x += sin(uv.y * 190.0 - uTime * 5.2 + sin(uv.x * 60.0 + uTime) * 1.3) * (0.4 + 2.2 * low) * (still ? 0.3 : 1.0);
		scr.y += sin(uv.y * 120.0 - uTime * 4.1 + uv.x * 40.0) * 1.1 * low * (still ? 0.0 : 1.0);
	}

	float inside = min(scr.x - edge.x, edge.y - scr.x), shade = 1.0;
	if (turn > 0.0 && turn < 1.0 && !still) scr = turned(scr, edge, turn, way, next, clamp(5.7 / aPos.z - 1.0, -0.6, 1.0), shade);
	if (back && passes && behind(scr)) { cull(); return; }

	float dn = clamp((aPos.z - uZ.x) / (uZ.y - uZ.x), 0.0, 1.0);
	float base = uDot * (0.74 + 0.48 * smoothstep(0.18, 0.85, lum)) * mix(1.0 + uDepth, 1.0 - uDepth, dn);
	float energy, soft;
	float size = lens(base * aPos.z / q.z, q.z, energy, soft);
	float a = thin(energy, aUvr.z);
	if (a <= 0.001) { cull(); return; }
	a *= mix(0.5, 1.0, smoothstep(0.03, 0.12, lum));
	a *= shade * near;
	// the joint between two boards
	a *= still ? 1.0 : smoothstep(0.4, 2.6, inside);
	// water glitters a little
	if (wet) a *= 0.86 + 0.22 * sin(uTime * (1.2 + aUvr.z * 2.0) + aUvr.z * 60.0);
	a *= smoothstep(0.0, 0.05, aUvr.x) * smoothstep(0.0, 0.05, 1.0 - aUvr.x) * smoothstep(0.0, 0.07, 1.0 - uv.y) * smoothstep(uTop, uTop + 0.05, aUvr.y);
	vec3 col = pow(max(tint, vec3(0.0)), vec3(0.86)) * uGain;
	finish(scr, size, soft, col, a * uAlpha, smoothstep(0.08, 0.3, lum));
}
`;

// What falls: snow in the slats that have it, rain in those with a storm. Each piece is found from its number alone.
export const fallVert = /* glsl */ `#version 300 es
precision highp float;
uniform float uAlpha;
uniform float uKind;      // the face it falls in: 1 snow · 2 rain
uniform float uScale;     // the view's size against the one the numbers were set for
uniform float uSpan;      // the lowest it falls (CSS px)
${common}
${slats}
out float vRain;
void main() {
	float id = float(gl_VertexID);
	float a = hash(vec2(id * 0.731, 1.3)), b = hash(vec2(id * 0.517, 7.1)), c = hash(vec2(id * 0.913, 3.7));
	float near = c * c * c;
	bool rain = uKind > 1.5;
	vRain = rain ? 1.0 : 0.0;
	float fall = rain ? mix(900.0, 1900.0, near) : mix(26.0, 118.0, near) * (0.8 + 0.4 * b);
	float y = fract(b + uTime * fall * uScale / uSpan) * uSpan * 1.08 - 0.04 * uSpan;
	float x = a * uRes.x + (rain ? -y * 0.17 + 0.17 * uSpan * fract(a * 7.3) : sin(uTime * (0.5 + b) + a * 40.0) * mix(4.0, 22.0, near) - y * 0.10);
	x = mod(x, uRes.x);
	int i = slatOf(x);
	float turn = uTurn[i].x, old = oldOf(turn), shade = 1.0;
	bool next = turn >= 1.0 || (turn > 0.0 && c > old);
	if (abs((next ? uSlat[i].w : uSlat[i].z) - uKind) > 0.5) { cull(); vRain = 0.0; return; }
	vec2 edge = uSlat[i].xy;
	float inside = min(x - edge.x, edge.y - x);
	vec2 scr = vec2(x, y);
	if (turn > 0.0 && turn < 1.0) scr = turned(scr, edge, turn, uTurn[i].z, next, near, shade);
	float size = (rain ? mix(15.0, 44.0, near) : mix(1.6, 6.4, near)) * mix(0.8, 1.0, uScale);
	float al = rain ? mix(0.16, 0.5, near) : mix(0.85, 0.5, near);
	al *= smoothstep(0.0, rain ? 5.0 : 3.0, inside) * min(1.0, shade) * uAlpha * (1.0 + (rain ? 1.2 * uTurn[i].y : 0.0));
	finish(scr, size, rain ? 0.0 : smoothstep(0.4, 1.0, near) * 0.8, rain ? vec3(0.72, 0.92, 0.96) : vec3(0.90, 0.91, 1.0), al, 1.0);
}
`;
export const fallFrag = /* glsl */ `#version 300 es
precision highp float;
in vec3 vCol;
in float vAlpha;
in float vSoft;
in float vPx;
in float vRain;
out vec4 o;
void main() {
	if (vAlpha <= 0.002) discard;
	vec2 d = gl_PointCoord * 2.0 - 1.0;
	float a;
	if (vRain > 0.5) {
		// a thin streak, brighter at its head, leaning with the wind
		float x = (d.x + d.y * 0.17) * vPx * 0.5;
		a = (1.0 - smoothstep(0.35, 1.25, abs(x))) * smoothstep(-1.0, 0.7, d.y) * (1.0 - smoothstep(0.86, 1.0, d.y));
	} else {
		float r = length(d);
		a = 1.0 - smoothstep(1.0 - max(1.7 / vPx, vSoft * 0.7), 1.0, r);
	}
	float A = min(1.0, a * vAlpha);
	if (A <= 0.002) discard;
	o = vec4(vCol * A, 0.0);
}
`;
