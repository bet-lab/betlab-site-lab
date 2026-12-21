// Where the wall and the things pinned to it are: static/sites/gr-cnu/e1-drawn-v2/media/about/g/ (not in the
// repository; what each file is stands in the MEDIA.md kept beside the originals). Each thing is cut to its
// own outline on a clear ground, so it can lie on the wall at any angle; its pixel size is here so the page
// can hold its place before it loads.
import { asset } from '$app/paths';
import type { Thing } from './copy.js';

const file = asset as unknown as (path: string) => string;
const DIR = '/sites/gr-cnu/e1-drawn-v2/media/about/g/';

export const at = (name: string) => file(`${DIR}${name}`);

/** The felt of the wall, mirrored into a tile that repeats without a seam (2400 px, laid at 1200). */
export const WALL = at('wall.webp');

export const SIZE: Record<Thing, [number, number]> = {
	thermal: [1400, 992],
	site: [1300, 908],
	survey: [1400, 1000],
	detail: [1000, 1438],
	analysis: [1000, 1416],
	model: [1200, 844],
	samples: [1100, 844],
	sketch: [1300, 882]
};

export const src = (t: Thing) => at(`${t}.webp`);
