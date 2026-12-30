// The pictures of the area pages: which of them an area shows, one after another, and what each has to say. A
// picture comes with its own sums and its own dots only where it is shown.
import type { TopicId } from '#lib/site/topics.js';
import type { SceneWords } from './say.js';
import type { Scene } from './scene.js';
import { words as breath } from './words-breath.js';
import { words as candles } from './words-candles.js';
import { words as clock } from './words-clock.js';
import { words as falls } from './words-falls.js';
import { words as forty } from './words-forty.js';
import { words as futures } from './words-futures.js';
import { words as gusts } from './words-gusts.js';
import { words as holes } from './words-holes.js';
import { words as homes } from './words-homes.js';
import { words as noon } from './words-noon.js';
import { words as quarter } from './words-quarter.js';
import { words as seasons } from './words-seasons.js';
import { words as shade } from './words-shade.js';
import { words as sweater } from './words-sweater.js';

export type SceneId = 'breath' | 'candles' | 'clock' | 'falls' | 'forty' | 'futures' | 'gusts' | 'holes' | 'homes' | 'noon' | 'quarter' | 'seasons' | 'shade' | 'sweater';

export const scenesOf: Partial<Record<TopicId, readonly SceneId[]>> = {
	environment: ['breath', 'sweater', 'shade', 'gusts', 'homes'],
	probabilistic: ['futures', 'forty', 'holes'],
	ai: ['clock', 'noon'],
	exergy: ['candles', 'falls'],
	renewable: ['seasons', 'quarter']
};

export const sceneOf: Record<SceneId, () => Promise<Scene>> = {
	breath: () => import('./scene-breath.js').then((m) => new m.Breath()),
	candles: () => import('./scene-candles.js').then((m) => new m.Candles()),
	clock: () => import('./scene-clock.js').then((m) => new m.Clock()),
	falls: () => import('./scene-falls.js').then((m) => new m.Falls()),
	forty: () => import('./scene-forty.js').then((m) => new m.Forty()),
	futures: () => import('./scene-futures.js').then((m) => new m.Futures()),
	gusts: () => import('./scene-gusts.js').then((m) => new m.Gusts()),
	holes: () => import('./scene-holes.js').then((m) => new m.Holes()),
	homes: () => import('./scene-homes.js').then((m) => new m.Stacks()),
	noon: () => import('./scene-noon.js').then((m) => new m.Noon()),
	quarter: () => import('./scene-quarter.js').then((m) => new m.Quarter()),
	seasons: () => import('./scene-seasons.js').then((m) => new m.Seasons()),
	shade: () => import('./scene-shade.js').then((m) => new m.Shade()),
	sweater: () => import('./scene-sweater.js').then((m) => new m.Sweater())
};

/** those with a place in the round in them, for which the canvas has to know what is in front of what */
export const roundOf: ReadonlySet<SceneId> = new Set(['homes', 'gusts']);

/** About how high each stands with its words, px: on a phone, and on a window that is not wide enough for its words to
 *  stand in the picture. On a wide one it fills the window, or ends where `wide` says if the window is higher than
 *  that. The page keeps the room until the picture is there. */
export const roomOf: Record<SceneId, readonly [phone: number, narrow: number, wide?: string]> = {
	// (as wide as what its words leave of the window, and so high in proportion)
	breath: [1355, 1255, 'calc(0.5412 * (100vw - var(--pad) - max(28vw - 0.56 * var(--pad), 366px)) + 410px)'],
	candles: [1487, 1323],
	clock: [1490, 1040],
	falls: [1300, 1100],
	forty: [1030, 970],
	futures: [1230, 1145],
	gusts: [1155, 1075],
	holes: [1420, 1212],
	homes: [1235, 1220],
	noon: [1120, 810],
	quarter: [1390, 980],
	seasons: [1300, 1010],
	shade: [1275, 1205, 'calc(80vw + 133px)'],
	sweater: [1280, 1000, '1070px']
};

export const sceneWords: Record<SceneId, SceneWords> = { breath, candles, clock, falls, forty, futures, gusts, holes, homes, noon, quarter, seasons, shade, sweater };
