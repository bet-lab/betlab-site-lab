// Which painter each scene uses.
import type { MakePainter, SceneId } from '../scenes.js';
import { makeAir } from './air.js';
import { makeAI } from './ai.js';
import { makeExergy } from './exergy.js';
import { makeProb } from './prob.js';
import { makeRenewOne } from './renew-one.js';
import { makeStreet } from './street.js';

export const painters: Record<SceneId, MakePainter> = {
	open: makeAir,
	prob: makeProb,
	ai: makeAI,
	exergy: makeExergy,
	renew: makeRenewOne,
	env: makeStreet
};
