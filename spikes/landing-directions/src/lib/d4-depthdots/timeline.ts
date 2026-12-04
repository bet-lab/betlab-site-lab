// Everything the scroll position decides, in screen heights p ∈ [0, END]. Pure functions.
import { END, clouds, type Vec3, type View } from './scenes.js';

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Per scene: when the camera arrives, when it stands on the cloud's own viewpoint, when it leaves. */
export const SCENES = [
	{ arrive: 0, resolve: 0, end: 1.1 },
	{ arrive: 1.6, resolve: 1.82, end: 2.55 },
	{ arrive: 3.05, resolve: 3.27, end: 4.0 },
	{ arrive: 4.5, resolve: 4.86, end: END }
] as const;

export const LAST = SCENES.length - 1;

/** Photograph → dots at the start, dots → photograph at the end. */
export const OPEN = { photo: [0.05, 0.2], morph: [0.06, 0.38] } as const;
export const CLOSE = { morph: [4.86, 5.08], photo: [4.98, 5.16] } as const;

export function morphAt(p: number) {
	return smooth(OPEN.morph[0], OPEN.morph[1], p) * (1 - smooth(CLOSE.morph[0], CLOSE.morph[1], p));
}
export function openPhotoAt(p: number) {
	return 1 - smooth(OPEN.photo[0], OPEN.photo[1], p);
}
export function closePhotoAt(p: number) {
	return smooth(CLOSE.photo[0], CLOSE.photo[1], p);
}

/** Band k runs from cloud k to cloud k+1. */
export function bandWindow(k: number): [number, number, number, number] {
	const a = SCENES[k].end, b = SCENES[k + 1].arrive;
	return [a - 0.3, a - 0.02, b + 0.06, b + 0.32];
}
export function bandAlpha(k: number, p: number) {
	const [a, b, c, d] = bandWindow(k);
	return smooth(a, b, p) * (1 - smooth(c, d, p));
}

/** Light of cloud i: [mode, front, centre u, centre v]; mode 0 lit, 1 filling, 2 draining. 'off' = skip. */
export function lightAt(i: number, p: number): [number, number, number, number] | 'off' {
	const c = clouds[i];
	const s = SCENES[i];
	if (i > 0) {
		const a = s.arrive - 0.56, b = s.arrive + 0.04;
		if (p < a - 0.5) return 'off';
		if (p < b) return [1, smooth(a, b, p), c.dst[0], c.dst[1]];
	}
	if (i < LAST) {
		const a = s.end - 0.04, b = s.end + 0.36;
		if (p > b + 0.5) return 'off';
		if (p > a) return [2, smooth(a, b, p), c.src[0], c.src[1]];
	}
	return [0, 1, 0.5, 0.5];
}

/** Text islands: opacity and a small rise. The opening is up at load; the closing stays at the end. */
const ISLANDS: [number, number, number, number][] = [
	[-1, -1, 0.4, 0.56],
	[1.66, 1.84, 2.28, 2.42],
	[3.11, 3.29, 3.6, 3.74],
	[4.98, 5.18, 99, 100]
];
export function islandAt(i: number, p: number) {
	const [a, b, c, d] = ISLANDS[i];
	const rise = smooth(a, b, p);
	const leave = smooth(c, d, p);
	return { opacity: rise * (1 - leave), rise, leave };
}

// ── Camera ──────────────────────────────────────────────────────────────────────────────────

type Key = { p: number; at: Vec3; yaw: number; uc: number; focus: number; hold?: boolean };

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Phones frame part of the wide clouds with a lens shift: u at the centre of the screen per key. */
const UC: Record<string, [number, number, number]> = {
	water: [0.5, 0.5, 0.5],
	facade: [0.25, 0.28, 0.6],
	roof: [0.3, 0.38, 0.7],
	street: [0.5, 0.5, 0.5]
};

