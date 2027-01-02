import type { Lang } from '#lib/site/topics.js';
export type { Lang };

export type SceneId = 'open' | 'probabilistic' | 'ai' | 'exergy' | 'renewable' | 'environment';

/** What the small panel beside a frame draws. Every value is 0..1 in the chart's own box. */
export type Chart =
	| { kind: 'forecast'; past: number[]; ahead: number[]; spread: number[]; now: number }
	| { kind: 'fall'; flat: number[]; fall: number[] }
	/** The same along the way of the steam, told by the page's scroll (?exergy=b): what falls (`fall`), under the line of what
	 *  stays; where on the way the frame's point is (`now`, 0..1); and what the two lines are (`names`, that of what stays
	 *  first). The frame writes the rows' values on the picture itself: they are read out here and not shown. */
	| { kind: 'plume'; fall: number[]; now: number; names: [string, string] }
	| { kind: 'odds'; cells: number[]; cols: number; cut: number }
	/** An office's people on the scale of thermal sensation (film/ReadoutOffice.svelte). */
	| ({ kind: 'office' } & Office)
	/** A double skin's three places side by side on one scale of temperature (film/ReadoutGap.svelte): the street,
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
	 *  written stands on the frame once it draws (`live`); where it cannot, its last sentence by the still (`still`). */
	| { kind: 'roof'; stage: 'wait' | 'live' | 'still' }
	/** A façade's cooling through an afternoon (?ai=c told by the scroll, film/scenes/ai-blinds.ts): with its blinds up
	 *  (`open`) and with the model (`model`), evenly spaced, 0..1 upward; the moment the frame is at (`now`, 0..1 along it);
	 *  and what the two lines are (`names`). The rows are read out here and not shown. What is written on the frame itself
	 *  stands there once it draws (`live`), or by its still (`still`): film/Blinds.svelte. */
	| { kind: 'cooling'; stage: 'wait' | 'live' | 'still'; open: number[]; model: number[]; now: number; names: [string, string] }
	/** How far a building's forecast is off by what it is made from (?ai=d told by the scroll, film/scenes/ai-tape.ts): a row to
	 *  each, its bar as long as it is off (`off`, 0..1), as many of them as the story has told (`now`: the last one that has
	 *  come). What is written over the frame itself stands there once it draws (`live`), or by its still (`still`):
	 *  film/Tape.svelte. `alone`: nothing is (?ai=e, film/scenes/ai-light.ts); `next`: the row after `now` is being worked out,
	 *  and its name stands out already. */
	| { kind: 'errors'; stage: 'wait' | 'live' | 'still'; off: number[]; now: number; alone?: boolean; next?: boolean }
	/** A week of a new building's electricity and what was forecast of it (?ai=f told by the scroll, film/ReadoutWeek.svelte):
	 *  what it used on each day (`real`), what was expected from its own few days of records (`own`) and with what other
	 *  buildings have taught as well (`more`), from Monday on, 0..1 upward; how much of the week the forecast and what came of it
	 *  are drawn (`told`, 0..1; null: there is nothing to show yet); how far the forecast has gone over from the one to the other
	 *  (`turn`, 0..1); and the chart's own words. */
	| ({ kind: 'week'; real: readonly number[]; own: readonly number[]; more: readonly number[]; told: readonly [number, number] | null; turn: number; names: { line: readonly [string, string]; real: string }; days: readonly string[] } & Taught)
	/** How good a new building's forecast is by how long it has been open (?ai=f&graph=b, film/ReadoutClimb.svelte): from its own
	 *  records (`own`) and with what other buildings have taught as well (`more`), evenly spaced, 0..1 upward (better); how much
	 *  of each is drawn (`told`, 0..1; null: nothing of the first yet); what the first is, alone and beside the second (`name`);
	 *  and the words under it. */
	| ({ kind: 'climb'; own: readonly number[]; more: readonly number[]; told: readonly [number, number] | null; name: readonly [string, string]; ticks: readonly { at: number; word: string }[] } & Taught)
	/** One day against the ground: the outside air through it (`air`, evenly spaced, 0..1 upward), the ground's
	 *  one temperature (`ground`), the moment the frame is at (`now`, 0..1 along the day), what the two lines are (`names`)
	 *  and the words under the day and the night with where they stand. Where the air is under the ground the space between
	 *  is filled. The frame writes the rows' values on the picture itself, so they are read out here and not shown, unless
	 *  its still stands in the canvas's place (`shown`). */
	| { kind: 'day'; air: number[]; ground: number; now: number; names: [string, string]; words: { at: number; word: string }[]; shown: boolean };

/** Two forecasts of one building, before and after other buildings have taught it: what the panel says of each, its first words
 *  apart from the rest (`says`), and whether the second has come (`turned`). The frame writes how good each is on the picture
 *  itself, so the rows are read out here and only their names are seen. Where the picture has not got the values (`shown`) the
 *  rows have them, under a title that says what they are (`given`). */
export type Taught = { says: readonly (readonly [string, string])[]; turned: boolean; shown: boolean; given: string };

export type Reading = {
	title: string;
	/** Each row's name and its value. */
	rows: [string, string][];
	chart: Chart;
	/** The rows' values as they are read out, where what is written leaves something to the eye (whose each is, of two). */
	heard?: string[];
	/** Each row's name and value stand on one line of type and in one typeface, whatever mark stands by the name. */
	even?: boolean;
	/** What the frame shows now, for those who cannot see it, where that is not what the scene is described as. */
	alt?: string;
};

