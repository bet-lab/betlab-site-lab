// The third place: what a roof lets go at night.
//
// Every dot that leaves here carries the same warmth, and none of it is lost on the way: as many dots drift off over
// the city as came out. What goes is what that warmth is worth. In the mouth of a flue it stands far above the air
// around it and could still be put to work; it glows. As it mixes with the night there is as much of it as ever, spread
// so thin that nothing can be done with it any more, and it has turned to ash. The colour is that worth.
//
// The view starts close to the flue of this roof and draws back over the machines beside it. Then the other roofs turn
// out to breathe the same way, one after another, as far as the city goes: from components to buildings to cities.
//
// A dot keeps nothing from one frame to the next. Where it is follows from when it came out: a plume that rises on its
// warmth and is bent by the wind, and eddies (the curl of a noise, each size of them as strong as the plume is wide
// there) that drift along with it.
import { LENS_K, mulberry32 } from './cloud.js';
import type { Kind } from './places.js';
import { common } from './shaders.js';

const smoother = (x: number) => {
	const t = Math.min(1, Math.max(0, x));
	return t * t * t * (t * (6 * t - 15) + 10);
};

/** flue: a round mouth under a rain cap · fan: a round one that turns what it blows · louver: a wall of slats · far: a
 *  flue on another roof */
export type VentKind = 'flue' | 'fan' | 'louver' | 'far';
export type Vent = {
	kind: VentKind;
	/** where it is on the plate, and how far off */
	at: [number, number, number];
	/** half its width (scene units) */
	r: number;
	/** what comes out of it is worth this much (1: the flue of a boiler) */
	grade: number;
	/** its share of the dots (parts) */
	many: number;
	/** when it starts to blow (s on the place's clock) */
	from: number;
};
export type Fire = {
	vents: Vent[];
	/** the wind (scene units a second: across, toward the eye) */
	wind: Record<Kind, [number, number]>;
	/** what stands before the far roofs: u from, to, the v of its top, and how far off it is */
	pipe: [number, number, number, number];
};

const KINDS: VentKind[] = ['flue', 'fan', 'louver', 'far'];
/** how long a dot is followed (s) */
const LIFE: Record<VentKind, number> = { flue: 7.5, fan: 3, louver: 5, far: 8 };
/** the most vents a place has */
export const VENTS = 24;

export type FireData = {
	/** when it comes out in its vent's round (0…1), where in the mouth (angle, distance from the middle), and a number of its own */
	seed: Float32Array;
	vent: Float32Array;
	count: number;
	/** x, y, z, half its width · worth, how long a dot is followed, when it starts, what kind it is */
	vents: Float32Array;
	pipe: [number, number, number, number];
	/** the mouth of the first flue: what stands near is lit by it */
	lamp: [number, number, number];
};

export function buildPlume(fire: Fire, plate: { aspect: number; horizon: number }, dots: number, seed: number): FireData {
	const rand = mulberry32(seed);
	const at = (u: number, v: number, z: number): [number, number, number] => [(u - 0.5) * plate.aspect * LENS_K * z, -(v - plate.horizon) * LENS_K * z, z];
	const vents = new Float32Array(VENTS * 8);
	const all = fire.vents.reduce((n, v) => n + v.many, 0);
	const own: number[] = [];
	fire.vents.forEach((v, i) => {
		const [x, y, z] = at(...v.at);
		vents.set([x, y, z, v.r, v.grade, LIFE[v.kind], v.from, KINDS.indexOf(v.kind)], i * 8);
		for (let k = Math.round((dots * v.many) / all); k > 0; k--) own.push(i);
	});
	// (shuffled, so that the first share of them is a thinner picture of the whole)
	for (let i = own.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[own[i], own[j]] = [own[j], own[i]];
	}
	const out = new Float32Array(own.length * 4);
	for (let i = 0; i < out.length; i++) out[i] = rand();
	const [u0, u1, top, off] = fire.pipe, a = at(u0, top, off), b = at(u1, top, off);
	const flue = fire.vents.findIndex((v) => v.kind === 'flue');
	return { seed: out, vent: Float32Array.from(own), count: own.length, vents, pipe: [a[0], b[0], a[1], off], lamp: [vents[flue * 8], vents[flue * 8 + 1] + 0.05, vents[flue * 8 + 2]] };
}