export function cameraKeys(view: View): Key[] {
	const A: Vec3 = view === 'd' ? [-0.55, 0, -0.3] : [-0.35, 0, -0.25];
	const E: Vec3 = view === 'd' ? [1.3, 0, 1.7] : [0.6, 0, 1.2];
	const keys: Key[] = [];
	clouds.forEach((c, i) => {
		const O = c.origin[view];
		const s = SCENES[i];
		const uc = view === 'm' ? UC[c.id] : [0.5, 0.5, 0.5];
		if (i === 0) {
			keys.push({ p: 0, at: O, yaw: 0, uc: uc[1], focus: c.focus, hold: true });
			keys.push({ p: 0.12, at: O, yaw: 0, uc: uc[1], focus: c.focus, hold: true });
		} else {
			keys.push({ p: s.arrive, at: add(O, A), yaw: 0.04, uc: uc[0], focus: c.focus });
			keys.push({ p: s.resolve, at: O, yaw: 0, uc: uc[1], focus: c.focus, hold: i === LAST });
		}
		if (i < LAST) {
			const end = add(O, E);
			keys.push({ p: s.end, at: end, yaw: 0.05, uc: uc[2], focus: c.focus });
			const next = clouds[i + 1];
			const nextArrive = add(next.origin[view], A);
			const nuc = view === 'm' ? UC[next.id][0] : 0.5;
			keys.push({
				p: (s.end + SCENES[i + 1].arrive) / 2,
				at: add(mix3(end, nextArrive, 0.5), [0, 0, 0.3]),
				yaw: 0.14,
				uc: (uc[2] + nuc) / 2,
				focus: 5
			});
		} else {
			keys.push({ p: END, at: O, yaw: 0, uc: uc[1], focus: c.focus, hold: true });
		}
	});
	return keys;
}

/** Cubic Hermite through the keys; tangents are finite differences, zero beside a hold. */
function hermite(keys: Key[], p: number, get: (k: Key) => number): number {
	if (p <= keys[0].p) return get(keys[0]);
	const n = keys.length;
	if (p >= keys[n - 1].p) return get(keys[n - 1]);
	let i = 0;
	while (i < n - 2 && p > keys[i + 1].p) i++;
	const k0 = keys[i], k1 = keys[i + 1];
	const tan = (j: number) => {
		const k = keys[j];
		if (k.hold || j === 0 || j === n - 1) return 0;
		const a = keys[j - 1], b = keys[j + 1];
		return (get(b) - get(a)) / (b.p - a.p);
	};
	const h = k1.p - k0.p;
	const t = (p - k0.p) / h;
	const t2 = t * t, t3 = t2 * t;
	return (
		(2 * t3 - 3 * t2 + 1) * get(k0) +
		(t3 - 2 * t2 + t) * h * tan(i) +
		(-2 * t3 + 3 * t2) * get(k1) +
		(t3 - t2) * h * tan(i + 1)
	);
}

export type Cam = { at: Vec3; yaw: number; uc: number; focus: number };

export function cameraAt(keys: Key[], p: number): Cam {
	return {
		at: [hermite(keys, p, (k) => k.at[0]), hermite(keys, p, (k) => k.at[1]), hermite(keys, p, (k) => k.at[2])],
		yaw: hermite(keys, p, (k) => k.yaw),
		uc: hermite(keys, p, (k) => k.uc),
		focus: hermite(keys, p, (k) => k.focus)
	};
}

/** Aperture factor: the lens stops down where a cloud resolves into its photograph (a focus pull). */
export function apertureAt(p: number) {
	let k = 1;
	for (let i = 1; i <= LAST; i++) k = Math.min(k, 1 - 0.62 * Math.exp(-(((p - SCENES[i].resolve) / 0.2) ** 2)));
	return k;
}

/** Which scene's text/photo/light the position belongs to. */
export function sceneAt(p: number) {
	for (let i = LAST; i >= 0; i--) if (p >= SCENES[i].arrive - 0.25) return i;
	return 0;
}
