// ?open=j4d's line round the person's body, with the note and the page's panel made small and see-through
// (`?open=j5d`): see open-j4.ts (J5) and film/ReadoutJ5.svelte.
// Files: ?open=j4b's (open-j4b.ts).
import { makeJ4 } from './open-j4.js';
import { openJ4BStillAlt } from './open-j4b.js';
import { j5Alt } from './open-j5-alt.js';

export const openJ5D = makeJ4(true, 'own/open-j4b', 'j5d');
export const openJ5DAlt = j5Alt('j5d');
export const openJ5DStillAlt = openJ4BStillAlt;
