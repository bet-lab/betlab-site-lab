// The fourth place: a neighbourhood that stands on the warmth of its ground.
//
// The view goes down to the grass, the lawn sinks away, and under the line of the ground the earth lies open: a deep
// room of dots, glowing like embers with the heat the summer left there. From the foot of every building pipes run out
// and down into it, a leg down and a leg up, as the roots of a tree do. On a winter's night what goes down is cold; it
// takes up the warmth of the ground and comes back amber, and when it reaches a building its windows brighten, floor by
// floor. The ground around the pipes cools from the inside out. In summer it all runs the other way, and the ground is
// filled again. A year goes by in the time of a few breaths.
//
// The warmth of the ground is computed: every pipe is a line source whose heat goes in and out with the year, and the
// ground answers with a wave that dies away and lags behind the further it is from the pipe (the steady periodic
// solution, K0 of a complex argument, summed over all the pipes near a dot).
import { EYE, LENS_K, mulberry32, type Grid } from './cloud.js';
import type { Kind } from './places.js';
import { common } from './shaders.js';

const GROUND = -EYE;
/** how high the eye stands over the ground once it has gone down to it */
const LOW = 0.022;
/** the pieces a pipe is drawn in, there and back */
export const PIPE = 72;
/** flakes of snow in the air */
export const FLAKES = 2600;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const smoother = (x: number) => {
	const t = clamp(x);
	return t * t * t * (t * (6 * t - 15) + 10);
};

export type Earth = {
	/** the foot of each building, from one end to the other: x, z · x, z */
	feet: [number, number, number, number][];
	/** the ground the pipes reach: x from, to · z from, to */
	field: [number, number, number, number];
	/** the roofs on the plate, corner by corner (u, v) */
	roofs: [number, number][][];
};

export type EarthData = {
	/** x, y, z · rank (0…1) */
	pos: Float32Array;
	/** the ground's answer to the year (its part in step with it, and the part a quarter behind) · its own brightness · what it is (0 the ground, 1 what lies on it, 2 a roof) */
	heat: Float32Array;
	count: number;
	/** the pipes: x, z of the foot, x, z of the bottom · how deep, half the distance of the legs, its building's turn, how late it starts */
	a: Float32Array;
	b: Float32Array;
	pipes: number;
};

/** threads between a building and the next */
const STRANDS = 7;
/** The first water goes round everywhere at once. From then on the buildings take turns: how much later than the first of
 *  them each one's light sets out (in rounds). */
const TURN = [0.28, 0, 0.56, 0.84];
/** what a building has to spare goes to a neighbour: from which to which */
const GIVES = [[1, 0], [1, 2], [2, 3]];

type Pipe = { foot: [number, number]; end: [number, number]; deep: number; gap: number; turn: number; late: number };

/** a pipe's way down: the control points of its curve */
const curveOf = (p: Pipe): [number, number, number][] => {
	const [ax, az] = p.foot, [dx, dz] = p.end, at = (k: number, y: number): [number, number, number] => [ax + (dx - ax) * k, GROUND - y, az + (dz - az) * k];
	return [at(0, 0), at(0.42, 0.05), at(0.96, p.deep * 0.3), at(1, p.deep)];
};
const onCurve = (c: [number, number, number][], t: number): [number, number, number] => {
	const s = 1 - t, w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
	return [0, 1, 2].map((i) => c[0][i] * w[0] + c[1][i] * w[1] + c[2][i] * w[2] + c[3][i] * w[3]) as [number, number, number];
};

