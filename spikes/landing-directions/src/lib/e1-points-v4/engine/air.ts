// The air of the fifth place: one air, indoors and out.
//
// Its motion is not drawn by hand. A flow solver ran beforehand on the section the plate shows (a pavilion with one lit
// room, an alley, a taller building; wind from the right that swells and drops, a warm floor, a person and a laptop as
// sources of heat, a window open low and high) and kept the field as it changed. Dots were then followed through that
// field, and their ways written into a small file: a row for each dot, a few dozen samples along its way, with how fast
// the air goes there and how warm it is. The field comes round again after `period` seconds, and each dot is let go at a
// moment of its own: all that is seen at one moment is moved by the same air.
//
// The place opens on the room and the person in it. The light on its walls comes loose and turns out to be its air: warm
// under the ceiling, cold where the night comes in low at the window. Then the view draws back, and the wind arrives:
// it pours over the taller building, and what comes off that roof rolls over the pavilion and carries off the warm air
// that leaves the room. Outdoors a dot tells how fast it goes, indoors how warm it is.
//
// What an instrument would read in it can be asked for at any point and moment (`readingAt`): it is written into the picture
// (Air.svelte), with how long the open window takes to bring in a roomful of fresh air (`roomful`).
import { LENS_K, type Grid } from './cloud.js';
import { smooth } from './ease.js';
import type { Kind } from './places.js';
import { common } from './shaders.js';
import { Turns } from './turns.js';
import { hushed } from './water.js';

export type Air = {
	/** the file of the ways it takes, and the one of what is read in it */
	ways: string;
	read: string;
	/** the window of the room, open low and high: v from, to of either; how wide it is and how deep the room (m) */
	open: { low: [number, number]; high: [number, number]; wide: number; deep: number };
	/** the distance of the near building and of the far one, and the u between which one gives way to the other */
	near: [number, number, number, number];
	/** the room behind its glass: u from, to, v from, to */
	room: [number, number, number, number];
	/** the person in it: u, v, and how far the light around them reaches (it is left as it is) */
	seat: [number, number, number, number];
	/** what the place opens on: a point of the plate and its distance; the photograph cut finer around it (the file, u from,
	 *  to, v from, to), for what stands nearer than `within` */
	first: { at: [number, number, number]; file: string; part: [number, number, number, number]; within: number };
	/** the near building hides the others from there: x of its right end, y of its foot and of its roof, z */
	hides: [number, number, number, number];
	/** and the wet paving before it mirrors it while the eye is that close: y of the ground, how strongly */
	wet: [number, Record<'wide' | 'phone', number>];
};

/** The window the ways are written over (u, v of the plate); the same numbers are in the script that writes them. */
const U0 = -0.3, U1 = 1.1, V0 = -0.08, V1 = 0.775;

export type AirData = {
	/** ways read (the kind's share of the file, never more than a texture holds) */
	rows: number;
	/** ways in the file */
	all: number;
	steps: number;
	/** dots drawn for each way: a head and what trails it */
	trail: number;
	/** rows × steps × (u, v of the plate, speed, 0 gone · 2 + its warmth outdoors · 4 + its warmth in the room) */
	tex: Float32Array;
	count: number;
	/** row, place in the trail, moment it is let go (s), life (s) */
	a: Float32Array;
	/** random, size factor (2 more: a slow one of the room, whose trail reaches further back in time), share of its life it
	 *  takes to appear, share at which it starts to go */
	b: Float32Array;
	period: number;
	/** seconds between the dots of a trail */
	gap: number;
	/** how bright the photograph is behind the glass (what stands dark there hides the air) */
	pane: { w: number; h: number; data: Uint8Array };
};

/** What is read in it: cells over the same part of the plate, one picture after another round its period. 0 no air · 1…127
 *  how fast it goes · 128…255 how warm it is (in the room, and between the buildings below the near roof). */
export type Readings = { cols: number; rows: number; frames: number; period: number; data: Uint8Array };

