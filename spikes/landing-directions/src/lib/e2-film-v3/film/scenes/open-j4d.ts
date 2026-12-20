// ?open=j4b with the person marked and the note set as one light read (`?open=j4d`): a line round the
// person's body where their own light falls to half, and the note on frosted light glass with dark type, the
// scale's colours darkened to read on it. Its numbers in the columns of open-j4.ts's noteL.
// Files: ?open=j4b's (open-j4b.ts).
import { makeJ4 } from './open-j4.js';
import { openJ4BStillAlt } from './open-j4b.js';
import { lookAlt } from './open-j4-alt.js';

export const openJ4D = makeJ4(true, 'own/open-j4b', 'd');
export const openJ4DAlt = lookAlt('d');
export const openJ4DStillAlt = openJ4BStillAlt;
