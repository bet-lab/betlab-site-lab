// ?open=j4b with the person marked and the note set with no panel (`?open=j4e`): a ring lying on the floor
// under the person, its far side behind them, a hairline from it to the note, and the note's type on the
// picture itself with a soft shadow. Its numbers in the columns of open-j4.ts's noteL.
// Files: ?open=j4b's (open-j4b.ts).
import { makeJ4 } from './open-j4.js';
import { openJ4BStillAlt } from './open-j4b.js';
import { lookAlt } from './open-j4-alt.js';

export const openJ4E = makeJ4(true, 'own/open-j4b', 'e');
export const openJ4EAlt = lookAlt('e');
export const openJ4EStillAlt = openJ4BStillAlt;