export function readReadings(buf: ArrayBuffer): Readings {
	const [cols = 0, rows = 0, frames = 0, period = 0] = buf.byteLength < 16 ? [] : new Float32Array(buf, 0, 4);
	if (!(cols > 1 && rows > 1 && frames > 1 && period > 0) || buf.byteLength < 16 + cols * rows * frames) throw new Error('readings: not a file of readings');
	return { cols, rows, frames, period, data: new Uint8Array(buf, 16, cols * rows * frames) };
}

/** The plate is 19.2 m high: a seated person is 1.25 m of it. A light evening breeze comes at it, 2.2 m/s where the solver's
 *  wind is 1 (the dots are seen twice as fast as they would drift in it). */
const TALL = 19.2, WIND = 2.2;
/** It is 14 °C outside, and 22.5 in the room, whose air has 0.4 of the solver's warmth on average. */
const OUTSIDE = 14, INSIDE = 22.5, MEAN = 0.4;
/** a full byte stands for so much of either */
const MOST = { speed: 2.6, warmth: 1.3 };
/** the moment of the field that is seen when the place comes up lies so long (s) before its first one */
const PHASE = 7.5;

/** What is read at a point of the plate when the place has been seen for so long (s): °C where the air is coloured by its warmth, metres a
 *  second elsewhere, and nothing in a wall or off the plate. */
export function readingAt(r: Readings, run: number, u: number, v: number): { warm: boolean; value: number } | undefined {
	const x = ((u - U0) / (U1 - U0)) * r.cols - 0.5, y = ((v - V0) / (V1 - V0)) * r.rows - 0.5;
	const i = Math.round(x), j = Math.round(y);
	if (i < 0 || j < 0 || i >= r.cols || j >= r.rows) return;
	const t = ((((run - PHASE) / r.period) % 1) + 1) * r.frames - 0.5, k = Math.floor(t);
	const cell = (k: number, i: number, j: number) => (i < 0 || j < 0 || i >= r.cols || j >= r.rows ? 0 : r.data[((k % r.frames) * r.rows + j) * r.cols + i]);
	const here = cell(k, i, j);
	if (!here) return;
	// (between the cells and the pictures, but never across the line between the two kinds)
	const warm = here > 127, x0 = Math.floor(x), y0 = Math.floor(y);
	let sum = 0, all = 0;
	for (const [n, wn] of [[k, k + 1 - t], [k + 1, t - k]])
		for (const [b, wb] of [[y0, y0 + 1 - y], [y0 + 1, y - y0]])
			for (const [a, wa] of [[x0, x0 + 1 - x], [x0 + 1, x - x0]]) {
				const c = cell(n, a, b);
				if (!c || c > 127 !== warm) continue;
				sum += c * wn * wb * wa;
				all += wn * wb * wa;
			}
	const c = all > 0 ? sum / all : here;
	return { warm, value: warm ? OUTSIDE + (((c - 128) / 127) * MOST.warmth * (INSIDE - OUTSIDE)) / MEAN : ((c - 1) / 126) * MOST.speed * WIND };
}

/** How long (s) the open window takes to bring in as much air as the room holds, with no wind at all: the warm air leaves by
 *  its upper part and draws the night in by the lower (two openings a height apart, and the difference in temperature). */
export function roomful({ room: [u0, , v0, v1], near: [, , wall], open: { low, high, wide, deep } }: Air, aspect: number) {
	const a = (low[1] - low[0]) * TALL * wide, b = (high[1] - high[0]) * TALL * wide, apart = ((low[0] + low[1] - high[0] - high[1]) / 2) * TALL;
	const flow = ((0.6 * a * b) / Math.hypot(a, b)) * Math.sqrt((2 * 9.81 * apart * (INSIDE - OUTSIDE)) / (273.15 + INSIDE));
	return ((wall - u0) * aspect * TALL * (v1 - v0) * TALL * deep) / flow;
}

