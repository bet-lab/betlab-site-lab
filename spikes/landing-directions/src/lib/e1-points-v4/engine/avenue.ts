// The first place: one building, two choices, and the futures each may bring.
//
// The building across the water opens like a pair of gates. Behind them runs a street of the same building over and
// over: every house in it is one way things may turn out, those on the left under one choice, those on the right
// under the other. At first nobody can tell them apart; their lights come and go. Then the choice is made, and it
// runs down the street: on the left the windows go out in most of the futures, on the right they come on in nearly
// all of them. The view goes on slowly between them, and the street does not end.
import { mulberry32 } from './cloud.js';
import { COPY, type Size } from './building.js';
import type { Kind, Pose } from './places.js';

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const smoother = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * t * (t * (6 * t - 15) + 10);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const hash = (a: number, b: number) => {
	const r = mulberry32(Math.imul(Math.floor(a) + 1, 7919) ^ Math.imul(Math.floor(b) + 1, 104729));
	r();
	return r();
};

/** seconds on the place's clock: the gates start to open and stand open; the choice is made; how long it takes to
 *  reach the houses far down the street */
export const BEAT = { opens: 0.7, open: 4.2, choice: 5.6, run: 2.4 };

export type Avenue = {
	size: Size;
	/** houses on each side, beyond the gate, the gap between two of them, and half the width of the street (in halves of
	 *  the building) */
	many: number;
	gap: number;
	wide: number;
	/** how far the eye goes in while the gates open, how high it stands, how wide the lens becomes, and how fast it walks on (units a second) */
	into: number;
	eye: number;
	zoom: number;
	pace: number;
	/** where the end of the street stands on the screen, from the middle (plate heights) */
	aim: [number, number];
	/** shares of lit windows: a good future, a bad one */
	warm: number;
	cold: number;
	/** how the futures turn out once the choice is made, house by house from the gate on, left and right (1 good, 0 bad),
	 *  over and over */
	left: string;
	right: string;
	/** what is otherwise in the small upright view of a door: a narrower street, whose walls fill it */
	door: { wide: number; zoom: number; aim: [number, number]; eye: number };
};

/** the street as a kind of view shows it */
export const streetOf = <A extends Avenue>(a: A, kind: Kind): A => (kind === 'door' ? { ...a, ...a.door } : a);

export const avenue: Avenue = {
	size: { half: 1.2835, high: 1.65, deep: 1.2065, foot: -0.1135, x: -0.003, z: 5.73 },
	many: 40,
	gap: 0.42,
	wide: 1,
	into: 3.0,
	eye: 0.2,
	zoom: 0.74,
	pace: 0.1,
	aim: [0.07, -0.02],
	warm: 0.72,
	cold: 0.06,
	left: '000100000010000',
	right: '111011111111101',
	door: { wide: 0.46, zoom: 0.52, aim: [0, 0.04], eye: 0.25 }
};
export const avenueTall: Avenue = {
	...avenue,
	size: { half: 0.8393, high: 1.2274, deep: 0.789, foot: -0.2647, x: 0, z: 5.73 },
	gap: 0.3,
	// (an upright screen goes all the way into a narrow street, whose walls stand high)
	wide: 0.5,
	into: 5.5,
	eye: 0.08,
	zoom: 0.62,
	pace: 0.08,
	aim: [0, -0.13]
};

/** how far along the street the eye has come at a time of the clock */
const eyeAt = (a: Avenue, t: number) => a.into * smoother(0.5, 5.2, t) + a.pace * Math.max(0, t - 3.4) * smooth(3.4, 6, t);

/** a house's lights before the choice: they come and go, each house by its own beat */
const restless = (a: Avenue, seed: number, t: number) => {
	const beat = 1.3 + 1.1 * hash(seed, 3), tk = t / beat + hash(seed, 4) * 5, k = Math.floor(tk);
	const v = (i: number) => (hash(seed, 100 + i) < 0.42 ? a.warm * (0.6 + 0.4 * hash(seed, 200 + i)) : a.cold + 0.08 * hash(seed, 300 + i));
	return mix(v(k - 1), v(k), smooth(0, 0.7 / beat, tk - k));
};

/** `near`: how far off the nearest part of a copy is · `aside`: how far to the side of the eye its facade runs along the
 *  street (0: it may stand square to the eye), and on which side */
export type Copies = { data: Float32Array; near: Float32Array; aside: Float32Array; count: number };

