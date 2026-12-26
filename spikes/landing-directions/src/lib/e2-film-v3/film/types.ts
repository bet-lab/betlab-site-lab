import type { Lang } from '#lib/site/topics.js';

export type SceneId = 'open' | 'probabilistic' | 'ai' | 'exergy' | 'renewable' | 'environment';

/** What the small panel beside a frame draws. Every value is 0..1 in the chart's own box. */
export type Chart =
	| { kind: 'bars'; bars: number[]; mark: number }
	| { kind: 'forecast'; past: number[]; ahead: number[]; spread: number[]; now: number }
	| { kind: 'fall'; flat: number[]; fall: number[] }
	| { kind: 'pair'; a: number[]; b: number[] }
	| { kind: 'band'; lo: number; hi: number; trail: number[] }
	| { kind: 'odds'; cells: number[]; cols: number; cut: number }
	/** A scale end to end (thermal sensation: ?open=j3, j4): its tick labels, the words under its ends and
	 *  middle, a range on it (lo..hi, named `band`), its colours along it (`ramp`, evenly spaced, '' for
	 *  none), and a dot for each of many (`dots`) and one mark (`mark`), at x 0..1 in its colour; `quiet`
	 *  dots are small and faint, beneath the mark. `diverging` (?open=j3b, j4b): the colours run through the
	 *  range too, white at its middle, and the range is marked by its two edges instead of a shade. */
	| {
			kind: 'scale';
			ticks: string[];
			words: string[];
			lo: number;
			hi: number;
			band: string;
			ramp: string[];
			dots?: { x: number; c: string }[];
			mark?: { x: number; c: string };
			quiet?: boolean;
			diverging?: boolean;
			/** The row the range's key (a white dot, for those within it) stands by, on a diverging scale (default 0). */
			keyRow?: number;
	  }
	/** A section up a height: `air` the quantity at each height, bottom to top, against `base` (one value
	 *  for every height, drawn dashed); `scale` colours the line, its stops spread evenly from where it is
	 *  `from` to where it is `to` (the scale the frame paints with); `ends` name the bottom and the top of
	 *  the height, `marks` the values at `from` and `to`, written under the axis. */
	| { kind: 'profile'; air: number[]; base: number; from: number; to: number; scale: string[]; ends: [string, string]; marks: [string, string]; keys?: readonly string[] }
	/** A cut through a double skin, the street on the left, the rooms on the right: the temperature (0..1, upward)
	 *  of the street, of the air between the skins (`gaps`, the cooler and the warmer face's, in their colours
	 *  `tones`) and of the rooms; the warmth the gap holds above the street filled in the `scale`'s colours;
	 *  `words` name the street, the gap and the rooms under the cut. */
	| { kind: 'wall'; street: number; room: number; gaps: [number, number]; tones: [string, string]; scale: string[]; words: [string, string, string]; keys?: readonly string[] }
	/** A double skin's three places side by side on one scale of temperature (?open=g10, film/ReadoutGap.svelte): the street,
	 *  the air between the skins, the rooms (`words` name them). `at` holds one state of them, or two at once, the summer's
	 *  before the winter's; in each `gap` runs from the coolest of its air to the warmest and `says` are the values as
	 *  written. What the gap has over the street is filled, in the colours `warmth` (from cool to warm); it streams upward
	 *  while both vents are open. `heard`: the values as they are read out, where what is seen beside them tells more. `shut` says how far the vents at the gap's foot and its top have closed. */
	| {
			kind: 'skins';
			at: { street: number; gap: [number, number]; room: number; says: [string, string, string]; heard?: [string, string, string] }[];
			words: [string, string, string];
			warmth: [string, string];
			shut: [number, number];
	  }
	/** The year of evenings (?prob=a, film/Year.svelte): no panel (its `rows` are empty). It stands in the frame's sky, or
	 *  under the words where the frame stands over them, once the frame draws (`live`), or whole by the still (`still`). */
	| { kind: 'year'; stage: 'wait' | 'live' | 'still' }
	/** The roof whose machines the futures disagree on (?prob=b, film/Roof.svelte): no panel (its `rows` are empty). What is
	 *  written stands on the frame once it draws (`live`). */
	| { kind: 'roof'; stage: 'wait' | 'live' }
	/** One day against the ground (?renew=a): the outside air through it (`air`, evenly spaced, 0..1 upward), the ground's
	 *  one temperature (`ground`), the moment the frame is at (`now`, 0..1 along the day), what the two lines are (`names`)
	 *  and the words under the day and the night with where they stand. Where the air is under the ground the space between
	 *  is filled. The frame writes the rows' values on the picture itself, so they are read out here and not shown, unless
	 *  its still stands in the canvas's place (`shown`). */
	| { kind: 'day'; air: number[]; ground: number; now: number; names: [string, string]; words: { at: number; word: string }[]; shown: boolean };

