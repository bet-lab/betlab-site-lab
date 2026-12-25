// The page's pictures, each a part of the one frame (space.ts): the whole of it, and nearer ones of the places the camera
// goes up to. An upright phone has its own small set.
import { asset } from '$app/paths';
import { fetched } from '../walk/album.js';
import type { Rect } from '../walk/cam.js';
import { FOOT, H, W } from './space.js';

/** `asset` is typed by the app's own files; these are built from data. */
const file = asset as unknown as (path: string) => string;
export const media = (name: string) => file(`sites/gr-cnu/e1-drawn-v2/media/partners/${name}.webp`);

export type Cut = 'd' | 'p';
/** The evening is only seen down to the foot of the last view and a little further on the way there. */
const EVENING = { d: { x: 0, y: 0, w: W, h: 1000 }, p: { x: 130, y: 0, w: 1120, h: 1010 } } satisfies Record<Cut, Rect>;
const WHERE: Record<string, Rect> = {
	'd/yard': { x: 0, y: 0, w: W, h: H },
	'd/near-l': { x: 40, y: 680, w: 505, h: 320 },
	'd/near-r': { x: 545, y: 680, w: 505, h: 320 },
	'd/deck': { x: 690, y: 420, w: 750, h: 380 },
	'd/dusk': EVENING.d,
	'd/eve': EVENING.d,
	'p/yard': { x: 130, y: 0, w: 1180, h: H },
	'p/near': { x: 190, y: 650, w: 700, h: 355 },
	'p/deck': { x: 890, y: 360, w: 350, h: 475 },
	'p/dusk': EVENING.p,
	'p/eve': EVENING.p
};
export const lies = (name: string) => WHERE[name];
/** The evening's pavement and street, on from the foot of the last view (`FOOT`). */
export const STREET: Record<Cut, Rect> = { d: { x: 0, y: FOOT, w: W, h: H - FOOT }, p: { x: 130, y: FOOT, w: 700, h: H - FOOT } };

/** The nearer pictures, drawn over the whole one once that is not fine enough. */
export const NEAR: Record<Cut, string[]> = { d: ['d/near-l', 'd/near-r', 'd/deck'], p: ['p/near', 'p/deck'] };

export const album = (cut: Cut, told: { came(name: string): void; fail(): void }) =>
	fetched({ first: [`${cut}/yard`], then: NEAR[cut], last: [`${cut}/dusk`, `${cut}/eve`] }, media, told);