/** What the place has come to, for what is written into its picture. */
export type AirTold = { clock: number; run: number; read: Readings; lens: { cam: [number, number, number]; f: number; shift: [number, number] }; w: number; h: number; plate: { aspect: number; horizon: number }; near: Air['near'] };

const depthAt = ([z0, z1, a, b]: Air['near'], u: number) => z0 + (z1 - z0) * smooth(a, b, u);

/** Where a point of the plate stands on the view (px). */
export function pointOf({ lens: { cam, f, shift }, w, h, plate, near }: AirTold, u: number, v: number): [number, number] {
	const z = depthAt(near, u), d = z - cam[2];
	return [w / 2 + shift[0] + (f * ((u - 0.5) * plate.aspect * LENS_K * z - cam[0])) / d, h / 2 + shift[1] + (f * ((v - plate.horizon) * LENS_K * z + cam[1])) / d];
}

/** The point of the plate that stands there (u, v). */
export function plateAt({ lens: { cam, f, shift }, w, h, plate, near }: AirTold, x: number, y: number): [number, number] {
	let u = 0.5, z = near[0];
	// (how far off it is depends on where on the plate it is)
	for (let n = 0; n < 4; n++) {
		u = 0.5 + (((x - w / 2 - shift[0]) * (z - cam[2])) / f + cam[0]) / (plate.aspect * LENS_K * z);
		z = depthAt(near, u);
	}
	return [u, plate.horizon + (((y - h / 2 - shift[1]) * (z - cam[2])) / f - cam[1]) / (LENS_K * z)];
}

/** A phone and the small views show fewer dots of the same crowd (the rows are in random order). */
export const SHARE: Record<Kind, number> = { wide: 1, phone: 0.6, door: 0.42 };
const TRAIL: Record<Kind, number> = { wide: 18, phone: 12, door: 12 };

/** Reads a file of ways. `most`: the most rows a texture can hold here. */
export async function readWays(buf: ArrayBuffer, kind: Kind, most: number, air: Air, picture: Grid, turns = new Turns()): Promise<AirData> {
	if (buf.byteLength < 16) throw new Error('ways: too short');
	const head = new Float32Array(buf, 0, 4), trail = TRAIL[kind];
	const all = head[0], steps = head[1], period = head[2], gap = head[3];
	// a file that does not hold what its head says fails the load, as a missing one does
	const ok = (n: number) => Number.isInteger(n) && n > 0;
	const time = (n: number) => Number.isFinite(n) && n > 0;
	if (!ok(all) || !ok(steps) || steps < 2 || steps > most || !time(period) || !time(gap) || buf.byteLength < 16 + all * 24 + all * steps * 6)
		throw new Error('ways: not a file of ways');
	let o = 16;
	const meta = new Float32Array(buf, o, all * 4);
	o += all * 16;
	const rnd = new Float32Array(buf, o, all);
	o += all * 4;
	const size = new Float32Array(buf, o, all);
	o += all * 4;
	const uv = new Uint16Array(buf, o, all * steps * 2);
	o += all * steps * 4;
	const qs = new Uint8Array(buf, o, all * steps * 2);
	const rows = Math.min(most, Math.round(all * SHARE[kind]));
	const tex = new Float32Array(rows * steps * 4);
	for (let i = 0; i < rows * steps; i++) {
		if (i % 4096 === 0 && turns.due()) await turns.rest();
		const c = qs[i * 2 + 1];
		tex[i * 4] = U0 + (uv[i * 2] / 65535) * (U1 - U0);
		tex[i * 4 + 1] = V0 + (uv[i * 2 + 1] / 65535) * (V1 - V0);
		tex[i * 4 + 2] = (qs[i * 2] / 255) * 1.6;
		tex[i * 4 + 3] = c === 0 ? 0 : c < 128 ? 2 + (c - 1) / 126 : 4 + (c - 128) / 127;
	}
	const a = new Float32Array(rows * trail * 4), b = new Float32Array(rows * trail * 4);
	for (let r = 0; r < rows; r++) {
		if (turns.due()) await turns.rest();
		for (let j = 0; j < trail; j++) {
			const k = (r * trail + j) * 4;
			a[k] = r;
			a[k + 1] = j;
			a[k + 2] = meta[r * 4];
			a[k + 3] = meta[r * 4 + 1];
			b[k] = rnd[r];
			b[k + 1] = size[r];
			b[k + 2] = meta[r * 4 + 2];
			b[k + 3] = meta[r * 4 + 3];
		}
	}
	// the photograph behind the glass, cell by cell
	const [u0, u1, v0, v1] = air.room, { w, h, data } = picture;
	const i0 = Math.floor(u0 * w), i1 = Math.ceil(u1 * w), j0 = Math.floor(v0 * h), j1 = Math.ceil(v1 * h);
	const pane = new Uint8Array((i1 - i0) * (j1 - j0));
	for (let j = j0; j < j1; j++)
		for (let i = i0; i < i1; i++) {
			const p = (j * w + i) * 4;
			pane[(j - j0) * (i1 - i0) + i - i0] = 0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2];
		}
	return { rows, all, steps, trail, tex, count: rows * trail, a, b, period, gap, pane: { w: i1 - i0, h: j1 - j0, data: pane } };
}

