// The page's pictures: the bare sheet on the desk, the drawing in as many parts as the camera has distances, and the
// colour laid on the building.
import { asset } from '$app/paths';
import { fetched } from '../walk/album.js';
import { SHEETS, type Cut } from './space.js';

/** `asset` is typed by the app's own files; these are built from data. */
const file = asset as unknown as (path: string) => string;
export const media = (name: string) => file(`sites/gr-cnu/e1-drawn-v2/media/location/${name}.webp`);

/** The sheet and the whole campus first, then each nearer drawing as the camera comes to need it. */
export const album = (cut: Cut, told: { came(name: string): void; fail(): void }) => {
	const names = SHEETS[cut].map((s) => s.name);
	return fetched({ first: [`${cut}/sheet`, names[0], `${cut}/colour`], then: names.slice(1, 2), last: names.slice(2) }, media, told);
};
