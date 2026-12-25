// The page's pictures: the desk with the model as it stands at the first stage and at the last, the part of the photograph
// that changes at each of the later ones, and `when`: for each of the three steps between them (red, green, blue) how soon
// every point turns from the one to the next. A wide screen and an upright phone have their own.
import { asset } from '$app/paths';
import { fetched } from '../walk/album.js';
import type { Cut } from './space.js';

/** `asset` is typed by the app's own files; these are built from data. */
const file = asset as unknown as (path: string) => string;
export const media = (name: string) => file(`sites/gr-cnu/e1-drawn-v2/media/courses/${name}.webp`);

export const album = (cut: Cut, told: { came(name: string): void; fail(): void }) =>
	fetched({ first: [`${cut}/first`, `${cut}/when`, `${cut}/s2`], then: [`${cut}/s3`, `${cut}/s4`], last: [] }, media, told);
