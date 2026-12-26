// Which painter each scene uses.
import type { MakePainter, SceneId } from '../scenes.js';
import { makeAir } from './air.js';
import { makeAITwin } from './ai-twin.js';
import { makeExergyRoom } from './exergy-room.js';
import { makeProb } from './prob.js';
import { makeRenewOne } from './renew-one.js';
import { makeStreetWind } from './street-wind.js';

export const painters: Record<SceneId, MakePainter> = {
	open: makeAir,
	prob: makeProb,
	ai: makeAITwin,
	exergy: makeExergyRoom,
	renew: makeRenewOne,
	env: makeStreetWind
};
