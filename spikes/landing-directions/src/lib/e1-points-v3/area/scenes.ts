// The pictures of the area pages: which of them an area shows, one after another, and what each has to say. A
// picture comes with its own sums and its own dots only where it is shown.
import type { TopicId } from '#lib/site/topics.js';
import type { SceneWords } from './say.js';
import type { Scene } from './scene.js';
import { words as clock } from './words-clock.js';
import { words as futures } from './words-futures.js';
import { words as noon } from './words-noon.js';
import { words as quarter } from './words-quarter.js';
import { words as seasons } from './words-seasons.js';

export type SceneId = 'clock' | 'futures' | 'noon' | 'quarter' | 'seasons';

export const scenesOf: Partial<Record<TopicId, readonly SceneId[]>> = {
	probabilistic: ['futures'],
	ai: ['clock', 'noon'],
	renewable: ['seasons', 'quarter']
};

export const sceneOf: Record<SceneId, () => Promise<Scene>> = {
	clock: () => import('./scene-clock.js').then((m) => new m.Clock()),
	futures: () => import('./scene-futures.js').then((m) => new m.Futures()),
	noon: () => import('./scene-noon.js').then((m) => new m.Noon()),
	quarter: () => import('./scene-quarter.js').then((m) => new m.Quarter()),
	seasons: () => import('./scene-seasons.js').then((m) => new m.Seasons())
};

/** About how high each stands with its words, px: on a phone, and on a window that is not wide enough for its words to
 *  stand in the picture (on a wide one it fills the window). The page keeps the room until the picture is there. */
export const roomOf: Record<SceneId, readonly [phone: number, narrow: number]> = {
	clock: [1490, 1040],
	futures: [1230, 1145],
	noon: [1120, 810],
	quarter: [1390, 980],
	seasons: [1300, 1010]
};

export const sceneWords: Record<SceneId, SceneWords> = { clock, futures, noon, quarter, seasons };
