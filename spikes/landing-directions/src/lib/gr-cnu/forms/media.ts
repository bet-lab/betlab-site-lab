// Where the page's pictures are: static/sites/gr-cnu/forms/media/ (not in the repository; what each
// file is stands in MEDIA.md beside that folder). The addresses are relative to the page, which is
// served with a closing slash.

/** A file under the media folder. */
export const media = (name: string) => `media/${name}`;

/** A still of form `k` (0 the opening building, 1–5 the problems) at one of its sizes. */
export const still = (k: number, size: 1536 | 960 | 480) => media(`s/s${k}-${size}.webp`);

/** A news photograph. */
export const photo = (name: string, size: 1440 | 800) => media(`n/${name}-${size}.webp`);
