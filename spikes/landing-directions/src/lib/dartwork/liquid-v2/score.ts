// Where the page is in its script, from the scroll position alone.
// A scene is a stretch of the page. As the next scene approaches, a front crosses the surface
// from the horizon to the viewer and leaves the next state behind it; the words of a scene fade
// out before the front reaches them and the next words fade in once it has passed.

/** A scene's place in the document, in pixels. */
export type Mark = { top: number; height: number };

export type Beat = {
	/** Index of the scene behind the front, and of the scene beyond it. */
	a: number;
	b: number;
	/** 0 when there is no front; otherwise how far it has come, up to 1. */
	front: number;
	/** How far each scene has run, 0..1. */
	run: number[];
	/** How visible each scene's words are, 0..1. */
	show: number[];
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => {
	const t = clamp01(v);
	return t * t * (3 - 2 * t);
};

// In viewport heights, measured back from the top of the scene that is arriving.
const FRONT_FROM = 0.47;
const FRONT_SPAN = 0.38;
const WORDS_OUT_FROM = 0.4;
const WORDS_OUT_SPAN = 0.15;
const WORDS_IN_FROM = 0.2;
const WORDS_IN_SPAN = 0.16;
const RUN_FROM = 0.3;

export function beat(scroll: number, vh: number, marks: Mark[], end: number): Beat {
	const last = marks.length - 1;
	let a = 0;
	let b = 0;
	let front = 0;
	for (let i = last; i >= 1; i--) {
		const f = clamp01((scroll - (marks[i].top - FRONT_FROM * vh)) / (FRONT_SPAN * vh));
		if (f <= 0) continue;
		if (f < 1) {
			a = i - 1;
			b = i;
			front = f;
		} else {
			a = b = i;
		}
		break;
	}

	const run = marks.map((m, i) => {
		const from = m.top - RUN_FROM * vh;
		const to = i < last ? marks[i + 1].top - RUN_FROM * vh : Math.max(end, from + 1);
		return clamp01((scroll - from) / (to - from));
	});

	const show = marks.map((m, i) => {
		const enter = i === 0 ? 1 : ease((scroll - (m.top - WORDS_IN_FROM * vh)) / (WORDS_IN_SPAN * vh));
		const leave =
			i === last
				? 0
				: ease((scroll - (marks[i + 1].top - WORDS_OUT_FROM * vh)) / (WORDS_OUT_SPAN * vh));
		return enter * (1 - leave);
	});

	return { a, b, front, run, show };
}