/** seconds on the place's clock: the view draws back (from, until) */
const BACK = [0.25, 4.4];

export type FireState = {
	/** where the eye stands beside its own place */
	cam: [number, number, number];
	/** how strongly the mouth of the flue lights what stands near */
	light: number;
};

export function fireAt(t: number, kind: Kind): FireState {
	const near = kind === 'door' ? 0 : 1 - smoother((t - BACK[0]) / (BACK[1] - BACK[0]));
	// (the eye drifts from side to side: that is what tells the depth)
	const sway = 0.05 * Math.sin((t * 2 * Math.PI) / 27) * (kind === 'door' ? 0.4 : 1);
	const flicker = 0.86 + 0.09 * Math.sin(t * 7.3) + 0.07 * Math.sin(t * 12.7 + 1.3) + 0.05 * Math.sin(t * 3.1 + 0.4);
	return {
		cam: kind === 'phone' ? [sway, 0.12 * near, 0.5 * near] : [sway - 0.05 * near, 0.15 * near, 0.62 * near],
		light: Math.min(1, Math.max(0, (t - 0.1) / 0.7)) * flicker
	};
}

export const plumeVert = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec4 aSeed;
layout(location = 1) in float aVent;
uniform vec4 uVent[${VENTS * 2}];
uniform float uWork;
uniform vec2 uWind;       // across, toward the eye
uniform vec4 uPipe;       // x from, to, y of its top, how far off it is
uniform float uDot;
uniform float uGain;
uniform float uAlpha;
uniform float uShare;
out float vAdd;
${common}

uint mixed(uvec3 p) {
	uint n = p.x * 1597334677u ^ p.y * 3812015801u ^ p.z * 2798796415u;
	n ^= n >> 15;
	n *= 2246822519u;
	return n ^ (n >> 13);
}
float corner(uvec3 p) { return float(mixed(p) >> 8) / 8388607.5 - 1.0; }
// a noise and its slope
vec4 noise(vec3 x) {
	vec3 i = floor(x), f = x - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
	uvec3 p = uvec3(ivec3(i));
	float a = corner(p), b = corner(p + uvec3(1u, 0u, 0u)), c = corner(p + uvec3(0u, 1u, 0u)), d = corner(p + uvec3(1u, 1u, 0u));
	float e = corner(p + uvec3(0u, 0u, 1u)), g = corner(p + uvec3(1u, 0u, 1u)), h = corner(p + uvec3(0u, 1u, 1u)), k = corner(p + uvec3(1u));
	float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g, k7 = -a + b + c - d + e - g - h + k;
	return vec4(
		a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
		du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y)
	);
}
// an eddy: it has no springs and no drains
vec3 eddy(vec3 p) { return cross(noise(p).yzw, noise(p + vec3(37.2, 17.9, 71.3)).yzw) * 0.4; }
// how far the wind has carried what it picks up little by little
float carriedBy(float t, float k) { return t - (1.0 - exp(-k * t)) / k; }

const vec3 EMBER = vec3(1.0, 0.200, 0.105), COAL = vec3(0.50, 0.085, 0.060), ASH = vec3(0.62, 0.665, 0.74);

