// The six photographed scenes of the site: the opening street and one scene per research area.
// Each scene is a photograph split into two layers — the sky and everything that stands on the
// ground — so that what the area studies can be drawn between them or on the buildings.
// Every place below is a share of the photograph (0–1 across, 0–1 down), in its wide frame (L,
// 4:3) and its tall frame (V, 4:5); the tall frame is used where the window is taller than wide and
// the picture's own box is not a wide one all the same (Stage.svelte: 21:20 is where it changes).
import { asset } from '$app/paths';
import type { Lang, TopicId } from '#lib/site/topics.js';

export type SceneId = 'open' | 'prob' | 'ai' | 'exergy' | 'renew' | 'env';
export type FrameId = 'L' | 'V';
export type Pt = readonly [number, number];

const at = asset as unknown as (path: string) => string;
/** This version's own media (static/sites/betlab/e3-strata-v2/media/, not in git). */
export const ownMedia = (file: string) => at(`sites/betlab/e3-strata-v2/media/${file}`);

/**
 * The scenes that stand on a photograph of this version's own. `stem` names its files as a scene's id names the
 * original's: `<stem>-sky-1200.webp`, `-sky-2336`, `-fg-1200`, `-fg-2336`, `-v-sky-1080` and `-v-fg-1080` for the
 * stages and the strips, `-photo-800` and `-photo-1600` for the cards; they are the same sizes as every scene's
 * (`FRAMES`). `focus` and `keep` below hold for it as for any scene's.
 *
 * `strip`: the one whole picture (`<stem>-<strip>-1200.webp`, `-2336`) the strips show, where the two layers are not
 * what the cards show. The renewables' building is closed in its layers, as its scene begins; the cards and the strips
 * show it open.
 */
export const chosenPhoto: Partial<Record<SceneId, { stem: string; strip?: string }>> = {
	renew: { stem: 'renew-one', strip: 'open' }
};

/** A file of a scene's photograph, by the end of its name: of the one chosen for it, or the original e3-strata's
 *  (static/sites/betlab/e3-strata/media/, not in git, not copied). */
export const media = (id: SceneId, file: string) => {
	const own = chosenPhoto[id];
	return own ? ownMedia(`${own.stem}-${file}`) : at(`sites/betlab/e3-strata/media/${id}-${file}`);
};

export const FRAMES = { L: { w: 2336, h: 1752 }, V: { w: 1817, h: 2272 } } as const;

/** the window is taller than wide */
const TALL = '(max-aspect-ratio: 1/1)';
/** how wide the pinned frame is (the landing's areas, an area page's opening): the whole window where it
 *  stands above the words, two thirds of it beside them, a little over half in a narrow window on its side —
 *  the same windows as the blocks of Landing.svelte and Topic.svelte */
export const FRAME_SIZES = `${TALL} 100vw, (max-width: 900px) and (max-aspect-ratio: 7/5) 100vw, (max-width: 559px) 100vw, (max-width: 900px) 53vw, 67vw`;

export const sceneOf: Record<TopicId, SceneId> = {
	probabilistic: 'prob',
	ai: 'ai',
	exergy: 'exergy',
	renewable: 'renew',
	environment: 'env'
};

/** Where the stage keeps the photograph when it has to crop it (object-position, 0–1). */
export const focus: Record<SceneId, Record<FrameId, Pt>> = {
	open: { L: [0.5, 0.04], V: [0.5, 0.6] },
	prob: { L: [0.5, 0.72], V: [0.5, 0.7] },
	ai: { L: [0.5, 0.62], V: [0.5, 0.6] },
	exergy: { L: [0.42, 0.5], V: [0.3, 0.5] },
	renew: { L: [0.42, 0.85], V: [0.4, 0.6] },
	env: { L: [0.5, 0.45], V: [0.5, 0.45] }
};

