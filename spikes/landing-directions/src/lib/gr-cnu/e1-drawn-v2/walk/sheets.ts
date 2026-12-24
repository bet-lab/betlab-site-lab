// The landing's drawings, each on the picture it was measured on: 0 the neighbourhood behind the studio window, 1 – 5
// the five buildings in the order the camera meets them. At a building the paper covers all of the picture, so the
// drawing has everything the work changes in it.
import type { Plan } from './hand.js';
import { village } from './s0.js';
import { house } from './s1.js';
import { library } from './s2.js';
import { tenement } from './s3.js';
import { roof } from './s4.js';
import { lane } from './s5.js';

export const SHEETS: readonly Plan[] = [village, house, library, tenement, roof, lane];