const smoother = (x: number) => {
	const t = Math.min(1, Math.max(0, x));
	return t * t * t * (t * (6 * t - 15) + 10);
};

/** seconds on the place's clock: the room's light goes over to its air (from, until), and the view draws back */
const LOOSE = [0.7, 2.9], BACK = [2.2, 6.5];
/** and what is written into the picture comes in: at the open window as long as it is seen from close by, then where the air
 *  goes out, the wind, and what the window brings */
export const BEAT = { comes: 1.7, leaves: 4.7, wind: 5.6, tell: 6.9 };
/** how far from the person the eye is at first, and where on the view they are (shares of its width and height) */
const FROM: Record<Kind, number> = { wide: 1.45, phone: 0.95, door: 1 };
const SPOT: Record<Kind, [number, number]> = { wide: [0.6, 0.47], phone: [0.54, 0.44], door: [0.5, 0.5] };
/** how much larger than on the plate the picture is there (its finer cut is made for this) */
export const closer = (air: Air, kind: Kind) => air.first.at[2] / FROM[kind];

export type AirState = {
	/** where the eye stands beside its own place, and how far the picture is moved on the view (CSS px) */
	cam: [number, number, number];
	shift: [number, number];
	/** 0 the light of the room is on its walls · 1 its air has it */
	loose: number;
	/** 1 close to the person … 0 the whole place is seen */
	near: number;
	/** how far the finer cut of the photograph is what is drawn */
	fine: number;
	/** how far the wind has come over the picture, from the right (0…1) */
	front: number;
};

/** `t`: how far its story has got; `run`: how long the place has been seen. `opens`: it opens on the person (its door and the
 *  head of the area's page show the whole of it from the start). */
export function airAt(t: number, run: number, kind: Kind, opens: boolean, air: Air, plate: { aspect: number; horizon: number }, lens: { f: number; shift: [number, number] }, w: number, h: number): AirState {
	const near = opens ? 1 - smoother((t - BACK[0]) / (BACK[1] - BACK[0])) : 0;
	const shift: [number, number] = [0, 0], cam: [number, number, number] = [kind === 'door' ? 0 : 0.035 * Math.sin((run * 2 * Math.PI) / 31) * (1 - near), 0, 0];
	if (near > 0) {
		const [u, v, z] = air.first.at, x = (u - 0.5) * plate.aspect * LENS_K * z, y = -(v - plate.horizon) * LENS_K * z;
		// each step back is the same share of the way that is left, as an eye sees it. The eye stands before the person, at
		// its own height over the ground, and the picture is moved so that the person goes in one smooth line from where
		// they are at first to where the photograph has them
		const d = z * (FROM[kind] / z) ** near, mid = [w / 2 + lens.shift[0], h / 2 + lens.shift[1]];
		const sx = mid[0] + (lens.f * x) / z, sy = mid[1] - (lens.f * y) / z;
		cam[0] += x * near;
		cam[2] = z - d;
		shift[0] = sx + (SPOT[kind][0] * w - sx) * near - (mid[0] + (lens.f * x * (1 - near)) / d);
		shift[1] = sy + (SPOT[kind][1] * h - sy) * near - (mid[1] - (lens.f * y) / d);
	}
	const fine = Math.min(1, Math.max(0, (near - 0.3) / 0.4));
	return {
		cam,
		shift,
		loose: smoother((t - LOOSE[0]) / (LOOSE[1] - LOOSE[0])),
		near,
		fine: fine * fine * (3 - 2 * fine),
		front: kind === 'door' ? (t - 0.2) * 0.8 : (t - 3.3) * 0.52
	};
}

