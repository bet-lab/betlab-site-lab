// The six photographed scenes of the site: the opening street and one scene per research area.
// Each scene is a photograph split into two layers — the sky and everything that stands on the
// ground — so that what the area studies can be drawn between them or on the buildings.
// Every place below is a share of the photograph (0–1 across, 0–1 down), in its wide frame (L,
// 4:3) and its tall frame (V, 4:5); the tall frame is used where the window is taller than wide.
import { asset } from '$app/paths';
import type { Lang, TopicId } from '#lib/site/topics.js';
import { tops } from './geo.js';

export type SceneId = 'open' | 'prob' | 'ai' | 'exergy' | 'renew' | 'env';
export type FrameId = 'L' | 'V';
export type Pt = readonly [number, number];

/** The media are the original e3-strata's: static/sites/betlab/e3-strata/media/ (not in git, not copied). */
const at = asset as unknown as (path: string) => string;
export const media = (file: string) => at(`sites/betlab/e3-strata/media/${file}`);

export const FRAMES = { L: { w: 2336, h: 1752 }, V: { w: 1817, h: 2272 } } as const;

/** the window is taller than wide: the tall frame */
export const TALL = '(max-aspect-ratio: 1/1)';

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
	renew: { L: [0.5, 0.42], V: [0.5, 0.42] },
	env: { L: [0.5, 0.45], V: [0.5, 0.45] }
};

/** the highest roof of a scene, for crops in which the subject has to fill the card */
export const topOf = (id: SceneId, frame: FrameId = 'L') => tops[`${id}${frame}`];

/** The photograph of a scene for cards and tiles (the two layers in one picture). */
export const photo = (id: SceneId) => ({
	src: media(`${id}-photo-1600.webp`),
	srcset: `${media(`${id}-photo-800.webp`)} 800w, ${media(`${id}-photo-1600.webp`)} 1600w`,
	tall: media(`${id}-v-photo-900.webp`)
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
	/** one frame of the motion; dt in seconds (capped) */
	frame(t: number, dt: number): void;
	/** a still composition, for readers who ask for less motion */
	still(): void;
};

/**
 * How the computed layer is drawn (the landing's `?layer=`; every other page draws `line`):
 * - `line`: thin lines and small marks over the photograph (the first version)
 * - `field`: fields and bands, 3–20px, the quantity filling the area it lives in
 * - `grain`: the same fields made of moving grains (stippled), the quantity in their colour and density
 */
export type Layer = 'line' | 'field' | 'grain';

export type PainterSetup = {
	layer: Layer;
	back: CanvasRenderingContext2D;
	front: CanvasRenderingContext2D;
	frame: FrameId;
	lang: Lang;
	/** device pixels per CSS pixel of each canvas */
	dpr: { back: number; front: number };
};

export type MakePainter = (setup: PainterSetup) => Painter;
