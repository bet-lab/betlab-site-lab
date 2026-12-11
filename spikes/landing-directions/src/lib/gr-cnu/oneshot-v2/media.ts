// Where the page's pictures are: the original study's folder, static/sites/gr-cnu/oneshot/media/
// (not in the repository; what each file is stands in MEDIA.md beside that folder). This revision
// adds no media of its own. The addresses are relative to the page (…/gr-cnu/oneshot-v2/, served
// with a closing slash), so they climb one level to the original.
import { STILLS } from './timeline.js';

/** A file under the media folder. */
export const media = (name: string) => `../oneshot/media/${name}`;

/**
 * One cut of the walk. The wide cut is the film as it was shot (16:9); the upright one is a 4:5
 * crop of the same film that follows the part of each scene the scene is about.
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
export const poster = (cut: Cut) => media(`${cut.dir}/s0-poster.webp`);
export const frame = (cut: Cut, run: number, n: number) => media(`${cut.dir}/r${run}/${String(n).padStart(3, '0')}.webp`);
export const photo = (name: string) => media(`n/${name}.webp`);
/** A 4:5 picture of an activity post: this revision's own folder, static/sites/gr-cnu/oneshot-v2/media/a/. */
export const post = (name: string) => `media/a/${name}.webp`;
