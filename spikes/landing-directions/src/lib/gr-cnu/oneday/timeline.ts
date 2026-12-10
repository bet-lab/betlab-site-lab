// The day's time. The stage is pinned while the page scrolls END screens under it; that length is the
// day: seven moments that stand still (the stills) and between them six time-lapse runs. Everything
// on the stage — the picture, where it looks, the clock, the colour of the page, the words — is a
// function of one number, the stage position u in screens.
import { CLOCK } from './copy.js';

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (a: number, b: number, v: number) => {
	const t = clamp((v - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The opening stands over the first moment for this long (the title, then the look into the roof). */
export const FIRST = 1.0;
/** A run of the time-lapse, and a moment that stands after it, in screens. */
export const RUN = 0.72;
export const REST = 0.46;
export const RUNS = 6;
/** The last moment (the lights are out) holds the closing words for this long. */
export const LAST = 0.95;
export const runStart = (k: number) => FIRST + k * (RUN + REST);
export const restStart = (k: number) => (k === 0 ? 0 : runStart(k - 1) + RUN);
export const END = runStart(RUNS - 1) + RUN + LAST;

/**
 * Where the picture looks at each moment: the centre (0–1 across, 0–1 down the picture) and the zoom
 * (1 = the whole frame). Each is the place the problem of that hour shows itself: the melted roof and
 * slab ends, the fogged windows, the flue steam, the empty roof, the outdoor units over the alley,
 * the bench under the lamp — and the whole sleeping street at the end.
 */
export type View = { x: number; y: number; z: number };
export const FULL: View = { x: 0.5, y: 0.5, z: 1 };
export const FOCUS: View[] = [
	{ x: 0.6, y: 0.47, z: 1.16 },
	{ x: 0.74, y: 0.57, z: 1.5 },
	{ x: 0.8, y: 0.47, z: 1.38 },
	{ x: 0.6, y: 0.42, z: 1.3 },
	{ x: 0.54, y: 0.68, z: 1.22 },
	{ x: 0.24, y: 0.66, z: 1.36 },
	FULL
];

/** The colour of the page at each moment: the ground, taken from that still's sky and quietened, and the ink on it. */
export type Paint = { ground: [number, number, number]; ink: [number, number, number] };
const hex = (n: number): [number, number, number] => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
export const PAINT: Paint[] = [
	{ ground: hex(0x45526a), ink: hex(0xf2f4f7) },
	{ ground: hex(0xd3d9e0), ink: hex(0x181d25) },
	{ ground: hex(0xdfe4e8), ink: hex(0x181d25) },
	{ ground: hex(0xf3f4f1), ink: hex(0x16181b) },
	{ ground: hex(0xdcb084), ink: hex(0x26180b) },
	{ ground: hex(0x232b38), ink: hex(0xeeebe4) },
	{ ground: hex(0x10151d), ink: hex(0xe8e6e0) }
];
/** The morning after: the page below the stage. */
export const MORNING: Paint = { ground: hex(0xebeeef), ink: hex(0x161a1f) };

type RGB = [number, number, number];
const lin = (c: number) => {
	const v = c / 255;
	return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
/** Relative luminance (WCAG). */
export const luminance = (c: RGB) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const dark = (c: RGB) => luminance(c) < 0.2;

/**
 * The ground moves smoothly from one hour to the next. The ink does not pass through grey with it:
 * while both hours are dark (or both light) it moves too, but where the ground crosses from dark to
 * light the ink turns over at once, at the luminance where light and dark ink read about equally well.
 */
export const mixPaint = (a: Paint, b: Paint, t: number): Paint => {
	const ground = [0, 1, 2].map((i) => lerp(a.ground[i], b.ground[i], t)) as RGB;
	if (dark(a.ground) === dark(b.ground)) {
		return { ground, ink: [0, 1, 2].map((i) => lerp(a.ink[i], b.ink[i], t)) as RGB };
	}
	return { ground, ink: dark(ground) === dark(a.ground) ? a.ink : b.ink };
};

const contrast = (a: RGB, b: RGB) => {
	const x = luminance(a);
	const y = luminance(b);
	return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const toward = (c: RGB, to: RGB, k: number) => [0, 1, 2].map((i) => lerp(c[i], to[i], k)) as RGB;
/** The ink is kept at least this far from the ground, so the quieter inks can still reach READ. */
const ENOUGH = 4.8;
/** Every word on the ground reads at least this well (WCAG AA for body text is 4.5; a little over it, for rounding). */
const READ = 4.6;
const rgb = (c: RGB) => `rgb(${c.map(Math.round).join(' ')})`;

/**
 * CSS colours of a paint: the ground, the ink, and the quieter inks and the rule mixed toward the
 * ground. Between a dark hour and a light one the ground passes a middle grey on which neither ink
 * reads; there the ground is pushed away from the ink (darker under light ink, lighter under dark
 * ink) just far enough, so the clock and the header read at every place of the day, not only where
 * it stops. The quieter inks give up some of their quiet where the ground is close to the ink.
 */
export function colours(p: Paint) {
	const ink = p.ink;
	let ground = p.ground;
	if (contrast(ground, ink) < ENOUGH) {
		const away: RGB = luminance(ink) > luminance(ground) ? [0, 0, 0] : [255, 255, 255];
		let lo = 0;
		let hi = 1;
		for (let i = 0; i < 18; i++) {
			const m = (lo + hi) / 2;
			if (contrast(toward(p.ground, away, m), ink) >= ENOUGH) hi = m;
			else lo = m;
		}
		ground = toward(p.ground, away, hi);
	}
	const quiet = (k: number) => {
		if (contrast(toward(ink, ground, k), ground) >= READ) return rgb(toward(ink, ground, k));
		let lo = 0;
		let hi = k;
		for (let i = 0; i < 18; i++) {
			const m = (lo + hi) / 2;
			if (contrast(toward(ink, ground, m), ground) >= READ) lo = m;
			else hi = m;
		}
		return rgb(toward(ink, ground, lo));
	};
	return {
		ground: rgb(ground),
		ink: rgb(ink),
		ink2: quiet(0.2),
		ink3: quiet(0.28),
		rule: rgb(toward(ink, ground, 0.78))
	};
}

/** Where the day is: the still standing (or left last) and how far through the run after it. */
export type Moment = {
	/** the picture's place in the day, 0 – 6: whole at a moment, between two in a run */
	f: number;
	view: View;
	/** how much the rest of the frame is dimmed around the place that speaks (0 in a run) */
	dim: number;
	paint: Paint;
	month: number;
	minutes: number;
};

const mixView = (a: View, b: View, t: number): View => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) });

export function moment(u: number): Moment {
	if (u < runStart(0)) {
		// the opening: the whole frame under the title, then a slow look into the first place
		const t = smooth(0.32, 0.82, u);
		return { f: 0, view: mixView(FULL, FOCUS[0], t), dim: t, paint: PAINT[0], month: CLOCK[0][0], minutes: CLOCK[0][1] };
	}
	for (let k = 0; k < RUNS; k++) {
		const a = runStart(k);
		if (u < a + RUN) {
			const t = clamp((u - a) / RUN);
			// a run steps back to the whole frame while the time passes, then leans in to the next place
			const view = t < 0.5 ? mixView(FOCUS[k], FULL, smooth(0, 0.42, t)) : mixView(FULL, FOCUS[k + 1], smooth(0.58, 1, t));
			const dim = Math.max(1 - smooth(0, 0.25, t), smooth(0.75, 1, t));
			const c = smooth(0.08, 0.92, t);
			const [m0, n0] = CLOCK[k];
			const [m1, n1] = CLOCK[k + 1];
			return {
				f: k + t,
				view,
				dim,
				paint: mixPaint(PAINT[k], PAINT[k + 1], c),
				month: Math.round(lerp(m0, m1, smooth(0.3, 0.7, t))),
				minutes: lerp(n0, n1, t)
			};
		}
		if (k < RUNS - 1 && u < runStart(k + 1)) {
			return { f: k + 1, view: FOCUS[k + 1], dim: 1, paint: PAINT[k + 1], month: CLOCK[k + 1][0], minutes: CLOCK[k + 1][1] };
		}
	}
	return { f: RUNS, view: FULL, dim: 0, paint: PAINT[RUNS], month: CLOCK[RUNS][0], minutes: CLOCK[RUNS][1] };
}

/** How much of each block of words shows (0 – 1) at stage position u (unclamped: past END the stage is leaving). */
export type Words = { opening: number; scene: number[]; reveal: number };

const shown = (u: number, i0: number, i1: number, o0: number, o1: number) => smooth(i0, i1, u) * (1 - smooth(o0, o1, u));

export function words(u: number): Words {
	const scene: number[] = [];
	for (let k = 0; k < RUNS; k++) {
		const s = k === 0 ? 0.5 : restStart(k) - 0.1;
		const o = runStart(k) + 0.1;
		scene.push(shown(u, s, s + 0.16, o, o + 0.16));
	}
	const r = restStart(RUNS) - 0.08;
	return {
		opening: 1 - smooth(0.24, 0.42, u),
		scene,
		// the closing words leave before the stage carries them up under the header
		reveal: shown(u, r, r + 0.2, END + 0.06, END + 0.26)
	};
}
