// The members' pictures: how a site's People pages give them. Each site keeps its own table (which members have a
// picture, and the folder of its files: its people/photos.ts), so that the site's shared list of members
// (site/people.ts) names no picture and one site's pictures never reach another's pages.
//
// The files are not in the repository: static/**/media/ is ignored, and media-manifest.json lists them
// so that a build without them still passes. Each member has one picture, head and shoulders on a
// plain backdrop, 4:5, in three widths (`<slug>-<width>.webp`); a member without one shows the frame's
// fill. Each site records its files in its own MEDIA.md.
import { asset } from '$app/paths';
import type { Person } from '#lib/site/people.js';

/** `asset` is typed by the files of the checkout; the pictures are not in it. */
const file = asset as unknown as (path: string) => string;

const WIDTHS = [240, 600, 1200] as const;

/** What an <img> needs of a picture: the file of the middle width, all widths to choose from, and the
 * picture's own size, so the frame keeps its place before the file arrives. */
export type Photo = { src: string; srcset: string; width: number; height: number };

/** The first `n` members in a list's order, whatever the window: their pictures load at once, the
 *  rest when they come near. */
export const firstOf = (order: readonly Person[], n: number) => new Set(order.slice(0, n).map((p) => p.slug));

/**
 * A site's pictures of its members: the files under `dir` (a path under static/), for the members whose slugs are in
 * `have`. The call returns a member's picture, or none; each <img> adds its own `sizes` (how wide it is drawn) and `alt`.
 */
export const photosIn = (dir: string, have: readonly string[]) => {
	const members = new Set(have);
	return (p: Person): Photo | undefined => {
		if (!members.has(p.slug)) return undefined;
		const at = (w: number) => file(`${dir}/${p.slug}-${w}.webp`);
		return { src: at(600), srcset: WIDTHS.map((w) => `${at(w)} ${w}w`).join(', '), width: 1200, height: 1500 };
	};
};