/** Every copy of the building at a time of the clock, the nearest first. */
export function copiesAt(a: Avenue, t: number, cam: [number, number, number], out: Copies): Copies {
	const { size } = a, { half, deep } = size;
	const open = smoother(BEAT.opens, BEAT.open, t), turn = (open * Math.PI) / 2;
	const P = 2 * half + a.gap;
	type C = { d: number; aside: number; f: number[] };
	const list: C[] = [];
	const put = (side: number, x: number, z: number, angle: number, px: number, cut: number, no: number, alpha: number, asis: number, nearest: number, along: boolean) => {
		if (alpha <= 0.002) return;
		const say = side < 0 ? a.left : a.right, good = say[no % say.length] === '1', seed = no + (side < 0 ? 100 : 600);
		const far = Math.max(0, z - size.z);
		const before = restless(a, seed, t), after = good ? a.warm * (0.82 + 0.3 * hash(seed, 2)) : a.cold * (0.4 + 1.2 * hash(seed, 2));
		const t1 = BEAT.choice + BEAT.run * Math.pow(far / 30, 0.75) + 0.25 * hash(seed, 7);
		list.push({ d: nearest, aside: along ? x - cam[0] : 0, f: [x, z, Math.cos(angle), Math.sin(angle), seed % 997, before, after, clamp((t - t1) / 1.5) * 1.1, px, cut, alpha, asis, side, 0, 0, 0] });
	};
	for (const side of [-1, 1]) {
		// the gate: half of the building as it is today until the choice, turning about its outer edge
		if (cam[2] < size.z + half) put(side, size.x + side * half, size.z, turn, side * half, side, 0, smooth(0.25, 0.7, t), 1, Math.max(0.25, size.z - cam[2]), open >= 1);
		// the street behind it, which starts over in the distance once a house has been passed
		for (let j = 0; j < a.many; j++) {
			const first = size.z + half + a.gap + half + j * P;
			const turnOver = Math.max(0, Math.ceil((cam[2] - 0.2 - (first + half)) / (a.many * P)));
			const z = first + turnOver * a.many * P;
			// until the gate opens the street stands hidden behind it, narrower
			put(side, size.x + side * half * mix(0.34, a.wide, open), z, Math.PI / 2, 0, 0, 1 + j + turnOver * a.many, smooth(0.6, 0.8, t), 0, Math.max(0.25, z - half - cam[2]), true);
		}
	}
	list.sort((p, q) => p.d - q.d);
	const n = list.length;
	if (out.near.length < n) out = { data: new Float32Array(n * COPY), near: new Float32Array(n), aside: new Float32Array(n), count: 0 };
	list.forEach((c, i) => {
		out.data.set(c.f, i * COPY);
		out.near[i] = c.d;
		out.aside[i] = c.aside;
	});
	out.count = n;
	return out;
}

/** The view at a time of the clock: from the photograph's in through the gates. */
export function walk(a: Avenue, pose: Pose, t: number, kind: Kind, horizon: number): Pose {
	const in_ = smoother(0.4, 5.0, t);
	return {
		...pose,
		keep: undefined,
		cam: [mix(pose.cam[0], a.size.x, in_), mix(pose.cam[1], a.eye, in_), pose.cam[2] + eyeAt(a, t)],
		// the horizon keeps to one height on the screen whatever the lens
		shift: [mix(pose.shift[0], a.aim[0], in_), mix(pose.shift[1], a.aim[1] - (horizon - 0.5), in_)],
		zoom: mix(pose.zoom ?? 1, a.zoom, in_),
		focus: mix(pose.focus, 5, in_),
		aperture: mix(pose.aperture, 0.012, in_)
	};
}

/** How far the photograph still stands: the building itself and its mirror image go first, then all around it; the
 *  night sky stays. */
export const photoAt = (t: number) => ({ building: 1 - smooth(0.3, 0.75, t), around: 1 - smooth(1.2, 3.4, t), sky: 1 - 0.25 * smooth(1.6, 4.2, t) });

/** The glow at the end of the street. */
export function endAt(a: Avenue, t: number, cam: [number, number, number]) {
	const done = smooth(BEAT.choice + 0.6, BEAT.choice + BEAT.run + 0.8, t);
	return { at: [a.size.x, a.size.foot + 0.9, cam[2] + 110, 22] as [number, number, number, number], left: mix(0.4, 0.0, done), right: mix(0.4, 1, done), k: 0.34 * smooth(1.4, 4, t) };
}
