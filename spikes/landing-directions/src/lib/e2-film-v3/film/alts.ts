// What a frame shows, for someone who cannot see it: the scene's own description, or, when the
// address asks for another version of the scene (TRIALS), that version's — but for the frame's still
// picture, a version without a still of its own is described as the scene's still it shows.
import type { Text } from '#lib/site/topics.js';
import { pictures } from '../copy.js';
import { aiTrialAlt } from './scenes/ai.js';
import { aiTransferPhotoAlt } from './scenes/ai-transfer.js';
import { envTrialAlt } from './scenes/env-trial.js';
import { openG10OnceAlt } from './scenes/open-g10.js';
import { openG12Alt } from './scenes/open-g12.js';
import { renewDuskAlt, renewDuskOnceAlt, renewDuskPhotoAlt, renewDuskStill } from './scenes/renew-dusk.js';
import { openOwnStill, openTrialAlt, openTrialPhotoAlt, openTrialStillAlt } from './scenes/open.js';
import { roofAlt, roofAsked, roofPhotoAlt, roofStillAlt } from './scenes/prob-roof.js';
import { yearAlt, yearPhotoAlt, yearStillAlt } from './scenes/prob-year.js';
import { storyOf } from './story.js';
import type { SceneId } from './types.js';

/** Each scene's versions by the letter its parameter takes, and which of them have a still of their
 *  own (the rest show the scene's). `once`: the same frame where its story goes with the scroll and is told once
 *  (story.ts), for a version whose own description has it come round again. */
const TRIAL_ALTS: Partial<Record<SceneId, { key: string; alts: Record<string, Text>; ownStill: (v: string) => boolean; stills?: Record<string, Text>; once?: Record<string, Text> }>> = {
	open: { key: 'open', alts: openTrialAlt, ownStill: openOwnStill, stills: openTrialStillAlt, once: { g10: openG10OnceAlt, g12: openG12Alt.once } },
	probabilistic: { key: 'prob', alts: yearAlt, ownStill: () => true, stills: yearStillAlt },
	ai: { key: 'ai', alts: aiTrialAlt, ownStill: () => false },
	renewable: { key: 'renew', alts: { a: renewDuskAlt }, ownStill: () => true, stills: { a: renewDuskStill }, once: { a: renewDuskOnceAlt } },
	environment: { key: 'env', alts: envTrialAlt, ownStill: () => false }
};

/** The description of the frame `id` under the address's query `search`; `still`: of its still
 *  picture (a page's tile, or where the canvas cannot draw). */
export const altOf = (id: SceneId, search: string, still = false): Text => {
	if (id === 'probabilistic' && search && roofAsked()) return still ? roofStillAlt : roofAlt;
	const trial = TRIAL_ALTS[id];
	const v = trial ? new URLSearchParams(search).get(trial.key) : null;
	if (!trial || !v || !Object.hasOwn(trial.alts, v) || (still && !trial.ownStill(v))) return pictures[id];
	if (!still && trial.once && Object.hasOwn(trial.once, v) && storyOf(id, search)) return trial.once[v];
	return (still && trial.stills && Object.hasOwn(trial.stills, v) ? trial.stills[v] : undefined) ?? trial.alts[v];
};

/** The photographs a story told by the scroll begins with (story.ts), where nothing else says what they show. */
const ONCE_PHOTO: Partial<Record<SceneId, Text>> = { ai: aiTransferPhotoAlt, renewable: renewDuskPhotoAlt };

/** The description of a frame's bare photograph, where a version's shows less than its still (it stands until the
 *  canvas draws). */
export const photoAltOf = (id: SceneId, search: string): Text | undefined => {
	if (id === 'probabilistic' && search && roofAsked()) return roofPhotoAlt;
	if (id === 'probabilistic' && new URLSearchParams(search).get('prob') === 'a') return yearPhotoAlt;
	if (ONCE_PHOTO[id] && storyOf(id, search)) return ONCE_PHOTO[id];
	const v = id === 'open' ? new URLSearchParams(search).get('open') : null;
	return v !== null && Object.hasOwn(openTrialPhotoAlt, v) ? openTrialPhotoAlt[v] : undefined;
};
