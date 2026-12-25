// The page's pictures. The desk is the one 교과목 ends on (its model finished). Of the place it stands for there is the
// photograph; how soon every point of it is there: `when` for the building and its yard (red; green says how much of a point
// is theirs) and `around` for all that is round them; and the forecourt from before anybody stood in it. A wide screen and
// an upright phone have their own. The three kinds of work each have two: the model, and the same as it is.
import { asset } from '$app/paths';
import type { Cut } from '../courses/space.js';
import { fetched } from '../walk/album.js';

/** `asset` is typed by the app's own files; these are built from data. */
const file = asset as unknown as (path: string) => string;
const at = (name: string) => file(`sites/gr-cnu/e1-drawn-v2/media/${name}.webp`);
export const media = (name: string) => at(`programs/${name}`);
export const desk = (cut: Cut) => at(`courses/${cut}/done`);

/** What the canvas holds, by the place each has in its shader. */
export const HELD = ['when', 'around', 'out', 'empty'] as const;
export type Held = (typeof HELD)[number];

/** Which of them a picture that has come is, if any: the desk is not drawn, but waited for. */
export const heldAs = (name: string): Held | undefined => HELD.find((h) => name.startsWith('programs/') && name.endsWith(`/${h}`));

export const album = (cut: Cut, told: { came(name: string): void; fail(): void }) =>
	fetched({ first: [`courses/${cut}/done`, `programs/${cut}/when`, `programs/${cut}/around`, `programs/${cut}/out`, 'programs/empty'], then: [], last: [] }, at, told);