void main() {
	vAdd = 0.0;
	if (uAlpha <= 0.002 || aSeed.w > uShare) { cull(); return; }
	int n = int(aVent + 0.5) * 2;
	vec4 at = uVent[n], what = uVent[n + 1];
	float grade = what.x, life = what.y, kind = what.w, r0 = at.w;
	float turn = (uWork - what.z) / life - aSeed.x;
	if (turn < 0.0) { cull(); return; }
	float born = (floor(turn) + aSeed.x) * life, t = fract(turn) * life, s = t / life;

	float r = fract(aSeed.w * 917.3), phi = aSeed.y * 6.2831853, rho = sqrt(aSeed.z);
	// each kind of mouth: how it blows, how it rises, how fast it widens
	vec3 p = at.xyz, go;
	float wide, high, slope;
	bool flue = kind < 0.5 || kind > 2.5, fan = kind > 0.5 && kind < 1.5;
	if (flue) {
		float out1 = smoothstep(0.0, 0.2, t);
		// it comes out under the cap, all around, and closes over it
		rho = sqrt(mix(mix(0.72, 0.0, smoothstep(0.12, 0.9, t)), 1.0, aSeed.z));
		// (a larger flue breathes in larger strides)
		float big = r0 / 0.04;
		high = big * (0.050 * out1 + 0.150 * (pow(1.0 + 1.9 * t, 0.50) - 1.0));
		slope = 0.055 * exp(-3.0 * t) + 0.150 * 0.95 * pow(1.0 + 1.9 * t, -0.50);
		wide = big * (0.04 * (1.0 + 0.55 * out1) + (kind > 2.5 ? 0.027 : 0.034) * t);
		p.x += big * uWind.x * carriedBy(t, 0.8);
		p.z -= big * uWind.y * carriedBy(t, 0.8);
		go = vec3(uWind.x * (1.0 - exp(-0.8 * t)), slope, 0.0);
	} else if (fan) {
		// what the blades blow goes up in turns
		phi = 6.2831853 * (floor(aSeed.y * 3.0) / 3.0 + 0.19 * (r - 0.5)) + born * 5.0 - 2.4 * carriedBy(t, 1.6);
		rho = mix(0.5, 1.0, rho);
		high = 0.24 * (1.0 - exp(-1.5 * t)) / 1.5 + 0.024 * t;
		slope = 0.24 * exp(-1.5 * t) + 0.024;
		wide = r0 * 0.92 + 0.013 * t;
		p.x += uWind.x * 0.8 * carriedBy(t, 1.0);
		p.z -= uWind.y * carriedBy(t, 0.9);
		go = vec3(uWind.x * 0.8 * (1.0 - exp(-t)), slope, 0.0);
	} else {
		// it is blown out sideways between the slats, hangs, and rises
		float row = (floor(aSeed.y * 10.0) + 0.5) / 10.0;
		p += vec3(-0.17 * (1.0 - exp(-1.7 * t)) / 1.7, -(row * 0.144 + 0.004) - 0.03 * t * exp(-1.5 * t), aSeed.z * 0.42);
		phi = r * 6.2831853;
		rho = fract(aSeed.w * 311.7);
		high = 0.035 * t * t / (1.0 + 0.35 * t);
		slope = 0.05;
		wide = 0.004 + 0.055 * t;
		p.x += uWind.x * 0.75 * carriedBy(t, 0.6);
		go = vec3(-0.17 * exp(-1.7 * t) + 0.02, slope, 0.0);
	}
	p.y += high;

	// across the way it goes
	vec3 along = normalize(go + vec3(1e-4, 1e-3, 0.0)), side = normalize(vec3(along.y, -along.x, 0.0)), away = cross(along, side);
	// it comes in puffs
	float puff = noise(vec3(born * 1.35, aVent * 7.7, 3.1)).x;
	wide *= 1.0 + 0.30 * puff * smoothstep(0.1, 0.8, t);
	vec2 o = rho * vec2(cos(phi), sin(phi));
	// (its edge is no wall)
	o *= mix(1.0, 0.62 + 0.9 * pow(fract(aSeed.w * 211.3), 3.0), smoothstep(0.1, 1.2, t));
	// the eddies drift with it: a dot meets the same ones all its way
	float stride = kind > 2.5 ? r0 / 0.04 : 1.0, veil = 0.0;
	vec3 m = vec3(o * wide, born * 0.15 * stride + aVent * 13.0), d = vec3(0.0);
	for (int j = 4; j >= 0; j--) {
		// (as large as the plume is wide at most, and all the smaller ones folded into those)
		float size = 0.04 * stride * exp2(float(j)), over = size / (2.0 * wide);
		float force = 0.46 * size / (1.0 + over * over * over);
		d += force * eddy((m + d) / size + vec3(float(j) * 9.1, 0.0, t * 0.12));
	}
	float loose = smoothstep(0.0, fan ? 1.1 : 0.55, t);
	d *= loose;
	// it is not the same all through: thick here and thin there as it left the mouth, and the eddies draw that out into veils
	veil = 0.95 * noise(vec3(o * 1.6, born * 1.9 + aVent * 5.3)).x + 0.6 * noise(vec3(o * 3.4 + 9.0, born * 4.7 + aVent * 3.1)).x;
	vec3 off = side * (o.x * wide + d.x) + away * (o.y * wide + d.y);
	p += off + along * d.z;

	vec3 q = p - uCam;
	if (q.z < 0.12) { cull(); return; }
	vec2 scr = toScreen(q);
	if (scr.x < -70.0 || scr.x > uRes.x + 70.0 || scr.y < -70.0 || scr.y > uRes.y + 70.0) { cull(); return; }
	if (kind > 2.5) {
		// the flue of this roof stands before the others
		vec2 w = uCam.xy + q.xy / q.z * (uPipe.w - uCam.z);
		if (w.x > uPipe.x && w.x < uPipe.y && w.y < uPipe.z) { cull(); return; }
	}

	// what it is still worth: as much as it has not mixed yet
	float mouth = flue ? r0 * 1.55 : fan ? r0 : 0.05;
	float worth = grade * clamp(pow(mouth / max(wide, mouth), 1.15) * (1.25 - 0.55 * dot(o, o)) * (1.0 + 0.7 * veil * loose), 0.0, 1.15);
	vec3 bulge = off / max(wide * 1.3, 1e-3);
	float light = 0.58 + 0.42 * clamp(dot(bulge, vec3(-0.42, 0.74, -0.52)), -1.0, 1.0), front = -bulge.z;
	vec3 col = ASH * light * (1.0 - smoothstep(0.03, 0.32, worth));
	col += COAL * smoothstep(0.05, 0.30, worth) * (1.0 - smoothstep(0.45, 0.95, worth)) + EMBER * smoothstep(0.22, 0.85, worth) * (0.40 + 0.75 * light) * (0.85 + 0.35 * worth);

	// thinner between its folds, and gone at the end
	float a = mix(0.92, 0.5, smoothstep(0.0, 0.45, s)) * mix(1.0, smoothstep(-0.42, 0.48, veil + 0.3 * puff), 0.9 * loose);
	a *= smoothstep(0.0, 0.03, s) * (1.0 - smoothstep(0.62, 1.0, s));
	if (!fan) a *= mix(0.16 + 0.84 * smoothstep(-0.35, 0.30, front), 1.0, smoothstep(0.25, 0.7, s));
	if (kind < 0.5) {
		// the cap of the flue stands in it: what is behind it is hidden, and in front of it there is only a veil
		vec2 w = uCam.xy + q.xy / q.z * (uPipe.w - uCam.z);
		float mid = 0.5 * (uPipe.x + uPipe.y), cap = (1.0 - smoothstep(0.056, 0.066, abs(w.x - mid))) * (1.0 - smoothstep(uPipe.z - 0.002, uPipe.z + 0.006, w.y + 0.32 * max(0.0, abs(w.x - mid) - 0.004))) * smoothstep(uPipe.z - 0.036, uPipe.z - 0.030, w.y);
		a *= 1.0 - cap * (p.z > at.z ? 1.0 : 0.72);
	}
	float core = uDot * (0.62 + 0.36 * r + 0.10 * worth) * pow(1.9 / q.z, 0.36) * (fan ? 0.8 : 1.0);
	float energy, soft, size = lens(max(core, 0.95), q.z, energy, soft);
	a *= thin(energy, fract(aSeed.w * 53.1));
	if (a * uAlpha <= 0.002) { cull(); return; }
	vAdd = 0.10 + 0.22 * worth;
	finish(scr, size, soft, col * uGain, a * uAlpha, 0.85);
}
`;

export const plumeFrag = /* glsl */ `#version 300 es
precision highp float;
in vec3 vCol;
in float vAlpha;
in float vSoft;
in float vPx;
in float vAdd;
uniform float uRim;
out vec4 outColor;
void main() {
	if (vAlpha <= 0.002) discard;
	float r = length(gl_PointCoord * 2.0 - 1.0);
	float a = 1.0 - smoothstep(1.0 - max(uRim / vPx, vSoft * 0.45), 1.0, r);
	if (a <= 0.002) discard;
	float A = min(1.0, a * vAlpha);
	// (smoke lies over what is behind it, as paint does, and only its embers add to it: a crowd of red dots stays red)
	outColor = vec4(vCol * A, A * (1.0 - vAdd));
}
`;

/** the roofs of the third plate, and what stands on them */
export const roofs: Fire = {
	vents: [
		{ kind: 'flue', at: [0.5, 0.281, 1.97], r: 0.04, grade: 1, many: 70, from: 0.15 },
		{ kind: 'fan', at: [0.179, 0.489, 1.36], r: 0.05, grade: 0.2, many: 4.4, from: 0.9 },
		{ kind: 'fan', at: [0.2295, 0.504, 1.58], r: 0.05, grade: 0.2, many: 3.7, from: 1.1 },
		{ kind: 'fan', at: [0.267, 0.518, 1.8], r: 0.05, grade: 0.2, many: 3.2, from: 1.3 },
		{ kind: 'fan', at: [0.2955, 0.526, 1.98], r: 0.05, grade: 0.2, many: 2.7, from: 1.5 },
		{ kind: 'fan', at: [0.318, 0.536, 2.14], r: 0.05, grade: 0.2, many: 2.3, from: 1.7 },
		{ kind: 'fan', at: [0.3365, 0.54, 2.32], r: 0.05, grade: 0.2, many: 2, from: 1.9 },
		{ kind: 'louver', at: [0.681, 0.632, 1.76], r: 0.05, grade: 0.08, many: 6, from: 1.2 },
		{ kind: 'far', at: [0.735, 0.478, 9], r: 0.09, grade: 1, many: 5, from: 2.0 },
		{ kind: 'far', at: [0.792, 0.478, 9], r: 0.065, grade: 1, many: 3, from: 2.5 },
		{ kind: 'far', at: [0.662, 0.503, 10], r: 0.07, grade: 1, many: 3, from: 2.9 },
		{ kind: 'far', at: [0.026, 0.486, 7.5], r: 0.075, grade: 1, many: 4.5, from: 2.2 },
		{ kind: 'far', at: [0.08, 0.497, 8], r: 0.06, grade: 1, many: 3, from: 2.7 },
		{ kind: 'far', at: [0.444, 0.519, 12], r: 0.09, grade: 1, many: 3, from: 3.0 },
		{ kind: 'far', at: [0.409, 0.56, 12.5], r: 0.07, grade: 1, many: 1.8, from: 3.4 },
		{ kind: 'far', at: [0.357, 0.5546, 12.5], r: 0.07, grade: 1, many: 1.8, from: 3.7 },
		{ kind: 'far', at: [0.561, 0.54, 12], r: 0.08, grade: 1, many: 2.4, from: 3.2 },
		{ kind: 'far', at: [0.599, 0.5546, 12.5], r: 0.065, grade: 1, many: 1.6, from: 3.9 },
		{ kind: 'far', at: [0.945, 0.5, 10], r: 0.075, grade: 1, many: 3, from: 2.6 },
		{ kind: 'far', at: [0.872, 0.54, 12], r: 0.065, grade: 1, many: 1.6, from: 3.6 }
	],
	wind: { wide: [0.17, 0.022], phone: [0.1, 0.03], door: [0.12, 0.02] },
	pipe: [0.4805, 0.5195, 0.247, 1.97]
};
