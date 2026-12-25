// The page's pictures: the old house with the people before it, one place among them still free (`wide`, and `near` closer
// up); the one who takes it (`one`), who is laid over them; the same house once more for its last view on a large or a fine
// screen (`house`); everybody there, for the page standing still (`all`); and the free place by itself, before (`step0`) and
// after (`step1`).
import { asset } from '$app/paths';
import { fetched } from '../walk/album.js';
import type { Cut } from './space.js';

/** `asset` is typed by the app's own files; these are built from data. */
const file = asset as unknown as (path: string) => string;
export const media = (name: string) => file(`sites/gr-cnu/e1-drawn-v2/media/apply/${name}.webp`);

/** `house` is fetched when it is asked for (`fill`). */
export const album = (cut: Cut, told: { came(name: string): void; fail(): void }) =>
	fetched({ first: [`${cut}/wide`, `${cut}/near`], then: ['one'], last: cut === 'd' ? ['d/house'] : [] }, media, told);
