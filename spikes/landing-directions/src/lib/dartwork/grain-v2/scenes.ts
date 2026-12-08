// One field on the page: its footage, the cuts of it shown where the whole stage is not, and the
// thing that runs its drawing (clock, canvases, film).

import { createEngine, WHOLE, type Engine, type Topic, type View } from './engine.js';

/** The footage each drawing is fitted to: `<name>.mp4`, with `<name>.jpg` as its first frame. */
export const FOOTAGE: Record<Topic, string> = { mol: 'lattice', heat: 'exchanger', forecast: 'wind', ml: 'district', mpc: 'plant' };

/** The layer under the drawing, for the fields that have one. */
export const UNDER: Partial<Record<Topic, 'refl' | 'glow'>> = { forecast: 'refl', heat: 'glow' };

/**
 * The cut of each scene on a narrow upright screen: 720 of the stage's 1600, four to five, round
 * the part of the subject the drawing is about. Words that would fall outside the cut, or run into
 * each other at the larger size they are set in there, are left out.
 */
export const TALL: Record<Topic, View> = {
	// The edge of the framework: gas on the left, the first pores filling on the right.
	mol: { x0: 250, x1: 970, margin: 40, skip: new Set(['legend', 'passes through']), words: false },
	// Where the hot stream comes in, and the two pipes of the cold one under the shell.
	heat: { x0: 372, x1: 1092, margin: 40, skip: new Set(['leaves cooler']), words: true },
	// The turbines, with the series laid out again across this width.
	forecast: { x0: 56, x1: 776, margin: 36, skip: new Set(['likely range']), words: true },
	// One building with a history between two without.
	ml: { x0: 400, x1: 1120, margin: 40, skip: new Set(['measured']), words: true },
	// Both tanks, and the hours ahead laid out again across what is left of this width.
	mpc: { x0: 84, x1: 804, margin: 36, skip: new Set(['what it can see ahead']), words: true }
};

/**
 * The part of each scene its strip on the last screen looks at, and how closely: a point on the
 * stage, set at the middle of the strip, and how much larger than "the stage's height fills the
 * strip's" it is shown.
 */
export const LOOK: Record<Topic, { x: number; y: number; zoom: number }> = {
	mol: { x: 640, y: 450, zoom: 1 },
	heat: { x: 880, y: 552, zoom: 1.3 },
	forecast: { x: 760, y: 480, zoom: 1.1 },
	ml: { x: 720, y: 520, zoom: 1.2 },
	mpc: { x: 500, y: 480, zoom: 1.1 }
};

/**
 * The part of each scene its band on the last screen of a narrow one shows: a stretch of the stage
 * (its middle, its width and height) that is always seen whole, with as much more of the stage
 * round it as the band's shape takes. Each is where the drawing and its subject meet.
 */
export const BAND: Record<Topic, { x: number; y: number; w: number; h: number }> = {
	// Gas on the left, the first pores filling on the right.
	mol: { x: 735, y: 395, w: 870, h: 300 },
	// The shell, and the two pipes of the cold stream under it.
	heat: { x: 985, y: 575, w: 960, h: 332 },
	// The near turbine, the series running over it, and the range opening ahead of now: the left
	// of the stage, so that now stands clear of the band's name.
	forecast: { x: 600, y: 388, w: 1200, h: 415 },
	// The readings that are learned from, and the one building predicted from them. Every stem
	// ends above the band's name.
	ml: { x: 885, y: 335, w: 910, h: 315 },
	// The store beside the tanks, and the plan for it over the hours ahead.
	mpc: { x: 790, y: 385, w: 1180, h: 408 }
};

/** The whole stage with no words in it: a band shows it too small for them to be read. */
export const QUIET: View = { ...WHOLE, words: false, mute: true };

/**
 * Where the first frame of the footage is held when it has to fill a box of another shape (the
 * opening laid out as a document, a band on the last screen of a narrow one): the point of the
 * picture kept in view, as `object-position`.
 */
export const KEEP: Record<Topic, string> = {
	mol: '34% 50%',
	heat: '44% 60%',
	forecast: '18% 54%',
	ml: '46% 58%',
	mpc: '20% 54%'
};

/** The time, in seconds, the drawings stand at where nothing moves. */
export const STILL = 12;

