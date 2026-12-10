// The stage's script, in screens of scroll from the top of the stage. Every scene runs the same three
// beats: the photograph stands and the lens opens from the problem until the whole frame is heat
// (OPEN), the heat stands while the camera leans in (HOLD), then the next photograph develops out of it
// as the camera pulls back (PASS). After the fifth scene the heat shrinks into the screen of a camera
// in a student's hands (SHRINK) and the closing line stands (REST).
import type { Frame, Pic } from './stage.js';

export const INTRO = 0.3;
export const OPEN = 0.6;
export const HOLD = 0.4;
export const PASS = 0.42;
export const PER = OPEN + HOLD + PASS;
export const SHRINK = 0.85;
export const REST = 0.75;
export const SCENES = 5;
/** where each scene starts */
export const start = (i: number) => INTRO + i * PER;
export const SHRINK_AT = start(SCENES - 1) + OPEN + HOLD;
export const END = SHRINK_AT + SHRINK + REST;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ramp = (a: number, b: number, x: number) => clamp01((x - a) / (b - a));
const ease = (x: number) => x * x * (3 - 2 * x);
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** frame uv on screen of a point in a picture (cover-fit with the picture's focus, no zoom) */
export function onScreen(p: Pic, q: [number, number], ca: number): [number, number] {
	const fr = ca > p.ratio ? [1, p.ratio / ca] : [ca / p.ratio, 1];
	return [(q[0] - (1 - fr[0]) * p.focus[0]) / fr[0], (q[1] - (1 - fr[1]) * p.focus[1]) / fr[1]];
}

/** the radius (in screen heights) that covers the whole frame from this point */
function cover(c: [number, number], ca: number) {
	let r = 0;
	for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) r = Math.max(r, Math.hypot((x - c[0]) * ca, y - c[1]));
	return r * 1.04;
}

export type Words = {
	/** opacity of the opening title */
	opening: number;
	/** opacity of each scene's words */
	scene: number[];
	/** opacity of the closing line */
	reveal: number;
	/** how much of the frame is heat (the scale beside it follows) */
	heat: number;
	/** which scene is on screen (0–4, 5 = the closing picture) */
	now: number;
};

export type Teaser = { x: number; y: number; r: number };

/**
 * The frame and the words at scroll position u (screens). `tease` is the small lens of the opening
 * (where it is on screen, its radius), which the first scene's lens grows out of.
 */
export function at(u: number, pics: Pic[], ca: number, time: number, tease: Teaser): { f: Frame; w: Words } {
	const scene: number[] = new Array(SCENES).fill(0);
	const f: Frame = { a: 0, b: -1, lx: 0, ly: 0, lr: 0, k: 0, rv: 0, za: 1, gain: 1, scrim: 0, time };
	const w: Words = { opening: 1 - ease(ramp(0.12, 0.3, u)), scene, reveal: 0, heat: 0, now: 0 };

	if (u >= SHRINK_AT) {
		const i = SCENES - 1;
		const rv = inOut(ramp(SHRINK_AT, SHRINK_AT + SHRINK, u));
		const p = pics[i];
		f.a = i;
		f.b = SCENES;
		f.rv = rv;
		f.lx = p.lens![0];
		f.ly = p.lens![1];
		f.lr = 9;
		f.za = 1.08;
		f.gain = 1.06;
		w.reveal = ease(ramp(SHRINK_AT + SHRINK * 0.62, SHRINK_AT + SHRINK, u));
		w.heat = 1 - ramp(SHRINK_AT, SHRINK_AT + SHRINK * 0.5, u);
		w.now = rv > 0.5 ? SCENES : i;
		f.scrim = Math.max(w.reveal, 0.0) * 1.15;
		return { f, w };
	}

	const i = Math.max(0, Math.min(SCENES - 1, Math.floor((u - INTRO) / PER)));
	const s = start(i);
	const p = pics[i];
	const c = onScreen(p, p.lens!, ca);
	const full = cover(c, ca);
	const open = ramp(s, s + OPEN, u);
	f.a = i;
	w.now = i;
	f.lx = p.lens![0];
	f.ly = p.lens![1];
	if (i === 0 && u < s + OPEN) {
		// the opening lens wanders; as the first scene opens it comes back to the window and grows
		const g = ease(open);
		const tx = tease.x + (c[0] - tease.x) * g;
		const ty = tease.y + (c[1] - tease.y) * g;
		// back into the picture's coordinates
		const fr = ca > p.ratio ? [1, p.ratio / ca] : [ca / p.ratio, 1];
		f.lx = (1 - fr[0]) * p.focus[0] + tx * fr[0];
		f.ly = (1 - fr[1]) * p.focus[1] + ty * fr[1];
		f.lr = tease.r + (full - tease.r) * Math.pow(open, 1.6);
	} else {
		f.lr = full * Math.pow(open, 1.6);
	}
	const hold = ramp(s + OPEN, s + OPEN + HOLD, u);
	f.za = 1 + 0.08 * ease(hold);
	f.gain = 1 + 0.06 * ease(hold);
	w.heat = Math.pow(open, 1.6);
	// the words come once the lens has passed the place they stand, and go before the next picture develops
	scene[i] = ease(ramp(s + OPEN * 0.84, s + OPEN + HOLD * 0.3, u)) * (1 - ease(ramp(s + OPEN + HOLD - 0.02, s + OPEN + HOLD + 0.1, u)));
	if (i < SCENES - 1) {
		const k = inOut(ramp(s + OPEN + HOLD, s + PER, u));
		if (k > 0) {
			f.b = i + 1;
			f.k = k;
			// the camera pulls back: the standing scene leans out again while the next one settles
			f.za = 1.08 - 0.08 * k;
			w.heat *= 1 - k;
		}
	}
	f.scrim = Math.max(scene[i], w.opening * 0.95);
	return { f, w };
}
