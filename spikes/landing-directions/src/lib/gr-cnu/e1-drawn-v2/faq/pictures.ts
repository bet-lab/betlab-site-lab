// The room's pictures: the empty room under the paper (`under`) and without it (`bare`), and each thing by itself, laid over
// them where it stood (space.ts). `all` is the same room with everything in it, for the page standing still.
import { asset } from '$app/paths';
import { fetched } from '../walk/album.js';
import { ORDER } from './space.js';

/** The two sizes they come in: the wide screen's, and the phone's. */
export type Cut = 'd' | 'p';

/** `asset` is typed by the app's own files; these are built from data. */
const file = asset as unknown as (path: string) => string;
export const media = (name: string) => file(`sites/gr-cnu/e1-drawn-v2/media/faq/${name}.webp`);

/** How large a thing may be drawn: px of the screen to a unit, for a canvas with `ratio` pixels to a px. */
export const most = (cut: Cut, ratio: number) => ((cut === 'd' ? 3.504 : 2.2) * 1.25) / Math.max(1.6, ratio);

/** The things are fetched when they are asked for (`ask`), or all of them (`fill`). */
export const album = (cut: Cut, told: { came(name: string): void; fail(): void }) =>
	fetched({ first: ['under'], then: [], last: [...ORDER, 'bare'] }, (name) => media(`${cut}/${name}`), told);
