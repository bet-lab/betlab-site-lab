// What a frame shows, for someone who cannot see it: the scene's own description, or, when the
// address asks for another version of the scene (TRIALS), that version's — but for the frame's still
// picture, a version without a still of its own is described as the scene's still it shows.
import type { Text } from '#lib/site/topics.js';
import { pictures } from '../copy.js';
import { aiTrialAlt } from './scenes/ai.js';
import { envTrialAlt } from './scenes/env-trial.js';
import { renewDuskAlt, renewDuskStill } from './scenes/renew-dusk.js';
import { openOwnStill, openTrialAlt, openTrialPhotoAlt, openTrialStillAlt } from './scenes/open.js';
import { yearAlt, yearPhotoAlt, yearStillAlt } from './scenes/prob-year.js';
import type { SceneId } from './types.js';

/** Each scene's versions by the letter its parameter takes, and which of them have a still of their
 *  own (the rest show the scene's). */
const TRIAL_ALTS: Partial<Record<SceneId, { key: string; alts: Record<string, Text>; ownStill: (v: string) => boolean; stills?: Record<string, Text> }>> = {
	open: { key: 'open', alts: openTrialAlt, ownStill: openOwnStill, stills: openTrialStillAlt },
	probabilistic: { key: 'prob', alts: yearAlt, ownStill: () => true, stills: yearStillAlt },
	ai: { key: 'ai', alts: aiTrialAlt, ownStill: () => false },
	renewable: { key: 'renew', alts: { a: renewDuskAlt }, ownStill: () => true, stills: { a: renewDuskStill } },
	environment: { key: 'env', alts: envTrialAlt, ownStill: () => false }
};

/** The description of the frame `id` under the address's query `search`; `still`: of its still
 *  picture (a page's tile, or where the canvas cannot draw). */
export const altOf = (id: SceneId, search: string, still = false): Text => {
	const trial = TRIAL_ALTS[id];
	const v = trial ? new URLSearchParams(search).get(trial.key) : null;
	if (!trial || !v || !Object.hasOwn(trial.alts, v) || (still && !trial.ownStill(v))) return pictures[id];
	return (still && trial.stills && Object.hasOwn(trial.stills, v) ? trial.stills[v] : undefined) ?? trial.alts[v];
};

/** The description of a frame's bare photograph, where a version's shows less than its still (it stands until the
 *  canvas draws). */
export const photoAltOf = (id: SceneId, search: string): Text | undefined => {
	if (id === 'probabilistic' && new URLSearchParams(search).get('prob') === 'a') return yearPhotoAlt;
	const v = id === 'open' ? new URLSearchParams(search).get('open') : null;
	return v !== null && Object.hasOwn(openTrialPhotoAlt, v) ? openTrialPhotoAlt[v] : undefined;
};