export const windVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
layout(location = 0) in vec4 aA;   // row of the way, place in the trail (0 the head), moment it is let go (s), life (s)
layout(location = 1) in vec4 aB;   // random, size factor (+2: a slow one), share of the life it takes to appear, share at which it starts to go

uniform sampler2D uWays;    // one row for each way: u, v of the plate, speed, 0 gone · 2 + warmth outdoors · 4 + warmth in the room
uniform sampler2D uPane;    // how bright the photograph is behind the glass
uniform float uSteps;       // samples in a row
uniform float uTrail;       // dots in a trail
uniform float uWork;
uniform float uPeriod;      // the field comes again after this (s)
uniform float uGap;         // seconds between the dots of a trail
uniform float uAlpha;
uniform float uDot;         // diameter of a head (CSS px)
uniform float uGain;
uniform float uFront;       // how far the wind has come
uniform float uLoose;       // the light of the room is in its air
uniform vec3 uPlate;        // aspect, horizon, plate height ÷ distance
uniform vec4 uNear;         // distance of the near building and of the far one, and the u between which one gives way to the other
uniform vec4 uRoom;         // u from, to, v from, to
uniform vec4 uSeat;         // the person in it: u, v, and how far the light around them reaches
uniform vec4 uHide;         // the near building hides what stands behind it: x of its right end, y of its foot and of its roof, z
${common}
${hushed}

vec4 at(int row, int i) { return texelFetch(uWays, ivec2(clamp(i, 0, int(uSteps + 0.5) - 1), row), 0); }

// the wind: deep blue where the air stands, the colour of the area, nearly white where it is fastest
const vec3 STILL = vec3(0.17, 0.30, 0.80), BLOWS = vec3(0.19, 0.84, 0.82), FAST = vec3(0.92, 0.99, 1.0);
// the room: cold air, air as it should be, warm air
const vec3 COLD = vec3(0.30, 0.62, 1.0), MILD = vec3(1.0, 0.83, 0.62), WARM = vec3(1.0, 0.60, 0.22);