/**
 * The part of the photograph (0–1) that a computed layer needs in view: `y` from top to bottom, `x`
 * from left to right where the box may crop the photograph's sides too. A box much wider than the
 * photograph crops it top and bottom, and the focus alone can push a part of it out (900 × 700:
 * the renewables' roof stood 92px above a 420px box); a box narrower than the photograph crops its
 * sides, and the terraces' lowest steps and their names went past the right edge (1440 × 900, `a`: the
 * 22 °C step began 17px before the edge, its name was left out). Only the `field` layer keeps it.
 *
 * `mid` in place of `y`: the place down the photograph that a box too low for it has in its middle, as near as the
 * photograph lets it.
 */
export type Keep = { y: [number, number]; mid?: undefined; x?: [number, number] } | { mid: number; y?: undefined; x?: [number, number] };
export const keep: Partial<Record<SceneId, Record<FrameId, Keep>>> = {
	// the terraces from the top roof to the lowest step with exergy left (the ground's leg may go), and
	// across, from past the top roof's start to the end of the lowest step and the name above it
	// the roofs with their machines (the lowest first) and some sky above the highest, room for the
	// forecast: a low box (820 × 600) had cropped that sky and brought the highest roof up into the chart
	ai: { L: { y: [0.2, 0.7] }, V: { y: [0.2, 0.7] } },
	exergy: { L: { y: [0.15, 0.76], x: [0.25, 0.965] }, V: { y: [0.3, 0.75], x: [0.1, 0.97] } },
	// one building cut open (physics/renew-one.ts): from the roof's panels to the basement's floor, and from the
	// boreholes to the building's right wall; what a low box has over goes to the ground and not to the sky. The tall
	// photograph keeps the plain building whole, to its front's right corner, before the cut has passed; it has the
	// nearer of the two boreholes only
	renew: { L: { y: [0.185, 0.81], x: [0.1, 0.835] }, V: { y: [0.235, 0.79], x: [0.09, 0.941] } }
};

/** one axis: the focus (0–1) that keeps [a, b] of a photograph `d` long in a box `size` long, its end `b` first */
const hold = (size: number, d: number, f: number, [a, b]: [number, number]) => {
	if (d - size < 1) return f;
	const pad = Math.min(24, size * 0.04);
	const lo = (b * d - size + pad) / (d - size);
	const hi = (a * d - pad) / (d - size);
	return Math.min(1, Math.max(0, lo, Math.min(f, hi)));
};

/**
 * The focus moved, if it has to be, so that the kept part stays in a W × H box: the far end first
 * (the section's bottom, the lowest step), then the near one as far as there is room.
 */
export const fit = (W: number, H: number, frame: FrameId, f: Pt, part?: Keep): Pt => {
	if (!part || W < 2 || H < 2) return f;
	const { w, h } = FRAMES[frame];
	const s = Math.max(W / w, H / h);
	const over = h * s - H;
	const y = part.mid === undefined ? hold(H, h * s, f[1], part.y) : over < 1 ? f[1] : Math.min(1, Math.max(0, (part.mid * h * s - H / 2) / over));
	return [part.x ? hold(W, w * s, f[0], part.x) : f[0], y];
};

/** The photograph of a scene for cards and tiles, in one picture. */
export const photo = (id: SceneId) => ({
	src: media(id, 'photo-800.webp'),
	srcset: `${media(id, 'photo-800.webp')} 800w, ${media(id, 'photo-1600.webp')} 1600w`
});

/** How a photograph of w × h, drawn with object-fit: cover at the focus, sits in a box. */
export type View = {
	W: number;
	H: number;
	/** the drawn photograph's size and corner */
	dw: number;
	dh: number;
	ox: number;
	oy: number;
	frame: FrameId;
};

export const viewOf = (W: number, H: number, frame: FrameId, f: Pt): View => {
	const { w, h } = FRAMES[frame];
	const s = Math.max(W / w, H / h);
	const dw = w * s;
	const dh = h * s;
	return { W, H, dw, dh, ox: (W - dw) * f[0], oy: (H - dh) * f[1], frame };
};

/** a place in the photograph → a place in the box (CSS px) */
export const px = (view: View, p: Pt): [number, number] => [view.ox + p[0] * view.dw, view.oy + p[1] * view.dh];

