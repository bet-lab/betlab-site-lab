// The landing's sheets, each on the picture it was measured on: 0 the neighbourhood behind the studio window, 1 – 5
// the five buildings in the order the camera meets them.
import type { Quad } from '../../about/pencil.js';
import type { Plan } from './hand.js';
import type { Rect } from './media.js';
import { village } from './s0.js';
import { house } from './s1.js';
import { library } from './s2.js';
import { tenement } from './s3.js';
import { roof } from './s4.js';
import { lane } from './s5.js';

export const SHEETS: readonly Plan[] = [village, house, library, tenement, roof, lane];

/** The paper a sheet has where this part of its picture is on the screen. */
export const paperOf = (plan: Plan, part: Rect): Quad => plan.paper[part.w > 1000 ? 'd' : part.w > 640 ? 'f' : 'p'];