/** A word and a value written on the picture, at a point of the wide photograph: the words begin there (`end`: they end
 *  there), their middle at its height. `tall`: where they stand on the upright composition (still in the wide photograph's own
 *  measure). `row`: which line under the head line they take where they would stand under it (their place among the marks, if
 *  it is not said). `on`: whether they are there now, for words that come and go with a story, each in a moment of its own. `key`: a line
 *  in the scene's colour before them, as what they name is drawn in it; `then`: what the value comes to, in that colour, and whether it has.
 *  `column`: how far from the first letter the value stands at the least (em), where the values of rows under one another are to
 *  stand in a column. */
export type Mark = { id: string; name: string; value: string; at: [number, number]; tall: [number, number]; end?: boolean; row?: number; on?: boolean; key?: boolean; then?: { value: string; on: boolean }; column?: number };

/** A point that goes along the picture with the page's scroll (?exergy=b, film/Probe.svelte) and what is told of it: a name
 *  and a value to a row. The words keep their place (`words`, their top left corner: `at` in the wide photograph, `low` there
 *  in a low window, `tall` on the upright composition) and a hairline goes from them to the point (`at`). All in the wide
 *  photograph's own measure. */
export type Probe = { at: [number, number]; words: Record<'at' | 'low' | 'tall', readonly [number, number]>; rows: [string, string][] };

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
	/** What the frame shows of its photograph (left, top, width, height, 0..1), of a run that moves across the wide one itself
	 *  (Scene's `roams`) or whose photograph is not 16:9: asked for before each frame is drawn (in px of the canvas). */
	view?(w: number, h: number): readonly [number, number, number, number];
	/** The canvas has a new size, and one picture is drawn on it before the next `frame`: what is drawn at places of the old
	 *  size is to be left out of it, and what follows the page's own boxes set again. The program is in use. */
	resized?(w: number, h: number): void;
	/** Draw over the frame what is no picture of its own shader's: called after every one the canvas gets. */
	over?(): void;
	/** Drawn again, the frame would be the picture it is until `told`, `read` or its size changes: nothing in it goes with the time. */
	rests?(): boolean;
	/** What the frame writes on the picture while its canvas draws. */
	marks?(lang: Lang): Mark[];
	/** The point the frame follows on the picture while its canvas draws, where it has one now (?exergy=b); `shows` is told
	 *  before each frame what part of the photograph is in view (left, top, width, height, 0..1), how high the frame is (px)
	 *  and whether that is on a phone held upright. */
	probe?(lang: Lang): Probe | undefined;
	shows?(part: readonly number[], h: number, upright: boolean): void;
	/** The reading is to be asked for with this frame, not when it next would be: what it tells of comes or goes with
	 *  something drawn on the frame. */
	due?(): boolean;
	/** What the panel says while the still stands in the canvas's place, where that is not `reading`. `soon`: only until the
	 *  canvas draws again, in a moment. */
	stillReading?(lang: Lang, soon?: boolean): Reading;
	dispose?(): void;
	/** While the canvas's context is lost the panel reads as before a canvas drew (it names no one, where the still shows
	 *  no one in particular). */
	blankWhenLost?: boolean;
	/** With motion reduced the frame holds the moment its still shows, so the still's description stands for it. */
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
	/** The same, where it goes with the window's shape: how wide that is for its height, against the photograph. Under 1 the window
	 *  shows so much of the photograph's width, and all of its height; over 1 all of its width, and one part in so many of its height.
	 *  `high`: how high the frame is (px of the page). */
	focusIn?(share: number, high: number): [number, number];
	/** …and as CSS says it of the picture that stands before the page runs (the page is written out ahead of time, for no
	 *  one window): two lengths of `object-position`, in which `cqw` and `cqh` are hundredths of the frame's width and height. */
	focusFirst?: [string, string];
	/** The area's words stand in this frame's sky, as the opening's do, wherever the words lie on the picture. */
	high?: boolean;
	/** …and its panel stands beside them, in the corner across from them, at every size: what the frame draws lies under both,
	 *  so nothing else of the page's does. The page's shade over such a frame is the opening's. */
	beside?: boolean;
	/** Words stand on this frame close under the head line, over what it shows (Run's `marks`): the dark the page lays over its
	 *  head is less, and ends above them. */
	over?: boolean;
	/** Where the upright composition sits in the wide photograph: x, y, width, height (0..1). */
	upright: [number, number, number, number];
	/** The point of the upright composition kept in view where a window narrower than it crops it: its
	 *  middle, unless the frame says another. */
	uprightFocus?: [number, number];
	/** The part of the wide photograph this frame's door shows (Doors.svelte), where the upright composition the
	 *  other doors show leaves out what the frame is about. */
	door?: [number, number];
	/** Where the upright composition has more sky over it than a door has room for: its door shows it from the foot up,
	 *  so many times as high as the door is, round this point of its height (0..1). */
	doorFoot?: { high: number; at: number };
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
	/** The file the canvas of such a frame starts from on a phone held upright: the whole of the photograph in fewer pixels, the
	 *  very picture that stands there before the canvas draws, so it is fetched once. */
	baseTall?: string;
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
/** The panel of the office (film/ReadoutOffice.svelte): a question and its count (how many are
 *  comfortable, of how many), the scale's colours, the words under its ends and middle, the comfort range's two
 *  edges on it, everyone's place and colour, and the one shown now, if someone is (`who`: which of the dots, `a`: how
 *  far the words about them are in, 0..1). All places 0..1. `key`: what the colours mean, where the scale has no
 *  room. `line`: why the one shown feels as they do, where the frame has no room to say it beside them. `said`: what is
 *  said of the one shown, for those who cannot see it. */
export type Office = {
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
