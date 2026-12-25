// The film: one frame for the opening and one for each research area. A frame is a photograph, a
// loop of film of the same view, and a reading laid on the things in it (scenes/).
import type { TopicId } from '#lib/site/topics.js';
import { meta } from './meta.js';
import { ai } from './scenes/ai.js';
import { environment } from './scenes/environment.js';
import { exergy } from './scenes/exergy.js';
import { open } from './scenes/open.js';
import { probabilistic } from './scenes/probabilistic.js';
import { renewable } from './scenes/renewable.js';
import type { Scene, SceneId } from './types.js';

export const scenes: Record<SceneId, Scene> = { open, probabilistic, ai, exergy, renewable, environment };

export const sceneOf = (id: TopicId): SceneId => id;

/** How much light a frame's coloured thing gives off in look b (`?tone=b`), and so how far it spills
 *  round it — on the film (its shader) and on the stills (the doors, the frames of the inner pages)
 *  alike. 0: the thing is not a light. The room's air is not: it is coloured, and gives no light. */
export const GLOW: Record<SceneId, number> = { open: 0.6, probabilistic: 0.2, ai: 0.4, exergy: 0.45, renewable: 0.8, environment: 0 };

/** The colour a frame lays on its things, as CSS. */
export const inkOf = (id: SceneId, alpha = 1) => {
	const k = scenes[id].ink;
	return `oklch(${k.l} ${k.c} ${k.h}${alpha < 1 ? ` / ${alpha}` : ''})`;
};

/** A frame's files share a stem; a phone held upright has its own composition of each (`-p`). */
export const stemOf = (id: SceneId, upright = false) => `${scenes[id].stem}${upright ? '-p' : ''}`;

/** The frame with its reading laid on, as a still (tiles, and where the canvas cannot draw). */
export const still = (id: SceneId, size: 'l' | 's' | 'p' = 'l') =>
	size === 'p' ? `${scenes[id].stem}-p-read.webp` : `${scenes[id].stem}-read${size === 's' ? '-s' : ''}.webp`;

/** The frame as the bare photograph. */
export const photo = (id: SceneId, upright = false) => `${stemOf(id, upright)}.webp`;

/** Where the frame's loop of film sits in the wide photograph, and whether it carries a matte. */
export const filmOf = (id: SceneId) => {
	const own = scenes[id].film;
	if (own) return own;
	const m = (meta as unknown as Record<string, { film: readonly number[]; matte: number }>)[id === 'probabilistic' ? 'prob' : id];
	return { box: m.film, matte: m.matte };
};

/** Whether an area's words stand in this frame's sky (Scene.high). */
export const highOf = (id: SceneId) => !!scenes[id].high;
/** Whether a frame says all it has to say on its picture (Scene.alone), in the version the address asks for. */
export const aloneOf = (id: SceneId) => !!scenes[id].alone;

/** How much of the landing's own shade a frame keeps; nothing said, all of it. */
export const shadeOf = (id: SceneId) => scenes[id].shade;

export { UPRIGHT } from './upright.js';