/** What a scene draws. `back` lies between the sky and the buildings, `front` over them. */
export type Painter = {
	/** the box changed (or the frame did); the canvases are already sized */
	resize(view: View): void;
	/** One frame of the motion; dt in seconds (capped). `tell`: how far its story is told, 0–1, where that goes with the
	 *  reader's scroll (`tells`): what happens in the picture is then that moment's, forward and back, and only what moves
	 *  about it (the wind, the water, a flame) goes on by time. Without it the painter tells the story by a clock of its own. */
	frame(t: number, dt: number, tell?: number): void;
	/** what the story is told with is not in yet: one that goes with the scroll waits at its beginning, and then catches up */
	readonly waits?: boolean;
	/** told by itself, on an area's page, it stays where it has come to: what comes next in it is not in yet */
	readonly stays?: boolean;
	/** s for each window height of it, where such a story tells itself, on an area's page (Stage's own, if it has none) */
	readonly pace?: number;
	/** a still composition, for readers who ask for less motion */
	still(): void;
	/** px the buildings can go up (and grow, Stage) before words drawn on them meet the frame's edge */
	readonly room?: number;
	/** its words in the other language from here on, all else as it is; the stage gives it its box again right after. A
	 *  painter that has none of this is made again */
	speak?(lang: Lang): void;
	/** another painter has the canvases now, or none: nothing is drawn on them any more */
	dispose?(): void;
};

/**
 * How the computed layer is drawn:
 * - `field`: fields and bands, 3–20px, the quantity filling the area it lives in: every stage of the
 *   site, so an area's own page opens on the picture its landing scene left
 * - `line`: thin lines and small marks over the photograph, the first version's; no page draws it
 */
export type Layer = 'line' | 'field';

/**
 * A trial version of a scene's computed layer (`?prob=` for probability, `?ai=` for AI, `?ex=` for exergy, `?env=` for the
 * indoor and urban environment, on the landing and on the areas' pages), shown side by side before one is kept. '' is the default.
 */
/** the names a trial version may have in the address, a letter, a letter and its second version, a film’s own number or a word (a scene uses the ones it has drawn) */
export const TRIAL_LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'i', 'j', 'k', 'l', 'm', 'n', 's', 't', 'u', 's2', 't2', '18a', '18b', '18c', 'room', 'eve'] as const;
export type Trial = '' | (typeof TRIAL_LETTERS)[number];

/**
 * A trial version that stands on its own photograph instead of the scene's. `stem` names its files as
 * `chosenPhoto`'s does, the stages' six of them: the stages use it, the cards and the strips keep the scene's
 * photograph. Its own `focus` and `keep` take the place of the scene's when given.
 */
export type OwnPhoto = { stem: string; focus?: Record<FrameId, Pt>; keep?: Record<FrameId, Keep> };
/** A kitchen by what its energy is good for (physics/exergy-room.ts), by day and in the evening: kept, from the boiler at the
 *  left to the heat pump outside the window; a lower box gives up the wall's top and the front of the floor alike. */
