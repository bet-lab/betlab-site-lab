// Where this candidate's own pictures are: static/sites/gr-cnu/e1-drawn-v2/media/about/i/ (not in the
// repository; what each file is stands in the MEDIA.md kept beside the originals). The pictures of the walk
// it borrows are read through the site's `walk`.
import { asset } from '$app/paths';
import type { Pic } from './copy.js';

const file = asset as unknown as (path: string) => string;
const DIR = '/sites/gr-cnu/e1-drawn-v2/media/about/i/';

export const pic = (name: Pic) => file(`${DIR}${name}.webp`);

/** each picture's pixel size, so its box holds its place before it loads */
export const SIZE: Record<Pic, [number, number]> = {
	desk: [1800, 1200],
	site: [1800, 1200],
	seminar: [1686, 1124]
};

/** where a picture's box holds it when the box is narrower than the picture (the phone's upright cut) */
export const POS: Record<Pic, string> = {
	desk: '60% 50%',
	site: '54% 50%',
	seminar: '50% 50%'
};
