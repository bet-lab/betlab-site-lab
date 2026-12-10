// Where the page's pictures are: static/sites/gr-cnu/oneday/media/ (not in the repository; what each
// file is stands in MEDIA.md beside that folder). Addresses are relative to the page, which is served
// with a closing slash.

/** A file under the media folder. */
export const media = (name: string) => `media/${name}`;

/**
 * One cut of the day: seven stills (the moments that stand) and the six runs of frames between them.
 * Both cuts hold the same 4:5 frame; the large one is for a picture wider than about 400 px on screen,
 * the small one for a phone or a low screen.
 */
export type Cut = {
	dir: 'd' | 'p';
	/** frames in each run, numbered from 00 */
	frames: number;
};

export const LARGE: Cut = { dir: 'd', frames: 28 };
export const SMALL: Cut = { dir: 'p', frames: 28 };

export const still = (cut: Cut, n: number) => media(`${cut.dir}/s${n}.webp`);
export const frame = (cut: Cut, run: number, n: number) => media(`${cut.dir}/c${run}/${String(n).padStart(2, '0')}.webp`);
/** The small first picture that stands until the canvas has one. */
export const poster = (cut: Cut) => media(`${cut.dir}/s0-poster.webp`);
export const photo = (name: string) => media(`ph/${name}.webp`);
