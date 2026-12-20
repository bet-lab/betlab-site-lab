// ?open=j4b with the person marked by their light alone (`?open=j4f`): everyone else's light dimmed further,
// the scale's own marker small above them, and the note on clear frosted glass in a hairline frame. Its
// numbers in the columns of open-j4.ts's noteL.
// Files: ?open=j4b's (open-j4b.ts).
import { makeJ4 } from './open-j4.js';
import { openJ4BStillAlt } from './open-j4b.js';
import { lookAlt } from './open-j4-alt.js';

export const openJ4F = makeJ4(true, 'own/open-j4b', 'f');
export const openJ4FAlt = lookAlt('f');
export const openJ4FStillAlt = openJ4BStillAlt;
