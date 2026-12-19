// What a frame shows, for someone who cannot see it: the scene's own description, or, when the
// address asks for another version of the scene (TRIALS), that version's — but for the frame's still
// picture, a version without stills of its own is described as the scene's still it shows.
import type { Text } from '#lib/site/topics.js';
import { pictures } from '../copy.js';
import { aiTrialAlt } from './scenes/ai.js';
import { envTrialAlt } from './scenes/env-trial.js';
import { exTrialAlt } from './scenes/exergy.js';
import { openTrialAlt } from './scenes/open.js';
import type { SceneId } from './types.js';

/** Each scene's versions by the letter its parameter takes. */
const TRIAL_ALTS: Partial<Record<SceneId, { key: string; alts: Record<string, Text>; stills?: 'scene' }>> = {
	open: { key: 'open', alts: openTrialAlt },
	ai: { key: 'ai', alts: aiTrialAlt },
	exergy: { key: 'ex', alts: exTrialAlt },
	environment: { key: 'env', alts: envTrialAlt, stills: 'scene' }
};

/** The description of the frame `id` under the address's query `search`; `still`: of its still
 *  picture (a page's tile, or where the canvas cannot draw). */
export const altOf = (id: SceneId, search: string, still = false): Text => {
	const trial = TRIAL_ALTS[id];
	const v = trial && !(still && trial.stills === 'scene') ? new URLSearchParams(search).get(trial.key) : null;
	return trial && v && Object.hasOwn(trial.alts, v) ? trial.alts[v] : pictures[id];
};
