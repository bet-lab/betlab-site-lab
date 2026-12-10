// The stage's script, in screens of scroll from the top of the stage. Each of the five scenes runs the
// same three beats: the symptom grows (GROW: the frost melts, the dew forms, the steam rises, the sun
// crosses, the haze comes up and the evening falls), it stands (HOLD), then its medium carries the eye
// into the next scene (PASS: melt water runs over the glass, the dew becomes a fog, the steam becomes
// light, the light becomes haze). After the fifth scene the haze settles and the clear neighbourhood
// comes up (CLEAR), and the closing line stands (REST).

export const INTRO = 0.36;
export const GROW = 0.78;
export const HOLD = 0.24;
export const PASS = 0.62;
export const PER = GROW + HOLD + PASS;
export const SCENES = 5;
export const CLEAR = 0.8;
export const REST = 0.7;
/** where each scene starts */
export const start = (i: number) => INTRO + i * PER;
export const CLEAR_AT = start(SCENES - 1) + GROW + HOLD;
export const END = CLEAR_AT + CLEAR + REST;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ramp = (a: number, b: number, x: number) => clamp01((x - a) / (b - a));
const ease = (x: number) => x * x * (3 - 2 * x);

/** What the stage draws at one moment. */
export type Frame = {
	/** the standing (or leaving) scene and its progress (0–1 while it grows, a little past 1 while it stands) */
	a: number;
	pa: number;
	/** the coming scene (-1 = none), its progress, and how far the passage has gone (0–1) */
	b: number;
	pb: number;
	k: number;
	time: number;
};

export type Words = {
	opening: number;
	scene: number[];
	reveal: number;
	/** which picture is on screen (0–4 the scenes, 5 the clear neighbourhood) — for the stage's label */
	now: number;
	/** how far the plate has opened to the whole screen for the closing picture (0–1) */
	open: number;
};

/**
 * The frame and the words at scroll position u (screens). `auto` is the little the frost has melted
 * on its own since the page opened (0–1, it stops early), so the first screen is already moving.
 */
export function at(u: number, time: number, auto: number): { f: Frame; w: Words } {
	const scene: number[] = new Array(SCENES).fill(0);
	const f: Frame = { a: 0, pa: 0, b: -1, pb: 0, k: 0, time };
	const w: Words = { opening: 1 - ease(ramp(0.16, 0.34, u)), scene, reveal: 0, now: 0, open: 0 };

	if (u >= CLEAR_AT) {
		const k = ramp(CLEAR_AT, CLEAR_AT + CLEAR, u);
		f.a = SCENES - 1;
		f.pa = 1 + 0.12 * ramp(CLEAR_AT - HOLD, CLEAR_AT, u);
		f.b = SCENES;
		f.pb = ramp(CLEAR_AT + CLEAR * 0.3, END, u);
		f.k = k;
		// the last scene's words go as the haze starts to settle
		scene[SCENES - 1] = 1 - ease(ramp(CLEAR_AT + 0.02, CLEAR_AT + 0.16, u));
		w.reveal = ease(ramp(CLEAR_AT + CLEAR * 0.62, CLEAR_AT + CLEAR, u));
		w.open = ease(ramp(0.28, 0.82, k));
		w.now = k > 0.5 ? SCENES : SCENES - 1;
		return { f, w };
	}

	const i = Math.max(0, Math.min(SCENES - 1, Math.floor((u - INTRO) / PER)));
	const s = start(i);
	const grow = ramp(s, s + GROW, u);
	const hold = ramp(s + GROW, s + GROW + HOLD, u);
	f.a = i;
	f.pa = grow + 0.12 * hold;
	if (i === 0) f.pa = Math.max(f.pa, auto * 0.16);
	w.now = i;
	// the words come once the symptom has started, and go as the passage begins
	scene[i] = ease(ramp(s + GROW * 0.2, s + GROW * 0.5, u)) * (1 - ease(ramp(s + PER - PASS + 0.02, s + PER - PASS + 0.16, u)));
	if (i < SCENES - 1) {
		const k = ramp(s + GROW + HOLD, s + PER, u);
		if (k > 0) {
			f.b = i + 1;
			f.k = k;
			f.pb = 0;
			if (k > 0.5) w.now = i + 1;
		}
	}
	return { f, w };
}