/** K0 of x(1 + i), for x > 0 */
function k0(x: number): [number, number] {
	if (x > 1.6) {
		// the first terms of the series for large arguments: sqrt(pi / 2z) e^-z (1 - 1/8z + 9/128z²)
		const m = Math.SQRT2 * x, phi = Math.PI / 4, r = Math.sqrt(Math.PI / (2 * m)) * Math.exp(-x), a = -x - phi / 2;
		const u = 1 / (8 * m), v = 9 / (128 * m * m);
		const re = 1 - u * Math.cos(phi) + v * Math.cos(2 * phi), im = u * Math.sin(phi) - v * Math.sin(2 * phi);
		return [r * (Math.cos(a) * re - Math.sin(a) * im), r * (Math.sin(a) * re + Math.cos(a) * im)];
	}
	// for small ones: -(ln(z/2) + g) I0(z) + z²/4 + 3z⁴/128 …, with z² = 2ix²
	const q = (x * x) / 2, ln = Math.log((Math.SQRT2 * x) / 2) + 0.5772156649, pi4 = Math.PI / 4;
	const i0re = 1 - (q * q) / 4, i0im = q - (q * q * q) / 36;
	return [-(ln * i0re - pi4 * i0im) - (3 * q * q) / 8, -(ln * i0im + pi4 * i0re) + q - (11 * q * q * q) / 216];
}