const KITCHEN: OwnPhoto = { stem: 'exergy-kitchen-2', focus: { L: [0.1, 0.4], V: [0.1, 0.4] }, keep: { L: { mid: 0.48, x: [0.03, 0.81] }, V: { mid: 0.46, x: [0.005, 0.835] } } };
export const trialPhoto: Partial<Record<SceneId, Partial<Record<Trial, OwnPhoto>>>> = {
	exergy: {
		room: KITCHEN,
		eve: KITCHEN
	},
	ai: {
		s: { stem: 'ai-transfer', focus: { L: [0.5, 0.6], V: [0.52, 0.6] }, keep: { L: { y: [0.25, 0.945] }, V: { y: [0.29, 0.93] } } },
		// s2 — the same two buildings (physics/ai-transfer-2.ts), the sky between them cut again
		s2: { stem: 'ai-transfer-2', focus: { L: [0.5, 0.6], V: [0.52, 0.6] }, keep: { L: { y: [0.25, 0.945] }, V: { y: [0.29, 0.93] } } },
		// t — a building and its twin in the water (physics/ai-twin.ts): the rooms it sets, on the building and in the
		// water, kept in view (a low box crops the roof and the reflection's far end), the middle bays first.
		t: { stem: 'ai-twin', focus: { L: [0.5, 0.59], V: [0.5, 0.59] }, keep: { L: { y: [0.34, 0.76], x: [0.14, 0.86] }, V: { y: [0.34, 0.76], x: [0.06, 0.94] } } },
		// t2 — the same photograph, its rooms lit, in the water first (physics/ai-twin-2.ts): the middle between the roof's highest
		// edge and that edge's reflection in the middle of a box lower than the photograph, so that there is as much room over
		// the one as under the other for the two readings
		t2: { stem: 'ai-twin', focus: { L: [0.5, 1], V: [0.5, 1] }, keep: { L: { mid: 0.5874, x: [0.14, 0.86] }, V: { mid: 0.5825, x: [0.06, 0.94] } } },
		// u — occupancy-predictive control (physics/ai-occupancy.ts): kept, the inner bays from the top floor's
		// glass to the paving well out in front of the door, where the walkers come in (a box too low for that
		// drops the top floors, not the door; the tall photograph, centred, cuts both sides alike)
		u: { stem: 'ai-occupancy', focus: { L: [0.5, 0.6], V: [0.5, 0.7] }, keep: { L: { y: [0.29, 0.93], x: [0.27, 0.74] }, V: { y: [0.34, 0.8] } } },
		n: { stem: 'ai-dust', focus: { L: [0.5, 0.4], V: [0.5, 0.4] }, keep: { L: { y: [0.1, 0.42], x: [0.24, 0.8] }, V: { y: [0.24, 0.5], x: [0.18, 0.86] } } },
		// i, j — the axonometric version (physics/ai-iso.ts), the tall frame cut from the wide one; kept: the drawing above
		// the campus and the roofs under it, the drawing first where the box is too low for both
		i: { stem: 'ai-iso', focus: { L: [0.5, 0.45], V: [0.5, 0.45] }, keep: { L: { y: [0.05, 0.6], x: [0.11, 0.89] }, V: { y: [0.16, 0.5] } } },
		j: { stem: 'ai-iso', focus: { L: [0.5, 0.45], V: [0.5, 0.45] }, keep: { L: { y: [0.09, 0.62], x: [0.17, 0.84] }, V: { y: [0.19, 0.45] } } },
		// k, l — in the photograph's own perspective, the avenue of office blocks from high above (physics/ai-depth.ts): the
		// present over the avenue and the roofs with their machines kept in view (a low box keeps the upper roofs, over the
		// nearest one; the tall photograph in a low box, 441 × 441 or 900 × 900, keeps the present and the middle roofs)
		k: { stem: 'ai-depth', focus: { L: [0.4, 0.55], V: [0.45, 0.6] }, keep: { L: { y: [0.14, 0.64], x: [0.1, 0.85] }, V: { y: [0.4, 0.66], x: [0.05, 0.9] } } },
		m: { stem: 'ai-warm', focus: { L: [0.55, 0.6], V: [0.55, 0.6] }, keep: { L: { y: [0.4, 0.86], x: [0.25, 0.96] }, V: { y: [0.3, 0.96], x: [0.35, 0.98] } } },
		l: { stem: 'ai-depth', focus: { L: [0.4, 0.55], V: [0.45, 0.6] }, keep: { L: { y: [0.14, 0.64], x: [0.1, 0.85] }, V: { y: [0.4, 0.66], x: [0.05, 0.9] } } }
	}
};

/**
 * How long a scene's story is where it is told by scrolling (`?by=scroll`, context.ts), in window heights of the landing. A
 * scene that is not here has no story, only its motion: it holds as long as it does without.
 */
export const tells: Partial<Record<SceneId, Partial<Record<Trial, number>>>> = {
	prob: { a: 2 },
	ai: { t2: 1.8, s2: 2 },
	exergy: { room: 3.7, eve: 4 },
	renew: { '': 2.6 },
	env: { a: 1.4 }
};

export type PainterSetup = {
	layer: Layer;
	trial: Trial;
	back: CanvasRenderingContext2D;
	front: CanvasRenderingContext2D;
	frame: FrameId;
	lang: Lang;
	/** device pixels per CSS pixel of each canvas */
	dpr: { back: number; front: number };
};

export type MakePainter = (setup: PainterSetup) => Painter;
