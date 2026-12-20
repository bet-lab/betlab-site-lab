// ?open=j4b with the person marked and the note set as one detection read (`?open=j4c`): brackets at the
// four corners of the box the person's body fills, and the note in a dark panel whose corners carry the
// same brackets, a hairline from corner to corner. Its numbers in the columns of open-j4.ts's noteL.
// Files: ?open=j4b's (open-j4b.ts).
import { makeJ4 } from './open-j4.js';
import { openJ4BStillAlt } from './open-j4b.js';
import { lookAlt } from './open-j4-alt.js';

export const openJ4C = makeJ4(true, 'own/open-j4b', 'c');
export const openJ4CAlt = lookAlt('c');
export const openJ4CStillAlt = openJ4BStillAlt;