/** `dots`: dots of the ground. */
export function buildEarth(e: Earth, plate: { aspect: number; horizon: number }, depth: Grid, dots: number, seed: number): EarthData {
	const rand = mulberry32(seed), gauss = () => Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-9))) * Math.cos(2 * Math.PI * rand());
	const [x0, x1, z0, z1] = e.field;

	// the pipes end on a loose grid under the lawn; each comes from the building nearest to its end
	const pipes: Pipe[] = [];
	const across = 0.37, along = 0.43, rows = Math.round((z1 - z0) / along), cols = Math.round((x1 - x0) / across);
	for (let j = 0; j <= rows; j++)
		for (let i = 0; i <= cols; i++) {
			const x = x0 + ((x1 - x0) * (i + (j & 1 ? 0.25 : -0.25))) / cols + gauss() * 0.035, z = z0 + ((z1 - z0) * j) / rows + gauss() * 0.05;
			let best = Infinity, foot: [number, number] = [0, 0], turn = 0;
			for (const [n, [ax, az, bx, bz]] of e.feet.entries()) {
				const l = (bx - ax) ** 2 + (bz - az) ** 2, t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l), k = 0.5 + (t - 0.5) * 0.6 + gauss() * 0.04;
				const p: [number, number] = [ax + (bx - ax) * k, az + (bz - az) * k], d = Math.hypot(p[0] - x, p[1] - z);
				if (d < best) [best, foot, turn] = [d, p, TURN[n]];
			}
			pipes.push({ foot, end: [x, z], deep: 1.05 + 0.34 * rand(), gap: 0.013 + 0.005 * rand(), turn, late: 0.04 * best + 0.04 * rand() });
		}

	// where each pipe is at a depth
	const LEVELS = 40, most = 1.5;
	const ways = pipes.map((p) => {
		const c = curveOf(p), at: [number, number][] = [];
		let k = 0, was = onCurve(c, 0);
		for (let l = 0; l <= LEVELS; l++) {
			const y = GROUND - (most * l) / LEVELS;
			let now = was;
			while (k < 1 && now[1] > y) {
				k = Math.min(1, k + 0.004);
				now = onCurve(c, k);
			}
			was = now;
			at.push([now[0], now[2]]);
		}
		return at;
	});
	/** how far the year's warmth gets into the ground (where it is down to a third) */
	const REACH = 0.125, unit = k0(0.03 / REACH), norm = 1 / Math.hypot(...unit);
	const answer = (x: number, y: number, z: number): [number, number] => {
		const l = Math.min(LEVELS - 1e-3, Math.max(0, ((GROUND - y) / most) * LEVELS)), i = Math.floor(l), f = l - i;
		let re = 0, im = 0;
		pipes.forEach((p, n) => {
			const a = ways[n][i], b = ways[n][i + 1], px = a[0] + (b[0] - a[0]) * f, pz = a[1] + (b[1] - a[1]) * f;
			const below = Math.max(0, GROUND - p.deep - y), r = Math.hypot(px - x, pz - z, below);
			if (r > 6 * REACH) return;
			const [u, v] = k0(Math.max(0.03, r) / REACH);
			re += u;
			im += v;
		});
		return [re * norm, im * norm];
	};

	const pos: number[] = [], heat: number[] = [];
	const put = (x: number, y: number, z: number, h: [number, number], own: number, what: number) => {
		pos.push(x, y, z, rand());
		heat.push(h[0], h[1], own, what);
	};
	// the ground lies in layers, a little uneven: some of them show
	const beds = [0.2, 0.37, 0.62, 0.8, 1.12, 1.42];
	const bed = (x: number, z: number, k: number) => beds[k] + 0.035 * Math.sin(x * 1.7 + z * 0.9 + k * 2.1) + 0.02 * Math.sin(x * 4.3 - z * 2.2 + k);
	for (let i = 0; i < dots; i++) {
		const kind = rand();
		let x: number, y: number, z: number, own = 0.5 + 0.5 * rand();
		if (kind < 0.64) {
			// around the pipes
			const n = Math.floor(rand() * pipes.length), d = 0.03 + (pipes[n].deep + 0.1) * Math.pow(rand(), 0.85);
			const l = Math.min(LEVELS - 1e-3, (d / most) * LEVELS), k = Math.floor(l), [px, pz] = ways[n][k];
			const r = 0.012 - 0.1 * Math.log(1 - 0.97 * rand()), phi = rand() * 2 * Math.PI;
			x = px + r * Math.cos(phi);
			z = pz + r * Math.sin(phi);
			y = GROUND - d;
		} else {
			// the ground at large, as many dots on every part of the view
			z = 1.5 + 6.2 * Math.pow(rand(), 0.8);
			x = (rand() * 2 - 1) * (0.62 * z + 0.3);
			const k = Math.floor(rand() * beds.length);
			if (kind < 0.8) {
				y = GROUND - bed(x, z, k) - Math.abs(gauss()) * 0.008;
				own *= 1.5;
			} else y = GROUND - 0.01 - 1.7 * Math.pow(rand(), 1.15);
		}
		if (z < 0.9) continue;
		put(x, y, z, answer(x, y, z), own, 0);
	}
	// what lies on the ground: grass, and snow in winter
	for (let i = 0; i < dots * 0.14; i++) {
		const z = 1.3 + 5 * rand();
		put((rand() * 2 - 1) * (0.62 * z + 0.3), GROUND + 0.002 + 0.005 * rand(), z, [0, 0], 0.4 + 0.6 * rand(), 1);
	}
	// the roofs, where the plate has them
	const zOf = (u: number, v: number) => {
		const o = (Math.min(depth.h - 1, Math.floor(v * depth.h)) * depth.w + Math.min(depth.w - 1, Math.max(0, Math.floor(u * depth.w)))) * 4;
		return Math.min(13, 0.5 / Math.max((depth.data[o] * 256 + depth.data[o + 1]) / 65535, 1e-4));
	};
	for (const r of e.roofs)
		for (let i = 0; i < dots * 0.045; i++) {
			const s = rand(), t = rand(), at = (k: 0 | 1) => (r[0][k] * (1 - s) + r[1][k] * s) * (1 - t) + (r[3][k] * (1 - s) + r[2][k] * s) * t, u = at(0), v = at(1), z = zOf(u, v);
			if (z > 9) continue;
			// (how far along the roof it lies: the sun goes over it from one side to the other)
			put((u - 0.5) * plate.aspect * LENS_K * z, -(v - plate.horizon) * LENS_K * z, z, [s, t], 0.5 + 0.5 * rand(), 2);
		}

	const shared = GIVES.length * STRANDS;
	const a = new Float32Array((pipes.length + shared) * 4), b = new Float32Array((pipes.length + shared) * 4);
	pipes.forEach((p, i) => {
		a.set([p.foot[0], p.foot[1], p.end[0], p.end[1]], i * 4);
		b.set([p.deep, p.gap, p.turn, p.late], i * 4);
	});
	// what a building has to spare goes to its neighbour: threads that hang between their feet (a depth under 0 says so)
	for (let k = 0; k < shared; k++) {
		const [from, to] = GIVES[Math.floor(k / STRANDS)], s = (k % STRANDS) / (STRANDS - 1), i = pipes.length + k;
		const at = (n: number, other: number): [number, number] => {
			const [ax, az, bx, bz] = e.feet[n];
			// (the first and the last building stand along the view: their end further off is the nearer to the neighbour)
			const q = n === 0 || n === e.feet.length - 1 ? 1 - 0.55 * s : other > n ? 0.86 - 0.5 * s : 0.14 + 0.5 * s;
			return [ax + (bx - ax) * q, az + (bz - az) * q];
		};
		a.set([...at(from, to), ...at(to, from)], i * 4);
		b.set([-0.09 - 0.24 * s, 0.1 + 0.5 * s, TURN[from], 0.1 * s], i * 4);
	}
	return { pos: Float32Array.from(pos), heat: Float32Array.from(heat), count: pos.length / 4, a, b, pipes: pipes.length + shared };
}

