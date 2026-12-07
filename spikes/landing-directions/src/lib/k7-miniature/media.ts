/** Every media address of this page goes through here. The page is served at `…/k7-miniature/`
 *  and its media in the folder under it (static/k7-miniature/media/, ignored by git, see
 *  MEDIA.md), so the address stays relative wherever the site is mounted. */
export const MEDIA = 'media';

export const media = (name: string): string => `${MEDIA}/${name}`;
