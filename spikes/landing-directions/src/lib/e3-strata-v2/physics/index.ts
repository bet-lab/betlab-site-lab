// Which painter each scene uses.
import type { MakePainter, SceneId } from '../scenes.js';
import { makeAir } from './air.js';
import { makeAI } from './ai.js';
import { makeExergy } from './exergy.js';
import { makeProb } from './prob.js';
import { makeRenew } from './renew.js';
import { makeStreet } from './street.js';

export const painters: Record<SceneId, MakePainter> = {
	open: makeAir,
	prob: makeProb,
	ai: makeAI,
	exergy: makeExergy,
	renew: makeRenew,
	env: makeStreet
};
