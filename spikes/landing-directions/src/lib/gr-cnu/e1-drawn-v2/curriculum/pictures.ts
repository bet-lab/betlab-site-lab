// The page's pictures: the one frame before and after the work. An upright phone has its own small pair (./space.ts says
// what of the frame each file shows).
import { asset } from '$app/paths';
import { fetched } from '../walk/album.js';
import type { Cam } from '../walk/cam.js';
import type { Cut } from './space.js';

/** `asset` is typed by the app's own files; these are built from data. */
const file = asset as unknown as (path: string) => string;
export const media = (name: string) => file(`sites/gr-cnu/e1-drawn-v2/media/curriculum/${name}.webp`);

/** The stage's last view, for the page to go on down from: its camera, the unit at its foot, and which files it was seen in. */
export type End = { cam: Cam; foot: number; cut: Cut };

export const album = (cut: Cut, told: { came(name: string): void; fail(): void }) =>
	fetched({ first: [`${cut}/old`], then: [], last: [`${cut}/new`] }, media, told);
