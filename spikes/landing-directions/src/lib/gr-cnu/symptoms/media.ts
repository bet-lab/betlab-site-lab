// Where the page's pictures are: static/sites/gr-cnu/symptoms/media/ (not in the repository; what each
// file is stands in MEDIA.md beside that folder). Addresses are relative to the page, which is served
// with a closing slash.

/** A file under the media folder. */
export const media = (name: string) => `media/${name}`;