/** seconds on the place's clock: the view goes down to the ground (from, until); the first water sets out; how long it
 *  takes to go round, and how long from then on; how long a year takes; the angle of the year the scene starts at */
const DOWN = [0.15, 2.2], OUT = 0.85, FIRST = 3.7, ROUND = 4.4, YEAR = 21, AUTUMN = 1.85;
/** the light of the next round sets out when the last one is home (in rounds) */
const EVERY = 1.12;
/** how long ago the light of a round went by a point of the way (in rounds) */
const since = (past: number, turn: number) => (past < EVERY + turn ? past : (past - turn) % EVERY);

export type EarthState = {
	/** how far the view has gone down (0…1), and how far the ground has opened */
	down: number;
	open: number;
	/** where the eye stands then */
	cam: [number, number, number];
	/** the lens that shows the whole (CSS px) */
	f: number;
	shift: [number, number];
	/** the year: cos, sin (1, 0 is the height of summer) */
	year: [number, number];
	/** how many rounds have gone by since the first water set out */
	turn: number;
	snow: number;
	cover: number;
	/** where the sun stands over the roofs (0…1), and how strong it is */
	sun: [number, number];
	/** the windows: how bright over the front of the warmth, and under it · y of that front */
	hearth: [number, number, number];
	/** and how much brighter in each building, while the warmth comes home to it */
	glow: [number, number, number, number];
};

/** The lens for a view `w` × `h`: the buildings stand on the line of the ground in its upper part, the earth fills the rest. */
function lensOf(kind: Kind, w: number, h: number): { f: number; shift: [number, number] } {
	if (kind === 'door') {
		const f = Math.min(4.3 * w, 1.9 * h);
		return { f, shift: [(-0.78 / 5.9) * f, (0.4 - 0.5) * h] };
	}
	const f = Math.max(0.99 * w, Math.min(2.02 * w, 1.77 * h)), head = kind === 'phone' ? 56 : 64;
	// (a roof's top stands about a sixth of the focal length over the ground's line)
	return { f, shift: [0, head + Math.min(34, h * 0.04) + 0.172 * f - h / 2] };
}

export function earthAt(t: number, kind: Kind, w: number, h: number, cam: [number, number, number]): EarthState {
	const down = smoother((t - DOWN[0]) / (DOWN[1] - DOWN[0]));
	const th = AUTUMN + (Math.max(0, t - OUT) * 2 * Math.PI) / YEAR, year: [number, number] = [Math.cos(th), Math.sin(th)], winter = -year[0];
	// (the first water gathers speed as it sets out)
	const x = (t - OUT) / FIRST, soft = 0.16;
	const turn = x <= 0 ? 0 : x < 1 ? (x < soft ? (x * x) / (2 * soft) : x - soft / 2) / (1 - soft / 2) : 1 + (t - OUT - FIRST) / ROUND;
	// (the eye drifts from side to side: that is what tells the depth)
	const sway = 0.16 * Math.sin((t * 2 * Math.PI) / 23) * down;
	const cold = smooth(-0.35, 0.5, winter), first = turn < 1.6;
	const warm = first ? 0.98 : 0.6 + 0.38 * cold;
	const dark = 1 - 0.72 * smooth(0.5, 1.9, t);
	return {
		down,
		open: smooth(0.45, 0.96, down),
		cam: [cam[0] + sway, cam[1] + (GROUND + LOW - cam[1]) * down, cam[2]],
		...lensOf(kind, w, h),
		year,
		turn,
		snow: smooth(-0.05, 0.4, winter),
		cover: smooth(-0.1, 0.75, Math.cos(th - 0.55 - Math.PI)),
		sun: [((th / (2 * Math.PI)) * 9) % 1, smooth(0.15, 0.7, year[0])],
		hearth: [first ? dark : warm, warm, first ? -0.35 + 1.75 * smooth(0.98, 1.36, turn) : 9],
		glow: TURN.map((o) => {
			const d = since(turn - 1.04, o);
			return 1 + 0.36 * cold * (d > 0 ? smooth(0, 0.08, d) * Math.exp(-3 * d) : 0);
		}) as EarthState['glow']
	};
}