/** A row's value is one string, or cells that stand in columns with the same cells of the other rows
 *  (numbers right-aligned, units after them, the dot between two values one under another). */
export type Reading = {
	title: string;
	rows: [string, string | string[]][];
	chart: Chart;
	compact?: Compact;
	/** The rows' values as they are read out, where what is written leaves something to the eye (whose each is, of two). */
	heard?: string[];
	/** Each row's name and value stand on one line of type and in one typeface, whatever mark stands by the name (?open=g10). */
	even?: boolean;
	/** (?open=j6b, j6c, j6d) What the office's panel draws besides its scale. */
	office?: Office;
	/** What the frame shows now, for those who cannot see it, where that is not what the scene is described as. */
	alt?: string;
};

/** (?open=j5a–d) The panel drawn small and see-through, each its own way (film/ReadoutJ5.svelte), from the
 *  reading's scale (`chart`) and these: the person marked, while someone is — their PMV as written, where it
 *  falls (0..1) and its colour, the scale's word for it — those within the range of the room and the room,
 *  the words it is written in, and (j5a) the inputs' short names with what each stands for. */
export type Compact = {
	look: 'j5a' | 'j5b' | 'j5c' | 'j5d';
	marked: { pmv: string; x: number; c: string; word: string } | null;
	ok: number;
	of: number;
	say: { name: string; short: string; pointed: string; room: string; people: string; cold: string; hot: string };
	key?: [string, string][];
};

/** A word and a value written on the picture (?renew=a), at a point of the wide photograph: the words begin there, their
 *  middle at its height. `tall`: where they stand on the upright composition (still in the wide photograph's own measure). */
export type Mark = { id: string; name: string; value: string; at: [number, number]; tall: [number, number] };

export type Run = {
	/**
	 * Advance the model and write this frame's uniforms. The program is in use. `clip` is where the
	 * frame's loop of film is (0..1), so what the model draws keeps time with the film; `filmed`, whether
	 * that film is on the frame now (its uHasVideo). `read`, how much of its reading the page has laid on (its uRead).
	 * `told`: where the frame's story goes with the page's scroll (story.ts), how far it has got (0 … 1); not given, it goes
	 * with the time.
	 */
	frame(t: number, dt: number, clip: number, filmed: boolean, read?: number, told?: number): void;
	reading(lang: Lang): Reading;
	/** The frame was not in view until now: what comes or goes in a moment of its own is there, or gone, with its next frame. */
	afresh?(): void;
	/** What the frame shows of the wide photograph (left, top, width, height, 0..1), of a run that moves across it itself
	 *  (Scene's `roams`): asked for when the canvas has a new size, before the next frame is drawn. */
	view?(w: number, h: number): readonly [number, number, number, number];
	/** The frame has been drawn, and what is on the canvas may still be copied (?open=j6d keeps a picture of it). */
	drew?(): void;
	/** Drawn again, the frame would be the picture it is until `told`, `read` or its size changes: nothing in it goes with the time. */
	rests?(): boolean;
	/** What the frame writes on the picture while its canvas draws (?renew=a). */
	marks?(lang: Lang): Mark[];
	/** The reading is to be asked for with this frame, not when it next would be: what it tells of comes or goes with
	 *  something drawn on the frame (?open=j6b). */
	due?(): boolean;
	/** What the panel says while the still stands in the canvas's place, where that is not `reading` (?open=g10). */
	stillReading?(lang: Lang): Reading;
	dispose?(): void;
	/** While the canvas's context is lost the panel reads as before a canvas drew (?open=j4b: it names no one
	 *  the still does not circle). */
	blankWhenLost?: boolean;
	/** With motion reduced the frame holds the moment its still shows (?open=g9 stays in summer), so the
	 *  still's description stands for it. */
	heldAsStill?: boolean;
};

