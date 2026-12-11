// Where the page's pictures are: static/sites/gr-cnu/hands/media/ (not in the repository; what each
// file is stands in MEDIA.md beside that folder). The addresses are relative to the page, which is
// served with a closing slash.
import { STILLS } from './timeline.js';

/** A file under the media folder. */
export const media = (name: string) => `../hands/media/${name}`;

/**
 * One cut of the film. The wide cut is the film as it was shot (16:9); the upright one is a 4:5 crop
 * of the same film held on the part each place is about.
 */
export type Cut = {
	dir: 'd' | 'p';
	/** the frame's shape, width over height */
	ratio: number;
	/** the cut is already cropped to its scene: it holds the middle */
	cropped: boolean;
};

export const WIDE: Cut = { dir: 'd', ratio: 16 / 9, cropped: false };
export const TALL: Cut = { dir: 'p', ratio: 4 / 5, cropped: true };

export const still = (cut: Cut, i: number) => media(`${cut.dir}/${STILLS[i]}.webp`);
export const frame = (cut: Cut, run: number, n: number) => media(`${cut.dir}/r${run}/${String(n).padStart(3, '0')}.webp`);
export const photo = (name: string) => media(`n/${name}.webp`);