const lit = /* glsl */ `
uniform vec2 uYear;       // the year: cos, sin (1, 0 is the height of summer)
uniform float uOpen;      // how far the ground has opened
uniform float uAlpha;
const float GROUND = ${GROUND};
// cold · neither · warm (white: how white it is where it is neither)
vec3 toneOf(float t, float white) {
	vec3 c = mix(vec3(0.24, 0.56, 1.0), vec3(1.0, 0.52, 0.16), smoothstep(-0.55, 0.55, t));
	return mix(c, vec3(1.0, 0.86, 0.76), white * exp(-t * t * 9.0));
}
// the words stand in the ground: it goes quiet under all of them and a way around them, sooner than they come in
float quiet(vec2 p) {
	vec2 d = max(abs(p - uText.xy) - uText.zw, 0.0) / vec2(170.0, 130.0);
	float a = 1.0 - uTextA;
	return 1.0 - 0.94 * (1.0 - a * a * a) * (1.0 - smoothstep(0.0, 1.0, length(d)));
}
`;

export const soilVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPos;
layout(location = 1) in vec4 aHeat;
uniform float uDot;
uniform float uK;         // the view's size against the one the numbers were set for
uniform float uGain;
uniform float uShare;
uniform vec2 uWeather;    // how much snow lies · how strong the sun is
uniform float uSun;       // where it stands
${common}
${lit}