export type Scene = {
	/**
	 * The frame's files share a stem. `<stem>.webp` is the photograph; `-b` the same with the thing in
	 * front taken out, `-f` that thing alone, `-d` the numbers registered to it (red: the thing the
	 * colour is laid on, green: when the colour reaches it, blue: where the film moves), `.mp4` the
	 * loop of film. `<stem>-p…` is the same set composed for a phone held upright.
	 */
	stem: string;
	/** Further textures: uniform name → the end of the file's name (`e.png` → `<stem>-e.png`). */
	more: Record<string, string>;
	frag: string;
	/** The point of the photograph kept in view when the frame is cropped. */
	focus: [number, number];
	/** The same, where it goes with how much of the photograph's width the window shows (0..1; a window as wide for its
	 *  height as the photograph, or wider, shows all of it). */
	focusIn?(share: number): [number, number];
	/** The area's words stand in this frame's sky, as the opening's do, wherever the words lie on the picture. */
	high?: boolean;
	/** Where the upright composition sits in the wide photograph: x, y, width, height (0..1). */
	upright: [number, number, number, number];
	/** The point of the upright composition kept in view where a window narrower than it crops it: its
	 *  middle, unless the frame says another. */
	uprightFocus?: [number, number];
	/** OKLCH of the colour laid on: for the panel and the page around it. */
	ink: { l: number; c: number; h: number };
	/** A frame with a photograph of its own: where its loop of film sits in that photograph (x, y,
	 *  width, height, 0..1) and whether the film carries a matte. Without it, the frame's entry in
	 *  `meta` says. */
	film?: { box: readonly number[]; matte: number };
	/** How much of the shade the page lays over its frame this one keeps (0..1; all of it unless it says):
	 *  less where the picture already gives its words the contrast they need. */
	shade?: number;
	/** The file the canvas starts from, where that is not `-b.webp`: a frame whose photograph is that very picture
	 *  names it (`.webp`), so it is fetched once. */
	base?: string;
	/** The frame moves across the wide photograph by itself (Run's `view`): its canvas draws from the wide files on a phone
	 *  held upright too. */
	roams?: boolean;
	/** The frame has no loop of film (nothing in it moves but what is drawn): none is asked for. */
	silent?: boolean;
	/** A few pixels of the photograph, wide and upright, as `data:` addresses: they stand behind the pictures, spread
	 *  over the frame, until the photograph has come. */
	veil?: { wide: string; tall: string };
	/** `shown`: the frame has been seen with its reading already, so nothing need arrive again.
	 *  `again`: ask for one more frame — for something the model loads after it is made (a mask, a
	 *  texture of words), which a frame held still (motion reduced) would otherwise never show.
	 *  `told`: the picture that stands until this run draws is the frame's still, not its bare photograph. */
	create(gl: WebGL2RenderingContext, prog: WebGLProgram, shown?: boolean, again?: () => void, told?: boolean): Run;
};

/** A context that takes every call and draws nothing. A frame's model runs on it, so the panel has a
 *  reading from the same calculation whether or not a canvas draws. */
export const noGL = new Proxy({} as WebGL2RenderingContext, { get: () => () => null });

export const U = (gl: WebGL2RenderingContext, prog: WebGLProgram) => {
	const cache = new Map<string, WebGLUniformLocation | null>();
	return (name: string) => {
		if (!cache.has(name)) cache.set(name, gl.getUniformLocation(prog, name));
		return cache.get(name)!;
	};
};

/** A small ring of recent values for a chart. */
export const ring = (n: number, fill = 0) => {
	const v = new Array<number>(n).fill(fill);
	return {
		push(x: number) {
			v.push(x);
			v.shift();
		},
		get values() {
			return v;
		}
	};
};

/** Deterministic noise for the models (a page looks the same on every visit). */
export const rng = (seed: number) => {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};
/** Run a frame's model for a while before it is first seen, so its panel opens with a history. */
export const warm = (run: Run, seconds = 24, dt = 0.05): Run => {
	for (let t = -seconds; t < 0; t += dt) run.frame(t, dt, (((t / 5) % 1) + 1) % 1, false);
	return run;
};
export const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** A value read off a looped list at a phase 0..1, between its entries. */
export const loopAt = (v: readonly number[], phase: number) => {
	const x = (((phase % 1) + 1) % 1) * v.length;
	const i = Math.floor(x) % v.length;
	return v[i] + (v[(i + 1) % v.length] - v[i]) * (x - Math.floor(x));
};

/** (?open=j6b, j6c, j6d) The panel of the office (film/ReadoutJ6.svelte): a question and its count (how many are
 *  comfortable, of how many), the scale's colours, the words under its ends and middle, the comfort range's two
 *  edges on it, everyone's place and colour, and the one shown now, if someone is (`who`: which of the dots, `a`: how
 *  far the words about them are in, 0..1). All places 0..1. `key`: what the colours mean, where the scale has no
 *  room. `line`: why the one shown feels as they do, where the frame has no room to say it beside them. `said`: what is
 *  said of the one shown, for those who cannot see it. */
export type Office = {
	look: 'j6b' | 'j6c' | 'j6d';
	ask: string;
	/** How many of how many: the words before the number, it, and those after it. */
	count: [string, string, string];
	words: readonly [string, string, string];
	range: [number, number];
	ramp: string[];
	dots: { x: number; c: string }[];
	marked: { x: number; c: string; pmv: string; who: number; a: number } | null;
	key: readonly { c: string; say: string }[];
	line: { say: string; c: string } | null;
	said: string | null;
};
