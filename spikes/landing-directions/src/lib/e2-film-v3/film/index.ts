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
	const m = (meta as unknown as Record<string, { film: readonly number[]; matte: number }>)[id === 'probabilistic' ? 'prob' : id];
	return { box: m.film, matte: m.matte };
};

/** The window a phone held upright is: the frame stands over the words rather than behind them. */
export const UPRIGHT = '(max-width: 900px) and (orientation: portrait)';
