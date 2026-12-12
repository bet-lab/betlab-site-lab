// The members' pictures, for this site's People pages and their candidates only. The site's own list
// of members (site/people.ts) does not name them, so the People pages of the other sites are not touched.
//
// The files are not in the repository: static/**/media/ is ignored, and media-manifest.json lists them
// so that a build without them still passes. Each member has one picture, head and shoulders on a
// plain backdrop, 4:5, in three widths (`<slug>-<width>.webp`); a member without one shows the frame's
// fill. Record of the files: static/sites/betlab/e1-points-v2/MEDIA.md.
import { asset } from '$app/paths';
import type { Person } from '#lib/site/people.js';

/** `asset` is typed by the files of the checkout; the pictures are not in it. */
const file = asset as unknown as (path: string) => string;

const DIR = 'sites/betlab/e1-points-v2/media/people';
const WIDTHS = [240, 600, 1200] as const;
/** the members who have a picture */
const HAVE = new Set(['wonjun-choi', 'habin-jo', 'suhyun-park', 'taegyu-park']);

/** What an <img> needs of a picture: the file of the middle width, all widths to choose from, and the
 * picture's own size, so the frame keeps its place before the file arrives. */
export type Photo = { src: string; srcset: string; width: number; height: number };

/** The members whose pictures are in the first screen of a list (the first `n` in its order): those
 *  load at once, the rest when they come near. */
export const firstOf = (order: readonly Person[], n: number) => new Set(order.slice(0, n).map((p) => p.slug));

/** A member's picture, or none. Each <img> adds its own `sizes` (how wide it is drawn) and `alt`. */
export const photoOf = (p: Person): Photo | undefined => {
	if (!HAVE.has(p.slug)) return undefined;
	const at = (w: number) => file(`${DIR}/${p.slug}-${w}.webp`);
	return { src: at(600), srcset: WIDTHS.map((w) => `${at(w)} ${w}w`).join(', '), width: 1200, height: 1500 };
};
