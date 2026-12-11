// Where the page's pictures are: static/sites/gr-cnu/seam/media/ (not in the repository; what each
// file is stands in MEDIA.md beside that folder). The addresses are relative to the page, which is
// served with a closing slash.
import { media } from './copy.js';

export type Side = 'l' | 'r';

/** The still of one half: the frame the film was made from (1600×900). */
export const still = (key: string, side: Side) => media(`${key}-${side}.webp`);
/** The film of one half: 1280×720, no sound, a loop. */
export const clip = (key: string, side: Side) => media(`${key}-${side}.mp4`);
/** A photograph of the news (1200×800). */
export const photo = (name: string) => media(`${name}.webp`);
