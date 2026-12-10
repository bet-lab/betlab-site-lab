// Where the page's pictures are: static/sites/gr-cnu/film/media/ (not in the repository; what each
// file is stands in MEDIA.md beside that folder). The addresses are relative to the page, which is
// served with a closing slash.

/** A file under the media folder. */
export const media = (name: string) => `media/${name}`;

/**
 * One cut of the film: five stills (the building before, and after each of the four jobs) and the
 * four runs of frames between them. The wide cut is for a screen wider than it is tall, the tall
 * one for a screen held upright.
 */
export type Cut = {
	dir: 'd' | 'p';
	/** frames of each run, numbered from 00 */
	frames: number;
	/** the frame's shape, width over height */
	ratio: number;
	/** where the crop holds when the stage is another shape (0 – 1 across, 0 – 1 down) */
	focus: [number, number];
};

export const WIDE: Cut = { dir: 'd', frames: 62, ratio: 16 / 9, focus: [0.42, 0.5] };
export const TALL: Cut = { dir: 'p', frames: 42, ratio: 9 / 16, focus: [0.5, 0.66] };

export const still = (cut: Cut, scene: number) => media(`${cut.dir}/s${scene}.webp`);
export const poster = (cut: Cut) => media(`${cut.dir}/s0-poster.webp`);
export const frame = (cut: Cut, run: number, n: number) => media(`${cut.dir}/c${run + 1}/${String(n).padStart(2, '0')}.webp`);
export const photo = (name: string) => media(`ph/${name}.webp`);