void main() {
	if (uAlpha <= 0.001) { cull(); return; }
	float life = aA.w, late = aB.y > 2.0 ? 4.5 : 1.0;
	float s = mod(uWork - aA.z, uPeriod) / life;
	if (s > 1.0) { cull(); return; }
	// each dot of the trail is where the head was a moment before
	float e = s - aA.y * uGap * late / life;
	if (e < 0.0) { cull(); return; }
	float x = e * (uSteps - 1.0), i0 = floor(x), f = x - i0;
	int row = int(aA.x + 0.5), i = int(i0);
	vec4 b = at(row, i), c = at(row, i + 1);
	if (b.w < 0.5 || c.w < 0.5) { cull(); return; }
	vec4 a = at(row, i - 1), d = at(row, i + 2);
	if (i == 0) a = b * 2.0 - c;
	if (d.w < 0.5) d = c * 2.0 - b;
	// (a curve through the samples: an eddy is round)
	vec2 p = 0.5 * (2.0 * b.xy + (c.xy - a.xy) * f + (2.0 * a.xy - 5.0 * b.xy + 4.0 * c.xy - d.xy) * f * f + (3.0 * b.xy - a.xy - 3.0 * c.xy + d.xy) * f * f * f);
	bool room = (f < 0.5 ? b.w : c.w) > 3.5;
	float speed = mix(b.z, c.z, f), warm = mix(b.w - (b.w > 3.5 ? 4.0 : 2.0), c.w - (c.w > 3.5 ? 4.0 : 2.0), f);

	float z = room ? uNear.x + 0.05 : mix(uNear.x, uNear.y, smoothstep(uNear.z, uNear.w, p.x));
	vec3 q = vec3((p.x - 0.5) * uPlate.x * uPlate.z * z, -(p.y - uPlate.y) * uPlate.z * z, z);
	float shown = room ? 1.0 : seen(q, uHide);
	if (shown <= 0.0) { cull(); return; }
	q -= uCam;
	if (q.z < 0.06) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -40.0 || scr.x > uRes.x + 40.0 || scr.y < -40.0 || scr.y > uRes.y + 40.0) { cull(); return; }

	float tail = 1.0 - aA.y / uTrail;
	float vis = smoothstep(0.0, aB.z, s) * (1.0 - smoothstep(aB.w, 1.0, s)) * shown;
	vec3 col;
	float alpha, grow;
	if (room) {
		// it moves behind the glass: the frames and the person stand before it
		float lum = textureLod(uPane, (p - uRoom.xz) / (uRoom.yw - uRoom.xz), 0.0).r;
		vec2 by = (p - uSeat.xy) / (uSeat.zw * 1.15);
		vis *= smoothstep(0.09, 0.22, lum) * uLoose * (1.0 - 0.92 * exp(-dot(by, by)));
		// (most of the room is a little warm: the scale is drawn out there, so that the layers part)
		warm = pow(clamp(warm, 0.0, 1.0), 1.7);
		col = warm < 0.4 ? mix(COLD, MILD, warm * 2.5) : mix(MILD, WARM, (warm - 0.4) / 0.6);
		alpha = 0.62;
		grow = 1.0;
	} else {
		// the plate has an edge; the air ends with it
		vis *= smoothstep(0.0, 0.06, p.y) * smoothstep(0.0, 0.03, p.x) * smoothstep(0.0, 0.03, 1.0 - p.x);
		vis *= smoothstep(0.0, 0.2, uFront - (1.02 - p.x) + 0.12 * aB.x);
		float k = smoothstep(0.10, 1.22, sqrt(speed));
		col = k < 0.5 ? mix(STILL, BLOWS, k * 2.0) : mix(BLOWS, FAST, k * 2.0 - 1.0);
		alpha = mix(0.34, 1.0, pow(k, 0.9));
		grow = mix(0.72, 1.25, k);
		// between the buildings, below the near roof, it tells how warm it is, as in the room it goes into and comes from
		float lane = smoothstep(uNear.z - 0.02, uNear.z + 0.015, p.x) * (1.0 - smoothstep(uNear.w, uNear.w + 0.02, p.x)) * smoothstep(uRoom.z - 0.09, uRoom.z + 0.01, p.y);
		col = mix(col, COLD, lane);
		alpha = mix(alpha, 0.55, lane);
		// what comes out of the room is still warm
		float w = smoothstep(0.02, 0.6, warm);
		col = mix(col, WARM, w);
		alpha = mix(alpha, 0.8, w);
	}
	float size = uDot * (aB.y > 2.0 ? aB.y - 2.0 : aB.y) * mix(0.5, 1.0, tail) * grow * pow(uNear.x / min(q.z, uNear.x), 0.6);
	// the air runs on to the top of the screen, but under the head line and under the words it keeps little of its light
	finish(scr, size, 0.0, col * uGain, alpha * vis * pow(tail, 1.25) * uAlpha * quiet(scr), 1.0);
}
`;
