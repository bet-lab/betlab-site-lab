// What a frame shows, for someone who cannot see it: the scene's own description, or, when the
// address asks for another version of the scene (TRIALS), that version's.
import type { Text } from '#lib/site/topics.js';
import { pictures } from '../copy.js';
import { aiTrialAlt } from './scenes/ai.js';
import { envTrialAlt } from './scenes/env-trial.js';
import { exTrialAlt } from './scenes/exergy.js';
import { openTrialAlt } from './scenes/open.js';
import type { SceneId } from './types.js';

/** Each scene's versions by the letter its parameter takes. */
const TRIAL_ALTS: Partial<Record<SceneId, { key: string; alts: Record<string, Text> }>> = {
	open: { key: 'open', alts: openTrialAlt },
	ai: { key: 'ai', alts: aiTrialAlt },
	exergy: { key: 'ex', alts: exTrialAlt },
	environment: { key: 'env', alts: envTrialAlt }
};

/** The description of the frame `id` under the address's query `search`. */
export const altOf = (id: SceneId, search: string): Text => {
	const trial = TRIAL_ALTS[id];
	const v = trial ? new URLSearchParams(search).get(trial.key) : null;
	return trial && v && Object.hasOwn(trial.alts, v) ? trial.alts[v] : pictures[id];
};
