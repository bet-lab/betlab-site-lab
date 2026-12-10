// The film: one frame for the opening and one for each research area. A frame is a photograph and
// a reading laid on the things in it (scenes/).
import type { TopicId } from '#lib/site/topics.js';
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

/** The frame with its reading laid on, as a still (doors, tiles, and where the canvas cannot draw). */
export const still = (id: SceneId, size: 'l' | 's' = 'l') => `${id}-read${size === 's' ? '-s' : ''}.webp`;