export type Parts = {
	/** The box the view of the stage is shown in (whatever size it is shown at). */
	film: HTMLElement;
	/** The film, where there is one to run. */
	video: HTMLVideoElement | null;
	draw: HTMLCanvasElement;
	under: HTMLCanvasElement | null;
	/**
	 * The box that shows a part of the view, where one does (a band on the last screen): what its
	 * edge would cut through is left out of the drawing.
	 */
	port?: HTMLElement | null;
};

export class Runner {
	/** Seconds this scene has been running. */
	clock = 0;
	#engine: Engine | null;
	#ratio = 0;
	#text = 0;
	#port = '';
	#awake = false;
	#playing = false;

	/**
	 * `still`: the clock is held, not run. `grow`: the words in the picture are set larger where the
	 * stage is shown small (never on the pinned stage, which is the composition as drawn). `least`:
	 * the fewest canvas pixels to a stage pixel (a strip shows the stage at half size or less, and
	 * does not need the full one).
	 */
	constructor(
		readonly topic: Topic,
		readonly parts: Parts,
		readonly view: View = WHOLE,
		readonly still = false,
		readonly grow = false,
		readonly least = 1
	) {
		this.#engine = createEngine(topic, { draw: parts.draw, under: parts.under }, view, still);
	}

	get awake() {
		return this.#awake;
	}

	/** Take the canvases. */
	wake() {
		if (this.#awake) return;
		this.#awake = true;
		this.#ratio = 0;
		this.#port = '';
		this.fit();
	}

	/** Give the canvases back and stop the film. */
	sleep() {
		this.play(false);
		if (!this.#awake) return;
		this.#awake = false;
		this.#engine?.release();
	}

	/** Match the canvases to the size the stage is shown at. True when they were cleared. */
	fit() {
		if (!this.#awake || !this.#engine) return false;
		const film = this.parts.film.getBoundingClientRect();
		const u = film.width / (this.view.x1 - this.view.x0);
		if (!(u > 0)) return false;
		// What of the stage the box round the view shows, to the nearest stage px.
		let moved = false;
		if (this.parts.port) {
			const port = this.parts.port.getBoundingClientRect();
			const box = {
				x0: this.view.x0 + Math.round((port.left - film.left) / u),
				y0: Math.round((port.top - film.top) / u),
				x1: this.view.x0 + Math.round((port.right - film.left) / u),
				y1: Math.round((port.bottom - film.top) / u)
			};
			const key = `${box.x0} ${box.y0} ${box.x1} ${box.y1}`;
			if (key !== this.#port) {
				this.#port = key;
				this.#engine.within(box);
				moved = true;
			}
		}
		const ratio = Math.min(2, Math.max(this.least, (devicePixelRatio || 1) * u));
		// Words in the picture are 13 px on the stage: keep them near 11 px on the screen.
		const text = this.grow ? Math.round(Math.min(1.7, Math.max(1, 11 / (13 * u))) * 20) / 20 : 1;
		if (ratio === this.#ratio && text === this.#text) return moved;
		this.#ratio = ratio;
		this.#text = text;
		this.#engine.size(ratio, text);
		return true;
	}

	paint(time = this.clock) {
		if (this.#awake) this.#engine?.frame(time);
	}

	/** How much lines of text stand over the picture's lower left (the opening's), 0 to 1. */
	hush(amount: number) {
		this.#engine?.hush(amount);
	}

	warm(ms: number) {
		return this.#engine ? this.#engine.warm(ms) : true;
	}

	play(on: boolean) {
		if (on === this.#playing) return;
		this.#playing = on;
		const v = this.parts.video;
		if (!v) return;
		if (on) {
			v.preload = 'auto';
			v.play()?.catch(() => {});
		} else v.pause();
	}

	/** Stand the film at one moment. */
	hold(time: number) {
		const v = this.parts.video;
		if (!v) return;
		const go = () => (v.currentTime = time % (v.duration || 5));
		v.preload = 'auto';
		if (v.readyState >= 2) go();
		else {
			v.addEventListener('loadeddata', go, { once: true });
			if (v.networkState === v.NETWORK_EMPTY || v.readyState === 0) v.load();
		}
	}
}
