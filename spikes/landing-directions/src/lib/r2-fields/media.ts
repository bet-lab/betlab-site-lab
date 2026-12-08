/** Every media address of this page goes through here. The page is served at `…/r2-fields/` and
 *  its media in the folder under it (static/sites/betlab/r2-fields/media/, ignored by git, see
 *  MEDIA.md), so the address stays relative wherever the site is mounted. */
const MEDIA = 'media';

export const media = (name: string): string => `${MEDIA}/${name}`;
