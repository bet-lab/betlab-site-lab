// Where the plates' pictures are. Every page of the site reaches them by an absolute address, so the
// same plate can stand on the landing and at the head of an inner page.
import { asset } from '$app/paths';
import type { PlateId } from './world.js';

/** `asset` is typed by the files of the checkout; the pictures are not in the repository. */
const file = asset as unknown as (path: string) => string;

/** Which picture stands in each place on the wall: `<folder>/<name>`. */
const PICTURE: Record<PlateId, string> = {
	hero: 'object-v2/hero',
	mol: 'object-v2/mol',
	heat: 'object-site/heat',
	forecast: 'object-site/forecast',
	ml: 'object-v2/ml',
	mpc: 'object-site/mpc',
	path: 'object-v2/path',
	end: 'object-v2/end'
};

export const pictureOf = (id: PlateId) => PICTURE[id];

/** The card a shared link shows (1200 × 630): the first plate lit, with the wordmark and the first line. */
export const CARD = file('sites/dartwork/media/object-site/og.png');

export const plateSrc: PlateSource = (id, kind, width) =>
	file(`sites/dartwork/media/${pictureOf(id)}-${kind}-${width}.webp`);

export type PlateSource = (id: PlateId, kind: 'lit' | 'dark', width: number) => string;

/** Every plate has the same pixel shape. */
export const PLATE_W = 2864;
export const PLATE_H = 1618;

/** The glass of each work, product, book and post (and of a page that has one of its own), on a plate of
 * the same shape and with the beam at the same height. */
export type GlassSet = 'works' | 'products' | 'books' | 'blog' | 'pages';
export const glassSrc = (set: GlassSet, slug: string, width: 1280 | 1912 | 2864) =>
	file(`sites/dartwork/media/object-site-io/${set}/${slug}-${width}.webp`);
export const glassSrcset = (set: GlassSet, slug: string) =>
	([1280, 1912, 2864] as const).map((w) => `${glassSrc(set, slug, w)} ${w}w`).join(', ');