void main() {
	float what = aHeat.w;
	if (aPos.w > uShare) { cull(); return; }
	vec3 q = aPos.xyz - uCam;
	if (q.z < 0.5) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -40.0 || scr.x > uRes.x + 40.0 || scr.y < -40.0 || scr.y > uRes.y + 40.0) { cull(); return; }
	float r = fract(aPos.w * 917.0), al, core;
	vec3 col;
	if (what < 0.5) {
		// (away from the pipes the ground is warmer than a winter's night, all year round)
		float t = 0.50 + 0.66 * (aHeat.x * uYear.x - aHeat.y * uYear.y), k = clamp(abs(t), 0.0, 1.2);
		vec3 rock = vec3(0.058, 0.064, 0.080) * aHeat.z;
		// the warmth breathes a little from dot to dot, as embers do
		float ember = 0.78 + 0.22 * sin(uTime * (0.5 + r) + r * 60.0);
		col = rock + toneOf(t * 4.0, 0.1) * pow(k, 1.35) * (0.42 + 0.95 * r * r) * ember;
		al = uOpen * smoothstep(0.5, 1.4, q.z) * (1.0 - smoothstep(4.5, 9.0, q.z));
		core = uDot * (0.46 + 0.34 * r + 0.28 * k) * pow(5.0 / q.z, 0.4);
	} else if (what < 1.5) {
		// (seen from so low the ground is a line: it turns white with the snow)
		col = mix(vec3(0.13, 0.17, 0.10), vec3(0.86, 0.92, 1.0) * 0.44, uWeather.x) * aHeat.z;
		al = uOpen * 0.9;
		core = uDot * (0.6 + 0.4 * r);
	} else {
		// the sun goes over the panels
		float d = aHeat.x + aHeat.y * 0.35 - uSun * 1.7 + 0.2, sheen = exp(-d * d * 14.0) + 0.14;
		col = vec3(1.0, 0.66, 0.26) * sheen * uWeather.y * 0.8 + vec3(0.70, 0.80, 1.0) * uWeather.x * 0.34 * aHeat.z;
		al = 1.0;
		core = uDot * (0.66 + 0.4 * r);
	}
	float energy, soft;
	float size = lens(max(core, 0.8), q.z, energy, soft);
	al *= thin(energy, r);
	if (al * uAlpha <= 0.002) { cull(); return; }
	finish(scr, size, soft, col * uGain, al * uAlpha * quiet(scr), 0.0);
}
`;

// The pipes: from the foot of a building down into the ground, round at the bottom, and back up beside themselves.
export const pipeVert = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec4 aA;     // x, z of the foot · x, z of the bottom
layout(location = 1) in vec4 aB;     // how deep · half the distance of the legs · its building's turn · how late it starts
uniform float uTurn;                 // rounds since the first water set out
uniform float uWide;                 // width of a pipe (CSS px)
uniform float uAura;                 // 1: the light around it
${common}
${lit}
out float vAcross;
out float vHalf;
const float EVERY = ${EVERY};
// when the water is at a point of its way (in rounds; it comes up a little slower than it goes down), and the other way about
float when(float s) { return s < 0.5 ? 0.86 * s : 0.43 + 1.14 * (s - 0.5); }
float where(float t) { return t < 0.43 ? t / 0.86 : 0.5 + (t - 0.43) / 1.14; }
// the light of a round: a bright front, and a glow that dies away behind it. The first goes round everywhere at once,
// then the buildings take turns
float light(float past, float turn, float tail) {
	if (past < 0.0) return exp(-past * past / 0.0032);
	bool one = past < EVERY + turn;
	float d = one ? past : mod(past - turn, EVERY), next = (one ? EVERY + turn : EVERY) - d;
	return exp(-d * tail) + exp(-next * next / 0.0032);
}
vec3 way(float s) {
	if (aB.x < 0.0) {
		// a thread between two neighbours hangs in the ground, and out toward the eye
		float sag = 4.0 * s * (1.0 - s);
		return vec3(mix(aA.x, aA.z, s), GROUND + aB.x * sag, mix(aA.y, aA.w, s) - aB.y * sag);
	}
	float u = 1.0 - abs(2.0 * s - 1.0), side = s < 0.5 ? -1.0 : 1.0, k = min(u / 0.97, 1.0), m = 1.0 - k;
	vec3 a = vec3(aA.x, GROUND, aA.y), d = vec3(aA.z, GROUND - aB.x, aA.w);
	vec3 b = vec3(mix(a.xz, d.xz, 0.42), GROUND - 0.05).xzy, c = vec3(mix(a.xz, d.xz, 0.96), GROUND - aB.x * 0.3).xzy;
	vec3 p = a * m * m * m + 3.0 * b * m * m * k + 3.0 * c * m * k * k + d * k * k * k;
	float bend = clamp((u - 0.97) / 0.03, 0.0, 1.0) * 1.5707963;
	// (the legs leave the building side by side and keep their distance)
	p.x += side * aB.y * cos(bend);
	p.y -= aB.y * sin(bend);
	return p;
}
void main() {
	vSoft = 0.0; vPx = 1.0; vAcross = 0.0; vHalf = 1.0; vAlpha = 0.0; vCol = vec3(0.0);
	float x = float(gl_VertexID >> 1) / ${PIPE}.0 * 2.0 - 1.0, edge = float(gl_VertexID & 1) * 2.0 - 1.0;
	// (more pieces where it turns)
	bool between = aB.x < 0.0;
	float s = between ? 0.5 + 0.5 * x : 0.5 + 0.5 * sign(x) * pow(abs(x), 1.55);
	gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
	float gone = uTurn - aB.w, head = between ? 2.0 : where(gone);
	if (head <= 0.0 || uOpen <= 0.0) return;
	float drawn = smoothstep(0.0, 0.03, head - s);
	// (what is not there yet waits where the water is)
	s = min(s, head);
	float ds = s < 0.5 ? 0.004 : -0.004;
	vec3 q = way(s) - uCam, n3 = way(s + ds) - uCam;
	if (q.z < 0.5 || n3.z < 0.5) return;
	vec2 c = toScreen(q), n = (toScreen(n3) - c) * sign(ds);
	n = vec2(-n.y, n.x) / max(length(n), 1e-4);
	float season = clamp(uYear.x * 2.2, -1.0, 1.0), t = season * (1.0 - 2.0 * s) * 1.7, a;
	if (between) {
		// (it sets out when the warmth has come home)
		t = 0.8;
		a = (0.10 + 1.1 * light(uTurn - 1.06 - aB.w - 0.4 * s, aB.z, 4.0)) * smoothstep(1.0, 1.1, uTurn) * smoothstep(0.0, 0.02, s) * smoothstep(0.0, 0.02, 1.0 - s);
	} else {
		// the light goes round with the water, in all the pipes of a building together: down one leg, and up the other
		float past = gone - when(s), first = 1.0 - smoothstep(0.9, 1.1, past);
		a = 0.15 + (1.6 + 0.8 * smoothstep(-0.2, 0.6, t)) * light(past, aB.z, 3.4) * (0.3 + 0.7 * smoothstep(0.0, 0.5, abs(season)));
		a += first * (0.10 + 0.6 * exp(-max(past, 0.0) * 3.6));
	}
	float far = (1.0 - smoothstep(4.0, 9.0, q.z)) * smoothstep(0.6, 1.7, q.z);
	a *= drawn * far * uOpen;
	float wide = uWide * clamp(5.0 / q.z, 0.6, 1.9);
	if (uAura > 0.5) {
		wide = 0.17 / q.z * uF;
		a *= (between ? 0.05 : 0.085) * smoothstep(0.0, 0.12, 1.0 - abs(2.0 * s - 1.0));
	}
	vHalf = 0.5 * wide * uDpr;
	vAcross = edge * (vHalf + 1.0);
	c += n * edge * (0.5 * wide + 1.0 / uDpr);
	float nav = (1.0 - smoothstep(uNav, uNav + 48.0, c.y)) * 0.8;
	vCol = toneOf(t, 0.55);
	vAlpha = a * uAlpha * quiet(c) * (1.0 - nav) * calm(c);
	gl_Position = vec4(c.x / uRes.x * 2.0 - 1.0, 1.0 - c.y / uRes.y * 2.0, 0.0, 1.0);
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

/** Snow over the neighbourhood; it ends on the ground. */
export const snowVert = /* glsl */ `#version 300 es
precision highp float;
uniform float uSnow;
uniform float uAlpha;
uniform float uK;
${common}
void main() {
	float id = float(gl_VertexID);
	float a = hash(vec2(id * 0.731, 1.3)), b = hash(vec2(id * 0.517, 7.1)), c = hash(vec2(id * 0.913, 3.7)), r = hash(vec2(id * 0.379, 5.9));
	if (r > uSnow) { cull(); return; }
	float z = 0.9 + 5.4 * c, high = 1.0 + 0.30 * z;
	float y = fract(b - uTime * (0.055 + 0.03 * a) / (0.55 + 0.16 * z)) * high + ${GROUND};
	float x = (a * 2.0 - 1.0) * (0.62 * z + 0.4) + 0.05 * sin(uTime * (0.4 + 0.5 * b) + b * 40.0) - 0.10 * (y - ${GROUND});
	vec3 q = vec3(x, y, z) - uCam;
	if (q.z < 0.4) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -20.0 || scr.x > uRes.x + 20.0 || scr.y < -20.0) { cull(); return; }
	float near = clamp(1.0 / q.z, 0.0, 1.2), size = mix(1.5, 6.2, near) * uK;
	float al = mix(0.85, 0.42, near) * smoothstep(0.0, 0.05, y - ${GROUND}) * smoothstep(0.0, 0.25, uSnow - r);
	finish(scr, size, smoothstep(0.35, 1.0, near) * 0.8, vec3(0.88, 0.92, 1.0), al * uAlpha, 1.0);
}
`;
